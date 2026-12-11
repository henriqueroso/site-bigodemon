'use client';

import { useState } from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { POKEMON_TYPES } from '@/lib/tipos';
import type { Dupla, RegisteredPlayer } from '@/lib/store';

export function DuplasManager({
  initialDuplas,
  players,
}: {
  initialDuplas: Dupla[];
  players: RegisteredPlayer[];
}) {
  const [duplas, setDuplas] = useState<Dupla[]>(initialDuplas);
  const [j1, setJ1] = useState('');
  const [j2, setJ2] = useState('');
  const [nome, setNome] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const used = new Set(duplas.flatMap((d) => d.players.map((p) => p.minecraft_uuid)));
  const free = players.filter((p) => !used.has(p.minecraft_uuid));

  const call = async (method: string, url: string, body?: unknown) => {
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

  const selectCls =
    'w-full bg-[#050e19] border border-sky-400/30 focus:border-sky-300 rounded-xl px-3 py-2.5 text-sm text-white outline-none';

  return (
    <section className="dex-frame rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex items-center justify-between gap-3 border-b border-sky-400/20 pb-4">
        <div>
          <span className="font-pixel text-[10px] text-sky-300 uppercase">DUPLAS • TIPOS</span>
          <h2 className="text-xl sm:text-2xl font-black text-white mt-1">Duplas &amp; Tipos</h2>
          <p className="text-xs text-sky-200/70 mt-0.5">
            Forme as duplas e escolha o tipo de cada integrante.
          </p>
        </div>
        <span className="font-pixel text-[11px] px-3 py-1.5 rounded-lg bg-[#05101d] border border-sky-400/30 text-sky-300">
          {duplas.length} DUPLAS
        </span>
      </div>

      <form onSubmit={form} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-3">
          <label className="block text-xs font-bold text-sky-200 mb-1.5">Integrante 1</label>
          <select value={j1} onChange={(e) => setJ1(e.target.value)} className={selectCls}>
            <option value="">Escolher...</option>
            {free.filter((p) => p.minecraft_uuid !== j2).map((p) => (
              <option key={p.minecraft_uuid} value={p.minecraft_uuid}>{p.username}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-bold text-sky-200 mb-1.5">Integrante 2</label>
          <select value={j2} onChange={(e) => setJ2(e.target.value)} className={selectCls}>
            <option value="">Escolher...</option>
            {free.filter((p) => p.minecraft_uuid !== j1).map((p) => (
              <option key={p.minecraft_uuid} value={p.minecraft_uuid}>{p.username}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-bold text-sky-200 mb-1.5">Nome (opcional)</label>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: Os Tubarões"
            className={selectCls + ' placeholder:text-sky-200/35'}
          />
        </div>
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={busy || !j1 || !j2}
            className="w-full py-2.5 px-4 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-pixel text-xs font-bold transition disabled:opacity-50 cursor-pointer"
          >
            + FORMAR DUPLA
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl px-4 py-2.5 text-xs font-bold border bg-rose-500/15 border-rose-400/40 text-rose-300">
          {error}
        </div>
      )}

      {duplas.length === 0 ? (
        <div className="text-center py-10 text-xs text-sky-200/60 border border-dashed border-sky-400/25 rounded-xl">
          Nenhuma dupla ainda. Escolha dois players acima.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {duplas.map((d) => (
            <div key={d.id} className="dex-card rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-black text-white truncate">{d.nome}</h3>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => confirm(`Desfazer a dupla "${d.nome}"?`) && call('DELETE', `/api/duplas?id=${d.id}`)}
                  className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition cursor-pointer shrink-0"
                >
                  Desfazer
                </button>
              </div>
              {([0, 1] as const).map((i) => {
                const p = d.players[i];
                const tipo = POKEMON_TYPES.find((t) => t.id === d.tipos[i]);
                return (
                  <div
                    key={p.minecraft_uuid}
                    className={`flex items-center gap-3 rounded-xl border p-2.5 bg-gradient-to-r ${
                      tipo ? `${tipo.color} ${tipo.border}` : 'from-slate-900 to-slate-950 border-sky-400/20'
                    }`}
                  >
                    <PlayerAvatar username={p.username} skinUrl={p.skinUrl} size={40} className="w-10 h-10 border border-sky-400/25" />
                    <span className="font-bold text-sm text-white truncate flex-1">{p.username}</span>
                    <select
                      value={d.tipos[i] ?? ''}
                      disabled={busy}
                      onChange={(e) => call('PATCH', '/api/duplas', { id: d.id, slot: i + 1, tipo: e.target.value })}
                      className="bg-[#050e19] border border-sky-400/30 rounded-lg px-2 py-1.5 text-xs text-white outline-none cursor-pointer"
                    >
                      <option value="">Sem tipo</option>
                      {POKEMON_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
                      ))}
                    </select>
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
