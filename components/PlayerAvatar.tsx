'use client';

import { useState } from 'react';

interface PlayerAvatarProps {
  username: string;
  size?: number;
  variant?: 'helm' | 'body';
  pixelated?: boolean;
  className?: string;
}

export function PlayerAvatar({
  username,
  size = 40,
  variant = 'helm',
  pixelated = false,
  className = '',
}: PlayerAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black select-none shrink-0 ${className}`}
        title={username}
      >
        {username.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  const encoded = encodeURIComponent(username);
  const src =
    variant === 'body'
      ? `https://mc-heads.net/body/${encoded}/${size}`
      : `https://minotar.net/helm/${encoded}/${size}`;

  return (
    <img
      src={src}
      alt={username}
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={`rounded-lg object-contain shrink-0 ${pixelated ? 'pixelated' : ''} ${className}`}
    />
  );
}