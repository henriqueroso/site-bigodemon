'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { POKEMON_TYPES, typeInfo } from '@/lib/tipos';
import type { Dupla, RegisteredPlayer } from '@/lib/store';

const TOTAL_DEX = 1025;
const TEST_POKEMON_ID = 25;

interface DexEntry {
  id: number;
  name: string;
  types: string[];
}

function formatName(slug: string) {
  return slug
    .split('-')
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ''))
    .join(' ');
}

function normalizeTypeId(rawType: string): string {
  const lower = rawType.trim().toLowerCase();
  const ptMap: Record<string, string> = {
    normal: 'normal',
    fighting: 'lutador',
    flying: 'voador',
    poison: 'venenoso',
    ground: 'terrestre',
    rock: 'pedra',
    bug: 'inseto',
    ghost: 'fantasma',
    steel: 'aço',
    fire: 'fogo',
    water: 'água',
    grass: 'grama',
    electric: 'elétrico',
    psychic: 'psíquico',
    ice: 'gelo',
    dragon: 'dragão',
    dark: 'sombrio',
    fairy: 'fada',
  };
  return ptMap[lower] ?? lower;
}

export function BigodedexTesteView({
  players,
  duplas = [],
}: {
  players: RegisteredPlayer[];
  duplas?: Dupla[];
}) {
  const [entries, setEntries] = useState<DexEntry[]>(() =>
    Array.from({ length: TOTAL_DEX }, (_, i) => ({
      id: i + 1,
      name: i + 1 === TEST_POKEMON_ID ? 'Pikachu' : `Pokémon #${i + 1}`,
      types: i + 1 === TEST_POKEMON_ID ? ['electric'] : [],
    }))
  );
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const [listRes, typesRes] = await Promise.all([
          fetch(`https://pokeapi.co/api/v2/pokemon?limit=${TOTAL_DEX}&offset=0`),
          fetch('https://pokeapi.co/api/v2/type?limit=30'),
        ]);
        if (!listRes.ok || !typesRes.ok) return;

        const listData = await listRes.json();
        const typesData = await typesRes.json();

        const names = new Map<number, string>();
        for (const item of listData?.results ?? []) {
          const match = String(item?.url ?? '').match(/\/pokemon\/(\d+)\/?$/);
          const id = match ? Number(match[1]) : NaN;
          if (Number.isFinite(id) && id >= 1 && id <= TOTAL_DEX) {
            names.set(id, formatName(String(item.name ?? `pokemon-${id}`)));
          }
        }

        const typesById = new Map<number, string[]>();
        const validTypes = (typesData?.results ?? []).filter(
          (t: { name?: string; url?: string }) =>
            t?.name && t?.url && t.name !== 'unknown' && t.name !== 'stellar'
        );

        await Promise.all(
          validTypes.map(async (t: { name: string; url: string }) => {
            try {
              const r = await fetch(t.url);
              if (!r.ok) return;
              const d = await r.json();
              const norm = normalizeTypeId(String(d?.name ?? t.name));
              for (const p of d?.pokemon ?? []) {
                const match = String(p?.pokemon?.url ?? '').match(/\/pokemon\/(\d+)\/?$/);
                const id = match ? Number(match[1]) : NaN;
                if (Number.isFinite(id) && id >= 1 && id <= TOTAL_DEX) {
                  const arr = typesById.get(id) ?? [];
                  if (!arr.includes(norm)) {
                    arr.push(norm);
                    typesById.set(id, arr);
                  }
                }
              }
            } catch {
              // ignora tipo com falha
            }
          })
        );

        if (!alive) return;
        setEntries(
          Array.from({ length: TOTAL_DEX }, (_, i) => {
            const id = i + 1;
            return {
              id,
              name: names.get(id) ?? `Pokémon #${id}`,
              types: typesById.get(id) ?? [],
            };
          })
        );
      } catch {
        // mantém lista inicial
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, []);

  const tipoOfPlayer = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const d of duplas) {
      if (d.players[0]) map.set(d.players[0].minecraft_uuid, d.tipos[0] ?? null);
      if (d.players[1]) map.set(d.players[1].minecraft_uuid, d.tipos[1] ?? null);
    }
    return map;
  }, [duplas]);

  const testRegistrar = players[0] ?? null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const targetType = typeFilter ? normalizeTypeId(typeFilter) : '';
    return entries.filter((item) => {
      if (targetType && !item.types.includes(targetType)) return false;
      if (q) {
        const byName = item.name.toLowerCase().includes(q);
        const byNum = String(item.id).includes(q.replace('#', ''));
        if (!byName && !byNum) return false;
      }
      return true;
    });
  }, [entries, search, typeFilter]);

  return (
    <section className="px-panel p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#1F4458] pb-4">
        <div>
          <span className="font-pixel text-[11px] text-[#F2C94C] uppercase">
            TESTE DA BIGODEDEX (#0025 REGISTRADO)
          </span>
          <h2 className="px-title text-xl sm:text-2xl mt-1">Bigodedex Teste</h2>
        </div>
        <span className="font-pixel text-[11px] px-3 py-1.5 bg-[#0D2232] border-2 border-[#2C5A70] text-[#9BE7A8]">
          {testRegistrar ? '1 / 1025' : '0 / 1025'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou #número..."
          className="px-input"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-input cursor-pointer"
        >
          <option value="">Todos os tipos</option>
          {POKEMON_TYPES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.icon} {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
        {filtered.map((item) => {
          const unlocked = item.id === TEST_POKEMON_ID && Boolean(testRegistrar);
          const sprite = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${item.id}.png`;

          const body = (
            <>
              <div className="flex items-center justify-between gap-1">
                <span className="font-pixel text-[10px] text-[#8FB3C2]">
                  #{String(item.id).padStart(4, '0')}
                </span>
                <span
                  className={`font-pixel text-[9px] px-1.5 py-0.5 ${
                    unlocked
                      ? 'bg-[#0E2A20] text-[#9BE7A8] border border-[#2E6A45]'
                      : 'bg-[#0D2232] text-[#8FB3C2] border border-[#2C5A70]'
                  }`}
                >
                  {unlocked ? 'REGISTRADO' : 'PENDENTE'}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center py-1">
                <img
                  src={sprite}
                  alt={item.name}
                  className={`w-16 h-16 object-contain pixelated ${
                    unlocked ? '' : 'brightness-0 invert opacity-25'
                  }`}
                  loading="lazy"
                />
                <span className="font-semibold text-sm text-white mt-1 text-center">
                  {item.name}
                </span>
                {item.types.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1 mt-1.5">
                    {item.types.map((tId) => {
                      const info = typeInfo(tId);
                      return (
                        <span
                          key={tId}
                          className="font-pixel text-[9px] uppercase px-1.5 py-0.5"
                          style={
                            info
                              ? { background: info.bg, color: info.fg }
                              : { background: '#0D2232', color: '#E6F4F8' }
                          }
                        >
                          {info ? `${info.icon} ${info.name}` : tId}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[#1F4458] text-center">
                {unlocked && testRegistrar ? (
                  <span className="inline-flex items-center gap-1 bg-[#0D2232] border border-[#2C5A70] px-1.5 py-0.5 text-[10px] text-[#E6F4F8]">
                    <PlayerAvatar
                      username={testRegistrar.username}
                      skinUrl={testRegistrar.skinUrl}
                      size={14}
                      className="w-3.5 h-3.5 rounded-none!"
                    />
                    <span>{testRegistrar.username}</span>
                    {tipoOfPlayer.get(testRegistrar.minecraft_uuid) && (
                      <span className="text-[#F2C94C]">
                        · {tipoOfPlayer.get(testRegistrar.minecraft_uuid)}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-[11px] text-[#8FB3C2]">Ainda não registrado</span>
                )}
              </div>
            </>
          );

          if (unlocked) {
            return (
              <Link
                key={item.id}
                href={`/dex/${item.id}`}
                className="px-card p-3 flex flex-col justify-between gap-2.5 border-[#5DBE62] hover:border-[#F2C94C] transition no-underline"
              >
                {body}
              </Link>
            );
          }

          return (
            <div
              key={item.id}
              aria-disabled="true"
              className="px-card p-3 flex flex-col justify-between gap-2.5 border-[#2C5A70] opacity-80 select-none"
            >
              {body}
            </div>
          );
        })}
      </div>
    </section>
  );
}