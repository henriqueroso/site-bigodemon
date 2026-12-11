'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const SERVER_IP = 'enx-soc-7.enx.host:10018';
const ADMIN_USER = 'Tubarinho';
const ADMIN_PASS = '13112006';

const TYPE_STRIP = ['#F08A3E', '#4A90DA', '#5DBE62', '#F2C94C', '#F06C8A', '#73CEC0', '#7466E0', '#E58FC4', '#C99556'];

const BALL: [number, number, number, number, string][] = [
  [4, 0, 4, 1, '#E8473F'], [2, 1, 8, 1, '#E8473F'], [1, 2, 10, 1, '#E8473F'], [0, 3, 12, 2, '#E8473F'],
  [0, 5, 12, 1, '#0B1A26'],
  [0, 6, 12, 3, '#E6F4F8'], [1, 9, 10, 1, '#E6F4F8'], [2, 10, 8, 1, '#E6F4F8'], [4, 11, 4, 1, '#E6F4F8'],
  [1, 6, 1, 1, '#4A2A12'], [10, 6, 1, 1, '#4A2A12'], [4, 6, 4, 1, '#4A2A12'],
  [2, 7, 8, 1, '#4A2A12'], [3, 8, 2, 1, '#4A2A12'], [7, 8, 2, 1, '#4A2A12'],
];

function Logo() {
  return (
    <svg width="56" height="56" viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges">
      {BALL.map(([x, y, w, h, c], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={c} />
      ))}
    </svg>
  );
}

