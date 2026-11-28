import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AqiCard } from "@/components/AqiCard";
import { CitySearch } from "@/components/CitySearch";
import { CommunityBoard } from "@/components/CommunityBoard";
import { CompareCitiesTable } from "@/components/CompareCitiesTable";
import { ErrorRetryCard } from "@/components/ErrorRetryCard";
import { FamilyPlanSection } from "@/components/FamilyPlanSection";
import { ImpactSummaryCard } from "@/components/ImpactSummaryCard";
import { PlanChat } from "@/components/PlanChat";
import { PlanView } from "@/components/PlanView";
import { ProfileForm } from "@/components/ProfileForm";
import { AppShell } from "@/components/layout/AppShell";
import { Topbar } from "@/components/layout/Topbar";
import { PillBadge } from "@/components/ui/Chip";
import { HeroAqiCard } from "@/components/ui/HeroAqiCard";
import { HourlyBarItem } from "@/components/ui/HourlyBarItem";
import { Select } from "@/components/ui/Input";
import { getAqiToken, severityFromPm25, severityFromUsAqi } from "@/components/ui/aqi-scale";
import { DEFAULT_CITY } from "@/constants/aqi";
import { SEEDED_COMMUNITY_TIPS } from "@/constants/defaults";
import { TEST_AQI_GOOD, TEST_AQI_SEVERE, TEST_PROFILE, createTestPlan } from "./fixtures";

