'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { POKEMON_TYPES, typeInfo } from '@/lib/tipos';
import { getSupabaseReader } from '@/lib/supabase';
import type { Dupla, RegisteredPlayer } from '@/lib/store';

const TOTAL_DEX = 1025;
const CACHE_KEY = 'bigodedex_1025_types_v2';

export interface DexEntry {
  id: number;
  name: string;
  types?: string[];
  spriteUrl?: string;
}

interface CommunityDexItem {
  id: number;
  name: string;
  types: string[];
  spriteUrl: string;
  registeredBy: RegisteredPlayer[];
  capturedBy: RegisteredPlayer[];
  unlocked: boolean;
}

const KNOWN_TYPE_IDS = new Set(POKEMON_TYPES.map((t) => t.id.toLowerCase()));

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
  'disguised',
  'busted',
  'female',
  'male',
  '50',
  '10',
  'complete',
  'confined',
  'unbound',
  'phony',
  'antique',
  'counterfeit',
  'artisan',
  'unremarkable',
  'masterpiece',
  'family of four',
  'family of three',
  'two segment',
  'three segment',
  'green plumage',
  'blue plumage',
  'yellow plumage',
  'white plumage',
]);

function PixelPokeballIcon({ title = 'Capturado' }: { title?: string }) {
  return (
    <span
      title={title}
      aria-label={title}
      className="inline-flex items-center justify-center shrink-0"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className="pixelated block"
      >
        <rect x="4" y="0" width="4" height="1" fill="#E8473F" />
        <rect x="2" y="1" width="8" height="1" fill="#E8473F" />
        <rect x="1" y="2" width="10" height="1" fill="#E8473F" />
        <rect x="0" y="3" width="12" height="2" fill="#E8473F" />
        <rect x="0" y="5" width="12" height="1" fill="#0B1A26" />
        <rect x="0" y="6" width="12" height="3" fill="#E6F4F8" />
        <rect x="1" y="9" width="10" height="1" fill="#E6F4F8" />
        <rect x="2" y="10" width="8" height="1" fill="#E6F4F8" />
        <rect x="4" y="11" width="4" height="1" fill="#E6F4F8" />
        <rect x="4" y="5" width="4" height="2" fill="#0B1A26" />
        <rect x="5" y="5" width="2" height="2" fill="#FFFFFF" />
      </svg>
    </span>
  );
}

function normalizeTypeId(rawType: string): string {
  const lower = rawType.trim().toLowerCase();
  if (KNOWN_TYPE_IDS.has(lower)) return lower;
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
  const mapped = ptMap[lower];
  if (mapped && KNOWN_TYPE_IDS.has(mapped)) return mapped;
  return lower;
}

function buildFallbackDex(): DexEntry[] {
  return Array.from({ length: TOTAL_DEX }, (_, idx) => ({
    id: idx + 1,
    name: `Pokémon #${idx + 1}`,
    types: [],
  }));
}

function formatPokemonName(rawName: string) {
  const cleaned = rawName.replace(/[-_]+/g, ' ').trim();
  if (!cleaned) return rawName;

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

function extractPlayerDexIds(player: RegisteredPlayer): Set<number> {
  const ids = new Set<number>();
  const raw = player as unknown as Record<string, unknown>;
  const candidates = [raw.dex, raw.pokedex, raw.caught, raw.captured, raw.pokemons, raw.pokemonIds];

  for (const list of candidates) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === 'number' && Number.isFinite(item)) {
        if (item >= 1 && item <= TOTAL_DEX) ids.add(item);
      } else if (typeof item === 'string') {
        const parsed = Number(item.replace('#', ''));
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= TOTAL_DEX) ids.add(parsed);
      } else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const num = Number(obj.id ?? obj.dexId ?? obj.nationalId ?? obj.number);
        if (Number.isFinite(num) && num >= 1 && num <= TOTAL_DEX) ids.add(num);
      }
    }
  }

  return ids;
}

