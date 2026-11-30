import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, ArrowRight, Bike, Brain, Car, CheckCircle2, CloudRain, CloudSnow, GraduationCap, MapPin, Smartphone, Users } from 'lucide-react';
import { ScooterIcon } from '@/lib/format';

const PENDING = 'Brief-supplied desk-research figure; source verification pending.';
const S = {
  aau: 'https://www.jordannews.jo/Section-33/Trade-Industry/Jeeny-Becomes-Official-Transport-Partner-for-AAU-to-Power-Affordable-Student-Mobility-43445',
  arab: 'https://www.arabnews.com/node/2626821',
  dmo: 'https://www.mediaoffice.ae/en/news/2024/october/29-10/rta-and-careem-celebrate-7-million-bike-rides-in-dubai',
  gju: 'https://www.gju.edu.jo/news/gju-and-e-ride-launch-sustainable-mobility-project-electric-scooters-campus-19099',
};

const Kicker = ({ n, children }: { n: number; children: ReactNode }) => (
  <p className="text-[15px] font-semibold uppercase tracking-[0.25em] text-[#E5097F]">{String(n).padStart(2, '0')} · {children}</p>
);
const H = ({ children }: { children: ReactNode }) => <h2 className="mt-3 text-[52px] font-bold leading-[1.05] text-[#3A1450]">{children}</h2>;

