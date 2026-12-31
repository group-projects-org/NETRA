import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileImage,
  FileText,
  LayoutDashboard,
  LockKeyhole,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import Brand from "../common/Brand";

// Shown only by the standalone /examiner/upload page, which has no blueprint to work from.
const SAMPLE_ASSIGNMENT = {
  id: "EX-102",
  examination: "National Eligibility Test",
  subject: "Computer Networks",
  set: "A",
  language: "English",
  requiredQuestions: 10,
  deadline: "10 Nov 2026",
};

const EMPTY_QUESTION = {
  text: "",
  options: ["", "", "", ""],
  correctAnswer: "",
  difficulty: "Medium",
  marks: "1",
  negativeMarks: "0",
  image: null,
};

const OPTION_LABELS = ["A", "B", "C", "D"];

function Panel({ children, className = "" }) {
  return <section className={`panel ${className}`}>{children}</section>;
}

function FieldLabel({ children, optional = false }) {
  return <label className="field-label">{children}{optional && <span className="ml-1.5 font-normal">Optional</span>}</label>;
}

function StatusPill({ children, color = "slate" }) {
  const colors = {
    slate: "",
    blue: "badge--accent",
    green: "badge--success",
    amber: "badge--warning",
  };
  return <span className={`badge ${colors[color]}`}>{children}</span>;
}

// Marks a new question should start with under the assignment's marking policy.
const marksFor = (blueprint, difficulty) => {
  if (blueprint?.marksMode === "UNIFORM") return String(blueprint.marksPerQuestion ?? EMPTY_QUESTION.marks);
  if (blueprint?.marksMode === "DIFFICULTY_BASED") {
    const marks = { Easy: blueprint.easyMarks, Medium: blueprint.mediumMarks, Hard: blueprint.hardMarks };
    return String(marks[difficulty] ?? EMPTY_QUESTION.marks);
  }
  return EMPTY_QUESTION.marks;
};

const newQuestion = (blueprint) => ({
  ...EMPTY_QUESTION,
  options: [...EMPTY_QUESTION.options],
  marks: marksFor(blueprint, EMPTY_QUESTION.difficulty),
});

const nextQuestionId = (questions) => {
  const highest = Math.max(0, ...questions.map((item) => Number(item.id.slice(2))));
  return `Q-${String(highest + 1).padStart(2, "0")}`;
};

