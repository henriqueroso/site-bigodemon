'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { DEX_TOTAL, fmt, pad } from '@/lib/visual';

interface CaughtRecord {
  dex: number;
  name: string;
  shiny: boolean;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

const ALL_DEX_IDS = Array.from({ length: DEX_TOTAL }, (_, idx) => idx + 1);

const FORM_SUFFIXES = new Set([
  'altered',
  'amped',
  'low key',
  'origin',
  'sky',
  'land',
  'therian',
  'incarnate',
  'aria',
  'pirouette',
  'standard',
  'zen',
  'galar',
  'galarian',
  'alola',
  'alolan',
  'hisui',
  'hisuian',
  'paldea',
  'paldean',
  'normal',
  'attack',
  'defense',
  'speed',
  'plant',
  'sandy',
  'trash',
  'ordinary',
  'resolute',
  'blade',
  'shield',
  'average',
  'small',
  'large',
  'super',
  'baile',
  'pom pom',
  'pau',
  'sensu',
  'midday',
  'midnight',
  'dusk',
  'solo',
  'school',
  'meteor',
  'red meteor',
  'orange meteor',
  'yellow meteor',
  'green meteor',
  'blue meteor',
  'indigo meteor',
  'violet meteor',
  'crowned',
  'ice',
  'shadow',
  'single strike',
  'rapid strike',
  'full belly',
  'hangry',
  'hero',
  'zero',
  'curly',
  'droopy',
  'stretchy',
  'roaming',
  'chest',
  'hearthflame',
  'wellspring',
  'cornerstone',
  'terastal',
  'stellar',
]);

function formatPokemonName(raw: string, dex: number): string {
  const cleaned = raw.replace(/[-_]+/g, ' ').trim();
  if (!cleaned) return `#${pad(dex, 3)}`;

  const titled = cleaned
    .split(/\s+/)
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1).toLowerCase() : ''))
    .join(' ');

  if (titled === 'Ho Oh') return 'Ho-Oh';
  if (titled === 'Porygon Z') return 'Porygon-Z';
  if (titled === 'Jangmo O') return 'Jangmo-o';
  if (titled === 'Hakamo O') return 'Hakamo-o';
  if (titled === 'Kommo O') return 'Kommo-o';

  const lower = titled.toLowerCase();
  for (const suffix of FORM_SUFFIXES) {
    const marker = ` ${suffix}`;
    if (lower.endsWith(marker) && titled.length > marker.length) {
      return titled.slice(0, titled.length - marker.length).trim();
    }
  }

  return titled;
}

function spriteUrl(dex: number, shiny: boolean): string {
  const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
  return shiny ? `${base}/shiny/${dex}.png` : `${base}/${dex}.png`;
}

