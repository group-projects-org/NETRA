import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, AlertCircle, Bell, CalendarDays, ChevronDown, ChevronRight, CircleHelp, Circle, Clock3, FileCheck2, FileText, HelpCircle, LayoutDashboard, LifeBuoy, LogOut, BookOpen, Menu, Search, User, UserCircle, ClipboardList, CalendarClock, History } from "lucide-react";
import UpcomingSchedule from "./UpcomingSchedule";
import UploadQuestionPaper from "./UploadQuestionPaper";
import ExaminationCalendar from "./ExaminationCalendar";
import ThemeToggle from "../ThemeToggle";
import Brand from "../common/Brand";
import ExaminerProfile from "./ExaminerProfile";
import describeError from "../common/describeError";
import {io} from "socket.io-client";
// Profile details are read from the authenticated session where available.
const getExaminerProfile = () => {
  for (const storage of [sessionStorage, localStorage]) {
    for (const key of ["netra_examiner", "user", "examiner", "auth", "profile"]) {
      try {
        const value = JSON.parse(storage.getItem(key) || "null");
        if (value && typeof value === "object") {
          const user = value.user || value.examiner || value.profile || value;
          if (user.name || user.fullName || user.full_name || user.examiner_id || user.examinerId) {
            return {
              ...user,
              name: user.name || user.fullName || user.full_name || "Examiner",
              id: user.examiner_id || user.examinerId || user.id || "",
              role: user.role || "Examiner",
            };
          }
        }
      } catch { /* storage entry is not JSON */ }
    }
  }
  return { name: "Examiner", id: "", role: "Examiner" };
};

function Card({ children, className = "" }) {
  return (
    <div className={`panel ${className}`}>
      {children}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, action, onAction }) {
  return (
    <div className="panel__header">
      <h2 className="panel__title">
        <Icon size={18} />
        {title}
      </h2>

      {action && (
        <button onClick={onAction} className="link">
          {action}
          <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, count, title, subtitle, tone, onClick }) {
  const tones = {
    blue: "",
    amber: "icon-tile--warning",
    green: "icon-tile--success",
    purple: "",
  };

  return (
    <button onClick={onClick} className="card group p-5 text-left">
      <div className="flex items-start justify-between">
        <div className={`icon-tile ${tones[tone]}`}>
          <Icon size={20} />
        </div>

        <ChevronRight size={17} className="mt-1 text-secondary transition group-hover:translate-x-0.5 group-hover:text-accent"/>
      </div>

      <div className="mt-3 text-2xl font-bold leading-none text-text">{count} </div>
      <div className="mt-2 text-sm font-semibold text-text">{title}</div>
      <div className="mt-1 text-xs text-secondary">{subtitle}</div>
    </button>
  );
}

// Read the existing examiner JWT from the application's browser storage.
// Supports common auth key names without creating a second token store.
const getExaminerToken = () => {
  const storageKeys = [
    "token", "accessToken", "access_token", "authToken", "auth_token",
    "examinerToken", "examiner_token", "jwt", "user", "auth", "examiner",
  ];

  for (const storage of [localStorage, sessionStorage]) {
    for (const key of storageKeys) {
      const value = storage.getItem(key);
      if (!value) continue;
      if (value.split(".").length === 3) return value;
      try {
        const parsed = JSON.parse(value);
        const token = parsed?.token || parsed?.accessToken || parsed?.access_token || parsed?.jwt;
        if (typeof token === "string" && token.split(".").length === 3) return token;
      } catch { /* value is not JSON */ }
    }
  }
  return null;
};

const formatNotificationTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "short",
    hour: "2-digit", minute: "2-digit", hour12: true,
  });
};

const formatBlueprintDeadline = (value) => {
  if (!value) return "No deadline";
  const normalized = typeof value === "string" ? value.replace(" ", "T") : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const getDeadlineBadgeParts = (value) => {
  if (!value) return { day: "--", month: "TBD" };
  const normalized = typeof value === "string" ? value.replace(" ", "T") : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    const parts = String(value).split(" ");
    return { day: parts[0] || "--", month: parts[1] || "TBD" };
  }
  return {
    day: String(date.getDate()).padStart(2, "0"),
    month: date.toLocaleString("en-US", { month: "short" }),
  };
};

