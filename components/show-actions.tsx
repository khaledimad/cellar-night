import { bookingUrl } from "@/lib/booking";
import { seatStatus } from "@/lib/queries/seat-status";

// Seat status text, empty when seat counts have not loaded.
export function SeatText({
  capacity,
  booked,
}: {
  capacity: number | null;
  booked: number | null;
}) {
  const status = seatStatus({ capacity, booked });
  if (status.kind === "unknown") return <span />;
  return (
    <span
      className={`text-sm font-semibold ${
        status.kind === "full" ? "text-brand" : "text-good"
      }`}
    >
      {status.label}
    </span>
  );
}

// Book button, or standby details for a sold-out show.
export function BookLink({
  showDate,
  showTime,
  capacity,
  booked,
}: {
  showDate: string;
  showTime: string;
  capacity: number | null;
  booked: number | null;
}) {
  const full = seatStatus({ capacity, booked }).kind === "full";
  return (
    <a
      href={bookingUrl(showDate, showTime)}
      target="_blank"
      rel="noopener noreferrer"
      className={`shrink-0 ${full ? "btn-ghost" : "btn-brand"}`}
    >
      {full ? "Standby details" : "Book"}
    </a>
  );
}
