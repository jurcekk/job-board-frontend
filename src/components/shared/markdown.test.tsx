import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "@/components/shared/markdown";

describe("Markdown", () => {
  it("keeps headings below the page's own, and styles every element", () => {
    const { container } = render(
      <Markdown>{"# One\n\n### Three\n\n#### Four\n\n##### Five\n\n###### Six\n\n1. first\n\n> quoted `code`\n\n---\n\n![img](https://x.example/a.png)"}</Markdown>,
    );
    expect(screen.getAllByRole("heading").map((h) => [h.tagName, h.textContent])).toEqual([
      ["H3", "One"], ["H4", "Three"], ["H5", "Four"], ["H6", "Five"], ["H6", "Six"],
    ]);
    expect(container.querySelector("ol li")).toHaveTextContent("first");
    expect(container.querySelector("blockquote code")).toHaveTextContent("code");
    expect(container.querySelector("hr")).not.toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });
});
