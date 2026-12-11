'use client';

import { useEffect, useRef, useState } from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';

const S = 8; // 32 * 8 = 256px de altura do modelo (cabe inteiro com folga no quadro)

const SLIM_PLAYERS = new Set([
  'ferdovski',
  'flowks',
  'lucasboydz7',
  'paludett',
  'tubarinhoo',
]);

interface Part {
  w: number; h: number; d: number; // tamanho em pixels de skin
  u: number; v: number;            // origem da textura
  x: number; y: number;            // centro do cubo (x p/ direita da tela, y p/ baixo)
  infl?: number;                   // quanto a camada externa "incha"
  mirror?: boolean;                // skins antigas (64x32): braço/perna esquerda = direita espelhada
}

function Face({
  img, sx, sy, sw, sh, dw, dh, mirror, transform,
}: {
  img: HTMLImageElement; sx: number; sy: number; sw: number; sh: number;
  dw: number; dh: number; mirror?: boolean; transform: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, sw, sh);
    ctx.save();
    if (mirror) {
      ctx.translate(sw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    ctx.restore();
  }, [img, sx, sy, sw, sh, mirror]);
  return (
    <canvas
      ref={ref}
      width={sw}
      height={sh}
      style={{
        position: 'absolute',
        left: -dw / 2,
        top: -dh / 2,
        width: dw,
        height: dh,
        transform,
        backfaceVisibility: 'hidden',
        imageRendering: 'pixelated',
      }}
    />
  );
}

function Cube({ img, p, overlay }: { img: HTMLImageElement; p: Part; overlay?: boolean }) {
  const e = overlay ? p.infl ?? 0.25 : 0;
  const W = (p.w + 2 * e) * S, H = (p.h + 2 * e) * S, D = (p.d + 2 * e) * S;
  const { u, v, w, h, d } = p;
  const right = { sx: u, sy: v + d, sw: d, sh: h };
  const left = { sx: u + d + w, sy: v + d, sw: d, sh: h };
  const faces = [
    { k: 'front', sx: u + d, sy: v + d, sw: w, sh: h, dw: W, dh: H, t: `translateZ(${D / 2}px)` },
    { k: 'back', sx: u + d + w + d, sy: v + d, sw: w, sh: h, dw: W, dh: H, t: `rotateY(180deg) translateZ(${D / 2}px)` },
    { k: 'right', ...(p.mirror ? left : right), dw: D, dh: H, t: `rotateY(-90deg) translateZ(${W / 2}px)` },
    { k: 'left', ...(p.mirror ? right : left), dw: D, dh: H, t: `rotateY(90deg) translateZ(${W / 2}px)` },
    { k: 'top', sx: u + d, sy: v, sw: w, sh: d, dw: W, dh: D, t: `rotateX(90deg) translateZ(${H / 2}px)` },
    { k: 'bottom', sx: u + d + w, sy: v, sw: w, sh: d, dw: W, dh: D, t: `rotateX(-90deg) translateZ(${H / 2}px)` },
  ];
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        transformStyle: 'preserve-3d',
        transform: `translate3d(${p.x * S}px, ${p.y * S}px, 0)`,
      }}
    >
      {faces.map((f) => (
        <Face key={f.k} img={img} sx={f.sx} sy={f.sy} sw={f.sw} sh={f.sh} dw={f.dw} dh={f.dh} mirror={p.mirror} transform={f.t} />
      ))}
    </div>
  );
}

/** Modelo 3D da skin (cubos em CSS 3D, sem bibliotecas) girando. */
export function SkinModel3D({ username, skinUrl }: { username: string; skinUrl?: string | null }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setImg(null);
    setFailed(false);
    const tryLoad = (src: string, fallback?: string) => {
      const i = new Image();
      i.onload = () => alive && setImg(i);
      i.onerror = () => {
        if (!alive) return;
        if (fallback) tryLoad(fallback);
        else setFailed(true);
      };
      i.src = src;
    };
    const auto = `https://minotar.net/skin/${encodeURIComponent(username)}`;
    if (skinUrl) tryLoad(skinUrl, auto);
    else tryLoad(auto);
    return () => {
      alive = false;
    };
  }, [username, skinUrl]);

  if (failed) {
    return (
      <PlayerAvatar username={username} skinUrl={skinUrl} size={80} variant="body" pixelated className="h-[220px] w-auto max-w-full" />
    );
  }
  if (!img) {
    return <div className="h-[220px] flex items-center justify-center font-pixel text-xs text-[#8FB3C2]">Carregando skin…</div>;
  }

  const modern = img.height >= 64;
  const slim = modern && SLIM_PLAYERS.has(username.trim().toLowerCase());
  const armW = slim ? 3 : 4;
  const rightArmX = slim ? -5.5 : -6;
  const leftArmX = slim ? 5.5 : 6;

  // y de 0 a 32 -> base dos pés fica em y = 32 * S (320px), exatamente sobre a base
  const base: Part[] = [
    { w: 8, h: 8, d: 8, u: 0, v: 0, x: 0, y: 4 },
    { w: 8, h: 12, d: 4, u: 16, v: 16, x: 0, y: 14 },
    { w: armW, h: 12, d: 4, u: 40, v: 16, x: rightArmX, y: 14 },
    { w: 4, h: 12, d: 4, u: 0, v: 16, x: -2, y: 26 },
    modern
      ? { w: armW, h: 12, d: 4, u: 32, v: 48, x: leftArmX, y: 14 }
      : { w: 4, h: 12, d: 4, u: 40, v: 16, x: 6, y: 14, mirror: true },
    modern
      ? { w: 4, h: 12, d: 4, u: 16, v: 48, x: 2, y: 26 }
      : { w: 4, h: 12, d: 4, u: 0, v: 16, x: 2, y: 26, mirror: true },
  ];

  const over: Part[] = [{ w: 8, h: 8, d: 8, u: 32, v: 0, x: 0, y: 4, infl: 0.5 }];
  if (modern) {
    over.push(
      { w: 8, h: 12, d: 4, u: 16, v: 32, x: 0, y: 14 },
      { w: armW, h: 12, d: 4, u: 40, v: 32, x: rightArmX, y: 14 },
      { w: 4, h: 12, d: 4, u: 0, v: 32, x: -2, y: 26 },
      { w: armW, h: 12, d: 4, u: 48, v: 48, x: leftArmX, y: 14 },
      { w: 4, h: 12, d: 4, u: 0, v: 48, x: 2, y: 26 }
    );
  }

  return (
    <div className="h-[275px] w-full flex items-end justify-center overflow-visible" style={{ perspective: 950 }} aria-label={`Modelo 3D da skin de ${username}`} role="img">
      <div style={{ transformStyle: 'preserve-3d', transform: 'translate3d(0, -6px, 0) rotateX(-6deg)' }}>
        <div className="skin3d-spin" style={{ position: 'relative', width: 0, height: 32 * S, transformStyle: 'preserve-3d' }}>
          {base.map((p, i) => (
            <Cube key={`b${i}`} img={img} p={p} />
          ))}
          {over.map((p, i) => (
            <Cube key={`o${i}`} img={img} p={p} overlay />
          ))}
        </div>
      </div>
    </div>
  );
}