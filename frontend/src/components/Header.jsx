
import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShieldCheck, Menu, X, LogIn } from "lucide-react";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const location = useLocation();

  const navItems = [
    { id: "home", label: "Home", href: "/" },
    {
      id: "how-it-works",
      label: "How It Works",
      href: "/how-it-works",
    },
    { id: "features", label: "Features", href: "/features" },
    { id: "about-us", label: "About Us", href: "/about" },
    { id: "contact", label: "Contact", href: "/contact" },
  ];

  // Detect scrolling for header styling
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Close mobile menu whenever the route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Normalize pathname and determine active route
  const currentPath = location.pathname.replace(/\/+$/, "") || "/";

  const isActiveRoute = (href) => {
    const normalizedHref = href.replace(/\/+$/, "") || "/";
    return currentPath === normalizedHref;
  };

  return (
    <header
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 border-b ${
        scrolled
          ? "bg-surface/90 backdrop-blur-md border-border/80 py-3 shadow-xl"
          : "bg-surface/60 backdrop-blur-sm border-border/40 py-4"
      }`}
    >
      <div className="container flex items-center justify-between">

        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/30 flex items-center justify-center text-accent group-hover:bg-accent/20 transition-colors">
            <ShieldCheck className="w-5 h-5" />
          </div>

          <div>
            <span className="font-extrabold text-lg tracking-wider text-text flex items-center gap-1.5">
              N.E.T.R.A.
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            </span>

            <span className="block text-[10px] font-mono tracking-widest text-secondary uppercase">
              Zero-Trust Exam Infrastructure
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 bg-surface-elevated/40 px-4 py-1.5 rounded-full border border-border/60">
          {navItems.map((item) => {
            const isActive = isActiveRoute(item.href);

            return (
              <Link
                key={item.id}
                to={item.href}
                className={`px-3 py-1.5 text-sm font-semibold rounded-full transition-colors ${
                  isActive
                    ? "text-accent bg-accent/10"
                    : "text-secondary hover:text-text hover:bg-surface/5"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Login */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/login"
            className="button button--primary text-sm"
          >
            <LogIn className="w-4 h-4" />
            Authorized Login
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg border border-border text-secondary hover:text-text hover:bg-surface/5"
          aria-label="Toggle Navigation Menu"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <Menu className="w-6 h-6" />
          )}
        </button>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-surface border-b border-border px-6 py-4 space-y-3">
          {navItems.map((item) => {
            const isActive = isActiveRoute(item.href);

            return (
              <Link
                key={item.id}
                to={item.href}
                className={`block text-base font-medium py-2 border-b border-border/40 ${
                  isActive
                    ? "text-accent font-bold"
                    : "text-secondary"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="pt-2">
            <Link
              to="/login"
              className="button button--primary w-full justify-center"
            >
              <LogIn className="w-4 h-4" />
              Authorized Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
