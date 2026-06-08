'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import AppLayout from '@/components/AppLayout';
import { getProjects, getComments, createComment, markCommentsAsRead, deleteComment } from '@/lib/data';
import {
  isProjectAssignedTo,
  formatChatMessageTime,
  formatChatDateDivider,
  isSameJstDay,
} from '@/lib/constants';
import { useUser } from '@/lib/userContext';
import { useLocale } from '@/lib/localeContext';
import { useChatNotifications } from '@/lib/chatNotificationContext';
import SidebarToggleButton from '@/components/SidebarToggleButton';
import MemberAvatar from '@/components/MemberAvatar';
import ChatMessageBody from '@/components/ChatMessageBody';

const CHAT_PROJECT_KEY_PREFIX = 'devsync_chat_project_';

function saveLastChatProject(userId, projectId) {
  if (!userId || !projectId) return;
  localStorage.setItem(`${CHAT_PROJECT_KEY_PREFIX}${userId}`, projectId);
}

function readLastChatProject(userId) {
  if (!userId) return null;
  return localStorage.getItem(`${CHAT_PROJECT_KEY_PREFIX}${userId}`);
}

export default function ChatPage() {
  const { user, isAdmin } = useUser();
  const { t, locale } = useLocale();
  const {
    unreadByProject,
    refreshUnread,
    setActiveChatProjectId,
    setUnreadLabels,
    getProjectUnread,
  } = useChatNotifications();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [comments, setComments] = useState([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [revokeMenuId, setRevokeMenuId] = useState(null);
  const [revokingId, setRevokingId] = useState(null);
  const revokeMenuRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);
  const fileInputRef = useRef(null);
  const isComposingRef = useRef(false);
  const [projectSearch, setProjectSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const pollingRef = useRef(null);
  const restoredChatRef = useRef(false);

  const visibleProjects = useMemo(() => {
    if (!user?.name) return [];
    if (isAdmin) return projects;
    return projects.filter(p => isProjectAssignedTo(p, user.name, false));
  }, [projects, user?.name, isAdmin]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    const list = !q
      ? visibleProjects
      : visibleProjects.filter(p => {
        const name = (p.name || '').toLowerCase();
        const desc = (p.description || '').toLowerCase();
        const assignee = (p.assigned_to || p.created_by || '').toLowerCase();
        return name.includes(q) || desc.includes(q) || assignee.includes(q);
      });
    return [...list].sort((a, b) => {
      const ta = unreadByProject[a.id]?.latestAt || '';
      const tb = unreadByProject[b.id]?.latestAt || '';
      return new Date(tb).getTime() - new Date(ta).getTime();
    });
  }, [visibleProjects, projectSearch, unreadByProject]);

  useEffect(() => {
    setUnreadLabels({
      noMessagesYet: t('chat.noMessagesYet'),
      filePreview: t('chat.previewFile'),
      youPrefix: t('chat.youPrefix'),
    });
  }, [t, setUnreadLabels]);

  useEffect(() => {
    setActiveChatProjectId(selectedProject?.id ?? null);
    return () => setActiveChatProjectId(null);
  }, [selectedProject?.id, setActiveChatProjectId]);

  useEffect(() => {
    if (!revokeMenuId) return;
    function handlePointerDown(e) {
      if (revokeMenuRef.current?.contains(e.target)) return;
      setRevokeMenuId(null);
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setRevokeMenuId(null);
    }
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [revokeMenuId]);

  const displayedComments = useMemo(() => {
    const q = messageSearch.trim().toLowerCase();
    if (!q) return comments;
    return comments.filter(c => {
      const text = (c.message || '').toLowerCase();
      const author = (c.author_name || '').toLowerCase();
      return text.includes(q) || author.includes(q);
    });
  }, [comments, messageSearch]);

  // Load projects
  useEffect(() => {
    loadProjects();
  }, [user?.name, isAdmin]);

  async function loadProjects() {
    const { data } = await getProjects();
    setProjects(data || []);
  }

  // 担当外プロジェクトが選択されていたら解除
  useEffect(() => {
    if (!selectedProject) return;
    if (!visibleProjects.some(p => p.id === selectedProject.id)) {
      setSelectedProject(null);
      setComments([]);
    }
  }, [visibleProjects, selectedProject]);

  // Load comments for selected project
  const loadComments = useCallback(async (projectId) => {
    if (!projectId) return;
    const { data } = await getComments(projectId);
    setComments(data || []);
    if (user && data && data.length > 0) {
      await markCommentsAsRead(projectId, user.name);
      await refreshUnread();
    }
  }, [user, refreshUnread]);

  useEffect(() => {
    restoredChatRef.current = false;
  }, [user?.id]);

  // Select project
  function backToProjectList() {
    setRevokeMenuId(null);
    setSelectedProject(null);
    setComments([]);
    setMessageSearch('');
  }

  function selectProject(project) {
    setRevokeMenuId(null);
    setSelectedProject(project);
    if (user?.id) saveLastChatProject(user.id, project.id);
    setMessageSearch('');
    setLoading(true);
    loadComments(project.id).then(() => {
      setLoading(false);
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      });
    });
  }

  function scrollToLatest() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  // 前回開いていたプロジェクトを復元
  useEffect(() => {
    if (restoredChatRef.current || !user?.id || selectedProject || visibleProjects.length === 0) return;
    const savedId = readLastChatProject(user.id);
    restoredChatRef.current = true;
    if (!savedId) return;
    const project = visibleProjects.find((p) => p.id === savedId);
    if (project) selectProject(project);
  }, [user?.id, visibleProjects, selectedProject]);

  // Polling: refresh every 15s
  useEffect(() => {
    if (!selectedProject) return;
    pollingRef.current = setInterval(() => {
      loadComments(selectedProject.id);
    }, 15000);
    return () => clearInterval(pollingRef.current);
  }, [selectedProject, loadComments]);

  // Send message
  async function handleSend(e) {
    e.preventDefault();
    if ((!message.trim() && files.length === 0) || !selectedProject || !user) return;
    setSending(true);

    const uploadedAttachments = [];
    if (files.length > 0) {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        try {
          const res = await fetch('/api/upload', { method: 'POST', body: formData });
          if (res.ok) {
            const data = await res.json();
            uploadedAttachments.push(data);
          }
        } catch (err) {
          console.error("Upload failed", err);
        }
      }
    }

    const optimistic = {
      id: `tmp-${Date.now()}`,
      project_id: selectedProject.id,
      author_name: user.name,
      author_avatar: user.avatar,
      message: message.trim(),
      attachments: JSON.stringify(uploadedAttachments),
      created_at: new Date().toISOString(),
    };
    setComments(prev => [...prev, optimistic]);
    setMessageSearch('');
    setMessage('');
    setFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    const { data } = await createComment({
      project_id: selectedProject.id,
      author_name: user.name,
      author_avatar: user.avatar,
      message: optimistic.message,
      attachments: uploadedAttachments,
    });
    setSending(false);
    if (data) {
      setComments(prev => prev.map(c => c.id === optimistic.id ? data : c));
    }
    await refreshUnread();
    requestAnimationFrame(scrollToLatest);
    inputRef.current?.focus();
  }

  function toggleRevokeMenu(commentId) {
    setRevokeMenuId((current) => (current === commentId ? null : commentId));
  }

  async function confirmRevoke(comment) {
    if (!user || revokingId) return;

    const prev = comments;
    setRevokingId(comment.id);
    setRevokeMenuId(null);
    setComments((cs) => cs.filter((c) => c.id !== comment.id));

    if (String(comment.id).startsWith('tmp-')) {
      setRevokingId(null);
      return;
    }

    const { success, error } = await deleteComment(comment.id, user.name, isAdmin);
    setRevokingId(null);

    if (!success) {
      setComments(prev);
      window.alert(error || t('chat.revokeFailed'));
      return;
    }

    await refreshUnread();
  }

  return (
    <AppLayout>
      <div className="chat-page">
      <div className={`chat-layout${selectedProject ? ' chat-mobile-chat' : ' chat-mobile-list'}`}>

        {/* Left Panel — Project List */}
        <div className="chat-sidebar">
          <div className="chat-sidebar-header">
            <SidebarToggleButton inline className="chat-mobile-menu-btn" />
            <h2 className="chat-sidebar-title">💬 {t('chat.title')}</h2>
            <span className="chat-sidebar-count">
              {projectSearch.trim() ? `${filteredProjects.length}/${visibleProjects.length}` : visibleProjects.length}
            </span>
          </div>
          {isAdmin ? (
            <p className="chat-sidebar-filter-hint">{t('chat.adminHint')}</p>
          ) : user?.name ? (
            <p className="chat-sidebar-filter-hint">{t('chat.memberHint')}</p>
          ) : null}
          <div className="chat-sidebar-search">
            <input
              type="search"
              className="chat-search-input"
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              aria-label={t('chat.searchProjects')}
            />
          </div>
          <div className="chat-sidebar-list">
            {visibleProjects.length === 0 ? (
              <div className="chat-empty-state">
                {isAdmin ? t('chat.noProjects') : t('chat.noJoinedProjects')}
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="chat-empty-state">{t('chat.noSearchProjects')}</div>
            ) : (
              filteredProjects.map(project => {
                const unread = getProjectUnread(project.id);
                const hasUnread = unread.unreadCount > 0;
                return (
                  <button
                    key={project.id}
                    className={`chat-project-item ${selectedProject?.id === project.id ? 'active' : ''}${hasUnread ? ' has-unread' : ''}`}
                    onClick={() => selectProject(project)}
                  >
                    <div className="chat-project-avatar">
                      {project.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="chat-project-info">
                      <div className="chat-project-item-top">
                        <div className={`chat-project-name${hasUnread ? ' is-unread' : ''}`}>{project.name}</div>
                        {unread.latestAt && (
                          <time className="chat-project-time">
                            {formatChatMessageTime(unread.latestAt, locale)}
                          </time>
                        )}
                      </div>
                      <p className={`chat-project-last-msg${hasUnread ? ' is-unread' : ''}`}>
                        {unread.preview || t('chat.noMessagesYet')}
                      </p>
                    </div>
                    {hasUnread && (
                      <span className="chat-project-unread-badge" aria-label={`未読 ${unread.unreadCount}件`}>
                        {unread.unreadCount > 99 ? '99+' : unread.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel — Chat Area */}
        <div className="chat-main">
          {!selectedProject ? (
            <div className="chat-welcome">
              <div className="chat-welcome-icon">💬</div>
              <h3>{t('chat.selectProject')}</h3>
              <p>{t('chat.selectProjectDesc')}</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="chat-header">
                <button
                  type="button"
                  className="chat-back-btn mobile-only"
                  onClick={backToProjectList}
                  aria-label={t('mobile.backToProjects')}
                >
                  ←
                </button>
                <SidebarToggleButton inline className="chat-mobile-menu-btn" />
                <div className="chat-header-avatar">
                  {selectedProject.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="chat-header-name">{selectedProject.name}</div>
                  <div className="chat-header-meta">
                    {selectedProject.assigned_to ? `${t('chat.assignee')}: ${selectedProject.assigned_to}` : t('chat.assigneeUnset')}
                  </div>
                </div>
                <a
                  href={`/projects/${selectedProject.id}`}
                  className="btn btn-secondary btn-sm"
                  style={{ marginLeft: 'auto' }}
                >
                  📋 {t('chat.viewDetail')}
                </a>
              </div>

              <div className="chat-message-search">
                <input
                  type="search"
                  className="chat-search-input"
                  value={messageSearch}
                  onChange={(e) => setMessageSearch(e.target.value)}
                  aria-label={t('chat.searchMessages')}
                />
                {messageSearch.trim() && (
                  <span className="chat-search-result-count">
                    {locale === 'en'
                      ? `${displayedComments.length} results`
                      : `${displayedComments.length} ${t('chat.results')}`}
                  </span>
                )}
              </div>

              {/* Messages */}
              <div className="chat-messages">
                {loading ? (
                  <div className="chat-loading"><div className="loading-spinner" /></div>
                ) : comments.length === 0 ? (
                  <div className="chat-messages-empty">
                    <div style={{ fontSize: '32px', opacity: 0.3 }}>💬</div>
                    <p>{t('chat.noMessages')}</p>
                    <p style={{ fontSize: '12px', marginTop: '4px', color: 'var(--text-3)' }}>{t('chat.noMessagesDesc')}</p>
                  </div>
                ) : displayedComments.length === 0 ? (
                  <div className="chat-messages-empty">
                    <p>{t('chat.noSearchMessages')}</p>
                  </div>
                ) : (
                  <>
                    {displayedComments.map((comment, idx) => {
                      const isMine = comment.author_name === user?.name;
                      const prevComment = idx > 0 ? displayedComments[idx - 1] : null;
                      const showDate = !prevComment ||
                        !isSameJstDay(comment.created_at, prevComment.created_at);
                      const showAvatar = !isMine && (
                        !prevComment || prevComment.author_name !== comment.author_name
                      );

                      let readCount = 0;
                      try {
                        if (comment.read_by) {
                          const readers = JSON.parse(comment.read_by);
                          if (Array.isArray(readers)) readCount = readers.length;
                        }
                      } catch (e) {}

                      return (
                        <div key={comment.id}>
                          {showDate && (
                            <div className="chat-date-divider">
                              <span>{formatChatDateDivider(comment.created_at, locale)}</span>
                            </div>
                          )}
                          <div className={`chat-message-row ${isMine ? 'mine' : 'theirs'}`}>
                            {!isMine && (
                              <div className="chat-avatar" style={{ visibility: showAvatar ? 'visible' : 'hidden' }}>
                                <MemberAvatar avatar={comment.author_avatar} alt={comment.author_name} size="sm" />
                              </div>
                            )}
                            <div className="chat-bubble-group">
                              {showAvatar && !isMine && (
                                <div className="chat-author-name">{comment.author_name}</div>
                              )}
                              <div className="chat-bubble-row">
                                <div className={`chat-bubble ${isMine ? 'bubble-mine' : 'bubble-theirs'}`}>
                                  {comment.message && <ChatMessageBody text={comment.message} />}
                                  {comment.attachments && comment.attachments !== '[]' && JSON.parse(comment.attachments).map((att, i) => (
                                    <div key={i} style={{ marginTop: comment.message ? '8px' : '0' }}>
                                      {att.type?.startsWith('image/') ? (
                                        <img src={att.url} alt={att.name} style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '8px' }} />
                                      ) : att.type?.startsWith('video/') ? (
                                        <video src={att.url} controls style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '8px' }} />
                                      ) : (
                                        <a href={att.url} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'underline' }}>
                                          📎 {att.name}
                                        </a>
                                      )}
                                    </div>
                                  ))}
                                </div>
                                <div className={`chat-time${isMine ? ' is-mine' : ''}`}>
                                  {isMine && readCount > 0 && (
                                    <span className="chat-read-count">
                                      {t('chat.readCount')} {readCount}
                                    </span>
                                  )}
                                  {isMine && (
                                    <div
                                      className="chat-msg-menu"
                                      ref={revokeMenuId === comment.id ? revokeMenuRef : null}
                                    >
                                      <button
                                        type="button"
                                        className="chat-msg-menu-btn"
                                        onClick={() => toggleRevokeMenu(comment.id)}
                                        disabled={revokingId === comment.id || sending}
                                        aria-label={t('chat.revokeTitle')}
                                        aria-expanded={revokeMenuId === comment.id}
                                      >
                                        ⋯
                                      </button>
                                      {revokeMenuId === comment.id && (
                                        <div className="chat-msg-menu-panel" role="dialog" aria-label={t('chat.revokeConfirm')}>
                                          <p className="chat-msg-menu-text">{t('chat.revokeConfirm')}</p>
                                          <div className="chat-msg-menu-actions">
                                            <button
                                              type="button"
                                              className="chat-msg-menu-cancel"
                                              onClick={() => setRevokeMenuId(null)}
                                            >
                                              {t('chat.revokeCancel')}
                                            </button>
                                            <button
                                              type="button"
                                              className="chat-msg-menu-confirm"
                                              onClick={() => confirmRevoke(comment)}
                                              disabled={revokingId === comment.id}
                                            >
                                              {revokingId === comment.id ? '…' : t('chat.revoke')}
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  <span>{formatChatMessageTime(comment.created_at, locale)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Input */}
              {files.length > 0 && (
                <div className="chat-attachments-preview">
                  {files.map((f, i) => (
                    <div key={i} style={{ padding: '4px 8px', background: 'var(--bg-3)', borderRadius: '16px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      📎 {f.name}
                      <button type="button" onClick={() => setFiles(fs => fs.filter((_, idx) => idx !== i))} style={{ color: 'red', cursor: 'pointer', background: 'none', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                    </div>
                  ))}
                </div>
              )}
              <form className="chat-input-area" onSubmit={handleSend}>
                <input
                  type="file"
                  multiple
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={(e) => setFiles(prev => [...prev, ...Array.from(e.target.files)])}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', padding: '0 8px', marginRight: '4px', opacity: (sending || !user) ? 0.5 : 1 }}
                  disabled={sending || !user}
                  title={t('chat.attachFile')}
                >
                  📎
                </button>
                <textarea
                  ref={inputRef}
                  className="chat-input"
                  value={message}
                  rows={1}
                  style={{
                    resize: 'none',
                    fontFamily: 'inherit',
                    overflowY: 'auto',
                    maxHeight: '120px',
                    minHeight: '40px',
                    lineHeight: '1.5'
                  }}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                  }}
                  onCompositionStart={() => { isComposingRef.current = true; }}
                  onCompositionEnd={() => { isComposingRef.current = false; }}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing || isComposingRef.current || e.keyCode === 229) return;
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  disabled={sending || !user}
                />
                <button
                  type="submit"
                  className="chat-send-btn"
                  disabled={sending || (!message.trim() && files.length === 0) || !user}
                >
                  {sending ? '⏳' : '➤'}
                </button>
              </form>
              {!user && (
                <p style={{ fontSize: '11px', color: 'var(--text-3)', textAlign: 'center', padding: '4px' }}>
                  {t('chat.loginToSend')}
                </p>
              )}
            </>
          )}
        </div>
      </div>
      </div>
    </AppLayout>
  );
}