const normalizeBlueprintItem = (raw, index) => {
  const rawSections = Array.isArray(raw.sections)
    ? raw.sections
    : Array.isArray(raw.topics)
    ? raw.topics
    : Array.isArray(raw.blueprint_sections)
    ? raw.blueprint_sections
    : [];

  const sections = rawSections.map((sec, sIdx) => {
    const easy = Number(sec.easyQuestions ?? sec.easy_questions ?? sec.easy ?? 0) || 0;
    const medium = Number(sec.mediumQuestions ?? sec.medium_questions ?? sec.medium ?? 0) || 0;
    const hard = Number(sec.hardQuestions ?? sec.hard_questions ?? sec.hard ?? 0) || 0;
    return {
      id: sec.id ?? `${raw.blueprintId ?? raw.id ?? index}_${sIdx}`,
      topicName: sec.topicName || sec.topic_name || sec.topic || `Topic ${sIdx + 1}`,
      easyQuestions: easy,
      mediumQuestions: medium,
      hardQuestions: hard,
      total: easy + medium + hard,
    };
  });

  const sectionsTotal = sections.reduce((sum, s) => sum + s.total, 0);
  const required =
    Number(
      raw.totalQuestions ??
        raw.total_questions ??
        raw.requiredQuestions ??
        raw.required_questions
    ) || sectionsTotal;

  const rawId = raw.blueprintId ?? raw.blueprint_id ?? raw.id ?? index + 1;
  const code = raw.blueprintCode || raw.blueprint_code || `BP-${rawId}`;

  return {
    id: rawId,
    code,
    examination: raw.examName || raw.exam_name || raw.examination || "Untitled Examination",
    subject: raw.subject || "General",
    totalMarks: raw.totalMarks ?? raw.total_marks ?? null,
    marksMode: raw.marksMode || raw.marks_mode || "LEGACY",
    marksPerQuestion: raw.marksPerQuestion ?? raw.marks_per_question ?? null,
    easyMarks: raw.easyMarks ?? raw.easy_marks ?? null,
    mediumMarks: raw.mediumMarks ?? raw.medium_marks ?? null,
    hardMarks: raw.hardMarks ?? raw.hard_marks ?? null,
    deadlineRaw: raw.deadline || raw.submission_deadline || null,
    deadline: formatBlueprintDeadline(raw.deadline || raw.submission_deadline),
    department: raw.targetDepartment || raw.target_department || raw.department || "",
    distributionType: raw.distributionType || raw.distribution_type || "",
    status: raw.assignmentStatus || raw.assignment_status || raw.status || "Assigned",
    required,
    sections,
  };
};

