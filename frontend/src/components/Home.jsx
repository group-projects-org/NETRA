import { useRef, useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {ArrowDownRight, ArrowRight, Clock3, FileLock2, Fingerprint, LockKeyhole, Network, Printer, ShieldCheck, ShieldAlert, ScanLine, Server, Unlock, Lock, Workflow } from "lucide-react";
import Header from "./Header";
import Footer from "./Footer";
import NETRA_Home from "../assets/NETRA-Home.jpeg";
import "./Home.css";

const CIPHER_MAP = {
  A: "Δ", B: "8", C: "Ϲ", D: "Đ", E: "3", F: "₣", G: "6", H: "#", I: "1", J: "ɉ", K: "Ҡ", L: "Ł", M: "Μ", N: "И", O: "0", P: "Ƥ", Q: "Ǫ", R: "Я", S: "5", T: "7", U: "Ц", V: "Ѵ", W: "Ш", X: "Ж", Y: "Ұ", Z: "2", a: "α", b: "β", c: "¢", d: "∂", e: "ε", f: "ƒ", g: "9", h: "♄", i: "¡", j: "ʝ", k: "κ", l: "|", m: "ɱ", n: "η", o: "ø", p: "ρ", q: "φ", r: "я", s: "$", t: "†", u: "μ", v: "ν", w: "ω", x: "×", y: "γ", z: "ζ", 0: "Ø", 1: "Ⅰ", 2: "Ⅱ", 3: "Ⅲ", 4: "Ⅳ", 5: "Ⅴ", 6: "Ⅵ", 7: "Ⅶ", 8: "Ⅷ", 9: "Ⅸ"
};

const mapChar = (ch) => CIPHER_MAP[ch] || ch;

const workflow = [
  { number: "01", title: "Prepare", description: "Questions are organized with structured metadata and examination requirements.", icon: FileLock2 },
  { number: "02", title: "Compile", description: "A blueprint-driven process selects and assembles the examination paper.", icon: Workflow },
  { number: "03", title: "Release", description: "The release process follows the authorized T-60 authentication window.", icon: Clock3 },
  { number: "04", title: "Print", description: "The authorized edge node decrypts and processes the paper for printing.", icon: Printer },
  { number: "05", title: "Trace", description: "Embedded forensic identifiers can support attribution of a leaked print.", icon: Fingerprint }
];

const securityHighlights = [
  { title: "Encrypted Question Content", description: "Protect examination content while stored and transmitted via AES-256-GCM.", icon: LockKeyhole },
  { title: "Time-Bound Key Release", description: "Keep decryption capability gated until the authorized T-60 release window.", icon: Clock3 },
  { title: "In-Memory Print Workflow", description: "Reduce persistent plaintext artifacts during printing using tmpfs RAM spooling.", icon: Printer },
  { title: "Forensic Traceability", description: "Use embedded micro-dot identifiers to investigate and attribute leaked papers.", icon: Fingerprint }
];


function CipherText({ text, spotlight, radius = 175, accentCipher = true, className = "" }) {
  const containerRef = useRef(null);
  const [charCenters, setCharCenters] = useState([]);

  const measureChars = useCallback(() => {
    if (!containerRef.current) return;
    const spans = containerRef.current.querySelectorAll("[data-char-idx]");
    const centers = Array.from(spans).map((el) => {
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }); setCharCenters(centers);
  }, []);

  useEffect(() => {
    measureChars();
    window.addEventListener("resize", measureChars);
    window.addEventListener("scroll", measureChars, { passive: true });
    return () => { window.removeEventListener("resize", measureChars); window.removeEventListener("scroll", measureChars); };
  }, [measureChars, text]);

  const radiusSq = radius * radius;
  const words = text.split(" ");
  let globalIdx = 0;

  return (
    <span ref={containerRef} className={`${accentCipher ? "cipher-tone-accent" : ""} ${className}`} aria-label={text} >
      { words.map((word, wIdx) => (
        <span key={wIdx} className="inline">
          <span className="inline-block whitespace-nowrap">
            { word.split("").map((char) => {
              const idx = globalIdx++;
              const center = charCenters[idx];
              let isDecrypted = false;
              if (spotlight.active && center) {
                const dx = spotlight.clientX - center.x;
                const dy = spotlight.clientY - center.y;
                isDecrypted = dx * dx + dy * dy <= radiusSq;
              }
              return (<span key={idx} data-char-idx={idx} aria-hidden="true" className={`cipher-glyph ${isDecrypted ? "cipher-glyph--decrypted" : ""}`}>{isDecrypted ? char : mapChar(char)}</span>);
            })}
          </span>
          {wIdx < words.length - 1 && <span aria-hidden="true">{" "}</span>}
        </span>
      ))}
    </span>
  );
}

function LifecycleVisual({ spotlight, radius }) {
  const nodes = [
    { title: "Encrypted Repository", subtitle: "AES-256-GCM protected payload", icon: Server, tag: "ENCRYPTED" },
    { title: "Authorized Edge Node", subtitle: "Verified examination centre laptop", icon: ShieldCheck, tag: "VERIFIED" },
    { title: "T-60 Key Release", subtitle: "Time-bound TOTP + MFA lock", icon: Clock3, tag: "CONTROLLED", highlight: true },
    { title: "Volatile Print Pipeline", subtitle: "In-memory RAM decryption (tmpfs)", icon: Printer, tag: "EPHEMERAL" },
    { title: "Forensic Attribution", subtitle: "Traceable steganography printed paper", icon: Fingerprint, tag: "TRACEABLE" },
  ];

  return (
    <div className="relative w-full max-w-xl mx-auto" aria-label="Illustration of NETRA's secure paper lifecycle">
      <div className="card shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-border/60">
          <span className="font-mono text-xs font-semibold tracking-wider text-secondary uppercase">
            <CipherText text="SECURE PAPER LIFECYCLE" spotlight={spotlight} radius={radius} />
          </span>
          <span className="flex items-center gap-2 font-mono text-[11px] text-success">
            <span className="w-2 h-2 rounded-full bg-success shadow-[0_0_8px_var(--color-success)]" />
            <CipherText text="SECURITY FLOW" spotlight={spotlight} radius={radius} accentCipher={false} />
          </span>
        </div>

        <div className="py-4 space-y-3">
          {nodes.map((node, index) => {
            const Icon = node.icon;
            return (
              <div key={node.title} className="space-y-2">
                <div
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                    node.highlight
                      ? "border-accent/40 bg-accent/10"
                      : "border-border/60 bg-surface/40"
                  }`}
                >
                  <div className="w-10 h-10 flex-shrink-0 rounded-lg bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-text truncate">
                      <CipherText text={node.title} spotlight={spotlight} radius={radius} />
                    </h4>
                    <p className="text-xs text-secondary truncate">
                      <CipherText text={node.subtitle} spotlight={spotlight} radius={radius} />
                    </p>
                  </div>
                  <span className="px-2 py-1 font-mono text-[10px] font-medium rounded border border-accent/30 text-accent bg-accent/5">
                    <CipherText text={node.tag} spotlight={spotlight} radius={radius} accentCipher={false} />
                  </span>
                </div>

                {index < nodes.length - 1 && (
                  <div className="flex items-center gap-2 pl-6 font-mono text-[10px] text-muted">
                    <div className="w-px h-3 bg-gradient-to-b from-accent to-transparent" />
                    <span>
                      <CipherText
                        text="AUTHENTICATED TRANSITION"
                        spotlight={spotlight}
                        radius={radius}
                        accentCipher={false}
                      />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-border/60 flex items-center justify-between font-mono text-[11px] text-muted">
          <span>
            <CipherText text="ZERO-TRUST PRINCIPLE" spotlight={spotlight} radius={radius} accentCipher={false} />
          </span>
          <strong className="text-warning font-medium">
            <CipherText text="Never trust. Always verify." spotlight={spotlight} radius={radius} accentCipher={false} />
          </strong>
        </div>
      </div>
    </div>
  );
}

function HeroSection() {
  const heroRef = useRef(null);
  const userHoveredRef = useRef(false);
  const DECRYPT_RADIUS = 175;

  const [spotlight, setSpotlight] = useState({
    clientX: -9999,
    clientY: -9999,
    active: false,
    userControlled: false,
  });

  const updateLensCSS = useCallback((relX, relY, visible) => {
    if (!heroRef.current) return;
    heroRef.current.style.setProperty("--cursor-x", `${relX}px`);
    heroRef.current.style.setProperty("--cursor-y", `${relY}px`);
    heroRef.current.style.setProperty("--lens-opacity", visible ? "1" : "0");
    heroRef.current.style.setProperty("--decrypt-radius", `${DECRYPT_RADIUS}px`);
  }, []);

  /* Brief initial auto-scan sweep so users immediately see how hovering decrypts the text */
  useEffect(() => {
    let rafId;
    const startTime = performance.now();
    const duration = 1600;

    const animateDemo = (now) => {
      if (userHoveredRef.current || !heroRef.current) return;
      const progress = Math.min((now - startTime) / duration, 1);

      if (progress < 1) {
        const rect = heroRef.current.getBoundingClientRect();
        // Ease-in-out sweep across the main headline area
        const ease = progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        const relX = rect.width * (0.12 + ease * 0.45);
        const relY = rect.height * 0.36;

        updateLensCSS(relX, relY, true);
        setSpotlight({
          clientX: rect.left + relX,
          clientY: rect.top + relY,
          active: true,
          userControlled: false,
        });
        rafId = requestAnimationFrame(animateDemo);
      } else if (!userHoveredRef.current) {
        // Park a subtle resting spotlight over the first words so the visual cue stays clear
        const rect = heroRef.current.getBoundingClientRect();
        const relX = rect.width * 0.22;
        const relY = rect.height * 0.34;
        updateLensCSS(relX, relY, true);
        setSpotlight({
          clientX: rect.left + relX,
          clientY: rect.top + relY,
          active: true,
          userControlled: false,
        });
      }
    };

    rafId = requestAnimationFrame(animateDemo);
    return () => cancelAnimationFrame(rafId);
  }, [updateLensCSS]);

  const handleMouseMove = (e) => {
    if (!heroRef.current) return;
    userHoveredRef.current = true;
    const rect = heroRef.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;

    updateLensCSS(relX, relY, true);
    setSpotlight({
      clientX: e.clientX,
      clientY: e.clientY,
      active: true,
      userControlled: true,
    });
  };

  const handleMouseLeave = () => {
    userHoveredRef.current = false;
    updateLensCSS(-9999, -9999, false);
    setSpotlight({
      clientX: -9999,
      clientY: -9999,
      active: false,
      userControlled: false,
    });
  };

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="hero-cipher-area relative pt-32 pb-20 overflow-hidden bg-bg select-none"
    >
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20 pointer-events-none"
        style={{ backgroundImage: `url(${NETRA_Home})` }}
      />
      <div className="hero-cipher-lens" />
      <div className="hero-cipher-ring" />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-surface-elevated/40 rounded-full blur-3xl pointer-events-none" />

      <div className="container relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="section-label">
                <CipherText
                  text="Secure Examination Infrastructure"
                  spotlight={spotlight}
                  radius={DECRYPT_RADIUS}
                  accentCipher={false}
                />
              </div>

              {/* Plaintext status indicator so the interaction is always self-explanatory */}
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-accent border border-accent/35 bg-surface/80 backdrop-blur-sm px-2.5 py-0.5 rounded-full">
                {spotlight.userControlled ? (
                  <>
                    <Unlock className="w-3 h-3 text-success" />
                    <span>DECRYPTING RADIUS</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 text-accent" />
                    <span>MOVE CURSOR TO DECRYPT</span>
                  </>
                )}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-text tracking-tight leading-tight">
              <CipherText
                text="The question paper's journey."
                spotlight={spotlight}
                radius={DECRYPT_RADIUS}
              />
              <br />
              <span className="text-gradient">
                <CipherText
                  text="Secured at every step."
                  spotlight={spotlight}
                  radius={DECRYPT_RADIUS}
                />
              </span>
            </h1>

            <p className="text-lg text-secondary max-w-2xl leading-relaxed">
              <CipherText
                text="N.E.T.R.A. brings encrypted digital delivery, time-bound release, controlled printing, and forensic traceability to traditional pen-and-paper examinations."
                spotlight={spotlight}
                radius={DECRYPT_RADIUS}
              />
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/#how-it-works" className="button button--primary">
                <CipherText
                  text="Explore the workflow"
                  spotlight={spotlight}
                  radius={DECRYPT_RADIUS}
                  accentCipher={false}
                />
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/#features" className="button button--outline">
                <CipherText
                  text="Discover NETRA"
                  spotlight={spotlight}
                  radius={DECRYPT_RADIUS}
                  accentCipher={false}
                />
                <ArrowDownRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="flex flex-wrap gap-6 pt-6 text-xs text-secondary font-medium">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-accent" />
                <CipherText text="Zero-Trust approach" spotlight={spotlight} radius={DECRYPT_RADIUS} />
              </span>
              <span className="flex items-center gap-2">
                <Clock3 className="w-4 h-4 text-accent" />
                <CipherText text="Just-in-time release" spotlight={spotlight} radius={DECRYPT_RADIUS} />
              </span>
              <span className="flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-accent" />
                <CipherText text="Forensic traceability" spotlight={spotlight} radius={DECRYPT_RADIUS} />
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <LifecycleVisual spotlight={spotlight} radius={DECRYPT_RADIUS} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ProblemSection() {
  const problems = [
    {
      title: "Physical movement creates exposure",
      description: "Traditional paper logistics involve preparation, packaging, transportation, storage, and distribution.",
      icon: Network,
    },
    {
      title: "Security must continue at the centre",
      description: "A secure transfer alone is not enough; access and printing also need controlled procedures.",
      icon: ShieldAlert,
    },
    {
      title: "A leak needs an investigation path",
      description: "When a printed paper is exposed, investigators need evidence that can help identify its source.",
      icon: ScanLine,
    },
  ];

  return (
    <section className="section bg-paper text-paper-text">
      <div className="container space-y-12">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <span className="section-label !text-accent-strong">The Challenge</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-paper-text tracking-tight">
              An examination's security should not depend on a sealed envelope.
            </h2>
            <p className="text-base text-paper-text/80 leading-relaxed">
              Every stage in a traditional paper supply chain can introduce another
              opportunity for sensitive material to be exposed. NETRA rethinks how
              question papers reach examination centres.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {problems.map((problem) => {
              const Icon = problem.icon;
              return (
                <article
                  className="flex gap-4 p-5 rounded-xl border border-paper-text/15 bg-white text-paper-text shadow-sm transition-all duration-300 hover:border-accent-strong/50 hover:shadow-md"
                  key={problem.title}
                >
                  <div className="w-10 h-10 flex-shrink-0 rounded-lg bg-accent/15 flex items-center justify-center text-accent-strong">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-paper-text">{problem.title}</h3>
                    <p className="text-sm text-paper-text/75 mt-1 leading-relaxed">{problem.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 pt-4">
          <article className="p-6 rounded-xl border border-paper-text/15 bg-white text-paper-text shadow-sm">
            <span className="font-mono text-xs font-bold text-paper-text/60 uppercase tracking-wider">
              TRADITIONAL MODEL
            </span>
            <h4 className="text-lg font-extrabold text-paper-text mt-2">Physical Paper Movement</h4>
            <p className="text-xs text-paper-text/75 mt-2 font-mono">
              Prepare → Package → Transport → Store → Distribute
            </p>
          </article>

          <article className="p-6 rounded-xl border border-accent-strong/40 bg-white text-paper-text shadow-sm">
            <span className="font-mono text-xs font-bold text-accent-strong uppercase tracking-wider">
              NETRA MODEL
            </span>
            <h4 className="text-lg font-extrabold text-paper-text mt-2">Encrypted Digital Movement</h4>
            <p className="text-xs text-accent-strong font-semibold font-mono mt-2">
              Encrypt → Deliver to authorized node → Release → Print
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

function WorkflowPreview() {
  return (
    <section id="how-it-works" className="section bg-surface text-text">
      <div className="container space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="section-label">From Question Bank to Exam Centre</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-2 tracking-tight">
              A controlled process, from preparation to print.
            </h2>
          </div>
          <p className="text-secondary max-w-md text-sm leading-relaxed">
            NETRA connects paper compilation, encrypted delivery, release
            authentication, and controlled printing in one examination workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {workflow.map((step) => {
            const Icon = step.icon;
            return (
              <article key={step.number} className="card flex flex-col justify-between space-y-4">
                <div>
                  <span className="font-mono text-xs text-accent font-bold">STEP / {step.number}</span>
                  <Icon className="w-6 h-6 text-accent mt-4" />
                  <h3 className="font-bold text-base text-text mt-3">{step.title}</h3>
                  <p className="text-xs text-secondary mt-2 leading-relaxed">{step.description}</p>
                </div>
              </article>
            );
          })}
        </div>

        <div>
          <Link to="/how-it-works" className="button button--outline">
            View the complete workflow <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function SecurityHighlights() {
  return (
    <section id="features" className="section bg-paper text-paper-text">
      <div className="container space-y-10">
        <div className="max-w-2xl">
          <span className="section-label !text-accent-strong">Security Through The Paper Lifecycle</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-paper-text mt-2 tracking-tight">
            Protection does not stop at encryption.
          </h2>
          <p className="text-base text-paper-text/80 mt-3 leading-relaxed">
            NETRA combines multiple security controls to protect the paper before
            release, during printing, and when investigating a possible leak.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {securityHighlights.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                className="p-6 rounded-xl border border-paper-text/15 bg-white text-paper-text shadow-sm flex flex-col justify-between hover:-translate-y-1 hover:border-accent-strong/50 hover:shadow-md transition-all duration-300"
                key={feature.title}
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-accent/15 flex items-center justify-center text-accent-strong">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-paper-text mt-4">{feature.title}</h3>
                  <p className="text-xs text-paper-text/75 mt-2 leading-relaxed">{feature.description}</p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-paper-text/15">
          <p className="text-sm text-paper-text/80">
            Explore the complete set of NETRA capabilities and security mechanisms.
          </p>
          <Link to="/features" className="button button--primary">
            All Features <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ClosingCTA() {
  return (
    <section className="section--compact bg-bg">
      <div className="container">
        <div className="card border-accent/30 bg-gradient-to-r from-surface-elevated/90 to-surface/90 p-8 sm:p-12 relative overflow-hidden shadow-2xl">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="section-label">N.E.T.R.A. · Secure Examination Infrastructure</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-text tracking-tight">
              A more secure way to prepare for examination day.
            </h2>
            <p className="text-sm text-secondary leading-relaxed">
              Explore the architecture behind NETRA or get in touch to discuss the platform.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link to="/how-it-works" className="button button--primary">
                How It Works <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/contact" className="button button--outline">
                Contact NETRA <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Header />
      <main id="home" className="w-full bg-bg text-text">
        <HeroSection />
        <ProblemSection />
        <WorkflowPreview />
        <SecurityHighlights />
        <ClosingCTA />
      </main>
      <Footer />
    </>
  );
}