interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-7 w-7' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#12151E" />
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="7.25"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
      />
      <line
        x1="8.5"
        y1="8.5"
        x2="8.5"
        y2="23.5"
        stroke="#747D94"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="8.5" cy="10" r="3" fill="#FBBF24" />
      <circle
        cx="8.5"
        cy="16.5"
        r="2.2"
        fill="#08090C"
        stroke="#F4F6FA"
        strokeWidth="1.8"
      />
      <circle cx="8.5" cy="22.5" r="2.2" fill="#F4F6FA" />
      <rect x="14.5" y="8.25" width="10.5" height="3.5" rx="1.75" fill="#F4F6FA" />
      <rect
        x="14.5"
        y="14.75"
        width="8"
        height="3.5"
        rx="1.75"
        fill="#A1A9BC"
        fillOpacity="0.78"
      />
      <rect
        x="14.5"
        y="21.25"
        width="6"
        height="3.5"
        rx="1.75"
        fill="#A1A9BC"
        fillOpacity="0.42"
      />
    </svg>
  );
}
