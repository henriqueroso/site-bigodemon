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
