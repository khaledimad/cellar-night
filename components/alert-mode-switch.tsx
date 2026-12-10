import { setAlertModeAction } from "@/app/actions/settings";

const CHOICES = [
  { mode: "now", label: "Right away" },
  { mode: "daily", label: "Once a day" },
] as const;

// The one alert setting: how often the emails come.
export function AlertModeSwitch({ mode }: { mode: "now" | "daily" }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted">Email me</span>
      <div role="group" aria-label="How often to email" className="flex rounded-full bg-chip p-0.5">
        {CHOICES.map((c) => (
          <form key={c.mode} action={setAlertModeAction.bind(null, c.mode)}>
            <button
              type="submit"
              aria-pressed={mode === c.mode}
              className={`rounded-full px-3 py-1.5 font-semibold ${
                mode === c.mode ? "bg-ink text-white" : "text-muted"
              }`}
            >
              {c.label}
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
