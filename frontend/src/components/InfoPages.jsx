import { useState } from "react";
import Header from "./Header";
import Footer from "./Footer";
import { Link } from "react-router-dom";
import {
  LockKeyhole,
  Clock3,
  Printer,
  Fingerprint,
  Activity,
  ArrowRight,
  Mail,
  MessageSquare,
  FileCheck2,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
} from "lucide-react";

const features = [
  {
    number: "01",
    icon: LockKeyhole,
    title: "Encrypted paper handling",
    tag: "CONFIDENTIALITY",
    text: "Encryption is intended to protect question-paper content while it is stored or transferred between authorised parts of the workflow.",
  },
  {
    number: "02",
    icon: Clock3,
    title: "Time-controlled access",
    tag: "ACCESS CONTROL",
    text: "Access can be aligned with configured release windows, helping prevent examination material from being available earlier than intended.",
  },
  {
    number: "03",
    icon: Printer,
    title: "Controlled printing",
    tag: "EXAM CENTRES",
    text: "The workflow supports authorised retrieval and printing at examination centres, where local procedures remain an important part of security.",
  },
  {
    number: "04",
    icon: Fingerprint,
    title: "Forensic watermarking",
    tag: "TRACEABILITY",
    text: "Embedded identifying information can help investigators examine the possible source of a leaked copy when a marked paper is recovered.",
  },
  {
    number: "05",
    icon: Activity,
    title: "Activity records",
    tag: "ACCOUNTABILITY",
    text: "Recorded actions can help authorised staff review activity and reconstruct events during an operational or security investigation.",
  },
  {
    number: "06",
    icon: FileCheck2,
    title: "Authorised retrieval",
    tag: "WORKFLOW",
    text: "Question papers are intended to be retrieved through a defined process rather than distributed as uncontrolled files.",
  },
];

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Header />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <p className="section-label mb-4">{children}</p>
  );
}

function PageIntro({ index, label, title, description }) {
  return (
    <div className="border-b border-border/60 pb-10 md:pb-12">
      <p className="section-label">{index} / {label}</p>
      <h1 className="mt-4 max-w-4xl text-3xl font-extrabold leading-tight tracking-tight text-text sm:text-4xl lg:text-5xl">{title}</h1>
      <p className="mt-5 max-w-3xl text-base leading-relaxed text-secondary sm:text-lg">{description}</p>
    </div>
  );
}

