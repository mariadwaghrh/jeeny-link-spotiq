import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpDown, Plus, X } from 'lucide-react';
import { useStore } from '@/lib/store';
import { places, scenarios } from '@/data/places';
import type { Preference } from '@/types';
import { SimTag } from '@/lib/format';

const sel = 'w-full appearance-none rounded-2xl bg-[#F6F1F8] px-4 py-3 text-[15px] font-semibold text-[#3A1450] outline-none ring-[#E5097F] focus:ring-2';

export function PlanScreen() {
  const { input, setInput, go } = useStore();
  const [adding, setAdding] = useState('');
  const set = (p: Partial<typeof input>) => setInput({ ...input, ...p });
  const used = new Set([input.origin, input.destination, ...input.stops]);
  const avail = places.filter((p) => !used.has(p.id));
  const move = (i: number, d: number) => { const s = [...input.stops]; const j = i + d; if (j < 0 || j >= s.length) return; [s[i], s[j]] = [s[j]!, s[i]!]; set({ stops: s }); };
  const same = input.origin === input.destination;

  return (
    <div className="space-y-5 px-4 pb-28">
      <div className="rise flex items-center gap-3">
        <button onClick={() => go('home')} aria-label="Back" className="press grid h-10 w-10 place-items-center rounded-full bg-[#F6F1F8]"><ArrowLeft className="h-5 w-5 text-[#3A1450]" /></button>
        <div><p className="text-[11px] font-semibold uppercase tracking-wider text-[#E5097F]">LINK · Plan</p><h2 className="text-xl font-bold text-[#3A1450]">Build your journey</h2></div>
      </div>

      <div className="rise flex flex-wrap gap-2" style={{ animationDelay: '50ms' }}>
        <span className="self-center text-xs font-medium text-muted-foreground">Load demo scenario:</span>
        {scenarios.map((s) => (
          <button key={s.name} onClick={() => setInput(s.input)} className="press rounded-full border border-[#E5097F]/30 px-3 py-1.5 text-xs font-semibold text-[#E5097F] hover:bg-[#FDEEF6]">{s.name}</button>
        ))}
      </div>

      <div className="rise relative space-y-2 rounded-[26px] border border-[#3A1450]/10 p-3" style={{ animationDelay: '100ms' }}>
        <label className="block"><span className="ml-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">From</span>
          <select className={sel} value={input.origin} onChange={(e) => set({ origin: e.target.value, stops: input.stops.filter((s) => s !== e.target.value) })}>
            {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
        {input.stops.map((id, i) => (
          <div key={id} className="rise flex items-center gap-1.5 rounded-2xl bg-[#FDEEF6] px-3 py-2">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[11px] font-bold text-[#E5097F]">{i + 1}</span>
            <span className="flex-1 text-sm font-semibold text-[#3A1450]">{places.find((p) => p.id === id)?.name}</span>
            <button aria-label="Move stop up" disabled={i === 0} onClick={() => move(i, -1)} className="press grid h-8 w-8 place-items-center rounded-full hover:bg-white disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
            <button aria-label="Move stop down" disabled={i === input.stops.length - 1} onClick={() => move(i, 1)} className="press grid h-8 w-8 place-items-center rounded-full hover:bg-white disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
            <button aria-label="Remove stop" onClick={() => set({ stops: input.stops.filter((s) => s !== id) })} className="press grid h-8 w-8 place-items-center rounded-full hover:bg-white"><X className="h-4 w-4 text-[#E5097F]" /></button>
          </div>
        ))}
        <label className="block"><span className="ml-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Main destination</span>
          <select className={sel} value={input.destination} onChange={(e) => set({ destination: e.target.value, stops: input.stops.filter((s) => s !== e.target.value) })}>
            {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
        <button aria-label="Swap from and destination" onClick={() => set({ origin: input.destination, destination: input.origin })} className="press absolute right-6 top-[54px] grid h-9 w-9 place-items-center rounded-full border bg-white shadow-sm"><ArrowUpDown className="h-4 w-4 text-[#E5097F]" /></button>
      </div>

      <div className="rise rounded-[26px] border border-dashed border-[#3A1450]/15 p-3" style={{ animationDelay: '150ms' }}>
        <p className="mb-2 ml-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Extra nearby stops ({input.stops.length}/3)</p>
        <div className="flex gap-2">
          <select className={sel} value={adding} onChange={(e) => setAdding(e.target.value)} disabled={input.stops.length >= 3}>
            <option value="">{input.stops.length >= 3 ? 'Max 3 stops' : 'Choose a stop'}</option>
            {avail.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button disabled={!adding || input.stops.length >= 3} onClick={() => { set({ stops: [...input.stops, adding] }); setAdding(''); }} className="press flex shrink-0 items-center gap-1 rounded-2xl bg-[#3A1450] px-4 text-sm font-semibold text-white disabled:opacity-30"><Plus className="h-4 w-4" />Add</button>
        </div>
        <p className="ml-1 mt-2 text-[11px] text-muted-foreground">Stops are visited in order before the main destination.</p>
      </div>

      <div className="rise grid grid-cols-2 gap-2" style={{ animationDelay: '200ms' }}>
        <label><span className="ml-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Leave at</span>
          <input type="time" className={sel} value={input.time} onChange={(e) => e.target.value && set({ time: e.target.value })} /></label>
        <label><span className="ml-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Preference</span>
          <select className={sel} value={input.preference} onChange={(e) => set({ preference: e.target.value as Preference })}>
            <option value="balanced">Balanced</option><option value="fastest">Fastest</option><option value="cheapest">Cheapest</option>
          </select></label>
      </div>

      {same && <p className="rounded-2xl bg-[#FDEEF6] p-3 text-sm text-[#E5097F]">Origin and destination are the same. Pick a different destination.</p>}
      <button disabled={same} onClick={() => go('options')} className="press flex w-full items-center justify-center gap-2 rounded-[22px] bg-[#E5097F] py-4 text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(229,9,127,.7)] disabled:opacity-40">See journey options <ArrowRight className="h-4 w-4" /></button>
      <SimTag />
    </div>
  );
}
