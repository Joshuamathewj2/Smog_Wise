import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { SmogWiseApp } from "@/components/SmogWiseApp";
import { Sidebar } from "@/components/layout/Sidebar";
import { AqiBadge } from "@/components/ui/AqiBadge";
import { HeroAqiCard } from "@/components/ui/HeroAqiCard";
import { HourlyAqiChart } from "@/components/ui/HourlyAqiChart";
import { TEST_AQI_GOOD, TEST_AQI_SEVERE, createTestPlan } from "./fixtures";

describe("UI Components, Keyboard Interactions & WCAG 2.2 AA Axe Audits", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders SmogWiseApp end-to-end with landmarks, severe AQI alert, swap ledger, chat, colony wall, and zero axe violations", async () => {
    const user = userEvent.setup({ delay: null });
    const plan = createTestPlan(TEST_AQI_SEVERE);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((input: string | URL) => {
        const url = String(input);
        if (url.startsWith("/api/aqi")) {
          return Promise.resolve(new Response(JSON.stringify(TEST_AQI_SEVERE), { status: 200 }));
        }
        if (url.startsWith("/api/plan")) {
          return Promise.resolve(
            new Response(JSON.stringify({ plan, aqi: TEST_AQI_SEVERE }), { status: 200 })
          );
        }
        if (url.startsWith("/api/chat")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                answer: "Delhi US AQI 315 is hazardous; keep kids indoors today. Not medical advice.",
                citations: ["Open-Meteo: Delhi US AQI 315"],
                provider: "gemini",
                model: "gemini-3.1-flash-lite",
                isFallback: false,
                guardrailApplied: false,
                disclaimer: "Not medical advice",
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              results: [{ id: "pune", name: "Pune", country: "India", lat: 18.52, lon: 73.85 }],
            }),
            { status: 200 }
          )
        );
      })
    );

    const { container } = render(
      <div>
        <a href="#main-content" className="sr-only focus:not-sr-only">
          Skip to main content
        </a>
        <SmogWiseApp />
      </div>
    );

    // Skip link targets #main-content and primary <main id="main-content"> exists
    const skipLink = screen.getByRole("link", { name: /Skip to main content/i });
    expect(skipLink).toHaveAttribute("href", "#main-content");
    const mainLandmark = screen.getByRole("main");
    expect(mainLandmark).toHaveAttribute("id", "main-content");
    expect(mainLandmark).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();

    // Severe AQI renders an assertive role="alert"
    await waitFor(() => expect(screen.getByText("315")).toBeInTheDocument());
    const alertBox = screen.getByRole("alert");
    expect(alertBox).toHaveAttribute("aria-live", "assertive");
    expect(alertBox).toHaveTextContent(/Health Alert:/i);

    // Generate plan and interact with swaps + "How we calculate" + chat
    await user.click(screen.getByRole("button", { name: /Build My Daily Smog Plan/i }));
    await waitFor(() =>
      expect(screen.getByText(/Your Choices Today — Quantified/i)).toBeInTheDocument()
    );

    // Expand deterministic formula drawer and toggle swap with keyboard
    const calcBtns = screen.getAllByRole("button", { name: /How we calculate/i });
    await user.click(calcBtns[0]);
    expect(screen.getByText(/Deterministic Impact Formula/i)).toBeInTheDocument();

    const swapSwitches = screen.getAllByRole("switch");
    swapSwitches[0].focus();
    await user.keyboard("{Enter}");
    expect(swapSwitches[0]).toHaveAttribute("aria-checked", "true");

    // Ask grounded chat question
    const chatInput = screen.getByLabelText(/Ask a follow-up question/i);
    await user.type(chatInput, "Is 4 pm safe for kids?");
    await user.click(screen.getByRole("button", { name: /^Ask$/i }));
    await waitFor(() =>
      expect(screen.getByText(/Delhi US AQI 315 is hazardous/i)).toBeInTheDocument()
    );

    // Upvote and post to colony action wall
    const upvoteBtn = screen.getAllByRole("button", { name: /Upvote tip/i })[0];
    await user.click(upvoteBtn);
    await user.type(screen.getByLabelText(/Community Action or Tip/i), "Sharing school carpool daily");
    await user.click(screen.getByRole("button", { name: /Add to Wall/i }));
    expect(screen.getByText("Sharing school carpool daily")).toBeInTheDocument();

    // Full app passes axe-core WCAG accessibility checks with zero violations
    const axeResults = await axe(container);
    expect(axeResults).toHaveNoViolations();

    // Switching cities clears the old plan and triggers a fresh AQI fetch; refresh works
    await user.click(screen.getByRole("button", { name: "Lahore" }));
    expect(screen.queryByText(/Your Choices Today — Quantified/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Refresh air quality data/i }));
  }, 30000);

  it("renders HourlyAqiChart with decorative SVG aria-hidden, full sr-only point twin, keyboard tooltips, and zero axe violations", async () => {
    const { container } = render(<HourlyAqiChart aqi={TEST_AQI_SEVERE} ageText="15 min ago" />);

    const decorativeSvg = container.querySelector("svg[aria-hidden='true']");
    expect(decorativeSvg).toBeInTheDocument();

    // Screen-reader text twin lists every hourly reading (time + AQI + category)
    const srList = screen.getByRole("list", {
      name: /Hourly AQI and PM2.5 readings for Delhi/i,
    });
    expect(srList).toHaveClass("sr-only");
    const items = srList.querySelectorAll("li");
    expect(items).toHaveLength(TEST_AQI_SEVERE.hourly.length);
    expect(items[0].textContent).toContain("07:00");
    expect(items[0].textContent).toContain("US AQI 235");

    // Focus bar button opens tooltip, Escape closes it
    const firstBar = screen.getByRole("button", { name: /07:00: PM2.5 195/i });
    fireEvent.focus(firstBar);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.keyDown(firstBar, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    expect(await axe(container)).toHaveNoViolations();

    // Empty hourly backup fallback renders cleanly
    render(<HourlyAqiChart aqi={{ ...TEST_AQI_GOOD, hourly: [] }} ageText="just now" />);
    expect(screen.getByText(/Hourly dispersion curve is unavailable/i)).toBeInTheDocument();
  });

  it("renders HeroAqiCard polite status for Good AQI, AqiBadge icons/text, and Sidebar Escape dismissal", () => {
    const hero = render(<HeroAqiCard aqi={TEST_AQI_GOOD} />);
    expect(screen.getByRole("status")).toHaveTextContent(/Air Quality Advisory:/i);
    hero.unmount();

    const { rerender } = render(<AqiBadge aqiUS={35} showValue />);
    expect(screen.getByText("Good")).toBeInTheDocument();
    rerender(<AqiBadge aqiUS={85} />);
    expect(screen.getByText("Moderate")).toBeInTheDocument();
    rerender(<AqiBadge aqiUS={130} />);
    expect(screen.getByText("Unhealthy for Sensitive Groups")).toBeInTheDocument();
    rerender(<AqiBadge aqiUS={180} />);
    expect(screen.getByText("Unhealthy")).toBeInTheDocument();
    rerender(<AqiBadge aqiUS={260} />);
    expect(screen.getByText("Very Unhealthy")).toBeInTheDocument();
    rerender(<AqiBadge aqiUS={350} />);
    expect(screen.getByText("Hazardous")).toBeInTheDocument();

    const onClose = vi.fn();
    render(
      <Sidebar
        activeSection="dashboard"
        onNavigate={vi.fn()}
        mobileOpen={true}
        onCloseMobile={onClose}
      />
    );
    expect(screen.getByRole("dialog", { name: /Navigation menu/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("recovers cleanly via ErrorRetryCard and AqiCard fallback retry inside SmogWiseApp", async () => {
    const user = userEvent.setup({ delay: null });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Upstream 503" }), { status: 503 }))
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ ...TEST_AQI_GOOD, isFallback: true, fallbackReason: "timeout" }),
            { status: 200 }
          )
        )
        .mockResolvedValueOnce(new Response(JSON.stringify(TEST_AQI_GOOD), { status: 200 }))
    );

    render(<SmogWiseApp />);
    await waitFor(() => expect(screen.getByText("Upstream 503")).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Retry Live/i })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: /Retry Live/i }));
    await waitFor(() => expect(screen.queryByRole("button", { name: /Retry Live/i })).not.toBeInTheDocument());
  });
});