export default function ExaminerDashboard() {
  const goToRoute = useNavigate();
  const [sessionExpired, setSessionExpired] = useState(false);
  const [view, setView] = useState("dashboard");
  const examiner = useMemo(() => getExaminerProfile(), []);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState("");
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // Events state (GET /api/events/my-events & GET /api/events/:id)
  const [examinerEvents, setExaminerEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState("");

  // Assigned Blueprints state (GET /api/examiner/blueprints)
  const [assignedBlueprints, setAssignedBlueprints] = useState([]);
  const [blueprintsLoading, setBlueprintsLoading] = useState(false);
  const [blueprintsError, setBlueprintsError] = useState("");

  const API_BASE_URL = import.meta.env.VITE_NODE_API_URL;

  const endSession = (path, options) => {
    sessionStorage.removeItem("netra_examiner");
    sessionStorage.removeItem("netra_examiner_token");
    goToRoute(path, { replace: true, ...options });
  };

  // Sends the examiner's token. When it has expired, a banner offers a new login. Redirecting
  // straight away would discard questions the examiner has written.
  const fetchFromApi = async (path, options) => {
    if (!API_BASE_URL) {
      throw new Error("VITE_NODE_API_URL is missing in frontend .env.");
    }
    const authToken = sessionStorage.getItem("netra_examiner_token") || getExaminerToken();
    if (!authToken) {
      throw new Error("Please sign in to open the examiner portal.");
    }
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
    });
    if (response.status === 401) {
      setSessionExpired(true);
      throw new Error("Your session has expired.");
    }
    return response;
  };

  // Fetch assigned blueprints for logged-in examiner
  const fetchAssignedBlueprints = async () => {
    setBlueprintsLoading(true);
    setBlueprintsError("");
    try {
      const response = await fetchFromApi("/api/examiner/blueprints");
      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to fetch assigned blueprints.");
      }
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data.data)
        ? data.data
        : Array.isArray(data.blueprints)
        ? data.blueprints
        : [];
      setAssignedBlueprints(list.map(normalizeBlueprintItem));
    } catch (error) {
      setBlueprintsError(describeError(error, "Unable to load assigned blueprints."));
    } finally {
      setBlueprintsLoading(false);
    }
  };

  // 1. Fetch all events assigned to the logged-in examiner
  const fetchExaminerEvents = async () => {
    setEventsLoading(true);
    setEventsError("");
    try {
      const response = await fetchFromApi("/api/events/my-events");
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to fetch events.");
      setExaminerEvents(Array.isArray(data.data) ? data.data : []);
    } catch (error) {
      setEventsError(describeError(error, "Unable to load events."));
    } finally {
      setEventsLoading(false);
    }
  };

  // 2. Fetch single event details by ID
  const fetchEventById = async (eventId) => {
    const response = await fetchFromApi(`/api/events/${eventId}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to fetch event details.");
    return data.data;
  };

  const fetchUnreadCount = async () => {
    const response = await fetchFromApi("/api/notifications/unread-count");
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to fetch unread count.");
    setUnreadNotifications(Number(data.unreadCount) || 0);
  };

  const fetchNotifications = async () => {
    setNotificationsLoading(true);
    setNotificationsError("");
    try {
      const response = await fetchFromApi("/api/notifications/my-notifications");
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to fetch notifications.");
      const rows = Array.isArray(data.data) ? data.data : [];
      setNotifications(rows.map((item) => ({
        ...item,
        id: item.notificationId ?? item.id,
        unread: !Boolean(item.isRead),
        time: formatNotificationTime(item.createdAt),
        type: "info",
      })));
      await fetchUnreadCount();
    } catch (error) {
      setNotificationsError(describeError(error, "Unable to load notifications."));
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    if (!sessionStorage.getItem("netra_examiner_token") && !getExaminerToken()) {
      endSession("/login", { state: { message: "Please sign in to open the examiner portal." } });
      return;
    }
    fetchNotifications();
    fetchExaminerEvents();
    fetchAssignedBlueprints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("netra_examiner_token") || getExaminerToken();

    if (!token) {
      console.error("Socket connection skipped: Examiner token not found.");
      return;
    }

    const socket = io(API_BASE_URL, {
      auth: {
        token: token
      },
      transports: ["websocket"]
    });

    socket.on("connect", () => {
      console.log("NETRA Socket Connected:", socket.id);
    });

    socket.on("connect_error", (error) => {
      console.error("Socket Connection Error:", error.message);
    });

    // Listen for new notifications & refresh calendar events & blueprints simultaneously
    socket.on("notification:new", (notification) => {
      console.log("New Notification Received:", notification);

      setNotifications((current) => {
        if (current.some(
          (item) => item.id === notification.notificationId
        )) {
          return current;
        }

        return [
          {
            ...notification,
            id: notification.notificationId,
            unread: true,
            isRead: false,
            time: formatNotificationTime(notification.createdAt),
            type: "info"
          },
          ...current
        ];
      });

      setUnreadNotifications((count) => count + 1);
      fetchExaminerEvents();
      fetchAssignedBlueprints();
    });

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API_BASE_URL]);

  const [search, setSearch] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [selectedBlueprint, setSelectedBlueprint] = useState(null);

  // Work that must survive moving between pages of the dashboard.
  const [questionsByBlueprint, setQuestionsByBlueprint] = useState({});
  const [reminders, setReminders] = useState([]);
  const [savedProfile, setSavedProfile] = useState(null);

  const filteredBlueprints = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return assignedBlueprints;
    return assignedBlueprints.filter((item) =>
      [item.code, item.examination, item.subject, item.department, ...item.sections.map((section) => section.topicName)]
        .some((value) => String(value || "").toLowerCase().includes(query))
    );
  }, [assignedBlueprints, search]);


  const navigate = (nextView) => {
    setView(nextView);
    setMobileSidebar(false);
    setNotificationOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    const confirmed = window.confirm(
      "Are you sure you want to sign out of N.E.T.R.A.?"
    );
    if (confirmed) {
      endSession("/");
    }
  };

  const markNotificationsRead = async () => {
    if (unreadNotifications === 0 || markingAllRead) return;
    setMarkingAllRead(true);
    setNotificationsError("");
    try {
      const response = await fetchFromApi("/api/notifications/mark-all-read", { method: "PATCH" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to mark notifications as read.");
      setNotifications((current) => current.map((item) => ({ ...item, unread: false, isRead: true })));
      setUnreadNotifications(0);
    } catch (error) {
      setNotificationsError(describeError(error, "Unable to mark notifications as read."));
    } finally {
      setMarkingAllRead(false);
    }
  };

  const primaryNav = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      id: "create-questions",
      label: "Create Questions",
      icon: BookOpen,
    },
    {
      id: "papers",
      label: "Assignments",
      icon: FileText,
    },
    {
      id: "activity",
      label: "Activity Log",
      icon: Activity,
    },
  ];

  const secondaryNav = [
    {
      id: "profile",
      label: "Profile",
      icon: User,
    },
    {
      id: "help",
      label: "Help & Support",
      icon: CircleHelp,
    },
  ];

  const isActive = (id) => {
    if (id === "dashboard") return view === "dashboard";
    if (id === "papers") {
      return view === "papers";
    }
    return view === id;
  };

  const Sidebar = () => (
    <>
      {mobileSidebar && (
        <button
          aria-label="Close sidebar"
          onClick={() => setMobileSidebar(false)}
          className="fixed inset-0 z-40 bg-overlay lg:hidden"
        />
      )}

      <aside
        className={`sidebar lg:translate-x-0 ${
          mobileSidebar ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="px-6 pb-6 pt-7">
          <Brand tagline="Secure Assessment" />
        </div>

        {/* Navigation */}
        <nav className="px-4">
          {primaryNav.map((item) => {
            const Icon = item.icon;

            return (
              <button key={item.id} onClick={() => navigate(item.id)}
                className={`nav-item mb-1 ${isActive(item.id) ? "nav-item--active" : ""}`} >
                <Icon size={19} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="my-5 h-px bg-border/60" />
          {secondaryNav.map((item) => {
            const Icon = item.icon;

            return (
              <button key={item.id} onClick={() => navigate(item.id)} className={`nav-item mb-1 ${isActive(item.id) ? "nav-item--active" : ""}`} >
                <Icon size={19} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <button onClick={handleLogout} className="nav-item mt-1">
            <LogOut size={19} strokeWidth={1.8} />
            <span>Logout</span>
          </button>
        </nav>

        {/* Sidebar footer */}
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
      <button aria-label="Open sidebar" onClick={() => setMobileSidebar(true)}
        className="icon-button mr-2 sm:mr-4 lg:hidden"
      >
        <Menu size={21} />
      </button>

      {/* Search */}
      <div className="relative min-w-0 w-full max-w-[520px]">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"/>

        <input value={search} onChange={(e) => { setSearch(e.target.value);
         if (view !== "papers") {
              setView("papers");
            }
          }}
          placeholder="Search assigned exams, subjects, topics..."
          className="field pl-11"
        />
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1 pl-2 sm:gap-4 sm:pl-4">
        <ThemeToggle />
        {/* Notifications */}
        <div className="relative">
          <button aria-label="Notifications" onClick={() => {
              const willOpen = !notificationOpen;
              setNotificationOpen(willOpen);
              setProfileOpen(false);
              if (willOpen) fetchNotifications();
            }}
            className="icon-button relative">
            <Bell size={21} strokeWidth={1.8} />

            {unreadNotifications > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-2xs font-bold text-accent-text">
                {unreadNotifications}
              </span>
            )}
          </button>

          {notificationOpen && (
            <div className="dropdown fixed inset-x-3 top-20 sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-[350px]">
              <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                <div className="text-sm font-bold text-text">
                  Notifications
                </div>

                <button onClick={markNotificationsRead} disabled={unreadNotifications === 0 || markingAllRead} className="link">
                  {markingAllRead ? "Marking..." : "Mark all as read"}
                </button>
              </div>

              <div className="max-h-[380px] overflow-y-auto">
                {notificationsLoading ? (
                  <p className="px-4 py-8 text-center text-sm text-secondary">Loading notifications...</p>
                ) : notificationsError ? (
                  <p className="px-4 py-6 text-center text-xs text-error">{notificationsError}</p>
                ) : notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-secondary">No notifications yet.</p>
                ) : notifications.map((notification) => (
                  <div key={notification.id} className={`border-b border-border/60 px-4 py-3 last:border-0 ${
                      notification.unread ? "bg-accent/5" : ""
                    }`}>
                    <div className="flex gap-3">
                      <div
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          notification.type === "warning"
                            ? "bg-error"
                            : notification.type === "info"
                            ? "bg-accent"
                            : "bg-success"
                        }`}/>

                      <div className="min-w-0">
                        <div className="flex justify-between gap-3">
                          <p className="text-sm font-medium text-text">
                            {notification.title}
                          </p>
                          <span className="whitespace-nowrap text-2xs text-secondary">
                            {notification.time}
                          </span>
                        </div>

                        <p className="mt-1 text-xs leading-5 text-secondary">
                          {notification.message}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>


        <div className="relative">
          <button onClick={() => {
              setProfileOpen((v) => !v);
              setNotificationOpen(false);
            }}
            className="flex items-center gap-3 rounded-lg px-1.5 py-1.5 hover:bg-accent/5"
          >
            <div className="avatar">
              {examiner.name.charAt(0)}
            </div>

            <div className="hidden text-left sm:block">
              <div className="text-sm font-semibold text-text">
                {examiner.name}
              </div>
              <div className="text-xs text-secondary">
                Examiner <span className="mx-1">•</span> {examiner.id}
              </div>
            </div>

            <ChevronDown size={16} className={`hidden text-secondary transition sm:block ${profileOpen ? "rotate-180" : ""}`}/>
          </button>
          {profileOpen && (
            <div className="dropdown top-14 w-52 p-2">
              <button
                onClick={() => navigate("profile")}
                className="nav-item px-3 py-2.5"
              >
                <UserCircle size={17} />
                My Profile
              </button>

              <div className="my-1 h-px bg-border/60" />
              
              <button onClick={handleLogout} className="nav-item nav-item--danger px-3 py-2.5">
                <LogOut size={17} />
                Logout
              </button>
          
            </div>
            
          )}
        </div>
      </div>
    </header>
  );

  const Dashboard = () => {
    const visibleBlueprints = showAllTasks ? assignedBlueprints : assignedBlueprints.slice(0, 2);
    const pendingDeadlines = [...assignedBlueprints]
      .filter((task) => task.deadlineRaw && new Date(task.deadlineRaw) >= new Date())
      .sort((a, b) => new Date(a.deadlineRaw) - new Date(b.deadlineRaw))
      .slice(0, 3);

    return (
      <div className="space-y-5">
        {/* Page introduction */}
        <div className="panel flex flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="section-label">Examiner workspace</p>
            <h1 className="page-title mt-1">Welcome back, {examiner.name || "Examiner"}</h1>
            <p className="page-subtitle">Review assigned blueprints, marking instructions and submission deadlines.</p>
          </div>
          <div className="inset px-3.5 py-2 text-sm font-medium text-secondary">
            {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={ClipboardList} count={assignedBlueprints.length} title="Assigned Blueprints" subtitle="From examination authority" tone="blue" onClick={() => navigate("papers")} />
          <StatCard icon={BookOpen} count={assignedBlueprints.reduce((sum, item) => sum + item.required, 0)} title="Required Questions" subtitle="Across your assignments" tone="amber" onClick={() => navigate("papers")} />
          <StatCard icon={FileCheck2} count={assignedBlueprints.reduce((sum, item) => sum + (Number(item.totalMarks) || 0), 0)} title="Total Marks" subtitle="Combined blueprint marks" tone="green" onClick={() => navigate("papers")} />
          <StatCard icon={Bell} count={unreadNotifications} title="Unread Alerts" subtitle="Account notifications" tone="purple" onClick={() => { setNotificationOpen(true); fetchNotifications(); }} />
        </div>

        {/* Main dashboard layout */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* Left column: Assigned Tasks + Recent Activity */}
          <div className="space-y-5">
            {/* Assigned Tasks (Blueprints) */}
            <Card className="overflow-hidden">
              <SectionHeader icon={ClipboardList} title="Assigned Tasks" />

              {blueprintsLoading ? (
                <div className="p-8 text-center text-sm text-secondary">
                  Loading assigned blueprints...
                </div>
              ) : blueprintsError ? (
                <div className="p-6 text-center">
                  <p className="text-sm font-medium text-error">{blueprintsError}</p>
                  <button
                    type="button"
                    onClick={fetchAssignedBlueprints}
                    className="button button--outline button--sm mt-3"
                  >
                    Retry
                  </button>
                </div>
              ) : assignedBlueprints.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-semibold text-text">No blueprints assigned yet</p>
                  <p className="mt-1 text-xs text-secondary">
                    Assigned examination blueprints from the administrator will appear here.
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-border/60">
                    {visibleBlueprints.map((task) => {
                      return (
                        <div key={task.id} className="p-5 transition hover:bg-accent/5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-semibold text-accent">{task.code}</span>
                                <span className="badge">{task.status}</span>
                                {task.distributionType && (
                                  <span className="badge badge--accent">
                                    {task.distributionType}
                                  </span>
                                )}
                                {task.department && (
                                  <span className="badge">
                                    {task.department}
                                  </span>
                                )}
                              </div>

                              <h3 className="mt-2 text-sm font-semibold text-text">{task.examination}</h3>
                              <p className="mt-1 text-xs text-secondary">
                                Subject: <span className="font-medium text-text">{task.subject}</span>
                                {task.totalMarks !== null && (
                                  <>
                                    <span className="mx-1.5">•</span>
                                    Total Marks: <span className="font-medium text-text">{task.totalMarks}</span>
                                  </>
                                )}
                              </p>
                            </div>

                            <div className="text-right">
                              <p className="eyebrow">Deadline</p>
                              <p className="mt-1 flex items-center justify-end gap-1.5 text-xs font-semibold text-text">
                                <CalendarClock size={14} className="text-warning" />
                                {task.deadline}
                              </p>
                            </div>
                          </div>

                          {/* Blueprint Sections Breakdown */}
                          {task.sections.length > 0 && (
                            <div className="inset mt-4 p-3.5">
                              <div className="eyebrow mb-2 flex items-center justify-between">
                                <span>Blueprint Topics ({task.sections.length})</span>
                                <span>{task.required} Total Questions</span>
                              </div>
                              <div className="divide-y divide-border/60">
                                {task.sections.map((sec) => (
                                  <div
                                    key={sec.id}
                                    className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 text-xs"
                                  >
                                    <span className="font-medium text-text">{sec.topicName}</span>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="badge badge--success">
                                        Easy: {sec.easyQuestions}
                                      </span>
                                      <span className="badge badge--warning">
                                        Medium: {sec.mediumQuestions}
                                      </span>
                                      <span className="badge badge--error">
                                        Hard: {sec.hardQuestions}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="inset mt-4 px-3.5 py-3 text-xs text-secondary">
                            <p className="font-semibold text-text">Marking policy</p>
                            {task.marksMode === "UNIFORM" ? <p className="mt-1">{task.marksPerQuestion} mark(s) for each question</p> : task.marksMode === "DIFFICULTY_BASED" ? <p className="mt-1">Easy {task.easyMarks} · Medium {task.mediumMarks} · Hard {task.hardMarks} marks per question</p> : <p className="mt-1">Refer to the assigned blueprint instructions.</p>}
                          </div>

                          <div className="mt-4 flex justify-end">
                            <button type="button" onClick={() => { setSelectedBlueprint(task); navigate("create-questions"); }} className="button button--outline button--sm">
                              Create questions
                              <ChevronRight size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 px-5 py-3">
                    <p className="text-xs text-secondary">
                      Showing {visibleBlueprints.length} of {assignedBlueprints.length} assignments
                    </p>

                    {assignedBlueprints.length > 2 && (
                      <button type="button" onClick={() => setShowAllTasks((current) => !current)} className="link">
                        {showAllTasks ? "Show fewer" : "View all assignments"}
                        <ChevronRight size={14} />
                      </button>
                    )}
                  </div>
                </>
              )}
            </Card>

            {/* Recent notifications are backed by the notifications API */}
            <Card className="overflow-hidden">
              <SectionHeader icon={History} title="Recent Notifications" />
              {notificationsLoading ? (
                <p className="p-5 text-sm text-secondary">Loading notifications…</p>
              ) : notificationsError ? (
                <div className="p-5 text-sm text-error">{notificationsError}</div>
              ) : notifications.length === 0 ? (
                <div className="p-6 text-center text-sm text-secondary">No notifications to display.</div>
              ) : (
                <div className="divide-y divide-border/60">
                  {notifications.slice(0, 4).map((item) => (
                    <div key={item.id} className="px-5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium text-text">{item.title || item.message || item.notificationType || "Notification"}</p>
                        {item.unread && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />}
                      </div>
                      {item.description && <p className="mt-1 text-xs leading-5 text-secondary">{item.description}</p>}
                      <p className="mt-1 text-xs text-secondary">{item.time}</p>
                    </div>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => { setNotificationOpen(true); fetchNotifications(); }} className="link w-full justify-center border-t border-border/60 px-4 py-3 focus-visible:-outline-offset-2">
                Open notifications <ChevronRight size={14} />
              </button>
            </Card>
          </div>

          {/* Right column: Schedule + Deadlines + Calendar */}
          <div className="space-y-5">
            <UpcomingSchedule Card={Card} SectionHeader={SectionHeader} events={examinerEvents} loading={eventsLoading} error={eventsError} />

            {/* Upcoming Deadlines */}
            <Card className="overflow-hidden">
              <SectionHeader icon={CalendarClock} title="Upcoming Deadlines" />

              <div className="space-y-4 p-5">
                {blueprintsLoading ? (
                  <p className="py-3 text-xs text-secondary">Loading deadlines...</p>
                ) : pendingDeadlines.length > 0 ? (
                  pendingDeadlines.map((task) => {
                    const badge = getDeadlineBadgeParts(task.deadlineRaw);
                    return (
                      <div key={task.id} className="flex gap-3">
                        <div className="inset flex h-11 w-11 shrink-0 flex-col items-center justify-center">
                          <span className="font-mono text-2xs font-medium uppercase leading-tight text-accent">{badge.month}</span>
                          <span className="text-sm font-bold leading-tight text-text">{badge.day}</span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-text">{task.subject}</p>
                          <p className="mt-1 text-xs text-secondary">{task.examination} · Due {task.deadline}</p>
                          <p className="mt-1 text-xs font-medium text-warning">
                            {task.required} questions · {task.totalMarks ?? "—"} marks
                          </p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="py-3 text-sm text-secondary">
                    {blueprintsError ? "Unable to load deadlines." : "No pending assignment deadlines."}
                  </p>
                )}
              </div>
            </Card>

            <ExaminationCalendar
              officialEvents={examinerEvents}
              loading={eventsLoading}
              error={eventsError}
              onFetchEventDetail={fetchEventById}
              reminders={reminders}
              onRemindersChange={setReminders}
            />
          </div>
        </div>
      </div>
    );
  };

  const MyPapers = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">My Assignments</h1>
          <p className="page-subtitle">Blueprints assigned to your examiner account by the administrator.</p>
        </div>
        <button onClick={fetchAssignedBlueprints} className="button button--outline">Refresh</button>
      </div>
      <Card className="overflow-hidden">
        {blueprintsLoading ? <div className="p-10 text-center text-sm text-secondary">Loading assigned blueprints…</div> :
          blueprintsError ? <div className="p-6 text-center"><p className="text-sm text-error">{blueprintsError}</p><button onClick={fetchAssignedBlueprints} className="link mt-3">Try again</button></div> :
          filteredBlueprints.length === 0 ? <div className="p-10 text-center"><ClipboardList size={30} className="mx-auto text-muted"/><p className="mt-3 text-sm font-semibold text-text">{assignedBlueprints.length ? "No matching assignments" : "No assignments yet"}</p><p className="mt-1 text-sm text-secondary">New blueprints assigned by the administrator will appear here.</p></div> :
          <div className="divide-y divide-border/60">{filteredBlueprints.map((task) => (
            <div key={task.id} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-xs font-semibold text-accent">Blueprint #{task.id}</p><h2 className="mt-1.5 text-base font-bold text-text">{task.examination}</h2><p className="mt-1 text-sm text-secondary">{task.subject}{task.department ? ` · ${task.department}` : ""}</p></div>
                <span className="badge badge--accent">{task.distributionType || "Assigned"}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="inset p-3"><p className="eyebrow">Questions</p><p className="mt-1 text-lg font-semibold text-text">{task.required}</p></div>
                <div className="inset p-3"><p className="eyebrow">Total marks</p><p className="mt-1 text-lg font-semibold text-text">{task.totalMarks ?? "—"}</p></div>
                <div className="inset p-3"><p className="eyebrow">Marking</p><p className="mt-1 text-sm font-semibold text-text">{task.marksMode === "UNIFORM" ? `${task.marksPerQuestion} / question` : task.marksMode === "DIFFICULTY_BASED" ? "By difficulty" : "As specified"}</p></div>
                <div className="inset p-3"><p className="eyebrow">Deadline</p><p className="mt-1 text-sm font-semibold text-text">{task.deadline}</p></div>
              </div>
              {task.marksMode === "DIFFICULTY_BASED" && <p className="mt-3 text-xs text-secondary">Easy: {task.easyMarks} mark(s) · Medium: {task.mediumMarks} mark(s) · Hard: {task.hardMarks} mark(s) per question</p>}
              <div className="inset mt-4 p-3.5"><p className="eyebrow mb-2">Required question distribution</p><div className="flex flex-wrap gap-2">{task.sections.map((sec) => <span key={sec.id} className="badge">{sec.topicName}: E {sec.easyQuestions} · M {sec.mediumQuestions} · H {sec.hardQuestions}</span>)}</div></div>
              <div className="mt-4 flex justify-end"><button onClick={() => { setSelectedBlueprint(task); navigate("create-questions"); }} className="button button--primary button--sm">Create questions <ChevronRight size={16}/></button></div>
            </div>))}</div>}
      </Card>
    </div>
  );

  const ActivityLog = () => (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">
          Activity Log
        </h1>

        <p className="page-subtitle">
          Read-only record of activity performed on your N.E.T.R.A. account.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="panel__header">
          <h2 className="panel__title">
            <Activity size={18} />
            Account Activity
          </h2>

          <span className="badge">
            Read only
          </span>
        </div>

        <div className="p-10 text-center">
          <History size={28} className="mx-auto text-muted" />
          <p className="mt-3 text-sm font-semibold text-text">Activity history is not connected yet</p>
          <p className="mt-1 text-xs text-secondary">This page will show server-recorded examiner actions when an activity-log endpoint is available.</p>
        </div>
      </Card>
    </div>
  );

  const HelpPage = () => {
    const faqs = [
      [
        "How do I upload a question paper?",
        "Use the Upload Question Paper section on the Dashboard and select the finalized PDF. The uploaded file is associated with the relevant examination schedule.",
      ],
      [
        "What format should the question paper be?",
        "The current portal accepts PDF files. Check the upload form for the currently configured file-size limit.",
      ],
      [
        "How is the examination schedule selected?",
        "The examination schedule should be assigned by the examination authority. The examiner selects the applicable examination and shift rather than inventing an arbitrary schedule.",
      ],
      [
        "What does Action Required mean?",
        "It means the submitted paper requires attention from the examiner before it can continue through the system workflow.",
      ],
      [
        "Can I modify a finalized paper?",
        "The examiner should not modify a paper after it reaches a protected/finalized stage through the normal workflow.",
      ],
      [
        "Can I see encryption keys?",
        "No. Security keys, decryption secrets and internal security credentials are not exposed through the examiner portal.",
      ],
    ];

    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div>
          <h1 className="page-title">
            Help & Support
          </h1>

          <p className="page-subtitle">
            Guidance for using the N.E.T.R.A. Examiner Portal.
          </p>
        </div>

        <Card>
          <SectionHeader icon={HelpCircle} title="Frequently Asked Questions" />

          <div className="divide-y divide-border/60">
            {faqs.map(([question, answer]) => (
              <details key={question} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-text">
                  {question}

                  <ChevronDown
                    size={17}
                    className="shrink-0 text-secondary transition group-open:rotate-180"
                  />
                </summary>

                <p className="mt-3 max-w-3xl text-sm leading-6 text-secondary">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex gap-4 p-5">
            <div className="icon-tile">
              <LifeBuoy size={20} />
            </div>

            <div>
              <h2 className="text-base font-bold text-text">
                Need further assistance?
              </h2>

              <p className="mt-1 text-sm text-secondary">
                Contact the authorized N.E.T.R.A. support team for account,
                examination schedule or submission-related issues.
              </p>

              {/* A new tab, so the examiner's unsaved work here isn't lost. */}
              <a href="/contact" target="_blank" rel="noreferrer" className="button button--outline button--sm mt-4">
                Contact Support
              </a>
            </div>
          </div>
        </Card>
      </div>
    );
  };

  const ChooseAssignment = () => (
    <Card className="p-10 text-center">
      <BookOpen size={30} className="mx-auto text-muted" />
      <h1 className="page-title mt-3">Create questions</h1>
      <p className="page-subtitle">Questions belong to an assignment. Choose the one you want to work on first.</p>
      <button onClick={() => navigate("papers")} className="button button--primary mt-5">
        Choose an assignment <ChevronRight size={16} />
      </button>
    </Card>
  );

  // Call these pages instead of rendering them as <Dashboard />. They are redefined on every
  // render, so React would treat each one as a new component and discard its state.
  const renderPage = () => {
    switch (view) {
      case "papers":
        return MyPapers();

      case "create-questions":
        if (!selectedBlueprint) return ChooseAssignment();
        return (
          <UploadQuestionPaper
            key={selectedBlueprint.id}
            embedded
            blueprint={selectedBlueprint}
            savedQuestions={questionsByBlueprint[selectedBlueprint.id]}
            onQuestionsChange={(questions) =>
              setQuestionsByBlueprint((current) => ({ ...current, [selectedBlueprint.id]: questions }))
            }
          />
        );

      case "activity":
        return ActivityLog();

      case "profile":
        return <ExaminerProfile examiner={examiner} saved={savedProfile} onSave={setSavedProfile} />;

      case "help":
        return HelpPage();

      default:
        return Dashboard();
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
              {sessionExpired && (
                <div role="alert" className="alert alert--warning mb-5 flex-wrap items-center justify-between">
                  <p>Your session has expired. Copy anything you still need from this page, then sign in again.</p>
                  <button type="button" onClick={() => endSession("/login")} className="button button--outline button--sm">
                    Sign in again
                  </button>
                </div>
              )}
              {renderPage()}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}