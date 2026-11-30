/* Illustrated Amman: layered hills, cube houses, Citadel columns, car-to-hub then scooter-into-core. */
export function CityScene({ className = '' }: { className?: string }) {
  const route = 'M 60 520 C 220 520, 300 430, 470 430';
  const scoot = 'M 470 430 C 560 430, 600 370, 700 360 S 830 330, 880 300';
  return (
    <svg viewBox="0 0 960 640" className={className} role="img" aria-label="Illustration: a Jeeny car drives to a LINK hub, then a scooter continues into Downtown Amman">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FDEEF6" /><stop offset="1" stopColor="#fff" /></linearGradient>
        <linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7cfe3" /><stop offset="1" stopColor="#fbe3ef" /></linearGradient>
        <linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b2a78" /><stop offset="1" stopColor="#3A1450" /></linearGradient>
      </defs>
      <rect width="960" height="640" fill="url(#sky)" />
      <circle cx="780" cy="130" r="64" fill="#E5097F" opacity=".14" />
      <circle cx="780" cy="130" r="38" fill="#E5097F" opacity=".25" />
      {/* far hill with houses */}
      <path d="M0 300 C 120 230, 260 250, 380 210 S 640 180, 760 220 S 900 230, 960 200 V 640 H0Z" fill="url(#h1)" />
      {Array.from({ length: 34 }).map((_, i) => {
        const x = 20 + i * 28 + (i % 3) * 4, y = 250 - Math.sin(i / 3) * 26 - (i % 4) * 6;
        return <rect key={i} x={x} y={y} width={18 + (i % 3) * 4} height={14 + (i % 4) * 5} rx="2" fill="#fff" opacity={0.75 + (i % 3) * 0.08} />;
      })}
      {/* citadel columns */}
      <g transform="translate(640 150)">
        <rect x="0" y="40" width="120" height="8" rx="2" fill="#fff" />
        {[0, 22, 44, 66, 88, 108].map((x) => <rect key={x} x={x} y={x === 44 || x === 66 ? 0 : 12} width="10" height={x === 44 || x === 66 ? 40 : 28} rx="2" fill="#fff" />)}
        <rect x="40" y="-6" width="40" height="7" rx="2" fill="#fff" />
      </g>
      {/* mid hill */}
      <path d="M0 420 C 160 360, 300 380, 460 340 S 760 300, 960 330 V 640 H0Z" fill="#fff" opacity=".9" />
      {Array.from({ length: 22 }).map((_, i) => {
        const x = 30 + i * 43, y = 370 - Math.sin(i / 2.6) * 22 - (i % 2) * 10;
        return <g key={i}><rect x={x} y={y} width="30" height="24" rx="3" fill="#FDEEF6" stroke="#f3c6dc" /><rect x={x + 8} y={y + 8} width="6" height="6" rx="1" fill="#E5097F" opacity=".35" /></g>;
      })}
      {/* congestion core */}
      <g transform="translate(880 300)">
        <circle r="90" fill="#E5097F" opacity=".08" />
        <circle r="10" fill="#E5097F" className="pulse-ring" style={{ transformOrigin: 'center', transformBox: 'fill-box' }} />
        <circle r="10" fill="#E5097F" />
      </g>
      {/* front ground */}
      <path d="M0 470 C 200 450, 420 500, 620 460 S 860 420, 960 440 V 640 H0Z" fill="url(#h2)" />
      {/* roads */}
      <path d={route} stroke="#fff" strokeOpacity=".25" strokeWidth="22" fill="none" strokeLinecap="round" />
      <path d={route} stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d={scoot} stroke="#E5097F" strokeWidth="6" fill="none" strokeDasharray="14 12" strokeLinecap="round" className="dash-move" />
      {/* hub */}
      <g transform="translate(470 430)">
        <circle r="26" fill="#E5097F" opacity=".25" className="pulse-ring" style={{ transformOrigin: 'center', transformBox: 'fill-box' }} />
        <rect x="-22" y="-22" width="44" height="44" rx="14" fill="#E5097F" stroke="#fff" strokeWidth="4" />
        <text y="7" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff" fontFamily="Poppins">L</text>
        <rect x="-62" y="30" width="124" height="26" rx="13" fill="#fff" />
        <text y="48" textAnchor="middle" fontSize="13" fontWeight="600" fill="#3A1450" fontFamily="Poppins">LINK hub</text>
      </g>
      {/* car */}
      <g>
        <animateMotion dur="6s" repeatCount="indefinite" path={route} keyPoints="0;1;1" keyTimes="0;0.7;1" calcMode="linear" />
        <g transform="translate(-30 -26)">
          <rect x="0" y="10" width="60" height="24" rx="10" fill="#fff" />
          <path d="M10 12 L18 0 H42 L52 12Z" fill="#fff" />
          <rect x="20" y="3" width="20" height="8" rx="2" fill="#3A1450" opacity=".6" />
          <rect x="4" y="18" width="26" height="5" rx="2" fill="#E5097F" />
          <circle cx="14" cy="34" r="7" fill="#1f0a2c" stroke="#fff" strokeWidth="2" />
          <circle cx="46" cy="34" r="7" fill="#1f0a2c" stroke="#fff" strokeWidth="2" />
        </g>
      </g>
      {/* scooter rider */}
      <g>
        <animateMotion dur="6s" repeatCount="indefinite" path={scoot} keyPoints="0;0;1" keyTimes="0;0.55;1" calcMode="linear" />
        <g transform="translate(-20 -46)">
          <circle cx="6" cy="44" r="6" fill="#fff" stroke="#E5097F" strokeWidth="3" />
          <circle cx="36" cy="44" r="6" fill="#fff" stroke="#E5097F" strokeWidth="3" />
          <path d="M6 44 H30 L36 12 H42" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="24" cy="6" r="6" fill="#FDEEF6" />
          <path d="M24 12 L22 30 L30 40" stroke="#FDEEF6" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M23 18 L36 14" stroke="#FDEEF6" strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
      <text x="882" y="270" textAnchor="middle" fontSize="14" fontWeight="600" fill="#3A1450" fontFamily="Poppins">Al-Balad</text>
    </svg>
  );
}
