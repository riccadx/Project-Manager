'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getMembers, addMemberAPI, removeMemberAPI, updateMemberAPI } from '@/lib/data';

const UserContext = createContext(null);

const USER_KEY = 'devsync_user';
const MEMBERS_LOCAL_KEY = 'devsync_members';
const APP_PASSWORD = process.env.NEXT_PUBLIC_APP_PASSWORD || 'devsync2026';

export function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  // Load members from API (or localStorage fallback for demo)
  const fetchMembers = useCallback(async () => {
    const { data, isDemo: demo } = await getMembers();
    setIsDemo(demo);

    if (demo) {
      // In demo mode, use localStorage for members
      try {
        const stored = localStorage.getItem(MEMBERS_LOCAL_KEY);
        setMembers(stored ? JSON.parse(stored) : []);
      } catch {
        setMembers([]);
      }
    } else {
      setMembers(data || []);
    }
  }, []);

  useEffect(() => {
    async function init() {
      await fetchMembers();

      const storedUser = localStorage.getItem(USER_KEY);
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          parsed.lastActive = new Date().toISOString();
          localStorage.setItem(USER_KEY, JSON.stringify(parsed));
          setUser(parsed);
        } catch {
          localStorage.removeItem(USER_KEY);
        }
      }
      setLoading(false);
    }
    init();
  }, [fetchMembers]);

  // Login with member ID + password
  function login(memberId, password) {
    if (password !== APP_PASSWORD) {
      return { success: false, error: 'パスワードが正しくありません' };
    }
    const member = members.find(m => m.id === memberId);
    if (!member) {
      return { success: false, error: 'メンバーが見つかりません' };
    }
    const userData = {
      id: member.id,
      name: member.name,
      avatar: member.avatar,
      role: member.role,
      loginAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
    };
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    setUser(userData);
    return { success: true };
  }

  function logout() {
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }

  function updateActivity() {
    if (user) {
      const updated = { ...user, lastActive: new Date().toISOString() };
      localStorage.setItem(USER_KEY, JSON.stringify(updated));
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
        avatar: avatar || '👨‍💻',
        role: 'admin',
        createdAt: new Date().toISOString(),
      };
      const newMembers = [admin];
      localStorage.setItem(MEMBERS_LOCAL_KEY, JSON.stringify(newMembers));
      setMembers(newMembers);
      return admin;
    }

    // DB mode: use API
    const { data, error } = await addMemberAPI(name, avatar || '👨‍💻', 'admin');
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
        avatar: avatar || '👨‍💻',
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

    const { data, error } = await addMemberAPI(name, avatar || '👨‍💻', role);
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

  const updateMyAvatar = useCallback(async (avatar) => {
    if (!user?.id) return { error: 'ログインしてください' };
    const nextAvatar = (avatar || '').trim() || '👨‍💻';

    if (isDemo) {
      setMembers(prev => {
        const updated = prev.map(m =>
          m.id === user.id ? { ...m, avatar: nextAvatar } : m
        );
        localStorage.setItem(MEMBERS_LOCAL_KEY, JSON.stringify(updated));
        return updated;
      });
      const updatedUser = { ...user, avatar: nextAvatar };
      localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);
      return { error: null };
    }

    const { data, error } = await updateMemberAPI(user.id, { avatar: nextAvatar });
    if (error) return { error };

    if (data) {
      setMembers(prev => prev.map(m => (m.id === user.id ? data : m)));
    }
    const updatedUser = { ...user, avatar: data?.avatar || nextAvatar };
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
    return { error: null };
  }, [user, isDemo]);

  const needsSetup = members.length === 0;
  const isAdmin = user?.role === 'admin';

  return (
    <UserContext.Provider value={{
      user, loading, login, logout, updateActivity,
      members, needsSetup, isAdmin, isDemo,
      setupAdmin, addMember, removeMember, updateMyAvatar,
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
