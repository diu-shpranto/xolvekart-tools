/**
 * CodeByXolve logo — Direction B (chosen 14 Dec 2026):
 * green rounded tile, white keyhole with code dots inside.
 * Single source of truth: header, More menu, footer, loading, login.
 * The static twin lives at public/icon.svg (favicon / PWA source).
 */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="CodeByXolve"
      className="flex-none"
      style={{ filter: "drop-shadow(0 2px 6px rgba(7,93,64,.28))" }}
    >
      <defs>
        <linearGradient id="cbx-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#12a06e" />
          <stop offset="55%" stopColor="#0d7a55" />
          <stop offset="100%" stopColor="#075d40" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#cbx-tile)" />
      <rect x="2" y="2" width="60" height="60" rx="16" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="1.5" />
      {/* Keyhole: round head + tapered stem */}
      <circle cx="32" cy="25" r="12.5" fill="#ffffff" />
      <path d="M26.5 33 L37.5 33 L40 49.5 Q40.4 53 36.9 53 L27.1 53 Q23.6 53 24 49.5 Z" fill="#ffffff" />
      {/* Code dots inside the keyhole head */}
      <circle cx="25.5" cy="25" r="2.4" fill="#075d40" />
      <circle cx="32" cy="25" r="2.4" fill="#075d40" />
      <circle cx="38.5" cy="25" r="2.4" fill="#075d40" />
    </svg>
  );
}

/** Tile + CodeByXolve wordmark (Xolve in brand green). */
export function LogoWordmark({ className = "text-lg" }: { className?: string }) {
  return (
    <span className={`xm-mono font-bold leading-tight ${className}`}>
      CodeBy<span style={{ color: "var(--xm-primary)" }}>Xolve</span>
    </span>
  );
}
