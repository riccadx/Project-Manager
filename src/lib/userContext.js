'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getMembers, addMemberAPI, removeMemberAPI, updateMemberAPI } from '@/lib/data';

const UserContext = createContext(null);

const USER_KEY = 'devsync_user';
const LAST_MEMBER_KEY = 'devsync_last_member';
const MEMBERS_LOCAL_KEY = 'devsync_members';
const APP_PASSWORD = process.env.NEXT_PUBLIC_APP_PASSWORD || 'devsync2026';

function readStoredUser() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function buildUserFromMember(member, prev = {}) {
  return {
    id: member.id,
    name: member.name,
    avatar: member.avatar,
    role: member.role,
    loginAt: prev.loginAt || new Date().toISOString(),
    lastActive: new Date().toISOString(),
  };
}

function persistUser(userData) {
  localStorage.setItem(USER_KEY, JSON.stringify(userData));
  localStorage.setItem(LAST_MEMBER_KEY, userData.id);
}

function clearUserSession() {
  localStorage.removeItem(USER_KEY);
}

async function loadMemberList() {
  const { data, isDemo: demo } = await getMembers();
  if (demo) {
    try {
      const stored = localStorage.getItem(MEMBERS_LOCAL_KEY);
      return { members: stored ? JSON.parse(stored) : [], isDemo: true };
    } catch {
      return { members: [], isDemo: true };
    }
  }
  return { members: data || [], isDemo: false };
}

function restoreUserFromMembers(stored, memberList) {
  if (!stored?.id) return null;
  const member = memberList.find((m) => m.id === stored.id);
  if (!member) return null;
  return buildUserFromMember(member, stored);
}

