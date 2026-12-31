import { useRef, useState } from "react";
import SchedulePage from "./SchedulePage";
import { Activity, Bell, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, LayoutDashboard, Loader2, LogOut, Menu, Plus, Search, Send, UserCheck, Users, X, } from "lucide-react";
import ThemeToggle from "../ThemeToggle";
import Brand from "../common/Brand";
import AdminProfile from "./AdminProfile";
import AddExaminer from "./AddExaminer";
import { toISODate } from "../common/dates";
import describeError from "../common/describeError";
const admin = {
  name: "Mr. John Doe",
  id: "ADM-00001",
  role: "Administrator",
};

// Frontend .env: VITE_NODE_API_URL=http://localhost:5001
const API_BASE_URL = import.meta.env.VITE_NODE_API_URL?.replace(/\/$/, "");

// Keep these values aligned with the department names stored in the examiners table.
const DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Mechanical Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Other",
];

const initialExaminers = [
  {
    id: "EXM-20317",
    name: "Dr. Arvind Kumar",
    department: "Science & Technology",
    status: "Approved",
  },
  {
    id: "EXM-20318",
    name: "Dr. Priya Sharma",
    department: "Mathematics",
    status: "Pending",
  },

];

// Sample rows use text ids so they can't clash with the numeric ids of real records.
const initialSchedules = [
  {
    id: "sample-1",
    examination: "National Eligibility Test",
    date: "15 Oct 2026",
    time: "10:00 AM",
    slot: "Slot A",
    duration: "3 Hours",
  },
  {
    id: "sample-2",
    examination: "State Services Prelims",
    date: "20 Oct 2026",
    time: "02:00 PM",
    slot: "Slot B",
    duration: "3 Hours",
  },
];

const initialNotifications = [
  {
    id: "sample-1",
    title: "System ready",
    message: "N.E.T.R.A. Admin Portal is ready.",
    time: "Today",
  },
  {
    id: "sample-2",
    title: "System ready",
    message: "Reminder: Check the system settings.",
    time: "Today",
  },
  {
    id: "sample-3",
    title: "System ready",
    message: "Reminder: Update your profile information.",
    time: "Today",
  },
];

function Card({ children, className = "" }) {
  return (
    <div
      className={`panel ${className}`}
    >
      {children}
    </div>
  );
}

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="panel__header">
      <h2 className="panel__title">
        <Icon size={18} />
        {title}
      </h2>
    </div>
  );
}

