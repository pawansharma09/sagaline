import { useState } from 'react';
import { formatOrderIndex, hexToRgba } from '../lib/format';
import type { EntryType, UniverseMotif } from '../types/universe';

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function renderMotifPaths(
  motif: UniverseMotif,
  accent: string,
  variant: 'banner' | 'poster',
  seed: number
) {
  const shift = ((seed % 19) - 9) * (variant === 'banner' ? 3 : 2);
  const strokeSoft = hexToRgba(accent, 0.34);
  const strokeFaint = hexToRgba(accent, 0.16);
  const fillGlow = hexToRgba(accent, 0.22);

  if (variant === 'banner') {
    switch (motif) {
      case 'cosmos':
        return (
          <>
            <circle cx={260 + shift} cy="58" r="92" stroke={strokeFaint} strokeWidth="1" fill="none" />
            <circle cx={260 + shift} cy="58" r="64" stroke={strokeSoft} strokeWidth="1.25" fill="none" />
            <circle cx={260 + shift} cy="58" r="34" stroke={hexToRgba(accent, 0.55)} strokeWidth="1.5" fill={fillGlow} />
            <path d={`M${140 + shift} 110 L${320 + shift} 12`} stroke={strokeFaint} strokeWidth="1" />
            <circle cx={208 + shift} cy="34" r="3" fill={accent} fillOpacity="0.85" />
            <circle cx={304 + shift} cy="86" r="2.2" fill="#F4F6FA" fillOpacity="0.7" />
            <circle cx={190 + shift} cy="88" r="1.6" fill="#F4F6FA" fillOpacity="0.45" />
          </>
        );
      case 'crest':
        return (
          <>
            <polygon points="240,-10 340,120 140,120" fill={hexToRgba(accent, 0.08)} />
            <polygon points="278,12 316,34 316,78 278,100 240,78 240,34" stroke={strokeSoft} strokeWidth="1.5" fill={hexToRgba(accent, 0.08)} />
            <polygon points="278,28 302,42 302,70 278,84 254,70 254,42" stroke={hexToRgba(accent, 0.6)} strokeWidth="1.2" fill="none" />
            <line x1="0" y1="96" x2="360" y2="30" stroke={strokeFaint} strokeWidth="1" />
            <line x1="20" y1="112" x2="360" y2="52" stroke={strokeFaint} strokeWidth="1" />
          </>
        );
      case 'hyperspace':
        return (
          <>
            <circle cx="268" cy="52" r="22" fill={hexToRgba(accent, 0.35)} />
            <circle cx="222" cy="70" r="11" fill={hexToRgba(accent, 0.22)} />
            <line x1="40" y1="22" x2="210" y2="58" stroke={strokeSoft} strokeWidth="1.4" strokeLinecap="round" />
            <line x1="0" y1="54" x2="185" y2="66" stroke={strokeFaint} strokeWidth="1" strokeLinecap="round" />
            <line x1="90" y1="92" x2="225" y2="72" stroke={strokeSoft} strokeWidth="1.2" strokeLinecap="round" />
            <line x1="286" y1="16" x2="360" y2="6" stroke={strokeSoft} strokeWidth="1.2" strokeLinecap="round" />
            <line x1="296" y1="74" x2="360" y2="90" stroke={strokeFaint} strokeWidth="1.1" strokeLinecap="round" />
            <path d="M0 98 Q180 86 360 100" stroke={hexToRgba(accent, 0.28)} strokeWidth="1" fill="none" />
          </>
        );
      case 'lantern':
        return (
          <>
            <path d="M236 116 L236 46 A42 42 0 0 1 320 46 L320 116" stroke={strokeSoft} strokeWidth="1.5" fill={hexToRgba(accent, 0.08)} />
            <path d="M254 116 L254 52 A24 24 0 0 1 302 52 L302 116" stroke={strokeFaint} strokeWidth="1" fill="none" />
            <circle cx="278" cy="54" r="14" fill={hexToRgba(accent, 0.35)} />
            <circle cx="278" cy="54" r="5" fill="#FFF7ED" fillOpacity="0.9" />
            <line x1="160" y1="108" x2="360" y2="108" stroke={strokeFaint} strokeWidth="1" />
          </>
        );
      case 'radar':
        return (
          <>
            <circle cx="276" cy="58" r="80" stroke={strokeFaint} strokeWidth="1" fill="none" strokeDasharray="3 5" />
            <circle cx="276" cy="58" r="54" stroke={strokeSoft} strokeWidth="1" fill="none" />
            <circle cx="276" cy="58" r="28" stroke={hexToRgba(accent, 0.5)} strokeWidth="1.2" fill="none" />
            <path d="M276 58 L338 14 A76 76 0 0 1 350 72 Z" fill={hexToRgba(accent, 0.16)} />
            <line x1="170" y1="58" x2="360" y2="58" stroke={strokeFaint} strokeWidth="1" />
            <circle cx="316" cy="40" r="3" fill={accent} />
          </>
        );
      case 'slash':
        return (
          <>
            <line x1="190" y1="120" x2="318" y2="-8" stroke={hexToRgba(accent, 0.52)} strokeWidth="2.2" />
            <line x1="214" y1="120" x2="342" y2="-8" stroke={strokeSoft} strokeWidth="1" />
            <line x1="174" y1="120" x2="294" y2="0" stroke={strokeFaint} strokeWidth="1" />
            <circle cx="268" cy="50" r="36" stroke={strokeFaint} strokeWidth="1" fill="none" />
          </>
        );
      case 'peaks':
        return (
          <>
            <circle cx="278" cy="44" r="34" stroke={hexToRgba(accent, 0.52)} strokeWidth="2" fill={hexToRgba(accent, 0.06)} />
            <path d="M90 116 L168 48 L224 94 L274 36 L348 116 Z" fill={hexToRgba(accent, 0.12)} stroke={strokeSoft} strokeWidth="1.2" />
            <path d="M168 48 L192 70 L166 66 L148 68 Z" fill="#F4F6FA" fillOpacity="0.16" />
          </>
        );
      case 'arcane':
        return (
          <>
            <polygon points="274,10 318,58 274,106 230,58" stroke={strokeSoft} strokeWidth="1.5" fill={hexToRgba(accent, 0.1)} />
            <circle cx="274" cy="58" r="24" stroke={hexToRgba(accent, 0.55)} strokeWidth="1.2" fill="none" />
            <line x1="274" y1="4" x2="274" y2="112" stroke={strokeFaint} strokeWidth="1" />
            <circle cx="222" cy="28" r="2.2" fill={accent} />
            <circle cx="326" cy="30" r="1.8" fill="#F4F6FA" fillOpacity="0.65" />
            <circle cx="206" cy="84" r="1.5" fill="#F4F6FA" fillOpacity="0.45" />
          </>
        );
      case 'crosshair':
        return (
          <>
            <circle cx={274 + shift} cy="58" r="44" stroke={strokeSoft} strokeWidth="1.4" fill={hexToRgba(accent, 0.08)} />
            <circle cx={274 + shift} cy="58" r="24" stroke={hexToRgba(accent, 0.6)} strokeWidth="1.2" fill="none" strokeDasharray="6 4" />
            <line x1={210 + shift} y1="58" x2={258 + shift} y2="58" stroke={hexToRgba(accent, 0.6)} strokeWidth="1.2" />
            <line x1={290 + shift} y1="58" x2={338 + shift} y2="58" stroke={hexToRgba(accent, 0.6)} strokeWidth="1.2" />
            <line x1={274 + shift} y1="4" x2={274 + shift} y2="42" stroke={strokeSoft} strokeWidth="1.2" />
            <line x1={274 + shift} y1="74" x2={274 + shift} y2="112" stroke={strokeSoft} strokeWidth="1.2" />
            <circle cx={274 + shift} cy="58" r="3.2" fill={accent} />
          </>
        );
      case 'flame':
        return (
          <>
            <path d="M274 114 C236 92 232 58 258 32 C264 46 272 44 274 14 C298 38 316 74 294 102 C288 109 280 112 274 114 Z" fill={hexToRgba(accent, 0.16)} stroke={strokeSoft} strokeWidth="1.4" />
            <path d="M274 106 C256 92 256 72 270 54 C276 66 284 62 286 48 C294 64 294 90 274 106 Z" fill={hexToRgba(accent, 0.28)} />
            <line x1="160" y1="88" x2="236" y2="88" stroke={strokeFaint} strokeWidth="1" />
            <circle cx="316" cy="28" r="2.2" fill={accent} />
            <circle cx="222" cy="40" r="1.6" fill="#F4F6FA" fillOpacity="0.5" />
          </>
        );
      case 'moon':
        return (
          <>
            <path d="M292 22 A36 36 0 1 0 302 88 A28 28 0 1 1 292 22 Z" fill={hexToRgba(accent, 0.26)} stroke={strokeSoft} strokeWidth="1.3" />
            <circle cx="272" cy="58" r="56" stroke={strokeFaint} strokeWidth="1" fill="none" strokeDasharray="3 6" />
            <circle cx="212" cy="34" r="2.2" fill={accent} />
            <circle cx="328" cy="32" r="1.8" fill="#F4F6FA" fillOpacity="0.6" />
            <circle cx="236" cy="96" r="1.5" fill="#F4F6FA" fillOpacity="0.45" />
          </>
        );
      case 'badge':
        return (
          <>
            <polygon points="274,10 318,28 308,82 274,108 240,82 230,28" stroke={strokeSoft} strokeWidth="1.5" fill={hexToRgba(accent, 0.1)} />
            <polygon points="274,32 282,50 302,52 287,64 291,82 274,73 257,82 261,64 246,52 266,50" fill={hexToRgba(accent, 0.28)} stroke={hexToRgba(accent, 0.6)} strokeWidth="1" />
            <line x1="120" y1="58" x2="218" y2="58" stroke={strokeFaint} strokeWidth="1" />
          </>
        );
      case 'helix':
        return (
          <>
            <line x1="226" y1="10" x2="322" y2="106" stroke={hexToRgba(accent, 0.52)} strokeWidth="3" strokeLinecap="round" />
            <line x1="322" y1="10" x2="226" y2="106" stroke={hexToRgba(accent, 0.52)} strokeWidth="3" strokeLinecap="round" />
            <circle cx="274" cy="58" r="46" stroke={strokeSoft} strokeWidth="1.2" fill={hexToRgba(accent, 0.08)} />
            <circle cx="274" cy="58" r="64" stroke={strokeFaint} strokeWidth="1" fill="none" strokeDasharray="4 6" />
          </>
        );
      case 'titan':
        return (
          <>
            <path d="M160 108 L188 76 L204 88 L234 46 L256 76 L276 22 L296 72 L318 52 L348 108 Z" fill={hexToRgba(accent, 0.16)} stroke={strokeSoft} strokeWidth="1.4" />
            <circle cx="276" cy="58" r="52" stroke={strokeFaint} strokeWidth="1" fill="none" />
            <line x1="80" y1="108" x2="360" y2="108" stroke={hexToRgba(accent, 0.45)} strokeWidth="1.4" />
            <circle cx="276" cy="22" r="3" fill={accent} />
          </>
        );
    }
  }

  // Vertical 2:3 poster artwork (120 x 180 viewBox)
  const cx = 60 + shift * 1.4;
  const cy = 72 + ((seed % 11) - 5) * 2;
  switch (motif) {
    case 'cosmos':
      return (
        <>
          <circle cx={cx} cy={cy} r="58" stroke={strokeFaint} strokeWidth="1" fill="none" />
          <circle cx={cx} cy={cy} r="38" stroke={strokeSoft} strokeWidth="1.2" fill={hexToRgba(accent, 0.08)} />
          <circle cx={cx} cy={cy} r="16" stroke={hexToRgba(accent, 0.65)} strokeWidth="1.2" fill={fillGlow} />
          <line x1="12" y1="142" x2="108" y2="28" stroke={strokeFaint} strokeWidth="0.9" />
          <circle cx={cx + 28} cy={cy - 24} r="2.4" fill={accent} />
        </>
      );
    case 'crest':
      return (
        <>
          <polygon points="60,-6 126,180 -6,180" fill={hexToRgba(accent, 0.06)} />
          <polygon points={`60,${cy - 34} 90,${cy - 16} 90,${cy + 18} 60,${cy + 36} 30,${cy + 18} 30,${cy - 16}`} stroke={strokeSoft} strokeWidth="1.4" fill={hexToRgba(accent, 0.09)} />
          <polygon points={`60,${cy - 20} 76,${cy - 10} 76,${cy + 10} 60,${cy + 20} 44,${cy + 10} 44,${cy - 10}`} stroke={hexToRgba(accent, 0.6)} strokeWidth="1.1" fill="none" />
        </>
      );
    case 'hyperspace':
      return (
        <>
          <circle cx={cx} cy={cy} r="20" fill={hexToRgba(accent, 0.32)} />
          <circle cx={cx - 24} cy={cy + 22} r="9" fill={hexToRgba(accent, 0.22)} />
          <line x1="0" y1={24 + (seed % 20)} x2="120" y2={92 - (seed % 14)} stroke={strokeSoft} strokeWidth="1.2" />
          <line x1="0" y1="112" x2="120" y2="52" stroke={strokeFaint} strokeWidth="1" />
          <path d="M0 128 Q60 112 120 130" stroke={strokeSoft} strokeWidth="1" fill="none" />
        </>
      );
    case 'lantern':
      return (
        <>
          <path d="M24 180 L24 72 A36 36 0 0 1 96 72 L96 180" stroke={strokeSoft} strokeWidth="1.4" fill={hexToRgba(accent, 0.08)} />
          <path d="M38 180 L38 78 A22 22 0 0 1 82 78 L82 180" stroke={strokeFaint} strokeWidth="1" fill="none" />
          <circle cx="60" cy={cy + 4} r="13" fill={hexToRgba(accent, 0.38)} />
          <circle cx="60" cy={cy + 4} r="4.5" fill="#FFF7ED" fillOpacity="0.9" />
        </>
      );
    case 'radar':
      return (
        <>
          <circle cx="60" cy={cy} r="48" stroke={strokeFaint} strokeWidth="1" strokeDasharray="3 4" fill="none" />
          <circle cx="60" cy={cy} r="30" stroke={strokeSoft} strokeWidth="1.2" fill="none" />
          <path d={`M60 ${cy} L102 ${cy - 28} A48 48 0 0 1 108 ${cy + 16} Z`} fill={hexToRgba(accent, 0.16)} />
          <circle cx="82" cy={cy - 18} r="2.8" fill={accent} />
        </>
      );
    case 'slash':
      return (
        <>
          <line x1="8" y1="168" x2="108" y2="18" stroke={hexToRgba(accent, 0.56)} strokeWidth="2.2" />
          <line x1="26" y1="168" x2="122" y2="26" stroke={strokeSoft} strokeWidth="1" />
          <circle cx="60" cy={cy} r="30" stroke={strokeFaint} strokeWidth="1" fill="none" />
        </>
      );
    case 'peaks':
      return (
        <>
          <circle cx="60" cy={cy - 10} r="28" stroke={hexToRgba(accent, 0.55)} strokeWidth="1.8" fill={hexToRgba(accent, 0.06)} />
          <path d="M-4 146 L42 66 L76 112 L98 78 L128 146 Z" fill={hexToRgba(accent, 0.14)} stroke={strokeSoft} strokeWidth="1.1" />
        </>
      );
    case 'arcane':
      return (
        <>
          <polygon points={`60,${cy - 42} 96,${cy} 60,${cy + 42} 24,${cy}`} stroke={strokeSoft} strokeWidth="1.4" fill={hexToRgba(accent, 0.1)} />
          <circle cx="60" cy={cy} r="20" stroke={hexToRgba(accent, 0.55)} strokeWidth="1.2" fill="none" />
          <line x1="60" y1="12" x2="60" y2="132" stroke={strokeFaint} strokeWidth="0.9" />
        </>
      );
    case 'crosshair':
      return (
        <>
          <circle cx="60" cy={cy} r="36" stroke={strokeSoft} strokeWidth="1.3" fill={hexToRgba(accent, 0.08)} />
          <circle cx="60" cy={cy} r="18" stroke={hexToRgba(accent, 0.6)} strokeWidth="1.1" fill="none" strokeDasharray="5 3" />
          <line x1="14" y1={cy} x2="46" y2={cy} stroke={hexToRgba(accent, 0.55)} strokeWidth="1.1" />
          <line x1="74" y1={cy} x2="106" y2={cy} stroke={hexToRgba(accent, 0.55)} strokeWidth="1.1" />
          <line x1="60" y1={cy - 44} x2="60" y2={cy - 14} stroke={strokeSoft} strokeWidth="1.1" />
          <line x1="60" y1={cy + 14} x2="60" y2={cy + 44} stroke={strokeSoft} strokeWidth="1.1" />
          <circle cx="60" cy={cy} r="2.8" fill={accent} />
        </>
      );
    case 'flame':
      return (
        <>
          <path d={`M60 ${cy + 42} C30 ${cy + 22} 28 ${cy - 4} 48 ${cy - 24} C52 ${cy - 12} 58 ${cy - 14} 60 ${cy - 42} C82 ${cy - 18} 94 ${cy + 14} 76 ${cy + 34} C70 ${cy + 39} 64 ${cy + 41} 60 ${cy + 42} Z`} fill={hexToRgba(accent, 0.18)} stroke={strokeSoft} strokeWidth="1.3" />
          <path d={`M60 ${cy + 32} C46 ${cy + 20} 46 ${cy + 6} 56 ${cy - 10} C62 ${cy} 68 ${cy - 4} 70 ${cy - 16} C76 ${cy} 76 ${cy + 20} 60 ${cy + 32} Z`} fill={hexToRgba(accent, 0.28)} />
        </>
      );
    case 'moon':
      return (
        <>
          <path d={`M72 ${cy - 28} A30 30 0 1 0 80 ${cy + 24} A24 24 0 1 1 72 ${cy - 28} Z`} fill={hexToRgba(accent, 0.28)} stroke={strokeSoft} strokeWidth="1.2" />
          <circle cx="60" cy={cy} r="44" stroke={strokeFaint} strokeWidth="0.9" fill="none" strokeDasharray="3 5" />
          <circle cx="28" cy={cy - 24} r="2" fill={accent} />
        </>
      );
    case 'badge':
      return (
        <>
          <polygon points={`60,${cy - 40} 96,${cy - 24} 88,${cy + 20} 60,${cy + 42} 32,${cy + 20} 24,${cy - 24}`} stroke={strokeSoft} strokeWidth="1.4" fill={hexToRgba(accent, 0.1)} />
          <polygon points={`60,${cy - 22} 66,${cy - 6} 82,${cy - 4} 70,${cy + 6} 74,${cy + 22} 60,${cy + 13} 46,${cy + 22} 50,${cy + 6} 38,${cy - 4} 54,${cy - 6}`} fill={hexToRgba(accent, 0.28)} stroke={hexToRgba(accent, 0.6)} strokeWidth="1" />
        </>
      );
    case 'helix':
      return (
        <>
          <line x1="26" y1={cy - 34} x2="94" y2={cy + 34} stroke={hexToRgba(accent, 0.56)} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="94" y1={cy - 34} x2="26" y2={cy + 34} stroke={hexToRgba(accent, 0.56)} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="60" cy={cy} r="36" stroke={strokeSoft} strokeWidth="1.1" fill={hexToRgba(accent, 0.08)} />
        </>
      );
    case 'titan':
      return (
        <>
          <path d={`M0 ${cy + 44} L24 ${cy + 14} L38 ${cy + 24} L56 ${cy - 26} L74 ${cy + 12} L92 ${cy - 10} L120 ${cy + 44} Z`} fill={hexToRgba(accent, 0.18)} stroke={strokeSoft} strokeWidth="1.2" />
          <circle cx="60" cy={cy} r="44" stroke={strokeFaint} strokeWidth="0.9" fill="none" />
          <circle cx="56" cy={cy - 26} r="2.6" fill={accent} />
        </>
      );
  }
}

