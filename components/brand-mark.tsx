// The app's own mark: a small microphone. app/icon.svg is the same drawing on
// a red tile.
export function MicMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      aria-hidden
      width={(size * 22) / 28}
      height={size}
      viewBox="0 0 22 28"
      className="shrink-0"
    >
      <rect x="6" y="1" width="10" height="16" rx="5" fill="#d93a2b" />
      <path
        d="M2 12a9 9 0 0 0 18 0M11 21v5M6 26.5h10"
        fill="none"
        stroke="#1d1714"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
