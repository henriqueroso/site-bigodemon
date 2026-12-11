'use client';

import { useEffect, useState } from 'react';

const SERVER_IP = 'enx-soc-7.enx.host:10018';

function extractOnlineNames(data: unknown): Set<string> {
  const names = new Set<string>();
  if (!data || typeof data !== 'object') return names;

  const root = data as {
    online?: boolean;
    players?: {
      list?: Array<string | { name?: string }>;
      sample?: Array<string | { name?: string }>;
    };
  };

  if (root.online === false) return names;

  const collections = [root.players?.list, root.players?.sample];
  for (const list of collections) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (typeof entry === 'string' && entry.trim()) {
        names.add(entry.trim().toLowerCase());
      } else if (entry && typeof entry === 'object' && typeof entry.name === 'string' && entry.name.trim()) {
        names.add(entry.name.trim().toLowerCase());
      }
    }
  }

  return names;
}

export function PlayerServerStatusBadge({ username }: { username: string }) {
  const [status, setStatus] = useState<'loading' | 'online' | 'offline'>('loading');

  useEffect(() => {
    let alive = true;
    const target = username.trim().toLowerCase();

    const checkStatus = async () => {
      try {
        const res = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(SERVER_IP)}`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('status error');
        const data = await res.json();
        if (!alive) return;

        const onlineNames = extractOnlineNames(data);
        setStatus(onlineNames.has(target) ? 'online' : 'offline');
      } catch {
        if (alive) setStatus('offline');
      }
    };

    checkStatus();
    const interval = window.setInterval(checkStatus, 15000);
    return () => {
      alive = false;
      window.clearInterval(interval);
    };
  }, [username]);

  if (status === 'loading') {
    return (
      <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] uppercase px-2 py-0.5 bg-[#0D2232] border border-[#2C5A70] text-[#8FB3C2]">
        <span className="inline-block w-2 h-2 bg-[#8FB3C2]" />
        VERIFICANDO...
      </span>
    );
  }

  if (status === 'online') {
    return (
      <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] uppercase px-2 py-0.5 bg-[#0E2A20] border border-[#2E6A45] text-[#9BE7A8]">
        <span className="live-dot inline-block w-2 h-2 bg-[#6BDB82]" />
        ONLINE NO SERVER
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] uppercase px-2 py-0.5 bg-[#1C1619] border border-[#5A3A42] text-[#C89DA6]">
      <span className="inline-block w-2 h-2 bg-[#A86A78]" />
      OFFLINE
    </span>
  );
}