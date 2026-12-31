import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Home from "../../src/components/Home";

function CurrentPath() {
  const location = useLocation();
  return <output>{location.pathname}</output>;
}

describe("Home", () => {
  it("renders the NETRA identity and feature navigation", () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    const header = screen.getByRole("banner");
    expect(screen.getByRole("heading", { name: /the question paper's journey/i })).toBeInTheDocument();
    expect(within(header).getByRole("link", { name: "Features" })).toHaveAttribute("href", "/features");
    expect(within(header).getByRole("link", { name: /authorized login/i })).toHaveAttribute("href", "/login");
  });

  it("navigates to login when the login link is selected", () => {
    render(
      <MemoryRouter>
        <Home />
        <CurrentPath />
      </MemoryRouter>,
    );

    const header = screen.getByRole("banner");
    fireEvent.click(within(header).getByRole("link", { name: /authorized login/i }));

    expect(screen.getByText("/login")).toBeInTheDocument();
  });
});