export default function UploadQuestionPaper({ embedded = false, blueprint, savedQuestions = [], onQuestionsChange }) {
  const assignment = blueprint
    ? {
        id: blueprint.code,
        examination: blueprint.examination,
        subject: blueprint.subject,
        requiredQuestions: blueprint.required,
        deadline: blueprint.deadline,
      }
    : SAMPLE_ASSIGNMENT;

  const [questions, setQuestions] = useState(savedQuestions);
  const [question, setQuestion] = useState(() => newQuestion(blueprint));
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [questionSearch, setQuestionSearch] = useState("");
  const [requestedPage, setQuestionPage] = useState(1);
  const fileRef = useRef(null);
  const formRef = useRef(null);

  const pageSize = 5;
  const filteredQuestions = questions.filter((item) => item.text.toLowerCase().includes(questionSearch.trim().toLowerCase()) || item.id.toLowerCase().includes(questionSearch.trim().toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));
  const questionPage = Math.min(requestedPage, totalPages);
  const visibleQuestions = filteredQuestions.slice((questionPage - 1) * pageSize, questionPage * pageSize);

  const completedCount = questions.length;
  const remaining = Math.max(0, assignment.requiredQuestions - completedCount);
  const canFinish = completedCount > 0 && remaining === 0;
  const progress = remaining ? Math.round((completedCount / assignment.requiredQuestions) * 100) : 100;
  const totalMarks = useMemo(() => questions.reduce((total, item) => total + Number(item.marks || 0), 0), [questions]);

  const changeQuestions = (next) => {
    setQuestions(next);
    onQuestionsChange?.(next);
  };

  const updateQuestion = (key, value) => {
    setQuestion((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    setNotice("");
  };

  const updateDifficulty = (difficulty) => {
    updateQuestion("difficulty", difficulty);
    if (blueprint?.marksMode === "DIFFICULTY_BASED") updateQuestion("marks", marksFor(blueprint, difficulty));
  };

  const updateOption = (index, value) => {
    setQuestion((current) => ({ ...current, options: current.options.map((option, i) => i === index ? value : option) }));
    setErrors((current) => ({ ...current, options: "" }));
  };

  const resetForm = () => {
    setQuestion(newQuestion(blueprint));
    setErrors({});
    setActiveQuestion(null);
    setNotice("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const validateQuestion = () => {
    const nextErrors = {};
    if (!question.text.trim()) nextErrors.text = "Add the question statement before saving.";
    if (question.options.some((option) => !option.trim())) nextErrors.options = "Fill in all four answer options.";
    else if (new Set(question.options.map((option) => option.trim().toLowerCase())).size !== 4) nextErrors.options = "Each answer option must be different.";
    if (!question.correctAnswer) nextErrors.correctAnswer = "Choose the correct answer.";
    if (!question.marks || Number(question.marks) <= 0) nextErrors.marks = "Marks must be greater than zero.";
    return nextErrors;
  };

  const saveQuestion = (event) => {
    event.preventDefault();
    const nextErrors = validateQuestion();
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      setNotice("");
      return;
    }

    const savedQuestion = {
      ...question,
      options: [...question.options],
      id: activeQuestion ?? nextQuestionId(questions),
    };

    changeQuestions(activeQuestion
      ? questions.map((item) => item.id === activeQuestion ? savedQuestion : item)
      : [...questions, savedQuestion]);
    if (!activeQuestion) setQuestionPage(Math.max(1, Math.ceil((questions.length + 1) / pageSize)));
    resetForm();
    setNotice(activeQuestion ? "Question changes saved." : "Question added to this assignment.");
  };

  const editQuestion = (item) => {
    setQuestion({ ...item, options: [...item.options] });
    setActiveQuestion(item.id);
    setErrors({});
    setNotice("");
    formRef.current.scrollIntoView({ behavior: "smooth" });
  };

  const deleteQuestion = (id) => {
    changeQuestions(questions.filter((item) => item.id !== id));
    if (activeQuestion === id) resetForm();
    setNotice("Question removed from the assignment.");
  };

  const handleImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setErrors((current) => ({ ...current, image: "Use a PNG, JPG, or WebP image." }));
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, image: "Image must be smaller than 5 MB." }));
      event.target.value = "";
      return;
    }
    updateQuestion("image", file);
  };

  const finishAssignment = () => {
    if (!canFinish) return;
    setNotice("All required questions are present. Backend submission and encryption need to be connected before this can be finalized.");
  };

  return (
    <div className={embedded ? "text-text" : "min-h-screen bg-bg text-text"}>
      <div className={embedded ? "flex" : "flex min-h-screen"}>
        {!embedded && <aside className="sidebar hidden shrink-0 lg:flex">
          <div className="flex h-20 shrink-0 items-center border-b border-border/80 px-6">
            <Brand tagline="Secure Assessment" />
          </div>
          <div className="px-4 pt-7">
            <p className="eyebrow mb-3 px-4">Workspace</p>
            <button type="button" className="nav-item"><LayoutDashboard size={18} /> Dashboard</button>
            <button type="button" className="nav-item nav-item--active mt-1"><BookOpen size={18} /> Create questions <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" /></button>
            <button type="button" className="nav-item mt-1"><FileText size={18} /> My question bank</button>
          </div>
          <div className="mt-auto p-4">
            <div className="inset p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-text"><LockKeyhole size={15} className="text-success" /> Secure workspace</div>
              <p className="text-xs leading-5 text-secondary">Your questions are prepared inside your assigned examination workspace.</p>
              <div className="mt-4 flex items-center gap-2 text-2xs font-medium text-success"><span className="h-1.5 w-1.5 rounded-full bg-success" /> Session active</div>
            </div>
            <div className="mt-4 flex items-center gap-3 border-t border-border/60 px-2 pt-4">
              <div className="avatar h-9 w-9 text-xs">EX</div>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">Examiner workspace</p><p className="mt-0.5 text-xs text-secondary">Question setter</p></div>
              <ChevronDown size={16} className="text-muted" />
            </div>
          </div>
        </aside>}

        <main className="min-w-0 flex-1">
          {!embedded && <header className="topbar justify-between">
            <div className="flex items-center gap-2 text-sm text-secondary"><span>Workspace</span><span>/</span><span className="font-semibold text-text">Create questions</span></div>
            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-1.5 text-xs font-medium text-secondary sm:flex"><LockKeyhole size={14} /> Private workspace</span>
              <div className="avatar h-9 w-9 text-xs">EX</div>
            </div>
          </header>}

          <div className={embedded ? "mx-auto w-full max-w-[1440px]" : "mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8"}>
            <div className="mb-5 border-b border-border/60 pb-5">
  <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
    <div className="min-w-0 flex-1">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="badge badge--accent">
          <FileText size={14} />
          Assignment {assignment.id}
        </span>

        <span className="badge badge--warning">
          <Clock3 size={14} />
          Due {assignment.deadline}
        </span>
      </div>

      <h1 className="page-title">
        Create question set
      </h1>

      <p className="page-subtitle max-w-2xl leading-6">
        Prepare and review multiple-choice questions for your assigned examination.
      </p>
    </div>

    <div className="flex shrink-0 flex-wrap items-center gap-3 xl:pl-6">
      <button
        type="button"
        onClick={resetForm}
        className="button button--outline"
      >
        Clear form
      </button>

      <button
        type="button"
        onClick={finishAssignment}
        disabled={!canFinish}
        className="button button--primary"
      >
        <ShieldCheck size={17} />
        Finish assignment
        <ArrowRight size={16} />
      </button>
    </div>
  </div>

            </div>

            <Panel className="mb-6 overflow-hidden">
              <div className="grid gap-0 md:grid-cols-[1.4fr_1fr]">
                <div className="p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <div className="icon-tile h-12 w-12"><BookOpen size={23} /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold text-text">{assignment.examination}</h2>{assignment.set && <StatusPill>Set {assignment.set}</StatusPill>}</div>
                      <p className="mt-1 text-sm text-secondary">Subject: <span className="font-semibold text-text">{assignment.subject}</span></p>
                      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-secondary">{assignment.language && <span>Language: <strong className="font-semibold text-text">{assignment.language}</strong></span>}<span>Question type: <strong className="font-semibold text-text">Multiple choice</strong></span><span>Assignment ID: <strong className="font-semibold text-text">{assignment.id}</strong></span></div>
                    </div>
                  </div>
                </div>
                <div className="border-t border-border/60 bg-bg/60 p-5 sm:p-6 md:border-l md:border-t-0">
                  <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-secondary">Assignment progress</p><span className="text-sm font-bold text-text">{completedCount}<span className="font-medium text-secondary"> / {assignment.requiredQuestions}</span></span></div>
                  <div className="progress"><div className="progress__bar" style={{ width: `${progress}%` }} /></div>
                  <div className="mt-3 flex items-center justify-between text-xs"><span className="font-medium text-secondary">{remaining ? `${remaining} more ${remaining === 1 ? "question" : "questions"} required` : "Required question count reached"}</span><span className="font-bold text-accent">{progress}%</span></div>
                </div>
              </div>
            </Panel>

            {notice && <div role="status" className="alert mb-5"><CheckCircle2 size={18} className="mt-0.5 shrink-0" /><p>{notice}</p><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message" className="icon-button -my-2 ml-auto"><X size={16} /></button></div>}

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
              <Panel className="overflow-hidden">
                <div className="panel__header">
                  <div><h2 className="panel__title"><FileText size={18} />{activeQuestion ? "Edit question" : "Question details"}</h2><p className="mt-1 text-xs text-secondary">Fields marked with * are required</p></div>
                  <StatusPill color="blue">{activeQuestion ?? `New question ${completedCount + 1}`}</StatusPill>
                </div>

                <form ref={formRef} onSubmit={saveQuestion} className="scroll-mt-24 space-y-6 p-5 sm:p-6">
                  <div>
                    <FieldLabel>Question statement <span className="text-error">*</span></FieldLabel>
                    <textarea value={question.text} onChange={(event) => updateQuestion("text", event.target.value)} rows={4} maxLength={2000} placeholder="Type the question clearly. Include all details needed to answer it..." className={`field resize-y leading-6 ${errors.text ? "field--invalid" : ""}`} />
                    <div className="mt-1.5 flex items-center justify-between"><p className="field-error mt-0">{errors.text}</p><p className="text-xs text-secondary">{question.text.length}/2000</p></div>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center justify-between"><FieldLabel>Answer options <span className="text-error">*</span></FieldLabel><span className="text-xs font-medium text-secondary">Select the correct answer below</span></div>
                    <div className="space-y-3">
                      {question.options.map((option, index) => (
                        <div key={OPTION_LABELS[index]} className={`field-group gap-1 px-3 py-1.5 ${question.correctAnswer === OPTION_LABELS[index] ? "field-group--success" : ""}`}>
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${question.correctAnswer === OPTION_LABELS[index] ? "bg-success text-accent-text" : "bg-surface-elevated text-text"}`}>{OPTION_LABELS[index]}</span>
                          <input value={option} onChange={(event) => updateOption(index, event.target.value)} placeholder={`Enter option ${OPTION_LABELS[index]}`} />
                          <button type="button" onClick={() => updateQuestion("correctAnswer", OPTION_LABELS[index])} aria-label={`Mark option ${OPTION_LABELS[index]} as correct`} className={`button button--sm shrink-0 ${question.correctAnswer === OPTION_LABELS[index] ? "button--success" : "button--outline"}`}>{question.correctAnswer === OPTION_LABELS[index] ? <Check size={14} /> : <span className="h-3.5 w-3.5 rounded-full border border-current" />}{question.correctAnswer === OPTION_LABELS[index] ? "Correct" : "Mark correct"}</button>
                        </div>
                      ))}
                    </div>
                    <p className="field-error">{errors.options || errors.correctAnswer}</p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div><FieldLabel>Difficulty level</FieldLabel><select value={question.difficulty} onChange={(event) => updateDifficulty(event.target.value)} className="field"><option>Easy</option><option>Medium</option><option>Hard</option></select></div>
                    <div><FieldLabel>Marks <span className="text-error">*</span></FieldLabel><input type="number" min="0.5" max="100" step="0.5" value={question.marks} onChange={(event) => updateQuestion("marks", event.target.value)} className={`field ${errors.marks ? "field--invalid" : ""}`} /><p className="field-error">{errors.marks}</p></div>
                    <div><FieldLabel>Negative marks</FieldLabel><input type="number" min="0" max="100" step="0.25" value={question.negativeMarks} onChange={(event) => updateQuestion("negativeMarks", event.target.value)} className="field" /></div>
                  </div>

                  <div>
                    <FieldLabel optional>Question image</FieldLabel>
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} className="hidden" />
                    {question.image ? (
                      <div className="alert alert--success items-center"><div className="icon-tile icon-tile--success"><FileImage size={20} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-text">{question.image.name}</p><p className="text-xs text-secondary">{(question.image.size / 1024).toFixed(0)} KB</p></div><button type="button" onClick={() => { updateQuestion("image", null); if (fileRef.current) fileRef.current.value = ""; }} aria-label="Remove image" className="icon-button icon-button--danger"><Trash2 size={16} /></button></div>
                    ) : (
                      <button type="button" onClick={() => fileRef.current?.click()} className="inset flex w-full flex-col items-center justify-center border-dashed border-border px-4 py-5 text-center hover:border-accent hover:bg-accent/10"><span className="icon-tile mb-2"><UploadCloud size={20} /></span><span className="text-sm font-semibold text-text">Click to upload an image</span><span className="mt-1 text-xs text-secondary">PNG, JPG or WebP · Maximum 5 MB</span></button>
                    )}
                    <p className="field-error">{errors.image}</p>
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-border/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex gap-2"><button type="button" onClick={resetForm} className="button button--outline">Cancel</button><button type="submit" className="button button--primary"><Save size={16} /> {activeQuestion ? "Save changes" : "Add question"} <Plus size={15} /></button></div>
                  </div>
                </form>
              </Panel>

              <div className="space-y-6">
                <Panel className="overflow-hidden">
                  <div className="panel__header flex-wrap">
                    <div className="flex w-full items-start justify-between gap-3">
                      <div>
                        <h2 className="panel__title">Question bank</h2>
                        <p className="mt-1 text-xs leading-5 text-secondary">Review and manage questions in this assignment.</p>
                      </div>
                      <span className="badge badge--accent">{completedCount}</span>
                    </div>
                    <div className="relative w-full">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                      <input value={questionSearch} onChange={(event) => { setQuestionSearch(event.target.value); setQuestionPage(1); }} placeholder="Search questions..." aria-label="Search saved questions" className="field pl-9" />
                    </div>
                  </div>

                  <div className="p-3">
                    {questions.length === 0 ? (
                      <div className="inset border-dashed px-4 py-8 text-center">
                        <FileText size={22} className="mx-auto text-muted" />
                        <p className="mt-3 text-sm font-medium text-text">No questions added</p>
                        <p className="mt-1 text-xs leading-5 text-secondary">Questions you add will appear here.</p>
                      </div>
                    ) : filteredQuestions.length === 0 ? (
                      <div className="px-3 py-8 text-center">
                        <Search size={20} className="mx-auto text-muted" />
                        <p className="mt-2 text-sm font-medium text-text">No matching questions</p>
                        <p className="mt-1 text-xs text-secondary">Try another question number or keyword.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-border/60">
                        {visibleQuestions.map((item) => {
                          const questionNumber = questions.findIndex((saved) => saved.id === item.id) + 1;
                          return (
                            <div key={item.id} className={`py-3 first:pt-1 last:pb-1 ${activeQuestion === item.id ? "rounded-lg bg-accent/10 px-2" : "px-1"}`}>
                              <div className="flex items-start gap-3">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface-elevated text-2xs font-semibold text-text">{String(questionNumber).padStart(2, "0")}</span>
                                <div className="min-w-0 flex-1">
                                  <button type="button" onClick={() => editQuestion(item)} className="block w-full text-left text-sm font-medium leading-5 text-text hover:text-accent">{item.text}</button>
                                  <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <StatusPill color={item.difficulty === "Easy" ? "green" : item.difficulty === "Hard" ? "amber" : "blue"}>{item.difficulty}</StatusPill>
                                    <span className="text-2xs text-secondary">{item.marks} {Number(item.marks) === 1 ? "mark" : "marks"}</span>
                                    <button type="button" onClick={() => editQuestion(item)} className="link ml-auto">Edit</button>
                                    <button type="button" onClick={() => deleteQuestion(item.id)} aria-label={`Remove question ${questionNumber}`} className="icon-button icon-button--danger h-7 w-7"><Trash2 size={14} /></button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {filteredQuestions.length > 0 && (
                      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3">
                        <p className="text-2xs text-secondary">Showing {((questionPage - 1) * pageSize) + 1}→{Math.min(questionPage * pageSize, filteredQuestions.length)} of {filteredQuestions.length}</p>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => setQuestionPage((page) => Math.max(1, page - 1))} disabled={questionPage === 1} aria-label="Previous questions" className="icon-button icon-button--outline h-7 w-7"><ChevronLeft size={15} /></button>
                          <span className="min-w-12 text-center text-xs font-medium text-secondary">{questionPage} / {totalPages}</span>
                          <button type="button" onClick={() => setQuestionPage((page) => Math.min(totalPages, page + 1))} disabled={questionPage === totalPages} aria-label="Next questions" className="icon-button icon-button--outline h-7 w-7"><ChevronRight size={15} /></button>
                        </div>
                      </div>
                    )}

                    <div className="inset mt-4 p-3">
                      <div className="flex items-center justify-between text-xs"><span className="text-secondary">Total marks</span><span className="font-semibold tabular-nums text-text">{totalMarks}</span></div>
                      <div className="mt-2 flex items-center justify-between text-xs"><span className="text-secondary">Questions remaining</span><span className={`font-semibold tabular-nums ${remaining ? "text-warning" : "text-success"}`}>{remaining}</span></div>
                    </div>
                  </div>
                </Panel>

                <Panel className="p-5">
                  <div className="flex items-start gap-3"><div className="icon-tile icon-tile--warning"><CircleHelp size={19} /></div><div><h3 className="panel__title">Before you submit</h3><p className="mt-1 text-xs leading-5 text-secondary">Review the correct answer, ensure options are distinct, and confirm the marks are accurate.</p></div></div>
                  <div className="mt-4 space-y-3 border-t border-border/60 pt-4">
                    <div className="flex items-center gap-2.5 text-xs text-secondary"><CheckCircle2 size={15} className="text-success" /> Four answer options per question</div>
                    <div className="flex items-center gap-2.5 text-xs text-secondary"><CheckCircle2 size={15} className="text-success" /> One correct answer selected</div>
                    <div className="flex items-center gap-2.5 text-xs text-secondary"><CheckCircle2 size={15} className={canFinish ? "text-success" : "text-muted"} /> {canFinish ? "Required question count reached" : "Add every required question"}</div>
                  </div>
                </Panel>

              
              </div>
            </div>
            <footer className="mt-8 flex flex-col gap-2 border-t border-border/60 pt-5 text-xs text-secondary sm:flex-row sm:items-center sm:justify-between"><span>© 2026 N.E.T.R.A. · Secure assessment workspace</span><span className="flex items-center gap-1.5"><LockKeyhole size={12} /> Confidential examiner interface</span></footer>
          </div>
        </main>
      </div>
    </div>
  );
}
