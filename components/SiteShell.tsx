'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { WelcomeGate } from '@/components/WelcomeGate';

export type NavKey = 'home' | 'rankings' | 'dex' | 'players' | 'draft' | null;

const SERVER_IP = 'enx-soc-7.enx.host:10018';
const SESSION_ENTERED_KEY = 'bigodemon_session_entered';

const TYPE_STRIP = ['#F08A3E', '#4A90DA', '#5DBE62', '#F2C94C', '#F06C8A', '#73CEC0', '#7466E0', '#E58FC4', '#C99556'];

const NAV: { key: NavKey; label: string; href: string }[] = [
  { key: 'home', label: 'Visão geral', href: '/' },
  { key: 'rankings', label: 'Rankings', href: '/rankings' },
  { key: 'dex', label: 'Bigodedex', href: '/?tab=dex' },
  { key: 'players', label: 'Treinadores', href: '/?tab=players' },
  { key: 'draft', label: 'Duplas & Tipos', href: '/?tab=draft' },
];

// Pokébola de bigode em pixel art (12x12)
const BALL: [number, number, number, number, string][] = [
  [4, 0, 4, 1, '#E8473F'], [2, 1, 8, 1, '#E8473F'], [1, 2, 10, 1, '#E8473F'], [0, 3, 12, 2, '#E8473F'],
  [0, 5, 12, 1, '#0B1A26'],
  [0, 6, 12, 3, '#E6F4F8'], [1, 9, 10, 1, '#E6F4F8'], [2, 10, 8, 1, '#E6F4F8'], [4, 11, 4, 1, '#E6F4F8'],
  // bigode
  [1, 6, 1, 1, '#4A2A12'], [10, 6, 1, 1, '#4A2A12'], [4, 6, 4, 1, '#4A2A12'],
  [2, 7, 8, 1, '#4A2A12'], [3, 8, 2, 1, '#4A2A12'], [7, 8, 2, 1, '#4A2A12'],
];

function Logo() {
  return (
    <svg width="40" height="40" viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges">
      {BALL.map(([x, y, w, h, c], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={c} />
      ))}
    </svg>
  );
}

export function SiteShell({
  active = 'home',
  liveLabel = 'AO VIVO',
  children,
}: {
  active?: NavKey;
  liveLabel?: string;
  children: React.ReactNode;
}) {
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [visitorName, setVisitorName] = useState<string | null>(null);
  const [entered, setEntered] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);

  useEffect(() => {
    window.localStorage.removeItem('bigodemon_entered');
    const sync = () => {
      setIsAdmin(window.localStorage.getItem('bigodemon_admin') === '1');
      setVisitorName(window.localStorage.getItem('bigodemon_visitor'));
      setEntered(window.sessionStorage.getItem(SESSION_ENTERED_KEY) === '1');
      setAuthReady(true);
    };
    sync();
    window.addEventListener('bigodemon-auth-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('bigodemon-auth-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const fetchOnline = async () => {
      try {
        const res = await fetch(`https://api.mcsrvstat.us/2/${encodeURIComponent(SERVER_IP)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (alive && typeof data?.players?.online === 'number') {
          setOnlineCount(data.players.online);
        }
      } catch {
        // mantém último valor conhecido
      }
    };
    fetchOnline();
    const timer = window.setInterval(fetchOnline, 15000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  const handleOpenWelcome = () => {
    window.sessionStorage.removeItem(SESSION_ENTERED_KEY);
    setEntered(false);
  };

  if (!authReady) {
    return <div className="min-h-screen bg-[#060d13]" />;
  }

  if (!entered) {
    return (
      <WelcomeGate
        onEnter={(role) => {
          window.sessionStorage.setItem(SESSION_ENTERED_KEY, '1');
          setIsAdmin(role === 'admin');
          setVisitorName(window.localStorage.getItem('bigodemon_visitor'));
          setEntered(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen box-border p-3 sm:p-5 bg-[#060d13]">
      <div className="px-frame">
        {/* faixa de tipos */}
        <div aria-hidden="true" className="flex h-1.5">
          {TYPE_STRIP.map((c) => (
            <span key={c} className="flex-1" style={{ background: c }} />
          ))}
        </div>

        {/* barra superior */}
        <header className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-4 px-5 sm:px-9 py-5 border-b-2 border-[#1f4458]">
          <Link href="/" className="flex items-center gap-3 no-underline text-white hover:text-white shrink-0">
            <Logo />
            <span className="font-pixel text-[22px] tracking-[.02em]">
              Bigodemon
            </span>
          </Link>

          <nav aria-label="Principal" className="flex flex-wrap items-center gap-x-6 gap-y-2 font-pixel text-[13px]">
            {NAV.map((n) => {
              const isActive = n.key === active;
              return (
                <Link
                  key={n.label}
                  href={n.href}
                  className={
                    isActive
                      ? 'text-white no-underline border-b-2 border-[#F2C94C] pb-1 hover:text-white whitespace-nowrap'
                      : 'navlink pb-1 whitespace-nowrap'
                  }
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-2 font-pixel text-xs text-[#9BE7A8] border-2 border-[#2E6A45] bg-[#0E2A20] px-3 py-2 whitespace-nowrap">
              <span className="live-dot inline-block w-2 h-2 bg-[#6BDB82]" />
              <span>
                {liveLabel}
                {onlineCount !== null ? ` · ${onlineCount} ONLINE` : ''}
              </span>
            </div>

            <span className="font-mono text-xs sm:text-[13px] text-[#0B1A26] bg-[#F2C94C] px-3 py-2 shadow-[3px_3px_0_#04090D] select-all whitespace-nowrap">
              {SERVER_IP}
            </span>

            <button
              type="button"
              onClick={handleOpenWelcome}
              className={`px-btn min-h-9! px-3! text-xs! whitespace-nowrap ${isAdmin ? 'px-btn-gold' : ''}`}
              title="Voltar para a tela inicial de login"
            >
              {isAdmin
                ? 'ADMIN: TUBARINHO'
                : visitorName
                  ? `VISITANTE: ${visitorName.toUpperCase()}`
                  : 'TROCAR LOGIN'}
            </button>
          </div>
        </header>

        {children}

        {/* grama alta */}
        <svg aria-hidden="true" width="100%" height="28" className="block">
          <defs>
            <pattern id="grass" width="16" height="28" patternUnits="userSpaceOnUse">
              <rect x="0" y="20" width="16" height="8" fill="#2F5E3A" />
              <rect x="2" y="10" width="2" height="10" fill="#5DBE62" />
              <rect x="4" y="14" width="2" height="6" fill="#3E8C4A" />
              <rect x="8" y="6" width="2" height="14" fill="#5DBE62" />
              <rect x="10" y="12" width="2" height="8" fill="#3E8C4A" />
              <rect x="13" y="14" width="2" height="6" fill="#5DBE62" />
            </pattern>
          </defs>
          <rect width="100%" height="28" fill="url(#grass)" />
        </svg>
        <footer className="flex flex-wrap justify-between gap-3 px-5 sm:px-9 py-4 bg-[#2F5E3A] font-mono text-xs text-[#DDF2DF]">
          <span>Bigodemon — feito pelos amigos, para os amigos</span>
          <span>Cobblemon · {SERVER_IP}</span>
        </footer>
      </div>
    </div>
  );
}