export function About() {
  return (
    <Layout>
      <section className="container pt-32 pb-20">
        <PageIntro
          index="01"
          label="ABOUT THE PROJECT"
          title={<>A controlled route for sensitive examination material.</>}
          description="N.E.T.R.A. — Nodal Encrypted Transmission & Retrieval for Assessments — is a project focused on protecting examination-paper handling through access control, secure retrieval and forensic traceability."
        />

        <div className="grid gap-12 py-12 md:grid-cols-[1.05fr_0.95fr] md:gap-20 md:py-16">
          <div>
            <SectionLabel>Why this matters</SectionLabel>
            <h2 className="max-w-xl text-2xl font-extrabold leading-snug tracking-tight sm:text-3xl">Examination security is a process, not a single feature.</h2>
            <p className="mt-5 max-w-2xl leading-7 text-secondary">
              Question papers pass through several stages before an examination begins. Each hand-off creates a need to control who can access the material, when it becomes available and how activity can be reviewed later.
            </p>
            <p className="mt-4 max-w-2xl leading-7 text-secondary">
              NETRA brings these concerns into one proposed workflow. Its effectiveness depends on the implemented modules, deployment configuration and the procedures followed by the people using it.
            </p>
          </div>

          <div className="border-y border-border/60">
            {[
              ["01", "Confidentiality", "Limit exposure of paper content during handling and transfer."],
              ["02", "Controlled access", "Make authorised access and release timing explicit."],
              ["03", "Traceability", "Support later review with available records and forensic markings."],
            ].map(([number, title, text]) => (
              <div key={number} className="grid grid-cols-[42px_1fr] gap-4 border-b border-border/60 py-5 last:border-b-0">
                <span className="pt-1 font-mono text-xs font-bold text-accent">{number}</span>
                <div>
                  <h3 className="font-bold text-text">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-secondary">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 border-t border-border/60 pt-7 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-text">Explore the system workflow</p>
            <p className="mt-1 text-sm text-secondary">See how the stages fit together.</p>
          </div>
          <Link to="/how-it-works" className="button button--outline self-start sm:self-auto">
            View workflow <ChevronRight size={16} />
          </Link>
        </div>
      </section>
    </Layout>
  );
}


export function HowItWorks() {
  const stages = [
    {
      number: "01",
      label: "PREPARATION",
      title: "Prepare the examination paper",
      description:
        "The examination paper is prepared by the authorized team and made ready for secure distribution.",
      output: "Examination material ready"
    },
    {
      number: "02",
      label: "PROTECTION",
      title: "Encrypt and protect",
      description:
        "The paper is protected before transmission so that access to sensitive content can be controlled.",
      output: "Protected paper package"
    },
    {
      number: "03",
      label: "AUTHORIZATION",
      title: "Release access at the right time",
      description:
        "Authorized recipients retrieve the material according to the access permissions and release schedule configured for the system.",
      output: "Authorized access"
    },
    {
      number: "04",
      label: "EXAMINATION CENTRE",
      title: "Retrieve and print securely",
      description:
        "The examination centre retrieves the required paper and follows the configured secure-printing process.",
      output: "Printed examination paper"
    },
    {
      number: "05",
      label: "TRACEABILITY",
      title: "Support forensic investigation",
      description:
        "If a suspected leak occurs, available watermark and audit evidence can help investigators examine the paper's origin and handling history.",
      output: "Evidence for investigation"
    }
  ];

  return (
    <Layout>
      <section className="container pt-32 pb-20">
        <div>
          <PageIntro
            index="02"
            label="SYSTEM WORKFLOW"
            title={<>Five stages.<br /><span className="text-gradient">One accountable workflow.</span></>}
            description="NETRA is designed to support the secure handling of examination papers, from preparation and controlled distribution to traceability when a potential leak needs investigation."
          />

          <div className="grid gap-3 border-b border-border/60 py-6 sm:grid-cols-3">
            <div>
              <p className="eyebrow">
                Process
              </p>
              <p className="mt-2 text-sm font-medium text-text">
                Preparation to investigation
              </p>
            </div>
            <div>
              <p className="eyebrow">
                Primary focus
              </p>
              <p className="mt-2 text-sm font-medium text-text">
                Confidentiality and access control
              </p>
            </div>
            <div>
              <p className="eyebrow">
                Supporting evidence
              </p>
              <p className="mt-2 text-sm font-medium text-text">
                Available audit and watermark data
              </p>
            </div>
          </div>

          <div className="mt-12">
            {stages.map((stage) => (
              <article
                key={stage.number}
                className="grid gap-4 border-b border-border/60 py-8 sm:grid-cols-[80px_1fr_220px] sm:gap-8 sm:py-10"
              >
                <div>
                  <span className="font-mono text-xl font-bold tabular-nums text-accent">
                    {stage.number}
                  </span>
                </div>

                <div>
                  <p className="eyebrow">
                    {stage.label}
                  </p>
                  <h2 className="mt-3 text-xl font-extrabold tracking-tight text-text">
                    {stage.title}
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-secondary">
                    {stage.description}
                  </p>
                </div>

                <div className="flex items-start sm:justify-end">
                  <div className="border-l-2 border-accent/40 py-1 pl-4">
                    <p className="eyebrow">
                      Stage outcome
                    </p>
                    <p className="mt-2 text-sm text-text">
                      {stage.output}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="panel mt-10 flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="section-label">
                Implementation note
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-secondary">
                This is the intended high-level workflow. Actual steps and
                security controls depend on the modules implemented and
                configured in the deployed system.
              </p>
            </div>

            <Link
              to="/features"
              className="button button--outline shrink-0"
            >
              Explore features <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}


export function FeaturesPage() {
  return (
    <Layout>
      <section className="container pt-32 pb-20">
        <PageIntro
          index="03"
          label="CAPABILITIES"
          title={<>Security functions, with a clear purpose.</>}
          description="NETRA's design brings together controls for protecting paper content, managing access and supporting review. The descriptions below explain the intended role of each capability."
        />

        <div className="py-8 sm:py-12">
          <div className="hidden grid-cols-[64px_minmax(180px,0.8fr)_150px_minmax(0,1.4fr)] gap-6 eyebrow border-b border-border pb-3 md:grid">
            <span>No.</span><span>Capability</span><span>Focus</span><span>Purpose</span>
          </div>
          {features.map(({ number, icon: Icon, title, tag, text }) => (
            <article key={number} className="grid gap-3 border-b border-border/60 py-6 md:grid-cols-[64px_minmax(180px,0.8fr)_150px_minmax(0,1.4fr)] md:items-start md:gap-6">
              <span className="font-mono text-xs font-bold text-accent">{number}</span>
              <div className="flex items-start gap-3">
                <Icon size={19} strokeWidth={1.6} className="mt-0.5 shrink-0 text-accent" />
                <h2 className="font-bold text-text">{title}</h2>
              </div>
              <p className="eyebrow">{tag}</p>
              <p className="text-sm leading-7 text-secondary">{text}</p>
            </article>
          ))}
        </div>

        <div className="flex flex-col justify-between gap-5 border-t border-border/60 pt-7 sm:flex-row sm:items-center">
          <p className="max-w-2xl text-sm leading-6 text-secondary">The capabilities shown describe the project's intended design; their availability depends on the modules implemented and configured.</p>
          <Link to="/contact" className="button button--outline self-start sm:self-auto">
            Contact the project team <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </Layout>
  );
}


export function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  function updateField(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));

    setSubmitted(false);
    setFeedback("");
    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (Object.values(form).some((value) => !value.trim())) {
      setError("Please fill in every field.");
      return;
    }

    setError("");
    setSubmitted(true);
    setFeedback(
      "Your message is ready. Choose Copy message or Open email app to send it."
    );
  }

  const formattedMessage = [
    "NETRA — Project Enquiry",
    "",
    `Name: ${form.name}`,
    `Email: ${form.email}`,
    `Subject: ${form.subject}`,
    "",
    "Message:",
    form.message,
  ].join("\n");

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setFeedback("Message copied. You can now paste it into an email.");
    } catch {
      setFeedback(
        "Automatic copying was blocked. Please select and copy your message manually."
      );
    }
  }

  function openEmailApp() {
    const subject = encodeURIComponent(`[NETRA] ${form.subject}`);
    const body = encodeURIComponent(formattedMessage);

    window.location.href = `mailto:?subject=${subject}&body=${body}`;

    setFeedback(
      "Your email app should open. Add the project's real contact address in the To field, then send the email."
    );
  }

  const inputClass = "field mt-1.5 font-normal";

  return (
    <Layout>
      <section className="container pt-32 pb-20">
        <PageIntro
          index="04"
          label="CONTACT"
          title={<>Send a question to the NETRA team.</>}
          description="Use this form to describe a project question, report a UI issue or share feedback. Please do not include confidential examination papers or sensitive credentials."
        />

        <div className="grid gap-12 py-12 md:grid-cols-[0.7fr_1.3fr] md:gap-20 md:py-16">
          <aside>
            <SectionLabel>Before you write</SectionLabel>

            <h2 className="text-xl font-extrabold tracking-tight">
              A useful message starts with context.
            </h2>

            <p className="mt-4 text-sm leading-7 text-secondary">
              Tell us which part of the project your question relates to and
              what you expected to happen. That makes it easier to understand
              the issue.
            </p>

            <div className="mt-8 space-y-4 border-t border-border/60 pt-5">
              <div className="flex gap-3">
                <MessageSquare
                  size={18}
                  className="mt-0.5 shrink-0 text-accent"
                />
                <div>
                  <p className="text-sm font-medium text-text">
                    Project feedback
                  </p>
                  <p className="mt-1 text-xs leading-5 text-secondary">
                    UI, navigation or workflow suggestions.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <ClipboardCheck
                  size={18}
                  className="mt-0.5 shrink-0 text-accent"
                />
                <div>
                  <p className="text-sm font-medium text-text">Issue report</p>
                  <p className="mt-1 text-xs leading-5 text-secondary">
                    Include the page and steps that reproduce the issue.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <Mail
                  size={18}
                  className="mt-0.5 shrink-0 text-accent"
                />
                <div>
                  <p className="text-sm font-medium text-text">
                    Email delivery
                  </p>
                  <p className="mt-1 text-xs leading-5 text-secondary">
                    Prepare the message here, then send it using your email app.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          <form
            onSubmit={handleSubmit}
            className="panel p-5 sm:p-8"
          >
            <div className="mb-7 flex items-start justify-between gap-4 border-b border-border/60 pb-5">
              <div>
                <h2 className="text-lg font-bold">Contact form</h2>
                <p className="mt-1 text-xs text-secondary">
                  All fields are required.
                </p>
              </div>

              <span className="badge font-mono">
                NETRA / MESSAGE
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="field-label mb-0">
                Full name
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={updateField}
                  placeholder="Your name"
                  className={inputClass}
                />
              </label>

              <label className="field-label mb-0">
                Email address
                <input
                  required
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={updateField}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </label>
            </div>

            <label className="field-label mt-5 mb-0">
              Subject
              <input
                required
                maxLength={150}
                type="text"
                name="subject"
                value={form.subject}
                onChange={updateField}
                placeholder="What is this about?"
                className={inputClass}
              />
            </label>

            <label className="field-label mt-5 mb-0">
              Message
              <textarea
                required
                minLength={10}
                maxLength={5000}
                rows={5}
                name="message"
                value={form.message}
                onChange={updateField}
                placeholder="Describe your question or feedback..."
                className={`${inputClass} resize-y`}
              />
              <span className="field-hint block text-right font-normal">
                {form.message.length}/5000
              </span>
            </label>

            {error && <p role="alert" className="field-error">{error}</p>}

            <button
              type="submit"
              className="button button--primary mt-6"
            >
              Prepare message <ArrowRight size={15} />
            </button>

            {submitted && (
              <div
                role="status"
                className="inset mt-6 p-5"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    size={19}
                    className="mt-0.5 shrink-0 text-accent"
                  />
                  <div>
                    <p className="text-sm font-medium text-text">
                      Message prepared
                    </p>
                    <p className="mt-2 text-sm leading-6 text-secondary">
                      {feedback}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={copyMessage}
                    className="button button--outline button--sm"
                  >
                    Copy message
                  </button>

                  <button
                    type="button"
                    onClick={openEmailApp}
                    className="button button--primary button--sm"
                  >
                    Open email app <ArrowRight size={14} />
                  </button>
                </div>

                <p className="mt-4 text-xs leading-5 text-secondary">
                  No message is sent or stored by this page. Add the project's
                  actual email address before sending. Delivery is not confirmed
                  by opening your email app.
                </p>
              </div>
            )}
          </form>
        </div>
      </section>
    </Layout>
  );
}

export function NotFound() {
  return (
    <Layout>
      <section className="container pt-32 pb-20">
        <PageIntro
          index="404"
          label="NOT FOUND"
          title="Page not found"
          description="This page doesn't exist or hasn't been published yet."
        />
        <Link to="/" className="button button--primary mt-8">
          Back to home <ArrowRight size={15} />
        </Link>
      </section>
    </Layout>
  );
}
