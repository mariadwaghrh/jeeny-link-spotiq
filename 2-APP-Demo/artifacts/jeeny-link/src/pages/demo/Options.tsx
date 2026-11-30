import { useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronDown, CloudRain, Map as MapIcon, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { RAIN_LINE, useStore, type Choice } from '@/lib/store';
import { getPlace } from '@/data/places';
import type { Journey } from '@/types';
import { SimTag, fmtJod, fmtMin, modeMeta, placeName } from '@/lib/format';
import { ModeChain, ProbabilityNote, WhyPanel } from '@/components/link/JourneyCard';
import { MapView } from '@/components/link/MapView';

function OptionCard({ j, kind, selected, onSelect }: { j: Journey; kind: Choice; selected: boolean; onSelect: () => void }) {
  const [why, setWhy] = useState(false);
  const link = kind === 'link';
  const hasScooter = !!j.hub;
  return (
    <div className={`rounded-[26px] border-2 p-4 transition-all ${selected ? 'border-[#E5097F] bg-white shadow-[0_18px_40px_-24px_rgba(229,9,127,.6)]' : 'border-[#3A1450]/10 bg-white'}`}>
      <button onClick={onSelect} className="press w-full text-left" aria-pressed={selected}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[17px] font-bold ${link ? 'text-[#E5097F]' : 'text-[#3A1450]'}`}>{link ? (hasScooter ? 'Jeeny LINK' : j.kind === 'direct' ? 'LINK · car mode' : 'LINK · walking') : 'Direct Jeeny car'}</span>
              {link && hasScooter && j.saved > 0 && <span className="rounded-full bg-[#FDEEF6] px-2 py-0.5 text-[10px] font-bold text-[#E5097F]">{j.saved} min faster</span>}
            </div>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{link && j.hub ? `${j.segments[0]?.recommended.mode === 'car' ? 'Car' : 'Walk'} to ${j.hub.name} hub, then scooter` : j.kind === 'direct' ? 'Door to door by car' : 'Nearby stops, connected on foot'}</p>
          </div>
          <CheckCircle2 className={`h-6 w-6 shrink-0 transition-all ${selected ? 'scale-100 text-[#E5097F]' : 'scale-75 text-[#3A1450]/15'}`} />
        </div>
        <div className="mt-3 flex items-end gap-5">
          <div><p className="text-[30px] font-bold leading-none text-[#3A1450]">{j.time}<span className="text-sm font-semibold"> min</span></p></div>
          <div><p className="text-lg font-semibold leading-none text-[#3A1450]">{fmtJod(j.cost)}</p><p className="text-[10px] text-muted-foreground">est. fare</p></div>
          {link && hasScooter && <div><p className="text-lg font-semibold leading-none text-[#E5097F]">{j.probability}%</p><p className="flex items-center gap-1 text-[10px] text-muted-foreground">scooter waiting <ProbabilityNote p={j.probability} /></p></div>}
        </div>
        <div className="mt-3"><ModeChain journey={j} /></div>
        {link && <p className="mt-2 text-[12px] text-[#3A1450]/75">{j.reason}</p>}
      </button>
      <button onClick={() => setWhy((w) => !w)} className="mt-3 flex items-center gap-1 text-[12px] font-semibold text-[#E5097F]">Why? <ChevronDown className={`h-3.5 w-3.5 transition-transform ${why ? 'rotate-180' : ''}`} /></button>
      {why && <div className="rise mt-2"><WhyPanel journey={j} /></div>}
    </div>
  );
}

export function OptionsScreen() {
  const { plan, choice, setChoice, go, input, rain, replanNote, hubs, book, setOpsOpen } = useStore();
  const [showMap, setShowMap] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const chosen = choice === 'link' ? plan.link : plan.direct;
  const stops = [input.origin, ...input.stops, input.destination].map(getPlace);
  const noScooters = !rain && !plan.link.hub && plan.link.kind === 'direct';

  return (
    <div className="space-y-4 px-4 pb-28">
      <div className="rise flex items-center gap-3">
        <button onClick={() => go('plan')} aria-label="Back to plan" className="press grid h-10 w-10 place-items-center rounded-full bg-[#F6F1F8]"><ArrowLeft className="h-5 w-5 text-[#3A1450]" /></button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E5097F]">Options · {input.time}</p>
          <h2 className="truncate text-lg font-bold text-[#3A1450]">{placeName(input.origin)} → {placeName(input.destination)}</h2>
          {input.stops.length > 0 && <p className="truncate text-xs text-muted-foreground">via {input.stops.map(placeName).join(', ')}</p>}
        </div>
        <button onClick={() => go('plan')} aria-label="Edit plan" className="press grid h-10 w-10 place-items-center rounded-full bg-[#F6F1F8]"><SlidersHorizontal className="h-4 w-4 text-[#3A1450]" /></button>
      </div>

      {replanNote && !rain && (
        <div key={replanNote} role="status" className="rise flex gap-3 rounded-[22px] bg-[#3A1450] p-4 text-white">
          <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-[#ff8cc6]" />
          <div><p className="text-sm font-semibold leading-snug">{replanNote}</p>{plan.link.hub && <p className="mt-1 text-xs text-white/70">New estimate ≈ {plan.link.time} min · {fmtJod(plan.link.cost)}</p>}</div>
        </div>
      )}
      {rain && (
        <div role="status" className="rise flex gap-3 rounded-[22px] bg-[#3A1450] p-4 text-white">
          <CloudRain className="mt-0.5 h-5 w-5 shrink-0 text-[#ff8cc6]" />
          <div><p className="text-sm font-semibold">{RAIN_LINE}</p><p className="mt-1 text-xs text-white/70">Rain makes scooters unsafe, so LINK recommends the direct car.</p></div>
        </div>
      )}
      {noScooters && <div className="rise rounded-[22px] bg-[#FDEEF6] p-4 text-sm text-[#3A1450]">No hub has scooters right now. Continue with a direct Jeeny car. <button onClick={() => setOpsOpen(true)} className="font-semibold text-[#E5097F] underline">Open ops</button></div>}

      <div className="space-y-3">
        <OptionCard j={plan.link} kind="link" selected={choice === 'link'} onSelect={() => setChoice('link')} />
        <OptionCard j={plan.direct} kind="direct" selected={choice === 'direct'} onSelect={() => setChoice('direct')} />
      </div>

      <button onClick={() => setShowMap((s) => !s)} className="press flex w-full items-center justify-center gap-2 rounded-[22px] border border-[#3A1450]/15 py-3 text-sm font-semibold text-[#3A1450] hover:bg-[#FDEEF6]">
        <MapIcon className="h-4 w-4 text-[#E5097F]" />{showMap ? 'Hide map' : 'View route on map'}
      </button>
      {showMap && <div className="rise"><MapView journey={chosen} hubs={hubs} stops={stops} className="h-[340px]" compact /></div>}

      <div className="sticky bottom-3 z-20">
        <button onClick={() => setConfirm(true)} className="press flex w-full items-center justify-between rounded-[22px] bg-[#E5097F] px-5 py-4 text-white shadow-[0_14px_30px_-12px_rgba(229,9,127,.8)]">
          <span className="text-[15px] font-semibold">Review & book</span>
          <span className="text-sm font-semibold">{fmtMin(chosen.time)} · {fmtJod(chosen.cost)}</span>
        </button>
      </div>
      <SimTag />

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="rounded-[32px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#3A1450]">Confirm your {chosen.kind === 'link' ? 'LINK' : 'Jeeny car'} trip?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm">
                <div className="space-y-1.5 rounded-2xl bg-[#FDEEF6] p-3">
                  {chosen.segments.map((s, i) => { const m = modeMeta[s.recommended.mode]; return (
                    <div key={i} className="flex items-center gap-2 text-[#3A1450]"><m.Icon className="h-4 w-4 text-[#E5097F]" /><span className="flex-1">{s.from.name} → {s.to.name}</span><span className="font-mono text-xs">{s.recommended.time}m</span></div>); })}
                </div>
                <div className="flex justify-between font-semibold text-[#3A1450]"><span>Estimated total</span><span>{fmtMin(chosen.time)} · {fmtJod(chosen.cost)}</span></div>
                {chosen.hub && <p>We'll hold a scooter at {chosen.hub.name} hub for 15 minutes and return it at {chosen.returnHub?.name ?? chosen.hub.name} hub.</p>}
                <p className="text-xs">Simulated booking. No payment is taken and no real car or scooter is dispatched.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl">Not yet</AlertDialogCancel>
            <AlertDialogAction className="rounded-2xl bg-[#E5097F] hover:bg-[#c90770]" onClick={book}>Confirm & book</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
