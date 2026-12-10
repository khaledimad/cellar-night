// The app's own mark: a stage microphone tilted on its stand. app/icon.svg is
// the same drawing in white on a black tile. tone "light" is for the dark header.
export function MicMark({
  size = 30,
  tone = "dark",
}: {
  size?: number;
  tone?: "dark" | "light";
}) {
  const head = tone === "light" ? "#ffffff" : "#1d1714";
  const cut = tone === "light" ? "#1b1b1b" : "#fbf7f2";
  return (
    <svg
      aria-hidden
      width={(size * 30) / 36}
      height={size}
      viewBox="0 0 30 36"
      className="shrink-0"
    >
      <g transform="rotate(-30 15 13)">
        <circle cx="15" cy="7" r="6" fill={head} />
        <path d="M9.6 5.4h10.8M9.4 8.4h11.2M12.6 1.6v10.8M17.4 1.6v10.8" stroke={cut} strokeWidth="1" fill="none" />
        <rect x="10.6" y="12.4" width="8.8" height="2.6" rx="1" fill="#d93a2b" />
        <path d="M11.6 15.4h6.8l-1.5 11h-3.8z" fill={head} />
      </g>
      <path d="M20 25.5 15.5 33M15.5 23.5V34M8.5 35h14" fill="none" stroke={head} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
