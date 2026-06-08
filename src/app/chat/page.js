'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import AppLayout from '@/components/AppLayout';
import { getProjects, getComments, createComment, markCommentsAsRead } from '@/lib/data';
import { isProjectAssignedTo } from '@/lib/constants';
import { useUser } from '@/lib/userContext';
import { useChatNotifications } from '@/lib/chatNotificationContext';
import MemberAvatar from '@/components/MemberAvatar';

export default function ChatPage() {
  const { user, isAdmin } = useUser();
  const { enabled: notificationsEnabled, toggle: toggleNotifications } = useChatNotifications();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [comments, setComments] = useState([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);
  const fileInputRef = useRef(null);
  const isComposingRef = useRef(false);
  const [projectSearch, setProjectSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const pollingRef = useRef(null);

  const visibleProjects = useMemo(() => {
    if (!user?.name) return [];
    if (isAdmin) return projects;
    return projects.filter(p => isProjectAssignedTo(p, user.name, false));
  }, [projects, user?.name, isAdmin]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return visibleProjects;
    return visibleProjects.filter(p => {
      const name = (p.name || '').toLowerCase();
      const desc = (p.description || '').toLowerCase();
      const assignee = (p.assigned_to || p.created_by || '').toLowerCase();
      return name.includes(q) || desc.includes(q) || assignee.includes(q);
    });
  }, [visibleProjects, projectSearch]);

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
    }
  }, [user]);

  // Select project
  function selectProject(project) {
    setSelectedProject(project);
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
    requestAnimationFrame(scrollToLatest);
    inputRef.current?.focus();
  }

  // Format relative time
  function relativeTime(dt) {
    if (!dt) return '';
    const diff = Date.now() - new Date(dt).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'さっき';
    if (m < 60) return `${m}分前`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}時間前`;
    return new Date(dt).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' });
  }

  return (
    <AppLayout>
      <div className="chat-page">
      <div className="chat-layout">

        {/* Left Panel — Project List */}
        <div className="chat-sidebar">
          <div className="chat-sidebar-header">
            <h2 className="chat-sidebar-title">💬 チャット</h2>
            <span className="chat-sidebar-count">
              {projectSearch.trim() ? `${filteredProjects.length}/${visibleProjects.length}` : visibleProjects.length}
            </span>
          </div>
          {isAdmin ? (
            <p className="chat-sidebar-filter-hint">管理者：すべてのプロジェクトのチャット</p>
          ) : user?.name ? (
            <p className="chat-sidebar-filter-hint">参加しているプロジェクトのみ表示</p>
          ) : null}
          {user && (
            <div className="chat-notify-bar">
              <button
                type="button"
                className={`chat-notify-toggle ${notificationsEnabled ? 'is-on' : ''}`}
                onClick={toggleNotifications}
                aria-pressed={notificationsEnabled}
              >
                <span aria-hidden>{notificationsEnabled ? '🔔' : '🔕'}</span>
                <span>{notificationsEnabled ? '通知オン' : '通知オフ'}</span>
              </button>
              <span className="chat-notify-hint">
                {notificationsEnabled ? '新着メッセージで音が鳴ります' : '音による通知はオフです'}
              </span>
            </div>
          )}
          <div className="chat-sidebar-search">
            <input
              type="search"
              className="chat-search-input"
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              aria-label="プロジェクトを検索"
            />
          </div>
          <div className="chat-sidebar-list">
            {visibleProjects.length === 0 ? (
              <div className="chat-empty-state">
                {isAdmin ? 'プロジェクトがありません' : '参加しているプロジェクトがありません'}
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="chat-empty-state">検索に一致するプロジェクトがありません</div>
            ) : (
              filteredProjects.map(project => (
                <button
                  key={project.id}
                  className={`chat-project-item ${selectedProject?.id === project.id ? 'active' : ''}`}
                  onClick={() => selectProject(project)}
                >
                  <div className="chat-project-avatar">
                    {project.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="chat-project-info">
                    <div className="chat-project-name">{project.name}</div>
                    <div className="chat-project-preview" style={{ display: 'flex', gap: 'var(--sp-2)', marginTop: '4px' }}>
                      <span style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '2px 6px', fontSize: '10px' }}>
                        {project.status === 'active' ? '🟢 進行中' :
                         project.status === 'planning' ? '📋 計画中' :
                         project.status === 'completed' ? '✅ 完了' : '⏸ 一時中止'}
                      </span>
                      <span style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '2px 6px', fontSize: '10px' }}>
                        {project.assigned_to ? `👥 ${project.assigned_to}` : '未定'}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Panel — Chat Area */}
        <div className="chat-main">
          {!selectedProject ? (
            <div className="chat-welcome">
              <div className="chat-welcome-icon">💬</div>
              <h3>プロジェクトを選択してください</h3>
              <p>左のリストからチャットしたいプロジェクトを選んでください</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="chat-header">
                <div className="chat-header-avatar">
                  {selectedProject.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="chat-header-name">{selectedProject.name}</div>
                  <div className="chat-header-meta">
                    {selectedProject.assigned_to ? `担当: ${selectedProject.assigned_to}` : '担当者未設定'}
                  </div>
                </div>
                <a
                  href={`/projects/${selectedProject.id}`}
                  className="btn btn-secondary btn-sm"
                  style={{ marginLeft: 'auto' }}
                >
                  📋 詳細を見る
                </a>
              </div>

              <div className="chat-message-search">
                <input
                  type="search"
                  className="chat-search-input"
                  value={messageSearch}
                  onChange={(e) => setMessageSearch(e.target.value)}
                  aria-label="メッセージを検索"
                />
                {messageSearch.trim() && (
                  <span className="chat-search-result-count">
                    {displayedComments.length} 件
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
                    <p>まだメッセージがありません</p>
                    <p style={{ fontSize: '12px', marginTop: '4px', color: 'var(--text-3)' }}>最初のメッセージを送ってみましょう！</p>
                  </div>
                ) : displayedComments.length === 0 ? (
                  <div className="chat-messages-empty">
                    <p>検索に一致するメッセージがありません</p>
                  </div>
                ) : (
                  <>
                    {displayedComments.map((comment, idx) => {
                      const isMine = comment.author_name === user?.name;
                      const prevComment = idx > 0 ? displayedComments[idx - 1] : null;
                      const showDate = !prevComment ||
                        new Date(comment.created_at).toDateString() !== new Date(prevComment.created_at).toDateString();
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
                              <span>{new Date(comment.created_at).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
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
                                  {comment.message && <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{comment.message}</div>}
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
                                <div className="chat-time" style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start', justifyContent: 'flex-end', gap: '2px' }}>
                                  {isMine && readCount > 0 && <span style={{ color: 'var(--primary)', fontSize: '10px', lineHeight: '1' }}>既読 {readCount}</span>}
                                  <span>{relativeTime(comment.created_at)}</span>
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
                  title="ファイルを添付"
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
                  ログインするとメッセージを送れます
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
