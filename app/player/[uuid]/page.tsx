import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EventLine } from '@/components/EventLine';
import { KANTO_BADGES, KantoBadge, matchBadge } from '@/components/KantoBadge';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PlayerServerStatusBadge } from '@/components/PlayerServerStatusBadge';
import { SkinModel3D } from '@/components/SkinModel3D';
import { SiteShell } from '@/components/SiteShell';
import { PlayerPokedexCard } from '@/components/PlayerPokedexCard';
import {
  CATEGORIES,
  getDuplas,
  getLeaderboard,
  getPlayerBadges,
  getPlayerProfile,
  getPokemonSpriteUrl,
  getRecentCaptures,
  type Dupla,
  type StatEvent,
  type TrainerRow,
} from '@/lib/store';
import { typeInfo } from '@/lib/tipos';
import {
  CATEGORY_COLOR,
  CATEGORY_FIELD,
  DEX_TOTAL,
  clock,
  fmt,
  pad,
  shortDate,
  timeAgo,
} from '@/lib/visual';

export const dynamic = 'force-dynamic';

const safe = async <T,>(p: Promise<T>, fallback: T): Promise<T> => {
  try {
    return await p;
  } catch (err) {
    console.error(err);
    return fallback;
  }
};

function TypeChip({ id, size = 11 }: { id: string | null | undefined; size?: number }) {
  const t = typeInfo(id);
  if (!t) return null;
  return (
    <span
      className="font-pixel uppercase px-2 py-1"
      style={{ background: t.bg, color: t.fg, fontSize: size }}
    >
      {t.name}
    </span>
  );
}

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = await params;
  const profile = await getPlayerProfile(uuid);
  if (!profile) notFound();

  const [overall, duplas, captures, badgeNames] = await Promise.all([
    safe(getLeaderboard('geral'), [] as TrainerRow[]),
    safe(getDuplas(), [] as Dupla[]),
    safe(getRecentCaptures(profile.player.minecraft_uuid, 5), [] as StatEvent[]),
    safe(getPlayerBadges(profile.player.minecraft_uuid), [] as string[]),
  ]);

  const me = profile.player;
  const idx = overall.findIndex((t) => t.uuid === me.minecraft_uuid);
  const rank = idx >= 0 ? idx + 1 : null;
  const row = idx >= 0 ? overall[idx] : null;
  const prev = idx > 0 ? overall[idx - 1] : null;
  const next = idx >= 0 && idx < overall.length - 1 ? overall[idx + 1] : null;

  const valueOf = (catId: (typeof CATEGORIES)[number]['id']) =>
    row ? Number(row[CATEGORY_FIELD[catId]]) : (profile.stats[catId] ?? 0);

  const maxOf = (catId: (typeof CATEGORIES)[number]['id']) =>
    Math.max(1, ...overall.map((t) => Number(t[CATEGORY_FIELD[catId]])), valueOf(catId));

  const capturas = valueOf('capture');
  const batalhas =
    row?.batalhas ??
    (['npc_win', 'player_win', 'wild_win', 'raid_den_win'] as const).reduce(
      (a, c) => a + valueOf(c),
      0
    );
  const especies = row?.especies ?? null;

  const dupla = duplas.find((d) => d.players.some((p) => p.minecraft_uuid === me.minecraft_uuid));
  const slot = dupla ? (dupla.players[0].minecraft_uuid === me.minecraft_uuid ? 0 : 1) : null;
  const partner = dupla && slot !== null ? dupla.players[slot === 0 ? 1 : 0] : null;
  const myType = dupla && slot !== null ? dupla.tipos[slot] : null;
  const partnerType = dupla && slot !== null ? dupla.tipos[slot === 0 ? 1 : 0] : null;

  const last = profile.recentEvents[0];
  const lastAgo = last ? Date.now() - new Date(last.occurred_at).getTime() : null;
  const lastLabel =
    last === undefined
      ? '—'
      : lastAgo! < 5 * 60_000
        ? 'agora'
        : timeAgo(last.occurred_at).replace('há ', '');

  const owned = new Set(badgeNames.map(matchBadge).filter((x): x is number => x !== null));
  const unlocked = owned.size;

  const since = me.createdAt
    ? shortDate(me.createdAt) + '/' + new Date(me.createdAt).getFullYear()
    : null;
  const shinyCount = valueOf('shiny_capture');
  const bio =
    capturas + batalhas + valueOf('badge') === 0
      ? 'Ainda não registrou nada no server. A aventura começa agora!'
      : `${since ? `Cadastrado em ${since}. ` : ''}${fmt(capturas)} capturas${
          shinyCount ? `, ${fmt(shinyCount)} ${shinyCount > 1 ? 'shinies' : 'shiny'}` : ''
        } e ${fmt(batalhas)} vitórias em batalha${
          valueOf('badge')
            ? `, com ${fmt(valueOf('badge'))} insígnia${valueOf('badge') > 1 ? 's' : ''}`
            : ''
        }.`;

  const slots = Array.from({ length: 5 }, (_, i) => captures[i] ?? null);

  const statRows = [
    ...CATEGORIES.map((c) => ({
      label: c.label.toUpperCase(),
      value: fmt(valueOf(c.id)),
      pct: (valueOf(c.id) / maxOf(c.id)) * 100,
      color: CATEGORY_COLOR[c.id],
    })),
    ...(especies !== null
      ? [
          {
            label: 'DEX',
            value: `${fmt(especies)}/${DEX_TOTAL}`,
            pct: (especies / DEX_TOTAL) * 100,
            color: '#4A90DA',
          },
        ]
      : []),
  ];

  return (
    <SiteShell active="players" liveLabel={rank ? `TREINADOR #${pad(rank)}` : 'TREINADOR'}>
      <main className="max-w-[1320px] mx-auto px-5 sm:px-9 pt-11 pb-12 flex flex-col gap-11">
        <section className="flex flex-wrap gap-10 items-start">
          {/* ESQUERDA + CENTRO (modelo 3D) + POKÉDEX HORIZONTAL ABAIXO */}
          <div className="flex-[2_1_660px] min-w-0 flex flex-col gap-6">
            <div className="flex flex-wrap gap-9 items-stretch">
              {/* ESQUERDA */}
              <div className="flex-[1_1_290px] min-w-0 flex flex-col gap-6">
                <div>
                  <div className="flex items-center gap-2.5 font-mono text-[15px] text-[#F2C94C]">
                    {rank ? `#${pad(rank)}` : 'SEM RANKING'}
                    {rank === 1 && (
                      <span className="font-pixel text-[10px] text-[#0B1A26] bg-[#F2C94C] px-[7px] py-[3px]">
                        CAMPEÃO
                      </span>
                    )}
                  </div>
                  <h1 className="px-title mt-2.5 mb-2 text-4xl sm:text-[44px] leading-[1.05] [overflow-wrap:anywhere]">
                    {me.username}
                  </h1>
                  <div className="flex gap-2 items-center flex-wrap">
                    {myType ? (
                      <TypeChip id={myType} />
                    ) : (
                      <span className="font-pixel text-[11px] px-2 py-1 border-2 border-dashed border-[#2C5A70] text-[#8FB3C2]">
                        SEM TIPO
                      </span>
                    )}
                    <PlayerServerStatusBadge username={me.username} />
                  </div>
                </div>

                <div className="px-dialog px-5 pt-5 pb-6">
                  <p className="m-0 text-[15px] leading-[1.6] text-[#1C2B36]">{bio}</p>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="px-card shadow-none! px-4 py-3.5">
                    <div className="px-label text-[10px]!">PONTOS</div>
                    <div className="font-mono font-bold text-[24px] mt-1 text-[#F2C94C]">
                      {fmt(row?.pontos ?? 0)}
                    </div>
                  </div>
                  <div className="px-card shadow-none! px-4 py-3.5">
                    <div className="px-label text-[10px]!">NO SERVER DESDE</div>
                    <div className="font-mono font-bold text-[24px] mt-1">{since ?? '—'}</div>
                  </div>
                  <div className="px-card shadow-none! px-4 py-3.5">
                    <div className="px-label text-[10px]!">VITÓRIAS</div>
                    <div className="font-mono font-bold text-[24px] mt-1">{fmt(batalhas)}</div>
                  </div>
                  <div className="px-card shadow-none! px-4 py-3.5">
                    <div className="px-label text-[10px]!">ÚLTIMA VEZ</div>
                    <div className="font-mono font-bold text-[24px] mt-1 text-[#8EDB92]">
                      {lastLabel}
                    </div>
                  </div>
                </div>
              </div>

              {/* CENTRO: palco alinhado à base de ÚLTIMA VEZ */}
              <div className="px-panel self-stretch flex-1 w-full sm:w-[330px] sm:max-w-[330px] relative overflow-hidden flex flex-col items-center justify-end px-4 pt-6 pb-5">
                <div className="absolute inset-x-0 bottom-0 h-[34%] bg-[#163A2A] border-t-2 border-[#2F5E3A]" />
                <div className="relative w-full flex justify-center">
                  <SkinModel3D username={me.username} skinUrl={me.skinUrl} />
                </div>
                <div className="relative w-[210px] max-w-full h-6 mt-2 rounded-[50%] bg-[#2F5E3A] shadow-[inset_0_-4px_0_#234A2C,0_0_0_2px_#5DBE62]" />
              </div>
            </div>

            {/* POKÉDEX DO TREINADOR: debaixo de VITÓRIAS até embaixo do modelo 3D */}
            <PlayerPokedexCard
              playerUuid={me.minecraft_uuid}
              initialEvents={profile.recentEvents}
              fallbackSpeciesCount={especies}
            />
          </div>

          {/* DIREITA */}
          <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-7">
            <div>
              <h2 className="px-label m-0 mb-3 text-[13px]!">DUPLA</h2>
              {dupla && partner ? (
                <Link
                  href={`/player/${partner.minecraft_uuid}`}
                  className="px-card shadow-none! flex items-center gap-3 p-3.5 no-underline text-white hover:text-white hover:border-[#5FC3DC]"
                >
                  <PlayerAvatar
                    username={partner.username}
                    skinUrl={partner.skinUrl}
                    size={42}
                    className="w-[42px] h-[42px] rounded-none!"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate">{partner.username}</div>
                    <div className="font-mono text-[11px] text-[#8FB3C2] truncate">{dupla.nome}</div>
                  </div>
                  <TypeChip id={partnerType} size={10} />
                </Link>
              ) : (
                <div className="px-well border-dashed px-4 py-3.5 text-sm text-[#8FB3C2]">
                  Sem dupla formada.
                </div>
              )}
            </div>

            <div className="bg-[#10283A] border-2 border-[#2C5A70] px-5 py-4 flex flex-col gap-3.5">
              <h2 className="px-label m-0 text-[13px]!">ESTATÍSTICAS</h2>
              {statRows.map((s) => (
                <div key={s.label}>
                  <div className="flex justify-between font-pixel text-[11px]">
                    <span>{s.label}</span>
                    <span>{s.value}</span>
                  </div>
                  <div className="px-bar mt-[5px]" style={{ ['--c' as string]: s.color }}>
                    <i style={{ width: `${Math.min(100, s.pct)}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div>
              <h2 className="px-label m-0 mb-3 text-[13px]!">
                INSÍGNIAS DE KANTO · {unlocked}/8
              </h2>
              <div className="grid grid-cols-4 gap-2.5">
                {KANTO_BADGES.map((b, i) => (
                  <KantoBadge key={b.id} index={i} on={owned.has(i)} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ÚLTIMAS CAPTURAS */}
        <section className="flex flex-col gap-4">
          <h2 className="px-title text-[22px]">Últimas capturas</h2>
          <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
            {slots.map((ev, i) => {
              if (!ev) {
                return (
                  <div
                    key={`vazio-${i}`}
                    className="bg-[#0D2232] border-2 border-dashed border-[#2C5A70] p-3.5 flex items-center justify-center font-pixel text-xs text-[#8FB3C2] min-h-[104px]"
                  >
                    Slot vazio
                  </div>
                );
              }
              const sprite = getPokemonSpriteUrl(ev.metadata.dex, ev.metadata.shiny);
              const shiny = !!ev.metadata.shiny;
              return (
                <div
                  key={ev.event_id}
                  className="px-card"
                  style={shiny ? { borderColor: '#F2C94C' } : undefined}
                >
                  <div className="h-1.5" style={{ background: CATEGORY_COLOR[ev.category] }} />
                  <div className="px-3.5 pt-3 pb-3.5">
                    <div className="flex justify-between font-mono text-xs text-[#8FB3C2]">
                      <span>
                        {ev.metadata.dex ? `#${pad(ev.metadata.dex, 4)}` : '#????'}
                        {ev.metadata.level ? ` · Nv. ${ev.metadata.level}` : ''}
                      </span>
                      {shiny && <span className="text-[#F2C94C]">SHINY</span>}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      {sprite && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={sprite} alt="" className="w-12 h-12 object-contain pixelated shrink-0" />
                      )}
                      <div className="font-pixel text-base break-words min-w-0">
                        {ev.metadata.species ?? 'Pokémon'}
                      </div>
                    </div>
                    <div className="font-mono text-[11px] text-[#8FB3C2] mt-2">
                      {timeAgo(ev.occurred_at)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* REGISTRO DE ATIVIDADES */}
        <section className="flex flex-col gap-4">
          <h2 className="px-title text-[22px]">Registro de atividades</h2>
          <div className="px-panel">
            {profile.recentEvents.length === 0 ? (
              <p className="px-5 py-8 text-sm text-[#8FB3C2] m-0">
                Nenhuma atividade registrada ainda.
              </p>
            ) : (
              <ol className="list-none m-0 px-5 py-2 flex flex-col">
                {profile.recentEvents.map((ev, i, arr) => (
                  <li
                    key={ev.event_id}
                    className={`flex items-start gap-3 py-3 ${
                      i < arr.length - 1 ? 'border-b border-dashed border-[#2C5A70]' : ''
                    }`}
                  >
                    <span
                      className="w-3 h-3 shrink-0 mt-1"
                      style={{ background: CATEGORY_COLOR[ev.category] }}
                    />
                    <div className="flex-1 min-w-0 text-sm leading-[1.45] text-[#D7E9EF]">
                      <EventLine ev={ev} linkName={false} />
                    </div>
                    <span className="font-mono text-[11px] text-[#8FB3C2] shrink-0">
                      {shortDate(ev.occurred_at)} {clock(ev.occurred_at)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        {/* ANTERIOR / PRÓXIMO */}
        <nav
          aria-label="Outros treinadores"
          className="flex justify-between gap-4 pt-2 border-t-2 border-[#1F4458]"
        >
          {prev ? (
            <Link
              href={`/player/${prev.uuid}`}
              className="font-pixel text-[13px] no-underline py-3.5 min-h-11"
            >
              ← #{pad(idx)} {prev.username}
            </Link>
          ) : (
            <span className="font-pixel text-[13px] text-[#8FB3C2] py-3.5">
              {rank === 1 ? '1º do ranking' : '—'}
            </span>
          )}
          {next ? (
            <Link
              href={`/player/${next.uuid}`}
              className="font-pixel text-[13px] no-underline py-3.5 min-h-11"
            >
              #{pad(idx + 2)} {next.username} →
            </Link>
          ) : (
            <span className="font-pixel text-[13px] text-[#8FB3C2] py-3.5">
              {rank ? 'último do ranking' : '—'}
            </span>
          )}
        </nav>
      </main>
    </SiteShell>
  );
}