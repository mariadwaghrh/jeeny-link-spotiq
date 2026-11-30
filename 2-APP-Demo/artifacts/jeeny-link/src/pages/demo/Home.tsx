import { useState } from 'react';
import { ArrowRight, Box, Car, Clock, Crown, MapPin, Plane, Search, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useStore } from '@/lib/store';
import { scenarios } from '@/data/places';
import { ScooterIcon, SimTag, fmtJod } from '@/lib/format';
import { CityScene } from '@/components/link/CityScene';

const services = [
  { id: 'Ride', Icon: Car, blurb: 'Everyday Jeeny rides across Amman.' },
  { id: 'Comfort', Icon: Crown, blurb: 'Roomier cars and top-rated captains.' },
  { id: 'Airport', Icon: Plane, blurb: 'Queen Alia transfers with luggage space.' },
  { id: 'Box', Icon: Box, blurb: 'Send parcels across the city.' },
];

export function HomeScreen() {
  const { go, plan, setInput, input } = useStore();
  const [svc, setSvc] = useState<(typeof services)[number] | null>(null);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const isDefault = input.origin === 'khalda' && input.destination === 'downtown' && input.stops.length === 0;

  return (
    <div className="space-y-5 px-4 pb-28">
      <div className="rise">
        <p className="text-sm text-muted-foreground">{greet}, Amman</p>
        <h1 className="text-[28px] font-bold leading-tight text-[#3A1450]">Where are we<br />going today?</h1>
      </div>
      <button onClick={() => go('plan')} className="rise press flex w-full items-center gap-3 rounded-[22px] bg-[#F6F1F8] px-4 py-4 text-left shadow-[inset_0_0_0_1px_rgba(58,20,80,.06)] hover:bg-[#FDEEF6]" style={{ animationDelay: '60ms' }}>
        <Search className="h-5 w-5 text-[#E5097F]" />
        <span className="flex-1 text-[15px] font-semibold text-[#3A1450]">Where to?</span>
        <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#3A1450]"><Clock className="h-3.5 w-3.5" />Now</span>
      </button>

      <div className="grid grid-cols-4 gap-2.5">
        <button onClick={() => go('plan')} className="rise press group relative col-span-4 overflow-hidden rounded-[26px] bg-[#3A1450] p-4 text-left text-white" style={{ animationDelay: '120ms' }}>
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E5097F]/30 transition-transform duration-500 group-hover:scale-125" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold tracking-tight">LINK</span>
                <span className="rounded-full bg-[#E5097F] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">New</span>
              </div>
              <p className="mt-1 max-w-[230px] text-[13px] leading-snug text-white/80">One trip. Car + scooter. One booking.</p>
            </div>
            <div className="flex items-center gap-1 rounded-2xl bg-white/10 p-2">
              <Car className="h-5 w-5" /><span className="h-px w-3 border-t-2 border-dashed border-[#ff8cc6]" /><ScooterIcon className="h-5 w-5 text-[#ff8cc6]" />
            </div>
          </div>
          <div className="relative mt-4 flex items-center justify-between">
            <span className="text-[12px] text-white/70">Skip the jam into Al-Balad</span>
            <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#3A1450] transition-transform group-hover:translate-x-1">Plan <ArrowRight className="h-3.5 w-3.5" /></span>
          </div>
        </button>
        {services.map((s, i) => (
          <button key={s.id} onClick={() => setSvc(s)} className="rise press flex flex-col items-center gap-2 rounded-[22px] bg-[#FDEEF6] px-1 py-3.5 hover:bg-[#fbe0ee]" style={{ animationDelay: `${160 + i * 40}ms` }}>
            <s.Icon className="h-6 w-6 text-[#E5097F]" />
            <span className="text-[12px] font-semibold text-[#3A1450]">{s.id}</span>
          </button>
        ))}
      </div>

      {isDefault && plan.link.hub && (
        <button onClick={() => go('options')} className="rise press block w-full rounded-[26px] border border-[#3A1450]/10 p-4 text-left hover:border-[#E5097F]/40" style={{ animationDelay: '320ms' }}>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#E5097F]"><Sparkles className="h-3.5 w-3.5" />Your 8:00 commute</div>
          <p className="mt-1 text-[15px] font-semibold text-[#3A1450]">Khalda → Downtown</p>
          <div className="mt-3 flex items-end gap-4">
            <div><p className="text-3xl font-bold text-[#E5097F]">{plan.link.time}<span className="text-base"> min</span></p><p className="text-[11px] text-muted-foreground">LINK via {plan.link.hub.name} · {fmtJod(plan.link.cost)}</p></div>
            <div className="pb-1 text-muted-foreground"><p className="text-lg font-semibold line-through decoration-[#E5097F]/60">{plan.direct.time} min</p><p className="text-[11px]">car only · {fmtJod(plan.direct.cost)}</p></div>
          </div>
        </button>
      )}

      <div className="rise lg:hidden" style={{ animationDelay: '360ms' }}>
        <div className="overflow-hidden rounded-[26px] bg-[#FDEEF6]"><CityScene className="h-auto w-full" /></div>
      </div>

      <div className="rise" style={{ animationDelay: '400ms' }}>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Try a demo scenario</p>
        <div className="space-y-2">
          {scenarios.map((s) => (
            <button key={s.name} onClick={() => { setInput(s.input); go('options'); }} className="press flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-[#FDEEF6]">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#FDEEF6]"><MapPin className="h-4 w-4 text-[#E5097F]" /></span>
              <span className="flex-1"><span className="block text-sm font-semibold text-[#3A1450]">{s.name}</span><span className="block text-xs text-muted-foreground">{s.description}</span></span>
              <ArrowRight className="h-4 w-4 text-[#3A1450]/40" />
            </button>
          ))}
        </div>
      </div>
      <SimTag />

      <Dialog open={!!svc} onOpenChange={(o) => !o && setSvc(null)}>
        <DialogContent className="rounded-[32px] sm:max-w-md">
          <DialogHeader>
            {svc && <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#FDEEF6]"><svc.Icon className="h-6 w-6 text-[#E5097F]" /></span>}
            <DialogTitle className="text-xl text-[#3A1450]">Jeeny {svc?.id}</DialogTitle>
            <DialogDescription>{svc?.blurb} It's an existing Jeeny service, shown here for context. This prototype only simulates LINK, so {svc?.id} can't be booked here.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <button onClick={() => setSvc(null)} className="press flex-1 rounded-2xl border py-3 text-sm font-semibold text-[#3A1450]">Close</button>
            <button onClick={() => { setSvc(null); go('plan'); }} className="press flex-1 rounded-2xl bg-[#E5097F] py-3 text-sm font-semibold text-white">Plan a LINK trip</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
