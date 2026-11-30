import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Pause, Play, SkipForward, X } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useStore } from '@/lib/store';
import { getPlace } from '@/data/places';
import { fmtJod, modeMeta } from '@/lib/format';
import { MapView } from '@/components/link/MapView';

export const STAGE_MS = 5000;

export function useTripProgress() {
  const { booking, advance } = useStore();
  const [t, setT] = useState(0);
  const [auto, setAuto] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [now, setNow] = useState(Date.now());
  const advRef = useRef(advance); advRef.current = advance;
  const stage = booking?.stage ?? 0;
  const total = booking?.journey.segments.length ?? 0;
  useEffect(() => { setT(0); setBlocked(false); }, [stage]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  useEffect(() => {
    if (!auto || stage >= total || blocked) return;
    const id = setInterval(() => setT((x) => Math.min(1, x + 120 / STAGE_MS)), 120);
    return () => clearInterval(id);
  }, [auto, stage, total, blocked]);
  useEffect(() => { if (t >= 1 && stage < total && !blocked) { if (!advRef.current()) setBlocked(true); } }, [t, stage, total, blocked]);
  // Unblock after re-reserve
  useEffect(() => { if (booking && booking.expiresAt > Date.now()) setBlocked(false); }, [booking?.expiresAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => { setT(0); if (!advRef.current()) setBlocked(true); };
  return { t, auto, setAuto, blocked, next, now };
}

export function LiveScreen({ prog }: { prog: ReturnType<typeof useTripProgress> }) {
  const { booking, cancelBooking, rereserve, finishTrip, go, hubs, rain } = useStore();
  const [cancel, setCancel] = useState(false);
  const { t, auto, setAuto, blocked, next, now } = prog;
  const done = !!booking && booking.stage >= booking.journey.segments.length;
  const finishRef = useRef(finishTrip); finishRef.current = finishTrip;
  useEffect(() => { if (!done) return; const id = setTimeout(() => finishRef.current(), 2200); return () => clearTimeout(id); }, [done]);

  if (!booking) return (
    <div className="px-4 py-16 text-center"><p className="font-semibold text-[#3A1450]">No active trip.</p><button onClick={() => go('plan')} className="press mt-4 rounded-2xl bg-[#E5097F] px-5 py-3 text-sm font-semibold text-white">Plan a trip</button></div>
  );
  const j = booking.journey;
  const left = Math.max(0, booking.expiresAt - now);
  const expired = left === 0 && !booking.unlocked;
  const mm = String(Math.floor(left / 60000)).padStart(2, '0'), ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
  const overall = Math.min(1, (booking.stage + (done ? 0 : t)) / j.segments.length);
  const stops = [booking.input.origin, ...booking.input.stops, booking.input.destination].map(getPlace);
  const cur = j.segments[booking.stage];

  return (
    <div className="space-y-4 px-4 pb-28">
      <div className="rise">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E5097F]">{done ? 'Arrived' : 'Trip in progress'} · simulated</p>
        <h2 className="text-xl font-bold text-[#3A1450]">{done ? `You're at ${j.segments.at(-1)!.to.name}` : cur ? `${modeMeta[cur.recommended.mode].label} to ${cur.to.name}` : ''}</h2>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#FDEEF6]"><div className="h-full origin-left rounded-full bg-gradient-to-r from-[#3A1450] to-[#E5097F] transition-transform duration-150" style={{ transform: `scaleX(${overall})` }} /></div>
      </div>
      {rain && j.hub && <div role="status" className="rounded-2xl bg-[#FDEEF6] p-4 text-sm text-[#3A1450]">
        Rain makes scooters unsafe. Scooter progression is paused.
        <button onClick={cancelBooking} className="mt-2 block font-semibold text-[#E5097F] underline">Re-plan with a Jeeny car</button>
      </div>}

      {j.hub && (
        <div className={`rise rounded-[26px] p-4 ${expired ? 'bg-[#fff1ec] ring-1 ring-[#c0392b]/40' : 'bg-[#3A1450] text-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-[11px] font-semibold uppercase tracking-wider ${expired ? 'text-[#c0392b]' : 'text-[#ff8cc6]'}`}>Scooter at {j.hub.name} hub</p>
              <p className="mt-1 font-mono text-3xl font-semibold tracking-widest">{booking.code}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] opacity-70">{booking.unlocked ? 'Status' : 'Hold ends in'}</p>
              <p className="font-mono text-2xl font-semibold">{booking.unlocked ? 'Unlocked' : `${mm}:${ss}`}</p>
            </div>
          </div>
          {!booking.unlocked && !expired && <p className="mt-2 text-[11px] text-white/60">Real 15-minute hold. Show this code at the hub to unlock.</p>}
          {expired && (
            <div className="mt-3 space-y-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#c0392b]"><AlertTriangle className="h-4 w-4" />Your scooter hold expired. The scooter leg is paused.</p>
              <div className="flex gap-2">
                <button onClick={rereserve} className="press flex-1 rounded-2xl bg-[#E5097F] py-2.5 text-sm font-semibold text-white">Hold a new scooter</button>
                <button onClick={() => cancelBooking()} className="press flex-1 rounded-2xl border border-[#3A1450]/20 py-2.5 text-sm font-semibold text-[#3A1450]">Re-plan trip</button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="lg:hidden"><MapView journey={j} hubs={hubs} stops={stops} activeIndex={done ? -1 : booking.stage} progress={t} className="h-[260px]" compact /></div>

      <ol className="relative space-y-1">
        {j.segments.map((s, i) => {
          const m = modeMeta[s.recommended.mode];
          const state = i < booking.stage ? 'done' : i === booking.stage ? 'now' : 'next';
          return (
            <li key={i} className={`flex items-center gap-3 rounded-2xl p-2.5 transition-colors ${state === 'now' ? 'bg-[#FDEEF6]' : ''}`}>
              <span className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full ${state === 'done' ? 'bg-[#3A1450] text-white' : state === 'now' ? m.chip : 'bg-[#F6F1F8] text-[#3A1450]/40'}`}>
                {state === 'now' && <span className="pulse-ring absolute inset-0 rounded-full bg-[#E5097F]/40" />}
                {state === 'done' ? <Check className="h-4 w-4" /> : <m.Icon className="relative h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-[13px] font-semibold ${state === 'next' ? 'text-[#3A1450]/50' : 'text-[#3A1450]'}`}>{m.label} → {s.to.name}</p>
                <p className="text-[11px] text-muted-foreground">{s.recommended.time} min · {fmtJod(s.recommended.cost)}</p>
              </div>
            </li>
          );
        })}
        <li className={`flex items-center gap-3 rounded-2xl p-2.5 ${done ? 'bg-[#FDEEF6]' : ''}`}>
          <span className={`grid h-9 w-9 place-items-center rounded-full ${done ? 'bg-[#E5097F] text-white' : 'bg-[#F6F1F8] text-[#3A1450]/40'}`}><Check className="h-4 w-4" /></span>
          <p className={`text-[13px] font-semibold ${done ? 'text-[#E5097F]' : 'text-[#3A1450]/50'}`}>Arrival</p>
        </li>
      </ol>

      {done ? (
        <button onClick={finishTrip} className="press w-full rounded-[22px] bg-[#E5097F] py-4 text-[15px] font-semibold text-white">View trip summary</button>
      ) : (
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <button onClick={() => setAuto(!auto)} disabled={blocked || expired} className="press flex items-center justify-center gap-2 rounded-[20px] border border-[#3A1450]/15 py-3 text-sm font-semibold text-[#3A1450] disabled:opacity-40">{auto ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{auto ? 'Pause' : 'Auto play'}</button>
          <button onClick={next} disabled={blocked && expired} className="press flex items-center justify-center gap-2 rounded-[20px] bg-[#3A1450] py-3 text-sm font-semibold text-white disabled:opacity-40"><SkipForward className="h-4 w-4" />Next step</button>
          <button onClick={() => setCancel(true)} aria-label="Cancel trip" className="press grid w-12 place-items-center rounded-[20px] border border-[#3A1450]/15"><X className="h-4 w-4 text-[#3A1450]" /></button>
        </div>
      )}
      <p className="text-center text-[11px] text-muted-foreground">Trip details are a snapshot from booking time. Fleet changes won't alter this trip.</p>

      <AlertDialog open={cancel} onOpenChange={setCancel}>
        <AlertDialogContent className="rounded-[32px]">
          <AlertDialogHeader><AlertDialogTitle>Cancel this trip?</AlertDialogTitle><AlertDialogDescription>Your scooter hold is released. Nothing is charged in this prototype.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-2xl">Keep trip</AlertDialogCancel><AlertDialogAction className="rounded-2xl bg-[#E5097F]" onClick={cancelBooking}>Cancel trip</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