function getSprite(id: number, customUrl?: string) {
  if (customUrl) return customUrl;
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

export function BigodedexView({
  players,
  duplas = [],
  catalog,
  isAdmin = false,
}: {
  players: RegisteredPlayer[];
  duplas?: Dupla[];
  catalog?: DexEntry[];
  isAdmin?: boolean;
}) {
  const [dexCatalog, setDexCatalog] = useState<DexEntry[]>(() =>
    catalog
      ? catalog.map((e) => ({ ...e, name: formatPokemonName(e.name) }))
      : buildFallbackDex()
  );
  const [loadingApi, setLoadingApi] = useState<boolean>(!catalog);
  const [dbDexByPlayer, setDbDexByPlayer] = useState<Map<string, Set<number>>>(
    () => new Map<string, Set<number>>()
  );
  const [dbCapturedByPlayer, setDbCapturedByPlayer] = useState<Map<string, Set<number>>>(
    () => new Map<string, Set<number>>()
  );
  const [search, setSearch] = useState('');
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [selectedPlayerUuid, setSelectedPlayerUuid] = useState<string>('');

  useEffect(() => {
    let alive = true;

    const loadCapturesFromEvents = async () => {
      try {
        const { data, error } = await getSupabaseReader()
          .from('eventos')
          .select('jogador_uuid, dex, tipo')
          // Registro na Bigodedex: captura, evolução ou troca (ter o Pokémon já registra).
          .in('tipo', ['captura', 'evolucao', 'troca'])
          .not('dex', 'is', null);

        if (error || !Array.isArray(data) || !alive) return;

        const registered = new Map<string, Set<number>>();
        const captured = new Map<string, Set<number>>();
        for (const row of data as { jogador_uuid?: string; dex?: number | null; tipo?: string | null }[]) {
          if (!row.jogador_uuid || typeof row.dex !== 'number') continue;
          if (row.dex < 1 || row.dex > TOTAL_DEX) continue;

          const regSet = registered.get(row.jogador_uuid) ?? new Set<number>();
          regSet.add(row.dex);
          registered.set(row.jogador_uuid, regSet);

          // "Capturado" continua sendo só captura de verdade.
          if (row.tipo === 'captura') {
            const capSet = captured.get(row.jogador_uuid) ?? new Set<number>();
            capSet.add(row.dex);
            captured.set(row.jogador_uuid, capSet);
          }
        }

        if (alive) {
          setDbDexByPlayer(registered);
          setDbCapturedByPlayer(captured);
        }
      } catch {
        // mantém fallback dos campos do player
      }
    };

    loadCapturesFromEvents();
    return () => {
      alive = false;
    };
  }, []);

  const resolvedDexCatalog = useMemo(
    () =>
      catalog
        ? catalog.map((e) => ({ ...e, name: formatPokemonName(e.name) }))
        : dexCatalog,
    [catalog, dexCatalog]
  );

  useEffect(() => {
    if (catalog) return;

    let alive = true;

    const loadDexWithTypes = async () => {
      setLoadingApi(true);
      try {
        const cached = window.sessionStorage.getItem(CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as DexEntry[];
          if (Array.isArray(parsed) && parsed.length === TOTAL_DEX && alive) {
            setDexCatalog(parsed.map((e) => ({ ...e, name: formatPokemonName(e.name) })));
            setLoadingApi(false);
            return;
          }
        }
      } catch {
        // ignora erro de cache
      }

      try {
        const [listRes, typesIndexRes] = await Promise.all([
          fetch(`https://pokeapi.co/api/v2/pokemon?limit=${TOTAL_DEX}&offset=0`),
          fetch('https://pokeapi.co/api/v2/type?limit=30'),
        ]);

        if (!listRes.ok || !typesIndexRes.ok) throw new Error('Falha na PokéAPI');

        const listData = await listRes.json();
        const typesIndexData = await typesIndexRes.json();

        const namesMap = new Map<number, string>();
        if (Array.isArray(listData?.results)) {
          listData.results.forEach((entry: { name?: string; url?: string }, idx: number) => {
            const match = entry.url?.match(/\/pokemon\/(\d+)\/?$/);
            const id = match ? Number(match[1]) : idx + 1;
            if (id >= 1 && id <= TOTAL_DEX) {
              namesMap.set(id, entry.name ? formatPokemonName(entry.name) : `Pokémon #${id}`);
            }
          });
        }

        const typesByPokemonId = new Map<number, string[]>();
        const validTypeEntries = Array.isArray(typesIndexData?.results)
          ? typesIndexData.results.filter(
              (t: { name?: string; url?: string }) =>
                t.name && t.url && t.name !== 'unknown' && t.name !== 'stellar'
            )
          : [];

        await Promise.all(
          validTypeEntries.map(async (t: { name: string; url: string }) => {
            try {
              const res = await fetch(t.url);
              if (!res.ok) return;
              const data = await res.json();
              const normalizedType = normalizeTypeId(data?.name ?? t.name);
              if (!Array.isArray(data?.pokemon)) return;

              for (const slotEntry of data.pokemon) {
                const pokeUrl: string | undefined = slotEntry?.pokemon?.url;
                const match = pokeUrl?.match(/\/pokemon\/(\d+)\/?$/);
                const id = match ? Number(match[1]) : NaN;
                if (!Number.isFinite(id) || id < 1 || id > TOTAL_DEX) continue;

                const current = typesByPokemonId.get(id) ?? [];
                if (!current.includes(normalizedType)) {
                  current.push(normalizedType);
                  typesByPokemonId.set(id, current);
                }
              }
            } catch {
              // ignora falha de tipo individual
            }
          })
        );

        const full: DexEntry[] = Array.from({ length: TOTAL_DEX }, (_, idx) => {
          const id = idx + 1;
          return {
            id,
            name: namesMap.get(id) ?? `Pokémon #${id}`,
            types: typesByPokemonId.get(id) ?? [],
          };
        });

        if (alive) {
          setDexCatalog(full);
          try {
            window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(full));
          } catch {
            // ignora limite do sessionStorage
          }
        }
      } catch {
        // mantém fallback de 1025 slots
      } finally {
        if (alive) setLoadingApi(false);
      }
    };

    loadDexWithTypes();
    return () => {
      alive = false;
    };
  }, [catalog]);

  const tipoOfPlayer = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const d of duplas) {
      if (d.players[0]) map.set(d.players[0].minecraft_uuid, d.tipos[0] ?? null);
      if (d.players[1]) map.set(d.players[1].minecraft_uuid, d.tipos[1] ?? null);
    }
    return map;
  }, [duplas]);

  const playerDexMap = useMemo(() => {
    const map = new Map<string, Set<number>>();
    for (const p of players) {
      const merged = new Set<number>(extractPlayerDexIds(p));
      const fromDb = dbDexByPlayer.get(p.minecraft_uuid);
      if (fromDb) {
        for (const id of fromDb) merged.add(id);
      }
      map.set(p.minecraft_uuid, merged);
    }
    return map;
  }, [players, dbDexByPlayer]);

  const playerCapturedMap = useMemo(() => {
    const map = new Map<string, Set<number>>();
    for (const p of players) {
      const merged = new Set<number>();
      const fromDb = dbCapturedByPlayer.get(p.minecraft_uuid);
      if (fromDb) {
        for (const id of fromDb) merged.add(id);
      }
      map.set(p.minecraft_uuid, merged);
    }
    return map;
  }, [players, dbCapturedByPlayer]);

  const items = useMemo<CommunityDexItem[]>(() => {
    return dexCatalog.map((entry) => {
      const registeredBy = players.filter((p) => playerDexMap.get(p.minecraft_uuid)?.has(entry.id));
      const capturedBy = players.filter((p) => playerCapturedMap.get(p.minecraft_uuid)?.has(entry.id));
      return {
        id: entry.id,
        name: entry.name,
        types: (entry.types ?? []).map(normalizeTypeId),
        spriteUrl: getSprite(entry.id, entry.spriteUrl),
        registeredBy,
        capturedBy,
        unlocked: registeredBy.length > 0,
      };
    });
  }, [dexCatalog, players, playerDexMap, playerCapturedMap]);

  const totalUnlocked = useMemo(() => items.filter((i) => i.unlocked).length, [items]);
  const completionPct = items.length > 0 ? Math.round((totalUnlocked / items.length) * 100) : 0;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const targetType = typeFilter ? normalizeTypeId(typeFilter) : '';
    return items.filter((item) => {
      if (onlyUnlocked && !item.unlocked) return false;
      if (targetType && !item.types.includes(targetType)) return false;
      if (selectedPlayerUuid && !item.registeredBy.some((p) => p.minecraft_uuid === selectedPlayerUuid)) {
        return false;
      }
      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchNum = String(item.id).includes(q.replace('#', ''));
        const matchType = item.types.some((t) => {
          const info = typeInfo(t);
          return t.toLowerCase().includes(q) || (info?.name.toLowerCase().includes(q) ?? false);
        });
        if (!matchName && !matchNum && !matchType) return false;
      }
      return true;
    });
  }, [items, onlyUnlocked, typeFilter, selectedPlayerUuid, search]);

  return (
    <section className="px-panel p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#1F4458] pb-4">
        <div>
          <span className="font-pixel text-[11px] text-[#F2C94C] tracking-[.08em] uppercase">
            POKÉDEX COMUNITÁRIA
          </span>
          <h2 className="px-title text-xl sm:text-2xl mt-1.5">Bigodedex</h2>
          <p className="text-sm text-[#A9C7D2] mt-1">
            Soma os registros da pokédex de todos os treinadores e preenche conforme os players completam.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <span className="font-pixel text-[10px] px-2.5 py-1.5 bg-[#102E22] border-2 border-[#5DBE62] text-[#9BE7A8]">
              ADMIN: TODAS AS PÁGINAS LIBERADAS
            </span>
          )}
          {loadingApi && (
            <span className="font-pixel text-[10px] px-2.5 py-1.5 bg-[#0D2232] border-2 border-[#2C5A70] text-[#F2C94C]">
              CARREGANDO TIPOS...
            </span>
          )}
          <span className="font-pixel text-[11px] px-3 py-1.5 bg-[#0D2232] border-2 border-[#2C5A70] text-[#9BE7A8]">
            {totalUnlocked} / {items.length} ({completionPct}%)
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between font-pixel text-[10px] text-[#8FB3C2]">
          <span>PROGRESSO DA BIGODEDEX (1025)</span>
          <span>{completionPct}% COMPLETA</span>
        </div>
        <div className="h-3.5 w-full bg-[#0D2232] border-2 border-[#2C5A70] overflow-hidden">
          <div
            className="h-full bg-[#5DBE62] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
        {players.map((p) => {
          const count = playerDexMap.get(p.minecraft_uuid)?.size ?? 0;
          const activeFilter = selectedPlayerUuid === p.minecraft_uuid;
          const tipo = typeInfo(tipoOfPlayer.get(p.minecraft_uuid));
          return (
            <button
              key={p.minecraft_uuid}
              type="button"
              onClick={() => setSelectedPlayerUuid(activeFilter ? '' : p.minecraft_uuid)}
              className={`text-left px-card p-2.5 transition cursor-pointer ${
                activeFilter ? 'border-[#F2C94C] bg-[#132E42]' : 'border-[#2C5A70]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <PlayerAvatar
                  username={p.username}
                  skinUrl={p.skinUrl}
                  size={28}
                  className="w-7 h-7 rounded-none! shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">{p.username}</div>
                  <div className="font-pixel text-[10px] text-[#F2C94C]">
                    {count} / {TOTAL_DEX}
                  </div>
                </div>
              </div>
              {tipo && (
                <div
                  className="mt-1.5 inline-block font-pixel text-[9px] uppercase px-1.5 py-0.5"
                  style={{ background: tipo.bg, color: tipo.fg }}
                >
                  {tipo.icon} {tipo.name}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, tipo ou #número (1 a 1025)..."
            className="px-input"
          />
        </div>
        <div className="sm:col-span-4">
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
        <div className="sm:col-span-3">
          <button
            type="button"
            onClick={() => setOnlyUnlocked((v) => !v)}
            className={`px-btn w-full min-h-10! text-xs! ${onlyUnlocked ? 'px-btn-on' : ''}`}
          >
            {onlyUnlocked ? 'SOMENTE REGISTRADOS' : 'MOSTRAR TODOS (1025)'}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-10 text-sm text-[#8FB3C2] border-2 border-dashed border-[#2C5A70]">
          Nenhum Pokémon encontrado com esse filtro.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
          {filtered.map((item) => {
            const canOpen = item.unlocked || isAdmin;
            const isCaptured = item.capturedBy.length > 0;

            const cardBody = (
              <>
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-pixel text-[10px] text-[#8FB3C2]">
                      #{String(item.id).padStart(4, '0')}
                    </span>
                    {isCaptured && (
                      <PixelPokeballIcon
                        title={`Capturado por: ${item.capturedBy.map((p) => p.username).join(', ')}`}
                      />
                    )}
                  </div>
                  <span
                    className={`font-pixel text-[9px] px-1.5 py-0.5 ${
                      item.unlocked
                        ? 'bg-[#0E2A20] text-[#9BE7A8] border border-[#2E6A45]'
                        : isAdmin
                          ? 'bg-[#102E22] text-[#9BE7A8] border border-[#5DBE62]'
                          : 'bg-[#0D2232] text-[#8FB3C2] border border-[#2C5A70]'
                    }`}
                  >
                    {item.unlocked ? 'REGISTRADO' : isAdmin ? 'ADMIN' : 'PENDENTE'}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center py-1">
                  <Image
                    src={item.spriteUrl}
                    alt={item.name}
                    width={64}
                    height={64}
                    unoptimized
                    className={`w-16 h-16 object-contain pixelated ${
                      item.unlocked || isAdmin ? '' : 'brightness-0 invert opacity-25'
                    }`}
                    loading="lazy"
                  />
                  <span className="font-semibold text-sm text-white mt-1 text-center">
                    {item.name}
                  </span>

                  {item.types.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-1 mt-1.5">
                      {item.types.map((tId) => {
                        const info = typeInfo(tId);
                        return (
                          <span
                            key={tId}
                            className="font-pixel text-[9px] uppercase px-1.5 py-0.5"
                            style={
                              info
                                ? { background: info.bg, color: info.fg }
                                : { background: '#0D2232', color: '#E6F4F8', border: '1px solid #2C5A70' }
                            }
                          >
                            {info ? `${info.icon} ${info.name}` : tId}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#1F4458]">
                  {item.registeredBy.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1">
                      {item.registeredBy.map((p) => (
                        <span
                          key={p.minecraft_uuid}
                          title={p.username}
                          className="inline-flex items-center gap-1 bg-[#0D2232] border border-[#2C5A70] px-1.5 py-0.5 text-[10px] text-[#E6F4F8]"
                        >
                          <PlayerAvatar
                            username={p.username}
                            skinUrl={p.skinUrl}
                            size={14}
                            className="w-3.5 h-3.5 rounded-none!"
                          />
                          <span className="truncate max-w-[72px]">{p.username}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#8FB3C2] text-center">
                      {isAdmin ? 'Abrir página (Admin)' : 'Ainda não registrado'}
                    </div>
                  )}
                </div>
              </>
            );

            if (canOpen) {
              return (
                <Link
                  key={item.id}
                  href={`/dex/${item.id}`}
                  className={`px-card p-3 flex flex-col justify-between gap-2.5 transition no-underline ${
                    item.unlocked
                      ? 'border-[#5DBE62] hover:border-[#F2C94C]'
                      : 'border-[#2C5A70] hover:border-[#F2C94C]'
                  }`}
                >
                  {cardBody}
                </Link>
              );
            }

            return (
              <div
                key={item.id}
                aria-disabled="true"
                className="px-card p-3 flex flex-col justify-between gap-2.5 border-[#2C5A70] opacity-80 select-none"
              >
                {cardBody}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}