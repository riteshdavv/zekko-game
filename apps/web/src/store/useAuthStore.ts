'use client';

import type { PlayerProfile } from '@zekko/shared';
import { create } from 'zustand';
import { apiFetch } from '@/lib/api';
import { disconnectDuelSocket } from '@/lib/socket';

interface AuthState {
  token: string | null;
  user: PlayerProfile | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setAuth: (token: string, user: PlayerProfile) => void;
  refreshProfile: () => Promise<void>;
  logout: () => void;
}

const TOKEN_KEY = 'zekko_jwt_token';

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  hydrated: false,

  hydrate: async () => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem(TOKEN_KEY);
    if (!saved) {
      set({ hydrated: true });
      return;
    }
    try {
      const user = await apiFetch<PlayerProfile>('/auth/me', { token: saved });
      set({ token: saved, user, hydrated: true });
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      set({ token: null, user: null, hydrated: true });
    }
  },

  setAuth: (token, user) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, token);
    }
    set({ token, user, hydrated: true });
  },

  refreshProfile: async () => {
    const token = get().token;
    if (!token) return;
    try {
      const user = await apiFetch<PlayerProfile>('/auth/me', { token });
      set({ user });
    } catch {
      // Ignore transient errors
    }
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
    }
    disconnectDuelSocket();
    set({ token: null, user: null });
  },
}));
