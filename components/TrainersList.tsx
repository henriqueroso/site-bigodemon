'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PlayerRegistry } from '@/components/PlayerRegistry';
import { SkinModel3D } from '@/components/SkinModel3D';
import { typeInfo } from '@/lib/tipos';
import type { Dupla, RegisteredPlayer } from '@/lib/store';

function PlayerTypeBadge({ tipoId }: { tipoId: string | null | undefined }) {
  const tipo = typeInfo(tipoId);
  if (!tipo) {
    return (
      <span className="font-pixel text-[10px] px-2 py-0.5 border border-dashed border-[#2C5A70] text-[#8FB3C2] shrink-0">
        SEM TIPO
      </span>
    );
  }
  return (
    <span
      className="font-pixel text-[10px] uppercase px-2 py-0.5 shrink-0"
      style={{ background: tipo.bg, color: tipo.fg }}
    >
      {tipo.icon} {tipo.name}
    </span>
  );
}

export function TrainersList({
  players,
  duplas = [],
}: {
  players: RegisteredPlayer[];
  duplas?: Dupla[];
}) {
  const [hoveredUuid, setHoveredUuid] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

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

  const tipoOf = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const d of duplas) {
      if (d.players[0]) map.set(d.players[0].minecraft_uuid, d.tipos[0] ?? null);
      if (d.players[1]) map.set(d.players[1].minecraft_uuid, d.tipos[1] ?? null);
    }
    return map;
  }, [duplas]);

  if (isAdmin) {
    return <PlayerRegistry initialPlayers={players} />;
  }

  return (
    <section className="px-panel p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-3 border-b-2 border-[#1F4458] pb-4">
        <div>
          <span className="font-pixel text-[11px] text-[#F2C94C] tracking-[.08em] uppercase">
            TREINADORES
          </span>
          <h2 className="px-title text-xl sm:text-2xl mt-1">Lista de Treinadores</h2>
        </div>
        <span className="font-pixel text-[11px] px-3 py-1.5 bg-[#0D2232] border-2 border-[#2C5A70] text-[#F2C94C]">
          {players.length} PLAYERS
        </span>
      </div>

      {players.length === 0 ? (
        <div className="text-center py-10 text-sm text-[#8FB3C2] border-2 border-dashed border-[#2C5A70]">
          Nenhum treinador cadastrado ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {players.map((p) => {
            const expanded = hoveredUuid === p.minecraft_uuid;
            const tipoId = tipoOf.get(p.minecraft_uuid);
            return (
              <div
                key={p.minecraft_uuid}
                onMouseEnter={() => setHoveredUuid(p.minecraft_uuid)}
                onMouseLeave={() => setHoveredUuid((cur) => (cur === p.minecraft_uuid ? null : cur))}
                className={`px-card transition-all duration-150 ${
                  expanded
                    ? 'p-4 border-[#F2C94C] shadow-[5px_5px_0_#04090D]'
                    : 'p-3 border-[#2C5A70]'
                }`}
              >
                <Link
                  href={`/player/${p.minecraft_uuid}`}
                  className="flex flex-col gap-3 no-underline text-white hover:text-white"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-3 min-w-0">
                      {!expanded && (
                        <PlayerAvatar
                          username={p.username}
                          skinUrl={p.skinUrl}
                          size={36}
                          className="w-9 h-9 rounded-none! shrink-0"
                        />
                      )}
                      <span className={`font-semibold truncate ${expanded ? 'font-pixel text-sm text-[#F2C94C]' : 'text-sm'}`}>
                        {p.username}
                      </span>
                    </div>
                    <PlayerTypeBadge tipoId={tipoId} />
                  </div>

                  {expanded && (
                    <div className="pt-2 border-t-2 border-[#1F4458] flex flex-col items-center justify-end relative overflow-hidden bg-[#0D2232] px-2 pt-3 pb-2">
                      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-[#163A2A] border-t-2 border-[#2F5E3A]" />
                      <div className="relative w-full flex justify-center">
                        <SkinModel3D username={p.username} skinUrl={p.skinUrl} />
                      </div>
                      <div className="relative w-[170px] max-w-full h-5 mt-2 rounded-[50%] bg-[#2F5E3A] shadow-[inset_0_-4px_0_#234A2C,0_0_0_2px_#5DBE62]" />
                    </div>
                  )}
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}