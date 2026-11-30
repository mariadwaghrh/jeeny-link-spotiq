import { Link } from 'wouter';
import { BrainCircuit, CloudRain, Presentation, Settings2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { getPlace } from '@/data/places';
import { AiPanel, AppHeader, OpsDrawer } from '@/components/link/Panels';
import { MapView } from '@/components/link/MapView';
import { CityScene } from '@/components/link/CityScene';
import { HomeScreen } from './demo/Home';
import { PlanScreen } from './demo/Plan';
import { OptionsScreen } from './demo/Options';
import { LiveScreen, useTripProgress } from './demo/Live';
import { SummaryScreen } from './demo/Summary';
import { fmtJod, fmtMin } from '@/lib/format';

const flow = ['home', 'plan', 'options', 'live', 'summary'] as const;
const labels = { home: 'Home', plan: 'Plan', options: 'Options', live: 'Trip', summary: 'Summary' };

function Stage() {
  const { step, plan, choice, input, hubs, booking, rain, setOpsOpen, setAiOpen } = useStore();
  const prog = useTripProgress();
  const live = (step === 'live' || step === 'summary') && booking;
  const journey = live ? booking.journey : step === 'home' ? null : choice === 'link' ? plan.link : plan.direct;
  const src = live ? booking.input : input;
  const stops = [src.origin, ...src.stops, src.destination].map(getPlace);

  const screen = step === 'home' ? <HomeScreen /> : step === 'plan' ? <PlanScreen /> : step === 'options' ? <OptionsScreen /> : step === 'live' ? <LiveScreen prog={prog} /> : <SummaryScreen />;

  return (
    <div className="min-h-[100dvh] bg-[#FBF6FA] lg:grid lg:h-[100dvh] lg:grid-cols-[minmax(400px,460px)_1fr] lg:gap-5 lg:overflow-hidden lg:p-5">
      <aside className="relative min-h-[100dvh] bg-white lg:min-h-0 lg:overflow-y-auto lg:rounded-[36px] lg:shadow-[0_30px_80px_-40px_rgba(58,20,80,.35)]">
        <AppHeader />
        <div className="mb-4 flex gap-1 px-4">
          {flow.map((f) => <span key={f} title={labels[f]} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${flow.indexOf(step) >= flow.indexOf(f) ? 'bg-[#E5097F]' : 'bg-[#F3E6EE]'}`} />)}
        </div>
        <div key={step}>{screen}</div>
      </aside>

      <main className="relative hidden min-h-0 flex-col gap-4 lg:flex">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E5097F]">Jeeny LINK · Downtown Amman pilot</p>
            <h1 className="text-2xl font-bold text-[#3A1450]">{step === 'home' ? 'One trip. Car + scooter. One booking.' : live ? 'Your trip, live' : 'Your connected journey'}</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setAiOpen(true)} className="press flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#3A1450] shadow-sm hover:bg-[#FDEEF6]"><BrainCircuit className="h-4 w-4 text-[#E5097F]" />SPOTIQ</button>
            <Link href="/pitch" className="press flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#3A1450] shadow-sm hover:bg-[#FDEEF6]"><Presentation className="h-4 w-4 text-[#E5097F]" />Pitch</Link>
          </div>
        </div>
        {step === 'home' ? (
          <div className="relative flex-1 overflow-hidden rounded-[36px] bg-[#FDEEF6]">
            <CityScene className="absolute inset-0 h-full w-full" />
            <div className="float absolute bottom-8 left-8 max-w-sm rounded-[28px] bg-white/95 p-6 shadow-xl">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E5097F]">Scooter apps rent you a scooter.</p>
              <p className="mt-1 text-2xl font-bold leading-tight text-[#3A1450]">Jeeny LINK gets you to your destination.</p>
              <p className="mt-3 text-sm text-muted-foreground">A Jeeny car drops you at a hub at the edge of the jam. A reserved scooter takes you the rest of the way.</p>
            </div>
          </div>
        ) : (
          <div className="relative min-h-0 flex-1">
            <MapView journey={journey} hubs={hubs} stops={stops} activeIndex={step === 'live' && booking ? booking.stage : -1} progress={prog.t} className="h-full" />
            {journey && (
              <div className="pointer-events-none absolute bottom-5 right-5 z-[500] rounded-[24px] bg-white/95 p-4 shadow-xl">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E5097F]">{journey.hub ? `Via ${journey.hub.name} hub` : rain ? 'Rain · car mode' : 'Direct car'}</p>
                <p className="text-2xl font-bold text-[#3A1450]">{fmtMin(journey.time)} <span className="text-base font-semibold text-[#3A1450]/60">· {fmtJod(journey.cost)}</span></p>
              </div>
            )}
          </div>
        )}
      </main>

      <button onClick={() => setOpsOpen(true)} className="press fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-[#3A1450] px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_-10px_rgba(58,20,80,.7)]">
        <Settings2 className="h-4 w-4" />Jeeny ops
        {rain && <CloudRain className="h-4 w-4 text-[#ff8cc6]" />}
        {hubs.some((h) => h.count === 0) && <span className="h-2 w-2 rounded-full bg-[#ff6b5b]" />}
      </button>
      <OpsDrawer />
      <AiPanel />
    </div>
  );
}

export default function Demo() {
  return <Stage />;
}
