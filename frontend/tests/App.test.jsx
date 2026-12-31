import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { ThemeProvider } from "../src/context/ThemeContext";

describe("App Routes", () => {
  it("renders the Home route at /", () => {
    window.history.pushState({}, "Home", "/");
    render(<App />, { wrapper: ThemeProvider });
    expect(screen.getByRole("heading", { name: /the question paper's journey/i })).toBeInTheDocument();
  });

  it("renders the Login route at /login", () => {
    window.history.pushState({}, "Login", "/login");
    render(<App />, { wrapper: ThemeProvider });
    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
  });

  it("renders the About route at /about", () => {
    window.history.pushState({}, "About", "/about");
    render(<App />, { wrapper: ThemeProvider });
    expect(
      screen.getByRole("heading", {
        name: /a controlled route for sensitive examination material/i,
      })
    ).toBeInTheDocument();
  });

  it("renders the How It Works route at /how-it-works", () => {
    window.history.pushState({}, "How It Works", "/how-it-works");
    render(<App />, { wrapper: ThemeProvider });
    expect(screen.getByRole("heading", { name: /five stages/i })).toBeInTheDocument();
  });

  it("renders the Features route at /features", () => {
    window.history.pushState({}, "Features", "/features");
    render(<App />, { wrapper: ThemeProvider });
    expect(
      screen.getByRole("heading", {
        name: /security functions, with a clear purpose/i,
      })
    ).toBeInTheDocument();
  });

  it("renders the Contact route at /contact", () => {
    window.history.pushState({}, "Contact", "/contact");
    render(<App />, { wrapper: ThemeProvider });
    expect(
      screen.getByRole("heading", {
        name: /send a question to the netra team/i,
      })
    ).toBeInTheDocument();
  });
});

describe("App navigation", () => {
  const scrollTo = vi.fn();
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollTo.mockClear();
    scrollIntoView.mockClear();
    window.scrollTo = scrollTo;
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  const openAt = (path) => {
    window.history.pushState({}, "", path);
    render(<App />, { wrapper: ThemeProvider });
  };

  it("explains when a page doesn't exist", () => {
    openAt("/no-such-page");
    expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to home/i })).toHaveAttribute("href", "/");
  });

  it("starts a new page at the top", () => {
    openAt("/about");
    scrollTo.mockClear();
    fireEvent.click(screen.getByRole("link", { name: /view workflow/i }));

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });

  it("scrolls to the section named in a link", () => {
    openAt("/");
    fireEvent.click(within(screen.getByRole("contentinfo")).getByRole("link", { name: "Features" }));

    expect(scrollIntoView.mock.contexts.at(-1)).toBe(document.getElementById("features"));
  });

  it("lets the browser restore the position on Back, even to a section link", async () => {
    openAt("/#features");
    fireEvent.click(within(screen.getByRole("contentinfo")).getByRole("link", { name: "About Us" }));
    scrollTo.mockClear();
    scrollIntoView.mockClear();
    window.history.back();
    await screen.findByRole("heading", { name: /the question paper's journey/i });

    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("links the footer to the About and Contact pages", () => {
    openAt("/");
    const footer = within(screen.getByRole("contentinfo"));
    expect(footer.getByRole("link", { name: "About Us" })).toHaveAttribute("href", "/about");
    expect(footer.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact");
  });
});
