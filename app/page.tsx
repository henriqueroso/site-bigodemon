import Link from 'next/link';
import { DuplasManager } from '@/components/DuplasManager';
import { LiveFeed } from '@/components/LiveFeed';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PlayerRegistry } from '@/components/PlayerRegistry';
import { SiteShell } from '@/components/SiteShell';
import { TrainersList } from '@/components/TrainersList';
import { BigodedexView } from '@/components/BigodedexView';
import { isCurrentUserAdmin } from '@/lib/admin';
import {
  CATEGORIES,
  CategoryId,
  Dupla,
  PeriodId,
  POINTS_RULES_TEXT,
  RecordEntry,
  StatEvent,
  TrainerRow,
  getAllPlayers,
  getDuplas,
  getLeaderboard,
  getPokemonSpriteUrl,
  getRecentEvents,
  getServerExtras,
} from '@/lib/store';
import { typeInfo } from '@/lib/tipos';
import { CATEGORY_COLOR, CATEGORY_FIELD, DEX_TOTAL, fmt, pad, shortDate, timeAgo } from '@/lib/visual';

export const dynamic = 'force-dynamic';

const PERIODS: { id: PeriodId; label: string }[] = [
  { id: 'geral', label: 'Geral' },
  { id: 'semana', label: 'Semana' },
  { id: 'hoje', label: 'Hoje' },
];

const MEDAL = ['#F2C94C', '#B8C6CC', '#C07A45'];

const safe = async <T,>(p: Promise<T>, fallback: T): Promise<T> => {
  try {
    return await p;
  } catch (err) {
    console.error(err);
    return fallback;
  }
};

function TypeChip({ id }: { id: string | null | undefined }) {
  const t = typeInfo(id);
  if (!t) return null;
  return (
    <span className="px-chip" style={{ background: t.bg, color: t.fg }}>
      {t.name}
    </span>
  );
}

