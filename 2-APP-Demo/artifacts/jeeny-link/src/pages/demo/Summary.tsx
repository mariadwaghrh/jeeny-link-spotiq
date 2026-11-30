import { Link } from 'wouter';
import { MapPin, Presentation, RotateCcw } from 'lucide-react';
import { useStore } from '@/lib/store';
import { SimTag, fmtJod, modeMeta, placeName } from '@/lib/format';
import type { Mode } from '@/types';

export function SummaryScreen() {
  const { booking, go } = useStore();
  if (!booking) return <div className="px-4 py-16 text-center"><p className="font-semibold text-[#3A1450]">No finished trip yet.</p><button onClick={() => go('home')} className="press mt-4 rounded-2xl bg-[#E5097F] px-5 py-3 text-sm font-semibold text-white">Back home</button></div>;
  const j = booking.journey, d = booking.direct;
  const saved = d.time - j.time;
  const modes = Array.from(new Set(j.segments.map((s) => s.recommended.mode))) as Mode[];
  const byMode = modes.map((m) => ({ m, min: j.segments.filter((s) => s.recommended.mode === m).reduce((a, s) => a + s.recommended.time, 0) }));
  const stopIds = [booking.input.origin, ...booking.input.stops, booking.input.destination];
  return (
    <div className="space-y-4 px-4 pb-28">
      <div className="rise rounded-[30px] bg-[#3A1450] p-6 text-white">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#ff8cc6]">Trip complete · {booking.code}</p>
        <h2 className="mt-1 text-2xl font-bold">You made it to {placeName(booking.input.destination)}.</h2>
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div><p className="text-2xl font-bold">{j.time}<span className="text-sm"> min</span></p><p className="text-[11px] text-white/60">time</p></div>
          <div><p className="text-2xl font-bold">{j.distance.toFixed(1)}<span className="text-sm"> km</span></p><p className="text-[11px] text-white/60">distance</p></div>
          <div><p className="text-2xl font-bold">{j.cost.toFixed(2)}</p><p className="text-[11px] text-white/60">JOD est.</p></div>
        </div>
      </div>
      <div className="rise rounded-[26px] bg-[#FDEEF6] p-5" style={{ animationDelay: '80ms' }}>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#E5097F]">Time saved vs car only · estimate</p>
        <p className="mt-1 text-4xl font-bold text-[#3A1450]">{saved > 0 ? `${saved} min` : saved < 0 ? `${Math.abs(saved)} min longer` : 'Same as car'}</p>
        <p className="text-sm text-[#3A1450]/70">Car only would be ≈ {d.time} min · {fmtJod(d.cost)}. Estimates from simulated data, not live traffic.</p>
      </div>
      <div className="rise rounded-[26px] border border-[#3A1450]/10 p-5" style={{ animationDelay: '140ms' }}>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Modes used</p>
        <div className="space-y-2">
          {byMode.map(({ m, min }) => { const mm = modeMeta[m]; return (
            <div key={m} className="flex items-center gap-3"><span className={`grid h-8 w-8 place-items-center rounded-xl ${mm.chip}`}><mm.Icon className="h-4 w-4" /></span><span className="flex-1 text-sm font-semibold text-[#3A1450]">{mm.label}</span><span className="font-mono text-sm">{min} min</span></div>); })}
        </div>
        {j.returnHub && <p className="mt-3 text-[12px] text-muted-foreground">Scooter returned at {j.returnHub.name} hub (approved hub).</p>}
      </div>
      <div className="rise rounded-[26px] border border-[#3A1450]/10 p-5" style={{ animationDelay: '200ms' }}>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Stops</p>
        {stopIds.map((id, i) => <p key={id + i} className="flex items-center gap-2 py-1 text-sm text-[#3A1450]"><MapPin className="h-4 w-4 text-[#E5097F]" />{placeName(id)}</p>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => go('home')} className="press flex items-center justify-center gap-2 rounded-[20px] bg-[#E5097F] py-3.5 text-sm font-semibold text-white"><RotateCcw className="h-4 w-4" />New trip</button>
        <Link href="/pitch" className="press flex items-center justify-center gap-2 rounded-[20px] border border-[#3A1450]/15 py-3.5 text-sm font-semibold text-[#3A1450]"><Presentation className="h-4 w-4" />See the pitch</Link>
      </div>
      <SimTag />
    </div>
  );
}
