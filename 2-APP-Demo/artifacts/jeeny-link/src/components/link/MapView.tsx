import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import { Layers, Map as MapIcon, RefreshCw, TriangleAlert } from 'lucide-react';
import type { Hub, Journey, Place } from '@/types';
import { places } from '@/data/places';
import { modeMeta } from '@/lib/format';

interface Props {
  journey: Journey | null;
  hubs: Hub[];
  stops: Place[];
  activeIndex?: number;
  progress?: number;
  className?: string;
  compact?: boolean;
}

const lineStyle = (mode: string, active: boolean) => {
  const base = { weight: active ? 7 : 5, opacity: 0.95, lineCap: 'round' as const };
  if (mode === 'car') return { ...base, color: modeMeta.car.color };
  if (mode === 'scooter') return { ...base, color: modeMeta.scooter.color, dashArray: '10 10' };
  return { ...base, color: modeMeta.walking.color, dashArray: '2 9' };
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function FitRoute({ pts }: { pts: [number, number][] }) {
  const map = useMap();
  const key = JSON.stringify(pts);
  useEffect(() => {
    if (pts.length < 2) return;
    // Desktop maps also exist inside hidden responsive containers. Leaflet's
    // flyToBounds can calculate NaN coordinates for a zero-sized viewport.
    const fit = () => {
      const size = map.getSize();
      if (size.x <= 0 || size.y <= 0) return;
      map.stop();
      map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], animate: false, maxZoom: 15 });
    };
    fit();
    map.on('resize', fit);
    return () => { map.off('resize', fit); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/* Drawn fallback map: always rendered behind tiles. */
const allPts = places;
const minLat = Math.min(...allPts.map((p) => p.lat)) - 0.006, maxLat = Math.max(...allPts.map((p) => p.lat)) + 0.006;
const minLng = Math.min(...allPts.map((p) => p.lng)) - 0.008, maxLng = Math.max(...allPts.map((p) => p.lng)) + 0.008;
const proj = (p: { lat: number; lng: number }) => ({ x: ((p.lng - minLng) / (maxLng - minLng)) * 1000, y: ((maxLat - p.lat) / (maxLat - minLat)) * 700 });

function DrawnMap({ journey, hubs, stops, activeIndex = -1, progress = 0 }: Props) {
  const dt = proj({ lat: 31.9517, lng: 35.9387 });
  const segs = journey?.segments ?? [];
  const active = segs[activeIndex];
  const veh = active ? (() => { const a = proj(active.from), b = proj(active.to); return { x: a.x + (b.x - a.x) * progress, y: a.y + (b.y - a.y) * progress }; })() : null;
  return (
    <svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-label="Drawn map of the Amman pilot area">
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#f3d6e6" strokeWidth="1" /></pattern>
        <radialGradient id="jam"><stop offset="0" stopColor="#E5097F" stopOpacity=".22" /><stop offset="1" stopColor="#E5097F" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1000" height="700" fill="#FFF7FB" />
      <rect width="1000" height="700" fill="url(#grid)" />
      <path d="M-20 520 C 200 470, 340 560, 520 500 S 820 430, 1020 470" stroke="#f5e1ec" strokeWidth="26" fill="none" />
      <path d="M80 -20 C 140 200, 260 300, 420 380 S 700 420, 980 620" stroke="#fff" strokeWidth="14" fill="none" />
      <path d="M80 -20 C 140 200, 260 300, 420 380 S 700 420, 980 620" stroke="#ecd3e1" strokeWidth="2" fill="none" />
      <path d="M-20 300 C 300 260, 500 330, 1020 250" stroke="#fff" strokeWidth="10" fill="none" />
      <circle cx={dt.x} cy={dt.y} r="150" fill="url(#jam)" />
      <text x={dt.x} y={dt.y + 120} textAnchor="middle" fontSize="15" fill="#E5097F" fontWeight={600} opacity=".7">congested core</text>
      {segs.map((s, i) => {
        const a = proj(s.from), b = proj(s.to), m = s.recommended.mode;
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={modeMeta[m].color} strokeWidth={i === activeIndex ? 9 : 6} strokeLinecap="round" strokeDasharray={m === 'scooter' ? '14 12' : m === 'walking' ? '2 12' : undefined} className={m === 'scooter' ? 'dash-move' : undefined} />;
      })}
      {hubs.map((h) => { const p = proj(h); return (
        <g key={h.id} transform={`translate(${p.x},${p.y})`}>
          <rect x="-17" y="-17" width="34" height="34" rx="11" fill={h.count === 0 ? '#fff' : journey?.hub?.id === h.id ? '#E5097F' : '#3A1450'} stroke={h.count === 0 ? '#c0392b' : '#fff'} strokeWidth="3" />
          <text y="6" textAnchor="middle" fontSize="16" fontWeight={700} fill={h.count === 0 ? '#c0392b' : '#fff'}>{h.count}</text>
          <text x="24" y="5" fontSize="14" fontWeight={600} fill="#3A1450">{h.name}</text>
        </g>); })}
      {stops.map((s, i) => { const p = proj(s); const dest = i === stops.length - 1; return (
        <g key={s.id + i} transform={`translate(${p.x},${p.y})`}>
          <circle r="11" fill="#fff" stroke={dest ? '#E5097F' : '#3A1450'} strokeWidth="6" />
          <text x="0" y="-20" textAnchor="middle" fontSize="14" fontWeight={700} fill={dest ? '#E5097F' : '#3A1450'}>{s.name}</text>
        </g>); })}
      {veh && <g transform={`translate(${veh.x},${veh.y})`}><circle r="16" fill={active!.recommended.mode === 'car' ? '#3A1450' : '#E5097F'} stroke="#fff" strokeWidth="4" /></g>}
    </svg>
  );
}

export function MapView(props: Props) {
  const { journey, hubs, stops, activeIndex = -1, progress = 0, className = '', compact } = props;
  const [failed, setFailed] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const errors = useRef(0);
  const showTiles = !drawn && !failed;

  const pts = useMemo<[number, number][]>(() => {
    const out: [number, number][] = [];
    journey?.segments.forEach((s) => { out.push([s.from.lat, s.from.lng], [s.to.lat, s.to.lng]); });
    if (!out.length) stops.forEach((s) => out.push([s.lat, s.lng]));
    return out;
  }, [journey, stops]);

  const active = journey?.segments[activeIndex];
  const vehPos: [number, number] | null = active ? [active.from.lat + (active.to.lat - active.from.lat) * progress, active.from.lng + (active.to.lng - active.from.lng) * progress] : null;

  return (
    <div className={`relative overflow-hidden rounded-[28px] bg-[#FFF7FB] ${className}`}>
      <DrawnMap {...props} />
      {showTiles && (
        <MapContainer key={attempt} center={[31.965, 35.9]} zoom={13} zoomControl={!compact} attributionControl className="absolute inset-0 z-0 h-full w-full" scrollWheelZoom={false}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
            eventHandlers={{ tileerror: () => { errors.current += 1; if (errors.current >= 3) setFailed(true); }, tileload: () => { errors.current = 0; } }}
          />
          {journey?.segments.map((s, i) => (
            <Polyline key={`${i}-${s.recommended.mode}`} positions={[[s.from.lat, s.from.lng], [s.to.lat, s.to.lng]]} pathOptions={lineStyle(s.recommended.mode, i === activeIndex)} />
          ))}
          {hubs.map((h) => (
            <Marker key={h.id + h.count + (journey?.hub?.id === h.id)} position={[h.lat, h.lng]} zIndexOffset={-100}
              icon={L.divIcon({ className: '', html: `<div class="jl-hub ${h.count === 0 ? 'empty' : journey?.hub?.id === h.id ? 'on' : ''}"><span>${h.count}</span><b>${esc(h.name)} hub</b></div>` })} />
          ))}
          {stops.map((s, i) => (
            <Marker key={s.id + i} position={[s.lat, s.lng]} zIndexOffset={200}
              icon={L.divIcon({ className: '', html: `<div class="jl-stop ${i === stops.length - 1 ? 'dest' : ''}"><i></i><b>${esc(s.name)}</b></div>` })} />
          ))}
          {vehPos && <Marker position={vehPos} zIndexOffset={500} icon={L.divIcon({ className: '', html: `<div class="jl-veh ${active!.recommended.mode === 'car' ? 'car' : ''}"></div>` })} />}
          <FitRoute pts={pts} />
        </MapContainer>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] flex items-start justify-between gap-2 p-3">
        <div className="pointer-events-auto flex flex-wrap gap-1.5 rounded-2xl bg-white/95 px-3 py-2 text-[11px] font-medium text-[#3A1450] shadow-sm">
          <span className="flex items-center gap-1.5"><i className="h-1 w-5 rounded bg-[#3A1450]" />Car</span>
          <span className="flex items-center gap-1.5"><i className="h-0 w-5 border-t-[3px] border-dashed border-[#E5097F]" />Scooter</span>
          <span className="flex items-center gap-1.5"><i className="h-0 w-5 border-t-[3px] border-dotted border-[#7d6a8a]" />Walk</span>
        </div>
        <button
          onClick={() => { if (failed) { errors.current = 0; setFailed(false); setDrawn(false); setAttempt((a) => a + 1); } else setDrawn((d) => !d); }}
          className="press pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-white/95 px-3 py-2 text-[11px] font-semibold text-[#3A1450] shadow-sm hover:bg-white"
        >
          {failed ? <RefreshCw className="h-3.5 w-3.5" /> : drawn ? <MapIcon className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5" />}
          {failed ? 'Retry street map' : drawn ? 'Street map' : 'Drawn map'}
        </button>
      </div>
      {failed && (
        <div className="absolute inset-x-3 bottom-3 z-[500] flex items-center gap-2 rounded-2xl bg-[#3A1450] px-4 py-3 text-xs text-white shadow-lg">
          <TriangleAlert className="h-4 w-4 shrink-0 text-[#ff8cc6]" />
          Street tiles couldn't load (offline or blocked). You're seeing our drawn map of the pilot area instead.
        </div>
      )}
      {!failed && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#3A1450]/70">Straight-line legs · simulated</div>
      )}
    </div>
  );
}