const slides: ReactNode[] = [
  <div className="flex h-full">
    <div className="flex flex-1 flex-col justify-between bg-[#3A1450] p-16 text-white">
      <p className="text-[15px] font-semibold uppercase tracking-[0.25em] text-[#ff8cc6]">Jeeny Next Stop · Track 01 · Jeeny Micro-Mobility</p>
      <div>
        <p className="text-[30px] font-extrabold lowercase text-[#E5097F]">jeeny</p>
        <h1 className="text-[120px] font-extrabold leading-none tracking-tight">LINK</h1>
        <p className="mt-4 text-[30px] font-medium text-white/85">One trip. Car + scooter. One booking.</p>
      </div>
      <p className="max-w-xl text-[17px] text-white/60">Jeeny LINK is the product. SPOTIQ is the intelligence behind it. This web demo is the prototype that proves it.</p>
    </div>
    <div className="flex w-[420px] flex-col justify-center gap-5 bg-[#FDEEF6] p-12">
      <p className="text-sm font-semibold uppercase tracking-widest text-[#E5097F]">Team</p>
      {[['Osaid Alhaw', 'Product & AI/Data'], ['Gaith Almomany', 'App & UX'], ['Kamal Alguza', 'Research & Business'], ['Maria', 'UI & Pitch']].map(([n, r]) => (
        <div key={n} className="flex items-center gap-4"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-xl font-bold text-[#E5097F]">{n!.split(' ').map((x) => x[0]).join('')}</span><div><p className="text-[22px] font-semibold text-[#3A1450]">{n}</p><p className="text-[16px] text-[#3A1450]/60">{r}</p></div></div>
      ))}
    </div>
  </div>,
  <div className="grid h-full grid-cols-2 gap-12 p-16">
    <div><Kicker n={2}>Problem</Kicker><H>The car gets stuck in the last congested kilometre.</H>
      <p className="mt-6 text-[22px] text-[#3A1450]/75">And arriving doesn't finish the journey: once downtown, people still need to move between several nearby places.</p></div>
    <div className="flex flex-col justify-center gap-5">
      <div className="rounded-[32px] bg-[#FDEEF6] p-8"><Car className="h-10 w-10 text-[#E5097F]" /><p className="mt-3 text-[26px] font-semibold text-[#3A1450]">Last km, slowest km</p><p className="text-[18px] text-[#3A1450]/70">Rush hour into Al-Balad crawls at the very end of the trip.</p></div>
      <div className="rounded-[32px] bg-[#3A1450] p-8 text-white"><MapPin className="h-10 w-10 text-[#ff8cc6]" /><p className="mt-3 text-[26px] font-semibold">Then the hop-around</p><p className="text-[18px] text-white/70">Short trips between stops are too short for a car and too long in the heat.</p></div>
    </div>
  </div>,
  <div className="h-full p-16"><Kicker n={3}>Personas</Kicker><H>Two riders, one connected journey.</H>
    <div className="mt-10 grid grid-cols-2 gap-8">
      {[{ I: GraduationCap, t: 'The rush-hour student', d: 'Commutes from Khalda to Downtown or campus around 8:00. Budget-sensitive, time-squeezed, already uses Jeeny.', p: 'Pain: 59 min stuck in traffic, fare climbs every minute.' },
        { I: Users, t: 'The downtown explorer', d: 'Visitor or resident hopping between Roman Theatre, Al-Balad and Rainbow Street.', p: 'Pain: each short hop means a new booking, a new wait, or a long uphill walk.' }].map(({ I, t, d, p }) => (
        <div key={t} className="rounded-[32px] border-2 border-[#3A1450]/10 p-9"><I className="h-12 w-12 text-[#E5097F]" /><p className="mt-4 text-[30px] font-bold text-[#3A1450]">{t}</p><p className="mt-2 text-[19px] text-[#3A1450]/75">{d}</p><p className="mt-4 rounded-2xl bg-[#FDEEF6] p-4 text-[17px] font-medium text-[#3A1450]">{p}</p></div>
      ))}
    </div>
  </div>,
  <div className="grid h-full grid-cols-[1.5fr_1fr] gap-8 p-14">
    <div><Kicker n={4}>Evidence · desk research only</Kicker><h2 className="mt-3 text-[40px] font-bold leading-tight text-[#3A1450]">The pattern already exists. The connected journey doesn't.</h2>
      <ul className="mt-6 space-y-3 text-[16px] text-[#3A1450]">
        <li className="rounded-2xl bg-[#FDEEF6] p-3">Congestion adds ~40 min to a 12 km Amman trip; 73% use private cars vs 9.7% public transport (Jordan Strategy Forum, as cited in brief). <span className="text-[13px] italic text-[#E5097F]">{PENDING}</span></li>
        <li className="rounded-2xl bg-[#FDEEF6] p-3">Careem Bike in Dubai passed 7 million trips (7.35m reported, Dubai Media Office, Oct 2024). <a className="text-[13px] font-semibold text-[#E5097F] underline" href={S.dmo} target="_blank" rel="noreferrer">mediaoffice.ae</a></li>
        <li className="rounded-2xl bg-[#FDEEF6] p-3">Uber shows Lime scooters inside its app in 60+ cities. <span className="text-[13px] italic text-[#E5097F]">{PENDING}</span></li>
        <li className="rounded-2xl bg-[#FDEEF6] p-3">E-Ride Jo runs shared scooters in Jordan and has a campus agreement with GJU. <a className="text-[13px] font-semibold text-[#E5097F] underline" href={S.gju} target="_blank" rel="noreferrer">gju.edu.jo</a></li>
        <li className="rounded-2xl bg-[#FDEEF6] p-3">Jeeny announced first/last-mile access with Medina Bus and lists micro-mobility as its next stage. <a className="text-[13px] font-semibold text-[#E5097F] underline" href={S.arab} target="_blank" rel="noreferrer">arabnews.com</a></li>
      </ul></div>
    <div className="flex flex-col justify-center rounded-[32px] bg-[#3A1450] p-9 text-white">
      <p className="text-[15px] font-semibold uppercase tracking-widest text-[#ff8cc6]">What we still must validate in a pilot</p>
      <ul className="mt-5 space-y-4 text-[19px]">
        {['Do riders accept a car-to-scooter switch?', 'Real time saved on live roads', 'Hub placement and rebalancing cost', 'Forecast accuracy on real demand', 'Safety, helmets and winter rules'].map((x) => <li key={x} className="flex gap-3"><CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#ff8cc6]" />{x}</li>)}
      </ul>
      <p className="mt-6 text-[13px] text-white/55">No surveys conducted. No partnership with any scooter operator is claimed.</p>
    </div>
  </div>,
  <div className="flex h-full flex-col p-16"><Kicker n={5}>Solution</Kicker><H>One connected journey.</H>
    <div className="mt-12 flex items-center justify-between gap-4">
      {[{ I: Car, t: 'Jeeny car', d: 'to a LINK hub at the edge of the jam', c: 'bg-[#3A1450] text-white' }, { I: ScooterIcon, t: 'Reserved scooter', d: 'or a walk when shorter, between nearby stops', c: 'bg-[#E5097F] text-white' }, { I: MapPin, t: 'Approved hub', d: 'return near your final stop', c: 'bg-[#FDEEF6] text-[#3A1450]' }].map(({ I, t, d, c }, i) => (
        <div key={t} className="flex flex-1 items-center gap-4">
          <div className={`flex-1 rounded-[32px] p-8 ${c}`}><I className="h-12 w-12" /><p className="mt-4 text-[28px] font-bold">{t}</p><p className="text-[18px] opacity-75">{d}</p></div>
          {i < 2 && <ArrowRight className="h-10 w-10 shrink-0 text-[#E5097F]" />}
        </div>
      ))}
    </div>
    <div className="mt-auto rounded-[24px] border-2 border-dashed border-[#3A1450]/20 p-5 text-center text-[20px] text-[#3A1450]"><span className="font-bold">SPOTIQ underneath:</span> forecasts scooter availability and explains every recommendation.</div>
  </div>,
  <div className="h-full p-16"><Kicker n={6}>How AI is used</Kicker><H>From forecast to instant re-plan.</H>
    <div className="mt-10 grid grid-cols-4 gap-5">
      {[['Forecast', 'XGBoost chosen from 6 models predicts scooter requests per hub, next hour. ~25% more accurate than "same hour last week"; 80% range correct ~80% of the time.'], ['Availability', 'Stock vs forecast becomes an illustrative probability of finding a scooter.'], ['Explainable recommendation', 'Weighted score per segment: time 30, cost 25, congestion 20, availability 15, preference 10.'], ['Instant re-planning', 'Hub empties or rain starts: the plan changes live and tells the rider why.']].map(([t, d], i) => (
        <div key={t} className={`rounded-[28px] p-7 ${i === 0 ? 'bg-[#3A1450] text-white' : 'bg-[#FDEEF6] text-[#3A1450]'}`}><Brain className={`h-9 w-9 ${i === 0 ? 'text-[#ff8cc6]' : 'text-[#E5097F]'}`} /><p className="mt-4 text-[24px] font-bold leading-tight">{t}</p><p className="mt-2 text-[16px] opacity-80">{d}</p></div>
      ))}
    </div>
    <p className="mt-8 text-[15px] text-[#3A1450]/60">Model metrics are team-reported on 12 unseen test days of simulated Amman data. The Python model is not running in this demo; forecasts are simulated.</p>
  </div>,
  <div className="h-full p-16"><Kicker n={7}>What we built today</Kicker><H>A working rider prototype.</H>
    <div className="mt-8 grid grid-cols-2 gap-x-10 gap-y-3 text-[19px] text-[#3A1450]">
      {['Jeeny-style Home with LINK tile and Where to?', 'Planner: origin, destination, time, preference, add / remove / reorder stops', 'Two loadable demo scenarios', 'LINK vs direct car with time, fare and scooter probability', 'Per-segment "Why?" with weighted factor scores', 'Leaflet + OpenStreetMap route map with drawn fallback', 'Ops panel: hub stock +/− or set directly, rain toggle', 'Live re-plan: First Circle at 0 → Lweibdeh hub', 'Explicit confirm, 15-min scooter hold with code', 'Animated trip progress and summary with time saved'].map((x) => (
        <p key={x} className="flex gap-3"><CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#E5097F]" />{x}</p>
      ))}
    </div>
  </div>,
  <div className="h-full p-16"><Kicker n={8}>Business model</Kicker><H>One booking, three levers.</H>
    <div className="mt-10 grid grid-cols-3 gap-6">
      <div className="rounded-[32px] bg-[#3A1450] p-8 text-white"><Smartphone className="h-10 w-10 text-[#ff8cc6]" /><p className="mt-4 text-[26px] font-bold">Combined fare</p><p className="mt-2 text-[17px] text-white/75">Jeeny ride fare + scooter fare in one booking.</p><p className="mt-4 text-[14px] text-white/50">Illustrative: car 0.35 base + 0.20/km + 0.03/min; scooter 0.20 unlock + 0.06/min.</p></div>
      <div className="rounded-[32px] bg-[#FDEEF6] p-8"><GraduationCap className="h-10 w-10 text-[#E5097F]" /><p className="mt-4 text-[26px] font-bold text-[#3A1450]">LINK Pass</p><p className="mt-2 text-[17px] text-[#3A1450]/75">Monthly student pass for commuting.</p><span className="mt-4 inline-block rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-[#E5097F]">Future</span></div>
      <div className="rounded-[32px] bg-[#FDEEF6] p-8"><Bike className="h-10 w-10 text-[#E5097F]" /><p className="mt-4 text-[26px] font-bold text-[#3A1450]">Smarter placement</p><p className="mt-2 text-[17px] text-[#3A1450]/75">Forecast-led rebalancing means fewer lost rides.</p><span className="mt-4 inline-block rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-[#E5097F]">Future</span></div>
    </div>
  </div>,
  <div className="h-full p-14"><Kicker n={9}>Go-to-market · proposed</Kicker><h2 className="mt-3 text-[44px] font-bold leading-tight text-[#3A1450]">Proposed pilot at Al-Ahliyya Amman University.</h2>
    <p className="mt-2 text-[17px] text-[#3A1450]/70">Jeeny is AAU's official transport partner since 2025 (<a className="font-semibold text-[#E5097F] underline" href={S.aau} target="_blank" rel="noreferrer">Jordan News</a>). The LINK pilot is a proposal, not launched.</p>
    <div className="mt-8 flex items-stretch gap-3">
      {[['1 · Campus hubs', 'Gate, faculties, nearby student housing'], ['2 · Measure', 'Time saved, scooter availability, repeat riders'], ['3 · Expand', 'Flat city corridors, e.g. Ras Al-Ain → Downtown']].map(([t, d], i) => (
        <div key={t} className="flex flex-1 items-center gap-3"><div className={`flex-1 rounded-[28px] p-7 ${i === 0 ? 'bg-[#E5097F] text-white' : 'bg-[#FDEEF6] text-[#3A1450]'}`}><p className="text-[24px] font-bold">{t}</p><p className="mt-1 text-[17px] opacity-80">{d}</p></div>{i < 2 && <ArrowRight className="h-8 w-8 shrink-0 text-[#E5097F]" />}</div>
      ))}
    </div>
    <div className="mt-6 grid grid-cols-2 gap-4">
      <div className="flex items-center gap-4 rounded-[24px] bg-[#3A1450] p-5 text-white"><CloudRain className="h-9 w-9 text-[#ff8cc6]" /><p className="text-[19px]"><b>Rain</b> → car mode. In winter, LINK doesn't stop, it becomes a car.</p></div>
      <div className="flex items-center gap-4 rounded-[24px] bg-[#3A1450] p-5 text-white"><CloudSnow className="h-9 w-9 text-[#ff8cc6]" /><p className="text-[19px]"><b>Snow</b> → scooters paused.</p></div>
    </div>
  </div>,
  <div className="flex h-full flex-col items-center justify-center bg-[#3A1450] p-16 text-center text-white">
    <p className="text-[15px] font-semibold uppercase tracking-[0.25em] text-[#ff8cc6]">10 · Why us</p>
    <p className="mt-6 text-[40px] font-medium text-white/70">Scooter apps rent you a scooter.</p>
    <p className="text-[64px] font-extrabold leading-tight">Jeeny LINK gets you<br />to your destination.</p>
    <p className="mt-8 max-w-3xl text-[19px] text-white/65">Jeeny already has the riders, the app and the campus relationship. LINK adds the last kilometre, with SPOTIQ deciding when a scooter actually helps.</p>
    <p className="mt-10 text-[30px] font-extrabold lowercase text-[#E5097F]">jeeny <span className="uppercase text-white">LINK</span></p>
  </div>,
];

export default function Pitch() {
  const [i, setI] = useState(0);
  const [scale, setScale] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(slides.length - 1, x + d))), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(1); } if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1); } if (e.key === 'Home') setI(0); if (e.key === 'End') setI(slides.length - 1); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [go]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(el.clientWidth / 1280, el.clientHeight / 720)));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  return (
    <div className="flex h-[100dvh] flex-col bg-[#1e0a2b] text-white">
      <div className="flex items-center justify-between px-4 py-3">
        <Link href="/" className="press flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20"><ArrowLeft className="h-4 w-4" />Back to demo</Link>
        <p className="text-sm font-semibold"><span className="text-[#ff8cc6]">jeeny</span> LINK · pitch</p>
        <p className="font-mono text-sm">{i + 1} / {slides.length}</p>
      </div>
      <div ref={box} className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-6">
        <div style={{ width: 1280 * scale, height: 720 * scale }} className="relative overflow-hidden rounded-[18px] shadow-2xl">
          <div key={i} className="rise absolute left-0 top-0 bg-white" style={{ width: 1280, height: 720, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
            {slides[i]}
            <span className="absolute bottom-5 right-7 font-mono text-[14px] text-[#E5097F]/70">{String(i + 1).padStart(2, '0')} / {slides.length}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center gap-3 py-4">
        <button aria-label="Previous slide" onClick={() => go(-1)} disabled={i === 0} className="press grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30"><ArrowLeft className="h-5 w-5" /></button>
        <div className="flex gap-1.5">{slides.map((_, n) => <button key={n} aria-label={`Slide ${n + 1}`} onClick={() => setI(n)} className={`h-2 rounded-full transition-all ${n === i ? 'w-6 bg-[#E5097F]' : 'w-2 bg-white/30'}`} />)}</div>
        <button aria-label="Next slide" onClick={() => go(1)} disabled={i === slides.length - 1} className="press grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30"><ArrowRight className="h-5 w-5" /></button>
      </div>
    </div>
  );
}
