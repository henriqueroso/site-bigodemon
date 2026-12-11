'use client';

import { useEffect, useState } from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { POKEMON_TYPES, typeInfo } from '@/lib/tipos';
import type { Dupla, RegisteredPlayer } from '@/lib/store';

export function DuplasManager({
  initialDuplas,
  players,
}: {
  initialDuplas: Dupla[];
  players: RegisteredPlayer[];
}) {
  const [duplas, setDuplas] = useState<Dupla[]>(initialDuplas);
  const [isAdmin, setIsAdmin] = useState(false);
  const [j1, setJ1] = useState('');
  const [j2, setJ2] = useState('');
  const [nome, setNome] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const syncAuth = () => {
      setIsAdmin(window.localStorage.getItem('bigodemon_admin') === '1');
    };
    syncAuth();
    window.addEventListener('bigodemon-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('bigodemon-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const used = new Set(duplas.flatMap((d) => d.players.map((p) => p.minecraft_uuid)));
  const free = players.filter((p) => !used.has(p.minecraft_uuid));

  const call = async (method: string, url: string, body?: unknown) => {
    if (!isAdmin) {
      setError('Apenas administradores podem editar duplas e tipos.');
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Algo deu errado.');
        return false;
      }
      setDuplas(data.duplas);
      return true;
    } catch {
      setError('Erro de conexão.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const form = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await call('POST', '/api/duplas', { jogador1: j1, jogador2: j2, nome })) {
      setJ1('');
      setJ2('');
      setNome('');
    }
  };

  const orderedDuplas = (() => {
    const list = [...duplas];
    const a = list.findIndex((d) => d.nome === 'Hectu & LucasBoyDz7');
    const b = list.findIndex((d) => d.nome === 'Paludett & seven255');
    if (a !== -1 && b !== -1) [list[a], list[b]] = [list[b], list[a]];
    return list;
  })();

  const selectCls = 'px-input';

  return (
    <section className="px-panel p-5 sm:p-6 space-y-6">
      <div className="flex items-center justify-between gap-3 border-b-2 border-[#1F4458] pb-4">
        <div>
          <span className="font-pixel text-[11px] text-[#F2C94C] tracking-[.08em] uppercase">DUPLAS • TIPOS</span>
          <h2 className="px-title text-xl sm:text-2xl mt-1.5">Duplas &amp; Tipos</h2>
          <p className="text-sm text-[#A9C7D2] mt-1">
            {isAdmin
              ? 'Forme as duplas e escolha o tipo de cada integrante.'
              : 'Visualização das duplas formadas. Entre como administrador para editar.'}
          </p>
        </div>
        <span className="font-pixel text-[11px] px-3 py-1.5 bg-[#0D2232] border-2 border-[#2C5A70] text-[#F2C94C]">
          {duplas.length} DUPLAS
        </span>
      </div>

      {isAdmin && (
        <form onSubmit={form} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="px-label block mb-1.5">Integrante 1</label>
            <select value={j1} onChange={(e) => setJ1(e.target.value)} className={selectCls}>
              <option value="">Escolher...</option>
              {free.filter((p) => p.minecraft_uuid !== j2).map((p) => (
                <option key={p.minecraft_uuid} value={p.minecraft_uuid}>{p.username}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="px-label block mb-1.5">Integrante 2</label>
            <select value={j2} onChange={(e) => setJ2(e.target.value)} className={selectCls}>
              <option value="">Escolher...</option>
              {free.filter((p) => p.minecraft_uuid !== j1).map((p) => (
                <option key={p.minecraft_uuid} value={p.minecraft_uuid}>{p.username}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="px-label block mb-1.5">Nome (opcional)</label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Os Tubarões"
              className={selectCls}
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={busy || !j1 || !j2}
              className="px-btn px-btn-gold w-full min-h-11"
            >
              + FORMAR DUPLA
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="px-4 py-2.5 text-sm font-semibold border-2 bg-[#2A1215] border-[#8A3A34] text-[#F0A39C]">
          {error}
        </div>
      )}

      {orderedDuplas.length === 0 ? (
        <div className="text-center py-10 text-sm text-[#8FB3C2] border-2 border-dashed border-[#2C5A70]">
          Nenhuma dupla ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {orderedDuplas.map((d) => (
            <div key={d.id} className="px-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="px-title text-base truncate">{d.nome}</h3>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => confirm(`Desfazer a dupla "${d.nome}"?`) && call('DELETE', `/api/duplas?id=${d.id}`)}
                    className="px-btn px-btn-danger min-h-8! px-2.5! text-[11px]! shrink-0"
                  >
                    Desfazer
                  </button>
                )}
              </div>
              {([0, 1] as const).map((i) => {
                const p = d.players[i];
                const tipo = typeInfo(d.tipos[i]);
                return (
                  <div
                    key={p.minecraft_uuid}
                    className="flex items-center gap-3 border-2 p-2.5 bg-[#0D2232]"
                    style={{ borderColor: tipo ? tipo.bg : '#2C5A70', boxShadow: tipo ? `inset 6px 0 0 ${tipo.bg}` : undefined }}
                  >
                    <PlayerAvatar username={p.username} skinUrl={p.skinUrl} size={40} className="w-10 h-10 rounded-none! ml-1.5" />
                    <span className="font-semibold text-sm text-white truncate flex-1">{p.username}</span>
                    {isAdmin ? (
                      <select
                        value={d.tipos[i] ?? ''}
                        disabled={busy}
                        onChange={(e) => call('PATCH', '/api/duplas', { id: d.id, slot: i + 1, tipo: e.target.value })}
                        className="px-input w-auto! py-1.5! px-2! text-xs! cursor-pointer"
                      >
                        <option value="">Sem tipo</option>
                        {POKEMON_TYPES.map((t) => (
                          <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-pixel text-[11px] px-2 py-1 border border-[#2C5A70] text-[#E6F4F8]">
                        {tipo ? `${tipo.icon} ${tipo.name}` : 'Sem tipo'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}