function StatCard({ icon: Icon, count, title, subtitle }) {
  return (
    <div className="panel p-5">
      <div className="icon-tile">
        <Icon size={20} />
      </div>

      <div className="mt-3 text-2xl font-extrabold leading-none text-text">
        {count}
      </div>

      <div className="mt-2 text-sm font-semibold text-text">
        {title}
      </div>

      <div className="mt-1 text-xs text-secondary">
        {subtitle}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [view, setView] = useState("dashboard");
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [examiners, setExaminers] = useState(initialExaminers);
  const [schedules, setSchedules] = useState(initialSchedules);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [calendarEvents, setCalendarEvents] = useState([
    // { id: 1, day: 6, month: 9, year: 2026, title: "Exam Commencement - NET", time: "10:00 AM", recipients: "All Examiners, Superintendents" },
    // { id: 2, day: 15, month: 9, year: 2026, title: "National Eligibility Test", time: "10:00 AM", recipients: "All Examiners" },
    // { id: 3, day: 15, month: 9, year: 2026, title: "PM Admin Meeting", time: "02:00 PM", recipients: "Superintendents" },
    // { id: 4, day: 20, month: 9, year: 2026, title: "State Services Prelims", time: "02:00 PM", recipients: "All Examiners, Superintendents" },
    // { id: 5, day: 28, month: 9, year: 2026, title: "UGC NET", time: "09:30 AM", recipients: "All Examiners, Superintendents" },
  ]);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [eventTitle, setEventTitle] = useState("");
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: "",
    date: toISODate(new Date()),
    startTime: "10:00",
    endTime: "13:00",
    audienceType: "ALL_EXAMINERS",
    message: "",
  });
  const [eventMessage, setEventMessage] = useState("");
  const [eventError, setEventError] = useState("");
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [eventDepartment, setEventDepartment] = useState("");
  const [eventDepartmentExaminers, setEventDepartmentExaminers] = useState([]);
  const [eventSelectedExaminerIds, setEventSelectedExaminerIds] = useState([]);
  const [loadingEventExaminers, setLoadingEventExaminers] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [savedProfile, setSavedProfile] = useState(null);

  // Only the newest examiner list request may update the page. Without this, a slow reply for
  // one department can replace the list for the department the admin has since chosen.
  const latestExaminerRequest = useRef(0);
  const latestEventExaminerRequest = useRef(0);
  const closeNotificationTimer = useRef(null);

  // Notification composer state
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [notificationTitle, setNotificationTitle] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [departmentExaminers, setDepartmentExaminers] = useState([]);
  const [selectedExaminerIds, setSelectedExaminerIds] = useState([]);
  const [loadingExaminers, setLoadingExaminers] = useState(false);
  const [sendingNotification, setSendingNotification] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [notificationSuccess, setNotificationSuccess] = useState("");
  const [notificationAudienceType, setNotificationAudienceType] = useState("ALL_EXAMINERS");
  
  const navigate = (nextView) => {
    setView(nextView);
    setMobileSidebar(false);
  };

  const handleLogout = () => {
    const confirmed = window.confirm(
      "Are you sure you want to sign out of N.E.T.R.A.?"
    );

    if (confirmed) {
      window.location.href = "/";
    }
  };

  const openNotificationModal = () => {
    window.clearTimeout(closeNotificationTimer.current);
    latestExaminerRequest.current += 1;
    setLoadingExaminers(false);
    setNotificationTitle("");
    setNotificationMessage("");
    setSelectedDepartment("");
    setDepartmentExaminers([]);
    setSelectedExaminerIds([]);
    setNotificationError("");
    setNotificationSuccess("");
    setShowNotificationModal(true);
    setNotificationAudienceType("ALL_EXAMINERS");
  };
  const handleNotificationAudienceChange = (event) => { 
    const value = event.target.value; 
    setNotificationAudienceType(value); 
    latestExaminerRequest.current += 1;
    setLoadingExaminers(false);
    setSelectedDepartment("");
     setDepartmentExaminers([]); 
     setSelectedExaminerIds([]); 
     setNotificationError(""); 
     setNotificationSuccess(""); 
    };
  const handleDepartmentChange = async (event) => {
    const department = event.target.value;
    const request = latestExaminerRequest.current += 1;
    setLoadingExaminers(false);
    setSelectedDepartment(department);
    setDepartmentExaminers([]);
    setSelectedExaminerIds([]);
    setNotificationError("");
    setNotificationSuccess("");

    if (!department) return;
    if (!API_BASE_URL) {
      setNotificationError("VITE_NODE_API_URL is not configured in the frontend .env file.");
      return;
    }

    setLoadingExaminers(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/notifications/examiners?department=${encodeURIComponent(department)}`
      );
      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to fetch examiners for this department.");
      }

      const examinerList = Array.isArray(data)
        ? data
        : data.examiners ?? data.data ?? [];
      if (request === latestExaminerRequest.current) setDepartmentExaminers(examinerList);
    } catch (error) {
      if (request === latestExaminerRequest.current) {
        setNotificationError(describeError(error, "Something went wrong while fetching examiners."));
      }
    } finally {
      if (request === latestExaminerRequest.current) setLoadingExaminers(false);
    }
  };

  const toggleExaminerSelection = (examinerId) => {
    setSelectedExaminerIds((current) =>
      current.includes(examinerId)
        ? current.filter((id) => id !== examinerId)
        : [...current, examinerId]
    );
  };

  const toggleSelectAllExaminers = () => {
    const allIds = departmentExaminers.map((examiner) => Number(examiner.id));
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedExaminerIds.includes(id));
    setSelectedExaminerIds((current) =>
      allSelected
        ? current.filter((id) => !allIds.includes(id))
        : [...new Set([...current, ...allIds])]
    );
  };

  const handleSendNotification = async (event) => {
    event.preventDefault();
    setNotificationError("");
    setNotificationSuccess("");

    if (!notificationTitle.trim() || !notificationMessage.trim()) {
      setNotificationError("Please enter both notification title and message.");
      return;
    }

    if (!API_BASE_URL) {
      setNotificationError("VITE_NODE_API_URL is not configured in the frontend .env file.");
      return;
    }

    setSendingNotification(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/notifications/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: notificationTitle.trim(),
          message: notificationMessage.trim(),
          audienceType: notificationAudienceType === "ALL_EXAMINERS" ? "ALL_EXAMINERS" : "SELECTED_EXAMINERS",
          ...(notificationAudienceType === "DEPARTMENT_WISE" && { examinerIds: selectedExaminerIds }),
        }),
      });
      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to send notification.");
      }

      setNotifications((current) => [
        {
         id: data.data?.notificationId ?? Date.now(),
          title: notificationTitle.trim(),
          message: notificationMessage.trim(),
          time: "Just now",
        },
        ...current,
      ]);
      setNotificationSuccess(data.message || "Notification sent successfully.");
      setNotificationTitle("");
      setNotificationMessage("");
      setSelectedExaminerIds([]);
      setSelectedDepartment("");
      setDepartmentExaminers([]);
      setNotificationAudienceType("ALL_EXAMINERS");
      closeNotificationTimer.current = window.setTimeout(() => setShowNotificationModal(false), 900);
    } catch (error) {
      setNotificationError(describeError(error, "Something went wrong while sending the notification."));
    } finally {
      setSendingNotification(false);
    }
  };

  // Event recipient selection is kept separate from the notification composer.
  const resetEventRecipients = () => {
    latestEventExaminerRequest.current += 1;
    setLoadingEventExaminers(false);
    setEventDepartment("");
    setEventDepartmentExaminers([]);
    setEventSelectedExaminerIds([]);
  };

  const handleEventDepartmentChange = async (event) => {
    const department = event.target.value;
    resetEventRecipients();
    const request = latestEventExaminerRequest.current;
    setEventDepartment(department);
    setEventError("");

    if (!department) return;
    if (!API_BASE_URL) {
      setEventError("VITE_NODE_API_URL is not configured in the frontend .env file.");
      return;
    }

    setLoadingEventExaminers(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/notifications/examiners?department=${encodeURIComponent(department)}`
      );
      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to fetch examiners for this department.");
      }

      const examinerList = Array.isArray(data)
        ? data
        : data.examiners ?? data.data ?? [];
      if (request === latestEventExaminerRequest.current) setEventDepartmentExaminers(examinerList);
    } catch (error) {
      if (request === latestEventExaminerRequest.current) {
        setEventError(describeError(error, "Unable to load department examiners."));
      }
    } finally {
      if (request === latestEventExaminerRequest.current) setLoadingEventExaminers(false);
    }
  };

  const toggleEventExaminerSelection = (examinerId) => {
    setEventSelectedExaminerIds((current) =>
      current.includes(examinerId)
        ? current.filter((id) => id !== examinerId)
        : [...current, examinerId]
    );
  };

  const toggleSelectAllEventExaminers = () => {
    const allIds = eventDepartmentExaminers.map((examiner) => Number(examiner.id));
    const allSelected = allIds.length > 0 && allIds.every((id) => eventSelectedExaminerIds.includes(id));
    setEventSelectedExaminerIds((current) =>
      allSelected
        ? current.filter((id) => !allIds.includes(id))
        : [...new Set([...current, ...allIds])]
    );
  };

  const Sidebar = () => (
    <>
      {mobileSidebar && (
        <button aria-label="Close sidebar" onClick={() => setMobileSidebar(false)} className="fixed inset-0 z-40 bg-overlay lg:hidden" />
      )}
      <aside className={`sidebar lg:translate-x-0 ${mobileSidebar ? "translate-x-0" : "-translate-x-full"}`}>
        {/* Brand */}
        <div className="px-6 pb-6 pt-7">
          <Brand tagline="Secure Assessment" />
        </div>

        {/* Navigation */}
        <nav className="px-4">
          {[
            { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, },
            // { id: "calendar", label: "Calendar", icon: CalendarDays, },
            { id: "schedules", label: "Exam Schedule", icon: Clock3, },
            { id: "examiners", label: "Add Examiner", icon: UserCheck, },
            { id: "activity", label: "Activity Log", icon: Activity, },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => navigate(item.id)} className={`nav-item mb-1 ${view === item.id ? "nav-item--active" : ""}`}>
                <Icon size={19} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="my-5 h-px bg-border/60" />

          <button onClick={() => navigate("profile")}
            className={`nav-item mb-1 ${view === "profile" ? "nav-item--active" : ""}`}>
            <Users size={19} />
            <span>Admin Profile</span>
          </button>

          <button onClick={handleLogout} className="nav-item">
            <LogOut size={19} strokeWidth={1.8} />
            <span>Logout</span>
          </button>
        </nav>

        <div className="mt-auto px-7 pb-8">
          <div className="eyebrow">
            N.E.T.R.A.
          </div>
          <div className="mt-1 text-2xs text-secondary">
            Secure • Transparent • Trusted
          </div>
        </div>
      </aside>
    </>
  );

  const Header = () => (
    <header className="topbar">
      <button aria-label="Open sidebar" onClick={() => setMobileSidebar(true)} className="icon-button mr-4 lg:hidden">
        <Menu size={21} />
      </button>

      <div>
        <h1 className="text-lg font-bold text-text">
          Admin Portal
        </h1>

        <p className="text-xs text-secondary">
          Examination Administration
        </p>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle />
        <div className="avatar">
          AD
        </div>

        <div className="hidden sm:block">
          <div className="text-sm font-semibold text-text">
            {admin.name}
          </div>

          <div className="text-xs text-secondary">
            {admin.role} • {admin.id}
          </div>
        </div>
      </div>
    </header>
  );

  const Dashboard = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const monthName = calendarMonth.toLocaleString("en-US", { month: "long" });
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const today = new Date();
    const upcomingEvents = calendarEvents.filter((event) => {
        const eventDate = new Date(event.year ?? year, event.month ?? month, event.day);
        return eventDate >= new Date(today.getFullYear(), today.getMonth(), today.getDate());
      })
      .sort((a, b) => new Date(a.year ?? year, a.month ?? month, a.day) - new Date(b.year ?? year, b.month ?? month, b.day));

    const openEventModal = () => {
      // Suggest today's day of the month in the month being viewed, but never a past date.
      const suggested = new Date(year, month, Math.min(today.getDate(), daysInMonth));
      setNewEvent({
        title: "",
        date: toISODate(suggested < today ? today : suggested),
        startTime: "10:00",
        endTime: "13:00",
        audienceType: "ALL_EXAMINERS",
        message: "",
      });
      setEventError("");
      resetEventRecipients();
      setShowEventModal(true);
    };

    const createEvent = async (e) => {
      e.preventDefault();
      setEventError("");
      setEventMessage("");

      if (!newEvent.title.trim() || !newEvent.date || !newEvent.startTime || !newEvent.endTime) {
        setEventError("Please fill in the event title, date, start time and end time.");
        return;
      }
      if (newEvent.date < toISODate(today)) {
        setEventError("The event date can't be in the past.");
        return;
      }
      if (newEvent.endTime <= newEvent.startTime) {
        setEventError("End time must be later than start time.");
        return;
      }
      if (newEvent.audienceType === "SELECTED_EXAMINERS") {
        if (!eventDepartment) {
          setEventError("Please select a department.");
          return;
        }
        if (eventSelectedExaminerIds.length === 0) {
          setEventError("Please select at least one examiner.");
          return;
        }
      }
      if (!API_BASE_URL) {
        setEventError("VITE_NODE_API_URL is not configured in the frontend .env file.");
        return;
      }

      const payload = {
        title: newEvent.title.trim(),
        message: newEvent.message.trim(),
        eventDate: newEvent.date,
        startTime: newEvent.startTime,
        endTime: newEvent.endTime,
        audienceType: newEvent.audienceType,
        ...(newEvent.audienceType === "SELECTED_EXAMINERS" && {
          department: eventDepartment,
          examinerIds: eventSelectedExaminerIds,
        }),
      };
      setCreatingEvent(true);
      try {
        const response = await fetch(`${API_BASE_URL}/api/events/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
          throw new Error(data.message || "Unable to create the event.");
        }

        const [eventYear, eventMonth, eventDay] = newEvent.date.split("-").map(Number);
        const dateLabel = new Date(eventYear, eventMonth - 1, eventDay).toLocaleDateString("en-GB", {
          day: "2-digit", month: "short", year: "numeric",
        });
        const eventId = data.data?.eventId ?? Date.now();
        const notificationId = data.data?.notificationId ?? eventId;
        const recipientsLabel = newEvent.audienceType === "ALL_EXAMINERS"
          ? "All Examiners"
          : `${eventDepartment} Examiners`;
        const formatTime = (time) => new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
          hour: "2-digit", minute: "2-digit",
        });

        const createdEvent = {
          id: eventId,
          day: eventDay,
          month: eventMonth - 1,
          year: eventYear,
          title: newEvent.title.trim(),
          time: `${formatTime(newEvent.startTime)} - ${formatTime(newEvent.endTime)}`,
          recipients: recipientsLabel,
        };

        setCalendarEvents((current) => [...current, createdEvent]);
        setNotifications((current) => [{
          id: notificationId,
          title: newEvent.title.trim(),
          message: `${newEvent.message.trim() || "Event scheduled"} · ${dateLabel} · Recipients: ${recipientsLabel}`,
          time: "Just now",
        }, ...current]);
        setCalendarMonth(new Date(eventYear, eventMonth - 1, 1));
        setEventMessage(data.message || "Event created and notification sent successfully.");
        setNewEvent({
          title: "",
          date: toISODate(new Date()),
          startTime: "10:00",
          endTime: "13:00",
          audienceType: "ALL_EXAMINERS",
          message: "",
        });
        resetEventRecipients();
        setShowEventModal(false);
      } catch (error) {
        setEventError(describeError(error, "Something went wrong while creating the event."));
      } finally {
        setCreatingEvent(false);
      }
    };

    return (
      <div className="space-y-5">
        <div className="panel flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="page-title">Welcome back, {admin.name}</h1>
            <p className="page-subtitle">Manage examinations, schedules and examiner access securely through N.E.T.R.A.</p>
          </div>
          <button onClick={openNotificationModal} className="button button--primary shrink-0">
            <Bell size={17} /> Send Notification
          </button>
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <div className="min-w-0 space-y-5">
            <Card className="overflow-hidden">
              <div className="panel__header">
                <h2 className="panel__title"><CalendarDays size={18} />Upcoming Examinations</h2>
                <button onClick={() => navigate("schedules")} className="link">View all <ChevronRight size={14} /></button>
              </div>
              <div className="overflow-x-auto">
                <table className="data-table min-w-[530px]">
                  <thead>
                    <tr>
                      <th>Examination title</th>
                      <th>Date & time</th>
                      <th>Slot</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedules.slice(0, 4).map((schedule) => (
                      <tr key={schedule.id}>
                        <td className="font-semibold text-text">{schedule.examination}</td>
                        <td>{schedule.date}<br />{schedule.time}</td>
                        <td>{schedule.slot}<br />{schedule.duration}</td>
                        <td><span className="badge badge--accent">Scheduled</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="panel__header">
                <h2 className="panel__title"><Bell size={18} />Recent Notifications</h2>
              </div>
              <div className="divide-y divide-border/60">
                {notifications.slice(0, 5).map((notification) => (
                  <div key={notification.id} className="flex gap-3 px-5 py-3.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-text">{notification.title}</div>
                      <p className="mt-1 text-xs leading-5 text-secondary">{notification.message}</p>
                      <p className="mt-1.5 text-2xs text-secondary">{notification.time}</p>
                    </div>
                  </div>
                ))}
                {!notifications.length && <p className="p-6 text-sm text-secondary">No notifications yet.</p>}
              </div>
            </Card>
          </div>

          <div className="min-w-0 space-y-5">
            <Card className="overflow-hidden">
              <div className="panel__header">
                <h2 className="panel__title"><CalendarDays size={18} />Calendar</h2>
                <button onClick={openEventModal} className="button button--primary button--sm"><Plus size={15} /> Create Event</button>
              </div>
              <div className="p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <button onClick={() => setCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1))} className="button button--outline button--sm">Today</button>
                  <div className="flex overflow-hidden rounded-lg border border-border">
                    <button aria-label="Previous month" onClick={() => setCalendarMonth(new Date(year, month - 1, 1))} className="icon-button rounded-none focus-visible:-outline-offset-2"><ChevronLeft size={15} /></button>
                    <button aria-label="Next month" onClick={() => setCalendarMonth(new Date(year, month + 1, 1))} className="icon-button rounded-none border-l border-border focus-visible:-outline-offset-2"><ChevronRight size={15} /></button>
                  </div>
                  <h3 className="ml-1 text-sm font-semibold text-text">{monthName} {year}</h3>
                </div>
                <div className="grid grid-cols-7 overflow-hidden rounded-lg border border-border">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day} className="border-b border-r border-border/60 bg-bg/60 py-2 text-center font-mono text-2xs font-medium text-secondary last:border-r-0">{day}</div>)}
                  {Array.from({ length: firstDay + daysInMonth }, (_, i) => {
                    const day = i < firstDay ? null : i - firstDay + 1;
                    const dayEvents = calendarEvents.filter((event) => event.day === day && (event.month ?? 9) === month && (event.year ?? 2026) === year);
                    const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                    return <div key={i} className={`min-h-[58px] border-b border-r border-border/60 p-1 sm:min-h-[66px] ${day ? "" : "bg-bg/60"}`}>
                      {day && <><div className={`mb-1 flex h-5 w-5 items-center justify-center rounded-full text-2xs ${isToday ? "text-accent-text bg-accent font-bold" : "text-secondary"}`}>{day}</div><div className="space-y-1">{dayEvents.slice(0, 2).map((event) => <button key={event.id} title={`${event.title} · ${event.time || ""} · ${event.recipients || ""}`} onClick={() => setEventMessage(`Selected event: ${event.title}. Event editing is not available yet.`)} className="block w-full truncate rounded border-l-2 border-accent bg-accent/10 px-1 py-1 text-left text-2xs font-medium leading-tight text-accent hover:bg-accent/20">{event.title}</button>)}{dayEvents.length > 2 && <span className="text-2xs text-secondary">+{dayEvents.length - 2} more</span>}</div></>}
                    </div>;
                  })}
                </div>
                <div className="mt-3 flex items-center gap-2 text-2xs text-secondary"><span className="h-2.5 w-2.5 rounded-sm border border-accent bg-accent/20" /> Scheduled event <span className="ml-3 h-2 w-2 rounded-full bg-accent" /> Today</div>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="panel__header">
                <h2 className="panel__title"><CalendarDays size={18} />Upcoming Events</h2>
                {upcomingEvents.length > 4 && (
                  <button onClick={() => setShowAllEvents((current) => !current)} className="link">{showAllEvents ? "Show fewer" : "View all"} <ChevronRight size={14} /></button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="data-table min-w-[450px]">
                  <thead><tr><th>Event title</th><th>Date & time</th><th>Recipients</th><th>Status</th></tr></thead>
                  <tbody>
                    {upcomingEvents.slice(0, showAllEvents ? undefined : 4).map((event) => <tr key={event.id}><td className="font-semibold text-text">{event.title}</td><td>{String(event.day).padStart(2, "0")} {new Date(event.year ?? year, event.month ?? month, 1).toLocaleString("en-US", { month: "short", year: "numeric" })}<br />{event.time || "Time not set"}</td><td>{event.recipients || "All Examiners"}</td><td><span className="badge badge--accent">Scheduled</span></td></tr>)}
                    {!upcomingEvents.length && <tr><td colSpan="4" className="py-6 text-center">No upcoming events.</td></tr>}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>

        {eventMessage && <p role="status" className="alert alert--success">{eventMessage}</p>}

        {showNotificationModal && (
          <div
            className="modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !sendingNotification) {
                setShowNotificationModal(false);
              }
            }}
          >
            <form onSubmit={handleSendNotification} className="modal max-w-5xl">
              <div className="modal__header">
                <div>
                  <h2 className="modal__title">Create Notification</h2>
                  <p className="mt-1 text-xs text-secondary">Compose a message and choose the examiners who should receive it.</p>
                </div>
                <button type="button" disabled={sendingNotification} onClick={() => setShowNotificationModal(false)} className="icon-button" aria-label="Close notification modal">
                  <X size={19} />
                </button>
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[0.9fr_1.1fr]">
                {/* Left panel: notification content */}
                <section className="space-y-4 border-b border-border/60 p-5 sm:p-6 md:border-b-0 md:border-r">
                  <div>
                    <h3 className="text-sm font-semibold text-text">Notification Details</h3>
                    <p className="mt-1 text-xs text-secondary">Write the title and message for your examiners.</p>
                  </div>

                  <label className="block">
                    <span className="field-label">Notification Title <span className="text-error">*</span></span>
                    <input
                      required
                      maxLength={255}
                      value={notificationTitle}
                      onChange={(event) => setNotificationTitle(event.target.value)}
                      placeholder="e.g. Important Examination Update"
                      className="field"
                    />
                  </label>

                  <label className="block">
                    <span className="field-label">Message <span className="text-error">*</span></span>
                    <textarea
                      required
                      rows={8}
                      value={notificationMessage}
                      onChange={(event) => setNotificationMessage(event.target.value)}
                      placeholder="Write your notification message here..."
                      className="field resize-y leading-6"
                    />
                  </label>

                  <div className="inset p-4">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-accent"><Bell size={15} /> Preview</div>
                    <p className="break-words text-sm font-semibold text-text">{notificationTitle.trim() || "Notification title will appear here"}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-secondary">{notificationMessage.trim() || "Your notification message preview will appear here."}</p>
                  </div>
                </section>

                {/* Right panel: recipient selection */}
                <section className="flex min-h-[360px] flex-col p-5 sm:p-6">
                  <div>
                    <h3 className="text-sm font-semibold text-text">Select Recipients</h3>
                    <p className="mt-1 text-xs text-secondary">Choose who should receive this notification.</p>
                  </div>

                  <label className="mt-4 block">
                    <span className="field-label">Notify Recipients <span className="text-error">*</span></span>
                    <select value={notificationAudienceType} onChange={handleNotificationAudienceChange} className="field">
                      <option value="ALL_EXAMINERS">All Examiners</option>
                      <option value="DEPARTMENT_WISE">Department Wise</option>
                    </select>
                  </label>

                  {notificationAudienceType === "ALL_EXAMINERS" ? (
                    <div className="inset mt-5 flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
                      <Bell size={24} className="mb-3 text-accent" />
                      <p className="text-sm font-semibold text-text">All Examiners</p>
                      <p className="mt-1 text-xs text-secondary">This notification will be sent to all active examiners.</p>
                    </div>
                  ) : (
                    <>
                      <label className="mt-4 block">
                        <span className="field-label">Department <span className="text-error">*</span></span>
                        <select value={selectedDepartment} onChange={handleDepartmentChange} className="field">
                          <option value="">Select department</option>
                          {DEPARTMENTS.map((department) => <option key={department} value={department}>{department}</option>)}
                        </select>
                      </label>

                      <div className="mt-5 flex items-center justify-between gap-3">
                        <div>
                          <h4 className="text-xs font-semibold text-text">Available Examiners</h4>
                          <p className="mt-0.5 text-2xs text-secondary">{departmentExaminers.length} examiner{departmentExaminers.length === 1 ? "" : "s"} found</p>
                        </div>
                        {departmentExaminers.length > 0 && (
                          <button type="button" onClick={toggleSelectAllExaminers} className="link">
                            {departmentExaminers.every((examiner) => selectedExaminerIds.includes(Number(examiner.id))) ? "Deselect All" : "Select All"}
                          </button>
                        )}
                      </div>

                      <div className="inset mt-3 min-h-[190px] flex-1 overflow-y-auto">
                        {loadingExaminers ? (
                          <div className="flex h-full min-h-[190px] items-center justify-center gap-2 text-xs text-secondary"><Loader2 size={17} className="animate-spin" /> Loading examiners...</div>
                        ) : !selectedDepartment ? (
                          <div className="flex h-full min-h-[190px] flex-col items-center justify-center px-4 text-center text-secondary"><Search size={22} className="mb-2" /><p className="text-xs">Select a department to view examiners.</p></div>
                        ) : departmentExaminers.length === 0 ? (
                          <div className="flex h-full min-h-[190px] items-center justify-center px-4 text-center text-xs text-secondary">No active examiners found in this department.</div>
                        ) : (
                          <div className="divide-y divide-border/60">
                            {departmentExaminers.map((examiner) => {
                              const examinerDbId = Number(examiner.id);
                              const isSelected = selectedExaminerIds.includes(examinerDbId);
                              return (
                                <label key={examiner.id} className="flex cursor-pointer items-start gap-3 px-4 py-3.5 transition hover:bg-accent/5">
                                  <input type="checkbox" checked={isSelected} onChange={() => toggleExaminerSelection(examinerDbId)} className="mt-0.5 h-4 w-4" />
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-xs font-semibold text-text">{examiner.full_name || examiner.name || "Unnamed examiner"}</span>
                                    <span className="mt-1 block text-2xs text-secondary">{examiner.examiner_id || examiner.examinerId || ""}</span>
                                    <span className="mt-0.5 block break-all text-2xs text-secondary">{examiner.email || ""}</span>
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="inset mt-3 flex items-center justify-between px-3 py-2.5">
                        <span className="text-xs text-secondary">Selected recipients</span>
                        <span className="text-xs font-semibold text-text">{selectedExaminerIds.length}</span>
                      </div>
                    </>
                  )}
                </section>
              </div>

              {(notificationError || notificationSuccess) && (
                <div className={`alert mx-5 mb-3 sm:mx-6 ${notificationError ? "alert--error" : "alert--success"}`} role="status">
                  {notificationError || notificationSuccess}
                </div>
              )}

              <div className="modal__footer flex-col-reverse sm:flex-row sm:items-center sm:justify-between">
               <p className="text-2xs text-secondary">{notificationAudienceType === "ALL_EXAMINERS" ? "All active examiners will receive this notification." : `${selectedExaminerIds.length} examiners selected.`}</p>
                <div className="flex justify-end gap-2">
                  <button type="button" disabled={sendingNotification} onClick={() => setShowNotificationModal(false)} className="button button--outline button--sm">Cancel</button>
                 <button type="submit" disabled={sendingNotification || loadingExaminers || !notificationTitle.trim() || !notificationMessage.trim() || (notificationAudienceType === "DEPARTMENT_WISE" && selectedExaminerIds.length === 0)} className="button button--primary button--sm">
                    {sendingNotification ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                    {sendingNotification ? "Sending..." : "Send Notification"}
                 </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {showEventModal && (
          <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !creatingEvent) setShowEventModal(false); }}>
            <form onSubmit={createEvent} className="modal max-w-2xl">
              <div className="modal__header">
                <div>
                  <h2 className="modal__title">Create examination event</h2>
                  <p className="mt-1 text-xs text-secondary">Schedule an event and notify the selected examiners.</p>
                </div>
                <button type="button" disabled={creatingEvent} onClick={() => setShowEventModal(false)} className="icon-button" aria-label="Close"><X size={18} /></button>
              </div>

              <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-5">
                <label className="block">
                  <span className="field-label">Event title <span className="text-error">*</span></span>
                  <input required value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} placeholder="e.g. Centre Allocation Deadline" className="field" />
                </label>

                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="field-label">Date <span className="text-error">*</span></span>
                    <input required type="date" min={toISODate(today)} value={newEvent.date} onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })} className="field" />
                  </label>
                  <label className="block">
                    <span className="field-label">Start time <span className="text-error">*</span></span>
                    <input required type="time" value={newEvent.startTime} onChange={(e) => setNewEvent({ ...newEvent, startTime: e.target.value })} className="field" />
                  </label>
                  <label className="block">
                    <span className="field-label">End time <span className="text-error">*</span></span>
                    <input required type="time" value={newEvent.endTime} min={newEvent.startTime} onChange={(e) => setNewEvent({ ...newEvent, endTime: e.target.value })} className="field" />
                  </label>
                </div>

                <label className="block">
                  <span className="field-label">Notify recipients <span className="text-error">*</span></span>
                  <select value={newEvent.audienceType} onChange={(e) => { setNewEvent({ ...newEvent, audienceType: e.target.value }); resetEventRecipients(); setEventError(""); }} className="field">
                    <option value="ALL_EXAMINERS">All Examiners</option>
                    <option value="SELECTED_EXAMINERS">Department-wise selected examiners</option>
                  </select>
                </label>

                {newEvent.audienceType === "SELECTED_EXAMINERS" && (
                  <div className="inset space-y-3 p-4">
                    <label className="block">
                      <span className="field-label">Department <span className="text-error">*</span></span>
                      <select value={eventDepartment} onChange={handleEventDepartmentChange} className="field">
                        <option value="">Select department</option>
                        {DEPARTMENTS.map((department) => <option key={department} value={department}>{department}</option>)}
                      </select>
                    </label>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-text">Available examiners</p>
                        <p className="mt-0.5 text-2xs text-secondary">{eventDepartmentExaminers.length} examiner{eventDepartmentExaminers.length === 1 ? "" : "s"} found</p>
                      </div>
                      {eventDepartmentExaminers.length > 0 && (
                        <button type="button" onClick={toggleSelectAllEventExaminers} className="link">
                          {eventDepartmentExaminers.every((examiner) => eventSelectedExaminerIds.includes(Number(examiner.id))) ? "Deselect All" : "Select All"}
                        </button>
                      )}
                    </div>

                    <div className="max-h-48 overflow-y-auto rounded-lg border border-border/60 bg-surface">
                      {loadingEventExaminers ? (
                        <div className="flex min-h-24 items-center justify-center gap-2 text-xs text-secondary"><Loader2 size={16} className="animate-spin" /> Loading examiners...</div>
                      ) : !eventDepartment ? (
                        <p className="p-5 text-center text-xs text-secondary">Select a department to load examiners.</p>
                      ) : eventDepartmentExaminers.length === 0 ? (
                        <p className="p-5 text-center text-xs text-secondary">No active examiners found in this department.</p>
                      ) : (
                        <div className="divide-y divide-border/60">
                          {eventDepartmentExaminers.map((examiner) => {
                            const examinerDbId = Number(examiner.id);
                            return (
                              <label key={examiner.id} className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-accent/5">
                                <input type="checkbox" checked={eventSelectedExaminerIds.includes(examinerDbId)} onChange={() => toggleEventExaminerSelection(examinerDbId)} className="mt-0.5 h-4 w-4" />
                                <span className="min-w-0 flex-1">
                                  <span className="block text-xs font-semibold text-text">{examiner.full_name || examiner.name || "Unnamed examiner"}</span>
                                  <span className="mt-0.5 block text-2xs text-secondary">{examiner.examiner_id || examiner.examinerId || ""} {examiner.email ? `· ${examiner.email}` : ""}</span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <p className="text-right text-2xs text-secondary">{eventSelectedExaminerIds.length} examiner(s) selected</p>
                  </div>
                )}

                <label className="block">
                  <span className="field-label">Notification message</span>
                  <textarea rows="3" value={newEvent.message} onChange={(e) => setNewEvent({ ...newEvent, message: e.target.value })} placeholder="Add instructions or details for recipients..." className="field resize-y" />
                </label>

                {eventError && <p role="alert" className="alert alert--error">{eventError}</p>}
              </div>

              <div className="modal__footer">
                <button type="button" disabled={creatingEvent} onClick={() => setShowEventModal(false)} className="button button--outline button--sm">Cancel</button>
                <button type="submit" disabled={creatingEvent || loadingEventExaminers} className="button button--primary button--sm">
                  {creatingEvent ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  {creatingEvent ? "Creating..." : "Create event & notify"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  };

  const ActivityLog = () => {
    const activityData = [
      {
        date: "15 Oct 2026",
        time: "09:30 AM",
        action: "Admin dashboard accessed",
        result: "Successful",
      },
      {
        date: "15 Oct 2026",
        time: "09:45 AM",
        action: "Examiner approval reviewed",
        result: "Successful",
      },
      {
        date: "15 Oct 2026",
        time: "10:00 AM",
        action: "Examination schedule viewed",
        result: "Successful",
      },
    ];

    return (
      <div className="space-y-5">
        <div>
          <h1 className="page-title">
            Activity Log
          </h1>
          <p className="page-subtitle">
            Review administrative activities in the N.E.T.R.A. portal.
          </p>
        </div>

        <Card className="overflow-hidden">
          <SectionHeader
            icon={Activity}
            title="Recent Admin Activities"
          />

          <div className="overflow-x-auto">
            <table className="data-table min-w-[650px]">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Activity</th>
                  <th>Result</th>
                </tr>
              </thead>

              <tbody>
                {activityData.map((item, index) => (
                  <tr key={index}>
                    <td>
                      {item.date}
                    </td>
                    <td>
                      {item.time}
                    </td>
                    <td className="font-medium text-text">
                      {item.action}
                    </td>
                    <td>
                      <span className="badge badge--success">
                        {item.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  };



  // Call Dashboard() instead of rendering <Dashboard />. It is redefined on every render, so
  // React would treat it as a new component each time and inputs would lose focus while typing.
  const renderPage = () => {
    switch (view) {
      case "schedules":
        return (<SchedulePage schedules={schedules} setSchedules={setSchedules}/>);
      case "examiners": return <AddExaminer embedded />;
      case "activity": return <ActivityLog />;
      case "profile": return <AdminProfile admin={admin} saved={savedProfile} onSave={setSavedProfile} />;
      default: return Dashboard();
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text">
      <div className="flex h-screen overflow-hidden">
        {Sidebar()}
        <div className="flex min-w-0 flex-1 flex-col">
          {Header()}
          <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
            <div className="mx-auto w-full max-w-[1450px]">
              {renderPage()}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}