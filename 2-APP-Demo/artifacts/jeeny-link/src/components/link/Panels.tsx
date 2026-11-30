import { Link } from 'wouter';
import { Bell, BrainCircuit, CloudRain, Home, Menu, Minus, Plus, Presentation, RotateCcw, SlidersHorizontal, Timer, Trash2 } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { JeenyMark, SimTag } from '@/lib/format';
import { availability } from '@/engine/recommend';
import { weights } from '@/engine/config';

export function AppHeader() {
  const { go, unread, notices, markRead, clearNotices, setOpsOpen, setAiOpen, resetDemo } = useStore();
  const [menu, setMenu] = useState(false);
  const item = 'press flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-medium text-[#3A1450] hover:bg-[#FDEEF6]';
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-white/90 px-4 py-3 backdrop-blur">
      <button aria-label="Open menu" onClick={() => setMenu(true)} className="press grid h-10 w-10 place-items-center rounded-full hover:bg-[#FDEEF6]"><Menu className="h-5 w-5 text-[#3A1450]" /></button>
      <button onClick={() => go('home')} aria-label="Jeeny home" className="press text-2xl"><JeenyMark /></button>
      <Popover onOpenChange={(o) => o && markRead()}>
        <PopoverTrigger asChild>
          <button aria-label="Notifications" className="press relative grid h-10 w-10 place-items-center rounded-full hover:bg-[#FDEEF6]">
            <Bell className="h-5 w-5 text-[#3A1450]" />
            {unread > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#E5097F] px-1 text-[9px] font-bold text-white">{unread}</span>}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 rounded-3xl p-0">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-sm font-semibold text-[#3A1450]">Trip updates</p>
            {notices.length > 0 && <button onClick={clearNotices} className="flex items-center gap-1 text-xs text-[#E5097F] hover:underline"><Trash2 className="h-3 w-3" />Clear</button>}
          </div>
          <div className="max-h-80 overflow-auto p-2">
            {notices.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                <Bell className="mx-auto mb-2 h-6 w-6 text-[#E5097F]/40" />
                Quiet for now. Re-plans, rain alerts and bookings show up here.
              </div>
            ) : notices.map((n) => (
              <div key={n.id} className="rounded-2xl px-3 py-2.5 hover:bg-[#FDEEF6]">
                <p className="text-[13px] leading-snug text-[#3A1450]">{n.text}</p>
                <p className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">{n.tone} · {new Date(n.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="w-[300px] rounded-r-[32px] border-0 p-5">
          <SheetHeader className="text-left">
            <SheetTitle className="text-3xl"><JeenyMark /></SheetTitle>
            <SheetDescription>Prototype of Jeeny LINK · Hackathon demo</SheetDescription>
          </SheetHeader>
          <nav className="mt-6 space-y-1">
            <button className={item} onClick={() => { go('home'); setMenu(false); }}><Home className="h-4 w-4 text-[#E5097F]" />Home</button>
            <button className={item} onClick={() => { go('plan'); setMenu(false); }}><SlidersHorizontal className="h-4 w-4 text-[#E5097F]" />Plan a LINK trip</button>
            <button className={item} onClick={() => { setOpsOpen(true); setMenu(false); }}><CloudRain className="h-4 w-4 text-[#E5097F]" />Jeeny ops panel</button>
            <button className={item} onClick={() => { setAiOpen(true); setMenu(false); }}><BrainCircuit className="h-4 w-4 text-[#E5097F]" />About SPOTIQ</button>
            <Link href="/pitch" className={item}><Presentation className="h-4 w-4 text-[#E5097F]" />Pitch deck</Link>
            <button className={item} onClick={() => { resetDemo(); setMenu(false); }}><RotateCcw className="h-4 w-4 text-[#E5097F]" />Reset demo</button>
          </nav>
          <p className="absolute inset-x-5 bottom-6 text-xs leading-relaxed text-muted-foreground">Jeeny LINK is the product. SPOTIQ is the intelligence behind it. This web demo is the prototype that proves it.</p>
        </SheetContent>
      </Sheet>
    </header>
  );
}

export function OpsDrawer() {
  const { opsOpen, setOpsOpen, hubs, setHubCount, resetFleet, rain, setRain, booking, expireNow, plan } = useStore();
  return (
    <Sheet open={opsOpen} onOpenChange={setOpsOpen}>
      <SheetContent side="right" className="w-full overflow-y-auto border-0 bg-[#1e0a2b] p-0 text-white sm:max-w-[400px]">
        <div className="p-6">
          <SheetHeader className="text-left">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ff8cc6]">Internal · not rider-facing</p>
            <SheetTitle className="text-2xl text-white">Jeeny ops</SheetTitle>
            <SheetDescription className="text-white/60">Change hub stock or weather. The rider's plan re-computes instantly. Confirmed trips keep their snapshot.</SheetDescription>
          </SheetHeader>
          <div className="mt-6 space-y-3">
            {hubs.map((h) => {
              const using = plan.link.hub?.id === h.id;
              return (
                <div key={h.id} className={`rounded-3xl p-4 transition-colors ${h.count === 0 ? 'bg-[#c0392b]/20 ring-1 ring-[#ff6b5b]/50' : using ? 'bg-[#E5097F]/20 ring-1 ring-[#E5097F]' : 'bg-white/5'}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{h.name} hub {using && <span className="ml-1 rounded-full bg-[#E5097F] px-2 py-0.5 text-[9px] uppercase">in plan</span>}</p>
                      <p className="text-[11px] text-white/55">Forecast next hr: {h.forecast.pred} req (80% range {h.forecast.low}–{h.forecast.high}) · avail. {availability(h)}%</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button aria-label={`Remove scooter at ${h.name}`} onClick={() => setHubCount(h.id, h.count - 1)} className="press grid h-10 w-10 place-items-center rounded-2xl bg-white/10 hover:bg-white/20"><Minus className="h-4 w-4" /></button>
                    <input type="number" min={0} max={99} inputMode="numeric" aria-label={`${h.name} scooter count`} value={h.count}
                      onChange={(e) => setHubCount(h.id, e.target.value === '' ? 0 : Number(e.target.value))}
                      className="h-10 w-20 rounded-2xl border border-white/15 bg-white/5 text-center font-mono text-lg font-semibold outline-none focus:border-[#E5097F]" />
                    <button aria-label={`Add scooter at ${h.name}`} onClick={() => setHubCount(h.id, h.count + 1)} className="press grid h-10 w-10 place-items-center rounded-2xl bg-white/10 hover:bg-white/20"><Plus className="h-4 w-4" /></button>
                    <button onClick={() => setHubCount(h.id, 0)} className="press ml-auto rounded-2xl px-3 py-2 text-xs font-semibold text-[#ff8cc6] hover:bg-white/10">Set 0</button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-3xl bg-white/5 p-4">
            <div className="flex items-center gap-3"><CloudRain className="h-5 w-5 text-[#ff8cc6]" /><div><p className="font-semibold">Rain</p><p className="text-[11px] text-white/55">Scooters unsafe, LINK becomes a car</p></div></div>
            <Switch checked={rain} onCheckedChange={setRain} aria-label="Toggle rain" />
          </div>
          <div className="mt-4 flex items-center justify-between rounded-3xl bg-white/5 p-4">
            <div className="flex items-center gap-3"><Timer className="h-5 w-5 text-[#ff8cc6]" /><div><p className="font-semibold">Expire scooter hold</p><p className="text-[11px] text-white/55">{booking && !booking.unlocked && booking.journey.hub ? `Fast-forward hold ${booking.code}` : 'Needs an active, not-yet-unlocked hold'}</p></div></div>
            <button disabled={!booking || booking.unlocked || !booking.journey.hub} onClick={expireNow} className="press rounded-2xl bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20 disabled:opacity-30">Expire</button>
          </div>
          <button onClick={resetFleet} className="press mt-4 flex w-full items-center justify-center gap-2 rounded-3xl border border-white/15 py-3 text-sm font-semibold hover:bg-white/5"><RotateCcw className="h-4 w-4" />Reset fleet to 8 / 6 / 9 / 5</button>
          <p className="mt-4 text-center text-[11px] text-white/40">Simulated data — prototype. No real fleet is connected.</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function AiPanel() {
  const { aiOpen, setAiOpen } = useStore();
  const w = Object.entries(weights) as [string, number][];
  return (
    <Dialog open={aiOpen} onOpenChange={setAiOpen}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[32px] sm:max-w-xl">
        <DialogHeader>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E5097F]">The intelligence behind LINK</p>
          <DialogTitle className="text-2xl text-[#3A1450]">SPOTIQ</DialogTitle>
          <DialogDescription>Two parts. One forecasts demand, the other explains every recommendation.</DialogDescription>
        </DialogHeader>
        <div className="rounded-3xl bg-[#3A1450] p-5 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#ff8cc6]">1 · Demand forecast</p>
          <p className="mt-2 text-sm text-white/80">XGBoost, selected from 6 models, predicts scooter requests per hub for the next hour. Built by our team in Python on simulated Amman data.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3"><p className="text-3xl font-bold">~25%</p><p className="text-[11px] text-white/70">more accurate than "same hour last week", 12 unseen test days</p></div>
            <div className="rounded-2xl bg-white/10 p-3"><p className="text-3xl font-bold">~80%</p><p className="text-[11px] text-white/70">of outcomes fell inside the 80% prediction range</p></div>
          </div>
          <p className="mt-3 text-[11px] text-white/60">Team-reported results on simulated data. The Python model is not running in this web demo; each hub uses a simulated forecast (pred, low, high).</p>
        </div>
        <div className="rounded-3xl bg-[#FDEEF6] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E5097F]">2 · Recommendation engine (live, TypeScript)</p>
          <p className="mt-2 text-sm text-[#3A1450]/80">Scores car, scooter and walking for every segment. Weights:</p>
          <div className="mt-3 space-y-2">
            {w.map(([k, v]) => (
              <div key={k} className="flex items-center gap-3 text-sm">
                <span className="w-24 capitalize text-[#3A1450]">{k}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-[#E5097F]" style={{ width: `${v * 300}%` }} /></div>
                <span className="w-10 text-right font-mono text-xs">{Math.round(v * 100)}%</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-[#3A1450]/70">Hard rules run before scoring: no scooter from an empty hub or in rain; walking wins segments under 0.4 km.</p>
        </div>
        <SimTag />
      </DialogContent>
    </Dialog>
  );
}
