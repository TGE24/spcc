// axe-core over every public page, as rendered with realistic content
// (Lighthouse's accessibility and "agentic browsing" checks are built on
// the same engine). Layout-dependent rules (colour contrast, target size)
// can't be judged in jsdom and are left to the browser; everything about
// the accessibility tree itself (names, roles, list structure, ARIA) is.
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import axe from "axe-core";
import HomePage from "@/app/page";
import AboutPage from "@/app/about/page";
import EventsPage from "@/app/events/page";
import MassSchedulePage from "@/app/mass-schedule/page";
import HomiliesPage from "@/app/homilies/page";
import OrganizationsPage from "@/app/organizations/page";
import ProjectsPage from "@/app/projects/page";
import HarvestPage from "@/app/harvest/page";
import MassBookingPage from "@/app/mass-booking/page";
import BaptismRequestPage from "@/app/baptism-request/page";
import { HistoryTimeline } from "@/components/about/history-timeline";
import { supabase } from "../helpers/supabase";
import { event, harvestPhoto, homily, organization } from "../helpers/fixtures";

vi.mock("@/components/site-footer", async (orig) => ({
  ...(await orig<typeof import("@/components/site-footer")>()),
  // Pages render the footer separately below; it's async.
  SiteFooter: () => <footer />,
}));
vi.mock("@/app/events/actions", () => ({ submitRsvp: vi.fn() }));

const search = <T extends object>(sp: T) => ({ searchParams: Promise.resolve(sp) });

async function violations(container: HTMLElement) {
  const result = await axe.run(container, {
    rules: { "color-contrast": { enabled: false }, "target-size": { enabled: false }, region: { enabled: false } },
  });
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

function withContent() {
  supabase()
    .respond("events", "select", { data: [event(), { ...event({ id: "p", event_date: "2026-03-01" }), event_photos: [] }] })
    .respond("homilies", "select", { data: [homily()] })
    .respond("harvest_photos", "select", { data: [harvestPhoto({ image_url: "/a.jpg" }), harvestPhoto({ id: "2", image_url: "/b.jpg" })] })
    .respond("organizations", "select", { data: [organization({ id: "o1", image_url: "/o.jpg" }), organization({ id: "o2", name: "CYON" })] })
    .respond("mass_schedule", "select", {
      data: [{ id: "m", day_type: "sunday", time: "07:00:00", label: "First Mass", special_date: null, special_name: null }],
    })
    .respond("parish_history", "select", { data: { content: "Founded.", founding_date: "1960-03-17", founding_priest: "Fr. Kelly" } })
    .respond("parish_milestones", "select", {
      data: [{ id: "a", year: 1962, title: "First Mass", body: "In a hall.", image_url: "/m.jpg", created_at: "" }],
    });
}

describe("public pages have a well-formed accessibility tree", () => {
  it.each([
    ["home", () => HomePage()],
    ["about", () => AboutPage()],
    ["events", () => EventsPage()],
    ["mass schedule", () => MassSchedulePage()],
    ["homilies", () => HomiliesPage(search({}))],
    ["groups & societies", () => OrganizationsPage()],
    ["projects", () => ProjectsPage()],
    ["harvest", () => HarvestPage(search({}))],
    ["mass booking", () => MassBookingPage(search({ success: "1", email: "failed" }))],
    ["baptism request", () => BaptismRequestPage(search({ error: "Please enter the child's family name." }))],
  ] as [string, () => Promise<React.ReactElement>][])("%s", async (_name, page) => {
    withContent();
    const { container } = render(await page());
    expect(await violations(container)).toEqual([]);
  });

  it("footer", async () => {
    const { SiteFooter: RealFooter } = await vi.importActual<typeof import("@/components/site-footer")>("@/components/site-footer");
    const { container } = render(await RealFooter());
    expect(await violations(container)).toEqual([]);
  });

  it("about timeline keeps only list items inside its list", async () => {
    const { container } = render(
      <HistoryTimeline items={[{ id: "a", year: "1962", title: "First Mass" }, { id: "t", year: "Today", title: "Our story continues", closing: true }]} />,
    );
    expect(await violations(container)).toEqual([]);
  });
});
