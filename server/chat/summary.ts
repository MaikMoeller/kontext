/**
 * What a message is about in one line, for the channel list, notifications, the search results and
 * the screen reader's announcement: its text without the marks of the formatter, else its card or
 * file. Pure.
 */
import { plainChatText } from "../../src/lib/chat-format";
import { type CallRecord, type Channel, isSealed, isVoice, type Message } from "./chat";

export const SEALED_SUMMARY = "Vertrauliche Nachricht";
export const VOICE_SUMMARY = "Sprachnachricht";

/** The text without the marks of the formatter, as previews, notifications and the search use it. */
export const plainText = (message: Pick<Message, "text" | "format">): string =>
  message.format === "markdown" ? plainChatText(message.text) : message.text;

/** What a message is about in one line: its text, else its card or file. */
export const messageSummary = (
  message: Pick<Message, "text" | "format" | "files" | "cards"> & { call?: CallRecord | null },
): string =>
  (isSealed(message.text) ? SEALED_SUMMARY : plainText(message)) ||
  message.cards[0]?.label ||
  (message.files[0] && isVoice(message.files[0].type) ? VOICE_SUMMARY : message.files[0]?.name) ||
  (message.call ? callSummary(message.call) : "");

/** A call in one line, as the channel list and notifications show it. */
export const callSummary = (call: CallRecord): string =>
  call.durationS === null
    ? "Verpasster Anruf"
    : call.meeting
      ? "Besprechung"
      : call.video
        ? "Videoanruf"
        : "Anruf";

/** The notification for a message: who wrote, where, and what. */
export const chatNotice = (
  channel: Pick<Channel, "id" | "kind">,
  message: Pick<Message, "id" | "text" | "format" | "files" | "cards"> & {
    parentId?: string | null;
  },
  author: string,
  where: string,
) => {
  const text = messageSummary(message);
  // An answer: its thread open beside the message it answers.
  const shown = message.parentId ?? message.id;
  const thread = message.parentId ? `&thread=${encodeURIComponent(message.parentId)}` : "";
  return {
    title: message.parentId
      ? `${author} antwortet${where && channel.kind !== "direct" ? ` in ${where}` : ""}`
      : channel.kind === "direct" || !where
        ? author
        : `${author} in ${where}`,
    body: text.length > 200 ? `${text.slice(0, 199)}…` : text,
    url: `/chat?channel=${encodeURIComponent(channel.id)}&message=${encodeURIComponent(shown)}${thread}`,
    tag: `chat-${channel.id}`,
  };
};
