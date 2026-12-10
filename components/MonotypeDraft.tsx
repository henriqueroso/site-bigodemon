'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';

export interface PokemonTypeInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
  border: string;
  badge: string;
}

export const POKEMON_TYPES: PokemonTypeInfo[] = [
  { id: 'normal', name: 'Normal', icon: '⚪', color: 'from-stone-500/25 to-stone-900', border: 'border-stone-400/50', badge: 'bg-stone-500/20 text-stone-200' },
  { id: 'fire', name: 'Fogo', icon: '🔥', color: 'from-orange-500/25 to-red-950', border: 'border-orange-400/50', badge: 'bg-orange-500/20 text-orange-200' },
  { id: 'water', name: 'Água', icon: '💧', color: 'from-sky-500/25 to-blue-950', border: 'border-sky-400/50', badge: 'bg-sky-500/20 text-sky-200' },
  { id: 'grass', name: 'Planta', icon: '🌿', color: 'from-emerald-500/25 to-green-950', border: 'border-emerald-400/50', badge: 'bg-emerald-500/20 text-emerald-200' },
  { id: 'electric', name: 'Elétrico', icon: '⚡', color: 'from-yellow-400/25 to-amber-950', border: 'border-yellow-400/50', badge: 'bg-yellow-500/20 text-yellow-200' },
  { id: 'ice', name: 'Gelo', icon: '❄️', color: 'from-cyan-400/25 to-cyan-950', border: 'border-cyan-300/50', badge: 'bg-cyan-500/20 text-cyan-200' },
  { id: 'fighting', name: 'Lutador', icon: '🥊', color: 'from-red-600/25 to-rose-950', border: 'border-red-500/50', badge: 'bg-red-500/20 text-red-200' },
  { id: 'poison', name: 'Venenoso', icon: '☠️', color: 'from-purple-500/25 to-fuchsia-950', border: 'border-purple-400/50', badge: 'bg-purple-500/20 text-purple-200' },
  { id: 'ground', name: 'Terra', icon: '🏜️', color: 'from-amber-600/25 to-yellow-950', border: 'border-amber-500/50', badge: 'bg-amber-500/20 text-amber-200' },
  { id: 'flying', name: 'Voador', icon: '🕊️', color: 'from-indigo-400/25 to-sky-950', border: 'border-indigo-300/50', badge: 'bg-indigo-500/20 text-indigo-200' },
  { id: 'psychic', name: 'Psíquico', icon: '🔮', color: 'from-pink-500/25 to-rose-950', border: 'border-pink-400/50', badge: 'bg-pink-500/20 text-pink-200' },
  { id: 'bug', name: 'Inseto', icon: '🐞', color: 'from-lime-500/25 to-green-950', border: 'border-lime-400/50', badge: 'bg-lime-500/20 text-lime-200' },
  { id: 'rock', name: 'Pedra', icon: '🪨', color: 'from-yellow-700/25 to-stone-950', border: 'border-yellow-600/50', badge: 'bg-yellow-700/25 text-yellow-200' },
  { id: 'ghost', name: 'Fantasma', icon: '👻', color: 'from-violet-600/25 to-indigo-950', border: 'border-violet-400/50', badge: 'bg-violet-500/20 text-violet-200' },
  { id: 'dragon', name: 'Dragão', icon: '🐉', color: 'from-blue-600/25 to-indigo-950', border: 'border-blue-400/50', badge: 'bg-blue-500/20 text-blue-200' },
  { id: 'dark', name: 'Sombrio', icon: '🌑', color: 'from-neutral-600/30 to-zinc-950', border: 'border-neutral-500/50', badge: 'bg-neutral-600/25 text-neutral-200' },
  { id: 'steel', name: 'Aço', icon: '⚙️', color: 'from-slate-400/25 to-slate-900', border: 'border-slate-300/50', badge: 'bg-slate-500/20 text-slate-200' },
  { id: 'fairy', name: 'Fada', icon: '✨', color: 'from-fuchsia-400/25 to-pink-950', border: 'border-fuchsia-300/50', badge: 'bg-fuchsia-500/20 text-fuchsia-200' },
];

