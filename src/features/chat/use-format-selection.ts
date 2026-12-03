/**
 * The formatting of the message field: which text is selected, what the bar shows for it, and
 * what a tap on the bar or Strg/Cmd+B and +I does to the text. The text itself stays with the
 * field; this hands it the changed text and where the selection goes (`apply`).
 */
import {
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  canLink,
  formatSelection,
  isListed,
  isWrapped,
  linkSelection,
  type TextSelection,
} from "@/lib/chat-format";

export type FormatKind = "strong" | "emphasis" | "list";
type Range = { start: number; end: number };

export const useFormatSelection = ({
  field,
  text,
  apply,
}: {
  field: RefObject<HTMLTextAreaElement | null>;
  text: string;
  apply: (next: TextSelection) => void;
}) => {
  const [range, setRange] = useState<Range>({ start: 0, end: 0 });
  // Focus within the field and its bar: the bar goes when one leaves both.
  const [focused, setFocused] = useState(false);
  const latest = useRef(range);
  latest.current = range;

  const track = useCallback(() => {
    const element = field.current;
    if (!element) return;
    const { selectionStart: start, selectionEnd: end } = element;
    setRange((old) => (old.start === start && old.end === end ? old : { start, end }));
  }, [field]);
  // The text changed (typing, sending, a mention, a format): the field's selection is a new one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `text` is what triggers it
  useEffect(track, [text, track]);
  // Not every browser tells the field of a selection made with the handles on a phone.
  useEffect(() => {
    const onChange = () => {
      if (document.activeElement === field.current) track();
    };
    document.addEventListener("selectionchange", onChange);
    return () => document.removeEventListener("selectionchange", onChange);
  }, [field, track]);

  /** The live selection while the field has the focus, else the last one seen (focus on the bar). */
  const current = (): Range => {
    const element = field.current;
    return element && document.activeElement === element
      ? { start: element.selectionStart, end: element.selectionEnd }
      : latest.current;
  };

  const run = (make: (range: Range) => TextSelection) => {
    const next = make(current());
    if (next.text === text) return;
    apply(next);
  };

  const selected = range.end > range.start;
  const label = text.slice(range.start, range.end);
  return {
    toolbar: {
      visible: focused && selected,
      pressed: {
        strong: isWrapped(text, range.start, range.end, "**"),
        emphasis: isWrapped(text, range.start, range.end, "_"),
        list: isListed(text, range.start, range.end),
      },
      linkable: canLink(label),
      onFormat: (kind: FormatKind) => run((r) => formatSelection(text, r.start, r.end, kind)),
      onLink: (url: string) => run((r) => linkSelection(text, r.start, r.end, url)),
      onLinkClosed: () => {
        field.current?.focus();
        field.current?.setSelectionRange(latest.current.start, latest.current.end);
      },
    },
    /** For the field itself, next to its own `onSelect`. */
    track,
    fieldEvents: { onKeyUp: track, onMouseUp: track, onTouchEnd: track },
    /** For the box around field and bar. */
    boxEvents: {
      onFocus: () => setFocused(true),
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      },
    },
    /** Strg/Cmd+B and +I on a selection; true when it was one. */
    onShortcut: (event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
      const key = event.key.toLowerCase();
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return false;
      if ((key !== "b" && key !== "i") || current().start === current().end) return false;
      event.preventDefault();
      run((r) => formatSelection(text, r.start, r.end, key === "b" ? "strong" : "emphasis"));
      return true;
    },
  };
};
