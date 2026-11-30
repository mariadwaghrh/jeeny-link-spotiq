import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { planJourney } from '@/engine/recommend';
import { initialHubs, places } from '@/data/places';
import type { Hub, Journey, JourneyInput, Preference } from '@/types';
import { toast } from '@/hooks/use-toast';

export type Step = 'home' | 'plan' | 'options' | 'live' | 'summary';
export type Choice = 'link' | 'direct';
export const HOLD_MS = 15 * 60 * 1000;
export const RAIN_LINE = "In winter, LINK doesn't stop, it becomes a car.";

export interface Booking {
  kind: Choice;
  journey: Journey;
  direct: Journey;
  input: JourneyInput;
  code: string;
  bookedAt: number;
  expiresAt: number;
  stage: number;
  unlocked: boolean;
  finishedAt?: number;
}
export interface Notice { id: string; text: string; tone: 'replan' | 'rain' | 'info'; at: number }

const KEY = 'jeeny-link-state-v1';
export const defaultInput: JourneyInput = { origin: 'khalda', destination: 'downtown', stops: [], time: '08:00', preference: 'balanced' };
const ids = new Set(places.map((p) => p.id));
const prefs: Preference[] = ['balanced', 'fastest', 'cheapest'];
const steps: Step[] = ['home', 'plan', 'options', 'live', 'summary'];

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
function validInput(x: unknown): JourneyInput {
  if (!isObj(x)) return defaultInput;
  const { origin, destination, stops, time, preference } = x;
  if (typeof origin !== 'string' || !ids.has(origin) || typeof destination !== 'string' || !ids.has(destination)) return defaultInput;
  if (!Array.isArray(stops) || stops.length > 3 || !stops.every((s) => typeof s === 'string' && ids.has(s))) return defaultInput;
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return defaultInput;
  if (typeof preference !== 'string' || !prefs.includes(preference as Preference)) return defaultInput;
  return { origin, destination, stops: stops as string[], time, preference: preference as Preference };
}
function validHubs(x: unknown): Hub[] {
  const arr = Array.isArray(x) ? x : [];
  return initialHubs.map((h) => {
    const s = arr.find((a) => isObj(a) && a.id === h.id);
    const c = isObj(s) ? Number(s.count) : NaN;
    return { ...h, forecast: { ...h.forecast }, count: Number.isInteger(c) && c >= 0 && c <= 99 ? c : h.count };
  });
}
function validJourney(j: unknown): j is Journey {
  return isObj(j) && Array.isArray(j.segments) && j.segments.length > 0 && typeof j.time === 'number' && typeof j.cost === 'number' &&
    j.segments.every((s) => isObj(s) && isObj(s.from) && isObj(s.to) && isObj(s.recommended) && typeof (s.recommended as Record<string, unknown>).mode === 'string');
}
function validBooking(x: unknown): Booking | null {
  if (!isObj(x)) return null;
  if ((x.kind !== 'link' && x.kind !== 'direct') || !validJourney(x.journey) || !validJourney(x.direct)) return null;
  if (typeof x.code !== 'string' || typeof x.bookedAt !== 'number' || typeof x.expiresAt !== 'number' || typeof x.stage !== 'number') return null;
  const j = x.journey as Journey;
  return { ...(x as unknown as Booking), stage: Math.max(0, Math.min(j.segments.length, Math.floor(x.stage))), unlocked: !!x.unlocked, input: validInput(x.input) };
}
function load(): Record<string, unknown> {
  try { const raw = localStorage.getItem(KEY); const p = raw ? (JSON.parse(raw) as unknown) : null; return isObj(p) ? p : {}; } catch { return {}; }
}