function Counter({
  label,
  value,
  suffix,
  delta,
  color,
  gold,
  bar,
}: {
  label: string;
  value: string;
  suffix?: string;
  delta?: string;
  color: string;
  gold?: boolean;
  bar?: number;
}) {
  return (
    <div className="px-card">
      <div className="h-1.5" style={{ background: color }} />
      <div className="px-[18px] pt-3.5 pb-4">
        <div className="px-label">{label}</div>
        <div
          className="font-mono font-bold text-[34px] mt-1.5"
          style={{ color: gold ? '#F2C94C' : '#fff' }}
        >
          {value}
          {suffix && <span className="text-lg text-[#8FB3C2] font-normal">{suffix}</span>}
        </div>
        {delta && <div className="font-mono text-[13px] text-[#8EDB92]">{delta}</div>}
        {bar !== undefined && (
          <div className="px-bar mt-2" style={{ ['--c' as string]: color }}>
            <i style={{ width: `${Math.min(100, bar)}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}

function featured(events: StatEvent[]): StatEvent | null {
  const rare = events.find((e) =>
    ['shiny_capture', 'legendary_capture', 'mythical_capture', 'ultra_beast_capture'].includes(e.category)
  );
  return rare ?? events[0] ?? null;
}

function dialogLines(ev: StatEvent): { l1: string; l2: React.ReactNode } {
  const m = ev.metadata;
  const hi = (t: string) => <span style={{ color: '#9A6A00' }}>{t}</span>;
  switch (ev.category) {
    case 'capture':
    case 'shiny_capture':
    case 'legendary_capture':
    case 'mythical_capture':
    case 'ultra_beast_capture':
      return {
        l1: `${ev.username} capturou`,
        l2: (
          <>
            um {hi((m.species ?? 'Pokémon').toUpperCase())}
            {m.shiny ? <> {hi('SHINY')}</> : null}!
          </>
        ),
      };
    case 'player_win':
      return { l1: `${ev.username} venceu`, l2: <>{hi(m.opponent ?? 'outro player')} num duelo!</> };
    case 'raid_den_win':
      return { l1: `${ev.username} venceu`, l2: <>uma {hi('RAID DEN')}!</> };
    case 'badge':
      return { l1: `${ev.username} conquistou`, l2: <>a insígnia {hi((m.badge ?? '').replace(/_/g, ' '))}!</> };
    default:
      return { l1: `${ev.username} venceu`, l2: <>uma batalha!</> };
  }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; tab?: string; p?: string }>;
}) {
  const params = await searchParams;

  // ---------- Abas de gerenciamento ----------
  if (params.tab === 'players') {
    const [players, duplas] = await Promise.all([getAllPlayers(), getDuplas()]);
    return (
      <SiteShell active="players" liveLabel={`${players.length} TREINADORES`}>
        <main className="max-w-[1320px] mx-auto px-5 sm:px-9 pt-11 pb-14">
          <TrainersList players={players} duplas={duplas} />
        </main>
      </SiteShell>
    );
  }
  if (params.tab === 'draft') {
    const [players, duplas] = await Promise.all([getAllPlayers(), getDuplas()]);
    return (
      <SiteShell active="draft" liveLabel={`${duplas.length} DUPLAS`}>
        <main className="max-w-[1320px] mx-auto px-5 sm:px-9 pt-11 pb-14">
          <DuplasManager initialDuplas={duplas} players={players} />
        </main>
      </SiteShell>
    );
  }
  if (params.tab === 'dex') {
    const [players, duplas, isAdmin] = await Promise.all([
      getAllPlayers(),
      getDuplas(),
      isCurrentUserAdmin(),
    ]);
    return (
      <SiteShell active="dex" liveLabel="BIGODEDEX">
        <main className="max-w-[1320px] mx-auto px-5 sm:px-9 pt-11 pb-14">
          <BigodedexView players={players} duplas={duplas} isAdmin={isAdmin} />
        </main>
      </SiteShell>
    );
  }

  // ---------- Home ----------
  const period: PeriodId = PERIODS.some((x) => x.id === params.p) ? (params.p as PeriodId) : 'geral';
  const activeCat = CATEGORIES.find((c) => c.id === params.cat) ?? null;

  const [overall, shown, today, events, players, duplas, extras] = await Promise.all([
    safe(getLeaderboard('geral'), [] as TrainerRow[]),
    period === 'geral' ? null : safe(getLeaderboard(period), [] as TrainerRow[]),
    safe(getLeaderboard('hoje'), [] as TrainerRow[]),
    safe(getRecentEvents(25), [] as StatEvent[]),
    safe(getAllPlayers(), []),
    safe(getDuplas(), [] as Dupla[]),
    safe(getServerExtras(), null),
  ]);
  const table = shown ?? overall;

  const sum = (rows: TrainerRow[], k: keyof TrainerRow) => rows.reduce((a, r) => a + Number(r[k] ?? 0), 0);
  const totals = {
    capturas: sum(overall, 'capturas'),
    shinies: sum(overall, 'shinies'),
    batalhas: sum(overall, 'batalhas'),
    insignias: sum(overall, 'insignias'),
    lendarios: sum(overall, 'lendarios'),
    miticos: sum(overall, 'miticos'),
    ultraentes: sum(overall, 'ultraentes'),
  };
  const hoje = {
    capturas: sum(today, 'capturas'),
    shinies: sum(today, 'shinies'),
    batalhas: sum(today, 'batalhas'),
    insignias: sum(today, 'insignias'),
  };
  const plus = (v: number) => `+${fmt(v)} hoje`;

  const partnerOf = new Map<string, { name: string; tipo: string | null }>();
  for (const d of duplas) {
    partnerOf.set(d.players[0].minecraft_uuid, { name: d.players[1].username, tipo: d.tipos[1] });
    partnerOf.set(d.players[1].minecraft_uuid, { name: d.players[0].username, tipo: d.tipos[0] });
  }

  const leader = overall[0] ?? null;
  const second = overall[1] ?? null;
  const leaderToday = leader ? today.find((t) => t.uuid === leader.uuid)?.pontos ?? 0 : 0;
  const leaderShare = leader ? Math.round((leader.pontos / (leader.pontos + (second?.pontos ?? 0) || 1)) * 100) : 0;
  const feat = featured(events);
  const dialog = feat ? dialogLines(feat) : null;

  const rarity = (() => {
    const lend = totals.lendarios, mit = totals.miticos, ub = totals.ultraentes, sh = totals.shinies;
    const comuns = Math.max(0, totals.capturas - sh - lend - mit - ub);
    return [
      { label: 'Comuns', v: comuns, c: CATEGORY_COLOR.capture },
      { label: 'Shinies', v: sh, c: CATEGORY_COLOR.shiny_capture },
      { label: 'Lendários', v: lend, c: CATEGORY_COLOR.legendary_capture },
      { label: 'Míticos', v: mit, c: CATEGORY_COLOR.mythical_capture },
      { label: 'Ultra Beasts', v: ub, c: CATEGORY_COLOR.ultra_beast_capture },
    ];
  })();
  const rarityTotal = rarity.reduce((a, r) => a + r.v, 0) || 1;

  const catRows = activeCat
    ? overall
        .map((t) => ({ t, total: Number(t[CATEGORY_FIELD[activeCat.id]]) }))
        .filter((r) => r.total > 0)
        .sort((a, b) => b.total - a.total)
    : [];

  const recEntry = (
    label: string,
    color: string,
    e: RecordEntry | null | undefined,
    big: string,
    sub: string
  ) => ({ label, color, filled: !!e, big: e ? big || '—' : '', sub: e ? sub : 'ninguém ainda — vaga aberta' });
  const recDate = (e: RecordEntry | null | undefined) => (e?.at ? `${e.username} · ${shortDate(e.at)}` : '');
  const records = [
    recEntry('PRIMEIRO LENDÁRIO', '#F06C8A', extras?.primeiroLendario, extras?.primeiroLendario?.pokemon ?? '', recDate(extras?.primeiroLendario)),
    recEntry('PRIMEIRO SHINY', '#F2C94C', extras?.primeiroShiny, extras?.primeiroShiny?.pokemon ?? '', recDate(extras?.primeiroShiny)),
    recEntry(
      'MAIS CAPTURAS EM 1 DIA',
      '#5DBE62',
      extras?.maisCapturasDia,
      fmt(extras?.maisCapturasDia?.total ?? 0),
      extras?.maisCapturasDia
        ? `${extras.maisCapturasDia.username} · ${(extras.maisCapturasDia.dia ?? '').split('-').reverse().slice(0, 2).join('/')}`
        : ''
    ),
    recEntry('PRIMEIRO NÍVEL 100', '#7466E0', extras?.primeiroNivel100, extras?.primeiroNivel100?.pokemon ?? '', recDate(extras?.primeiroNivel100)),
  ];

  const periodHref = (id: PeriodId) =>
    `/?${[id !== 'geral' ? `p=${id}` : '', params.cat ? `cat=${params.cat}` : ''].filter(Boolean).join('&')}#rankings`;

  return (
    <SiteShell active="home" liveLabel="AO VIVO">
      <main className="max-w-[1320px] mx-auto px-5 sm:px-9 pt-11 pb-14 flex flex-col gap-[52px]">
        {/* HERO */}
        <section className="flex flex-wrap items-stretch justify-between gap-8">
          <div className="flex-[1_1_520px] min-w-0 flex flex-col justify-between gap-7">
            <div>
              <div className="font-pixel text-[13px] text-[#F2C94C] tracking-[.08em]">
                TEMPORADA 01{extras?.diaTemporada ? ` · DIA ${extras.diaTemporada}` : ''}
              </div>
              <h1 className="px-title mt-3 mb-3.5 text-5xl sm:text-[64px] leading-none">Ranking geral</h1>
              <p className="m-0 max-w-[560px] text-lg leading-normal text-[#A9C7D2]">
                Tudo que acontece no server, contado em tempo real. Capturou, venceu, conquistou uma insígnia — virou ponto.
              </p>
            </div>

            {dialog && feat && (
              <div className="px-dialog max-w-[640px] px-[26px] pt-5 pb-[22px]">
                <div className="font-pixel text-lg leading-[1.55]">
                  {dialog.l1}
                  <br />
                  {dialog.l2}
                </div>
                <div className="font-mono text-xs text-[#4D5D68] mt-2">{timeAgo(feat.occurred_at)}</div>
              </div>
            )}
          </div>

          {/* card do líder */}
          <div className="flex-[0_1_400px] min-w-[300px] bg-[#10283A] border-2 border-[#F2C94C] shadow-[5px_5px_0_#04090D] px-[22px] pt-[22px] pb-5 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <span className="font-pixel text-[11px] text-[#F2C94C] tracking-[.08em]">LÍDER ATUAL</span>
              <span className="font-pixel text-[10px] text-[#0B1A26] bg-[#F2C94C] px-[7px] py-[3px]">CAMPEÃO</span>
            </div>
            {leader ? (
              <>
                <Link href={`/player/${leader.uuid}`} className="flex flex-col items-center no-underline">
                  <div className="h-[150px] flex items-end justify-center">
                    <PlayerAvatar
                      username={leader.username}
                      skinUrl={leader.skinUrl}
                      size={36}
                      variant="body"
                      pixelated
                      className="h-[150px] w-auto"
                    />
                  </div>
                  <div className="w-[220px] h-[30px] -mt-3 rounded-[50%] bg-[#2F5E3A] shadow-[inset_0_-4px_0_#234A2C,0_0_0_2px_#5DBE62]" />
                </Link>
                <div className="bg-[#F4F1E4] border-[3px] border-[#1C2B36] px-3.5 py-2.5 text-[#1C2B36]">
                  <div className="flex justify-between items-baseline font-pixel">
                    <Link href={`/player/${leader.uuid}`} className="text-lg text-[#1C2B36] no-underline hover:text-[#1C2B36] truncate">
                      {leader.username}
                    </Link>
                    <span className="text-xs">#001</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="font-pixel text-[10px] text-[#F2C94C] bg-[#1C2B36] px-[5px] py-px">PTS</span>
                    <div className="flex-1 h-2 bg-[#C9C4AF] border-2 border-[#1C2B36]">
                      <div className="h-full bg-[#5DBE62]" style={{ width: `${leaderShare}%` }} />
                    </div>
                  </div>
                  <div className="text-right font-mono text-[13px] mt-1.5">
                    {fmt(leader.pontos)}
                    {leaderToday > 0 ? ` · +${fmt(leaderToday)} hoje` : ''}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm text-[#8FB3C2] py-10 text-center">Ninguém pontuou ainda.</div>
            )}
          </div>
        </section>

        {/* CONTADORES */}
        <section aria-label="Totais do server" className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
          <Counter label="CAPTURAS" value={fmt(totals.capturas)} delta={plus(hoje.capturas)} color="#5DBE62" />
          <Counter label="SHINIES" value={fmt(totals.shinies)} delta={plus(hoje.shinies)} color="#F2C94C" gold />
          <Counter label="BATALHAS" value={fmt(totals.batalhas)} delta={plus(hoje.batalhas)} color="#E06A50" />
          {extras?.especiesServer != null ? (
            <Counter
              label="DEX DO SERVER"
              value={fmt(extras.especiesServer)}
              suffix={`/${DEX_TOTAL}`}
              color="#4A90DA"
              bar={(extras.especiesServer / DEX_TOTAL) * 100}
            />
          ) : (
            <Counter
              label="LENDÁRIOS"
              value={fmt(totals.lendarios + totals.miticos + totals.ultraentes)}
              color="#4A90DA"
            />
          )}
          <Counter label="INSÍGNIAS" value={fmt(totals.insignias)} delta={plus(hoje.insignias)} color="#E58FC4" />
        </section>

        {/* TABELA + FEED */}
        <section id="rankings" className="flex flex-wrap gap-6 items-start scroll-mt-6">
          <div className="px-panel flex-[999_1_700px] min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]">
              <h2 className="px-title text-xl">Classificação dos treinadores</h2>
              <div role="group" aria-label="Período" className="flex gap-1.5">
                {PERIODS.map((x) => (
                  <Link
                    key={x.id}
                    href={periodHref(x.id)}
                    className={`px-btn ${x.id === period ? 'px-btn-on' : ''}`}
                  >
                    {x.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="rank min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '6%' }}>#</th>
                    <th scope="col" style={{ width: '22%' }}>Treinador</th>
                    <th scope="col" style={{ width: '19%' }}>Dupla</th>
                    <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Pontos</th>
                    <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Capturas</th>
                    <th scope="col" style={{ width: '8%', textAlign: 'right' }}>Shinies</th>
                    <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Batalhas</th>
                    <th scope="col" style={{ width: '13%' }}>Dex</th>
                  </tr>
                </thead>
                <tbody>
                  {table.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center text-[#8FB3C2] py-10">
                        Nenhum treinador pontuou {period === 'hoje' ? 'hoje' : period === 'semana' ? 'nesta semana' : 'ainda'}.
                      </td>
                    </tr>
                  )}
                  {table.map((t, i) => {
                    const partner = partnerOf.get(t.uuid);
                    const dexPct = t.especies != null ? Math.round((t.especies / DEX_TOTAL) * 100) : null;
                    return (
                      <tr key={t.uuid}>
                        <td>
                          <span
                            className="inline-block min-w-[26px] text-center font-pixel px-1 py-[3px]"
                            style={
                              i < 3
                                ? { background: MEDAL[i], color: '#0B1A26' }
                                : { color: '#8FB3C2' }
                            }
                          >
                            {i + 1}
                          </span>
                        </td>
                        <th scope="row" style={{ fontWeight: 500 }}>
                          <Link href={`/player/${t.uuid}`} className="flex items-center gap-2.5 text-white no-underline hover:text-[#F2C94C]">
                            <PlayerAvatar
                              username={t.username}
                              skinUrl={t.skinUrl}
                              size={30}
                              className="w-[30px] h-[30px] rounded-none!"
                            />
                            <span className="truncate">{t.username}</span>
                          </Link>
                        </th>
                        <td>
                          {partner ? (
                            <span className="flex items-center gap-2 text-sm">
                              {partner.name} <TypeChip id={partner.tipo} />
                            </span>
                          ) : (
                            <span className="text-[#5D8396]">—</span>
                          )}
                        </td>
                        <td className="text-right font-mono font-bold">{fmt(t.pontos)}</td>
                        <td className="text-right font-mono">{fmt(t.capturas)}</td>
                        <td className="text-right font-mono" style={{ color: t.shinies ? '#F2C94C' : '#8FB3C2' }}>
                          {fmt(t.shinies)}
                        </td>
                        <td className="text-right font-mono">{fmt(t.batalhas)}</td>
                        <td>
                          {dexPct === null ? (
                            <span className="text-[#5D8396]">—</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 bg-[#0B1A26]">
                                <div className="h-full bg-[#4A90DA]" style={{ width: `${Math.max(dexPct, t.especies ? 2 : 0)}%` }} />
                              </div>
                              <span className="font-mono text-xs text-[#A9C7D2]">{dexPct}%</span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3.5 border-t-2 border-[#1F4458] font-mono text-xs text-[#8FB3C2]">
              {POINTS_RULES_TEXT}
            </div>
          </div>

          <LiveFeed initialEvents={events} />
        </section>

        {/* RANKINGS POR CATEGORIA */}
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="px-title text-[28px]">Rankings por categoria</h2>
            {activeCat && (
              <Link href="/#rankings" className="font-pixel text-[13px]">
                Fechar lista completa ×
              </Link>
            )}
          </div>
          <div className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
            {CATEGORIES.map((cat) => {
              const field = CATEGORY_FIELD[cat.id];
              const color = CATEGORY_COLOR[cat.id];
              const top = overall
                .map((t) => ({ t, v: Number(t[field]) }))
                .filter((r) => r.v > 0)
                .sort((a, b) => b.v - a.v)
                .slice(0, 3);
              const max = top[0]?.v || 1;
              return (
                <article key={cat.id} className="px-card flex flex-col" style={{ borderColor: color }}>
                  <div
                    className="flex justify-between items-center px-4 py-2 text-[#0B1A26]"
                    style={{ background: color }}
                  >
                    <h3 className="px-title text-sm text-[#0B1A26]!">{cat.label}</h3>
                    <Link
                      href={`/rankings?cat=${cat.id}`}
                      className="font-pixel text-[10px] uppercase text-[#0B1A26] no-underline hover:text-[#0B1A26] hover:underline"
                    >
                      {cat.unit} →
                    </Link>
                  </div>
                  <div className="flex flex-col gap-2.5 p-4">
                    {top.length === 0 && <p className="text-[13px] text-[#8FB3C2] m-0">Sem registros ainda.</p>}
                    {top.map((r, i) => (
                      <div key={r.t.uuid}>
                        <div className="flex justify-between text-[13px]">
                          <Link href={`/player/${r.t.uuid}`} className="text-[#E6F4F8] no-underline hover:text-white truncate">
                            {i + 1} · {r.t.username}
                          </Link>
                          <span className="font-mono">{fmt(r.v)}</span>
                        </div>
                        <div className="px-bar mt-[5px]" style={{ ['--c' as string]: color, border: 0 }}>
                          <i style={{ width: `${Math.round((r.v / max) * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          {activeCat && (
            <div id="categoria" className="px-panel scroll-mt-6" style={{ borderColor: CATEGORY_COLOR[activeCat.id] }}>
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b-2 border-[#1F4458]">
                <h3 className="px-title text-xl">
                  {activeCat.icon} {activeCat.label}
                </h3>
                <span className="font-pixel text-[11px] text-[#8FB3C2]">{catRows.length} TREINADORES</span>
              </div>
              {catRows.length === 0 ? (
                <p className="px-5 py-10 text-center text-[#8FB3C2]">Nenhum registro nessa categoria ainda.</p>
              ) : (
                <ol className="list-none m-0 p-4 flex flex-col gap-2">
                  {catRows.map((r, i) => (
                    <li key={r.t.uuid}>
                      <Link
                        href={`/player/${r.t.uuid}`}
                        className="flex items-center gap-3.5 px-3 py-2.5 bg-[#0D2232] border-2 border-[#2C5A70] no-underline text-white hover:border-[#5FC3DC] hover:text-white"
                      >
                        <span className="font-pixel text-xs w-9 text-center text-[#F2C94C]">{pad(i + 1, 2)}</span>
                        <PlayerAvatar
                          username={r.t.username}
                          skinUrl={r.t.skinUrl}
                          size={36}
                          className="w-9 h-9 rounded-none!"
                        />
                        <span className="flex-1 min-w-0 truncate font-semibold">{r.t.username}</span>
                        <span className="font-mono font-bold">{fmt(r.total)}</span>
                        <span className="hidden sm:inline text-xs text-[#8FB3C2] w-20">{activeCat.unit}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </section>

        {/* MAIS CAPTURADOS + RARIDADE */}
        <section id="pokedex" className="flex flex-wrap gap-6 items-stretch scroll-mt-6">
          <div className="flex-[999_1_640px] min-w-0 flex flex-col gap-4">
            <h2 className="px-title text-[28px]">Mais capturados no server</h2>
            {extras && extras.topEspecies.length > 0 ? (
              <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
                {extras.topEspecies.map((s, i) => {
                  const sprite = getPokemonSpriteUrl(s.dex ?? undefined, false);
                  return (
                    <div key={s.pokemon} className="bg-[#10283A] border-2 border-[#2C5A70] p-3.5 flex flex-col gap-2">
                      <div className="flex justify-between font-mono text-xs text-[#8FB3C2]">
                        <span>{s.dex ? `#${pad(s.dex, 4)}` : '—'}</span>
                        <span style={i === 0 ? { color: '#F2C94C' } : undefined}>{i + 1}º</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {sprite && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={sprite} alt="" className="w-14 h-14 object-contain pixelated shrink-0" />
                        )}
                        <div className="font-pixel text-base text-white break-words min-w-0">{s.pokemon}</div>
                      </div>
                      <div className="font-mono text-xl font-bold mt-1">
                        {fmt(s.total)}
                        <span className="text-xs font-normal text-[#8FB3C2]"> capturas</span>
                      </div>
                      {s.shinies > 0 && (
                        <span className="px-chip self-start" style={{ background: '#F2C94C', color: '#1B1A0A' }}>
                          {s.shinies} shiny
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-well p-6 text-sm text-[#8FB3C2]">Ainda sem capturas registradas.</div>
            )}
          </div>

          <div className="flex-[1_1_340px] min-w-0 flex flex-col gap-4">
            <h2 className="px-title text-[28px]">Raridade das capturas</h2>
            <div className="bg-[#10283A] border-2 border-[#2C5A70] p-[18px] flex flex-col gap-4 flex-1">
              <div
                role="img"
                aria-label={`Capturas por raridade: ${rarity.map((r) => `${r.label} ${fmt(r.v)}`).join(', ')}`}
                className="flex h-[22px] gap-0.5"
              >
                {rarity
                  .filter((r) => r.v > 0)
                  .map((r) => (
                    <span key={r.label} style={{ width: `${(r.v / rarityTotal) * 100}%`, background: r.c, minWidth: 4 }} />
                  ))}
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                {rarity.map((r) => (
                  <span key={r.label} className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5" style={{ background: r.c }} />
                    {r.label}
                    <b className="ml-auto font-mono">{fmt(r.v)}</b>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RECORDES */}
        <section id="recordes" className="flex flex-col gap-5 scroll-mt-6">
          <h2 className="px-title text-[28px]">Recordes do server</h2>
          <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
            {records.map((rec) => (
              <div
                key={rec.label}
                className="px-5 py-5 bg-[#0D2232]"
                style={{ border: `2px ${rec.filled ? 'solid' : 'dashed'} #2C5A70` }}
              >
                <div className="font-pixel text-[11px] tracking-[.06em]" style={{ color: rec.filled ? rec.color : '#8FB3C2' }}>
                  {rec.label}
                </div>
                <div className="font-pixel text-[22px] mt-2.5" style={{ color: rec.filled ? '#fff' : '#8FB3C2' }}>
                  {rec.filled ? rec.big : '???'}
                </div>
                <div className="text-sm text-[#A9C7D2] mt-1">{rec.sub}</div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </SiteShell>
  );
}