export function UserProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  const fetchMembers = useCallback(async () => {
    const { members: memberList, isDemo: demo } = await loadMemberList();
    setIsDemo(demo);
    setMembers(memberList);
    return memberList;
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const memberList = await fetchMembers();
      if (cancelled) return;

      const stored = readStoredUser();
      const restored = restoreUserFromMembers(stored, memberList);
      if (restored) {
        persistUser(restored);
        setUser(restored);
      } else if (stored) {
        clearUserSession();
        setUser(null);
      }
      setLoading(false);
    }

    init();
    return () => { cancelled = true; };
  }, [fetchMembers]);

  function applyLogin(member, prev = {}) {
    const userData = buildUserFromMember(member, prev);
    persistUser(userData);
    setUser(userData);
    return userData;
  }

  // Login with member ID + password
  function login(memberId, password, memberOverride = null) {
    if (password !== APP_PASSWORD) {
      return { success: false, error: 'パスワードが正しくありません' };
    }
    const member = memberOverride || members.find((m) => m.id === memberId);
    if (!member) {
      return { success: false, error: 'メンバーが見つかりません' };
    }
    applyLogin(member);
    return { success: true };
  }

  function logout() {
    clearUserSession();
    setUser(null);
  }

  function updateActivity() {
    if (user) {
      const updated = { ...user, lastActive: new Date().toISOString() };
      persistUser(updated);
      setUser(updated);
    }
  }

  // Initial setup — create first admin member
  async function setupAdmin(name, avatar) {
    if (isDemo) {
      // Demo mode: use localStorage
      const admin = {
        id: `member-${Date.now()}`,
        name,
        avatar: avatar || '',
        role: 'admin',
        createdAt: new Date().toISOString(),
      };
      const newMembers = [admin];
      localStorage.setItem(MEMBERS_LOCAL_KEY, JSON.stringify(newMembers));
      setMembers(newMembers);
      return admin;
    }

    // DB mode: use API
    const { data, error } = await addMemberAPI(name, avatar || '', 'admin');
    if (error) {
      console.error('Failed to create admin:', error);
      return null;
    }
    setMembers(prev => [...prev, data]);
    return data;
  }

  // Add a new member (admin only)
  const addMember = useCallback(async (name, avatar, role = 'member') => {
    if (isDemo) {
      const newMember = {
        id: `member-${Date.now()}`,
        name,
        avatar: avatar || '',
        role,
        createdAt: new Date().toISOString(),
      };
      setMembers(prev => {
        const updated = [...prev, newMember];
        localStorage.setItem(MEMBERS_LOCAL_KEY, JSON.stringify(updated));
        return updated;
      });
      return { data: newMember, error: null };
    }

    const { data, error } = await addMemberAPI(name, avatar || '', role);
    if (!error && data) {
      setMembers(prev => [...prev, data]);
    }
    return { data, error };
  }, [isDemo]);

  // Remove a member (admin only)
  const removeMember = useCallback(async (memberId) => {
    if (isDemo) {
      setMembers(prev => {
        const updated = prev.filter(m => m.id !== memberId);
        localStorage.setItem(MEMBERS_LOCAL_KEY, JSON.stringify(updated));
        return updated;
      });
      return;
    }

    const { error } = await removeMemberAPI(memberId);
    if (!error) {
      setMembers(prev => prev.filter(m => m.id !== memberId));
    }
  }, [isDemo]);

  const renameMember = useCallback(async (memberId, name, systemLink = '') => {
    const trimmed = (name || '').trim();
    if (!trimmed) return { error: '名前を入力してください' };
    const linkTrimmed = (systemLink || '').trim();

    if (isDemo) {
      if (members.some((m) => m.id !== memberId && m.name === trimmed)) {
        return { error: '同じ名前のメンバーが既に存在します' };
      }
      setMembers((prev) => {
        const updated = prev.map((m) => (m.id === memberId ? { ...m, name: trimmed, system_link: linkTrimmed } : m));
        localStorage.setItem(MEMBERS_LOCAL_KEY, JSON.stringify(updated));
        return updated;
      });
      if (user?.id === memberId) {
        const updatedUser = { ...user, name: trimmed, system_link: linkTrimmed };
        persistUser(updatedUser);
        setUser(updatedUser);
      }
      return { error: null };
    }

    const { data, error } = await updateMemberAPI(memberId, { name: trimmed, system_link: linkTrimmed });
    if (error) return { error };
    if (data) {
      setMembers((prev) => prev.map((m) => (m.id === memberId ? data : m)));
    }
    if (user?.id === memberId) {
      const updatedUser = { ...user, name: data?.name || trimmed, system_link: data?.system_link || linkTrimmed };
      persistUser(updatedUser);
      setUser(updatedUser);
    }
    return { error: null };
  }, [isDemo, members, user]);

  const updateMyAvatar = useCallback(async (avatar) => {
    if (!user?.id) return { error: 'ログインしてください' };
    const nextAvatar = (avatar || '').trim();

    if (isDemo) {
      setMembers(prev => {
        const updated = prev.map(m =>
          m.id === user.id ? { ...m, avatar: nextAvatar } : m
        );
        localStorage.setItem(MEMBERS_LOCAL_KEY, JSON.stringify(updated));
        return updated;
      });
      const updatedUser = { ...user, avatar: nextAvatar };
      persistUser(updatedUser);
      setUser(updatedUser);
      return { error: null };
    }

    const { data, error } = await updateMemberAPI(user.id, { avatar: nextAvatar });
    if (error) return { error };

    if (data) {
      setMembers(prev => prev.map(m => (m.id === user.id ? data : m)));
    }
    const updatedUser = { ...user, avatar: data?.avatar || nextAvatar };
    persistUser(updatedUser);
    setUser(updatedUser);
    return { error: null };
  }, [user, isDemo]);

  const needsSetup = members.length === 0;
  const isAdmin = user?.role === 'admin';

  return (
    <UserContext.Provider value={{
      user, loading, login, logout, updateActivity,
      members, needsSetup, isAdmin, isDemo,
      setupAdmin, addMember, removeMember, renameMember, updateMyAvatar,
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
