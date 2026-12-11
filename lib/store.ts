import { createHash } from 'node:crypto';
import { POKEMON_TYPES } from '@/lib/tipos';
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
  premium?: boolean;
  skinUrl?: string | null;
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
  [coluna: string]: string | number | null;
}

interface JogadorRow {
  uuid: string;
  nome: string;
  criado_em: string;
  premium: boolean;
  skin_url: string | null;
}

const JOGADOR_COLS = 'uuid, nome, criado_em, premium, skin_url';
const SKIN_BUCKET = 'skins';
const SKIN_MAX_BYTES = 200 * 1024;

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
  return {
    minecraft_uuid: r.uuid,
    username: r.nome,
    createdAt: r.criado_em,
    premium: r.premium,
    skinUrl: r.skin_url,
  };
}

// ---- Players ----

export async function getAllPlayers(): Promise<RegisteredPlayer[]> {
  const { data, error } = await getSupabaseReader()
    .from('jogadores')
    .select(JOGADOR_COLS)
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

// UUID que servidores offline (sem Minecraft original) geram para o nick
export function offlineUuid(username: string): string {
  const b = createHash('md5').update(`OfflinePlayer:${username}`).digest();
  b[6] = (b[6] & 0x0f) | 0x30;
  b[8] = (b[8] & 0x3f) | 0x80;
  return normalizeUuid(b.toString('hex'))!;
}

export async function saveSkin(
  uuid: string,
  file: File
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (file.size > SKIN_MAX_BYTES) return { ok: false, error: 'A skin deve ter no máximo 200 KB.' };
  const buf = Buffer.from(await file.arrayBuffer());
  const isPng = buf.length > 24 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (!isPng) return { ok: false, error: 'A skin precisa ser um arquivo .png.' };
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (w !== 64 || (h !== 64 && h !== 32)) {
    return { ok: false, error: `Tamanho de skin inválido (${w}x${h}). Use 64x64 ou 64x32.` };
  }

  const admin = getSupabaseAdmin();
  const path = `${uuid}.png`;
  const { error: upErr } = await admin.storage
    .from(SKIN_BUCKET)
    .upload(path, buf, { contentType: 'image/png', upsert: true, cacheControl: '3600' });
  if (upErr) throw upErr;

  const url = `${admin.storage.from(SKIN_BUCKET).getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
  const { error } = await admin.from('jogadores').update({ skin_url: url }).eq('uuid', uuid);
  if (error) throw error;
  return { ok: true, url };
}

export async function removeSkin(uuid: string) {
  const admin = getSupabaseAdmin();
  await admin.storage.from(SKIN_BUCKET).remove([`${uuid}.png`]);
  const { error } = await admin.from('jogadores').update({ skin_url: null }).eq('uuid', uuid);
  if (error) throw error;
}

export async function registerPlayerInStore(params: {
  username: string;
  minecraftUuid?: string;
  premium?: boolean;
  skin?: File | null;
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
    .select(JOGADOR_COLS)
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
  const premium = params.premium !== false;
  let uuid: string | null = null;
  if (!premium) {
    // Sem Minecraft original: não existe na Mojang, usa o UUID offline do servidor
    uuid = params.minecraftUuid?.trim() ? normalizeUuid(params.minecraftUuid) : offlineUuid(cleanUsername);
    if (!uuid) return { ok: false, error: 'UUID inválido.' };
  } else if (params.minecraftUuid?.trim()) {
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
    .select(JOGADOR_COLS)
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
    .insert({ uuid, nome: cleanUsername, premium })
    .select(JOGADOR_COLS)
    .single();
  if (insErr) throw insErr;

  if (params.skin && params.skin.size > 0) {
    const skinRes = await saveSkin(uuid, params.skin);
    if (!skinRes.ok) {
      // Desfaz o cadastro para o usuário poder tentar de novo com outra skin
      await admin.from('jogadores').delete().eq('uuid', uuid);
      return skinRes;
    }
  }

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
  await getSupabaseAdmin().storage.from(SKIN_BUCKET).remove([`${minecraftUuid}.png`]);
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
        skinUrl: (row.skin_url as string | null) ?? null,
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
      db.from('jogadores').select(JOGADOR_COLS).eq('uuid', uuid).maybeSingle(),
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
    : { minecraft_uuid: uuid, username: String((rank as RankingRow).jogador) };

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


// ---- Duplas ----

export interface Dupla {
  id: number;
  nome: string;
  players: [RegisteredPlayer, RegisteredPlayer];
  tipos: [string | null, string | null];
}

interface DuplaRow {
  id: number;
  nome: string;
  jogador1_uuid: string;
  jogador2_uuid: string;
  tipo1: string | null;
  tipo2: string | null;
}

export async function getDuplas(): Promise<Dupla[]> {
  const db = getSupabaseReader();
  const [{ data: rows, error: e1 }, { data: jogs, error: e2 }] = await Promise.all([
    db.from('duplas').select('id, nome, jogador1_uuid, jogador2_uuid, tipo1, tipo2').order('id'),
    db.from('jogadores').select(JOGADOR_COLS),
  ]);
  if (e1 || e2) throw e1 ?? e2;
  const byUuid = new Map((jogs as JogadorRow[]).map((j) => [j.uuid, rowToPlayer(j)]));
  const out: Dupla[] = [];
  for (const r of rows as DuplaRow[]) {
    const p1 = byUuid.get(r.jogador1_uuid);
    const p2 = byUuid.get(r.jogador2_uuid);
    if (p1 && p2) out.push({ id: r.id, nome: r.nome, players: [p1, p2], tipos: [r.tipo1, r.tipo2] });
  }
  return out;
}

const TIPO_IDS = new Set(POKEMON_TYPES.map((t) => t.id));

export async function createDupla(
  uuid1: string,
  uuid2: string,
  nome?: string
): Promise<{ ok: true; duplas: Dupla[] } | { ok: false; error: string }> {
  if (!uuid1 || !uuid2) return { ok: false, error: 'Escolha os dois integrantes da dupla.' };
  if (uuid1 === uuid2) return { ok: false, error: 'Os dois integrantes precisam ser diferentes.' };
  const admin = getSupabaseAdmin();
  const { data: jogs, error: je } = await admin.from('jogadores').select('uuid, nome').in('uuid', [uuid1, uuid2]);
  if (je) throw je;
  if (!jogs || jogs.length !== 2) return { ok: false, error: 'Player não encontrado no cadastro.' };
  const { data: busy, error: be } = await admin
    .from('duplas')
    .select('id')
    .or(`jogador1_uuid.in.(${uuid1},${uuid2}),jogador2_uuid.in.(${uuid1},${uuid2})`)
    .limit(1);
  if (be) throw be;
  if (busy && busy.length > 0) return { ok: false, error: 'Um dos players já está em outra dupla.' };

  const n1 = (jogs.find((j) => j.uuid === uuid1) as { nome: string }).nome;
  const n2 = (jogs.find((j) => j.uuid === uuid2) as { nome: string }).nome;
  const { error } = await admin.from('duplas').insert({
    nome: nome?.trim() || `${n1} & ${n2}`,
    jogador1_uuid: uuid1,
    jogador2_uuid: uuid2,
  });
  if (error) throw error;
  return { ok: true, duplas: await getDuplas() };
}

export async function setDuplaTipo(
  id: number,
  slot: 1 | 2,
  tipo: string | null
): Promise<{ ok: true; duplas: Dupla[] } | { ok: false; error: string }> {
  if (tipo !== null && !TIPO_IDS.has(tipo)) return { ok: false, error: 'Tipo inválido.' };
  const { error } = await getSupabaseAdmin()
    .from('duplas')
    .update(slot === 1 ? { tipo1: tipo } : { tipo2: tipo })
    .eq('id', id);
  if (error) throw error;
  return { ok: true, duplas: await getDuplas() };
}

export async function deleteDupla(id: number): Promise<Dupla[]> {
  const { error } = await getSupabaseAdmin().from('duplas').delete().eq('id', id);
  if (error) throw error;
  return getDuplas();
}
