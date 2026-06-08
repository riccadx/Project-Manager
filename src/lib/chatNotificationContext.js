'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import { useUser } from '@/lib/userContext';
import { getProjects, getComments } from '@/lib/data';
import { isProjectAssignedTo } from '@/lib/constants';
import { summarizeProjectChat } from '@/lib/chatUnread';
import {
  isChatNotificationEnabled,
  setChatNotificationEnabled,
  unlockChatNotificationAudio,
  playChatNotificationSound,
} from '@/lib/chatNotification';

const POLL_MS = 10000;
const ChatNotificationContext = createContext(null);

export function ChatNotificationProvider({ children }) {
  const pathname = usePathname();
  const { user, isAdmin } = useUser();
  const [enabled, setEnabledState] = useState(true);
  const [unreadByProject, setUnreadByProject] = useState({});
  const projectsRef = useRef([]);
  const initRef = useRef(new Set());
  const prevUnreadCountRef = useRef(new Map());
  const activeChatProjectIdRef = useRef(null);
  const pathnameRef = useRef(pathname);
  const labelsRef = useRef({});

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    setEnabledState(isChatNotificationEnabled());
  }, []);

  const totalUnread = useMemo(
    () => Object.values(unreadByProject).reduce((sum, item) => sum + (item?.unreadCount || 0), 0),
    [unreadByProject]
  );

  const setActiveChatProjectId = useCallback((projectId) => {
    activeChatProjectIdRef.current = projectId || null;
  }, []);

  const setUnreadLabels = useCallback((labels) => {
    labelsRef.current = labels || {};
  }, []);

  const fetchUnreadState = useCallback(async ({ playSound = false, resetInit = false } = {}) => {
    if (!user?.name) return;

    if (projectsRef.current.length === 0) {
      const { data } = await getProjects();
      let visible = data || [];
      if (!isAdmin) {
        visible = visible.filter((p) => isProjectAssignedTo(p, user.name, false));
      }
      projectsRef.current = visible;
    }

    const nextUnread = {};
    let shouldPlay = false;

    for (const project of projectsRef.current) {
      const { data } = await getComments(project.id);
      const summary = summarizeProjectChat(data, user.name, labelsRef.current);
      const pid = project.id;

      nextUnread[pid] = {
        ...summary,
        projectName: project.name,
      };

      if (resetInit) {
        initRef.current.delete(pid);
        prevUnreadCountRef.current.delete(pid);
      }

      if (!initRef.current.has(pid)) {
        initRef.current.add(pid);
        prevUnreadCountRef.current.set(pid, summary.unreadCount);
        continue;
      }

      const prevCount = prevUnreadCountRef.current.get(pid) || 0;
      if (playSound && enabled && summary.unreadCount > prevCount) {
        const viewingThis =
          pathnameRef.current === '/chat' && activeChatProjectIdRef.current === pid;
        if (!viewingThis) shouldPlay = true;
      }
      prevUnreadCountRef.current.set(pid, summary.unreadCount);
    }

    setUnreadByProject(nextUnread);
    if (shouldPlay) playChatNotificationSound();
  }, [user?.name, isAdmin, enabled]);

  const refreshUnread = useCallback(async () => {
    await fetchUnreadState({ playSound: false });
  }, [fetchUnreadState]);

  const syncBaselines = useCallback(async () => {
    await fetchUnreadState({ playSound: false, resetInit: true });
  }, [fetchUnreadState]);

  const setEnabled = useCallback(async (next) => {
    if (next) {
      await unlockChatNotificationAudio();
      setChatNotificationEnabled(true);
      setEnabledState(true);
      await syncBaselines();
      playChatNotificationSound();
      return;
    }
    setChatNotificationEnabled(false);
    setEnabledState(false);
  }, [syncBaselines]);

  const toggle = useCallback(() => {
    setEnabled(!enabled);
  }, [enabled, setEnabled]);

  const getProjectUnread = useCallback(
    (projectId) => unreadByProject[projectId] || { unreadCount: 0, preview: '', latestAt: null },
    [unreadByProject]
  );

  useEffect(() => {
    if (!enabled) return;
    const unlock = () => {
      unlockChatNotificationAudio();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, [enabled]);

  useEffect(() => {
    if (!user?.name) {
      setUnreadByProject({});
      initRef.current.clear();
      prevUnreadCountRef.current.clear();
      return;
    }

    let cancelled = false;
    let pollId;
    let projectRefreshId;

    async function loadProjects() {
      const { data } = await getProjects();
      if (cancelled) return;
      let visible = data || [];
      if (!isAdmin) {
        visible = visible.filter((p) => isProjectAssignedTo(p, user.name, false));
      }
      projectsRef.current = visible;
    }

    async function poll() {
      if (cancelled) return;
      await fetchUnreadState({ playSound: true });
    }

    (async () => {
      await loadProjects();
      await fetchUnreadState({ playSound: false });
      if (cancelled) return;
      pollId = setInterval(poll, POLL_MS);
      projectRefreshId = setInterval(loadProjects, 60000);
    })();

    return () => {
      cancelled = true;
      clearInterval(pollId);
      clearInterval(projectRefreshId);
    };
  }, [user?.name, isAdmin, enabled, fetchUnreadState]);

  return (
    <ChatNotificationContext.Provider
      value={{
        enabled,
        setEnabled,
        toggle,
        unreadByProject,
        totalUnread,
        refreshUnread,
        setActiveChatProjectId,
        setUnreadLabels,
        getProjectUnread,
      }}
    >
      {children}
    </ChatNotificationContext.Provider>
  );
}

export function useChatNotifications() {
  const ctx = useContext(ChatNotificationContext);
  if (!ctx) {
    throw new Error('useChatNotifications must be used within ChatNotificationProvider');
  }
  return ctx;
}
