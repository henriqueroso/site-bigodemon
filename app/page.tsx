import Link from 'next/link';
import { MonotypeDraft } from '@/components/MonotypeDraft';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import {
  CATEGORIES,
  CategoryId,
  getPokemonSpriteUrl,
  getRanking,
  getRecentEvents,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

const CATEGORY_LABELS: Record<CategoryId, string> = {
  capture: 'capturou',
  shiny_capture: 'capturou um SHINY',
  legendary_capture: 'capturou um Lendário',
  ultra_beast_capture: 'capturou uma Ultra Beast',
  mythical_capture: 'capturou um Mítico',
  npc_win: 'venceu um NPC',
  player_win: 'venceu outro player',
  raid_den_win: 'venceu uma Raid Den',
};

const PODIUM_STYLES = [
  {
    badge: '🥇 1º LUGAR',
    ring: 'ring-2 ring-amber-400/70 bg-gradient-to-b from-amber-500/20 via-slate-900/90 to-slate-950',
    text: 'text-amber-400',
    height: 'md:-mt-4',
  },
  {
    badge: '🥈 2º LUGAR',
    ring: 'ring-1 ring-slate-400/50 bg-gradient-to-b from-slate-400/15 via-slate-900/90 to-slate-950',
    text: 'text-slate-300',
    height: '',
  },
  {
    badge: '🥉 3º LUGAR',
    ring: 'ring-1 ring-amber-700/60 bg-gradient-to-b from-orange-700/15 via-slate-900/90 to-slate-950',
    text: 'text-amber-500',
    height: '',
  },
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const isDraftTab = params.tab === 'draft';
  const activeCategory: CategoryId = CATEGORIES.some((c) => c.id === params.cat)
    ? (params.cat as CategoryId)
    : 'capture';

  const currentMeta = CATEGORIES.find((c) => c.id === activeCategory)!;
  const ranking = getRanking(activeCategory);
  const recentEvents = getRecentEvents(10);

  // Nicks conhecidos do ranking para já popular o sorteio
  const knownPlayers = Array.from(
    new Set([
      ...getRanking('capture').map((r) => r.player.username),
      ...recentEvents.map((e) => e.username),
    ])
  );

  const top3 = ranking.slice(0, 3);
  const maxScore = ranking[0]?.total || 1;

  // Reordena o pódio visualmente para: [2º, 1º, 3º] no desktop
  const podiumOrder = [
    top3[1] ? { data: top3[1], rankIndex: 1 } : null,
    top3[0] ? { data: top3[0], rankIndex: 0 } : null,
    top3[2] ? { data: top3[2], rankIndex: 2 } : null,
  ].filter(Boolean) as { data: (typeof top3)[0]; rankIndex: number }[];

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100 selection:bg-emerald-500 selection:text-slate-950">
      {/* Background decorativo sutil */}
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950/30 via-[#070b14] to-[#070b14]" />

      {/* Cabeçalho estilo Liga Pokémon */}
      <header className="border-b border-slate-800/80 bg-slate-950/60 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <Link href="/" className="flex items-center gap-3">
            {/* Ícone Pokébola CSS */}
            <div className="w-9 h-9 rounded-full border-2 border-slate-700 overflow-hidden relative shadow-md shadow-red-500/10 shrink-0">
              <div className="h-1/2 bg-rose-500" />
              <div className="h-1/2 bg-slate-100" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-slate-900" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-slate-900" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">
                COBBLEMON <span className="text-emerald-400">LEAGUE</span>
              </h1>
              <p className="text-xs text-slate-400">
                Hall da Fama &amp; Estatísticas do Servidor
              </p>
            </div>
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Temporada 1 Ativa</span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Abas de Categorias + Aba de Sorteio Monotype */}
        <nav className="flex flex-wrap items-center gap-2.5">
          {CATEGORIES.map((cat) => {
            const isActive = !isDraftTab && cat.id === activeCategory;
            return (
              <Link
                key={cat.id}
                href={`/?cat=${cat.id}`}
                className={`group flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 ${
                  isActive
                    ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/25 scale-[1.02]'
                    : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-base">{cat.icon}</span>
                <span>{cat.label}</span>
              </Link>
            );
          })}

          <Link
            href="/?tab=draft"
            className={`group flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 ${
              isDraftTab
                ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/25 scale-[1.02]'
                : 'bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 border border-amber-500/35'
            }`}
          >
            <span className="text-base">🎲</span>
            <span>Sorteio Monotype</span>
          </Link>
        </nav>

        {isDraftTab ? (
          <MonotypeDraft initialUsernames={knownPlayers} />
        ) : (
          <>
            {/* Pódio Top 3 */}
            {podiumOrder.length > 0 && (
              <section className="pt-2">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  {podiumOrder.map(({ data, rankIndex }) => {
                    const style = PODIUM_STYLES[rankIndex];
                    return (
                      <Link
                        key={data.player.minecraft_uuid}
                        href={`/player/${data.player.minecraft_uuid}`}
                        className={`rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1 shadow-xl ${style.ring} ${style.height}`}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <span
                            className={`text-xs font-black tracking-wider ${style.text}`}
                          >
                            {style.badge}
                          </span>
                          <span className="text-xs text-slate-500">Ver perfil →</span>
                        </div>

                        <div className="flex items-center gap-4">
                          <PlayerAvatar
                            username={data.player.username}
                            size={56}
                            className="w-14 h-14 rounded-xl shadow-md"
                          />
                          <div className="min-w-0">
                            <p className="text-lg font-extrabold text-white truncate">
                              {data.player.username}
                            </p>
                            <p className="text-2xl font-black text-emerald-400 mt-0.5">
                              {data.total}{' '}
                              <span className="text-xs font-medium text-slate-400">
                                {currentMeta.unit}
                              </span>
                            </p>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Grid Principal: Tabela Completa + Feed */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Tabela Geral */}
              <section className="lg:col-span-2 bg-slate-900/50 border border-slate-800/90 rounded-2xl p-6 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-extrabold flex items-center gap-2 text-white">
                    <span>{currentMeta.icon}</span>
                    <span>Classificação Geral — {currentMeta.label}</span>
                  </h2>
                  <span className="text-xs text-slate-400 bg-slate-800/80 px-2.5 py-1 rounded-md">
                    {ranking.length} treinadores
                  </span>
                </div>

                {ranking.length === 0 ? (
                  <div className="text-center py-14 text-slate-500 border border-dashed border-slate-800 rounded-xl">
                    Nenhum registro nessa categoria ainda.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {ranking.map((row, idx) => {
                      const pct = Math.max(
                        8,
                        Math.round((row.total / maxScore) * 100)
                      );
                      return (
                        <Link
                          key={row.player.minecraft_uuid}
                          href={`/player/${row.player.minecraft_uuid}`}
                          className="block bg-slate-950/70 hover:bg-slate-900 border border-slate-800/90 hover:border-emerald-500/40 rounded-xl p-3.5 transition group"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span
                                className={`w-7 text-center font-black ${
                                  idx === 0
                                    ? 'text-amber-400 text-lg'
                                    : idx === 1
                                    ? 'text-slate-300'
                                    : idx === 2
                                    ? 'text-amber-600'
                                    : 'text-slate-500 text-sm'
                                }`}
                              >
                                #{idx + 1}
                              </span>

                              <PlayerAvatar
                                username={row.player.username}
                                size={40}
                                className="w-10 h-10 rounded-lg group-hover:scale-105 transition"
                              />

                              <div className="min-w-0">
                                <p className="font-bold text-slate-100 group-hover:text-emerald-300 transition truncate">
                                  {row.player.username}
                                </p>
                                {/* Barra de progresso relativa ao líder */}
                                <div className="w-32 sm:w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5">
                                  <div
                                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-xl font-black text-emerald-400">
                                {row.total}
                              </span>
                              <span className="block text-[11px] text-slate-400">
                                {currentMeta.unit}
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Feed de Atividade Recente */}
              <aside className="bg-slate-900/50 border border-slate-800/90 rounded-2xl p-6 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-extrabold text-white">
                    Ao Vivo no Server
                  </h2>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>

                <div className="space-y-3">
                  {recentEvents.map((ev) => {
                    const sprite = getPokemonSpriteUrl(
                      ev.metadata.dex,
                      ev.metadata.shiny
                    );
                    const isShiny = Boolean(ev.metadata.shiny);
                    const avatarTarget =
                      ev.category === 'player_win' && ev.metadata.opponent
                        ? ev.metadata.opponent
                        : ev.username;

                    return (
                      <div
                        key={ev.event_id}
                        className={`flex items-center gap-3 rounded-xl p-3 border transition ${
                          isShiny
                            ? 'bg-amber-950/20 border-amber-500/40'
                            : 'bg-slate-950/70 border-slate-800/80'
                        }`}
                      >
                        {sprite ? (
                          <div
                            className={`relative w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                              isShiny
                                ? 'bg-amber-500/15 ring-1 ring-amber-400/50 shadow-sm shadow-amber-500/20'
                                : 'bg-slate-900'
                            }`}
                          >
                            <img
                              src={sprite}
                              alt={
                                ev.metadata.species
                                  ? `${ev.metadata.species} Shiny`
                                  : 'Pokémon'
                              }
                              className="w-12 h-12 object-contain pixelated"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                            <PlayerAvatar
                              username={avatarTarget}
                              size={24}
                              variant="body"
                              pixelated
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-slate-200 leading-snug">
                            <Link
                              href={`/player/${ev.player_uuid}`}
                              className="font-bold text-emerald-400 hover:underline"
                            >
                              {ev.username}
                            </Link>{' '}
                            <span className="text-slate-400">
                              {CATEGORY_LABELS[ev.category]}
                            </span>
                          </p>

                          {(ev.metadata.species ||
                            ev.metadata.opponent ||
                            ev.metadata.denTier) && (
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {ev.metadata.species && (
                                <span className="text-xs font-semibold text-slate-200">
                                  {ev.metadata.species}
                                  {ev.metadata.level
                                    ? ` • Nv.${ev.metadata.level}`
                                    : ''}
                                </span>
                              )}
                              {ev.metadata.opponent && (
                                <span className="text-xs font-semibold text-slate-300">
                                  vs {ev.metadata.opponent}
                                </span>
                              )}
                              {ev.metadata.denTier && (
                                <span className="text-xs font-semibold text-emerald-300">
                                  Den {ev.metadata.denTier}
                                </span>
                              )}
                              {isShiny && (
                                <span className="shiny-badge px-1.5 py-0.5 text-[10px] font-black text-amber-300 border border-amber-400/40 rounded">
                                  SHINY ✨
                                </span>
                              )}
                            </div>
                          )}

                          <p className="text-[11px] text-slate-500 mt-1">
                            Categoria: {ev.category} • +{ev.amount}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}