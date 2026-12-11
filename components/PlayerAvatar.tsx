'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface PlayerAvatarProps {
  username: string;
  size?: number;
  variant?: 'helm' | 'body';
  pixelated?: boolean;
  className?: string;
  skinUrl?: string | null;
}

// Desenha o rosto (+ camada do chapéu) direto do arquivo de skin enviado
function SkinHead({
  skinUrl,
  size,
  username,
  className,
  onFail,
}: {
  skinUrl: string;
  size: number;
  username: string;
  className: string;
  onFail: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ctx = ref.current?.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, size, size);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 8, 8, 8, 8, 0, 0, size, size);
      ctx.drawImage(img, 40, 8, 8, 8, 0, 0, size, size);
    };
    img.onerror = onFail;
    img.src = skinUrl;
  }, [skinUrl, size, onFail]);
  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      aria-label={username}
      className={`rounded-lg shrink-0 pixelated ${className}`}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
    />
  );
}

export function PlayerAvatar({
  username,
  size = 40,
  variant = 'helm',
  pixelated = false,
  className = '',
  skinUrl,
}: PlayerAvatarProps) {
  const [failed, setFailed] = useState(false);
  const [skinFailed, setSkinFailed] = useState(false);
  const onSkinFail = useCallback(() => setSkinFailed(true), []);

  if (skinUrl && !skinFailed && variant === 'helm') {
    return (
      <SkinHead
        skinUrl={skinUrl}
        size={size}
        username={username}
        className={className}
        onFail={onSkinFail}
      />
    );
  }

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