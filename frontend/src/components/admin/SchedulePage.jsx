import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock3,
  Layers,
  Loader2,
  Plus,
  Search,
  Send,
  Users,
  X,
  Trash2
} from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_NODE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  ""
).replace(/\/$/, "");

// Aligned with AdminDashboard.jsx DEPARTMENTS list
const DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Mechanical Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Other",
];

const newTopic = () => ({
  id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  topicName: "",
  easyQuestions: 0,
  mediumQuestions: 0,
  hardQuestions: 0,
});

export default function SchedulePage({ schedules = [], setSchedules }) {
  const [showForm, setShowForm] = useState(false);

  // Blueprint Form State
  const [examName, setExamName] = useState("");
  const [subject, setSubject] = useState("");
  const [totalMarks, setTotalMarks] = useState("");
  const [marksMode, setMarksMode] = useState("UNIFORM");
  const [marksPerQuestion, setMarksPerQuestion] = useState("1");
  const [easyMarks, setEasyMarks] = useState("1");
  const [mediumMarks, setMediumMarks] = useState("2");
  const [hardMarks, setHardMarks] = useState("3");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineTime, setDeadlineTime] = useState("");
  const [distributionType, setDistributionType] = useState("ALL");

  // Department-wise Examiner Selection State (mirrors AdminDashboard Notification pattern)
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [departmentExaminers, setDepartmentExaminers] = useState([]);
  const [selectedExaminerIds, setSelectedExaminerIds] = useState([]);
  const [loadingExaminers, setLoadingExaminers] = useState(false);
  const [examinerError, setExaminerError] = useState("");

  // Topic-wise Question Distribution State
  const [sections, setSections] = useState([newTopic()]);

  // Form Submission State
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);

  const handleDistributionChange = (mode) => {
    setDistributionType(mode);
    setSelectedDepartment("");
    setDepartmentExaminers([]);
    setSelectedExaminerIds([]);
    setExaminerError("");
    setFormError("");
  };

  // Exact department-wise examiner fetch pattern from AdminDashboard.jsx
  const handleDepartmentChange = async (event) => {
    const department = event.target.value;
    setSelectedDepartment(department);
    setDepartmentExaminers([]);
    setSelectedExaminerIds([]);
    setExaminerError("");

    if (!department) return;
    if (!API_BASE_URL) {
      setExaminerError("VITE_NODE_API_URL is not configured in the frontend .env file.");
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
      setDepartmentExaminers(examinerList);
    } catch (error) {
      setExaminerError(error.message || "Something went wrong while fetching examiners.");
    } finally {
      setLoadingExaminers(false);
    }
  };

  const toggleExaminerSelection = (examinerDbId) => {
    setSelectedExaminerIds((current) =>
      current.includes(examinerDbId)
        ? current.filter((id) => id !== examinerDbId)
        : [...current, examinerDbId]
    );
  };

  const toggleSelectAllExaminers = () => {
    const allIds = departmentExaminers.map((examiner) => Number(examiner.id));
    const allSelected =
      allIds.length > 0 && allIds.every((id) => selectedExaminerIds.includes(id));

    setSelectedExaminerIds((current) =>
      allSelected
        ? current.filter((id) => !allIds.includes(id))
        : [...new Set([...current, ...allIds])]
    );
  };

  const updateSection = (id, field, value) => {
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== id) return sec;
        if (field === "topicName") return { ...sec, topicName: value };
        const cleanNum = value === "" ? "" : Math.max(0, Math.floor(Number(value) || 0));
        return { ...sec, [field]: cleanNum };
      })
    );
  };

  const totals = sections.reduce(
    (acc, s) => {
      const e = Number(s.easyQuestions) || 0;
      const m = Number(s.mediumQuestions) || 0;
      const h = Number(s.hardQuestions) || 0;
      acc.easy += e;
      acc.medium += m;
      acc.hard += h;
      acc.all += e + m + h;
      return acc;
    },
    { easy: 0, medium: 0, hard: 0, all: 0 }
  );

  const calculatedMarks = marksMode === "UNIFORM"
    ? totals.all * (Number(marksPerQuestion) || 0)
    : totals.easy * (Number(easyMarks) || 0) + totals.medium * (Number(mediumMarks) || 0) + totals.hard * (Number(hardMarks) || 0);

  const resetForm = () => {
    setExamName("");
    setSubject("");
    setTotalMarks("");
    setMarksMode("UNIFORM");
    setMarksPerQuestion("1");
    setEasyMarks("1");
    setMediumMarks("2");
    setHardMarks("3");
    setDeadlineDate("");
    setDeadlineTime("");
    setDistributionType("ALL");
    setSelectedDepartment("");
    setDepartmentExaminers([]);
    setSelectedExaminerIds([]);
    setExaminerError("");
    setSections([newTopic()]);
  };

  const handleCreateBlueprint = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setFormError("");
    setSuccessInfo(null);

    if (!examName.trim() || !subject.trim()) {
      return setFormError("Examination Name and Subject are required.");
    }
    const marksNum = Number(totalMarks);
    if (!Number.isInteger(marksNum) || marksNum <= 0) {
      return setFormError("Total Marks must be a positive whole number.");
    }
    if (!deadlineDate || !deadlineTime) {
      return setFormError("Please select both Deadline Date and Time.");
    }
    const policyValues = marksMode === "UNIFORM"
      ? [Number(marksPerQuestion)]
      : [Number(easyMarks), Number(mediumMarks), Number(hardMarks)];
    if (policyValues.some((value) => !Number.isSafeInteger(value) || value <= 0)) {
      return setFormError("Marks per question must be positive whole numbers.");
    }
    if (distributionType === "DEPARTMENT") {
      if (!selectedDepartment) {
        return setFormError("Please select a department.");
      }
      if (selectedExaminerIds.length === 0) {
        return setFormError("Please select at least one examiner from this department.");
      }
    }
    if (sections.length === 0) {
      return setFormError("At least one topic section is required.");
    }

    for (let i = 0; i < sections.length; i += 1) {
      const sec = sections[i];
      if (!sec.topicName.trim()) {
        return setFormError(`Topic #${i + 1} name cannot be empty.`);
      }
      const qTotal =
        (Number(sec.easyQuestions) || 0) +
        (Number(sec.mediumQuestions) || 0) +
        (Number(sec.hardQuestions) || 0);
      if (qTotal <= 0) {
        return setFormError(`Add at least 1 question in "${sec.topicName.trim()}".`);
      }
    }

    if (calculatedMarks !== marksNum) {
      return setFormError(`The marking policy calculates ${calculatedMarks} marks, but Total Marks is ${marksNum}. Please make them match.`);
    }

    if (!API_BASE_URL) {
      return setFormError("VITE_NODE_API_URL is not configured in the frontend .env file.");
    }

    const formattedTime = deadlineTime.length === 5 ? `${deadlineTime}:00` : deadlineTime;
    const payload = {
      examName: examName.trim(),
      subject: subject.trim(),
      totalMarks: marksNum,
      marksMode,
      marksPerQuestion: marksMode === "UNIFORM" ? Number(marksPerQuestion) : null,
      easyMarks: marksMode === "DIFFICULTY_BASED" ? Number(easyMarks) : null,
      mediumMarks: marksMode === "DIFFICULTY_BASED" ? Number(mediumMarks) : null,
      hardMarks: marksMode === "DIFFICULTY_BASED" ? Number(hardMarks) : null,
      deadline: `${deadlineDate} ${formattedTime}`,
      distributionType,
      sections: sections.map(({ topicName, easyQuestions, mediumQuestions, hardQuestions }) => ({
        topicName: topicName.trim(),
        easyQuestions: Number(easyQuestions) || 0,
        mediumQuestions: Number(mediumQuestions) || 0,
        hardQuestions: Number(hardQuestions) || 0,
      })),
    };

    if (distributionType === "DEPARTMENT") {
      payload.targetDepartment = selectedDepartment;
      payload.examinerIds = selectedExaminerIds.map(Number);
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/blueprints/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Failed to create blueprint.");
      }

      const createdId = result.data?.blueprintId;
      const assignedCount = result.data?.assignedExaminerCount ?? null;

      if (typeof setSchedules === "function" && createdId != null) {
        setSchedules((prev) => [
          {
            id: createdId,
            examination: `${payload.examName} (${payload.subject})`,
            date: deadlineDate,
            time: formattedTime,
            slot:
              distributionType === "ALL"
                ? "All Active Examiners"
                : `${selectedDepartment} (${selectedExaminerIds.length} Examiners)`,
            duration: `${marksNum} Marks â€¢ ${totals.all} Questions`,
          },
          ...prev,
        ]);
      }

      setSuccessInfo({
        message: result.message || "Blueprint created and assigned successfully.",
        blueprintId: result.data?.blueprintId,
        assignedExaminerCount: assignedCount,
      });

      resetForm();
      setShowForm(false);
    } catch (err) {
      setFormError(err.message || "Unable to create blueprint.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none transition focus:border-border focus:bg-surface focus:ring-2 focus:ring-blue-100";

  return (
    <div className="w-full space-y-6">
      {/* Top Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-accent">
            Exam Schedule &amp; Question Blueprints
          </h1>
          <p className="mt-1 text-sm text-muted">
            Configure examination schedules, topic-wise question distributions, and examiner assignments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFormError("");
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-text shadow-sm transition hover:bg-accent"
        >
          {showForm ? <X size={17} /> : <Plus size={17} />}
          {showForm ? "Close Form" : "Add Exam"}
        </button>
      </div>

      {/* Success Feedback */}
      {successInfo && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" />
            <div className="text-sm">
              <p className="font-semibold">{successInfo.message}</p>
              {(successInfo.blueprintId != null || successInfo.assignedExaminerCount != null) && (
                <p className="mt-1 text-xs text-success">
                  {successInfo.blueprintId != null && `Blueprint ID: #${successInfo.blueprintId}`}
                  {successInfo.blueprintId != null && successInfo.assignedExaminerCount != null && " â€¢ "}
                  {successInfo.assignedExaminerCount != null &&
                    `Assigned Examiners: ${successInfo.assignedExaminerCount}`}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuccessInfo(null)}
            className="text-success hover:text-emerald-900"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Question Blueprint Creation Form */}
      {showForm && (
        <form
          onSubmit={handleCreateBlueprint}
          className="overflow-hidden rounded-xl border border-border bg-surface shadow-[0_4px_20px_rgba(15,23,42,0.05)]"
        >
          <div className="flex items-center justify-between border-b border-border/60 bg-accent px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-bg text-text">
                <BookOpen size={18} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-accent">
                  Create Examination &amp; Question Blueprint
                </h2>
                <p className="text-xs text-muted">
                  Define paper structure, marks, submission deadline, and target examiners.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            {formError && (
              <div className="flex items-center gap-2.5 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-xs font-medium text-red-700">
                <AlertCircle size={16} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Section 1: Exam Details */}
            <div>
              <h3 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-accent">
                1. Exam Details
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-secondary">
                    Examination Name <span className="text-error">*</span>
                  </label>
                  <input
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    placeholder="e.g. JEE Main 2026"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-secondary">
                    Subject <span className="text-error">*</span>
                  </label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Physics"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-secondary">
                    Total Marks <span className="text-error">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(e.target.value)}
                    placeholder="e.g. 100"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-secondary">
                    Deadline Date <span className="text-error">*</span>
                  </label>
                  <input
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-secondary">
                    Deadline Time <span className="text-error">*</span>
                  </label>
                  <input
                    type="time"
                    step="1"
                    value={deadlineTime}
                    onChange={(e) => setDeadlineTime(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="mt-5 rounded-xl border border-border bg-surface/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h4 className="text-sm font-semibold text-text">Question marking policy</h4><p className="mt-1 text-xs text-muted">The examiner will follow these marks while creating questions.</p></div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${calculatedMarks === Number(totalMarks) && Number(totalMarks) > 0 ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>Calculated: {calculatedMarks} / {Number(totalMarks) || 0} marks</span>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div><label className="text-xs font-semibold text-secondary">Marking mode</label><select value={marksMode} onChange={(e) => setMarksMode(e.target.value)} className={inputCls}><option value="UNIFORM">Uniform marks per question</option><option value="DIFFICULTY_BASED">Marks by difficulty</option></select></div>
                  {marksMode === "UNIFORM" ? <div><label className="text-xs font-semibold text-secondary">Marks per question</label><input type="number" min="1" step="1" value={marksPerQuestion} onChange={(e) => setMarksPerQuestion(e.target.value)} className={inputCls}/></div> : <div className="grid grid-cols-3 gap-2 sm:col-span-1"><div><label className="text-xs font-semibold text-secondary">Easy</label><input type="number" min="1" step="1" value={easyMarks} onChange={(e) => setEasyMarks(e.target.value)} className={inputCls}/></div><div><label className="text-xs font-semibold text-secondary">Medium</label><input type="number" min="1" step="1" value={mediumMarks} onChange={(e) => setMediumMarks(e.target.value)} className={inputCls}/></div><div><label className="text-xs font-semibold text-secondary">Hard</label><input type="number" min="1" step="1" value={hardMarks} onChange={(e) => setHardMarks(e.target.value)} className={inputCls}/></div></div>}
                </div>
                <p className="mt-3 text-xs text-muted">Marks are calculated from the topic-wise question counts below. The calculated value must equal Total Marks before creation.</p>
              </div>
            </div>

            {/* Section 2: Distribution */}
            <div className="border-t border-border/60 pt-6">
              <h3 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-accent">
                2. Examiner Distribution
              </h3>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleDistributionChange("ALL")}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                    distributionType === "ALL"
                      ? "border-border bg-accent ring-2 ring-blue-100"
                      : "border-border bg-surface hover:bg-surface"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      distributionType === "ALL"
                        ? "bg-bg text-text"
                        : "bg-surface-elevated text-secondary"
                    }`}
                  >
                    <Users size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text">All Active Examiners</p>
                    <p className="mt-0.5 text-xs text-muted">
                      Assign automatically to all active examiners across departments.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDistributionChange("DEPARTMENT")}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                    distributionType === "DEPARTMENT"
                      ? "border-border bg-accent ring-2 ring-blue-100"
                      : "border-border bg-surface hover:bg-surface"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      distributionType === "DEPARTMENT"
                        ? "bg-bg text-text"
                        : "bg-surface-elevated text-secondary"
                    }`}
                  >
                    <Building2 size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text">Department-wise</p>
                    <p className="mt-0.5 text-xs text-muted">
                      Choose a department and select specific active examiners.
                    </p>
                  </div>
                </button>
              </div>

              {distributionType === "DEPARTMENT" && (
                <div className="mt-4 space-y-4 rounded-xl border border-border bg-surface/70 p-4">
                  <div className="grid gap-4 md:grid-cols-2 md:items-end">
                    <div>
                      <label className="text-xs font-semibold text-secondary">
                        Department <span className="text-error">*</span>
                      </label>
                      <select
                        value={selectedDepartment}
                        onChange={handleDepartmentChange}
                        className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-secondary outline-none focus:border-border focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">Select department</option>
                        {DEPARTMENTS.map((department) => (
                          <option key={department} value={department}>
                            {department}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5 text-xs">
                      <span className="text-secondary">Selected examiners</span>
                      <span className="rounded bg-accent px-2.5 py-0.5 font-semibold text-accent">
                        {selectedExaminerIds.length}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-semibold text-text">Available Examiners</h4>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {departmentExaminers.length} examiner{departmentExaminers.length === 1 ? "" : "s"} found
                      </p>
                    </div>
                    {departmentExaminers.length > 0 && (
                      <button
                        type="button"
                        onClick={toggleSelectAllExaminers}
                        className="text-xs font-semibold text-accent hover:text-accent"
                      >
                        {departmentExaminers.every((examiner) =>
                          selectedExaminerIds.includes(Number(examiner.id))
                        )
                          ? "Deselect All"
                          : "Select All"}
                      </button>
                    )}
                  </div>

                  {examinerError && (
                    <div className="rounded-lg border border-error/40 bg-error/10 px-3.5 py-2.5 text-xs text-red-700">
                      {examinerError}
                    </div>
                  )}

                  <div className="max-h-60 overflow-y-auto rounded-xl border border-border bg-surface">
                    {loadingExaminers ? (
                      <div className="flex min-h-[140px] items-center justify-center gap-2 text-xs text-muted">
                        <Loader2 size={17} className="animate-spin text-accent" />
                        Loading examiners...
                      </div>
                    ) : !selectedDepartment ? (
                      <div className="flex min-h-[140px] flex-col items-center justify-center px-4 text-center text-muted">
                        <Search size={20} className="mb-2" />
                        <p className="text-xs">Select a department to view examiners.</p>
                      </div>
                    ) : departmentExaminers.length === 0 ? (
                      <div className="flex min-h-[140px] items-center justify-center px-4 text-center text-xs text-muted">
                        No active examiners found in this department.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {departmentExaminers.map((examiner) => {
                          const examinerDbId = Number(examiner.id);
                          const isSelected = selectedExaminerIds.includes(examinerDbId);
                          return (
                            <label
                              key={examiner.id}
                              className={`flex cursor-pointer items-start gap-3 px-4 py-3.5 transition hover:bg-surface ${
                                isSelected ? "bg-accent" : ""
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleExaminerSelection(examinerDbId)}
                                className="mt-0.5 h-4 w-4 rounded border-border accent-[#176bb0]"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-semibold text-text">
                                  {examiner.full_name || examiner.name || "Unnamed examiner"}
                                </span>
                                <span className="mt-0.5 block font-mono text-[11px] text-accent">
                                  {examiner.examiner_id || examiner.examinerId || ""}
                                </span>
                                <span className="mt-0.5 block break-all text-[11px] text-muted">
                                  {examiner.department || selectedDepartment}
                                  {examiner.email ? ` â€¢ ${examiner.email}` : ""}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Section 3: Topic-wise Question Distribution */}
            <div className="border-t border-border/60 pt-6">
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers size={16} className="text-accent" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-accent">
                    3. Topic-wise Question Distribution
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setSections((prev) => [...prev, newTopic()])}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-accent px-3 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent"
                >
                  <Plus size={14} />
                  Add Topic
                </button>
              </div>

              <div className="space-y-3">
                {sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="grid gap-3 rounded-xl border border-border bg-surface/70 p-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,2.2fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end"
                  >
                    <div className="sm:col-span-2 lg:col-span-1">
                      <label className="text-xs font-semibold text-secondary">
                        Topic #{idx + 1} Name <span className="text-error">*</span>
                      </label>
                      <input
                        value={sec.topicName}
                        onChange={(e) => updateSection(sec.id, "topicName", e.target.value)}
                        placeholder="e.g. Mechanics"
                        className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none focus:border-border"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-secondary">Easy Questions</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={sec.easyQuestions}
                        onChange={(e) => updateSection(sec.id, "easyQuestions", e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none focus:border-border"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-secondary">Medium Questions</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={sec.mediumQuestions}
                        onChange={(e) => updateSection(sec.id, "mediumQuestions", e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none focus:border-border"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-secondary">Hard Questions</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={sec.hardQuestions}
                        onChange={(e) => updateSection(sec.id, "hardQuestions", e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none focus:border-border"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={sections.length <= 1}
                      onClick={() => setSections((prev) => prev.filter((s) => s.id !== sec.id))}
                      title="Remove Topic"
                      className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-error/40 bg-error/10 px-3 text-xs font-medium text-error transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={15} />
                      <span className="lg:hidden">Remove</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Total Questions Summary */}
              <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-border bg-accent px-4 py-3 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-muted">Easy</span>
                  <p className="mt-0.5 text-base font-bold text-text">{totals.easy}</p>
                </div>
                <div>
                  <span className="text-muted">Medium</span>
                  <p className="mt-0.5 text-base font-bold text-text">{totals.medium}</p>
                </div>
                <div>
                  <span className="text-muted">Hard</span>
                  <p className="mt-0.5 text-base font-bold text-text">{totals.hard}</p>
                </div>
                <div className="sm:border-l sm:border-border sm:pl-4">
                  <span className="font-semibold text-accent">Total Questions</span>
                  <p className="mt-0.5 text-base font-bold text-accent">{totals.all}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Form Action Footer */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border bg-surface px-6 py-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-secondary hover:bg-surface-elevated disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-text shadow-sm transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {submitting ? "Creating Blueprint..." : "Create & Assign Blueprint"}
            </button>
          </div>
        </form>
      )}

      {/* Scheduled Examinations & Blueprints List */}
      <div className="rounded-xl border border-border bg-surface shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-2.5 border-b border-border/60 px-5 py-4">
          <Clock3 size={19} className="text-accent" />
          <h2 className="text-[15px] font-semibold text-text">Created Blueprints</h2>
        </div>

        {schedules.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted">
            No examinations scheduled yet. Click &ldquo;Add Exam&rdquo; to create a question blueprint.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {schedules.map((schedule) => (
              <div
                key={schedule.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div>
                  <div className="text-sm font-semibold text-text">
                    {schedule.examination}
                  </div>
                  <div className="mt-1.5 text-xs text-muted">
                    Deadline: {schedule.date} â€¢ {schedule.time}
                  </div>
                  <div className="mt-1 text-xs text-muted">
                    Distribution: {schedule.slot} â€¢ {schedule.duration}
                  </div>
                </div>


              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}