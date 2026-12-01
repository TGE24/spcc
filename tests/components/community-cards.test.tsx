import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { CommunityCards } from "@/components/about/community-cards";
import { organization } from "../helpers/fixtures";

describe("CommunityCards", () => {
  it("shows each group as a photo card with its name underneath, linking to its entry", () => {
    render(
      <CommunityCards
        groups={[
          organization({ id: "o1", name: "Choir", image_url: "/choir.jpg", meeting_schedule: "Saturdays 4pm" }),
          organization({ id: "o2", name: "CYON", image_url: null }),
        ]}
      />,
    );
    const choir = screen.getByRole("link", { name: /Choir/ });
    expect(choir).toHaveAttribute("href", "/organizations#org-o1");
    expect(within(choir).getByRole("img", { name: "Choir" })).toHaveAttribute("src", "/choir.jpg");
    expect(within(choir).getByText("Saturdays 4pm")).toBeInTheDocument();
  });

  it("gives a group without a photo the parish emblem instead of an empty box, named once beneath", () => {
    const { container } = render(<CommunityCards groups={[organization({ id: "o2", name: "CYON", image_url: null })]} />);
    const card = screen.getByRole("link", { name: /CYON/ });
    expect(container.querySelector('img[src="/brand/emblem-256.webp"]')).not.toBeNull();
    expect(within(card).getAllByText("CYON")).toHaveLength(1);
  });

  it.each([null, []])("falls back to the parish's named groups (%s)", (groups) => {
    render(<CommunityCards groups={groups} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(7);
    expect(screen.getByRole("link", { name: /Choir/ })).toHaveAttribute("href", "/organizations");
  });

  it("invites people in", () => {
    render(<CommunityCards groups={null} />);
    expect(screen.getByRole("heading", { name: "Be part of our community" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Explore all groups/ })).toHaveAttribute("href", "/organizations");
  });
});
