'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Rocket, Swords, Compass, Trophy, LogOut, Wrench, Flame, ShieldAlert, Users, Award } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const navItems = [
    { href: '/hangar', label: 'Hangar', icon: Rocket },
    { href: '/campaign', label: 'Galaxy Map', icon: Compass },
    { href: '/duel', label: '1v1 Arena', icon: Swords },
    { href: '/survival', label: 'Survival', icon: Flame },
    { href: '/boss', label: 'Boss Fight', icon: ShieldAlert },
    { href: '/coop', label: 'Co-op', icon: Users },
    { href: '/community', label: 'Community', icon: Wrench },
    { href: '/tournaments', label: 'Tournaments', icon: Award },
    { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#413044] bg-[#0B080D]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#FF6B67]/15 text-[#FF6B67] ring-1 ring-[#FF6B67]/40">
              <Rocket className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-bold tracking-[0.22em] text-[#F2EDE8]">
              ZEKKO
            </span>
          </Link>

          <nav className="hidden items-center gap-1 xl:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-[#FF6B67]/15 text-[#FF6B67] ring-1 ring-[#FF6B67]/35'
                      : 'text-[#B8AAB8] hover:bg-[#302333] hover:text-[#F2EDE8]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden items-center gap-2 rounded-full border border-[#413044] bg-[#302333]/80 px-3 py-1 text-xs sm:flex">
                <span className="font-mono font-semibold text-[#E7CBA8]">{user.rating} ELO</span>
                <span className="text-[#413044]">•</span>
                <span className="text-[#F2EDE8]">{user.username}</span>
                <span className="rounded bg-[#FF6B67]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF6B67]">
                  LVL {user.level}
                </span>
              </div>
              <button
                onClick={() => {
                  logout();
                  router.push('/');
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#413044] px-2.5 py-1.5 text-xs text-[#B8AAB8] transition hover:border-[#E7CBA8]/50 hover:text-[#F2EDE8]"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-[#B8AAB8] hover:text-[#F2EDE8]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-[#FF6B67] px-3 py-1.5 text-xs font-semibold text-[#0B080D] transition hover:bg-[#FF8A86]"
              >
                Launch Pilot
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
