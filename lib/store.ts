import { getSupabaseServerClient } from '@/lib/supabase';

export type CategoryId =
  | 'capture'
  | 'shiny_capture'
  | 'legendary_capture'
  | 'ultra_beast_capture'
  | 'mythical_capture'
  | 'npc_win'
  | 'player_win'
  | 'raid_den_win';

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
  { id: 'npc_win', label: 'Vitórias vs NPC', unit: 'vitórias', icon: '🧑‍🏫' },
  { id: 'player_win', label: 'Vitórias vs Players', unit: 'vitórias', icon: '⚔️' },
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
  };
  occurred_at: string;
}

interface MemoryDB {
  players: Map<string, RegisteredPlayer>;
  events: StatEvent[];
  processedIds: Set<string>;
}

const globalForStore = globalThis as unknown as { cobblemonStore?: MemoryDB };

function createInitialStore(): MemoryDB {
  return {
    players: new Map(),
    events: [],
    processedIds: new Set(),
  };
}

const db = globalForStore.cobblemonStore ?? createInitialStore();
if (process.env.NODE_ENV !== 'production') globalForStore.cobblemonStore = db;

function generatePlayerUuid(username: string): string {
  const slug = username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 16);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${slug || 'player'}-uuid-${rand}`;
}

export async function getAllPlayers(): Promise<RegisteredPlayer[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from('players')
    .select('minecraft_uuid, username, created_at')
    .order('username', { ascending: true });

  if (error) {
    throw new Error(`Erro ao buscar players no Supabase: ${error.message}`);
  }

  const players: RegisteredPlayer[] = (data ?? []).map((row) => ({
    minecraft_uuid: row.minecraft_uuid,
    username: row.username,
    createdAt: row.created_at,
  }));

  db.players.clear();
  for (const p of players) {
    db.players.set(p.minecraft_uuid, p);
  }

  return players;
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

  const cleanUuid = params.minecraftUuid?.trim() || generatePlayerUuid(cleanUsername);
  const supabase = getSupabaseServerClient();

  const { data: existingByNick, error: nickErr } = await supabase
    .from('players')
    .select('minecraft_uuid, username')
    .ilike('username', cleanUsername)
    .maybeSingle();

  if (nickErr) {
    throw new Error(`Erro ao verificar nick no Supabase: ${nickErr.message}`);
  }

  if (existingByNick) {
    return {
      ok: false,
      error: `O jogador "${existingByNick.username}" já está cadastrado.`,
    };
  }

  const { data: existingByUuid, error: uuidErr } = await supabase
    .from('players')
    .select('minecraft_uuid, username')
    .eq('minecraft_uuid', cleanUuid)
    .maybeSingle();

  if (uuidErr) {
    throw new Error(`Erro ao verificar UUID no Supabase: ${uuidErr.message}`);
  }

  if (existingByUuid) {
    return {
      ok: false,
      error: `O UUID "${cleanUuid}" já está em uso por "${existingByUuid.username}".`,
    };
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('players')
    .insert({
      minecraft_uuid: cleanUuid,
      username: cleanUsername,
    })
    .select('minecraft_uuid, username, created_at')
    .single();

  if (insertErr) {
    throw new Error(`Erro ao cadastrar player no Supabase: ${insertErr.message}`);
  }

  const newPlayer: RegisteredPlayer = {
    minecraft_uuid: inserted.minecraft_uuid,
    username: inserted.username,
    createdAt: inserted.created_at,
  };

  db.players.set(newPlayer.minecraft_uuid, newPlayer);
  const players = await getAllPlayers();

  return {
    ok: true,
    player: newPlayer,
    players,
  };
}

export async function removePlayerFromStore(
  minecraftUuid: string
): Promise<RegisteredPlayer[]> {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase
    .from('players')
    .delete()
    .eq('minecraft_uuid', minecraftUuid);

  if (error) {
    throw new Error(`Erro ao remover player no Supabase: ${error.message}`);
  }

  db.players.delete(minecraftUuid);
  return getAllPlayers();
}

export function recordEvent(event: StatEvent) {
  if (db.processedIds.has(event.event_id)) {
    return { duplicated: true };
  }

  db.players.set(event.player_uuid, {
    minecraft_uuid: event.player_uuid,
    username: event.username,
    createdAt: db.players.get(event.player_uuid)?.createdAt ?? event.occurred_at,
  });

  db.events.unshift(event);
  db.processedIds.add(event.event_id);

  // Se capturou shiny, lendário, ultra beast ou mítico, também conta em capturas gerais
  const isSpecialCapture =
    event.category === 'shiny_capture' ||
    event.category === 'legendary_capture' ||
    event.category === 'ultra_beast_capture' ||
    event.category === 'mythical_capture';

  if (isSpecialCapture) {
    db.events.unshift({
      ...event,
      event_id: `${event.event_id}-auto-capture`,
      category: 'capture',
    });
  }

  return { duplicated: false };
}

export function getRanking(category: CategoryId) {
  const totals = new Map<string, number>();

  for (const ev of db.events) {
    if (ev.category === category) {
      totals.set(ev.player_uuid, (totals.get(ev.player_uuid) ?? 0) + ev.amount);
    }
  }

  return Array.from(totals.entries())
    .map(([uuid, total]) => ({
      player: db.players.get(uuid) ?? { minecraft_uuid: uuid, username: 'Desconhecido' },
      total,
    }))
    .sort((a, b) => b.total - a.total);
}

export function getRecentEvents(limit = 12) {
  return db.events.slice(0, limit);
}

export function getPlayerProfile(uuid: string) {
  const player = db.players.get(uuid);
  if (!player) return null;

  const playerEvents = db.events.filter((e) => e.player_uuid === uuid);
  const stats: Record<string, number> = {};

  for (const cat of CATEGORIES) {
    stats[cat.id] = playerEvents
      .filter((e) => e.category === cat.id)
      .reduce((acc, cur) => acc + cur.amount, 0);
  }

  return {
    player,
    stats,
    recentEvents: playerEvents.slice(0, 20),
  };
}

export function getPokemonSpriteUrl(dex?: number, shiny?: boolean): string | null {
  if (!dex || dex <= 0) return null;

  const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
  return shiny ? `${base}/shiny/${dex}.png` : `${base}/${dex}.png`;
}