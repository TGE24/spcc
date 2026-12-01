import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { HistoryTimeline, type TimelineItem } from "@/components/about/history-timeline";

const items: TimelineItem[] = [
  { id: "a", year: "1962", title: "First Mass", body: "In a rented hall.", imageUrl: "/a.jpg" },
  { id: "b", year: "1988", title: "Church dedicated" },
  { id: "today", year: "Today", title: "Our story continues", closing: true },
];

// jsdom has no layout: give the list and each stop a position the test
// controls, then scroll by changing it and dispatching "scroll".
let listTop = 1000;
const LIST_HEIGHT = 1000;
const stopTops = [1000, 1400, 1800];

// Installed before render, because the timeline measures as it mounts.
function layout() {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (this.tagName === "OL") return { top: listTop, height: LIST_HEIGHT } as DOMRect;
    if (this.hasAttribute("data-stop")) {
      const i = [...document.querySelectorAll("[data-stop]")].indexOf(this);
      return { top: stopTops[i] - (1000 - listTop), height: 300 } as DOMRect;
    }
    return { top: 0, height: 0 } as DOMRect;
  });
}

function scrollTo(top: number) {
  listTop = top;
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
  // rAF-throttled: run the queued frame.
  act(() => {
    vi.runOnlyPendingTimers();
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "setTimeout"] });
  Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true });
  window.matchMedia = vi.fn(() => ({ matches: false }) as MediaQueryList);
  listTop = 1000;
});

afterEach(() => {
  vi.useRealTimers();
});

const arrived = () => [...document.querySelectorAll("[data-stop]")].map((el) => el.getAttribute("data-state") === "arrived");
const thread = () => Number(document.querySelector("ol")!.style.getPropertyValue("--thread") || 0);

describe("HistoryTimeline", () => {
  it("renders every stop in order with its year, story and photo", () => {
    render(<HistoryTimeline items={items} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "First Mass",
      "Church dedicated",
      "Our story continues",
    ]);
    expect(screen.getByText("1962")).toBeInTheDocument();
    expect(screen.getByText("In a rented hall.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "First Mass, 1962" })).toHaveAttribute("src", "/a.jpg");
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("lights each stop as it reaches the reading line, and the thread follows", () => {
    layout();
    render(<HistoryTimeline items={items} />);
    scrollTo(1000);
    expect(arrived()).toEqual([false, false, false]);
    expect(thread()).toBe(0);

    scrollTo(500); // first stop now at 500, above the 620px reading line
    expect(arrived()).toEqual([true, false, false]);
    expect(thread()).toBeCloseTo(0.12, 2);

    scrollTo(-500); // everything has passed the line
    expect(arrived()).toEqual([true, true, true]);
    expect(thread()).toBe(1);
  });

  it("hides nothing until it has measured, so the story shows without JavaScript", () => {
    layout();
    const { container } = render(<HistoryTimeline items={items} />);
    const list = container.querySelector("ol")!;
    expect(list).toHaveAttribute("data-ready", "true");
    // Every hidden state is gated on a JS-set "waiting" state.
    expect(container.innerHTML).not.toMatch(/(?<!waiting\]\/stop:)opacity-0/);
    expect(document.querySelectorAll('[data-state="waiting"]').length).toBe(3);
  });

  it("ends the thread at the closing cross", () => {
    layout();
    const { container } = render(<HistoryTimeline items={items} />);
    expect(container.querySelector("ol")!.style.getPropertyValue("--thread-end")).toMatch(/px$/);
    const closing = screen.getAllByRole("listitem").at(-1)!;
    expect(closing.querySelector("svg path")).not.toBeNull();
  });

  it("never un-tells the story when scrolling back up", () => {
    layout();
    render(<HistoryTimeline items={items} />);
    scrollTo(0);
    const before = thread();
    expect(arrived()).toEqual([true, true, false]);

    scrollTo(1000);
    expect(arrived()).toEqual([true, true, false]);
    expect(thread()).toBe(before);
  });

  it("shows everything complete for people who prefer reduced motion", () => {
    window.matchMedia = vi.fn(() => ({ matches: true }) as MediaQueryList);
    render(<HistoryTimeline items={items} />);
    expect(arrived()).toEqual([true, true, true]);
    expect(thread()).toBe(1);
  });

  it("stops listening when it leaves the page", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<HistoryTimeline items={items} />);
    unmount();
    expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
  });
});
