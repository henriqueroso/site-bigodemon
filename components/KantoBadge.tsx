// Insígnias de Kanto em pixel art (8x8). Cada slot só "acende" quando o jogador conquista a insígnia.
type R = [number, number, number, number];

export const KANTO_BADGES: { id: string; name: string; leader: string; color: string; keys: string[]; shape: R[] }[] = [
  { id: 'boulder', name: 'Pedra', leader: 'Brock', color: '#A89A6A', keys: ['boulder', 'pedra'],
    shape: [[2, 0, 4, 1], [1, 1, 6, 1], [0, 2, 8, 4], [1, 6, 6, 1], [2, 7, 4, 1]] },
  { id: 'cascade', name: 'Cascata', leader: 'Misty', color: '#4A90DA', keys: ['cascade', 'cascata'],
    shape: [[3, 0, 2, 1], [2, 1, 4, 1], [2, 2, 4, 1], [1, 3, 6, 3], [2, 6, 4, 1], [3, 7, 2, 1]] },
  { id: 'thunder', name: 'Trovão', leader: 'Lt. Surge', color: '#F2C94C', keys: ['thunder', 'trov'],
    shape: [[4, 0, 3, 1], [3, 1, 3, 1], [2, 2, 3, 1], [1, 3, 6, 1], [3, 4, 3, 1], [2, 5, 2, 1], [1, 6, 2, 1], [1, 7, 1, 1]] },
  { id: 'rainbow', name: 'Arco-íris', leader: 'Erika', color: '#5DBE62', keys: ['rainbow', 'arco'],
    shape: [[3, 0, 2, 2], [0, 3, 3, 2], [5, 3, 3, 2], [3, 3, 2, 2], [3, 6, 2, 2], [2, 2, 1, 1], [5, 2, 1, 1], [2, 5, 1, 1], [5, 5, 1, 1]] },
  { id: 'soul', name: 'Alma', leader: 'Koga', color: '#A55EC9', keys: ['soul', 'alma'],
    shape: [[2, 0, 4, 1], [1, 1, 6, 1], [0, 2, 8, 3], [1, 5, 2, 1], [3, 5, 2, 1], [5, 5, 2, 1], [1, 6, 1, 1], [4, 6, 1, 1], [6, 6, 1, 1]] },
  { id: 'marsh', name: 'Pântano', leader: 'Sabrina', color: '#F06C8A', keys: ['marsh', 'pantano'],
    shape: [[2, 0, 4, 1], [1, 1, 6, 1], [0, 2, 8, 2], [1, 4, 6, 1], [2, 5, 4, 1], [3, 6, 2, 1], [3, 7, 2, 1]] },
  { id: 'volcano', name: 'Vulcão', leader: 'Blaine', color: '#F08A3E', keys: ['volcano', 'vulc'],
    shape: [[3, 0, 2, 1], [3, 1, 2, 1], [2, 2, 4, 1], [2, 3, 4, 1], [1, 4, 6, 1], [1, 5, 6, 1], [0, 6, 8, 2]] },
  { id: 'earth', name: 'Terra', leader: 'Giovanni', color: '#C99556', keys: ['earth', 'terra'],
    shape: [[2, 0, 4, 1], [1, 1, 6, 1], [0, 2, 8, 4], [1, 6, 6, 1], [2, 7, 4, 1]] },
];

/** Descobre qual insígnia de Kanto o nome enviado pelo mod representa (null se não for de Kanto). */
export function matchBadge(raw: string): number | null {
  const norm = raw.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const i = KANTO_BADGES.findIndex((b) => b.keys.some((k) => norm.includes(k)));
  return i >= 0 ? i : null;
}

export function KantoBadge({ index, on }: { index: number; on: boolean }) {
  const b = KANTO_BADGES[index];
  return (
    <div
      className="flex flex-col items-center gap-1 bg-[#0D2232] p-2"
      style={{ border: `2px ${on ? 'solid' : 'dashed'} ${on ? b.color : '#2C5A70'}` }}
      title={on ? `Insígnia ${b.name} (${b.leader})` : `${b.name} — ${b.leader} (não conquistada)`}
    >
      <svg viewBox="0 0 8 8" shapeRendering="crispEdges" role="img" aria-label={`Insígnia ${b.name}${on ? '' : ' (bloqueada)'}`} className="w-full h-auto max-w-[44px]">
        {b.shape.map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} fill={on ? b.color : '#1F4458'} />
        ))}
        {on ? <rect x="3" y="3" width="2" height="2" fill="#fff" fillOpacity="0.75" /> : null}
      </svg>
      <span className="font-pixel text-[9px] text-center leading-tight" style={{ color: on ? '#fff' : '#5D8396' }}>
        {b.name}
      </span>
    </div>
  );
}
