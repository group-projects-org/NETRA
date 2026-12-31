import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SchedulePage from "../../src/components/admin/SchedulePage";

// The page reads the API address once, when the module loads, so set it before the imports run.
vi.hoisted(() => {
  import.meta.env.VITE_NODE_API_URL = "http://localhost:5001";
});

const json = (body) => ({ ok: true, status: 200, json: async () => body });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 31, 15, 0));
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const type = (placeholder, value) =>
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

describe("SchedulePage", () => {
  it("refuses a deadline that has passed, next to the submit button", () => {
    const { container } = render(<SchedulePage schedules={[]} setSchedules={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Add Exam" }));
    type(/jee main/i, "Entrance Exam");
    type("e.g. Physics", "Physics");
    type("e.g. 100", "5");
    fireEvent.change(container.querySelector('input[type="date"]'), { target: { value: "2026-12-31" } });
    fireEvent.change(container.querySelector('input[type="time"]'), { target: { value: "14:00" } });
    fireEvent.submit(container.querySelector("form"));

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(/deadline must be in the future/i);
    expect(alert.nextElementSibling).toContainElement(screen.getByRole("button", { name: /create & assign/i }));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("lists examiners for the department chosen last, even if an earlier reply arrives later", async () => {
    const pending = {};
    fetch.mockImplementation((url) => new Promise((resolve) => {
      pending[new URL(url).searchParams.get("department")] = resolve;
    }));
    render(<SchedulePage schedules={[]} setSchedules={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Add Exam" }));
    fireEvent.click(screen.getByRole("button", { name: /department-wise/i }));
    const select = screen.getByRole("option", { name: "Electronics" }).closest("select");
    fireEvent.change(select, { target: { value: "Computer Science" } });
    fireEvent.change(select, { target: { value: "Electronics" } });

    await act(async () => pending.Electronics(json({ success: true, data: [{ id: 2, full_name: "Electronics examiner" }] })));
    await act(async () => pending["Computer Science"](json({ success: true, data: [{ id: 1, full_name: "Computing examiner" }] })));

    expect(screen.getByText("Electronics examiner")).toBeInTheDocument();
    expect(screen.queryByText("Computing examiner")).not.toBeInTheDocument();
  });
});