describe("Component Interactions, Fallbacks & Edge States", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders ErrorRetryCard assertively and triggers retry callback", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorRetryCard message="AQI service timed out" actionLabel="Try Again" onRetry={onRetry} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("aria-live", "assertive");
    expect(alert).toHaveTextContent("AQI service timed out");
    await user.click(screen.getByRole("button", { name: "Try Again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders AqiCard fallback warning banner, Retry Live action, and age formatting tiers", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    const nowIso = new Date().toISOString();
    const minsAgoIso = new Date(Date.now() - 15 * 60_000).toISOString();
    const hrsAgoIso = new Date(Date.now() - 3 * 60 * 60_000).toISOString();

    const { rerender } = render(
      <AqiCard
        aqi={{
          ...TEST_AQI_SEVERE,
          timestamp: nowIso,
          isFallback: true,
          fallbackReason: "upstream 503",
        }}
        onRefresh={onRefresh}
        refreshing={false}
      />
    );
    expect(screen.getByText(/Labeled Fallback Air-Quality Data/i)).toBeInTheDocument();
    expect(screen.getByText(/just now/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Retry Live/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    rerender(
      <AqiCard
        aqi={{ ...TEST_AQI_SEVERE, timestamp: minsAgoIso, isFallback: true, fallbackReason: "" }}
        onRefresh={onRefresh}
        refreshing={true}
      />
    );
    expect(screen.getByText(/15 min ago/i)).toBeInTheDocument();

    rerender(
      <AqiCard
        aqi={{ ...TEST_AQI_SEVERE, timestamp: hrsAgoIso }}
        onRefresh={onRefresh}
        refreshing={false}
      />
    );
    expect(screen.getByText(/3 hr ago/i)).toBeInTheDocument();

    rerender(
      <AqiCard
        aqi={{ ...TEST_AQI_SEVERE, timestamp: "invalid-date" }}
        onRefresh={onRefresh}
        refreshing={false}
      />
    );
    expect(screen.getByText(/recently/i)).toBeInTheDocument();
  });

  it("handles ImpactSummaryCard copy (success + clipboard failure) and community share actions", async () => {
    const user = userEvent.setup();
    const plan = createTestPlan(TEST_AQI_SEVERE);
    const firstSwap = plan.sections[2].items[0].swaps![0];
    const onShare = vi.fn();
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("blocked"));
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const { rerender } = render(
      <ImpactSummaryCard
        selectedSwaps={[firstSwap]}
        totalAvailableSwaps={4}
        aqi={TEST_AQI_SEVERE}
        onShareToCommunity={onShare}
      />
    );

    await user.click(screen.getByRole("button", { name: /Copy Family Summary/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Copied for WhatsApp/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Share to Colony Board/i }));
    expect(onShare).toHaveBeenCalledWith(expect.stringContaining("Today's family pledge"), firstSwap.impact.co2SavedKg);
    expect(screen.getByText(/Posted to Colony Board!/i)).toBeInTheDocument();

    // Zero active swaps + clipboard rejection still renders gracefully
    rerender(
      <ImpactSummaryCard
        selectedSwaps={[]}
        totalAvailableSwaps={4}
        aqi={TEST_AQI_SEVERE}
        onShareToCommunity={onShare}
      />
    );
    await user.click(screen.getByRole("button", { name: /Copied for WhatsApp/i }));
    await user.click(screen.getByRole("button", { name: /Posted to Colony Board!/i }));
    expect(onShare).toHaveBeenLastCalledWith(expect.stringContaining("Monitoring Delhi AQI 315"), 0);
  });

  it("renders PlanView fallback notice, repair indicator, and toggles swaps", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const plan = {
      ...createTestPlan(TEST_AQI_SEVERE),
      isFallbackPlan: true,
      fallbackNotice: "",
      repairRetried: true,
    };

    render(<PlanView plan={plan} activeSwapIds={new Set()} onToggleSwap={onToggle} />);
    expect(screen.getByText(/Labeled Fallback Plan:/i)).toBeInTheDocument();
    expect(screen.getByText(/auto-repaired/i)).toBeInTheDocument();

    const switches = screen.getAllByRole("switch");
    await user.click(switches[0]);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("updates every ProfileForm and ProfileSections field and triggers Demo Preset / Submit", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const onDemo = vi.fn();

    const { rerender } = render(
      <ProfileForm
        profile={TEST_PROFILE}
        onChange={onChange}
        onSubmit={onSubmit}
        onLoadDemoPreset={onDemo}
        loadingPlan={false}
      />
    );

    await user.click(screen.getByRole("button", { name: /Load Demo Family/i }));
    expect(onDemo).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText("Adults"), { target: { value: "3" } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ household: expect.objectContaining({ adults: 3 }) })
    );

    fireEvent.change(screen.getByLabelText("Children (0–14)"), { target: { value: "2" } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ household: expect.objectContaining({ kids: 2 }) })
    );

    fireEvent.change(screen.getByLabelText(/Child age\(s\)/i), { target: { value: "4, 9" } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ household: expect.objectContaining({ kidAges: "4, 9" }) })
    );

    await user.click(screen.getByLabelText(/Elderly member/i));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ household: expect.objectContaining({ elderly: true }) })
    );

    await user.click(screen.getByLabelText(/Asthma \/ respiratory sensitivity/i));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ household: expect.objectContaining({ respiratory: false }) })
    );

    await user.click(screen.getByRole("radio", { name: /^Two-wheeler$/i }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ commute: expect.objectContaining({ mode: "bike" }) })
    );

    fireEvent.change(screen.getByLabelText(/One-way commute distance/i), { target: { value: "20" } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ commute: expect.objectContaining({ oneWayKm: 20 }) })
    );

    await user.click(screen.getByRole("button", { name: /^house$/i }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ home: expect.objectContaining({ type: "house" }) })
    );

    await user.click(screen.getByRole("button", { name: /^sealed$/i }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ home: expect.objectContaining({ windows: "sealed" }) })
    );

    await user.click(screen.getByLabelText(/HEPA air purifier/i));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ home: expect.objectContaining({ purifier: true }) })
    );

    await user.click(screen.getByRole("button", { name: /Flexible/i }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ budget: "high" }));

    await user.click(screen.getByRole("button", { name: /Build My Daily Smog Plan/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(
      <ProfileForm
        profile={TEST_PROFILE}
        onChange={onChange}
        onSubmit={onSubmit}
        onLoadDemoPreset={onDemo}
        loadingPlan={true}
      />
    );
    expect(screen.getByText(/Building personalized smog plan/i)).toBeInTheDocument();
  });

  it("drives CitySearch autocomplete dropdown, Escape/outside close, clear, quick pick, and geolocation", async () => {
    const user = userEvent.setup();
    const onSelectCity = vi.fn();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              results: [
                { id: "pune", name: "Pune", admin1: "Maharashtra", country: "India", lat: 18.52, lon: 73.85 },
              ],
            }),
            { status: 200 }
          )
        )
      )
    );

    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 18.52, longitude: 73.85 } } as GeolocationPosition),
      },
      configurable: true,
    });

    render(<CitySearch selectedCity={DEFAULT_CITY} onSelectCity={onSelectCity} loadingAqi={false} />);

    // Clear and type new city
    await user.click(screen.getByRole("button", { name: /Clear city search/i }));
    const input = screen.getByLabelText(/Search your city/i);
    await user.type(input, "Pune");

    // Wait for debounced autocomplete listbox
    await waitFor(() => expect(screen.getByRole("listbox", { name: /Matching cities/i })).toBeInTheDocument());

    // Escape closes dropdown, refocus reopens it, clicking option selects city
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    fireEvent.focus(input);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    // Click outside closes dropdown, refocus again and select option
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    fireEvent.focus(input);
    await user.click(screen.getByRole("button", { name: /Pune, Maharashtra/i }));
    expect(onSelectCity).toHaveBeenCalledWith(expect.objectContaining({ name: "Pune" }));

    // Quick pick chip
    await user.click(screen.getByRole("button", { name: "Lahore" }));
    expect(onSelectCity).toHaveBeenCalledWith(expect.objectContaining({ name: "Lahore" }));

    // Use My Location button
    await user.click(screen.getByRole("button", { name: /Use My Location/i }));
    await waitFor(() => expect(onSelectCity).toHaveBeenCalledTimes(3));

    // Form submit with short query surfaces error alert
    await user.click(screen.getByRole("button", { name: /Clear city search/i }));
    await user.type(input, "a");
    await user.click(screen.getByRole("button", { name: /Check AQI/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 2 letters/i);
  });

  it("renders CompareCitiesTable loading, unavailable, and Load AQI switch states", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    const { rerender } = render(
      <CompareCitiesTable selectedCity={DEFAULT_CITY} aqi={null} loadingAqi={true} onSelectCity={onSelect} />
    );
    expect(screen.getByText("Viewing")).toBeInTheDocument();

    const loadButtons = screen.getAllByRole("button", { name: /Load AQI for/i });
    await user.click(loadButtons[0]);
    expect(onSelect).toHaveBeenCalledTimes(1);

    rerender(
      <CompareCitiesTable selectedCity={DEFAULT_CITY} aqi={null} loadingAqi={false} onSelectCity={onSelect} />
    );
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
  });

  it("handles AppShell navigation, scroll spy, Topbar fallback/refresh/info, and mobile drawer", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    render(
      <AppShell
        lastUpdatedLabel="08:30"
        isFallback={true}
        refreshing={false}
        onRefresh={onRefresh}
      >
        <div id="dashboard">Dash</div>
        <div id="settings">Settings</div>
      </AppShell>
    );

    expect(screen.getByText("Fallback Snapshot")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Refresh air quality data/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /About data sources/i }));
    await user.click(screen.getByRole("button", { name: /Open navigation menu/i }));
    expect(screen.getByRole("dialog", { name: /Navigation menu/i })).toBeInTheDocument();

    // Click mobile drawer nav item closes drawer
    const drawer = screen.getByRole("dialog", { name: /Navigation menu/i });
    await user.click(within(drawer).getByRole("button", { name: "Dashboard" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Click mobile bottom tab button
    const mobileNav = screen.getByRole("navigation", { name: "Mobile navigation" });
    await user.click(within(mobileNav).getByRole("button", { name: "Alerts" }));

    // Fire window scroll event for scroll spy
    fireEvent.scroll(window);

    // Standalone Topbar with refreshing=true renders live spinner
    render(
      <Topbar
        lastUpdatedLabel="08:30"
        isFallback={false}
        refreshing={true}
        onRefresh={vi.fn()}
        onOpenMobileMenu={vi.fn()}
        onInfoClick={vi.fn()}
      />
    );
    expect(screen.getByText("Live")).toBeInTheDocument();
  });

  it("handles HourlyBarItem mouse/focus/blur events and AQI scale helpers", () => {
    const onHover = vi.fn();
    const point = TEST_AQI_SEVERE.hourly[3];
    const { rerender } = render(
      <HourlyBarItem
        point={point}
        index={3}
        totalPoints={7}
        yCeiling={300}
        isBest={true}
        isHovered={false}
        onHoverChange={onHover}
      />
    );
    const bar = screen.getByRole("button");
    fireEvent.mouseEnter(bar);
    expect(onHover).toHaveBeenCalledWith(3);
    fireEvent.mouseLeave(bar);
    expect(onHover).toHaveBeenCalledWith(null);
    fireEvent.focus(bar);
    expect(onHover).toHaveBeenCalledWith(3);
    fireEvent.blur(bar);
    expect(onHover).toHaveBeenCalledWith(null);

    rerender(
      <HourlyBarItem
        point={point}
        index={6}
        totalPoints={7}
        yCeiling={300}
        isBest={true}
        isHovered={true}
        onHoverChange={onHover}
      />
    );
    expect(screen.getByRole("tooltip")).toHaveTextContent("Best Window");

    expect(severityFromUsAqi(20)).toBe("good");
    expect(severityFromUsAqi(75)).toBe("moderate");
    expect(severityFromUsAqi(125)).toBe("sensitive");
    expect(severityFromUsAqi(175)).toBe("unhealthy");
    expect(severityFromUsAqi(250)).toBe("very-unhealthy");
    expect(severityFromUsAqi(350)).toBe("hazardous");
    expect(severityFromPm25(5)).toBe("good");
    expect(severityFromPm25(300)).toBe("hazardous");
    expect(getAqiToken("hazardous").shortLabel).toBe("Hazardous");

    // Cover neutral dotted badge, steady trend hero card, and visually-hidden Select label
    render(
      <div>
        <PillBadge tone="neutral" dot>
          Neutral Status
        </PillBadge>
        <HeroAqiCard aqi={{ ...TEST_AQI_GOOD, trend: "steady" }} />
        <Select id="hidden-select" label="Hidden category" hideLabel defaultValue="a">
          <option value="a">Option A</option>
        </Select>
      </div>
    );
    expect(screen.getByText("Steady next 3 hrs")).toBeInTheDocument();
    expect(screen.getByLabelText("Hidden category")).toBeInTheDocument();
  });

  it("covers PlanChat starter chips/errors, CommunityBoard fields, and FamilyPlanSection states", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Chat limit reached" }), { status: 429 }))
    );

    render(<PlanChat profile={TEST_PROFILE} aqi={TEST_AQI_GOOD} planSummary="Low smog today." />);
    const starterChip = screen.getByRole("button", { name: /Is it safe for my 6-year-old/i });
    await user.click(starterChip);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Chat limit reached"));

    // CommunityBoard full field inputs
    const onAddTip = vi.fn();
    render(
      <CommunityBoard
        city="Delhi"
        tips={SEEDED_COMMUNITY_TIPS}
        onAddTip={onAddTip}
        onUpvote={vi.fn()}
      />
    );
    await user.type(screen.getByLabelText(/Colony \/ School Area/i), "Vasant Kunj");
    await user.selectOptions(screen.getByLabelText(/Community tip category/i), "indoor-hack");
    await user.type(screen.getByLabelText(/Community Action or Tip/i), "Sealed balcony door with weatherstrip");
    await user.click(screen.getByRole("button", { name: /Add to Wall/i }));
    expect(onAddTip).toHaveBeenCalledWith(
      expect.objectContaining({ colony: "Vasant Kunj", category: "indoor-hack" })
    );

    // FamilyPlanSection loading, error, and share callback
    const plan = createTestPlan(TEST_AQI_SEVERE);
    const onShareTip = vi.fn();
    const anchorRef = { current: null };
    const { rerender } = render(
      <FamilyPlanSection
        profile={TEST_PROFILE}
        aqi={TEST_AQI_SEVERE}
        plan={null}
        loadingPlan={true}
        planError="Plan generation failed"
        activeSwapIds={new Set()}
        selectedSwaps={[]}
        totalAvailableSwaps={0}
        planAnchorRef={anchorRef}
        onProfileChange={vi.fn()}
        onBuildPlan={vi.fn()}
        onLoadDemoPreset={vi.fn()}
        onToggleSwap={vi.fn()}
        onShareTip={onShareTip}
      />
    );
    expect(screen.getByText(/Plan generation failed/i)).toBeInTheDocument();

    rerender(
      <FamilyPlanSection
        profile={TEST_PROFILE}
        aqi={TEST_AQI_SEVERE}
        plan={plan}
        loadingPlan={false}
        planError={null}
        activeSwapIds={new Set()}
        selectedSwaps={[]}
        totalAvailableSwaps={3}
        planAnchorRef={anchorRef}
        onProfileChange={vi.fn()}
        onBuildPlan={vi.fn()}
        onLoadDemoPreset={vi.fn()}
        onToggleSwap={vi.fn()}
        onShareTip={onShareTip}
      />
    );
    await user.click(screen.getByRole("button", { name: /Share to Colony Board/i }));
    expect(onShareTip).toHaveBeenCalledWith(expect.objectContaining({ city: "Delhi", category: "carpool" }));
  });
});
