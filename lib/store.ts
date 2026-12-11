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

// ---- Leaderboard geral (pontos), períodos e extras do site ----

export type PeriodId = 'geral' | 'semana' | 'hoje';

export interface TrainerRow {
  uuid: string;
  username: string;
  skinUrl: string | null;
  capturas: number;
  shinies: number;
  lendarios: number;
  ultraentes: number;
  miticos: number;
  vitorias_npc: number;
  vitorias_pvp: number;
  vitorias_selvagem: number;
  vitorias_raid: number;
  derrotas_npc: number;
  derrotas_pvp: number;
  derrotas_selvagem: number;
  derrotas_raid: number;
  insignias: number;
  /** Espécies diferentes capturadas (null se a view "ranking" ainda não tem a coluna) */
  especies: number | null;
  batalhas: number;
  pontos: number;
}

export const BATTLE_POINTS = {
  npc_win: 10,
  player_win: 25,
  wild_win: 5,
  raid_win: 35,
} as const;

export const POINTS_RULES_TEXT = [
  'Pontos: Captura +10 · Nova Espécie +20 · Shiny +100 · UB +175 · Lendário/Mítico +250 · Insígnia +150',
  `Batalhas: Selvagem ±${BATTLE_POINTS.wild_win} ·  NPC ±${BATTLE_POINTS.npc_win} · PvP ±${BATTLE_POINTS.player_win} · Raid Den ±${BATTLE_POINTS.raid_win}`,
].join(' · ');

function computeBattleScore(r: Omit<TrainerRow, 'batalhas' | 'pontos'>): number {
  const wins =
    r.vitorias_npc * BATTLE_POINTS.npc_win +
    r.vitorias_pvp * BATTLE_POINTS.player_win +
    r.vitorias_selvagem * BATTLE_POINTS.wild_win +
    r.vitorias_raid * BATTLE_POINTS.raid_win;

  const losses =
    r.derrotas_npc * BATTLE_POINTS.npc_win +
    r.derrotas_pvp * BATTLE_POINTS.player_win +
    r.derrotas_selvagem * BATTLE_POINTS.wild_win +
    r.derrotas_raid * BATTLE_POINTS.raid_win;

  return wins - losses;
}

function computePoints(r: Omit<TrainerRow, 'batalhas' | 'pontos'>): number {
  const comuns = Math.max(0, r.capturas - r.shinies);
  const total =
    comuns * 10 +
    r.shinies * 100 +
    (r.lendarios + r.miticos) * 250 +
    r.ultraentes * 175 +
    computeBattleScore(r) +
    r.insignias * 150 +
    (r.especies ?? 0) * 20;

  return Math.max(0, total);
}

function finishRow(r: Omit<TrainerRow, 'batalhas' | 'pontos'>): TrainerRow {
  return {
    ...r,
    batalhas: r.vitorias_npc + r.vitorias_pvp + r.vitorias_selvagem + r.vitorias_raid,
    pontos: computePoints(r),
  };
}

const n = (v: unknown) => Number(v ?? 0) || 0;

function rankingRowToTrainer(row: RankingRow): TrainerRow {
  return finishRow({
    uuid: row.jogador_uuid,
    username: row.jogador,
    skinUrl: (row.skin_url as string | null) ?? null,
    capturas: n(row.capturas),
    shinies: n(row.shinies),
    lendarios: n(row.lendarios),
    ultraentes: n(row.ultraentes),
    miticos: n(row.miticos),
    vitorias_npc: n(row.vitorias_npc),
    vitorias_pvp: n(row.vitorias_pvp),
    vitorias_selvagem: n(row.vitorias_selvagem),
    vitorias_raid: n(row.vitorias_raid),
    derrotas_npc: n(row.derrotas_npc),
    derrotas_pvp: n(row.derrotas_pvp),
    derrotas_selvagem: n(row.derrotas_selvagem),
    derrotas_raid: n(row.derrotas_raid),
    insignias: n(row.insignias),
    especies: row.especies === undefined || row.especies === null ? null : n(row.especies),
  });
}

