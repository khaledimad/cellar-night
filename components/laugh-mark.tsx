// The app's own mark: a laughing face. Same drawing as app/icon.svg.
export function LaughMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="14" fill="#d93a2b" />
      <circle cx="32" cy="33" r="21" fill="#fbf7f2" />
      <path
        d="M19 27q4-6 8 0M37 27q4-6 8 0"
        fill="none"
        stroke="#1d1714"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M19 35h26a13 13 0 0 1-26 0z" fill="#1d1714" />
      <path d="M25 44.5a9 6 0 0 1 14 0a13 13 0 0 1-14 0z" fill="#d93a2b" />
    </svg>
  );
}
