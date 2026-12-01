import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OrganizationCards } from "@/components/groups/organization-cards";
import { organization } from "../helpers/fixtures";

const groups = [
  organization({ id: "o1", name: "Choir", image_url: "/choir.jpg", meeting_schedule: "Saturdays 4pm" }),
  organization({ id: "o2", name: "CYON", image_url: null, description: null, mission: null, meeting_schedule: null, leadership_contacts: null, how_to_join: null }),
];

beforeEach(() => {
  window.history.replaceState(null, "", "/organizations");
  Element.prototype.scrollIntoView = vi.fn();
});

const dialog = () => document.querySelector("dialog")!;

describe("OrganizationCards", () => {
  it("sets each group's name and meeting time on the bottom of its card", () => {
    render(<OrganizationCards groups={groups} />);
    const card = screen.getByRole("button", { name: /Choir/ });
    expect(within(card).getByRole("img", { name: "Choir" })).toHaveAttribute("src", "/choir.jpg");
    expect(within(card).getByText("Saturdays 4pm")).toBeInTheDocument();
    expect(within(card).getByText("Learn more")).toBeInTheDocument();
  });

  it("uses the emblem card for a group without a photo", () => {
    render(<OrganizationCards groups={groups} />);
    const card = screen.getByRole("button", { name: /CYON/ });
    expect(card.querySelector('img[src="/brand/emblem-256.webp"]')).not.toBeNull();
  });

  it("opens the group's full details and closes again", async () => {
    render(<OrganizationCards groups={groups} />);
    expect(dialog()).not.toHaveAttribute("open");
    await userEvent.click(screen.getByRole("button", { name: /Choir/ }));
    expect(dialog()).toHaveAttribute("open");
    const panel = within(dialog());
    expect(panel.getByRole("heading", { name: "Choir" })).toBeInTheDocument();
    expect(panel.getByText("Serve the parish.")).toBeInTheDocument();
    expect(panel.getByText("Come to a meeting.")).toBeInTheDocument();
    expect(window.location.hash).toBe("#org-o1");

    await userEvent.click(panel.getByRole("button", { name: "Close" }));
    expect(dialog()).not.toHaveAttribute("open");
  });

  it("points people to the office when a group has no details yet", async () => {
    render(<OrganizationCards groups={groups} />);
    await userEvent.click(screen.getByRole("button", { name: /CYON/ }));
    expect(within(dialog()).getByText(/Ask at the parish office/)).toBeInTheDocument();
  });

  it("closes from the backdrop", async () => {
    render(<OrganizationCards groups={groups} />);
    await userEvent.click(screen.getByRole("button", { name: /Choir/ }));
    fireEvent.click(dialog());
    expect(dialog()).not.toHaveAttribute("open");
  });

  it("opens the group from a #org- link on arrival", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });
    window.history.replaceState(null, "", "/organizations#org-o1");
    render(<OrganizationCards groups={groups} />);
    act(() => void vi.runAllTimers());
    expect(dialog()).toHaveAttribute("open");
    expect(within(dialog()).getByRole("heading", { name: "Choir" })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("ignores a hash for a group that isn't listed", () => {
    window.history.replaceState(null, "", "/organizations#org-nope");
    render(<OrganizationCards groups={groups} />);
    expect(dialog()).not.toHaveAttribute("open");
  });
});
