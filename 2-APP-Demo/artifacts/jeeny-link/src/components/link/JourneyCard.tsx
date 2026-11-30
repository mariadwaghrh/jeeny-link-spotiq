import { useState } from 'react';
import { ChevronDown, Info, ShieldCheck } from 'lucide-react';
import type { Journey, Segment } from '@/types';
import { weights } from '@/engine/config';
import { fmtJod, fmtMin, modeMeta } from '@/lib/format';

export function ModeChain({ journey }: { journey: Journey }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {journey.segments.map((s, i) => {
        const m = modeMeta[s.recommended.mode];
        return (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && <span className="h-px w-2 bg-[#3A1450]/25" />}
            <span className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${m.chip}`}><m.Icon className="h-3.5 w-3.5" />{s.recommended.time}m</span>
          </span>
        );
      })}
    </div>
  );
}

function SegmentRow({ s, i }: { s: Segment; i: number }) {
  const [open, setOpen] = useState(false);
  const r = s.recommended, m = modeMeta[r.mode], alt = s.alternative ? modeMeta[s.alternative.mode] : null;
  const isReturn = r.mode === 'scooter' && s.to.id && /hub|abdali|first-circle|lweibdeh|ras-al-ain/.test(s.to.id) && i > 0;
  return (
    <div className="rounded-2xl border border-[#3A1450]/10 bg-white">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="press flex w-full items-start gap-3 p-3 text-left">
        <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${m.chip}`}><m.Icon className="h-4 w-4" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold text-[#3A1450]">{m.label}: {s.from.name} → {s.to.name}{isReturn ? ' (hub return)' : ''}</span>
          <span className="block text-[11px] text-muted-foreground">{fmtMin(r.time)} · {fmtJod(r.cost)} · {s.distance.toFixed(1)} km · score {r.score.toFixed(1)}</span>
          <span className="mt-1 block text-[12px] leading-snug text-[#3A1450]/80">{r.reason}</span>
          {alt && s.alternative && <span className="mt-1 block text-[11px] text-muted-foreground">Alternative: {alt.label} · {fmtMin(s.alternative.time)} · {fmtJod(s.alternative.cost)} · score {s.alternative.score.toFixed(1)}</span>}
        </span>
        <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-[#E5097F] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="rise border-t border-dashed border-[#3A1450]/10 px-3 pb-3 pt-2">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#E5097F]">Score details · factor × weight</p>
          <div className="space-y-1.5">
            {(Object.keys(weights) as (keyof typeof weights)[]).map((k) => {
              const f = r.factors[k];
              return (
                <div key={k} className="grid grid-cols-[84px_1fr_88px] items-center gap-2 text-[11px]">
                  <span className="capitalize text-[#3A1450]">{k}</span>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#FDEEF6]"><div className="h-full rounded-full bg-[#E5097F] transition-all" style={{ width: `${Math.min(100, f)}%` }} /></div>
                  <span className="text-right font-mono text-[10px] text-muted-foreground">{f.toFixed(0)} × {weights[k]} = {(f * weights[k]).toFixed(1)}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2 rounded-xl bg-[#FDEEF6] p-2 text-[11px] text-[#3A1450]/80">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#E5097F]" />
            Hard constraints apply before scoring: no scooter from an empty hub or in rain, and walking wins segments under 0.4 km. Car-to-hub and scooter-return legs are fixed by design. The default 8:00 commute uses calibrated illustrative estimates, not live road routing.
          </div>
        </div>
      )}
    </div>
  );
}

export function WhyPanel({ journey }: { journey: Journey }) {
  return (
    <div className="space-y-2">
      {journey.segments.map((s, i) => <SegmentRow key={i} s={s} i={i} />)}
    </div>
  );
}

export function ProbabilityNote({ p }: { p: number }) {
  return (
    <span className="group relative inline-flex items-center gap-1">
      <Info className="h-3 w-3" />
      <span className="pointer-events-none absolute bottom-full right-0 z-20 mb-1 w-56 rounded-xl bg-[#3A1450] p-2 text-[10px] font-normal leading-snug text-white opacity-0 transition-opacity group-hover:opacity-100">
        {p}% is illustrative: derived from current hub stock against the simulated forecast. It is not a calibrated probability.
      </span>
    </span>
  );
}
