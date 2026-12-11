import { getSupabaseAdmin, getSupabaseReader } from '@/lib/supabase';

export type CategoryId =
  | 'capture'
  | 'shiny_capture'
  | 'legendary_capture'
  | 'ultra_beast_capture'
  | 'mythical_capture'
  | 'npc_win'
  | 'player_win'
  | 'wild_win'
  | 'raid_den_win'
  | 'badge';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  unit: string;
  icon: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'capture', label: 'Capturas', unit: 'capturas', icon: '🔴' },
  { id: 'shiny_capture', label: 'Shinies', unit: 'shinies', icon: '✨' },
  { id: 'legendary_capture', label: 'Lendários', unit: 'lendários', icon: '🌟' },
  { id: 'ultra_beast_capture', label: 'Ultra Beasts', unit: 'UBs', icon: '🌀' },
  { id: 'mythical_capture', label: 'Míticos', unit: 'míticos', icon: '🔮' },
  { id: 'badge', label: 'Insígnias', unit: 'insígnias', icon: '🏅' },
  { id: 'npc_win', label: 'Vitórias vs NPC', unit: 'vitórias', icon: '🧑‍🏫' },
  { id: 'player_win', label: 'Vitórias vs Players', unit: 'vitórias', icon: '⚔️' },
  { id: 'wild_win', label: 'Vitórias vs Selvagens', unit: 'vitórias', icon: '🌿' },
  { id: 'raid_den_win', label: 'Raid Dens', unit: 'vitórias', icon: '🏟️' },
];

export interface RegisteredPlayer {
  minecraft_uuid: string;
  username: string;
  createdAt?: string;
}

export interface StatEvent {
  event_id: string;
  player_uuid: string;
  username: string;
  category: CategoryId;
  amount: number;
  metadata: {
    species?: string;
    dex?: number;
    level?: number;
    shiny?: boolean;
    opponent?: string;
    denTier?: string;
    badge?: string;
  };
  occurred_at: string;
}

// ---- Tabelas do Supabase (veja banco.sql) ----

interface EventoRow {
  id: number;
  criado_em: string;
  jogador_uuid: string;
  jogador: string;
  tipo: string;
  pokemon: string | null;
  nivel: number | null;
  shiny: boolean;
  oponente: string | null;
  categoria: string | null;
  insignia: string | null;
  dex: number | null;
}

interface RankingRow {
  jogador_uuid: string;
  jogador: string;
  [coluna: string]: string | number;
}

interface JogadorRow {
  uuid: string;
  nome: string;
  criado_em: string;
}

// Coluna da view "ranking" que alimenta cada categoria
const RANKING_COLUMN: Record<CategoryId, string> = {
  capture: 'capturas',
  shiny_capture: 'shinies',
  legendary_capture: 'lendarios',
  ultra_beast_capture: 'ultraentes',
  mythical_capture: 'miticos',
  npc_win: 'vitorias_npc',
  player_win: 'vitorias_pvp',
  wild_win: 'vitorias_selvagem',
  raid_den_win: 'vitorias_raid',
  badge: 'insignias',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function rowToEvent(r: EventoRow): StatEvent {
  let category: CategoryId;
  switch (r.tipo) {
    case 'captura':
      category =
        r.categoria === 'lendario'
          ? 'legendary_capture'
          : r.categoria === 'mitico'
            ? 'mythical_capture'
            : r.categoria === 'ultraente'
              ? 'ultra_beast_capture'
              : r.shiny
                ? 'shiny_capture'
                : 'capture';
      break;
    case 'vitoria_npc':
      category = 'npc_win';
      break;
    case 'vitoria_pvp':
      category = 'player_win';
      break;
    case 'vitoria_raid':
      category = 'raid_den_win';
      break;
    case 'insignia':
      category = 'badge';
      break;
    default:
      category = 'wild_win';
  }

  return {
    event_id: String(r.id),
    player_uuid: r.jogador_uuid,
    username: r.jogador,
    category,
    amount: 1,
    metadata: {
      species: r.pokemon ?? undefined,
      dex: r.dex ?? undefined,
      level: r.nivel ?? undefined,
      shiny: r.shiny || undefined,
      opponent: r.oponente ?? undefined,
      badge: r.insignia ?? undefined,
    },
    occurred_at: r.criado_em,
  };
}

function rowToPlayer(r: JogadorRow): RegisteredPlayer {
  return { minecraft_uuid: r.uuid, username: r.nome, createdAt: r.criado_em };
}

// ---- Players ----

export async function getAllPlayers(): Promise<RegisteredPlayer[]> {
  const { data, error } = await getSupabaseReader()
    .from('jogadores')
    .select('uuid, nome, criado_em')
    .order('nome', { ascending: true });
  if (error) throw error;
  return (data as JogadorRow[]).map(rowToPlayer).sort((a, b) =>
    a.username.localeCompare(b.username, 'pt-BR', { sensitivity: 'base' })
  );
}

function normalizeUuid(raw: string): string | null {
  const hex = raw.trim().replace(/-/g, '').toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(hex)) return null;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function lookupMojangUuid(username: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(username)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: string };
    return data.id ? normalizeUuid(data.id) : null;
  } catch {
    return null;
  }
}

