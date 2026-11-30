import type { ComponentType, SVGProps } from 'react';
import { Car, Footprints } from 'lucide-react';
import type { Mode } from '@/types';
import { getPlace } from '@/data/places';

export const fmtJod = (n: number) => `${n.toFixed(2)} JOD`;
export const fmtMin = (n: number) => `${Math.round(n)} min`;
export const placeName = (id: string) => getPlace(id).name;

export function ScooterIcon({ className, ...p }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} {...p}>
      <circle cx="5.5" cy="17.5" r="2.5" />
      <circle cx="18.5" cy="17.5" r="2.5" />
      <path d="M8 17.5h7.5l3-11h2.5" />
      <path d="M15.5 6.5h-3" />
    </svg>
  );
}

export const modeMeta: Record<Mode, { label: string; Icon: ComponentType<{ className?: string }>; color: string; chip: string }> = {
  car: { label: 'Jeeny car', Icon: Car, color: '#3A1450', chip: 'bg-[#3A1450] text-white' },
  scooter: { label: 'Scooter', Icon: ScooterIcon, color: '#E5097F', chip: 'bg-[#E5097F] text-white' },
  walking: { label: 'Walk', Icon: Footprints, color: '#7d6a8a', chip: 'bg-[#efe7f3] text-[#3A1450]' },
};

export function JeenyMark({ className = '' }: { className?: string }) {
  return <span className={`font-extrabold tracking-tight text-[#E5097F] lowercase ${className}`}>jeeny</span>;
}

export function SimTag({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-dashed border-[#E5097F]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#E5097F] ${className}`}>
      Simulated data — prototype
    </span>
  );
}