export function WelcomeGate({ onEnter }: { onEnter: (role: 'common' | 'admin') => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<'common' | 'admin'>('common');
  const [visitorName, setVisitorName] = useState('');
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [onlineCount, setOnlineCount] = useState<number | null>(null);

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
        // ignora falha de rede
      }
    };
    fetchOnline();
    const timer = window.setInterval(fetchOnline, 15000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  const handleCommonEnter = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nick = visitorName.trim();
    if (nick) {
      window.localStorage.setItem('bigodemon_visitor', nick);
    } else {
      window.localStorage.removeItem('bigodemon_visitor');
    }
    window.localStorage.removeItem('bigodemon_admin');
    window.localStorage.removeItem('bigodemon_entered');
    document.cookie = 'bigodedex_admin=; path=/; max-age=0; SameSite=Lax';
    window.dispatchEvent(new Event('bigodemon-auth-change'));
    router.refresh();
    onEnter('common');
  };

  const handleAdminEnter = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminUser.trim() === ADMIN_USER && adminPass === ADMIN_PASS) {
      setError(null);
      window.localStorage.setItem('bigodemon_admin', '1');
      window.localStorage.removeItem('bigodemon_entered');
      document.cookie = 'bigodedex_admin=1; path=/; max-age=86400; SameSite=Lax';
      window.dispatchEvent(new Event('bigodemon-auth-change'));
      router.refresh();
      onEnter('admin');
    } else {
      setError('Login ou senha de administrador incorretos.');
    }
  };

  return (
    <div className="min-h-screen box-border p-3 sm:p-5 bg-[#060d13] flex items-center justify-center">
      <div className="px-frame w-full max-w-[920px] flex flex-col">
        {/* faixa de tipos */}
        <div aria-hidden="true" className="flex h-1.5">
          {TYPE_STRIP.map((c) => (
            <span key={c} className="flex-1" style={{ background: c }} />
          ))}
        </div>

        {/* topo com IP e players online */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-4 border-b-2 border-[#1f4458]">
          <div className="flex items-center gap-2 font-pixel text-xs text-[#9BE7A8] border-2 border-[#2E6A45] bg-[#0E2A20] px-3 py-1.5">
            <span className="live-dot inline-block w-2 h-2 bg-[#6BDB82]" />
            <span>
              SERVIDOR ONLINE{onlineCount !== null ? ` · ${onlineCount} PLAYERS` : ''}
            </span>
          </div>

          <span className="font-mono text-xs sm:text-[13px] text-[#0B1A26] bg-[#F2C94C] px-3 py-1.5 shadow-[3px_3px_0_#04090D] select-all">
            {SERVER_IP}
          </span>
        </div>

        {/* miolo da tela inicial */}
        <div className="px-5 sm:px-10 py-10 sm:py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* coluna esquerda: apresentação */}
          <div className="md:col-span-6 space-y-5">
            <div className="flex items-center gap-3.5">
              <Logo />
              <div>
                <span className="font-pixel text-[11px] text-[#F2C94C] tracking-[.08em] block">
                  LIGA COBBLEMON
                </span>
                <h1 className="px-title text-3xl sm:text-4xl mt-1">Bigodemon</h1>
              </div>
            </div>

            <div className="px-dialog px-5 py-4">
              <p className="m-0 font-pixel text-xs sm:text-sm leading-[1.65] text-[#1C2B36]">
                Bem-vindo ao terminal da liga! Escolha seu modo de acesso para acompanhar o ranking, treinadores e duplas.
              </p>
            </div>

            <p className="text-xs sm:text-sm text-[#A9C7D2] m-0 leading-relaxed">
              Visitantes têm acesso livre a todas as estatísticas e perfis. Administradores podem gerenciar duplas, tipos e configurações.
            </p>
          </div>

          {/* coluna direita: caixa de login */}
          <div className="md:col-span-6">
            <div className="px-panel p-5 sm:p-6 space-y-5">
              <div className="border-b-2 border-[#1F4458] pb-3">
                <span className="font-pixel text-[11px] text-[#F2C94C] tracking-[.08em]">
                  ACESSO AO TERMINAL
                </span>
                <h2 className="px-title text-lg sm:text-xl mt-1">Entrar no site</h2>
              </div>

              {/* seletor de abas: Login Comum / Administrador */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTab('common');
                    setError(null);
                  }}
                  className={`px-btn min-h-10! text-xs! ${tab === 'common' ? 'px-btn-on' : ''}`}
                >
                  Login Comum
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('admin');
                    setError(null);
                  }}
                  className={`px-btn min-h-10! text-xs! ${tab === 'admin' ? 'px-btn-gold' : ''}`}
                >
                  Administrador
                </button>
              </div>

              {tab === 'common' ? (
                <form onSubmit={handleCommonEnter} className="space-y-4">
                  <div>
                    <label className="px-label block mb-1.5">Seu nick (opcional)</label>
                    <input
                      type="text"
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      placeholder="Ex.: Ferdovski"
                      className="px-input"
                    />
                  </div>
                  <p className="text-xs text-[#8FB3C2] m-0">
                    Acesso direto para visualizar classificações, capturas, insígnias e duplas sem precisar de senha.
                  </p>
                  <button type="submit" className="px-btn px-btn-on w-full min-h-11">
                    ENTRAR COMO VISITANTE →
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAdminEnter} className="space-y-4">
                  <div>
                    <label className="px-label block mb-1.5">Login de Administrador</label>
                    <input
                      type="text"
                      value={adminUser}
                      onChange={(e) => setAdminUser(e.target.value)}
                      placeholder="Digite o login"
                      className="px-input"
                    />
                  </div>
                  <div>
                    <label className="px-label block mb-1.5">Senha</label>
                    <input
                      type="password"
                      value={adminPass}
                      onChange={(e) => setAdminPass(e.target.value)}
                      placeholder="Digite a senha"
                      className="px-input"
                    />
                  </div>

                  {error && (
                    <div className="px-3.5 py-2 text-xs font-semibold border-2 bg-[#2A1215] border-[#8A3A34] text-[#F0A39C]">
                      {error}
                    </div>
                  )}

                  <button type="submit" className="px-btn px-btn-gold w-full min-h-11">
                    ENTRAR COMO ADMIN →
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* grama alta + rodapé */}
        <svg aria-hidden="true" width="100%" height="28" className="block">
          <defs>
            <pattern id="grass-welcome" width="16" height="28" patternUnits="userSpaceOnUse">
              <rect x="0" y="20" width="16" height="8" fill="#2F5E3A" />
              <rect x="2" y="10" width="2" height="10" fill="#5DBE62" />
              <rect x="4" y="14" width="2" height="6" fill="#3E8C4A" />
              <rect x="8" y="6" width="2" height="14" fill="#5DBE62" />
              <rect x="10" y="12" width="2" height="8" fill="#3E8C4A" />
              <rect x="13" y="14" width="2" height="6" fill="#5DBE62" />
            </pattern>
          </defs>
          <rect width="100%" height="28" fill="url(#grass-welcome)" />
        </svg>
        <footer className="flex flex-wrap justify-between gap-3 px-5 sm:px-8 py-4 bg-[#2F5E3A] font-mono text-xs text-[#DDF2DF]">
          <span>Bigodemon — feito pelos amigos, para os amigos</span>
          <span>Cobblemon · {SERVER_IP}</span>
        </footer>
      </div>
    </div>
  );
}