export interface MysteryBox {
  boxNumber: number; // 1 a 18
  typeId: string;
  openedByPlayer: string | null;
  openedByDuoId: string | null;
}

export interface DraftDuo {
  id: string;
  name: string;
  players: string[];
  playerTypes: Record<string, string | null>;
  playerBoxes: Record<string, number | null>;
  pickOrder: number | null;
}

interface PersistedDraftState {
  players: string[];
  duos: DraftDuo[];
  boxes: MysteryBox[];
  selectedDuoId: string | null;
  selectedPlayerName: string | null;
}

const STORAGE_KEY = 'cobblemon_monotype_duos_boxes_v1';

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createShuffledBoxes(): MysteryBox[] {
  const shuffledTypes = shuffleArray(POKEMON_TYPES);
  return shuffledTypes.map((typeInfo, index) => ({
    boxNumber: index + 1,
    typeId: typeInfo.id,
    openedByPlayer: null,
    openedByDuoId: null,
  }));
}

function isDuoComplete(duo: DraftDuo): boolean {
  return (
    duo.players.length > 0 &&
    duo.players.every((p) => Boolean(duo.playerTypes[p]))
  );
}

export function MonotypeDraft({
  initialUsernames = [],
}: {
  initialUsernames?: string[];
}) {
  const [players, setPlayers] = useState<string[]>([]);
  const [newPlayerInput, setNewPlayerInput] = useState('');
  const [duos, setDuos] = useState<DraftDuo[]>([]);
  const [boxes, setBoxes] = useState<MysteryBox[]>(() => createShuffledBoxes());
  const [selectedDuoId, setSelectedDuoId] = useState<string | null>(null);
  const [selectedPlayerName, setSelectedPlayerName] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Estados de animação
  const [isSpinningDuos, setIsSpinningDuos] = useState(false);
  const [previewPairs, setPreviewPairs] = useState<string[][]>([]);

  const [isSpinningOrder, setIsSpinningOrder] = useState(false);
  const [highlightedOrderDuoId, setHighlightedOrderDuoId] = useState<string | null>(null);

  const [openingBoxNumber, setOpeningBoxNumber] = useState<number | null>(null);
  const [highlightedBoxNumber, setHighlightedBoxNumber] = useState<number | null>(null);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: PersistedDraftState = JSON.parse(raw);
        if (Array.isArray(parsed.players)) setPlayers(parsed.players);
        if (Array.isArray(parsed.duos)) setDuos(parsed.duos);
        if (Array.isArray(parsed.boxes) && parsed.boxes.length === POKEMON_TYPES.length) {
          setBoxes(parsed.boxes);
        }
        if (parsed.selectedDuoId) setSelectedDuoId(parsed.selectedDuoId);
        if (parsed.selectedPlayerName) setSelectedPlayerName(parsed.selectedPlayerName);
        setHydrated(true);
        return;
      }
    } catch {
      // ignora erro de parse
    }

    const unique = Array.from(
      new Set(initialUsernames.map((u) => u.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));

    setPlayers(unique);
    setHydrated(true);
  }, [initialUsernames]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedDraftState = {
        players,
        duos,
        boxes,
        selectedDuoId,
        selectedPlayerName,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignora erro de quota
    }
  }, [players, duos, boxes, selectedDuoId, selectedPlayerName, hydrated]);

  const sortedPlayers = useMemo(
    () =>
      [...players].sort((a, b) =>
        a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })
      ),
    [players]
  );

  const pendingDuos = useMemo(
    () => duos.filter((d) => !isDuoComplete(d)),
    [duos]
  );

  const unopenedBoxesCount = useMemo(
    () => boxes.filter((b) => !b.openedByPlayer).length,
    [boxes]
  );

  const selectedDuo = useMemo(
    () => duos.find((d) => d.id === selectedDuoId) ?? null,
    [duos, selectedDuoId]
  );

  const activePlayerName = useMemo(() => {
    if (!selectedDuo) return null;
    if (selectedPlayerName && selectedDuo.players.includes(selectedPlayerName)) {
      return selectedPlayerName;
    }
    const firstWithoutType = selectedDuo.players.find(
      (p) => !selectedDuo.playerTypes[p]
    );
    return firstWithoutType ?? selectedDuo.players[0] ?? null;
  }, [selectedDuo, selectedPlayerName]);

  const activePlayerCurrentTypeId =
    selectedDuo && activePlayerName
      ? selectedDuo.playerTypes[activePlayerName]
      : null;

  const isAnySpinning =
    isSpinningDuos || isSpinningOrder || openingBoxNumber !== null;

  const getTypeInfo = (typeId: string | null | undefined) =>
    typeId ? POKEMON_TYPES.find((t) => t.id === typeId) ?? null : null;

  // --- ETAPA 1: Gerenciar Jogadores e Sortear Duplas ---

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPlayerInput.trim();
    if (!clean) return;
    const alreadyExists = players.some(
      (p) => p.toLowerCase() === clean.toLowerCase()
    );
    if (!alreadyExists) {
      setPlayers((prev) => [...prev, clean]);
    }
    setNewPlayerInput('');
  };

  const handleRemovePlayer = (name: string) => {
    if (isAnySpinning) return;
    setPlayers((prev) => prev.filter((p) => p !== name));
  };

  const buildPairs = (list: string[]): string[][] => {
    const shuffled = shuffleArray(list);
    const pairs: string[][] = [];
    for (let i = 0; i < shuffled.length; i += 2) {
      pairs.push(shuffled.slice(i, i + 2));
    }
    return pairs;
  };

  const handleDrawDuos = () => {
    if (players.length < 2 || isAnySpinning) return;

    clearTimers();
    setIsSpinningDuos(true);
    setSelectedDuoId(null);
    setSelectedPlayerName(null);

    const totalTicks = 18;
    let tick = 0;

    const step = () => {
      tick += 1;
      const candidatePairs = buildPairs(players);
      setPreviewPairs(candidatePairs);

      if (tick < totalTicks) {
        const delay = 55 + Math.pow(tick / totalTicks, 2.2) * 240;
        const id = window.setTimeout(step, delay);
        timersRef.current.push(id);
      } else {
        const finalDuos: DraftDuo[] = candidatePairs.map((pair, idx) => {
          const initialTypes: Record<string, string | null> = {};
          const initialBoxes: Record<string, number | null> = {};
          for (const p of pair) {
            initialTypes[p] = null;
            initialBoxes[p] = null;
          }

          return {
            id: `duo-${Date.now()}-${idx}`,
            name: `Dupla ${idx + 1}`,
            players: pair,
            playerTypes: initialTypes,
            playerBoxes: initialBoxes,
            pickOrder: null,
          };
        });

        setDuos(finalDuos);
        setBoxes(createShuffledBoxes());
        setPreviewPairs([]);
        setIsSpinningDuos(false);
      }
    };

    step();
  };

  const handleRenameDuo = (duoId: string, newName: string) => {
    setDuos((prev) =>
      prev.map((d) => (d.id === duoId ? { ...d, name: newName } : d))
    );
  };

  const selectDuoAndNextPlayer = (duo: DraftDuo) => {
    setSelectedDuoId(duo.id);
    const nextUnassigned = duo.players.find((p) => !duo.playerTypes[p]);
    setSelectedPlayerName(nextUnassigned ?? duo.players[0] ?? null);
  };

  // --- ETAPA 2A: Sortear Qual Dupla Vai Ter os Tipos Sorteados Primeiro ---

  const handleSpinNextDuoOrder = () => {
    if (pendingDuos.length === 0 || isAnySpinning) return;

    if (pendingDuos.length === 1) {
      const lastDuo = pendingDuos[0];
      const nextOrder = duos.filter((d) => d.pickOrder !== null).length + 1;
      setDuos((prev) =>
        prev.map((d) =>
          d.id === lastDuo.id
            ? { ...d, pickOrder: d.pickOrder ?? nextOrder }
            : d
        )
      );
      selectDuoAndNextPlayer(lastDuo);
      setHighlightedOrderDuoId(lastDuo.id);
      return;
    }

    clearTimers();
    setIsSpinningOrder(true);

    const totalTicks = 22;
    let tick = 0;
    let lastIndex = -1;

    const step = () => {
      tick += 1;
      let idx = Math.floor(Math.random() * pendingDuos.length);
      if (idx === lastIndex && pendingDuos.length > 1) {
        idx = (idx + 1) % pendingDuos.length;
      }
      lastIndex = idx;

      const currentCandidate = pendingDuos[idx];
      setHighlightedOrderDuoId(currentCandidate.id);

      if (tick < totalTicks) {
        const delay = 50 + Math.pow(tick / totalTicks, 2.5) * 320;
        const id = window.setTimeout(step, delay);
        timersRef.current.push(id);
      } else {
        const nextOrder = duos.filter((d) => d.pickOrder !== null).length + 1;
        setDuos((prev) =>
          prev.map((d) =>
            d.id === currentCandidate.id
              ? { ...d, pickOrder: d.pickOrder ?? nextOrder }
              : d
          )
        );
        selectDuoAndNextPlayer(currentCandidate);
        setIsSpinningOrder(false);
      }
    };

    step();
  };

  // --- ETAPA 2B: Jogador da Dupla Escolhe e Abre uma Caixa Numerada ---

  const handlePickBox = (boxNumber: number) => {
    if (!selectedDuo || !activePlayerName || isAnySpinning) return;
    if (selectedDuo.playerTypes[activePlayerName]) return;

    const targetBox = boxes.find((b) => b.boxNumber === boxNumber);
    if (!targetBox || targetBox.openedByPlayer) return;

    clearTimers();
    setOpeningBoxNumber(boxNumber);
    setHighlightedBoxNumber(boxNumber);

    const id = window.setTimeout(() => {
      const nextOrder = duos.filter((d) => d.pickOrder !== null).length + 1;

      setBoxes((prev) =>
        prev.map((b) =>
          b.boxNumber === boxNumber
            ? {
                ...b,
                openedByPlayer: activePlayerName,
                openedByDuoId: selectedDuo.id,
              }
            : b
        )
      );

      setDuos((prev) =>
        prev.map((d) => {
          if (d.id !== selectedDuo.id) return d;
          const updatedTypes = {
            ...d.playerTypes,
            [activePlayerName]: targetBox.typeId,
          };
          const updatedBoxes = {
            ...d.playerBoxes,
            [activePlayerName]: boxNumber,
          };
          const remainingPlayer = d.players.find((p) => !updatedTypes[p]);
          setSelectedPlayerName(remainingPlayer ?? activePlayerName);

          return {
            ...d,
            playerTypes: updatedTypes,
            playerBoxes: updatedBoxes,
            pickOrder: d.pickOrder ?? nextOrder,
          };
        })
      );

      setOpeningBoxNumber(null);
    }, 550);

    timersRef.current.push(id);
  };

  const handleReclosePlayerBox = (duoId: string, playerName: string) => {
    if (isAnySpinning) return;
    const duo = duos.find((d) => d.id === duoId);
    const boxNum = duo?.playerBoxes[playerName] ?? null;

    if (boxNum !== null) {
      setBoxes((prev) =>
        prev.map((b) =>
          b.boxNumber === boxNum
            ? { ...b, openedByPlayer: null, openedByDuoId: null }
            : b
        )
      );
    }

    setDuos((prev) =>
      prev.map((d) =>
        d.id === duoId
          ? {
              ...d,
              playerTypes: { ...d.playerTypes, [playerName]: null },
              playerBoxes: { ...d.playerBoxes, [playerName]: null },
            }
          : d
      )
    );

    setSelectedDuoId(duoId);
    setSelectedPlayerName(playerName);
    setHighlightedBoxNumber(null);
  };

  const handleReshuffleBoxesAndResetTypes = () => {
    if (isAnySpinning) return;
    setBoxes(createShuffledBoxes());
    setDuos((prev) =>
      prev.map((d) => {
        const clearedTypes: Record<string, string | null> = {};
        const clearedBoxes: Record<string, number | null> = {};
        for (const p of d.players) {
          clearedTypes[p] = null;
          clearedBoxes[p] = null;
        }
        return {
          ...d,
          playerTypes: clearedTypes,
          playerBoxes: clearedBoxes,
          pickOrder: null,
        };
      })
    );
    setSelectedDuoId(null);
    setSelectedPlayerName(null);
    setHighlightedOrderDuoId(null);
    setHighlightedBoxNumber(null);
  };

  const handleResetEverything = () => {
    if (isAnySpinning) return;
    setDuos([]);
    setBoxes(createShuffledBoxes());
    setSelectedDuoId(null);
    setSelectedPlayerName(null);
    setHighlightedOrderDuoId(null);
    setHighlightedBoxNumber(null);
  };

  const activePlayerCurrentType = getTypeInfo(activePlayerCurrentTypeId);
  const activePlayerBoxNumber =
    selectedDuo && activePlayerName
      ? selectedDuo.playerBoxes[activePlayerName]
      : null;

  return (
    <div className="space-y-8">
      {/* ETAPA 1: SORTEADOR DE DUPLAS */}
      <section className="bg-slate-900/60 border border-slate-800/90 rounded-2xl p-6 backdrop-blur-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <span className="inline-block text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 mb-1.5">
              Etapa 1 de 2
            </span>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <span>👥</span>
              <span>Sorteador de Duplas</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Adicione os treinadores participantes e sorteie as duplas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {duos.length > 0 && (
              <button
                type="button"
                onClick={handleResetEverything}
                disabled={isAnySpinning}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition disabled:opacity-50"
              >
                Limpar Tudo
              </button>
            )}
            <button
              type="button"
              onClick={handleDrawDuos}
              disabled={players.length < 2 || isAnySpinning}
              className="px-5 py-2.5 rounded-xl text-sm font-black bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/20 transition disabled:opacity-40 cursor-pointer"
            >
              {isSpinningDuos
                ? '🎲 Embaralhando Duplas...'
                : duos.length > 0
                ? '🔄 Sortear Duplas Novamente'
                : '🎲 Sortear Duplas'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lista de Jogadores */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-200">
                Treinadores Inscritos
              </h3>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                {players.length} players
              </span>
            </div>

            <form onSubmit={handleAddPlayer} className="flex gap-2">
              <input
                type="text"
                value={newPlayerInput}
                onChange={(e) => setNewPlayerInput(e.target.value)}
                placeholder="Nick do Minecraft..."
                className="flex-1 min-w-0 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer"
              >
                + Add
              </button>
            </form>

            {sortedPlayers.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Adicione pelo menos 2 jogadores para formar duplas.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto pr-1">
                {sortedPlayers.map((name) => (
                  <div
                    key={name}
                    className="inline-flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-200"
                  >
                    <PlayerAvatar
                      username={name}
                      size={20}
                      variant="helm"
                      pixelated
                      className="w-5 h-5 rounded"
                    />
                    <span>{name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemovePlayer(name)}
                      disabled={isAnySpinning}
                      className="text-slate-500 hover:text-rose-400 font-bold ml-0.5 cursor-pointer"
                      title="Remover jogador"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            {players.length % 2 !== 0 && players.length > 1 && (
              <p className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2">
                ⚠️ Número ímpar de jogadores ({players.length}): 1 participante ficará solo até entrar mais alguém.
              </p>
            )}
          </div>

          {/* Resultado das Duplas Sorteadas */}
          <div className="lg:col-span-2">
            {isSpinningDuos ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {previewPairs.map((pair, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl p-4 bg-amber-500/10 border border-amber-400/50 animate-pulse"
                  >
                    <p className="text-xs font-black text-amber-300 uppercase mb-2">
                      Dupla {idx + 1}
                    </p>
                    <div className="flex items-center gap-3">
                      {pair.map((p) => (
                        <div
                          key={p}
                          className="flex items-center gap-2 bg-slate-950/80 px-2.5 py-1.5 rounded-lg"
                        >
                          <PlayerAvatar
                            username={p}
                            size={24}
                            variant="helm"
                            pixelated
                            className="w-6 h-6 rounded"
                          />
                          <span className="text-sm font-bold text-white">{p}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : duos.length === 0 ? (
              <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center border border-dashed border-slate-800 rounded-xl p-6 text-slate-500">
                <span className="text-3xl mb-2">🤝</span>
                <p className="text-sm font-semibold text-slate-400">
                  Nenhuma dupla sorteada ainda
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Confira a lista de treinadores ao lado e clique em{' '}
                  <strong className="text-amber-300">Sortear Duplas</strong>.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {duos.map((duo) => {
                  const isSelectedDuo = duo.id === selectedDuoId;
                  const complete = isDuoComplete(duo);

                  return (
                    <div
                      key={duo.id}
                      onClick={() => !isAnySpinning && selectDuoAndNextPlayer(duo)}
                      className={`rounded-xl p-4 border transition cursor-pointer ${
                        isSelectedDuo
                          ? 'bg-emerald-950/30 border-emerald-400 ring-1 ring-emerald-400/50'
                          : 'bg-slate-950/75 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <input
                          type="text"
                          value={duo.name}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleRenameDuo(duo.id, e.target.value)}
                          className="bg-transparent border-b border-transparent hover:border-slate-700 focus:border-emerald-400 text-xs font-black uppercase tracking-wider text-amber-300 outline-none w-36"
                        />

                        <div className="flex items-center gap-1.5">
                          {duo.pickOrder !== null && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              #{duo.pickOrder}º da ordem
                            </span>
                          )}
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                              complete
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-slate-900 text-slate-400'
                            }`}
                          >
                            {
                              duo.players.filter((p) => Boolean(duo.playerTypes[p]))
                                .length
                            }
                            /{duo.players.length} abertas
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {duo.players.map((playerName) => {
                          const pType = getTypeInfo(duo.playerTypes[playerName]);
                          const pBox = duo.playerBoxes[playerName];
                          const isPlayerSelected =
                            isSelectedDuo && activePlayerName === playerName;

                          return (
                            <div
                              key={playerName}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isAnySpinning) return;
                                setSelectedDuoId(duo.id);
                                setSelectedPlayerName(playerName);
                              }}
                              className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 border transition ${
                                isPlayerSelected
                                  ? 'bg-slate-900 border-emerald-400/70'
                                  : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <PlayerAvatar
                                  username={playerName}
                                  size={24}
                                  variant="helm"
                                  pixelated
                                  className="w-6 h-6 rounded"
                                />
                                <span className="text-sm font-bold text-slate-100 truncate">
                                  {playerName}
                                </span>
                              </div>

                              {pType ? (
                                <span
                                  className={`text-[11px] font-black px-2 py-0.5 rounded border shrink-0 ${pType.border} ${pType.badge}`}
                                >
                                  {pBox ? `📦#${pBox} • ` : ''}
                                  {pType.icon} {pType.name}
                                </span>
                              ) : (
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-950 text-slate-500 shrink-0">
                                  Escolher caixa
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ETAPA 2: ORDEM DAS DUPLAS + CAIXAS NUMERADAS COM TIPOS ALEATÓRIOS */}
      {duos.length > 0 && (
        <section className="bg-slate-900/60 border border-slate-800/90 rounded-2xl p-6 backdrop-blur-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <span className="inline-block text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-1.5">
                Etapa 2 de 2
              </span>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <span>📦</span>
                <span>Ordem das Duplas &amp; Caixas Numeradas</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                1º sorteie a ordem da dupla • 2º cada player escolhe uma caixa numerada fechada para revelar o seu tipo.
              </p>
            </div>

            <button
              type="button"
              onClick={handleReshuffleBoxesAndResetTypes}
              disabled={isAnySpinning}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition disabled:opacity-50 self-start sm:self-auto"
            >
              🔀 Embaralhar Caixas de Novo
            </button>
          </div>

          {/* Palco: Ordem da Dupla + Status do Jogador na Caixa */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Bloco A: Ordem de Qual Dupla Vai Primeiro */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                    Passo A • Ordem das Duplas
                  </span>
                  <span className="text-xs text-slate-400">
                    {pendingDuos.length} dupla(s) pendente(s)
                  </span>
                </div>

                <div className="min-h-[116px] rounded-xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col items-center justify-center text-center">
                  {isSpinningOrder && highlightedOrderDuoId ? (
                    (() => {
                      const d = duos.find((x) => x.id === highlightedOrderDuoId);
                      return (
                        <div className="animate-pulse">
                          <p className="text-xs font-bold text-amber-300 uppercase">
                            Sorteando próxima dupla...
                          </p>
                          <p className="text-xl font-black text-white mt-1">
                            {d?.name} ({d?.players.join(' & ')})
                          </p>
                        </div>
                      );
                    })()
                  ) : selectedDuo ? (
                    <div className="w-full">
                      <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                        {selectedDuo.pickOrder
                          ? `🔥 ${selectedDuo.pickOrder}ª Dupla Sorteada`
                          : 'Dupla Selecionada'}
                      </span>
                      <p className="text-xl font-black text-white mt-0.5">
                        {selectedDuo.name}
                      </p>

                      {/* Seletor de qual jogador da dupla vai abrir caixa agora */}
                      <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                        {selectedDuo.players.map((pName) => {
                          const pType = getTypeInfo(selectedDuo.playerTypes[pName]);
                          const pBox = selectedDuo.playerBoxes[pName];
                          const isCurrent = activePlayerName === pName;
                          return (
                            <button
                              key={pName}
                              type="button"
                              disabled={isAnySpinning}
                              onClick={() => setSelectedPlayerName(pName)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                isCurrent
                                  ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                                  : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-slate-500'
                              }`}
                            >
                              {pName}{' '}
                              {pType
                                ? `[#${pBox} ${pType.icon} ${pType.name}]`
                                : '(escolher caixa)'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Clique abaixo para sortear qual dupla terá os tipos revelados agora.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSpinNextDuoOrder}
                disabled={pendingDuos.length === 0 || isAnySpinning}
                className="w-full py-3 rounded-xl text-sm font-black bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/20 transition disabled:opacity-40 cursor-pointer"
              >
                {isSpinningOrder
                  ? '🎰 Sorteando Ordem...'
                  : pendingDuos.length === 0
                  ? '✅ Todas as duplas concluídas'
                  : '🎲 Sortear Próxima Dupla da Ordem'}
              </button>
            </div>

            {/* Bloco B: Resultado da Caixa do Jogador da Vez */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
                    Passo B • Escolha da Caixa
                  </span>
                  <span className="text-xs text-slate-400">
                    {unopenedBoxesCount} / {boxes.length} caixas fechadas
                  </span>
                </div>

                <div
                  className={`min-h-[116px] rounded-xl border p-4 flex flex-col items-center justify-center text-center transition ${
                    activePlayerCurrentType
                      ? `bg-gradient-to-br ${activePlayerCurrentType.color} ${activePlayerCurrentType.border}`
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  {openingBoxNumber !== null ? (
                    <div className="animate-bounce">
                      <span className="text-3xl">📦</span>
                      <p className="text-sm font-black text-amber-300 mt-1">
                        Abrindo Caixa #{openingBoxNumber}...
                      </p>
                    </div>
                  ) : activePlayerCurrentType && activePlayerName ? (
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider text-amber-200">
                        Caixa #{activePlayerBoxNumber} Revelada
                      </span>
                      <div className="flex items-center justify-center gap-2 mt-1">
                        <span className="text-3xl">{activePlayerCurrentType.icon}</span>
                        <p className="text-2xl font-black text-white">
                          Tipo {activePlayerCurrentType.name}
                        </p>
                      </div>
                      <p className="text-xs font-semibold text-slate-200 mt-0.5">
                        {activePlayerName} ({selectedDuo?.name})
                      </p>
                    </div>
                  ) : activePlayerName && selectedDuo ? (
                    <div>
                      <p className="text-sm font-bold text-slate-200">
                        Vez de{' '}
                        <span className="text-emerald-400">
                          {activePlayerName}
                        </span>{' '}
                        <span className="text-xs text-slate-400">
                          ({selectedDuo.name})
                        </span>{' '}
                        escolher uma caixa!
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Clique em qualquer caixa numerada fechada abaixo para abrir.
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Sorteie ou selecione uma dupla para começar a abrir as caixas.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">
                  {activePlayerName
                    ? `Jogador ativo: ${activePlayerName}`
                    : 'Nenhum jogador ativo'}
                </span>

                {selectedDuo &&
                  activePlayerName &&
                  activePlayerCurrentType && (
                    <button
                      type="button"
                      onClick={() =>
                        handleReclosePlayerBox(selectedDuo.id, activePlayerName)
                      }
                      disabled={isAnySpinning}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition cursor-pointer"
                    >
                      Devolver Caixa
                    </button>
                  )}
              </div>
            </div>
          </div>

          {/* Grade das 18 Caixas Numeradas */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-extrabold text-slate-200">
                Caixas Numeradas (O conteúdo de cada caixa é secreto até ser aberta)
              </h3>
              {selectedDuo &&
                activePlayerName &&
                !activePlayerCurrentType && (
                  <span className="text-xs font-bold text-emerald-400">
                    {activePlayerName} escolhendo caixa...
                  </span>
                )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {boxes.map((box) => {
                const isOpened = Boolean(box.openedByPlayer);
                const isOpeningNow =
                  openingBoxNumber === box.boxNumber ||
                  highlightedBoxNumber === box.boxNumber;
                const typeInfo = isOpened ? getTypeInfo(box.typeId) : null;
                const canPick =
                  Boolean(selectedDuo) &&
                  Boolean(activePlayerName) &&
                  !activePlayerCurrentType &&
                  !isOpened &&
                  !isAnySpinning;

                return (
                  <button
                    key={box.boxNumber}
                    type="button"
                    disabled={!canPick}
                    onClick={() => handlePickBox(box.boxNumber)}
                    className={`rounded-xl p-3.5 border text-left transition min-h-[104px] flex flex-col justify-between ${
                      isOpened && typeInfo
                        ? `bg-gradient-to-br ${typeInfo.color} ${typeInfo.border}`
                        : isOpeningNow
                        ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400 scale-105'
                        : canPick
                        ? 'bg-slate-900/90 border-amber-500/35 hover:border-amber-400 hover:bg-slate-800/90 hover:-translate-y-0.5 cursor-pointer shadow-md'
                        : 'bg-slate-950/60 border-slate-800/80 opacity-80 cursor-default'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black tracking-wider uppercase text-amber-300">
                        Caixa #{String(box.boxNumber).padStart(2, '0')}
                      </span>
                      <span className="text-lg">
                        {isOpened && typeInfo ? typeInfo.icon : '📦'}
                      </span>
                    </div>

                    {isOpened && typeInfo ? (
                      <div className="mt-2">
                        <p className="text-sm font-black text-white leading-tight">
                          {typeInfo.name}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-200 truncate mt-0.5">
                          {box.openedByPlayer}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-2">
                        <p className="text-xs font-extrabold text-slate-200">
                          Tipo ???
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {canPick ? 'Clique para abrir' : 'Fechada'}
                        </p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}