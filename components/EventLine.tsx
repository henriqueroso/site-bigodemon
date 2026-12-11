import Link from 'next/link';
import type { StatEvent } from '@/lib/store';

const tag = (text: string, bg: string, fg = '#0B1A26') => (
  <span className="px-chip ml-1" style={{ background: bg, color: fg }}>
    {text}
  </span>
);

/** Frase do evento no estilo do feed ("Fulano capturou Gible SHINY"). */
export function EventLine({ ev, linkName = true }: { ev: StatEvent; linkName?: boolean }) {
  const m = ev.metadata;
  const name = linkName ? (
    <Link href={`/player/${ev.player_uuid}`} className="font-bold text-white no-underline hover:text-[#F2C94C]">
      {ev.username}
    </Link>
  ) : (
    <b className="text-white">{ev.username}</b>
  );
  const species = m.species ? <b style={{ color: '#F2C94C' }}>{m.species}</b> : null;
  const level = m.level ? <span className="text-[#8FB3C2]"> Nv.{m.level}</span> : null;

  switch (ev.category) {
    case 'capture':
    case 'shiny_capture':
    case 'legendary_capture':
    case 'mythical_capture':
    case 'ultra_beast_capture':
      return (
        <>
          {name} capturou {species ?? 'um Pokémon'}
          {level}
          {m.shiny && tag('SHINY', '#F2C94C', '#1B1A0A')}
          {ev.category === 'legendary_capture' && tag('LENDÁRIO', '#F06C8A')}
          {ev.category === 'mythical_capture' && tag('MÍTICO', '#7466E0', '#FFFFFF')}
          {ev.category === 'ultra_beast_capture' && tag('ULTRA BEAST', '#73CEC0')}
        </>
      );
    case 'player_win':
      return (
        <>
          {name} venceu <b className="text-white">{m.opponent ?? 'outro player'}</b> num duelo
        </>
      );
    case 'npc_win':
      return (
        <>
          {name} venceu {m.opponent ? <b className="text-white">{m.opponent}</b> : 'um NPC'}
        </>
      );
    case 'raid_den_win':
      return <>{name} venceu uma Raid Den</>;
    case 'badge':
      return (
        <>
          {name} conquistou a insígnia{' '}
          <b style={{ color: '#D9AE6E' }}>{(m.badge ?? '').replace(/_/g, ' ') || '—'}</b>
        </>
      );
    default:
      return (
        <>
          {name} venceu um Pokémon selvagem{m.species ? <> ({m.species})</> : null}
        </>
      );
  }
}
