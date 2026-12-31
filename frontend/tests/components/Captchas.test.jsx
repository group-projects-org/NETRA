import { act, render, screen } from "@testing-library/react";
import axios from "axios";
import { createRef, forwardRef, useImperativeHandle } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("axios");

let google;
const reset = vi.fn();

vi.mock("react-google-recaptcha", () => ({
  default: forwardRef(function FakeRecaptcha(props, ref) {
    useImperativeHandle(ref, () => ({ reset }));
    google = props;
    return <div>Google captcha</div>;
  }),
}));

async function renderCaptcha(theme = "light") {
  localStorage.setItem("netra_theme", theme);
  // The site key is read once, when the module loads.
  vi.resetModules();
  const { Recaptcha } = await import("../../src/components/common/Captchas");
  const { ThemeProvider } = await import("../../src/context/ThemeContext");
  const validated = vi.fn();
  const captcha = createRef();
  render(<Recaptcha ref={captcha} validated={validated} onTokenChange={vi.fn()} />, { wrapper: ThemeProvider });
  return { validated, captcha };
}

beforeEach(() => {
  vi.stubEnv("VITE_RECAPTCHA_SITE_KEY", "test-site-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
  axios.post.mockReset();
  reset.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("Recaptcha", () => {
  it("matches the page theme", async () => {
    await renderCaptcha("dark");
    expect(google.theme).toBe("dark");
  });

  it("tells the user when verification fails", async () => {
    axios.post.mockRejectedValue(new Error("Network Error"));
    const { validated } = await renderCaptcha();
    await act(async () => google.onChange("token"));

    expect(validated).toHaveBeenLastCalledWith(false);
    expect(reset).toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/could not be verified/i);
  });

  it("ignores a reply for a captcha that has since been reset", async () => {
    let reply;
    axios.post.mockReturnValue(new Promise((resolve) => { reply = resolve; }));
    const { validated, captcha } = await renderCaptcha();
    await act(async () => { google.onChange("token"); });
    // Login resets the captcha like this when the portal changes. Google sends no event for it.
    act(() => captcha.current.reset());
    await act(async () => reply({ data: { success: true } }));

    expect(reset).toHaveBeenCalled();
    expect(validated).not.toHaveBeenCalledWith(true);
  });
});
