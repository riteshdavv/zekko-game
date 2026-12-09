'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { PlayerProfile } from '@zekko/shared';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ token: string; user: PlayerProfile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      setAuth(res.token, res.user);
      router.push('/hangar');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-md px-4 pt-16">
        <div className="rounded-2xl border border-[#413044] bg-[#302333]/90 p-6">
          <h1 className="text-xl font-bold text-white">Pilot Sign In</h1>
          <p className="mt-1 text-xs text-[#B8AAB8]">Enter your callsign or email to board your spacecraft.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#F2EDE8]">Username or Email</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 text-sm text-white outline-none focus:border-[#FF6B67]"
                placeholder="pilot@zekko.dev"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#F2EDE8]">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 text-sm text-white outline-none focus:border-[#FF6B67]"
                placeholder="••••••••"
              />
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#FF6B67] py-2.5 text-sm font-semibold text-[#0B080D] transition hover:bg-[#FF8A86] disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Enter Hangar'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#B8AAB8]">
            New pilot?{' '}
            <Link href="/register" className="text-[#FF6B67] hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
