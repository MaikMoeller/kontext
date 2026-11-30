/** A deliberately small, safe subset of Markdown for newly marked chat messages. */
import { firstName, type Person } from "./chat";

export type InlinePart =
  | { kind: "text"; text: string; bold: boolean; italic: boolean }
  | { kind: "link"; text: string; href: string }
  | { kind: "mention"; text: string; id: string };

export type FormatBlock =
  | { kind: "paragraph"; lines: InlinePart[][] }
  | { kind: "list"; items: InlinePart[][] };

const AUTO_URL = /https?:\/\/[^\s<>"]+/g;
const MARKDOWN_LINK = /\[([^\]\n]+)]\(([^\s)]+)\)/g;
const TRAILING = /[.,;:!?)\]]+$/;

/** URL is parsed before its protocol is accepted; no user supplied HTML reaches the page. */
export const safeChatHref = (value: string): string | null => {
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

const mentionAt = (text: string, from: number, mentioned: Person[]) => {
  const names = mentioned
    .flatMap((person) => [
      { id: person.id, token: `@${person.name}` },
      { id: person.id, token: `@${firstName(person.name)}` },
    ])
    .sort((a, b) => b.token.length - a.token.length);
  let match: { at: number; id: string; token: string } | null = null;
  for (const name of names) {
    const at = text.indexOf(name.token, from);
    if (at >= 0 && (!match || at < match.at)) match = { at, ...name };
  }
  return match;
};

const marks = (text: string, bold = false, italic = false): InlinePart[] => {
  const result: InlinePart[] = [];
  let rest = text;
  while (rest) {
    const boldMatch = /\*\*([^*\n]+)\*\*/.exec(rest);
    const italicMatch = /_([^_\n]+)_/.exec(rest);
    const match = [boldMatch, italicMatch]
      .filter((item): item is RegExpExecArray => Boolean(item))
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))[0];
    if (!match) {
      result.push({ kind: "text", text: rest, bold, italic });
      break;
    }
    const at = match.index ?? 0;
    if (at) result.push({ kind: "text", text: rest.slice(0, at), bold, italic });
    const isBold = match[0].startsWith("**");
    result.push(...marks(match[1]!, bold || isBold, italic || !isBold));
    rest = rest.slice(at + match[0].length);
  }
  return result;
};

/** Links and mentions are isolated first, so their markers are never parsed as formatting. */
const inline = (text: string, mentioned: Person[]): InlinePart[] => {
  const parts: InlinePart[] = [];
  let at = 0;
  while (at < text.length) {
    MARKDOWN_LINK.lastIndex = at;
    const markdown = MARKDOWN_LINK.exec(text);
    AUTO_URL.lastIndex = at;
    const automatic = AUTO_URL.exec(text);
    const mention = mentionAt(text, at, mentioned);
    const candidates = [
      markdown && { at: markdown.index, type: "markdown" as const, match: markdown },
      automatic && { at: automatic.index, type: "automatic" as const, match: automatic },
      mention && { at: mention.at, type: "mention" as const, match: mention },
    ].filter((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate));
    const next = candidates.sort((a, b) => a.at - b.at)[0];
    if (!next) {
      parts.push(...marks(text.slice(at)));
      break;
    }
    if (next.at > at) parts.push(...marks(text.slice(at, next.at)));
    if (next.type === "mention") {
      parts.push({ kind: "mention", text: next.match.token, id: next.match.id });
      at = next.at + next.match.token.length;
      continue;
    }
    const raw = next.type === "markdown" ? next.match[2]! : next.match[0].replace(TRAILING, "");
    const href = safeChatHref(raw);
    if (href) {
      parts.push({ kind: "link", text: next.type === "markdown" ? next.match[1]! : raw, href });
      if (next.type === "automatic" && raw.length < next.match[0].length)
        parts.push(...marks(next.match[0].slice(raw.length)));
    } else {
      parts.push(...marks(next.match[0]));
    }
    at = next.at + next.match[0].length;
  }
  return parts;
};

/** Paragraphs and simple dash lists; unsupported or unfinished syntax deliberately remains text. */
export const formatChatText = (text: string, mentioned: Person[]): FormatBlock[] => {
  const blocks: FormatBlock[] = [];
  let paragraph: InlinePart[][] = [];
  let list: InlinePart[][] = [];
  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", lines: paragraph });
    paragraph = [];
  };
  const flushList = () => {
    if (list.length) blocks.push({ kind: "list", items: list });
    list = [];
  };
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) {
      flushParagraph();
      list.push(inline(line.slice(2), mentioned));
    } else {
      flushList();
      paragraph.push(inline(line, mentioned));
    }
  }
  flushParagraph();
  flushList();
  return blocks;
};

export type TextSelection = { text: string; start: number; end: number };

/** Surrounds a non-empty selection and leaves the selection on the original words. */
export const wrapSelection = (
  text: string,
  start: number,
  end: number,
  wrapper: string,
): TextSelection => {
  const from = Math.min(start, end);
  const to = Math.max(start, end);
  if (from === to) return { text, start: from, end: to };
  return {
    text: `${text.slice(0, from)}${wrapper}${text.slice(from, to)}${wrapper}${text.slice(to)}`,
    start: from + wrapper.length,
    end: to + wrapper.length,
  };
};

/** Prefixes every selected, non-empty line with a Markdown list marker. */
export const listSelection = (text: string, start: number, end: number): TextSelection => {
  const from = Math.min(start, end);
  const to = Math.max(start, end);
  if (from === to) return { text, start: from, end: to };
  const lineStart = text.lastIndexOf("\n", from - 1) + 1;
  const nextBreak = text.indexOf("\n", to);
  const lineEnd = nextBreak < 0 ? text.length : nextBreak;
  const selected = text.slice(lineStart, lineEnd);
  const lines = selected.split("\n");
  const lineAt = (position: number) => selected.slice(0, position).split("\n").length - 1;
  const insertedBefore = (line: number) =>
    lines.slice(0, line).filter((value) => value.length > 0 && !value.startsWith("- ")).length * 2;
  const startLine = lineAt(from - lineStart);
  const endLine = lineAt(to - lineStart);
  const listed = lines
    .map((line) => (line && !line.startsWith("- ") ? `- ${line}` : line))
    .join("\n");
  const addedAtStart = lines[startLine] && !lines[startLine]?.startsWith("- ") ? 2 : 0;
  return {
    text: `${text.slice(0, lineStart)}${listed}${text.slice(lineEnd)}`,
    start: from + insertedBefore(startLine) + addedAtStart,
    end: to + insertedBefore(endLine) + addedAtStart,
  };
};

export const formatSelection = (
  text: string,
  start: number,
  end: number,
  kind: "bold" | "italic" | "list",
): TextSelection =>
  kind === "list"
    ? listSelection(text, start, end)
    : wrapSelection(text, start, end, kind === "bold" ? "**" : "_");

export const linkSelection = (
  text: string,
  start: number,
  end: number,
  url: string,
): TextSelection => {
  const from = Math.min(start, end);
  const to = Math.max(start, end);
  const label = text.slice(from, to);
  if (!label) return { text, start: from, end: to };
  const link = `[${label}](${url})`;
  return {
    text: `${text.slice(0, from)}${link}${text.slice(to)}`,
    start: from + 1,
    end: from + 1 + label.length,
  };
};
