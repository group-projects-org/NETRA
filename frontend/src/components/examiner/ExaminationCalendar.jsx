import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus, Trash2, X, MapPin } from "lucide-react";
import { formatTime12Hr, toISODate } from "../common/dates";
import describeError from "../common/describeError";

export default function ExaminationCalendar({ officialEvents = [], loading = false, error = "", onFetchEventDetail, reminders = [], onRemindersChange }) {
  const [month, setMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => toISODate(new Date()));
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");

  // Event detail modal state for GET /api/events/:id
  const [activeEventDetail, setActiveEventDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const latestDetailRequest = useRef(0);

  // Open on the next official event, unless the examiner has already picked a date or month.
  const viewChosen = useRef(false);
  useEffect(() => {
    if (viewChosen.current) return;
    const today = toISODate(new Date());
    const nextDate = officialEvents.map((event) => event.event_date).filter((date) => date >= today).sort()[0];
    if (!nextDate) return;

    viewChosen.current = true;
    const [y, m] = nextDate.split("-").map(Number);
    setMonth(new Date(y, m - 1, 1));
    setSelectedDate(nextDate);
  }, [officialEvents]);

  const allEvents = useMemo(() => {
    const mappedOfficial = officialEvents.map((ev) => ({
      id: `official-${ev.id}`,
      rawId: ev.id,
      title: ev.title,
      date: ev.event_date,
      startTime: ev.start_time,
      endTime: ev.end_time,
      message: ev.message,
      type: "exam",
      owner: "admin",
    }));
    return [...mappedOfficial, ...reminders];
  }, [officialEvents, reminders]);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const days = useMemo(() => {
    const offset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
    const total = new Date(year, monthIndex + 1, 0).getDate();

    return [
      ...Array(offset).fill(null),
      ...Array.from({ length: total }, (_, index) => index + 1)
    ];
  }, [year, monthIndex]);

  const monthLabel = month.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

  const selectedEvents = allEvents.filter((event) => event.date === selectedDate);

  const closeEventDetail = () => {
    latestDetailRequest.current += 1;
    setActiveEventDetail(null);
  };

  const changeMonth = (offset) => {
    viewChosen.current = true;
    setMonth(new Date(year, monthIndex + offset, 1));
    setSelectedDate("");
    setShowForm(false);
    closeEventDetail();
  };

  const addReminder = (event) => {
    event.preventDefault();
    if (!title.trim() || !selectedDate) return;

    onRemindersChange([
      ...reminders,
      {
        id: crypto.randomUUID(),
        title: title.trim(),
        date: selectedDate,
        type: "personal",
        owner: "examiner"
      }
    ]);

    setTitle("");
    setShowForm(false);
  };

  const removeReminder = (id) => {
    onRemindersChange(reminders.filter((event) => event.id !== id));
  };

  const handleOpenOfficialEvent = async (eventItem) => {
    if (!onFetchEventDetail) return;
    const request = latestDetailRequest.current += 1;
    // False once the examiner has closed this event or opened another one.
    const isCurrent = () => request === latestDetailRequest.current;
    setDetailLoading(true);
    setDetailError("");
    setActiveEventDetail(eventItem);

    try {
      const fullDetails = await onFetchEventDetail(eventItem.rawId);
      if (fullDetails && isCurrent()) {
        setActiveEventDetail({
          ...eventItem,
          title: fullDetails.title,
          date: fullDetails.event_date,
          startTime: fullDetails.start_time,
          endTime: fullDetails.end_time,
          message: fullDetails.message,
          createdAt: fullDetails.created_at,
        });
      }
    } catch (err) {
      if (isCurrent()) setDetailError(describeError(err, "Unable to load event details."));
    } finally {
      if (isCurrent()) setDetailLoading(false);
    }
  };

  return (
    <>
    <section className="panel overflow-hidden">
      <div className="panel__header">
        <h2 className="panel__title">
          <CalendarDays size={18} />
          Examination Calendar
        </h2>
        {loading && <span className="text-2xs text-secondary">Syncing...</span>}
      </div>

      <div className="p-4">
        {error && (
          <p className="alert alert--error mb-3 text-xs">{error}</p>
        )}

        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text">{monthLabel}</h3>
          <div className="flex gap-1">
            <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)} className="icon-button icon-button--outline">
              <ChevronLeft size={16} />
            </button>
            <button type="button" aria-label="Next month" onClick={() => changeMonth(1)} className="icon-button icon-button--outline">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-y-2">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <div key={day} className="py-1 text-center font-mono text-2xs font-medium text-secondary">{day}</div>
          ))}

          {days.map((day, index) => {
            if (!day) return <div key={`empty-${index}`} />;

            const date = toISODate(new Date(year, monthIndex, day));
            const hasEvents = allEvents.some((event) => event.date === date);
            const selected = selectedDate === date;

            return (
              <button
                key={date}
                type="button"
                onClick={() => {
                  viewChosen.current = true;
                  setSelectedDate(date);
                  setShowForm(false);
                  closeEventDetail();
                }}
                className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-xs transition ${selected ? "bg-accent font-bold text-accent-text" : "text-secondary hover:bg-accent/10 hover:text-accent"}`}
              >
                {day}
                {hasEvents && <span className={`absolute bottom-1 h-1 w-1 rounded-full ${selected ? "bg-accent-text" : "bg-accent"}`} />}
              </button>
            );
          })}
        </div>

        <div className="mt-4 border-t border-border/60 pt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-text">
              {selectedDate ? new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Select a date"}
            </h4>
            <button type="button" disabled={!selectedDate} onClick={() => { viewChosen.current = true; setShowForm((current) => !current); }} className="link">
              <Plus size={13} /> Add reminder
            </button>
          </div>

          {showForm && (
            <form onSubmit={addReminder} className="mb-3 flex gap-2">
              <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Reminder title" maxLength={100} required className="field min-w-0 flex-1 py-2 text-xs" />
              <button type="submit" className="button button--primary button--sm">Save</button>
            </form>
          )}

          <div className="space-y-3">
            {selectedEvents.map((event) => event.owner === "admin" ? (
              <button
                key={event.id}
                type="button"
                onClick={() => handleOpenOfficialEvent(event)}
                className="flex w-full items-start gap-2.5 rounded-lg p-1.5 text-left hover:bg-accent/5"
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-text">{event.title}</span>
                  <span className="mt-1 block text-2xs capitalize text-secondary">
                    {`Official event${event.startTime ? ` · ${formatTime12Hr(event.startTime)}` : ""}`}
                  </span>
                </span>
              </button>
            ) : (
              <div key={event.id} className="flex items-start gap-2.5 rounded-lg p-1.5">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-success" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-text">{event.title}</p>
                  <p className="mt-1 text-2xs capitalize text-secondary">{event.type} · Personal reminder</p>
                </div>
                <button
                  type="button"
                  aria-label="Delete reminder"
                  onClick={() => removeReminder(event.id)}
                  className="icon-button icon-button--danger h-7 w-7"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}

            {selectedEvents.length === 0 && (
              <p className="inset px-3 py-4 text-center text-xs text-secondary">No events scheduled for this date.</p>
            )}
          </div>
        </div>
      </div>
    </section>

    {activeEventDetail && (
      <div className="modal-overlay" onClick={closeEventDetail}>
        <div role="dialog" aria-modal="true" aria-labelledby="event-detail-title" className="modal max-w-lg" onClick={(event) => event.stopPropagation()}>
          <div className="modal__header">
            <div>
              <p className="section-label">Official examination event</p>
              <h3 id="event-detail-title" className="modal__title mt-1.5">{activeEventDetail.title}</h3>
            </div>
            <button type="button" aria-label="Close event details" onClick={closeEventDetail} className="icon-button">
              <X size={19} />
            </button>
          </div>

          <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
            {detailLoading ? (
              <div className="py-8 text-center text-sm text-secondary">Loading event details...</div>
            ) : detailError ? (
              <p className="alert alert--error">{detailError}</p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="inset p-3.5">
                    <div className="eyebrow flex items-center gap-2"><CalendarDays size={15} className="text-accent" /> Event date</div>
                    <p className="mt-2 text-sm font-semibold text-text">{activeEventDetail.date ? new Date(`${activeEventDetail.date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "Date not available"}</p>
                  </div>
                  <div className="inset p-3.5">
                    <div className="eyebrow flex items-center gap-2"><Clock size={15} className="text-accent" /> Event time</div>
                    <p className="mt-2 text-sm font-semibold text-text">{activeEventDetail.startTime || activeEventDetail.endTime ? `${formatTime12Hr(activeEventDetail.startTime)} → ${formatTime12Hr(activeEventDetail.endTime)}` : "Time not available"}</p>
                  </div>
                </div>
                <div className="panel panel--accent p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-accent"><MapPin size={15} /> Instructions / Venue</div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-secondary">{activeEventDetail.message || "No additional instructions provided."}</p>
                </div>
              </>
            )}
          </div>

          <div className="modal__footer">
            <button type="button" onClick={closeEventDetail} className="button button--primary button--sm">Close</button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}