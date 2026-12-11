import Link from 'next/link';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { SiteShell } from '@/components/SiteShell';
import { CATEGORIES, POINTS_RULES_TEXT, getLeaderboard, type PeriodId, type TrainerRow } from '@/lib/store';
import { CATEGORY_COLOR, CATEGORY_FIELD, fmt, pad } from '@/lib/visual';

export const dynamic = 'force-dynamic';

const PERIODS: { id: PeriodId; label: string }[] = [
  { id: 'geral', label: 'Geral' },
  { id: 'semana', label: 'Semana' },
  { id: 'hoje', label: 'Hoje' },
];
const MEDAL = ['#F2C94C', '#B8C6CC', '#C07A45'];

export default async function RankingsPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; p?: string }>;
}) {
  const params = await searchParams;
  const period: PeriodId = PERIODS.some((x) => x.id === params.p) ? (params.p as PeriodId) : 'geral';
  const cat = CATEGORIES.find((c) => c.id === params.cat) ?? null; // null = pontos gerais
  const color = cat ? CATEGORY_COLOR[cat.id] : '#F2C94C';

  let rows: TrainerRow[] = [];
  try {
    rows = await getLeaderboard(period);
  } catch (err) {
    console.error(err);
  }

  const list = rows
    .map((t) => ({ t, v: cat ? Number(t[CATEGORY_FIELD[cat.id]]) : t.pontos }))
    .filter((r) => r.v > 0)
    .sort((a, b) => b.v - a.v);
  const max = list[0]?.v || 1;
  const unit = cat ? cat.unit : 'pontos';

  const href = (c: string | null, p: PeriodId) =>
    `/rankings${[c ? `cat=${c}` : '', p !== 'geral' ? `p=${p}` : ''].filter(Boolean).length ? '?' : ''}${[c ? `cat=${c}` : '', p !== 'geral' ? `p=${p}` : ''].filter(Boolean).join('&')}`;

  return (
    <SiteShell active="rankings" liveLabel="RANKINGS">
      <main className="max-w-[1320px] mx-auto px-5 sm:px-9 pt-11 pb-14 flex flex-col gap-8">
        <div>
          <div className="font-pixel text-[13px] text-[#F2C94C] tracking-[.08em]">TEMPORADA 01</div>
          <h1 className="px-title mt-3 text-5xl sm:text-[56px] leading-none">Rankings</h1>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Categoria">
          <Link href={href(null, period)} className={`px-btn ${!cat ? 'px-btn-on' : ''}`}>
            Pontos
          </Link>
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={href(c.id, period)} className={`px-btn ${cat?.id === c.id ? 'px-btn-on' : ''}`}>
              {c.label}
            </Link>
          ))}
        </div>

        <section className="px-panel" style={{ borderColor: color }}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-[18px] border-b-2 border-[#1F4458]">
            <h2 className="px-title text-xl">{cat ? `${cat.icon} ${cat.label}` : 'Classificação por pontos'}</h2>
            <div role="group" aria-label="Período" className="flex gap-1.5">
              {PERIODS.map((x) => (
                <Link key={x.id} href={href(cat?.id ?? null, x.id)} className={`px-btn ${x.id === period ? 'px-btn-on' : ''}`}>
                  {x.label}
                </Link>
              ))}
            </div>
          </div>

          {list.length === 0 ? (
            <p className="px-5 py-12 text-center text-[#8FB3C2] m-0">Nenhum registro nesse filtro ainda.</p>
          ) : (
            <ol className="list-none m-0 p-4 flex flex-col gap-2">
              {list.map((r, i) => (
                <li key={r.t.uuid}>
                  <Link
                    href={`/player/${r.t.uuid}`}
                    className="flex items-center gap-3.5 px-3 py-2.5 bg-[#0D2232] border-2 border-[#2C5A70] no-underline text-white hover:border-[#5FC3DC] hover:text-white"
                  >
                    <span
                      className="font-pixel text-xs min-w-[30px] text-center px-1 py-[3px]"
                      style={i < 3 ? { background: MEDAL[i], color: '#0B1A26' } : { color: '#8FB3C2' }}
                    >
                      {pad(i + 1, 2)}
                    </span>
                    <PlayerAvatar username={r.t.username} skinUrl={r.t.skinUrl} size={36} className="w-9 h-9 rounded-none!" />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{r.t.username}</div>
                      <div className="px-bar mt-1.5 max-w-[420px]" style={{ ['--c' as string]: color }}>
                        <i style={{ width: `${Math.max(3, Math.round((r.v / max) * 100))}%` }} />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono font-bold text-lg">{fmt(r.v)}</span>
                      <span className="block text-[11px] text-[#8FB3C2]">{unit}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          )}
          {!cat && (
            <div className="px-5 py-3.5 border-t-2 border-[#1F4458] font-mono text-xs text-[#8FB3C2]">{POINTS_RULES_TEXT}</div>
          )}
        </section>
      </main>
    </SiteShell>
  );
}
