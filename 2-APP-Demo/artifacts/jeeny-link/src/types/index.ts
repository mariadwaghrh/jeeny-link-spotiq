export type Mode = 'car' | 'scooter' | 'walking';
export type Preference = 'balanced' | 'fastest' | 'cheapest';
export interface Place { id: string; name: string; lat: number; lng: number }
export interface Hub extends Place { count: number; forecast: { pred: number; low: number; high: number } }
export interface JourneyInput { origin: string; destination: string; stops: string[]; time: string; preference: Preference }
export interface Factors { time: number; cost: number; congestion: number; availability: number; preference: number }
export interface ModeOption { mode: Mode; time: number; cost: number; score: number; factors: Factors; reason: string }
export interface Segment { from: Place; to: Place; distance: number; recommended: ModeOption; alternative: ModeOption; options: ModeOption[] }
export interface Journey { kind: 'link' | 'direct'; hub?: Hub; returnHub?: Hub; segments: Segment[]; time: number; cost: number; distance: number; probability: number; saved: number; reason: string }
