/**
 * A message's text: line breaks kept, links clickable, mentions highlighted (the own one more).
 * Reads the same in both bubbles (`--bubble`, `--bubble-own`): the ink keeps 4.5:1 on either.
 */

import { type Message, type Person, segments } from "@/lib/chat";
import { formatChatText, type InlinePart } from "@/lib/chat-format";
import { cn } from "@/lib/cn";
import { m } from "@/paraglide/messages";

export const MessageText = ({
  message,
  people,
  me,
}: {
  message: Message;
  people: Person[];
  me: string;
}) => {
  const mentioned = people.filter((person) => message.mentions.includes(person.id));
  const part = (item: InlinePart, key: string) => {
    if (item.kind === "link") {
      return (
        <a
          key={key}
          href={item.href}
          target="_blank"
          rel="noreferrer noopener"
          className="text-accent-ink hover:underline"
        >
          {item.text}
        </a>
      );
    }
    if (item.kind === "mention") {
      return (
        <span
          key={key}
          className={cn(
            "rounded px-0.5 font-medium",
            item.id === me ? "bg-accent-fill text-white" : "bg-accent/10 text-accent-ink",
          )}
        >
          {item.text}
        </span>
      );
    }
    return (
      <span key={key} className={cn(item.bold && "font-semibold", item.italic && "italic")}>
        {item.text}
      </span>
    );
  };
  if (message.format === "markdown") {
    return (
      <div className="m-0 text-[16px] leading-[1.5] break-words md:text-[14px]">
        {formatChatText(message.text, mentioned).map((block) =>
          block.kind === "list" ? (
            <ul
              key={`list-${block.items
                .flat()
                .map((item) => item.text)
                .join("-")}`}
              className="my-0 list-disc space-y-0.5 pl-5"
            >
              {block.items.map((items) => (
                <li key={items.map((item) => item.text).join("-")}>
                  {items.map((item, index) => part(item, `${item.kind}-${item.text}-${index}`))}
                </li>
              ))}
            </ul>
          ) : (
            <p
              key={`paragraph-${block.lines
                .flat()
                .map((item) => item.text)
                .join("-")}`}
              className="m-0 whitespace-pre-wrap"
            >
              {block.lines.map((line, lineIndex) => (
                <span key={line.map((item) => item.text).join("-")}>
                  {lineIndex ? <br /> : null}
                  {line.map((item, index) => part(item, `${item.kind}-${item.text}-${index}`))}
                </span>
              ))}
            </p>
          ),
        )}
        {message.editedAt ? (
          <span className="text-[11px] text-muted"> {m.chat_edited()}</span>
        ) : null}
      </div>
    );
  }
  return (
    <p className="m-0 text-[16px] leading-[1.5] break-words whitespace-pre-wrap md:text-[14px]">
      {segments(message.text, mentioned).map((part, index) => {
        const key = `${index}-${part.kind}`;
        if (part.kind === "link") {
          return (
            <a
              key={key}
              href={part.href}
              target="_blank"
              rel="noreferrer noopener"
              className="text-accent-ink hover:underline"
            >
              {part.text}
            </a>
          );
        }
        if (part.kind === "mention") {
          return (
            <span
              key={key}
              className={cn(
                "rounded px-0.5 font-medium",
                part.id === me ? "bg-accent-fill text-white" : "bg-accent/10 text-accent-ink",
              )}
            >
              {part.text}
            </span>
          );
        }
        return <span key={key}>{part.text}</span>;
      })}
      {message.editedAt ? <span className="text-[11px] text-muted"> {m.chat_edited()}</span> : null}
    </p>
  );
};
