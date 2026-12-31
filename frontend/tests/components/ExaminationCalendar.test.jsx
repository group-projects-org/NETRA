import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ExaminationCalendar from "../../src/components/examiner/ExaminationCalendar";

const event = (id, title, date) => ({ id, title, event_date: date, start_time: "10:00:00", end_time: "11:00:00" });

describe("ExaminationCalendar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 15, 9, 0));
  });

  afterEach(() => vi.useRealTimers());

  it("opens on the next event, not on one that has passed", () => {
    render(<ExaminationCalendar officialEvents={[event(1, "Old briefing", "2026-03-02"), event(2, "Next briefing", "2027-01-08")]} />);

    expect(screen.getByRole("heading", { name: "January 2027" })).toBeInTheDocument();
    expect(screen.getByText("Next briefing")).toBeInTheDocument();
  });

  it("stays on today when every event has passed", () => {
    render(<ExaminationCalendar officialEvents={[event(1, "Old briefing", "2026-03-02")]} />);
    expect(screen.getByRole("heading", { name: "December 2026" })).toBeInTheDocument();
  });

  it("stays on the month the examiner is viewing when events refresh", () => {
    const { rerender } = render(<ExaminationCalendar officialEvents={[event(1, "Next briefing", "2027-01-08")]} />);
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    rerender(<ExaminationCalendar officialEvents={[event(1, "Next briefing", "2027-01-08")]} />);

    expect(screen.getByRole("heading", { name: "February 2027" })).toBeInTheDocument();
  });

  it("keeps the date the examiner picked when events arrive late", () => {
    const { rerender } = render(<ExaminationCalendar officialEvents={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "20" }));
    rerender(<ExaminationCalendar officialEvents={[event(1, "Next briefing", "2027-01-08")]} />);

    expect(screen.getByRole("heading", { name: "20 Dec 2026" })).toBeInTheDocument();
  });

  it("saves a reminder on the date shown when its form was opened, even if events arrive meanwhile", () => {
    const onRemindersChange = vi.fn();
    const { rerender } = render(<ExaminationCalendar officialEvents={[]} onRemindersChange={onRemindersChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Add reminder" }));
    rerender(<ExaminationCalendar officialEvents={[event(1, "Next briefing", "2027-01-08")]} onRemindersChange={onRemindersChange} />);
    fireEvent.change(screen.getByPlaceholderText("Reminder title"), { target: { value: "Call the office" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onRemindersChange).toHaveBeenCalledWith([expect.objectContaining({ title: "Call the office", date: "2026-12-15" })]);
  });

  it("does not reopen an event that was closed while loading", async () => {
    let finishLoading;
    const onFetchEventDetail = () => new Promise((resolve) => { finishLoading = resolve; });
    render(<ExaminationCalendar officialEvents={[event(1, "Next briefing", "2026-12-15")]} onFetchEventDetail={onFetchEventDetail} />);

    fireEvent.click(screen.getByRole("button", { name: /next briefing/i }));
    fireEvent.click(screen.getByRole("button", { name: "Close event details" }));
    await act(async () => finishLoading(event(1, "Next briefing", "2026-12-15")));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
