import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import {
  CATEGORIES,
  getAllPlayers,
  getPlayerProfile,
  getPokemonSpriteUrl,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = await params;
  const profile = await getPlayerProfile(uuid);
  const skinByName = new Map(
    (await getAllPlayers()).map((p) => [p.username.toLowerCase(), p.skinUrl] as const)
  );

  if (!profile) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-emerald-400 transition"
        >
          ← Voltar para a Liga
        </Link>

        {/* Trainer Card */}
        <header className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-emerald-950/30 to-slate-900 border border-emerald-500/30 rounded-3xl p-6 md:p-8 shadow-2xl">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 shrink-0">
              <PlayerAvatar
                username={profile.player.username}
                skinUrl={profile.player.skinUrl}
                size={100}
                variant="body"
                className="h-28 w-auto rounded-xl"
              />
            </div>

            <div className="text-center sm:text-left">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 mb-2">
                Carteira de Treinador
              </span>
              <h1 className="text-3xl md:text-4xl font-black text-white">
                {profile.player.username}
              </h1>
              <p className="text-xs text-slate-500 font-mono mt-1.5">
                ID: {profile.player.minecraft_uuid}
              </p>
            </div>
          </div>
        </header>

        {/* Cards de Estatísticas */}
        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.id}
              className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 text-center hover:border-emerald-500/40 transition"
            >
              <span className="text-2xl">{cat.icon}</span>
              <p className="text-3xl font-black text-emerald-400 mt-1.5">
                {profile.stats[cat.id] ?? 0}
              </p>
              <p className="text-xs font-semibold text-slate-400 mt-1">
                {cat.label}
              </p>
            </div>
          ))}
        </section>

        {/* Histórico do Jogador */}
        <section className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-lg font-extrabold text-white mb-4">
            Registro de Atividades
          </h2>
          <div className="space-y-2.5">
            {profile.recentEvents.map((ev) => {
              const sprite = getPokemonSpriteUrl(
                ev.metadata.dex,
                ev.metadata.shiny
              );
              const isShiny = Boolean(ev.metadata.shiny);
              const avatarTarget =
                ev.category === 'player_win' && ev.metadata.opponent
                  ? ev.metadata.opponent
                  : profile.player.username;

              return (
                <div
                  key={ev.event_id}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 border ${
                    isShiny
                      ? 'bg-amber-950/20 border-amber-500/40'
                      : 'bg-slate-950/70 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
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
                          skinUrl={avatarTarget === profile.player.username ? profile.player.skinUrl : skinByName.get(avatarTarget.toLowerCase())}
                          size={24}
                          variant="body"
                          pixelated
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-slate-100">
                          {ev.metadata.species ??
                            ev.metadata.badge?.replace(/_/g, ' ') ??
                            (ev.metadata.opponent
                              ? `vs ${ev.metadata.opponent}`
                              : ev.category)}
                        </p>
                        {isShiny && (
                          <span className="shiny-badge px-1.5 py-0.5 text-[10px] font-black text-amber-300 border border-amber-400/40 rounded">
                            SHINY ✨
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Categoria:{' '}
                        <span className="text-slate-300">{ev.category}</span> • +
                        {ev.amount}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 font-mono shrink-0 ml-3">
                    {new Date(ev.occurred_at).toLocaleString('pt-BR', {
                      timeZone: 'America/Sao_Paulo',
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}