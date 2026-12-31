
import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, LogIn } from "lucide-react";
import Brand from "./common/Brand";
import ThemeToggle from "./ThemeToggle";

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
      <div className="container flex items-center justify-between gap-4">

        {/* Brand */}
        <Link to="/">
          <Brand tagline="Zero-Trust Exam Infrastructure" live />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1 bg-surface-elevated/40 px-4 py-1.5 rounded-full border border-border/60">
          {navItems.map((item) => {
            const isActive = isActiveRoute(item.href);

            return (
              <Link
                key={item.id}
                to={item.href}
                className={`px-3 py-1.5 text-sm font-semibold whitespace-nowrap rounded-full transition-colors ${
                  isActive
                    ? "text-accent bg-accent/10"
                    : "text-secondary hover:text-text hover:bg-accent/5"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle iconOnly />

          {/* Desktop Login */}
          <Link
            to="/login"
            className="button button--primary hidden whitespace-nowrap lg:inline-flex"
          >
            <LogIn className="w-4 h-4" />
            Authorized Login
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="icon-button icon-button--outline lg:hidden"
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
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-surface border-b border-border px-6 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = isActiveRoute(item.href);

            return (
              <Link
                key={item.id}
                to={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`nav-item ${isActive ? "nav-item--active" : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="pt-2">
            <Link
              to="/login"
              className="button button--primary w-full"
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
