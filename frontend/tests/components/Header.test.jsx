import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import Header from "../../src/components/Header";
import { ThemeProvider } from "../../src/context/ThemeContext";

describe("Header", () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("lets visitors switch theme without logging in", () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
      { wrapper: ThemeProvider }
    );

    fireEvent.click(screen.getByRole("button", { name: /switch to dark mode/i }));

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getByRole("button", { name: /switch to light mode/i })).toBeInTheDocument();
  });

  it("closes the mobile menu when the current page's link is tapped", () => {
    render(
      <MemoryRouter initialEntries={["/about"]}>
        <Header />
      </MemoryRouter>,
      { wrapper: ThemeProvider }
    );
    const menuButton = screen.getByRole("button", { name: /toggle navigation menu/i });
    fireEvent.click(menuButton);
    fireEvent.click(screen.getAllByRole("link", { name: "About Us" }).at(-1));

    expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });
});
