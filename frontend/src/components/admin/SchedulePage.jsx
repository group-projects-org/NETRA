import { useRef, useState } from "react";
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
import describeError from "../common/describeError";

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
  // Only the newest request may update the list, so a slow reply can't show the wrong department.
  const latestExaminerRequest = useRef(0);

  // Topic-wise Question Distribution State
  const [sections, setSections] = useState([newTopic()]);

  // Form Submission State
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);

  const resetExaminers = () => {
    latestExaminerRequest.current += 1;
    setLoadingExaminers(false);
    setSelectedDepartment("");
    setDepartmentExaminers([]);
    setSelectedExaminerIds([]);
    setExaminerError("");
  };

  const handleDistributionChange = (mode) => {
    setDistributionType(mode);
    resetExaminers();
    setFormError("");
  };

  // Exact department-wise examiner fetch pattern from AdminDashboard.jsx
  const handleDepartmentChange = async (event) => {
    const department = event.target.value;
    resetExaminers();
    const request = latestExaminerRequest.current;
    setSelectedDepartment(department);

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
      if (request === latestExaminerRequest.current) setDepartmentExaminers(examinerList);
    } catch (error) {
      if (request === latestExaminerRequest.current) {
        setExaminerError(describeError(error, "Something went wrong while fetching examiners."));
      }
    } finally {
      if (request === latestExaminerRequest.current) setLoadingExaminers(false);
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
    resetExaminers();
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
    if (new Date(`${deadlineDate}T${deadlineTime}`) <= new Date()) {
      return setFormError("The deadline must be in the future.");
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
            duration: `${marksNum} Marks • ${totals.all} Questions`,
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
      setFormError(describeError(err, "Unable to create blueprint."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="page-title">
            Exam Schedule &amp; Question Blueprints
          </h1>
          <p className="page-subtitle">
            Configure examination schedules, topic-wise question distributions, and examiner assignments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFormError("");
          }}
          className="button button--primary"
        >
          {showForm ? <X size={17} /> : <Plus size={17} />}
          {showForm ? "Close Form" : "Add Exam"}
        </button>
      </div>

      {/* Success Feedback */}
      {successInfo && (
        <div className="alert alert--success justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">{successInfo.message}</p>
              {(successInfo.blueprintId != null || successInfo.assignedExaminerCount != null) && (
                <p className="mt-1 text-xs">
                  {successInfo.blueprintId != null && `Blueprint ID: #${successInfo.blueprintId}`}
                  {successInfo.blueprintId != null && successInfo.assignedExaminerCount != null && " • "}
                  {successInfo.assignedExaminerCount != null &&
                    `Assigned Examiners: ${successInfo.assignedExaminerCount}`}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuccessInfo(null)}
            aria-label="Dismiss message"
            className="icon-button"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Question Blueprint Creation Form */}
      {showForm && (
        <form
          onSubmit={handleCreateBlueprint}
          className="panel overflow-hidden"
        >
          <div className="panel__header px-6">
            <div className="flex items-center gap-3">
              <div className="icon-tile">
                <BookOpen size={18} />
              </div>
              <div>
                <h2 className="panel__title">
                  Create Examination &amp; Question Blueprint
                </h2>
                <p className="text-xs text-secondary">
                  Define paper structure, marks, submission deadline, and target examiners.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            {/* Section 1: Exam Details */}
            <div>
              <h3 className="section-label mb-3.5">
                1. Exam Details
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="field-label">
                    Examination Name <span className="text-error">*</span>
                  </label>
                  <input
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    placeholder="e.g. JEE Main 2026"
                    className="field"
                  />
                </div>

                <div>
                  <label className="field-label">
                    Subject <span className="text-error">*</span>
                  </label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Physics"
                    className="field"
                  />
                </div>

                <div>
                  <label className="field-label">
                    Total Marks <span className="text-error">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(e.target.value)}
                    placeholder="e.g. 100"
                    className="field"
                  />
                </div>

                <div>
                  <label className="field-label">
                    Deadline Date <span className="text-error">*</span>
                  </label>
                  <input
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                    className="field"
                  />
                </div>

                <div>
                  <label className="field-label">
                    Deadline Time <span className="text-error">*</span>
                  </label>
                  <input
                    type="time"
                    step="1"
                    value={deadlineTime}
                    onChange={(e) => setDeadlineTime(e.target.value)}
                    className="field"
                  />
                </div>
              </div>
              <div className="inset mt-5 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h4 className="text-sm font-semibold text-text">Question marking policy</h4><p className="mt-1 text-xs text-secondary">The examiner will follow these marks while creating questions.</p></div>
                  <span className={`badge ${calculatedMarks === Number(totalMarks) && Number(totalMarks) > 0 ? "badge--success" : "badge--warning"}`}>Calculated: {calculatedMarks} / {Number(totalMarks) || 0} marks</span>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div><label className="field-label">Marking mode</label><select value={marksMode} onChange={(e) => setMarksMode(e.target.value)} className="field"><option value="UNIFORM">Uniform marks per question</option><option value="DIFFICULTY_BASED">Marks by difficulty</option></select></div>
                  {marksMode === "UNIFORM" ? <div><label className="field-label">Marks per question</label><input type="number" min="1" step="1" value={marksPerQuestion} onChange={(e) => setMarksPerQuestion(e.target.value)} className="field"/></div> : <div className="grid grid-cols-3 gap-2 sm:col-span-1"><div><label className="field-label">Easy</label><input type="number" min="1" step="1" value={easyMarks} onChange={(e) => setEasyMarks(e.target.value)} className="field"/></div><div><label className="field-label">Medium</label><input type="number" min="1" step="1" value={mediumMarks} onChange={(e) => setMediumMarks(e.target.value)} className="field"/></div><div><label className="field-label">Hard</label><input type="number" min="1" step="1" value={hardMarks} onChange={(e) => setHardMarks(e.target.value)} className="field"/></div></div>}
                </div>
                <p className="mt-3 text-xs text-secondary">Marks are calculated from the topic-wise question counts below. The calculated value must equal Total Marks before creation.</p>
              </div>
            </div>

            {/* Section 2: Distribution */}
            <div className="border-t border-border/60 pt-6">
              <h3 className="section-label mb-3.5">
                2. Examiner Distribution
              </h3>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleDistributionChange("ALL")}
                  className={`choice ${distributionType === "ALL" ? "choice--active" : ""}`}
                >
                  <div
                    className={`icon-tile ${
                      distributionType === "ALL" ? "" : "icon-tile--neutral"
                    }`}
                  >
                    <Users size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text">All Active Examiners</p>
                    <p className="mt-0.5 text-xs text-secondary">
                      Assign automatically to all active examiners across departments.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDistributionChange("DEPARTMENT")}
                  className={`choice ${distributionType === "DEPARTMENT" ? "choice--active" : ""}`}
                >
                  <div
                    className={`icon-tile ${
                      distributionType === "DEPARTMENT" ? "" : "icon-tile--neutral"
                    }`}
                  >
                    <Building2 size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text">Department-wise</p>
                    <p className="mt-0.5 text-xs text-secondary">
                      Choose a department and select specific active examiners.
                    </p>
                  </div>
                </button>
              </div>

              {distributionType === "DEPARTMENT" && (
                <div className="inset mt-4 space-y-4 p-4">
                  <div className="grid gap-4 md:grid-cols-2 md:items-end">
                    <div>
                      <label className="field-label">
                        Department <span className="text-error">*</span>
                      </label>
                      <select
                        value={selectedDepartment}
                        onChange={handleDepartmentChange}
                        className="field"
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
                      <span className="badge badge--accent">
                        {selectedExaminerIds.length}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-semibold text-text">Available Examiners</h4>
                      <p className="mt-0.5 text-2xs text-secondary">
                        {departmentExaminers.length} examiner{departmentExaminers.length === 1 ? "" : "s"} found
                      </p>
                    </div>
                    {departmentExaminers.length > 0 && (
                      <button
                        type="button"
                        onClick={toggleSelectAllExaminers}
                        className="link"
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
                    <div className="alert alert--error">
                      {examinerError}
                    </div>
                  )}

                  <div className="max-h-60 overflow-y-auto rounded-xl border border-border/60 bg-surface">
                    {loadingExaminers ? (
                      <div className="flex min-h-[140px] items-center justify-center gap-2 text-xs text-secondary">
                        <Loader2 size={17} className="animate-spin text-accent" />
                        Loading examiners...
                      </div>
                    ) : !selectedDepartment ? (
                      <div className="flex min-h-[140px] flex-col items-center justify-center px-4 text-center text-secondary">
                        <Search size={20} className="mb-2" />
                        <p className="text-xs">Select a department to view examiners.</p>
                      </div>
                    ) : departmentExaminers.length === 0 ? (
                      <div className="flex min-h-[140px] items-center justify-center px-4 text-center text-xs text-secondary">
                        No active examiners found in this department.
                      </div>
                    ) : (
                      <div className="divide-y divide-border/60">
                        {departmentExaminers.map((examiner) => {
                          const examinerDbId = Number(examiner.id);
                          const isSelected = selectedExaminerIds.includes(examinerDbId);
                          return (
                            <label
                              key={examiner.id}
                              className={`flex cursor-pointer items-start gap-3 px-4 py-3.5 transition hover:bg-accent/5 ${
                                isSelected ? "bg-accent/10" : ""
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleExaminerSelection(examinerDbId)}
                                className="mt-0.5 h-4 w-4"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-semibold text-text">
                                  {examiner.full_name || examiner.name || "Unnamed examiner"}
                                </span>
                                <span className="mt-0.5 block font-mono text-2xs text-accent">
                                  {examiner.examiner_id || examiner.examinerId || ""}
                                </span>
                                <span className="mt-0.5 block break-all text-2xs text-secondary">
                                  {examiner.department || selectedDepartment}
                                  {examiner.email ? ` • ${examiner.email}` : ""}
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
                <h3 className="section-label">
                  <Layers size={16} />
                  3. Topic-wise Question Distribution
                </h3>

                <button
                  type="button"
                  onClick={() => setSections((prev) => [...prev, newTopic()])}
                  className="button button--outline button--sm"
                >
                  <Plus size={14} />
                  Add Topic
                </button>
              </div>

              <div className="space-y-3">
                {sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="inset grid gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,2.2fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end"
                  >
                    <div className="sm:col-span-2 lg:col-span-1">
                      <label className="field-label">
                        Topic #{idx + 1} Name <span className="text-error">*</span>
                      </label>
                      <input
                        value={sec.topicName}
                        onChange={(e) => updateSection(sec.id, "topicName", e.target.value)}
                        placeholder="e.g. Mechanics"
                        className="field"
                      />
                    </div>

                    <div>
                      <label className="field-label">Easy Questions</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={sec.easyQuestions}
                        onChange={(e) => updateSection(sec.id, "easyQuestions", e.target.value)}
                        className="field"
                      />
                    </div>

                    <div>
                      <label className="field-label">Medium Questions</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={sec.mediumQuestions}
                        onChange={(e) => updateSection(sec.id, "mediumQuestions", e.target.value)}
                        className="field"
                      />
                    </div>

                    <div>
                      <label className="field-label">Hard Questions</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={sec.hardQuestions}
                        onChange={(e) => updateSection(sec.id, "hardQuestions", e.target.value)}
                        className="field"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={sections.length <= 1}
                      onClick={() => setSections((prev) => prev.filter((s) => s.id !== sec.id))}
                      title="Remove Topic"
                      aria-label="Remove topic"
                      className="icon-button icon-button--danger h-10 w-auto gap-1.5 px-3 text-xs font-semibold"
                    >
                      <Trash2 size={15} />
                      <span className="lg:hidden">Remove</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Total Questions Summary */}
              <div className="inset mt-4 grid grid-cols-2 gap-3 px-4 py-3 sm:grid-cols-4">
                <div>
                  <span className="eyebrow">Easy</span>
                  <p className="mt-0.5 text-base font-bold text-text">{totals.easy}</p>
                </div>
                <div>
                  <span className="eyebrow">Medium</span>
                  <p className="mt-0.5 text-base font-bold text-text">{totals.medium}</p>
                </div>
                <div>
                  <span className="eyebrow">Hard</span>
                  <p className="mt-0.5 text-base font-bold text-text">{totals.hard}</p>
                </div>
                <div className="sm:border-l sm:border-border/60 sm:pl-4">
                  <span className="eyebrow">Total Questions</span>
                  <p className="mt-0.5 text-base font-bold text-accent">{totals.all}</p>
                </div>
              </div>
            </div>
          </div>

          {formError && (
            <div role="alert" className="alert alert--error mx-6 mb-6">
              <AlertCircle size={16} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Form Action Footer */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/60 px-6 py-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowForm(false)}
              className="button button--outline"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="button button--primary"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {submitting ? "Creating Blueprint..." : "Create & Assign Blueprint"}
            </button>
          </div>
        </form>
      )}

      {/* Scheduled Examinations & Blueprints List */}
      <div className="panel">
        <div className="panel__header">
          <h2 className="panel__title"><Clock3 size={18} />Created Blueprints</h2>
        </div>

        {schedules.length === 0 ? (
          <div className="p-10 text-center text-sm text-secondary">
            No examinations scheduled yet. Click &ldquo;Add Exam&rdquo; to create a question blueprint.
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {schedules.map((schedule) => (
              <div
                key={schedule.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div>
                  <div className="text-sm font-semibold text-text">
                    {schedule.examination}
                  </div>
                  <div className="mt-1.5 text-xs text-secondary">
                    Deadline: {schedule.date} • {schedule.time}
                  </div>
                  <div className="mt-1 text-xs text-secondary">
                    Distribution: {schedule.slot} • {schedule.duration}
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