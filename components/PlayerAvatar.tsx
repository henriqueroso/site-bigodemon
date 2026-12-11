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
  body = false,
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
  body?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ctx = ref.current?.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      if (!body) {
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, 8, 8, 8, 8, 0, 0, size, size);
        ctx.drawImage(img, 40, 8, 8, 8, 0, 0, size, size);
        return;
      }
      // Corpo inteiro (vista de frente) em 16x32 px, depois ampliado
      const off = document.createElement('canvas');
      off.width = 16;
      off.height = 32;
      const o = off.getContext('2d');
      if (!o) return;
      const modern = img.height >= 64;
      const part = (sx: number, sy: number, w: number, h: number, dx: number, dy: number, mirror = false) => {
        if (!mirror) return void o.drawImage(img, sx, sy, w, h, dx, dy, w, h);
        o.save();
        o.translate(dx + w, dy);
        o.scale(-1, 1);
        o.drawImage(img, sx, sy, w, h, 0, 0, w, h);
        o.restore();
      };
      part(8, 8, 8, 8, 4, 0); // cabeça
      part(20, 20, 8, 12, 4, 8); // tronco
      part(44, 20, 4, 12, 0, 8); // braço direito
      part(4, 20, 4, 12, 4, 20); // perna direita
      part(modern ? 36 : 44, modern ? 52 : 20, 4, 12, 12, 8, !modern); // braço esquerdo
      part(modern ? 20 : 4, modern ? 52 : 20, 4, 12, 8, 20, !modern); // perna esquerda
      part(40, 8, 8, 8, 4, 0); // chapéu
      if (modern) {
        part(20, 36, 8, 12, 4, 8); // jaqueta
        part(44, 36, 4, 12, 0, 8); // manga direita
        part(52, 52, 4, 12, 12, 8); // manga esquerda
        part(4, 36, 4, 12, 4, 20); // calça direita
        part(4, 52, 4, 12, 8, 20); // calça esquerda
      }
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.drawImage(off, 0, 0, 16, 32, 0, 0, ctx.canvas.width, ctx.canvas.height);
    };
    img.onerror = onFail;
    img.src = skinUrl;
  }, [skinUrl, size, onFail, body]);
  return (
    <canvas
      ref={ref}
      width={body ? size * 2 : size}
      height={body ? size * 4 : size}
      aria-label={username}
      className={`rounded-lg shrink-0 pixelated ${className}`}
      style={body ? { imageRendering: 'pixelated' } : { width: size, height: size, imageRendering: 'pixelated' }}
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

  if (skinUrl && !skinFailed) {
    return (
      <SkinHead
        skinUrl={skinUrl}
        body={variant === 'body'}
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