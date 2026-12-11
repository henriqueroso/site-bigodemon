import Link from 'next/link';
import { DuplasManager } from '@/components/DuplasManager';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PlayerRegistry } from '@/components/PlayerRegistry';
import {
  CATEGORIES,
  CategoryId,
  getAllPlayers,
  getDuplas,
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
  wild_win: 'venceu um Pokémon selvagem',
  raid_den_win: 'venceu uma Raid Den',
  badge: 'conquistou uma insígnia',
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const isDraftTab = params.tab === 'draft';
  const isPlayersTab = params.tab === 'players';
  const activeCategory: CategoryId = CATEGORIES.some((c) => c.id === params.cat)
    ? (params.cat as CategoryId)
    : 'capture';

  const currentMeta = CATEGORIES.find((c) => c.id === activeCategory)!;
  const ranking = await getRanking(activeCategory);
  const recentEvents = await getRecentEvents(8);
  const allPlayers = await getAllPlayers();
  const duplas = isDraftTab ? await getDuplas() : [];

  const skinByName = new Map(
    allPlayers.map((p) => [p.username.toLowerCase(), p.skinUrl] as const)
  );

  const champion = ranking[0] ?? null;
  const runnersUp = ranking.slice(1, 3);
  const maxScore = ranking[0]?.total || 1;

  return (
    <main className="min-h-screen bg-[#050a12] text-[#e6f1f8] selection:bg-sky-400 selection:text-slate-950">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,_var(--tw-gradient-stops))] from-sky-950/50 via-[#050a12] to-[#04080f]" />

      {/* Topbar estilo Pokédex / Terminal */}
      <header className="border-b-2 border-sky-400/25 bg-[#071320]/95 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full border-2 border-sky-200/80 overflow-hidden relative shadow-md shadow-rose-500/20 shrink-0 group-hover:scale-105 transition">
              <div className="h-1/2 bg-rose-500" />
              <div className="h-1/2 bg-slate-100" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-slate-950" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-300 border-2 border-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-pixel text-sm sm:text-base font-bold text-white">
                  COBBLEMON <span className="text-sky-400">DEX</span>
                </span>
                <span className="font-pixel text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                  LEAGUE
                </span>
              </div>
              <p className="text-xs text-sky-200/65 hidden sm:block">
                Terminal de Estatísticas, Players &amp; Draft em Duplas
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href={isPlayersTab ? '/' : '/?tab=players'}
              className={`font-pixel text-[11px] px-3.5 py-2 rounded-xl border transition ${
                isPlayersTab
                  ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/25'
              }`}
            >
              {isPlayersTab ? '← VOLTAR AO DEX' : '👤 PLAYERS'}
            </Link>

            <Link
              href={isDraftTab ? '/' : '/?tab=draft'}
              className={`font-pixel text-[11px] px-3.5 py-2 rounded-xl border transition ${
                isDraftTab
                  ? 'bg-sky-400 text-slate-950 border-sky-200'
                  : 'bg-amber-500/15 text-amber-300 border-amber-400/40 hover:bg-amber-500/25'
              }`}
            >
              {isDraftTab ? '← VOLTAR AO DEX' : '👥 DUPLAS & TIPOS'}
            </Link>

            <div className="hidden md:inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 font-pixel text-[10px]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>SEASON 01</span>
            </div>
          </div>
        </div>
      </header>

      {/* Layout Principal: Sidebar Esquerda + Área de Conteúdo à Direita */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SIDEBAR ESQUERDA (Menu de Categorias estilo Pokédex) */}
        <aside className="lg:col-span-3 dex-frame rounded-2xl p-4 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-sky-400/20 pb-3">
            <span className="font-pixel text-xs text-sky-300">CATEGORIAS</span>
            <span className="font-pixel text-[10px] text-sky-200/60">
              {CATEGORIES.length} MODOS
            </span>
          </div>

          <nav className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2">
            {CATEGORIES.map((cat) => {
              const isActive =
                !isDraftTab && !isPlayersTab && cat.id === activeCategory;
              return (
                <Link
                  key={cat.id}
                  href={`/?cat=${cat.id}`}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                    isActive
                      ? 'bg-sky-400 text-slate-950 border border-sky-200 shadow-md shadow-sky-500/20'
                      : 'dex-card text-sky-100/85 hover:text-white'
                  }`}
                >
                  <span className="text-base shrink-0">{cat.icon}</span>
                  <span className="truncate">{cat.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-sky-400/20 space-y-2">
            <Link
              href="/?tab=players"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-xs font-bold transition ${
                isPlayersTab
                  ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/25'
              }`}
            >
              <span className="flex items-center gap-2">
                <span>👤</span>
                <span>Cadastro de Players</span>
              </span>
              <span className="font-pixel text-[10px]">{allPlayers.length}</span>
            </Link>

            <Link
              href="/?tab=draft"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-xs font-bold transition ${
                isDraftTab
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-amber-500/15 text-amber-300 border-amber-400/40 hover:bg-amber-500/25'
              }`}
            >
              <span className="flex items-center gap-2">
                <span>👥</span>
                <span>Duplas &amp; Tipos</span>
              </span>
              <span className="font-pixel text-[10px]">GO</span>
            </Link>
          </div>
        </aside>

        {/* ÁREA PRINCIPAL À DIREITA */}
        <div className="lg:col-span-9 space-y-6">
          {isPlayersTab ? (
            <PlayerRegistry initialPlayers={allPlayers} />
          ) : isDraftTab ? (
            <DuplasManager initialDuplas={duplas} players={allPlayers} />
          ) : (
            <>
              {/* 1. Painel Destaque estilo Pokédex (Líder Atual + Vice/3º) */}
              <section className="dex-frame rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-sky-400/20">
                  <div>
                    <span className="font-pixel text-[10px] text-sky-300 uppercase tracking-wider">
                      DATA VIEW • {currentMeta.id.toUpperCase()}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5 mt-1">
                      <span>{currentMeta.icon}</span>
                      <span>{currentMeta.label}</span>
                    </h2>
                  </div>

                  <span className="font-pixel text-[10px] px-3 py-1.5 rounded-lg bg-[#05101d] border border-sky-400/30 text-sky-200">
                    {ranking.length} TRAINERS
                  </span>
                </div>

                {champion ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <Link
                      href={`/player/${champion.player.minecraft_uuid}`}
                      className="md:col-span-7 rounded-2xl p-5 bg-gradient-to-br from-amber-500/20 via-[#091c2e] to-[#050e19] border-2 border-amber-400/70 hover:border-amber-300 transition flex items-center gap-4 group"
                    >
                      <div className="w-20 h-20 rounded-2xl bg-[#050c15] border border-amber-400/40 flex items-center justify-center shrink-0 overflow-hidden">
                        <PlayerAvatar
                          username={champion.player.username}
                          skinUrl={champion.player.skinUrl}
                          size={72}
                          className="w-18 h-18 rounded-xl"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-[10px] text-amber-300">
                            🥇 #01 CHAMPION
                          </span>
                          <span className="text-xs text-sky-300/80 group-hover:translate-x-0.5 transition">
                            Ver card →
                          </span>
                        </div>

                        <p className="text-2xl font-black text-white truncate mt-1">
                          {champion.player.username}
                        </p>

                        <p className="font-pixel text-xl text-amber-300 mt-1.5">
                          {champion.total}{' '}
                          <span className="font-sans text-xs font-semibold text-sky-200/75">
                            {currentMeta.unit}
                          </span>
                        </p>
                      </div>
                    </Link>

                    <div className="md:col-span-5 space-y-3">
                      {runnersUp.length === 0 ? (
                        <div className="dex-card rounded-xl p-4 text-xs text-sky-200/65">
                          Aguardando mais treinadores para completar o top 3.
                        </div>
                      ) : (
                        runnersUp.map((item, i) => (
                          <Link
                            key={item.player.minecraft_uuid}
                            href={`/player/${item.player.minecraft_uuid}`}
                            className="dex-card rounded-xl p-3.5 flex items-center justify-between gap-3 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-pixel text-xs text-sky-300">
                                {i === 0 ? '🥈 #02' : '🥉 #03'}
                              </span>
                              <PlayerAvatar
                                username={item.player.username}
                                skinUrl={item.player.skinUrl}
                                size={36}
                                className="w-9 h-9 rounded-lg border border-sky-400/25 shrink-0"
                              />
                              <span className="font-bold text-sm text-white truncate">
                                {item.player.username}
                              </span>
                            </div>

                            <span className="font-pixel text-sm text-sky-300 shrink-0">
                              {item.total}
                            </span>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-10 text-sky-200/60 border border-dashed border-sky-400/25 rounded-xl">
                    Nenhum registro nessa categoria ainda.
                  </div>
                )}
              </section>

              {/* 2. Grade de Atividades Recentes */}
              <section className="dex-frame rounded-2xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-sky-400/20">
                  <h3 className="font-pixel text-xs sm:text-sm font-bold text-white">
                    ATIVIDADES RECENTES
                  </h3>
                  <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] text-emerald-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    LIVE
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                            ? 'bg-amber-950/25 border-amber-400/50'
                            : 'bg-[#06111e]/85 border-sky-400/20'
                        }`}
                      >
                        {sprite ? (
                          <div
                            className={`relative w-12 h-12 rounded-lg flex items-center justify-center shrink-0 border ${
                              isShiny
                                ? 'bg-amber-500/15 border-amber-400/50'
                                : 'bg-[#091c2e] border-sky-400/25'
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
                          <div className="w-12 h-12 rounded-lg bg-[#091c2e] border border-sky-400/25 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                            <PlayerAvatar
                              username={avatarTarget}
                              skinUrl={skinByName.get(avatarTarget.toLowerCase())}
                              size={24}
                              variant="body"
                              pixelated
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-slate-100 leading-snug truncate">
                            <Link
                              href={`/player/${ev.player_uuid}`}
                              className="font-bold text-sky-300 hover:underline"
                            >
                              {ev.username}
                            </Link>{' '}
                            <span className="text-sky-100/75">
                              {CATEGORY_LABELS[ev.category]}
                            </span>
                          </p>

                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            {ev.metadata.dex && (
                              <span className="font-pixel text-[10px] text-sky-300/90">
                                #{String(ev.metadata.dex).padStart(4, '0')}
                              </span>
                            )}
                            {ev.metadata.species && (
                              <span className="text-xs font-bold text-white">
                                {ev.metadata.species}
                                {ev.metadata.level
                                  ? ` • Lv.${ev.metadata.level}`
                                  : ''}
                              </span>
                            )}
                            {ev.metadata.badge && (
                              <span className="text-xs font-bold text-white">
                                {ev.metadata.badge.replace(/_/g, ' ')}
                              </span>
                            )}
                            {ev.metadata.opponent && (
                              <span className="text-xs font-semibold text-sky-200/85">
                                vs {ev.metadata.opponent}
                              </span>
                            )}
                            {ev.metadata.denTier && (
                              <span className="text-xs font-semibold text-emerald-300">
                                Den {ev.metadata.denTier}
                              </span>
                            )}
                            {isShiny && (
                              <span className="shiny-badge px-1.5 py-0.5 font-pixel text-[9px] font-bold text-amber-200 border border-amber-400/50 rounded">
                                SHINY ✨
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] font-mono text-sky-200/55 mt-1">
                            {ev.category} • +{ev.amount}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 3. Classificação Completa */}
              <section className="dex-frame rounded-2xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-sky-400/20">
                  <h3 className="font-pixel text-xs sm:text-sm font-bold text-white">
                    CLASSIFICAÇÃO COMPLETA
                  </h3>
                  <span className="font-pixel text-[10px] text-sky-200/65">
                    TOP {ranking.length}
                  </span>
                </div>

                {ranking.length === 0 ? (
                  <div className="text-center py-10 text-sky-200/60 border border-dashed border-sky-400/25 rounded-xl">
                    Nenhum registro nessa categoria ainda.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {ranking.map((row, idx) => {
                      const pct = Math.max(
                        8,
                        Math.round((row.total / maxScore) * 100)
                      );
                      return (
                        <Link
                          key={row.player.minecraft_uuid}
                          href={`/player/${row.player.minecraft_uuid}`}
                          className="block dex-card rounded-xl p-3.5 transition group"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span className="font-pixel text-xs text-sky-300 w-10 text-center">
                                #{String(idx + 1).padStart(2, '0')}
                              </span>

                              <PlayerAvatar
                                username={row.player.username}
                                skinUrl={row.player.skinUrl}
                                size={40}
                                className="w-10 h-10 rounded-lg border border-sky-400/25 group-hover:scale-105 transition shrink-0"
                              />

                              <div className="min-w-0">
                                <p className="font-bold text-white group-hover:text-sky-300 transition truncate">
                                  {row.player.username}
                                </p>
                                <div className="w-36 sm:w-64 h-2 bg-[#040b14] border border-sky-400/20 rounded-full overflow-hidden mt-1.5">
                                  <div
                                    className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-300 rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="font-pixel text-base sm:text-lg text-sky-300">
                                {row.total}
                              </span>
                              <span className="block text-[11px] text-sky-200/70">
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
            </>
          )}
        </div>
      </div>
    </main>
  );
}