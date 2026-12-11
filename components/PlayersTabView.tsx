'use client';

import { useEffect, useState } from 'react';
import { PlayerRegistry } from '@/components/PlayerRegistry';
import { TrainersList } from '@/components/TrainersList';
import type { RegisteredPlayer } from '@/lib/store';

export function PlayersTabView({ initialPlayers }: { initialPlayers: RegisteredPlayer[] }) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      setIsAdmin(window.localStorage.getItem('bigodemon_admin') === '1');
    };
    syncAuth();
    window.addEventListener('bigodemon-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('bigodemon-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  if (isAdmin) {
    return <PlayerRegistry initialPlayers={initialPlayers} />;
  }

  return <TrainersList players={initialPlayers} />;
}