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
  const store: MemoryDB = {
    players: new Map(),
    events: [],
    processedIds: new Set(),
  };

  const seedEvents: StatEvent[] = [
    // Shinies
    {
      event_id: 'seed-shiny-charizard',
      player_uuid: 'tubarinhoo-uuid-0001',
      username: 'Tubarinhoo',
      category: 'shiny_capture',
      amount: 1,
      metadata: { species: 'Charizard', dex: 6, level: 70, shiny: true },
      occurred_at: new Date().toISOString(),
    },
    {
      event_id: 'seed-shiny-umbreon',
      player_uuid: '61699b2e-d327-4a01-9f1e-0ea8c3f06bc6',
      username: 'CynthiaSinnoh',
      category: 'shiny_capture',
      amount: 1,
      metadata: { species: 'Umbreon', dex: 197, level: 54, shiny: true },
      occurred_at: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
    },
    {
      event_id: 'seed-shiny-metagross',
      player_uuid: '853c80ef-3c37-49fd-aa49-938b674adae6',
      username: 'RedTrainer',
      category: 'shiny_capture',
      amount: 1,
      metadata: { species: 'Metagross', dex: 376, level: 68, shiny: true },
      occurred_at: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
    },

    // Lendários
    {
      event_id: 'seed-legendary-rayquaza',
      player_uuid: 'tubarinhoo-uuid-0001',
      username: 'Tubarinhoo',
      category: 'legendary_capture',
      amount: 1,
      metadata: { species: 'Rayquaza', dex: 384, level: 75, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
    },
    {
      event_id: 'seed-legendary-suicune',
      player_uuid: '9f2a10bc-7412-4c88-9b31-551100aa2201',
      username: 'AshJohto',
      category: 'legendary_capture',
      amount: 1,
      metadata: { species: 'Suicune', dex: 245, level: 62, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 19).toISOString(),
    },

    // Ultra Beasts
    {
      event_id: 'seed-ub-nihilego',
      player_uuid: '853c80ef-3c37-49fd-aa49-938b674adae6',
      username: 'RedTrainer',
      category: 'ultra_beast_capture',
      amount: 1,
      metadata: { species: 'Nihilego', dex: 793, level: 65, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 9).toISOString(),
    },
    {
      event_id: 'seed-ub-blacephalon',
      player_uuid: 'tubarinhoo-uuid-0001',
      username: 'Tubarinhoo',
      category: 'ultra_beast_capture',
      amount: 1,
      metadata: { species: 'Blacephalon', dex: 806, level: 67, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
    },

    // Míticos
    {
      event_id: 'seed-mythical-mew',
      player_uuid: '61699b2e-d327-4a01-9f1e-0ea8c3f06bc6',
      username: 'CynthiaSinnoh',
      category: 'mythical_capture',
      amount: 1,
      metadata: { species: 'Mew', dex: 151, level: 60, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
    },
    {
      event_id: 'seed-mythical-celebi',
      player_uuid: '9f2a10bc-7412-4c88-9b31-551100aa2201',
      username: 'AshJohto',
      category: 'mythical_capture',
      amount: 1,
      metadata: { species: 'Celebi', dex: 251, level: 55, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 32).toISOString(),
    },

    // Capturas gerais
    {
      event_id: 'seed-capture-garchomp',
      player_uuid: 'tubarinhoo-uuid-0001',
      username: 'Tubarinhoo',
      category: 'capture',
      amount: 42,
      metadata: { species: 'Garchomp', dex: 445, level: 64, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 16).toISOString(),
    },
    {
      event_id: 'seed-capture-tyranitar',
      player_uuid: '853c80ef-3c37-49fd-aa49-938b674adae6',
      username: 'RedTrainer',
      category: 'capture',
      amount: 35,
      metadata: { species: 'Tyranitar', dex: 248, level: 58, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
    },
    {
      event_id: 'seed-capture-gardevoir',
      player_uuid: '61699b2e-d327-4a01-9f1e-0ea8c3f06bc6',
      username: 'CynthiaSinnoh',
      category: 'capture',
      amount: 29,
      metadata: { species: 'Gardevoir', dex: 282, level: 49, shiny: false },
      occurred_at: new Date(Date.now() - 1000 * 60 * 41).toISOString(),
    },

    // Vitórias vs Players
    {
      event_id: 'seed-player-win-1',
      player_uuid: 'tubarinhoo-uuid-0001',
      username: 'Tubarinhoo',
      category: 'player_win',
      amount: 8,
      metadata: { opponent: 'RedTrainer' },
      occurred_at: new Date(Date.now() - 1000 * 60 * 21).toISOString(),
    },
    {
      event_id: 'seed-player-win-2',
      player_uuid: '61699b2e-d327-4a01-9f1e-0ea8c3f06bc6',
      username: 'CynthiaSinnoh',
      category: 'player_win',
      amount: 6,
      metadata: { opponent: 'AshJohto' },
      occurred_at: new Date(Date.now() - 1000 * 60 * 37).toISOString(),
    },

    // Vitórias vs NPC
    {
      event_id: 'seed-npc-win-1',
      player_uuid: '61699b2e-d327-4a01-9f1e-0ea8c3f06bc6',
      username: 'CynthiaSinnoh',
      category: 'npc_win',
      amount: 14,
      metadata: { opponent: 'Líder de Ginásio' },
      occurred_at: new Date(Date.now() - 1000 * 60 * 29).toISOString(),
    },
    {
      event_id: 'seed-npc-win-2',
      player_uuid: '9f2a10bc-7412-4c88-9b31-551100aa2201',
      username: 'AshJohto',
      category: 'npc_win',
      amount: 11,
      metadata: { opponent: 'Ace Trainer' },
      occurred_at: new Date(Date.now() - 1000 * 60 * 46).toISOString(),
    },

    // Raid Dens
    {
      event_id: 'seed-raid-den-win-1',
      player_uuid: '853c80ef-3c37-49fd-aa49-938b674adae6',
      username: 'RedTrainer',
      category: 'raid_den_win',
      amount: 5,
      metadata: { species: 'Milotic', dex: 350, level: 60, denTier: '5★' },
      occurred_at: new Date(Date.now() - 1000 * 60 * 34).toISOString(),
    },
    {
      event_id: 'seed-raid-den-win-2',
      player_uuid: 'tubarinhoo-uuid-0001',
      username: 'Tubarinhoo',
      category: 'raid_den_win',
      amount: 7,
      metadata: { species: 'Dragonite', dex: 149, level: 66, denTier: '6★' },
      occurred_at: new Date(Date.now() - 1000 * 60 * 52).toISOString(),
    },
  ];

  for (const ev of seedEvents) {
    store.players.set(ev.player_uuid, {
      minecraft_uuid: ev.player_uuid,
      username: ev.username,
      createdAt: ev.occurred_at,
    });
    store.events.push(ev);
    store.processedIds.add(ev.event_id);
  }

  return store;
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

export function getAllPlayers(): RegisteredPlayer[] {
  return Array.from(db.players.values()).sort((a, b) =>
    a.username.localeCompare(b.username, 'pt-BR', { sensitivity: 'base' })
  );
}

export function registerPlayerInStore(params: {
  username: string;
  minecraftUuid?: string;
}):
  | { ok: true; player: RegisteredPlayer; players: RegisteredPlayer[] }
  | { ok: false; error: string } {
  const cleanUsername = params.username.trim();
  if (!cleanUsername) {
    return { ok: false, error: 'Digite o nick do jogador no Minecraft.' };
  }

  const cleanUuid = params.minecraftUuid?.trim() || generatePlayerUuid(cleanUsername);

  for (const existing of db.players.values()) {
    if (
      existing.username.toLowerCase() === cleanUsername.toLowerCase() ||
      existing.minecraft_uuid.toLowerCase() === cleanUuid.toLowerCase()
    ) {
      return {
        ok: false,
        error: `O jogador "${existing.username}" já está cadastrado.`,
      };
    }
  }

  const newPlayer: RegisteredPlayer = {
    minecraft_uuid: cleanUuid,
    username: cleanUsername,
    createdAt: new Date().toISOString(),
  };

  db.players.set(newPlayer.minecraft_uuid, newPlayer);

  return {
    ok: true,
    player: newPlayer,
    players: getAllPlayers(),
  };
}

export function removePlayerFromStore(minecraftUuid: string): RegisteredPlayer[] {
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