// Início do dia em Brasília (UTC-3, sem horário de verão)
function startOfTodayBRT(): Date {
  const shifted = new Date(Date.now() - 3 * 3600_000);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() + 3 * 3600_000);
}

function periodStart(period: PeriodId): Date | null {
  if (period === 'hoje') return startOfTodayBRT();
  if (period === 'semana') return new Date(Date.now() - 7 * 24 * 3600_000);
  return null;
}

async function fetchEventsSince(since: Date, cap = 10_000): Promise<EventoRow[]> {
  const db = getSupabaseReader();
  const out: EventoRow[] = [];
  for (let from = 0; from < cap; from += 1000) {
    const { data, error } = await db
      .from('eventos')
      .select('*')
      .gte('criado_em', since.toISOString())
      .order('criado_em', { ascending: false })
      .range(from, from + 999);
    if (error) throw error;
    out.push(...(data as EventoRow[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

function aggregateEvents(rows: EventoRow[], skins: Map<string, string | null>): TrainerRow[] {
  type Acc = Omit<TrainerRow, 'batalhas' | 'pontos'> & { dex: Set<number> };
  const acc = new Map<string, Acc>();
  for (const e of rows) {
    let a = acc.get(e.jogador_uuid);
    if (!a) {
      a = {
        uuid: e.jogador_uuid,
        username: e.jogador,
        skinUrl: skins.get(e.jogador_uuid) ?? null,
        capturas: 0, shinies: 0, lendarios: 0, ultraentes: 0, miticos: 0,
        vitorias_npc: 0, vitorias_pvp: 0, vitorias_selvagem: 0, vitorias_raid: 0,
        derrotas_npc: 0, derrotas_pvp: 0, derrotas_selvagem: 0, derrotas_raid: 0,
        insignias: 0,
        especies: 0,
        dex: new Set<number>(),
      };
      acc.set(e.jogador_uuid, a);
    }
    switch (e.tipo) {
      case 'captura':
        a.capturas++;
        if (e.shiny) a.shinies++;
        if (e.categoria === 'lendario') a.lendarios++;
        if (e.categoria === 'mitico') a.miticos++;
        if (e.categoria === 'ultraente') a.ultraentes++;
        if (e.dex) a.dex.add(e.dex);
        break;
      case 'vitoria_npc': a.vitorias_npc++; break;
      case 'vitoria_pvp': a.vitorias_pvp++; break;
      case 'vitoria_raid': a.vitorias_raid++; break;
      case 'vitoria_selvagem': a.vitorias_selvagem++; break;
      case 'derrota_npc': a.derrotas_npc++; break;
      case 'derrota_pvp': a.derrotas_pvp++; break;
      case 'derrota_raid': a.derrotas_raid++; break;
      case 'derrota_selvagem': a.derrotas_selvagem++; break;
      case 'insignia': a.insignias++; break;
    }
  }
  return Array.from(acc.values()).map(({ dex, ...r }) => finishRow({ ...r, especies: dex.size }));
}

function sortTrainers(list: TrainerRow[]): TrainerRow[] {
  return list
    .filter((t) => t.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos || b.capturas - a.capturas || a.username.localeCompare(b.username));
}

/** Tabela de classificação por pontos (geral, últimos 7 dias ou hoje). */
export async function getLeaderboard(period: PeriodId = 'geral'): Promise<TrainerRow[]> {
  const since = periodStart(period);
  if (!since) {
    const { data, error } = await getSupabaseReader().from('ranking').select('*');
    if (error) throw error;
    return sortTrainers((data as RankingRow[]).map(rankingRowToTrainer));
  }
  const [events, players] = await Promise.all([fetchEventsSince(since), getAllPlayers()]);
  const skins = new Map(players.map((p) => [p.minecraft_uuid, p.skinUrl ?? null] as const));
  return sortTrainers(aggregateEvents(events, skins));
}

export interface RecordEntry {
  username: string;
  uuid?: string;
  pokemon?: string | null;
  at?: string;
  total?: number;
  dia?: string;
}

export interface ServerExtras {
  especiesServer: number | null;
  diaTemporada: number | null;
  topEspecies: { pokemon: string; dex: number | null; total: number; shinies: number }[];
  primeiroLendario: RecordEntry | null;
  primeiroShiny: RecordEntry | null;
  primeiroNivel100: RecordEntry | null;
  maisCapturasDia: RecordEntry | null;
}

async function safe<T>(q: PromiseLike<{ data: T | null; error: unknown }>): Promise<T | null> {
  try {
    const { data, error } = await q;
    return error ? null : data;
  } catch {
    return null;
  }
}

type FirstEv = { jogador_uuid: string; jogador: string; pokemon: string | null; criado_em: string };

/** Extras da home. Tudo é opcional: se uma view do banco.sql ainda não existe, o item some. */
export async function getServerExtras(): Promise<ServerExtras> {
  const db = getSupabaseReader();
  const base = () => db.from('eventos').select('jogador_uuid, jogador, pokemon, criado_em');
  const firstOf = (q: PromiseLike<{ data: unknown; error: unknown }>) =>
    safe<FirstEv[]>(q as PromiseLike<{ data: FirstEv[] | null; error: unknown }>).then((r) => r?.[0] ?? null);

  const toEntry = (r: FirstEv | null): RecordEntry | null =>
    r ? { username: r.jogador, uuid: r.jogador_uuid, pokemon: r.pokemon, at: r.criado_em } : null;

  const [stats, top, firstEvent, lendario, shiny, nivel100, porDia] = await Promise.all([
    safe<{ especies: number | null }>(db.from('server_stats').select('especies').maybeSingle()),
    safe<{ pokemon: string; dex: number | null; total: number; shinies: number }[]>(
      db.from('top_especies').select('pokemon, dex, total, shinies').order('total', { ascending: false }).limit(4)
    ),
    firstOf(base().order('criado_em', { ascending: true }).limit(1)),
    firstOf(base().eq('tipo', 'captura').eq('categoria', 'lendario').order('criado_em', { ascending: true }).limit(1)),
    firstOf(base().eq('tipo', 'captura').eq('shiny', true).order('criado_em', { ascending: true }).limit(1)),
    firstOf(base().eq('tipo', 'captura').gte('nivel', 100).order('criado_em', { ascending: true }).limit(1)),
    safe<{ jogador_uuid: string; jogador: string; dia: string; total: number }[]>(
      db.from('capturas_por_dia').select('jogador_uuid, jogador, dia, total').order('total', { ascending: false }).limit(1)
    ),
  ]);

  const dia = porDia?.[0];
  return {
    especiesServer: stats?.especies != null ? Number(stats.especies) : null,
    diaTemporada: firstEvent
      ? Math.floor((startOfTodayBRT().getTime() - new Date(firstEvent.criado_em).getTime()) / 86_400_000) + 1
      : null,
    topEspecies: (top ?? []).map((t) => ({ ...t, total: Number(t.total), shinies: Number(t.shinies) })),
    primeiroLendario: toEntry(lendario),
    primeiroShiny: toEntry(shiny),
    primeiroNivel100: toEntry(nivel100),
    maisCapturasDia: dia
      ? { username: dia.jogador, uuid: dia.jogador_uuid, total: Number(dia.total), dia: dia.dia }
      : null,
  };
}

/** Últimas capturas de um jogador (para o "time" do perfil). */
export async function getRecentCaptures(uuid: string, limit = 5): Promise<StatEvent[]> {
  if (!UUID_RE.test(uuid)) return [];
  const { data, error } = await getSupabaseReader()
    .from('eventos')
    .select('*')
    .eq('jogador_uuid', uuid)
    .eq('tipo', 'captura')
    .order('criado_em', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as EventoRow[]).map(rowToEvent);
}

/** Insígnias já conquistadas por um jogador (nomes como o mod enviou). */
export async function getPlayerBadges(uuid: string): Promise<string[]> {
  if (!UUID_RE.test(uuid)) return [];
  const { data, error } = await getSupabaseReader()
    .from('eventos')
    .select('insignia')
    .eq('jogador_uuid', uuid)
    .eq('tipo', 'insignia');
  if (error) throw error;
  return Array.from(new Set((data as { insignia: string | null }[]).map((r) => r.insignia).filter((x): x is string => !!x)));
}