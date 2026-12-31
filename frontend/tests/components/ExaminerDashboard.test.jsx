import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ExaminerDashboard from "../../src/components/examiner/ExaminerDashboard";
import Login from "../../src/components/Login";
import { ThemeProvider } from "../../src/context/ThemeContext";

vi.mock("socket.io-client", () => ({
  io: () => ({ on: vi.fn(), disconnect: vi.fn() }),
}));

const TODAY = new Date(2026, 11, 15, 9, 0);

const blueprint = (id, overrides = {}) => ({
  blueprintId: id,
  examName: `Entrance Exam ${id}`,
  subject: "Physics",
  totalMarks: 8,
  marksMode: "UNIFORM",
  marksPerQuestion: 4,
  deadline: "2027-01-10 17:00:00",
  distributionType: "ALL",
  status: "Assigned",
  sections: [{ topicName: "Optics", easyQuestions: 1, mediumQuestions: 1, hardQuestions: 0 }],
  ...overrides,
});

let responses;

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={["/examiner/dashboard"]}>
      <Routes>
        <Route path="/" element={<p>Public home</p>} />
        <Route path="/login" element={<Login />} />
        <Route path="/examiner/dashboard" element={<ExaminerDashboard />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: ThemeProvider }
  );
}

const openPage = (label) =>
  fireEvent.click(within(screen.getByRole("complementary")).getByRole("button", { name: label }));

function fillQuestion(text) {
  fireEvent.change(screen.getByPlaceholderText(/type the question clearly/i), { target: { value: text } });
  ["A", "B", "C", "D"].forEach((letter) =>
    fireEvent.change(screen.getByPlaceholderText(`Enter option ${letter}`), { target: { value: `Answer ${letter}` } })
  );
  fireEvent.click(screen.getByRole("button", { name: /mark option A as correct/i }));
  fireEvent.click(screen.getByRole("button", { name: /add question/i }));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(TODAY);
  vi.stubEnv("VITE_NODE_API_URL", "http://localhost:5001");

  // The same keys and fields that Login stores from the API's login response.
  sessionStorage.setItem("netra_examiner_token", "header.payload.signature");
  sessionStorage.setItem(
    "netra_examiner",
    JSON.stringify({ id: 7, examinerId: "EXM-20318", fullName: "Dr. Priya Sharma", email: "priya@example.com", mustChangePassword: false })
  );

  responses = {
    "/api/examiner/blueprints": { success: true, data: [blueprint(1)] },
    "/api/events/my-events": { success: true, data: [] },
    "/api/notifications/my-notifications": { success: true, data: [] },
    "/api/notifications/unread-count": { success: true, unreadCount: 0 },
  };
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const body = responses[new URL(url).pathname];
    return body.status
      ? { ok: false, status: body.status, json: async () => ({ success: false, message: body.message }) }
      : { ok: true, status: 200, json: async () => body };
  }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe("ExaminerDashboard session", () => {
  it("greets the examiner who logged in", async () => {
    renderDashboard();

    expect(await screen.findByRole("heading", { name: "Welcome back, Dr. Priya Sharma" })).toBeInTheDocument();
    expect(screen.getByText(/EXM-20318/)).toBeInTheDocument();
  });

  it("removes the login token on logout", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderDashboard();
    await screen.findAllByText("Entrance Exam 1");

    openPage("Logout");

    expect(await screen.findByText("Public home")).toBeInTheDocument();
    expect(sessionStorage.getItem("netra_examiner_token")).toBeNull();
    expect(sessionStorage.getItem("netra_examiner")).toBeNull();
  });

  it("stays on the home page when a request finishes after logout", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const answer = fetch.getMockImplementation();
    const pending = [];
    fetch.mockImplementation((url) => new Promise((resolve) => pending.push(() => resolve(answer(url)))));
    renderDashboard();

    openPage("Logout");
    await act(async () => pending.forEach((finish) => finish()));

    expect(screen.getByText("Public home")).toBeInTheDocument();
  });

  it("offers a new login when the token expires, without discarding written questions", async () => {
    renderDashboard();
    fireEvent.click(await screen.findByRole("button", { name: "Create questions" }));
    fillQuestion("What bends light?");

    for (const path of Object.keys(responses)) {
      responses[path] = { status: 401, message: "Invalid or expired token." };
    }
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    const signInAgain = await screen.findByRole("button", { name: /sign in again/i });
    expect(screen.getByText("What bends light?")).toBeInTheDocument();

    fireEvent.click(signInAgain);
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(sessionStorage.getItem("netra_examiner_token")).toBeNull();
  });

  it("returns to login when nobody is logged in", async () => {
    sessionStorage.clear();
    renderDashboard();

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });
});

