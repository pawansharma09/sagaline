import { hexToRgba } from '../lib/format';
import type { UniverseMeta } from '../types/universe';

interface UniverseBadgeProps {
  universe: UniverseMeta;
  size?: 'sm' | 'md' | 'lg';
}

export function UniverseBadge({ universe, size = 'md' }: UniverseBadgeProps) {
  const dimensions =
    size === 'lg'
      ? 'h-14 w-14 rounded-2xl text-lg'
      : size === 'sm'
        ? 'h-9 w-9 rounded-xl text-xs'
        : 'h-11 w-11 rounded-xl text-sm';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden font-display font-bold tracking-tight ${dimensions}`}
      style={{
        color: universe.accentColor,
        background: `linear-gradient(135deg, ${hexToRgba(universe.accentColor, 0.22)}, ${hexToRgba(universe.accentColor, 0.06)})`,
        border: `1px solid ${hexToRgba(universe.accentColor, 0.34)}`,
        boxShadow: `0 8px 28px -12px ${hexToRgba(universe.accentColor, 0.55)}`,
      }}
      aria-hidden="true"
    >
      <span className="relative z-10">{universe.monogram}</span>
    </div>
  );
}
