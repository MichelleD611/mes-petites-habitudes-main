export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <g className="fill-primary-foreground">
        <rect x="13" y="38" width="10" height="13" rx="4" />
        <rect x="27" y="28" width="10" height="23" rx="4" />
        <rect x="41" y="16" width="10" height="35" rx="4" />
      </g>
    </svg>
  );
}