describe("ExaminerDashboard question writing", () => {
  it("opens the question form for the chosen assignment", async () => {
    renderDashboard();
    fireEvent.click(await screen.findByRole("button", { name: "Create questions" }));

    expect(screen.getByRole("heading", { name: "Entrance Exam 1" })).toBeInTheDocument();
    expect(screen.getByText(/due 10 jan 2027/i)).toBeInTheDocument();
    expect(screen.getByText("2 more questions required")).toBeInTheDocument();
    expect(screen.queryByText("Computer Networks")).not.toBeInTheDocument();
  });

  it("asks for an assignment when none has been chosen", async () => {
    renderDashboard();
    await screen.findAllByText("Entrance Exam 1");
    openPage("Create Questions");

    expect(screen.queryByText("Computer Networks")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /choose an assignment/i }));
    expect(screen.getByRole("heading", { name: "My Assignments" })).toBeInTheDocument();
  });

  it("keeps each assignment's questions when the examiner visits other pages", async () => {
    responses["/api/examiner/blueprints"].data = [blueprint(1), blueprint(2)];
    renderDashboard();
    fireEvent.click((await screen.findAllByRole("button", { name: "Create questions" }))[0]);
    fillQuestion("What bends light?");

    openPage("Assignments");
    fireEvent.click(screen.getAllByRole("button", { name: /create questions/i }).at(-1));
    expect(screen.getByRole("heading", { name: "Entrance Exam 2" })).toBeInTheDocument();
    expect(screen.queryByText("What bends light?")).not.toBeInTheDocument();

    openPage("Dashboard");
    fireEvent.click(screen.getAllByRole("button", { name: "Create questions" })[0]);
    expect(screen.getByText("What bends light?")).toBeInTheDocument();
  });
});

describe("ExaminerDashboard overview", () => {
  it("shows the next real event instead of a sample exam", async () => {
    responses["/api/events/my-events"].data = [
      { id: 1, title: "Finished briefing", event_date: "2026-12-15", start_time: "07:00:00", end_time: "08:00:00" },
      { id: 2, title: "Centre briefing", event_date: "2026-12-20", start_time: "14:30:00", end_time: "15:30:00" },
    ];
    renderDashboard();

    const card = (await screen.findByRole("heading", { name: "Upcoming Examination Schedule" })).closest(".panel");
    expect(await within(card).findByText("Centre briefing")).toBeInTheDocument();
    expect(within(card).getByText(/2:30 PM/)).toBeInTheDocument();
    expect(screen.queryByText("National Eligibility Test")).not.toBeInTheDocument();
  });

  it("doesn't claim the schedule is empty when it couldn't be loaded", async () => {
    responses["/api/events/my-events"] = { status: 500, message: "Server error." };
    responses["/api/examiner/blueprints"] = { status: 500, message: "Server error." };
    renderDashboard();

    expect(await screen.findByText("Unable to load the schedule.")).toBeInTheDocument();
    expect(screen.getByText("Unable to load deadlines.")).toBeInTheDocument();
  });

  it("leaves past deadlines out of Upcoming Deadlines", async () => {
    responses["/api/examiner/blueprints"].data = [
      blueprint(1, { subject: "Old History", deadline: "2026-11-01 17:00:00" }),
      blueprint(2, { subject: "Chemistry" }),
    ];
    renderDashboard();

    const card = (await screen.findByRole("heading", { name: "Upcoming Deadlines" })).closest(".panel");
    expect(await within(card).findByText("Chemistry")).toBeInTheDocument();
    expect(within(card).queryByText("Old History")).not.toBeInTheDocument();
  });

  it("finds assignments by topic", async () => {
    responses["/api/examiner/blueprints"].data = [
      blueprint(1),
      blueprint(2, { sections: [{ topicName: "Thermodynamics", easyQuestions: 1, mediumQuestions: 0, hardQuestions: 0 }] }),
    ];
    renderDashboard();
    await screen.findAllByText("Entrance Exam 1");

    fireEvent.change(screen.getByPlaceholderText(/search assigned exams/i), { target: { value: "thermo" } });

    expect(screen.getByRole("heading", { name: "Entrance Exam 2" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Entrance Exam 1" })).not.toBeInTheDocument();
  });

  it("keeps calendar reminders while the examiner uses the rest of the dashboard", async () => {
    renderDashboard();
    await screen.findAllByText("Entrance Exam 1");
    fireEvent.click(screen.getByRole("button", { name: /add reminder/i }));
    fireEvent.change(screen.getByPlaceholderText("Reminder title"), { target: { value: "Call the centre" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText("Call the centre")).toBeInTheDocument();

    openPage("Assignments");
    openPage("Dashboard");
    expect(screen.getByText("Call the centre")).toBeInTheDocument();
  });

  it("keeps saved profile changes for the rest of the session", async () => {
    renderDashboard();
    await screen.findAllByText("Entrance Exam 1");
    openPage("Profile");
    for (const [field, value] of [["phone number", "9876543210"], ["organization", "NTA"], ["department", "Physics"]]) {
      fireEvent.change(screen.getByPlaceholderText(`Enter ${field}`), { target: { value } });
    }
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    openPage("Dashboard");
    openPage("Profile");
    await waitFor(() => expect(screen.getByPlaceholderText("Enter organization")).toHaveValue("NTA"));
  });
});
