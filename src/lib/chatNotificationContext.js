'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useUser } from '@/lib/userContext';
import { getProjects, getComments } from '@/lib/data';
import { isProjectAssignedTo } from '@/lib/constants';
import {
  isChatNotificationEnabled,
  setChatNotificationEnabled,
  unlockChatNotificationAudio,
  playChatNotificationSound,
  getLatestCommentTimestamp,
  hasNewCommentsFromOthers,
} from '@/lib/chatNotification';

const POLL_MS = 15000;
const ChatNotificationContext = createContext(null);

export function ChatNotificationProvider({ children }) {
  const { user, isAdmin } = useUser();
  const [enabled, setEnabledState] = useState(true);
  const projectsRef = useRef([]);
  const baselineRef = useRef(new Map());
  const initRef = useRef(new Set());

  useEffect(() => {
    setEnabledState(isChatNotificationEnabled());
  }, []);

  const syncBaselines = useCallback(async () => {
    if (!user?.name) return;
    const projects = projectsRef.current;
    for (const project of projects) {
      const { data } = await getComments(project.id);
      const latestTs = getLatestCommentTimestamp(data);
      baselineRef.current.set(project.id, latestTs);
      initRef.current.add(project.id);
    }
  }, [user?.name]);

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
    if (!user?.name || !enabled) return;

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
      for (const project of projectsRef.current) {
        const { data } = await getComments(project.id);
        if (cancelled) return;

        const pid = project.id;
        const latestTs = getLatestCommentTimestamp(data);

        if (!initRef.current.has(pid)) {
          initRef.current.add(pid);
          baselineRef.current.set(pid, latestTs);
          continue;
        }

        const baseline = baselineRef.current.get(pid) || 0;
        if (hasNewCommentsFromOthers(data, user.name, baseline)) {
          playChatNotificationSound();
        }
        if (latestTs > baseline) {
          baselineRef.current.set(pid, latestTs);
        }
      }
    }

    (async () => {
      await loadProjects();
      await poll();
      if (cancelled) return;
      pollId = setInterval(poll, POLL_MS);
      projectRefreshId = setInterval(loadProjects, 60000);
    })();

    return () => {
      cancelled = true;
      clearInterval(pollId);
      clearInterval(projectRefreshId);
    };
  }, [user?.name, isAdmin, enabled]);

  return (
    <ChatNotificationContext.Provider value={{ enabled, setEnabled, toggle }}>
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
