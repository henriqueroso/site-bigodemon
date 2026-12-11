'use client';

import { useEffect, useState } from 'react';
import { EventLine } from '@/components/EventLine';
import { CATEGORY_COLOR, clock } from '@/lib/visual';
import type { StatEvent } from '@/lib/store';

const REFRESH_MS = 20_000;

/** "Agora no server": começa com o que o servidor já renderizou e atualiza sozinho a cada 20s. */
export function LiveFeed({ initialEvents, limit = 7 }: { initialEvents: StatEvent[]; limit?: number }) {
  const [events, setEvents] = useState(initialEvents);
  const [updatedAt, setUpdatedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let alive = true;
    const pull = async () => {
      try {
        const res = await fetch('/api/events', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { events: StatEvent[] };
        if (alive && Array.isArray(data.events)) {
          setEvents(data.events);
          setUpdatedAt(Date.now());
        }
      } catch {
        // mantém o que já está na tela
      }
    };
    const poll = setInterval(pull, REFRESH_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      alive = false;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, []);

  const secs = Math.max(0, Math.round((now - updatedAt) / 1000));

  return (
    <aside aria-label="Atividade ao vivo" className="px-panel flex-1 basis-[340px] min-w-0">
      <div className="flex items-center justify-between px-5 py-[18px] border-b-2 border-[#1F4458]">
        <h2 className="px-title text-xl">Agora no server</h2>
        <span className="font-mono text-xs text-[#8FB3C2]">há {secs}s</span>
      </div>
      {events.length === 0 ? (
        <p className="px-5 py-8 text-sm text-[#8FB3C2]">Nada aconteceu ainda. Capture algo!</p>
      ) : (
        <ol className="list-none m-0 px-5 pt-2 pb-4 flex flex-col">
          {events.slice(0, limit).map((ev, i, arr) => (
            <li
              key={ev.event_id}
              className={`flex gap-3 py-3 ${i < arr.length - 1 ? 'border-b border-dashed border-[#2C5A70]' : ''}`}
            >
              <span
                className="w-3 h-3 shrink-0 mt-1"
                style={{ background: CATEGORY_COLOR[ev.category] }}
              />
              <div className="flex-1 min-w-0 text-sm leading-[1.45] text-[#D7E9EF]">
                <EventLine ev={ev} />
                <div className="font-mono text-[11px] text-[#8FB3C2]">{clock(ev.occurred_at)}</div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