interface UniverseBannerArtProps {
  accentColor: string;
  motif: UniverseMotif;
  seedKey: string;
  className?: string;
}

export function UniverseBannerArt({
  accentColor,
  motif,
  seedKey,
  className = '',
}: UniverseBannerArtProps) {
  const seed = hashSeed(seedKey);
  const gradId = `banner-${seedKey.replace(/[^a-z0-9]/gi, '')}-${seed % 997}`;

  return (
    <div
      className={`pointer-events-none relative overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg, ${hexToRgba(accentColor, 0.22)} 0%, #0F1219 56%, #0B0D12 100%)`,
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 116"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id={gradId} cx="75%" cy="38%" r="65%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="116" fill={`url(#${gradId})`} />
        {renderMotifPaths(motif, accentColor, 'banner', seed)}
      </svg>
      <div
        className="absolute inset-x-0 bottom-0 h-12"
        style={{
          background:
            'linear-gradient(to top, rgba(16,18,24,1) 0%, rgba(16,18,24,0) 100%)',
        }}
      />
    </div>
  );
}

interface TimelinePosterArtProps {
  title: string;
  entryId: string;
  type: EntryType;
  displayOrder: number;
  releaseYear: number;
  accentColor: string;
  motif: UniverseMotif;
  monogram: string;
  upcoming?: boolean;
  posterUrl?: string;
  compact?: boolean;
}

export function TimelinePosterArt({
  title,
  entryId,
  type,
  displayOrder,
  releaseYear,
  accentColor,
  motif,
  monogram,
  upcoming = false,
  posterUrl,
  compact = false,
}: TimelinePosterArtProps) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const seed = hashSeed(entryId);
  const gradId = `poster-${seed}-${compact ? 'sm' : 'lg'}`;
  const shortTitle = title.length > 34 ? `${title.slice(0, 32)}…` : title;
  const showRealPoster = Boolean(posterUrl && !imgError);

  return (
    <div
      className={`relative aspect-[2/3] shrink-0 overflow-hidden border border-white/[0.12] ${
        compact ? 'w-11 rounded-lg sm:w-12' : 'w-24 rounded-xl sm:w-28'
      }`}
      style={{
        background: `linear-gradient(160deg, ${hexToRgba(accentColor, 0.28)} 0%, #10131C 52%, #08090C 100%)`,
        boxShadow: compact
          ? undefined
          : `0 14px 32px -18px ${hexToRgba(accentColor, 0.55)}`,
      }}
      role={showRealPoster ? undefined : 'img'}
      aria-label={showRealPoster ? undefined : `${title} poster artwork`}
    >
      {/* Always-ready SVG gradient fallback underneath so CLS = 0 and errors never show a broken icon */}
      <svg
        viewBox="0 0 120 180"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradId} cx="50%" cy="32%" r="68%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="120" height="180" fill={`url(#${gradId})`} />
        {renderMotifPaths(motif, accentColor, 'poster', seed)}
      </svg>

      {!compact ? (
        <div className="relative z-10 flex h-full flex-col justify-between p-2.5">
          <div className="flex items-center justify-between">
            <span
              className="font-display text-[10px] font-bold tracking-wider"
              style={{ color: accentColor }}
            >
              {monogram}
            </span>
            <span className="font-display text-[10px] font-semibold tabular-nums text-white/60">
              #{formatOrderIndex(displayOrder)}
            </span>
          </div>

          <div>
            <span className="inline-block rounded bg-black/45 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/75 backdrop-blur-sm">
              {upcoming ? 'Soon' : type}
            </span>
            <p className="mt-1.5 font-display text-[11px] font-bold leading-tight text-white drop-shadow">
              {shortTitle}
            </p>
            <p className="mt-0.5 text-[10px] tabular-nums text-white/60">
              {releaseYear}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex h-full flex-col items-center justify-center">
          <span
            className="font-display text-[11px] font-bold tracking-wider"
            style={{ color: accentColor }}
          >
            {monogram}
          </span>
          <span className="mt-0.5 font-display text-[9px] font-semibold tabular-nums text-white/55">
            {formatOrderIndex(displayOrder)}
          </span>
        </div>
      )}

      {showRealPoster && (
        <img
          src={posterUrl}
          alt={`${title} poster`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgError(true)}
          className={`absolute inset-0 z-20 h-full w-full object-cover transition-opacity duration-300 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
