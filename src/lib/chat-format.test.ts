import { describe, expect, it } from "vitest";
import { formatChatText, listSelection, safeChatHref, wrapSelection } from "./chat-format";

const anna = [{ id: "anna", name: "Anna Weber" }];

describe("chat formatting", () => {
  it("formats bold, italic and lists without interpreting unfinished markers", () => {
    expect(formatChatText("**wichtig** und _dringend_\n- eins\n- zwei\n**offen", anna)).toEqual([
      {
        kind: "paragraph",
        lines: [
          [
            { kind: "text", text: "wichtig", bold: true, italic: false },
            { kind: "text", text: " und ", bold: false, italic: false },
            { kind: "text", text: "dringend", bold: false, italic: true },
          ],
        ],
      },
      {
        kind: "list",
        items: [
          [{ kind: "text", text: "eins", bold: false, italic: false }],
          [{ kind: "text", text: "zwei", bold: false, italic: false }],
        ],
      },
      {
        kind: "paragraph",
        lines: [[{ kind: "text", text: "**offen", bold: false, italic: false }]],
      },
    ]);
  });

  it("recognizes links and mentions before inline markers", () => {
    expect(
      formatChatText("[**Plan**](https://example.test/a) @Anna _ist fertig_", anna)[0],
    ).toEqual({
      kind: "paragraph",
      lines: [
        [
          { kind: "link", text: "**Plan**", href: "https://example.test/a" },
          { kind: "text", text: " ", bold: false, italic: false },
          { kind: "mention", text: "@Anna", id: "anna" },
          { kind: "text", text: " ", bold: false, italic: false },
          { kind: "text", text: "ist fertig", bold: false, italic: true },
        ],
      ],
    });
  });

  it("keeps sentence punctuation outside automatic links", () => {
    expect(formatChatText("Siehe https://example.test/plan.pdf.", anna)[0]).toEqual({
      kind: "paragraph",
      lines: [
        [
          { kind: "text", text: "Siehe ", bold: false, italic: false },
          {
            kind: "link",
            text: "https://example.test/plan.pdf",
            href: "https://example.test/plan.pdf",
          },
          { kind: "text", text: ".", bold: false, italic: false },
        ],
      ],
    });
  });

  it("allows only web and mail links after URL parsing", () => {
    expect(safeChatHref("https://example.test/plan")).toBe("https://example.test/plan");
    expect(safeChatHref("mailto:anna@example.test")).toBe("mailto:anna@example.test");
    expect(safeChatHref("javascript:alert(1)")).toBeNull();
    expect(safeChatHref("data:text/html,hello")).toBeNull();
  });

  it("keeps the selected text selected after inserting markers", () => {
    expect(wrapSelection("Hallo Welt", 6, 10, "**")).toEqual({
      text: "Hallo **Welt**",
      start: 8,
      end: 12,
    });
    expect(listSelection("eins\nzwei", 0, 9)).toMatchObject({ text: "- eins\n- zwei" });
  });
});
