import { Bold, Italic, Link2, List } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { safeChatHref } from "@/lib/chat-format";
import { m } from "@/paraglide/messages";

export const MessageFormatToolbar = ({
  selected,
  onFormat,
  onLink,
}: {
  selected: boolean;
  onFormat: (kind: "bold" | "italic" | "list") => void;
  onLink: (url: string) => void;
}) => {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState(false);
  const addLink = () => {
    if (!safeChatHref(linkUrl)) {
      setLinkError(true);
      return;
    }
    onLink(linkUrl);
    setLinkOpen(false);
    setLinkUrl("");
    setLinkError(false);
  };
  return (
    <>
      <Dialog open={linkOpen} onOpenChange={setLinkOpen} title={m.chat_format_link_title()}>
        <label className="flex flex-col gap-1.5 text-[14px] font-medium">
          {m.chat_format_link_url()}
          <input
            autoFocus
            type="url"
            value={linkUrl}
            onChange={(event) => {
              setLinkUrl(event.target.value);
              setLinkError(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addLink();
              }
            }}
            className="h-10 rounded-lg border border-border bg-bg px-3 text-[16px] font-normal outline-none focus:border-muted"
          />
          {linkError ? (
            <span className="text-[13px] font-normal text-danger">
              {m.chat_format_link_invalid()}
            </span>
          ) : null}
        </label>
        <DialogActions>
          <Button variant="ghost" onClick={() => setLinkOpen(false)}>
            {m.chat_cancel()}
          </Button>
          <Button variant="primary" onClick={addLink}>
            {m.chat_format_link_add()}
          </Button>
        </DialogActions>
      </Dialog>
      {selected ? (
        <div className="absolute bottom-full left-0 z-10 mb-2 flex rounded-lg border border-border bg-bg p-1 shadow-lg md:left-auto md:right-2">
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={m.chat_format_bold()}
            title={m.chat_format_bold()}
            className="max-md:size-11"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onFormat("bold")}
          >
            <Bold size={16} />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={m.chat_format_italic()}
            title={m.chat_format_italic()}
            className="max-md:size-11"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onFormat("italic")}
          >
            <Italic size={16} />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={m.chat_format_list()}
            title={m.chat_format_list()}
            className="max-md:size-11"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onFormat("list")}
          >
            <List size={16} />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={m.chat_format_link()}
            title={m.chat_format_link()}
            className="max-md:size-11"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setLinkOpen(true)}
          >
            <Link2 size={16} />
          </Button>
        </div>
      ) : null}
    </>
  );
};