export async function registerPlayerInStore(params: {
  username: string;
  minecraftUuid?: string;
}): Promise<
  | { ok: true; player: RegisteredPlayer; players: RegisteredPlayer[] }
  | { ok: false; error: string }
> {
  const cleanUsername = params.username.trim();
  if (!cleanUsername) {
    return { ok: false, error: 'Digite o nick do jogador no Minecraft.' };
  }

  const admin = getSupabaseAdmin();

  const { data: sameName, error: nameErr } = await admin
    .from('jogadores')
    .select('uuid, nome, criado_em')
    .ilike('nome', cleanUsername.replace(/[%_]/g, '\\$&'))
    .limit(1);
  if (nameErr) throw nameErr;
  if (sameName && sameName.length > 0) {
    return {
      ok: false,
      error: `O jogador "${(sameName[0] as JogadorRow).nome}" já está cadastrado.`,
    };
  }

  // O UUID precisa ser o real do Minecraft, senão os eventos do mod não batem com o cadastro
  let uuid: string | null = null;
  if (params.minecraftUuid?.trim()) {
    uuid = normalizeUuid(params.minecraftUuid);
    if (!uuid) return { ok: false, error: 'UUID inválido. Use o formato do Minecraft (32 caracteres).' };
  } else {
    uuid = await lookupMojangUuid(cleanUsername);
    if (!uuid) {
      return {
        ok: false,
        error: `Não achei "${cleanUsername}" na Mojang. Confira o nick ou informe o UUID manualmente.`,
      };
    }
  }

  const { data: sameUuid, error: uuidErr } = await admin
    .from('jogadores')
    .select('uuid, nome, criado_em')
    .eq('uuid', uuid)
    .limit(1);
  if (uuidErr) throw uuidErr;
  if (sameUuid && sameUuid.length > 0) {
    return {
      ok: false,
      error: `O UUID "${uuid}" já está em uso por "${(sameUuid[0] as JogadorRow).nome}".`,
    };
  }

  const { data: inserted, error: insErr } = await admin
    .from('jogadores')
    .insert({ uuid, nome: cleanUsername })
    .select('uuid, nome, criado_em')
    .single();
  if (insErr) throw insErr;

  return {
    ok: true,
    player: rowToPlayer(inserted as JogadorRow),
    players: await getAllPlayers(),
  };
}

export async function removePlayerFromStore(
  minecraftUuid: string
): Promise<RegisteredPlayer[]> {
  // Remove só o cadastro: o histórico de eventos é mantido
  const { error } = await getSupabaseAdmin()
    .from('jogadores')
    .delete()
    .eq('uuid', minecraftUuid);
  if (error) throw error;
  return getAllPlayers();
}

// ---- Rankings, feed e perfil ----

export async function getRanking(category: CategoryId) {
  const column = RANKING_COLUMN[category];
  const { data, error } = await getSupabaseReader().from('ranking').select('*');
  if (error) throw error;

  return (data as RankingRow[])
    .map((row) => ({
      player: {
        minecraft_uuid: row.jogador_uuid,
        username: row.jogador,
      } as RegisteredPlayer,
      total: Number(row[column] ?? 0),
    }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
}

export async function getRecentEvents(limit = 12): Promise<StatEvent[]> {
  const { data, error } = await getSupabaseReader()
    .from('eventos')
    .select('*')
    .order('criado_em', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as EventoRow[]).map(rowToEvent);
}

export async function getPlayerProfile(uuid: string) {
  if (!UUID_RE.test(uuid)) return null;
  const db = getSupabaseReader();

  const [{ data: jog, error: e1 }, { data: rank, error: e2 }, { data: evs, error: e3 }] =
    await Promise.all([
      db.from('jogadores').select('uuid, nome, criado_em').eq('uuid', uuid).maybeSingle(),
      db.from('ranking').select('*').eq('jogador_uuid', uuid).maybeSingle(),
      db
        .from('eventos')
        .select('*')
        .eq('jogador_uuid', uuid)
        .order('criado_em', { ascending: false })
        .limit(20),
    ]);
  if (e1 || e2 || e3) throw e1 ?? e2 ?? e3;

  if (!jog && !rank) return null;

  const player: RegisteredPlayer = jog
    ? rowToPlayer(jog as JogadorRow)
    : { minecraft_uuid: uuid, username: (rank as RankingRow).jogador };

  const stats: Record<string, number> = {};
  for (const cat of CATEGORIES) {
    stats[cat.id] = rank ? Number((rank as RankingRow)[RANKING_COLUMN[cat.id]] ?? 0) : 0;
  }

  return {
    player,
    stats,
    recentEvents: (evs as EventoRow[]).map(rowToEvent),
  };
}

export function getPokemonSpriteUrl(dex?: number, shiny?: boolean): string | null {
  if (!dex || dex <= 0) return null;

  const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
  return shiny ? `${base}/shiny/${dex}.png` : `${base}/${dex}.png`;
}
