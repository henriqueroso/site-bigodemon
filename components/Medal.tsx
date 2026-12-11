type Shape = 'orb' | 'cross' | 'plus' | 'block' | 'egg';

/** Medalha em pixel art 8x8 (bloqueada = cinza). */
export function Medal({
  shape,
  color,
  on,
  label,
}: {
  shape: Shape;
  color: string;
  on: boolean;
  label: string;
}) {
  const dark = { fill: '#000', fillOpacity: 0.3 };
  const light = { fill: '#fff', fillOpacity: 0.75 };
  return (
    <svg
      viewBox="0 0 8 8"
      role="img"
      aria-label={on ? `Medalha: ${label}` : `Medalha bloqueada: ${label}`}
      shapeRendering="crispEdges"
      className="w-full h-auto"
    >
      <title>{on ? label : `${label} (bloqueada)`}</title>
      {!on ? (
        <>
          <rect x="1" y="1" width="6" height="6" fill="#1F4458" />
          <rect x="3" y="3" width="2" height="2" fill="#2C5A70" />
        </>
      ) : shape === 'orb' ? (
        <>
          <rect x="3" y="0" width="2" height="1" fill={color} />
          <rect x="2" y="1" width="4" height="1" fill={color} />
          <rect x="1" y="2" width="6" height="4" fill={color} />
          <rect x="2" y="6" width="4" height="1" fill={color} />
          <rect x="3" y="7" width="2" height="1" fill={color} />
          <rect x="3" y="7" width="2" height="1" {...dark} />
          <rect x="3" y="3" width="2" height="2" {...light} />
        </>
      ) : shape === 'cross' ? (
        <>
          <rect x="3" y="0" width="2" height="8" fill={color} />
          <rect x="0" y="3" width="8" height="2" fill={color} />
          <rect x="2" y="2" width="4" height="4" fill={color} />
          <rect x="3" y="3" width="2" height="2" {...light} />
        </>
      ) : shape === 'plus' ? (
        <>
          <rect x="1" y="1" width="6" height="6" fill={color} />
          <rect x="0" y="3" width="8" height="2" fill={color} />
          <rect x="3" y="0" width="2" height="8" fill={color} />
          <rect x="2" y="2" width="4" height="4" {...dark} />
          <rect x="3" y="3" width="2" height="2" {...light} />
        </>
      ) : shape === 'block' ? (
        <>
          <rect x="1" y="0" width="6" height="8" fill={color} />
          <rect x="0" y="1" width="8" height="6" fill={color} />
          <rect x="2" y="2" width="4" height="4" {...dark} />
          <rect x="3" y="3" width="2" height="2" {...light} />
        </>
      ) : (
        <>
          <rect x="3" y="0" width="2" height="1" fill={color} />
          <rect x="2" y="1" width="4" height="2" fill={color} />
          <rect x="1" y="3" width="6" height="4" fill={color} />
          <rect x="2" y="7" width="4" height="1" fill={color} />
          <rect x="3" y="4" width="2" height="2" {...light} />
        </>
      )}
    </svg>
  );
}
