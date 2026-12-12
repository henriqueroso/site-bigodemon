'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { DEX_TOTAL, fmt, pad } from '@/lib/visual';

interface CaughtSpecies {
  dex: number | null;
  species: string;
  count: number;
  hasShiny: boolean;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

function getSpriteUrl(dex: number | null, shiny: boolean): string | null {
  if (!dex || dex < 1) return null;
  const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
  return shiny ? `${base}/shiny/${dex}.png` : `${base}/${dex}.png`;
}

export function PlayerPokedexCard({
  playerUuid,
  fallbackSpeciesCount,
}: {
  playerUuid: string;
  fallbackSpeciesCount?: number | null;
}) {
  const [items, setItems] = useState<CaughtSpecies[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;

    const loadPlayerDex = async () => {
      if (!supabaseUrl || !supabaseAnonKey) {
        if (alive) setLoading(false);
        return;
      }

      try {
        const supabase = createClient(supabaseUrl, supabaseAnonKey);
        const { data, error } = await supabase
          .from('stat_events')
          .select('category, metadata')
          .eq('minecraft_uuid', playerUuid)
          .in('category', [
            'capture',
            'shiny_capture',
            'legendary_capture',
            'mythical_capture',
            'ultra_beast_capture',
          ]);

        if (error || !Array.isArray(data)) {
          if (alive) setLoading(false);
          return;
        }

        const map = new Map<string, CaughtSpecies>();

        for (const row of data) {
          const meta =
            row && typeof row.metadata === 'object' && row.metadata !== null
              ? (row.metadata as Record<string, unknown>)
              : {};

          const rawDex =
            typeof meta.dex === 'number'
              ? meta.dex
              : typeof meta.national_dex === 'number'
                ? meta.national_dex
                : null;

          const rawSpecies =
            typeof meta.species === 'string' && meta.species.trim()
              ? meta.species.trim()
              : typeof meta.pokemon === 'string' && meta.pokemon.trim()
                ? meta.pokemon.trim()
                : rawDex
                  ? `Pokémon #${rawDex}`
                  : null;

          if (!rawSpecies) continue;

          const key = rawDex ? `dex-${rawDex}` : rawSpecies.toLowerCase();
          const isShiny = Boolean(meta.shiny) || row.category === 'shiny_capture';
          const current = map.get(key);

          if (!current) {
            map.set(key, {
              dex: rawDex,
              species: rawSpecies,
              count: 1,
              hasShiny: isShiny,
            });
          } else {
            current.count += 1;
            if (isShiny) current.hasShiny = true;
          }
        }

        const sorted = Array.from(map.values()).sort((a, b) => {
          if (a.dex && b.dex) return a.dex - b.dex;
          if (a.dex) return -1;
          if (b.dex) return 1;
          return a.species.localeCompare(b.species);
        });

        if (alive) {
          setItems(sorted);
          setLoading(false);
        }
      } catch {
        if (alive) setLoading(false);
      }
    };

    loadPlayerDex();
    return () => {
      alive = false;
    };
  }, [playerUuid]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.species.toLowerCase().includes(q) ||
        (item.dex ? String(item.dex).includes(q) : false)
    );
  }, [items, query]);

  const registeredCount = items.length > 0 ? items.length : (fallbackSpeciesCount ?? 0);
  const pct = Math.min(100, (registeredCount / DEX_TOTAL) * 100);

  return (
    <div className="bg-[#10283A] border-2 border-[#2C5A70] px-[18px] py-4 flex flex-col gap-3 flex-1">
      <div className="flex items-center justify-between gap-2">
        <h2 className="px-label m-0 text-[13px]!">POKÉDEX DO TREINADOR</h2>
        <span className="font-mono text-xs text-[#8EDB92]">
          {fmt(registeredCount)}/{DEX_TOTAL}
        </span>
      </div>

      <div className="px-bar" style={{ ['--c' as string]: '#4A90DA' }}>
        <i style={{ width: `${pct}%` }} />
      </div>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar espécie ou #dex..."
        aria-label="Filtrar Pokémon da Pokédex do treinador"
        className="w-full bg-[#0D2232] border-2 border-[#2C5A70] focus:border-[#5FC3DC] outline-none px-2.5 py-1.5 font-mono text-xs text-white placeholder:text-[#6D94A6]"
      />

      {loading ? (
        <div className="py-6 text-center font-pixel text-xs text-[#8FB3C2]">
          CARREGANDO POKÉDEX...
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-well border-dashed px-3.5 py-5 text-center text-xs text-[#8FB3C2]">
          {items.length === 0
            ? 'Nenhuma espécie registrada na Pokédex ainda.'
            : 'Nenhum Pokémon encontrado com esse filtro.'}
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[260px] overflow-y-auto pr-1">
          {filtered.map((item) => {
            const sprite = getSpriteUrl(item.dex, item.hasShiny);
            const content = (
              <div
                className="bg-[#0D2232] border-2 p-2 flex flex-col items-center text-center gap-1 hover:border-[#5FC3DC] transition-colors"
                style={{ borderColor: item.hasShiny ? '#F2C94C' : '#2C5A70' }}
              >
                <span className="font-mono text-[10px] text-[#8FB3C2] w-full flex justify-between">
                  <span>{item.dex ? `#${pad(item.dex, 3)}` : '—'}</span>
                  {item.hasShiny && <span className="text-[#F2C94C]">★</span>}
                </span>
                {sprite ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sprite}
                    alt={item.species}
                    className="w-10 h-10 object-contain pixelated"
                  />
                ) : (
                  <div className="w-10 h-10 flex items-center justify-center font-pixel text-xs text-[#8FB3C2]">
                    ?
                  </div>
                )}
                <span className="font-pixel text-[10px] leading-tight text-white truncate w-full">
                  {item.species}
                </span>
              </div>
            );

            return item.dex ? (
              <Link
                key={`${item.dex ?? item.species}`}
                href={`/dex/${item.dex}`}
                className="no-underline text-white hover:text-white"
                title={`${item.species} (${item.count}x)`}
              >
                {content}
              </Link>
            ) : (
              <div key={item.species} title={`${item.species} (${item.count}x)`}>
                {content}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}