import { CalendarDays } from "lucide-react";
import { formatTime12Hr } from "../common/dates";

export default function UpcomingSchedule({ Card, SectionHeader, events = [], loading = false, error = "" }) {
  const now = new Date();
  const nextEvent = events
    .filter((event) => new Date(`${event.event_date}T${event.end_time}`) > now)
    .sort((a, b) => `${a.event_date} ${a.start_time}`.localeCompare(`${b.event_date} ${b.start_time}`))[0];
  const date = nextEvent && new Date(`${nextEvent.event_date}T12:00:00`);

  return (
    <Card>
      <SectionHeader icon={CalendarDays} title="Upcoming Examination Schedule" />

      <div className="p-4">
        {nextEvent ? (
          <div className="inset flex overflow-hidden">
            <div className="flex w-[92px] flex-col items-center justify-center border-r border-border/60 bg-accent/10 py-4">
              <span className="text-2xs text-secondary">{date.getDate()}</span>
              <span className="text-lg font-bold text-accent">{date.toLocaleString("en-US", { month: "short" })}</span>
              <span className="text-2xs text-secondary">{date.getFullYear()}</span>
            </div>

            <div className="min-w-0 flex-1 px-4 py-3">
              <div className="text-xs font-semibold text-text">{nextEvent.title}</div>
              <div className="mt-2 text-2xs text-secondary">
                Time: <strong className="font-medium text-text">{formatTime12Hr(nextEvent.start_time)} – {formatTime12Hr(nextEvent.end_time)}</strong>
              </div>
            </div>
          </div>
        ) : (
          <p className="py-3 text-center text-sm text-secondary">
            {loading ? "Loading schedule..." : error ? "Unable to load the schedule." : "No upcoming examinations scheduled."}
          </p>
        )}
      </div>
    </Card>
  );
}