export function PlayerPokedexCard({
  playerUuid,
  initialEvents = [],
  fallbackSpeciesCount,
}: {
  playerUuid: string;
  initialEvents?: Array<{
    category?: string;
    metadata?: Record<string, unknown> | null;
  }>;
  fallbackSpeciesCount?: number | null;
}) {
  const [registeredMap, setRegisteredMap] = useState<
    Map<number, { shiny: boolean; name?: string }>
  >(() => {
    const initial = new Map<number, { shiny: boolean; name?: string }>();
    for (const ev of initialEvents) {
      const meta = ev?.metadata ?? {};
      const dex =
        typeof meta.dex === 'number'
          ? meta.dex
          : typeof meta.national_dex === 'number'
            ? meta.national_dex
            : null;
      if (dex && dex >= 1 && dex <= DEX_TOTAL) {
        const isShiny = Boolean(meta.shiny) || ev.category === 'shiny_capture';
        const speciesName =
          typeof meta.species === 'string' && meta.species.trim()
            ? formatPokemonName(meta.species.trim(), dex)
            : typeof meta.pokemon === 'string' && meta.pokemon.trim()
              ? formatPokemonName(meta.pokemon.trim(), dex)
              : undefined;
        const prev = initial.get(dex);
        initial.set(dex, {
          shiny: Boolean(prev?.shiny) || isShiny,
          name: speciesName ?? prev?.name,
        });
      }
    }
    return initial;
  });
  const [dexNames, setDexNames] = useState<Record<number, string>>({});
  const [onlyRegistered, setOnlyRegistered] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let alive = true;
    fetch(`https://pokeapi.co/api/v2/pokemon?limit=${DEX_TOTAL}&offset=0`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { results?: Array<{ name: string; url: string }> } | null) => {
        if (!alive || !Array.isArray(data?.results)) return;
        const map: Record<number, string> = {};
        data.results.forEach((item, idx) => {
          map[idx + 1] = formatPokemonName(item.name, idx + 1);
        });
        setDexNames(map);
      })
      .catch(() => {
        // ignora falha de rede e mantém nomes dos eventos ou número da dex
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    const loadPlayerRecords = async () => {
      if (!supabaseUrl || !supabaseAnonKey || !playerUuid) return;

      try {
        const supabase = createClient(supabaseUrl, supabaseAnonKey);
        const map = new Map<number, { shiny: boolean; name?: string }>();

        const { data: eventsData } = await supabase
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

        if (Array.isArray(eventsData)) {
          for (const row of eventsData) {
            const meta =
              row && typeof row.metadata === 'object' && row.metadata !== null
                ? (row.metadata as Record<string, unknown>)
                : {};
            const dex =
              typeof meta.dex === 'number'
                ? meta.dex
                : typeof meta.national_dex === 'number'
                  ? meta.national_dex
                  : null;
            if (dex && dex >= 1 && dex <= DEX_TOTAL) {
              const isShiny = Boolean(meta.shiny) || row.category === 'shiny_capture';
              const speciesName =
                typeof meta.species === 'string' && meta.species.trim()
                  ? formatPokemonName(meta.species.trim(), dex)
                  : typeof meta.pokemon === 'string' && meta.pokemon.trim()
                    ? formatPokemonName(meta.pokemon.trim(), dex)
                    : undefined;
              const prev = map.get(dex);
              map.set(dex, {
                shiny: Boolean(prev?.shiny) || isShiny,
                name: speciesName ?? prev?.name,
              });
            }
          }
        }

        const { data: playerDexData, error: playerDexError } = await supabase
          .from('player_pokedex')
          .select('dex_number, dex, pokemon_id, shiny, is_shiny')
          .eq('minecraft_uuid', playerUuid);

        if (!playerDexError && Array.isArray(playerDexData)) {
          for (const entry of playerDexData) {
            const rawDex =
              typeof entry.dex_number === 'number'
                ? entry.dex_number
                : typeof entry.dex === 'number'
                  ? entry.dex
                  : typeof entry.pokemon_id === 'number'
                    ? entry.pokemon_id
                    : null;
            if (rawDex && rawDex >= 1 && rawDex <= DEX_TOTAL) {
              const isShiny = Boolean(entry.shiny) || Boolean(entry.is_shiny);
              const prev = map.get(rawDex);
              map.set(rawDex, {
                shiny: Boolean(prev?.shiny) || isShiny,
                name: prev?.name,
              });
            }
          }
        }

        if (alive && map.size > 0) {
          setRegisteredMap(map);
        }
      } catch {
        // mantém o que já foi carregado
      }
    };

    loadPlayerRecords();
    return () => {
      alive = false;
    };
  }, [playerUuid]);

  const registeredCount =
    0 < registeredMap.size ? registeredMap.size : Math.max(0, fallbackSpeciesCount ?? 0);
  const pct = Math.min(100, (registeredCount / DEX_TOTAL) * 100);

  const caughtList: CaughtRecord[] = useMemo(() => {
    const term = searchQuery.replace('#', '').trim().toLowerCase();

    return ALL_DEX_IDS
      .map((id) => {
        const reg = registeredMap.get(id);
        const name = reg?.name ?? dexNames[id] ?? `#${pad(id, 3)}`;
        return {
          dex: id,
          name,
          shiny: Boolean(reg?.shiny),
        };
      })
      .filter((entry) => {
        const isReg = registeredMap.has(entry.dex);
        if (onlyRegistered && !isReg) return false;
        if (!term) return true;

        const padded3 = pad(entry.dex, 3);
        const padded4 = pad(entry.dex, 4);
        const matchesNumber =
          String(entry.dex).includes(term) ||
          padded3.includes(term) ||
          padded4.includes(term);
        const matchesName = entry.name.toLowerCase().includes(term);

        return matchesNumber || matchesName;
      });
  }, [registeredMap, dexNames, onlyRegistered, searchQuery]);

  return (
    <div className="bg-[#10283A] border-2 border-[#2C5A70] px-4 py-3.5 flex flex-col gap-3 w-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="px-label m-0 text-[13px]!">POKÉDEX DO TREINADOR</h2>
        <span className="font-mono text-xs text-[#8EDB92]">
          {fmt(registeredCount)}/{DEX_TOTAL}
        </span>
      </div>

      <div className="px-bar" style={{ ['--c' as string]: '#4A90DA' }}>
        <i style={{ width: `${pct}%` }} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Nome ou nº dex (ex: char, 004)..."
          aria-label="Buscar por nome ou número da Pokédex"
          className="w-56 max-w-full bg-[#0D2232] border-2 border-[#2C5A70] focus:border-[#5FC3DC] outline-none px-2.5 py-1 font-mono text-xs text-white placeholder:text-[#6D94A6]"
        />
        <button
          type="button"
          onClick={() => setOnlyRegistered((v) => !v)}
          className={`font-pixel text-[10px] px-2.5 py-1 border-2 cursor-pointer ${
            onlyRegistered
              ? 'bg-[#4A90DA] text-[#0B1A26] border-[#4A90DA]'
              : 'bg-[#0D2232] text-[#A9C7D2] border-[#2C5A70]'
          }`}
        >
          {onlyRegistered ? 'MOSTRANDO REGISTRADOS' : 'MOSTRAR TODOS (1025)'}
        </button>
      </div>

      {caughtList.length === 0 ? (
        <div className="px-well border-dashed px-3.5 py-4 text-center text-xs text-[#8FB3C2]">
          Nenhum Pokémon encontrado com esse filtro.
        </div>
      ) : (
        <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 gap-2 max-h-[236px] overflow-y-auto pr-1">
          {caughtList.map(({ dex, name, shiny }) => {
            const isRegistered = registeredMap.has(dex);
            return (
              <div
                key={dex}
                title={name}
                aria-label={`Pokémon #${pad(dex, 3)} ${name} ${isRegistered ? 'registrado' : 'não registrado'}`}
                className="relative aspect-square bg-[#0D2232] border-2 px-1 py-1.5 flex flex-col items-center justify-between select-none overflow-hidden"
                style={{
                  borderColor: isRegistered ? (shiny ? '#F2C94C' : '#2C5A70') : '#1B3848',
                }}
              >
                <span
                  className="self-start font-mono text-[10px] leading-none"
                  style={{ color: isRegistered ? '#A9C7D2' : '#4E7385' }}
                >
                  #{pad(dex, 3)}
                </span>

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={spriteUrl(dex, isRegistered && shiny)}
                  alt=""
                  loading="lazy"
                  className="w-9 h-9 object-contain pixelated"
                  style={
                    isRegistered
                      ? undefined
                      : {
                          filter:
                            'brightness(0) saturate(100%) invert(14%) sepia(14%) saturate(600%) hue-rotate(165deg)',
                        }
                  }
                />

                <span
                  className="font-pixel text-[9px] leading-none text-center truncate w-full"
                  style={{ color: isRegistered ? '#E6F4F8' : '#5D8396' }}
                >
                  {name}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}