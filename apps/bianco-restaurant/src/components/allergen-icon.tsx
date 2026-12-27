import { useId } from 'react';
import { allergens, type Allergen } from '@/lib/allergens';

const hatching = Array.from({ length: 28 }, (_, i) => `M${i * 1.75 - 24} 24L${i * 1.75} 0`).join('');

export function AllergenIcon({ name, className }: { name: Allergen; className: string }) {
  const id = useId();
  const { path, shade } = allergens[name];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24" stroke="none">
        <path d={shade} fill="#fff" />
        <path d={shade} fill="#000" transform="translate(-3.2 -1.6)" />
      </mask>
      <path d={hatching} strokeWidth={0.6} mask={`url(#${id})`} />
      <path d={path} />
    </svg>
  );
}
