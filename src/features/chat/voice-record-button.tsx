import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

export const VoiceRecordButton = ({ onStart }: { onStart: () => void }) => (
  <Button
    variant="primary"
    aria-label={m.chat_voice_record()}
    title={m.chat_voice_record()}
    tooltipSide="top"
    onClick={onStart}
    className="size-11 rounded-full p-0 md:hidden"
  >
    <Mic size={20} />
  </Button>
);