interface Ctx {
  hubs: Hub[]; setHubCount: (id: string, n: number) => void; resetFleet: () => void;
  rain: boolean; setRain: (r: boolean) => void;
  input: JourneyInput; setInput: (i: JourneyInput) => void;
  step: Step; go: (s: Step) => void;
  choice: Choice; setChoice: (c: Choice) => void;
  plan: { link: Journey; direct: Journey };
  replanNote: string | null;
  booking: Booking | null; book: () => void; advance: () => boolean; cancelBooking: () => void; rereserve: () => void; expireNow: () => void; finishTrip: () => void;
  notices: Notice[]; unread: number; markRead: () => void; clearNotices: () => void;
  opsOpen: boolean; setOpsOpen: (b: boolean) => void; aiOpen: boolean; setAiOpen: (b: boolean) => void;
  resetDemo: () => void;
}
const StoreCtx = createContext<Ctx | null>(null);
export const useStore = () => { const c = useContext(StoreCtx); if (!c) throw new Error('StoreProvider missing'); return c; };
const uid = () => Math.random().toString(36).slice(2, 9);

export function StoreProvider({ children }: { children: ReactNode }) {
  const saved = useMemo(load, []);
  const [hubs, setHubs] = useState<Hub[]>(() => validHubs(saved.hubs));
  const [rain, setRainState] = useState<boolean>(() => saved.rain === true);
  const [input, setInputState] = useState<JourneyInput>(() => validInput(saved.input));
  const [booking, setBooking] = useState<Booking | null>(() => validBooking(saved.booking));
  const [step, setStep] = useState<Step>(() => {
    const s = steps.includes(saved.step as Step) ? (saved.step as Step) : 'home';
    if ((s === 'live' || s === 'summary') && !validBooking(saved.booking)) return 'home';
    return s;
  });
  const [choice, setChoice] = useState<Choice>(() => (saved.choice === 'direct' ? 'direct' : 'link'));
  const [notices, setNotices] = useState<Notice[]>(() => (Array.isArray(saved.notices) ? (saved.notices as Notice[]).filter((n) => isObj(n) && typeof n.text === 'string').slice(0, 20) : []));
  const [unread, setUnread] = useState(0);
  const [replan, setReplan] = useState<{ text: string; hubId: string } | null>(null);
  const [opsOpen, setOpsOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ hubs: hubs.map((h) => ({ id: h.id, count: h.count })), rain, input, booking, step, choice, notices })); } catch { /* storage unavailable */ }
  }, [hubs, rain, input, booking, step, choice, notices]);

  const plan = useMemo(() => planJourney(input, hubs.map((h) => ({ ...h, forecast: { ...h.forecast } })), rain), [input, hubs, rain]);

  const push = useCallback((text: string, tone: Notice['tone']) => {
    setNotices((n) => [{ id: uid(), text, tone, at: Date.now() }, ...n].slice(0, 20));
    setUnread((u) => u + 1);
  }, []);

  const prevHub = useRef<string | undefined>(plan.link.hub?.id);
  const prevKey = useRef(JSON.stringify(input));
  useEffect(() => {
    const key = JSON.stringify(input);
    const cur = plan.link.hub?.id;
    const prev = prevHub.current;
    prevHub.current = cur;
    if (key !== prevKey.current) { prevKey.current = key; setReplan(null); return; }
    if (prev && cur !== prev) {
      const ph = hubs.find((h) => h.id === prev);
      if (ph && ph.count === 0) {
        const nh = hubs.find((h) => h.id === cur);
        const text = nh
          ? `Scooters ran out at ${ph.name}. We re-planned: we'll drop you at ${nh.name} hub`
          : `Scooters ran out at ${ph.name}. No hub nearby has scooters, so we re-planned your trip as a direct Jeeny car.`;
        setReplan({ text, hubId: ph.id });
        push(text, 'replan');
        if (step === 'options' || step === 'plan') toast({ title: 'Re-planned live', description: text });
      }
    }
  }, [plan, input, hubs, push, step]);
  useEffect(() => {
    if (replan && (hubs.find((h) => h.id === replan.hubId)?.count ?? 0) > 0) setReplan(null);
  }, [hubs, replan]);

  const setHubCount = useCallback((id: string, n: number) => {
    const v = Math.max(0, Math.min(99, Math.round(Number.isFinite(n) ? n : 0)));
    setHubs((hs) => hs.map((h) => (h.id === id ? { ...h, count: v } : h)));
  }, []);
  const setRain = useCallback((r: boolean) => {
    setRainState(r);
    push(r ? `Rain detected. ${RAIN_LINE} Scooter legs are paused.` : 'Rain cleared. Scooter legs are available again.', 'rain');
  }, [push]);
  const setInput = useCallback((i: JourneyInput) => setInputState(validInput(i)), []);
  const go = useCallback((s: Step) => { setStep(s); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);

  const book = useCallback(() => {
    const journey = choice === 'link' ? plan.link : plan.direct;
    const snap = structuredClone(journey);
    const firstScooter = snap.segments.findIndex((s) => s.recommended.mode === 'scooter');
    const now = Date.now();
    setBooking({
      kind: choice, journey: snap, direct: structuredClone(plan.direct), input: structuredClone(input),
      code: `LK-${Math.floor(1000 + Math.random() * 9000)}`, bookedAt: now, expiresAt: now + HOLD_MS, stage: 0, unlocked: firstScooter === 0,
    });
    push(snap.hub ? `Booked. Scooter held at ${snap.hub.name} hub for 15 minutes.` : 'Booked. Your Jeeny car is on the way (simulated).', 'info');
    go('live');
  }, [choice, plan, input, push, go]);

  const advance = useCallback(() => {
    const b = booking;
    if (!b || b.stage >= b.journey.segments.length) return true;
    const next = b.stage + 1;
    const isScooterNext = b.journey.segments[next]?.recommended.mode === 'scooter';
    const isScooterNow = b.journey.segments[b.stage]?.recommended.mode === 'scooter';
    if (rain && (isScooterNow || isScooterNext)) return false;
    if (isScooterNext && !b.unlocked && Date.now() > b.expiresAt) return false;
    setBooking({ ...b, stage: next, unlocked: b.unlocked || isScooterNext, finishedAt: next >= b.journey.segments.length ? Date.now() : b.finishedAt });
    return true;
  }, [booking, rain]);
  const cancelBooking = useCallback(() => { setBooking(null); push('Trip cancelled. Nothing was charged.', 'info'); go('options'); }, [push, go]);
  const rereserve = useCallback(() => {
    if (rain || !booking?.journey.hub || !hubs.some(h => h.id === booking.journey.hub?.id && h.count > 0)) {
      push('Cannot place a new scooter hold: this hub is empty or rain makes scooters unsafe. Please re-plan.', 'info');
      toast({ title: 'Scooter hold unavailable', description: 'Re-plan to choose an available hub or a Jeeny car.' });
      return;
    }
    setBooking((b) => (b ? { ...b, code: `LK-${Math.floor(1000 + Math.random() * 9000)}`, expiresAt: Date.now() + HOLD_MS } : b));
    push('New 15-minute scooter hold placed.', 'info');
  }, [push, rain, booking, hubs]);
  const expireNow = useCallback(() => setBooking((b) => (b && !b.unlocked ? { ...b, expiresAt: Date.now() - 1000 } : b)), []);
  const finishTrip = useCallback(() => go('summary'), [go]);
  const resetFleet = useCallback(() => setHubs(validHubs(null)), []);
  const resetDemo = useCallback(() => {
    setHubs(validHubs(null)); setRainState(false); setInputState(defaultInput); setBooking(null); setChoice('link'); setNotices([]); setUnread(0); setReplan(null); go('home');
  }, [go]);

  const value: Ctx = {
    hubs, setHubCount, resetFleet, rain, setRain, input, setInput, step, go, choice, setChoice, plan,
    replanNote: replan?.text ?? null, booking, book, advance, cancelBooking, rereserve, expireNow, finishTrip,
    notices, unread, markRead: () => setUnread(0), clearNotices: () => { setNotices([]); setUnread(0); },
    opsOpen, setOpsOpen, aiOpen, setAiOpen, resetDemo,
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
