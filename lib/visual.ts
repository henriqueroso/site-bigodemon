// Helpers visuais puros (sem acesso ao banco) — podem ser usados em componentes client e server.
import type { CategoryId, TrainerRow } from '@/lib/store';

export const CATEGORY_COLOR: Record<CategoryId, string> = {
  capture: '#5DBE62',
  shiny_capture: '#F2C94C',
  legendary_capture: '#F06C8A',
  ultra_beast_capture: '#73CEC0',
  mythical_capture: '#7466E0',
  badge: '#C99556',
  npc_win: '#E06A50',
  player_win: '#F08A3E',
  wild_win: '#8AA0AE',
  raid_den_win: '#E58FC4',
};

export const fmt = (n: number) => n.toLocaleString('pt-BR');

export function clock(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
  });
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `há ${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return `há ${d} ${d === 1 ? 'dia' : 'dias'}`;
}

export const pad = (n: number, len = 3) => String(n).padStart(len, '0');

export const DEX_TOTAL = 1025;

/** Coluna do TrainerRow que alimenta cada categoria */
export const CATEGORY_FIELD: Record<CategoryId, keyof TrainerRow> = {
  capture: 'capturas',
  shiny_capture: 'shinies',
  legendary_capture: 'lendarios',
  ultra_beast_capture: 'ultraentes',
  mythical_capture: 'miticos',
  badge: 'insignias',
  npc_win: 'vitorias_npc',
  player_win: 'vitorias_pvp',
  wild_win: 'vitorias_selvagem',
  raid_den_win: 'vitorias_raid',
};
