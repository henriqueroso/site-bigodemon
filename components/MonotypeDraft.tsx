'use client';

import { useEffect, useState } from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';

interface DraftPlayer {
  id: string;
  username: string;
  chosenType: string | null;
}

interface PokemonTypeInfo {
  id: string;
  name: string;
  badgeClass: string;
}

const POKEMON_TYPES: PokemonTypeInfo[] = [
  { id: 'normal', name: 'Normal', badgeClass: 'bg-stone-500/20 text-stone-200 border-stone-400/40' },
  { id: 'fire', name: 'Fogo', badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40' },
  { id: 'water', name: 'Água', badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  { id: 'grass', name: 'Grama', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  { id: 'electric', name: 'Elétrico', badgeClass: 'bg-yellow-400/20 text-yellow-200 border-yellow-400/50' },
  { id: 'ice', name: 'Gelo', badgeClass: 'bg-cyan-400/20 text-cyan-200 border-cyan-400/40' },
  { id: 'fighting', name: 'Lutador', badgeClass: 'bg-rose-600/20 text-rose-300 border-rose-500/40' },
  { id: 'poison', name: 'Venenoso', badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
  { id: 'ground', name: 'Terrestre', badgeClass: 'bg-amber-700/25 text-amber-200 border-amber-600/40' },
  { id: 'flying', name: 'Voador', badgeClass: 'bg-indigo-400/20 text-indigo-200 border-indigo-400/40' },
  { id: 'psychic', name: 'Psíquico', badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-500/40' },
  { id: 'bug', name: 'Inseto', badgeClass: 'bg-lime-500/20 text-lime-300 border-lime-500/40' },
  { id: 'rock', name: 'Pedra', badgeClass: 'bg-amber-800/25 text-amber-300 border-amber-700/40' },
  { id: 'ghost', name: 'Fantasma', badgeClass: 'bg-violet-700/25 text-violet-200 border-violet-500/40' },
  { id: 'dragon', name: 'Dragão', badgeClass: 'bg-blue-600/25 text-blue-200 border-blue-500/40' },
  { id: 'dark', name: 'Sombrio', badgeClass: 'bg-slate-700/40 text-slate-200 border-slate-500/40' },
  { id: 'steel', name: 'Aço', badgeClass: 'bg-zinc-400/20 text-zinc-200 border-zinc-400/40' },
  { id: 'fairy', name: 'Fada', badgeClass: 'bg-fuchsia-400/20 text-fuchsia-200 border-fuchsia-400/40' },
];

const STORAGE_KEY = 'cobblemon_monotype_draft_v4';

function sortAlphabetically(list: DraftPlayer[]): DraftPlayer[] {
  return [...list].sort((a, b) =>
    a.username.localeCompare(b.username, 'pt-BR', { sensitivity: 'base' })
  );
}

export function MonotypeDraft({
  initialUsernames,
}: {
  initialUsernames: string[];
}) {
  const [players, setPlayers] = useState<DraftPlayer[]>(() =>
    sortAlphabetically(
      initialUsernames.map((username, idx) => ({
        id: `${username}-${idx}`,
        username,
        chosenType: null,
      }))
    )
  );
  const [newName, setNewName] = useState('');
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [isDrawingPlayer, setIsDrawingPlayer] = useState(false);
  const [isDrawingType, setIsDrawingType] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.players) && parsed.players.length > 0) {
        setPlayers(sortAlphabetically(parsed.players));
      }
      if (typeof parsed.spotlightId === 'string') {
        setSpotlightId(parsed.spotlightId);
      }
    } catch {
      // ignora erro de storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ players, spotlightId })
      );
    } catch {
      // ignora erro de storage
    }
  }, [players, spotlightId]);

  // Apenas jogadores que ainda não têm tipo sorteado podem entrar no sorteio de jogador
  const eligiblePlayers = players.filter((p) => !p.chosenType);

  const spotlightPlayer =
    players.find((p) => p.id === spotlightId) ??
    eligiblePlayers[0] ??
    players[0] ??
    null;

  const spotlightTypeInfo = spotlightPlayer?.chosenType
    ? POKEMON_TYPES.find((t) => t.name === spotlightPlayer.chosenType) ?? null
    : null;

  const takenTypes = new Set(
    players.map((p) => p.chosenType).filter((t): t is string => Boolean(t))
  );

  const availableTypes = POKEMON_TYPES.filter((t) => !takenTypes.has(t.name));

  function handleAddPlayer(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const created: DraftPlayer = {
      id: `${trimmed.toLowerCase()}-${Date.now()}`,
      username: trimmed,
      chosenType: null,
    };
    setPlayers((prev) => sortAlphabetically([...prev, created]));
    setSpotlightId(created.id);
    setNewName('');
    setStatusNote(null);
  }

  function handleRemovePlayer(id: string) {
    setPlayers((prev) => prev.filter((p) => p.id !== id));
    if (spotlightId === id) {
      setSpotlightId(null);
    }
    setStatusNote(null);
  }

  // Suspense apenas entre jogadores sem tipo
  function handleDrawSpotlightPlayer() {
    if (isDrawingPlayer || isDrawingType) return;

    if (eligiblePlayers.length === 0) {
      setStatusNote(
        'Todo mundo já recebeu um tipo! Clique em "Limpar Tipos" para sortear de novo.'
      );
      return;
    }

    setIsDrawingPlayer(true);
    setStatusNote(null);

    let ticks = 0;
    const maxTicks = 12;
    const interval = setInterval(() => {
      ticks += 1;
      const randomIdx = Math.floor(Math.random() * eligiblePlayers.length);
      setSpotlightId(eligiblePlayers[randomIdx].id);

      if (ticks >= maxTicks) {
        clearInterval(interval);
        const finalIdx = Math.floor(Math.random() * eligiblePlayers.length);
        const chosen = eligiblePlayers[finalIdx];
        setSpotlightId(chosen.id);
        setIsDrawingPlayer(false);
      }
    }, 95);
  }

  function handleDrawTypeForSpotlight() {
    if (!spotlightPlayer || isDrawingType || isDrawingPlayer) return;

    const pool = POKEMON_TYPES.filter(
      (t) => !takenTypes.has(t.name) || t.name === spotlightPlayer.chosenType
    );

    if (pool.length === 0) {
      setStatusNote('Todos os 18 tipos já foram atribuídos!');
      return;
    }

    setIsDrawingType(true);
    setStatusNote(null);

    let ticks = 0;
    const maxTicks = 10;
    const interval = setInterval(() => {
      ticks += 1;
      const preview = pool[Math.floor(Math.random() * pool.length)];
      setPlayers((prev) =>
        prev.map((p) =>
          p.id === spotlightPlayer.id ? { ...p, chosenType: preview.name } : p
        )
      );

      if (ticks >= maxTicks) {
        clearInterval(interval);
        const finalPick = pool[Math.floor(Math.random() * pool.length)];
        setPlayers((prev) =>
          prev.map((p) =>
            p.id === spotlightPlayer.id ? { ...p, chosenType: finalPick.name } : p
          )
        );
        setIsDrawingType(false);
      }
    }, 85);
  }

  function handleAssignTypeManually(typeName: string) {
    if (!spotlightPlayer || isDrawingType || isDrawingPlayer) return;
    setStatusNote(null);
    setPlayers((prev) =>
      prev.map((p) => {
        if (p.id !== spotlightPlayer.id) return p;
        if (p.chosenType === typeName) {
          return { ...p, chosenType: null };
        }
        if (takenTypes.has(typeName)) return p;
        return { ...p, chosenType: typeName };
      })
    );
  }

  function handleResetAll() {
    setPlayers((prev) => prev.map((p) => ({ ...p, chosenType: null })));
    setSpotlightId(null);
    setStatusNote(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <div className="space-y-6">
      {/* Palco do Sorteio em Destaque */}
      <section className="bg-slate-900/60 border border-slate-800/90 rounded-2xl p-6 backdrop-blur-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <span>🎯</span>
              <span>Sorteio Monotype — Palco</span>
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Apenas quem ainda não tem tipo entra no sorteio de jogador ({eligiblePlayers.length} restantes).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetAll}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-rose-950/50 text-slate-400 hover:text-rose-300 border border-slate-800 hover:border-rose-500/40 transition cursor-pointer"
            >
              Limpar Tipos
            </button>

            <button
              type="button"
              onClick={handleDrawSpotlightPlayer}
              disabled={
                eligiblePlayers.length === 0 || isDrawingPlayer || isDrawingType
              }
              className="px-5 py-2.5 rounded-xl text-sm font-black bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 shadow-lg shadow-amber-500/20 transition cursor-pointer"
            >
              {isDrawingPlayer
                ? '⏳ Sorteando player...'
                : eligiblePlayers.length === 0
                ? '✓ Todos Sorteados'
                : '🎯 Sortear Jogador'}
            </button>
          </div>
        </div>

        {/* Card em Destaque */}
        {spotlightPlayer && (
          <div
            className={`rounded-2xl p-5 border transition-all duration-150 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
              isDrawingPlayer
                ? 'bg-amber-950/25 border-amber-400/70 ring-2 ring-amber-400/30 scale-[1.01]'
                : 'bg-gradient-to-r from-slate-950 via-emerald-950/25 to-slate-950 border-emerald-500/40'
            }`}
          >
            <div className="flex items-center gap-4 min-w-0">
              <PlayerAvatar
                username={spotlightPlayer.username}
                size={64}
                className="w-16 h-16 rounded-2xl ring-2 ring-emerald-400/40"
              />
              <div className="min-w-0">
                <span className="inline-block text-[11px] font-black uppercase tracking-wider text-emerald-400">
                  {isDrawingPlayer
                    ? 'Rolando roleta...'
                    : spotlightPlayer.chosenType
                    ? 'Tipo Definido'
                    : 'Treinador em Destaque'}
                </span>
                <p className="text-2xl font-black text-white truncate">
                  {spotlightPlayer.username}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  {spotlightTypeInfo ? (
                    <span
                      className={`inline-block px-3 py-0.5 rounded-lg text-xs font-extrabold border ${spotlightTypeInfo.badgeClass}`}
                    >
                      Tipo: {spotlightTypeInfo.name}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">
                      Nenhum tipo sorteado ainda
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDrawTypeForSpotlight}
              disabled={
                isDrawingPlayer ||
                isDrawingType ||
                (availableTypes.length === 0 && !spotlightPlayer.chosenType)
              }
              className="px-5 py-3 rounded-xl text-sm font-black bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 shadow-lg shadow-emerald-500/25 transition shrink-0 cursor-pointer"
            >
              {isDrawingType ? '🎲 Rolando tipo...' : '🎲 Sortear Tipo'}
            </button>
          </div>
        )}

        {statusNote && (
          <p className="text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2">
            {statusNote}
          </p>
        )}

        {/* Adicionar jogador */}
        <form
          onSubmit={handleAddPlayer}
          className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Adicionar nick de amigo..."
            className="flex-1 bg-slate-950/80 border border-slate-800 focus:border-emerald-500/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 transition cursor-pointer"
          >
            + Adicionar Player
          </button>
        </form>
      </section>

      {/* Lista Alfabética + Grade de Tipos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-slate-900/50 border border-slate-800/90 rounded-2xl p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-white">
              Jogadores (Ordem Alfabética) • {players.length}
            </h3>
            <span className="text-xs text-slate-400">
              {takenTypes.size}/{players.length} sorteados
            </span>
          </div>

          <div className="space-y-3">
            {players.map((player) => {
              const isSpotlight = player.id === spotlightPlayer?.id;
              const alreadyHasType = Boolean(player.chosenType);
              const matchedType = POKEMON_TYPES.find(
                (t) => t.name === player.chosenType
              );

              return (
                <div
                  key={player.id}
                  onClick={() => !isDrawingPlayer && setSpotlightId(player.id)}
                  className={`flex items-center justify-between gap-3 rounded-xl p-3.5 border transition cursor-pointer ${
                    isSpotlight
                      ? 'bg-emerald-950/25 border-emerald-400/60 ring-1 ring-emerald-400/30'
                      : alreadyHasType
                      ? 'bg-slate-950/45 border-slate-800/60 opacity-80'
                      : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800/90'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <PlayerAvatar
                      username={player.username}
                      size={40}
                      className="w-10 h-10 rounded-lg"
                    />

                    <div className="min-w-0">
                      <p className="font-bold text-slate-100 truncate">
                        {player.username}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {alreadyHasType
                          ? 'Já recebeu tipo (fora do sorteio de player)'
                          : isSpotlight
                          ? 'Em destaque no palco'
                          : 'Aguardando sorteio'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {matchedType ? (
                      <span
                        className={`px-3 py-1 rounded-lg text-xs font-extrabold border ${matchedType.badgeClass}`}
                      >
                        {matchedType.name}
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-900 text-slate-500 border border-slate-800">
                        Sem tipo
                      </span>
                    )}

                    {players.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemovePlayer(player.id);
                        }}
                        title="Remover jogador"
                        className="px-2 py-1 rounded-lg text-xs text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Grade Manual dos 18 Tipos */}
        <aside className="bg-slate-900/50 border border-slate-800/90 rounded-2xl p-6 backdrop-blur-sm">
          <h3 className="text-base font-extrabold text-white mb-1">
            Escolha Manual ({spotlightPlayer?.username ?? '—'})
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Ou clique direto num tipo para atribuir ao destaque.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
            {POKEMON_TYPES.map((type) => {
              const owner = players.find((p) => p.chosenType === type.name);
              const isMine = owner?.id === spotlightPlayer?.id;
              const isTakenByOther = Boolean(owner && !isMine);

              return (
                <button
                  key={type.id}
                  type="button"
                  disabled={isTakenByOther || isDrawingType || isDrawingPlayer}
                  onClick={() => handleAssignTypeManually(type.name)}
                  className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition ${
                    type.badgeClass
                  } ${
                    isMine
                      ? 'ring-2 ring-emerald-400 scale-[1.02] cursor-pointer'
                      : isTakenByOther
                      ? 'opacity-35 cursor-not-allowed'
                      : 'hover:brightness-110 cursor-pointer'
                  }`}
                >
                  <span className="text-xs font-black">{type.name}</span>
                  <span className="text-[10px] opacity-80 truncate w-full mt-0.5">
                    {owner ? owner.username : 'Livre'}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}