import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

const productLinks = [
  ["Home", "/#home"],
  ["How It Works", "/#how-it-works"],
  ["Features", "/#features"],
];

const companyLinks = [
  ["About Us", "/#about-us"],
  ["Contact", "/#contact"],
];

const accessLinks = [
  ["Authorized Login", "/login"],
  ["Privacy Policy", "/privacy-policy"],
  ["Terms & Conditions", "/terms-and-conditions"],
];

function FooterLinkGroup({ title, links }) {
  return (
    <div className="space-y-3">
      <h3 className="font-bold text-xs uppercase tracking-wider text-text font-mono">{title}</h3>
      <nav className="flex flex-col space-y-2" aria-label={title}>
        {links.map(([label, to]) => (
          <Link
            className="text-xs text-secondary hover:text-accent transition-colors w-fit"
            key={to}
            to={to}
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="bg-surface border-t border-border/80 text-text">
      <div className="container py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-4 md:col-span-1">
          <Link className="flex items-center gap-3 group" to="/" aria-label="NETRA home">
            <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center text-accent">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-wider text-text block">N.E.T.R.A.</span>
              <span className="text-[9px] font-mono text-secondary tracking-tight block">
                Nodal Encrypted Transmission &amp; Retrieval
              </span>
            </div>
          </Link>
          <p className="text-xs text-secondary leading-relaxed max-w-xs">
            Secure examination infrastructure designed to protect question-paper delivery,
            controlled printing, and forensic traceability across the examination lifecycle[cite: 9].
          </p>
        </div>

        <FooterLinkGroup title="Product" links={productLinks} />
        <FooterLinkGroup title="Organization" links={companyLinks} />
        <FooterLinkGroup title="Access & Legal" links={accessLinks} />
      </div>

      <div className="border-t border-border/40 py-6">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-secondary">
          <span>© {new Date().getFullYear()} N.E.T.R.A. All rights reserved.</span>
          <div className="flex gap-6">
            <Link className="hover:text-accent transition-colors" to="/privacy-policy">
              Privacy Policy
            </Link>
            <Link className="hover:text-accent transition-colors" to="/terms-and-conditions">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}