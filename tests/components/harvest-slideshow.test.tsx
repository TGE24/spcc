import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { HarvestSlideshow } from "@/components/harvest-slideshow";
import { HarvestFeature } from "@/components/harvest-feature";
import { harvestPhoto } from "../helpers/fixtures";

const images = ["/h1.jpg", "/h2.jpg", "/h3.jpg"];

function setup() {
  const view = render(<HarvestSlideshow images={images} />);
  const track = () => view.container.querySelector("ul")!;
  const offset = () => track().style.transform;
  const nextPreview = () =>
    [...view.container.querySelectorAll("button[aria-label='Next photo'] img")].find((img) =>
      img.className.includes("opacity-100"),
    )!.getAttribute("src");
  return { ...view, offset, nextPreview };
}

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn(() => ({ matches: false }) as MediaQueryList);
});

describe("HarvestSlideshow", () => {
  it("shows the first photo, with the next one previewed in the inset", () => {
    const { offset, nextPreview } = setup();
    expect(offset()).toBe("translateX(0%)");
    expect(nextPreview()).toBe("/h2.jpg");
    expect(screen.getByRole("button", { name: "Show photo 1" })).toHaveAttribute("aria-current", "true");
  });

  it("slides to the next photo every 5 seconds and wraps around", () => {
    const { offset, nextPreview } = setup();
    act(() => void vi.advanceTimersByTime(5000));
    expect(offset()).toBe("translateX(-100%)");
    expect(nextPreview()).toBe("/h3.jpg");
    act(() => void vi.advanceTimersByTime(10000));
    expect(offset()).toBe("translateX(0%)");
  });

  it("jumps with the dots and the inset", () => {
    const { offset } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Show photo 3" }));
    expect(offset()).toBe("translateX(-200%)");
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(offset()).toBe("translateX(0%)");
  });

  it("pauses while hovered and resumes afterwards", () => {
    const { container, offset } = setup();
    const frame = container.firstElementChild!;
    fireEvent.mouseEnter(frame);
    act(() => void vi.advanceTimersByTime(20000));
    expect(offset()).toBe("translateX(0%)");
    fireEvent.mouseLeave(frame);
    act(() => void vi.advanceTimersByTime(5000));
    expect(offset()).toBe("translateX(-100%)");
  });

  it("doesn't auto-advance for people who prefer reduced motion", () => {
    window.matchMedia = vi.fn(() => ({ matches: true }) as MediaQueryList);
    const { offset } = setup();
    act(() => void vi.advanceTimersByTime(20000));
    expect(offset()).toBe("translateX(0%)");
    fireEvent.click(screen.getByRole("button", { name: "Show photo 2" }));
    expect(offset()).toBe("translateX(-100%)");
  });

  it("hides off-screen slides from assistive tech", () => {
    const { container } = setup();
    const slides = container.querySelectorAll("li");
    expect([...slides].map((li) => li.getAttribute("aria-hidden"))).toEqual(["false", "true", "true"]);
  });
});

describe("HarvestFeature photo frame", () => {
  it("becomes a slideshow with two or more photos", () => {
    render(<HarvestFeature photos={[harvestPhoto({ image_url: "/a.jpg" }), harvestPhoto({ id: "2", image_url: "/b.jpg" })]} />);
    expect(screen.getByRole("button", { name: "Next photo" })).toBeInTheDocument();
  });

  it("stays a still photo with just one", () => {
    render(<HarvestFeature photos={[harvestPhoto({ image_url: "/a.jpg" })]} />);
    expect(screen.queryByRole("button", { name: "Next photo" })).not.toBeInTheDocument();
  });
});
