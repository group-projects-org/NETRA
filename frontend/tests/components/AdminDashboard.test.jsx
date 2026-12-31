import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminDashboard from "../../src/components/admin/AdminDashboard";
import { ThemeProvider } from "../../src/context/ThemeContext";

// The page reads the API address once, when the module loads, so set it before the imports run.
vi.hoisted(() => {
  import.meta.env.VITE_NODE_API_URL = "http://localhost:5001";
});

const json = (body) => ({ ok: true, status: 200, json: async () => body });
const examinersOf = (department, id) => json({ success: true, data: [{ id, full_name: `${department} examiner` }] });

const openPage = (label) =>
  fireEvent.click(within(screen.getByRole("complementary")).getByRole("button", { name: label }));

function createEvent({ title, date }) {
  fireEvent.click(screen.getByRole("button", { name: "Create Event" }));
  fireEvent.change(screen.getByPlaceholderText(/centre allocation/i), { target: { value: title } });
  if (date) fireEvent.change(screen.getByLabelText(/^date/i), { target: { value: date } });
  fireEvent.submit(screen.getByPlaceholderText(/centre allocation/i).closest("form"));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 31, 15, 0));
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AdminDashboard />
    </MemoryRouter>,
    { wrapper: ThemeProvider }
  );
}

describe("AdminDashboard calendar and events", () => {
  it("opens on the current month and suggests today for a new event", () => {
    renderDashboard();
    expect(screen.getByRole("heading", { name: "December 2026" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Create Event" }));
    expect(screen.getByLabelText(/^date/i)).toHaveValue("2026-12-31");
  });

  it("suggests a real date when the viewed month is shorter", () => {
    renderDashboard();
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    fireEvent.click(screen.getByRole("button", { name: "Create Event" }));

    expect(screen.getByLabelText(/^date/i)).toHaveValue("2027-02-28");
  });

  it("refuses to announce an event on a past date", () => {
    renderDashboard();
    createEvent({ title: "Briefing", date: "2026-12-30" });

    expect(screen.getByRole("alert")).toHaveTextContent(/past/i);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("lists every upcoming event with View all, and the form stays usable", async () => {
    let id = 100;
    fetch.mockImplementation(async () => json({ success: true, data: { eventId: (id += 1) } }));
    renderDashboard();
    for (let i = 1; i <= 5; i += 1) {
      createEvent({ title: `Briefing ${i}`, date: `2027-01-0${i}` });
      await waitFor(() => expect(screen.queryByPlaceholderText(/centre allocation/i)).not.toBeInTheDocument());
    }
    const card = screen.getByRole("heading", { name: "Upcoming Events" }).closest(".panel");
    expect(within(card).queryByText("Briefing 5")).not.toBeInTheDocument();

    fireEvent.click(within(card).getByRole("button", { name: /view all/i }));
    expect(within(card).getByText("Briefing 5")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Create Event" }));
    const title = screen.getByPlaceholderText(/centre allocation/i);
    fireEvent.change(title, { target: { value: "B" } });
    expect(title).toBeInTheDocument();
  });

  it("gives sample and real rows different keys", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    fetch.mockResolvedValue(json({ success: true, data: { eventId: 1, notificationId: 1 } }));
    renderDashboard();
    createEvent({ title: "Briefing" });

    await waitFor(() => expect(screen.queryByPlaceholderText(/centre allocation/i)).not.toBeInTheDocument());
    expect(consoleError.mock.calls.flat().join(" ")).not.toMatch(/same key/i);
  });
});

describe("AdminDashboard notifications", () => {
  it("lists examiners for the department chosen last, even if an earlier reply arrives later", async () => {
    const pending = {};
    fetch.mockImplementation((url) => new Promise((resolve) => {
      pending[new URL(url).searchParams.get("department")] = resolve;
    }));
    renderDashboard();
    fireEvent.click(screen.getByRole("button", { name: "Send Notification" }));
    fireEvent.change(screen.getByLabelText(/notify recipients/i), { target: { value: "DEPARTMENT_WISE" } });
    fireEvent.change(screen.getByLabelText(/^department/i), { target: { value: "Computer Science" } });
    fireEvent.change(screen.getByLabelText(/^department/i), { target: { value: "Electronics" } });

    await act(async () => pending.Electronics(examinersOf("Electronics", 2)));
    await act(async () => pending["Computer Science"](examinersOf("Computer Science", 1)));

    expect(screen.getByText("Electronics examiner")).toBeInTheDocument();
    expect(screen.queryByText("Computer Science examiner")).not.toBeInTheDocument();
  });

  it("does not close a new notification after the previous one was sent", async () => {
    vi.useFakeTimers();
    fetch.mockResolvedValue(json({ success: true, data: { notificationId: 9 } }));
    renderDashboard();
    fireEvent.click(screen.getByRole("button", { name: "Send Notification" }));
    fireEvent.change(screen.getByLabelText(/notification title/i), { target: { value: "Hello" } });
    fireEvent.change(screen.getByLabelText(/^message/i), { target: { value: "World" } });
    await act(async () => fireEvent.submit(screen.getByLabelText(/^message/i).closest("form")));

    fireEvent.click(screen.getByRole("button", { name: "Close notification modal" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Send Notification" })[0]);
    act(() => vi.advanceTimersByTime(2000));

    expect(screen.getByRole("heading", { name: "Create Notification" })).toBeInTheDocument();
  });
});

describe("AdminDashboard profile", () => {
  const required = { "phone number": "9876543210", "email address": "admin@example.com", organization: "NTA", department: "Exams" };

  it("keeps saved changes for the rest of the session and says when the required fields are done", () => {
    renderDashboard();
    openPage("Admin Profile");
    for (const [field, value] of Object.entries(required)) {
      fireEvent.change(screen.getByPlaceholderText(`Enter ${field}`), { target: { value } });
    }
    expect(screen.getByText("Required fields complete")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    openPage("Dashboard");
    openPage("Admin Profile");
    expect(screen.getByPlaceholderText("Enter organization")).toHaveValue("NTA");
  });
});
