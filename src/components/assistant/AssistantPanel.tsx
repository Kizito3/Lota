"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, SendHorizontal, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useConfirmProposal, useSendAssistantMessage } from "@/features/assistant/mutations";
import { showSuccess } from "@/library/toast";
import { cn } from "@/library/utils";
import ProposalCard, { type ProposalState } from "./ProposalCard";

interface Entry extends AssistantMessage {
  id: number;
  proposals?: AssistantProposal[];
}

const EXAMPLES = [
  "Add Peak Milk tin, sells for 700, I have 24",
  "New customer Mama Tunde, 08031234567",
  "Who owes me money?",
  "What is running low?",
];

/** How much of the chat is sent back so the assistant can follow what was said. */
const HISTORY_LENGTH = 12;

interface Props {
  businessId: string;
}

/** The floating "Lota AI" button and the chat panel behind it. */
const AssistantPanel = ({ businessId }: Props) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState("");
  const [states, setStates] = useState<Record<string, ProposalState>>({});
  const [remaining, setRemaining] = useState<number | null>(null);
  const nextId = useRef(0);
  const end = useRef<HTMLDivElement>(null);
  const send = useSendAssistantMessage();
  const confirm = useConfirmProposal();

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [entries, send.isPending, open]);

  const addEntry = (entry: Omit<Entry, "id">) => {
    nextId.current += 1;
    const id = nextId.current;
    setEntries((current) => [...current, { ...entry, id }]);
  };

  const submit = (text: string) => {
    const message = text.trim();
    if (!message || send.isPending) return;
    const history = entries.slice(-HISTORY_LENGTH).map(({ role, text: said }) => ({ role, text: said.slice(0, 2000) }));
    addEntry({ role: "user", text: message });
    setDraft("");
    send.mutate(
      { businessId, history, message },
      {
        onSuccess: (result) => {
          setRemaining(result.remaining);
          addEntry({ role: "assistant", text: result.reply, proposals: result.proposals });
        },
        // Give the words back so nothing has to be typed twice.
        onError: () => setDraft(message),
      },
    );
  };

  const setState = (id: string, state: ProposalState) => setStates((current) => ({ ...current, [id]: state }));

  const save = async (proposal: AssistantProposal) => {
    setState(proposal.id, "saving");
    try {
      const { message } = await confirm.mutateAsync({ businessId, tool: proposal.tool, body: proposal.body });
      setState(proposal.id, "saved");
      showSuccess(message);
      addEntry({ role: "assistant", text: message });
      router.refresh();
    } catch {
      // The mutation has already shown the reason.
      setState(proposal.id, "waiting");
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" className="fixed right-4 bottom-4 z-40 h-12 rounded-full px-5 shadow-lg print:hidden">
          <Sparkles aria-hidden="true" /> Lota AI
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>Lota AI</SheetTitle>
          <SheetDescription>Tell it what to add, or ask a question. You confirm before anything is saved.</SheetDescription>
        </SheetHeader>

        <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto p-4" aria-live="polite">
          {entries.length === 0 ? (
            <div className="grid gap-2">
              <p className="text-sm text-muted-foreground">Try one of these:</p>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  className="rounded-xl border bg-card px-3 py-2 text-left text-sm hover:bg-accent"
                  onClick={() => setDraft(example)}
                >
                  {example}
                </button>
              ))}
            </div>
          ) : (
            <ul className="grid gap-3">
              {entries.map((entry) => (
                <li key={entry.id} className="grid gap-2">
                  <p
                    className={cn(
                      "w-fit max-w-[85%] rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap",
                      entry.role === "user" ? "justify-self-end bg-primary text-primary-foreground" : "border bg-card",
                    )}
                  >
                    <span className="sr-only">{entry.role === "user" ? "You: " : "Lota AI: "}</span>
                    {entry.text}
                  </p>
                  {entry.proposals?.map((proposal) => (
                    <ProposalCard
                      key={proposal.id}
                      proposal={proposal}
                      state={states[proposal.id] ?? "waiting"}
                      onConfirm={() => void save(proposal)}
                      onDismiss={() => setState(proposal.id, "dismissed")}
                    />
                  ))}
                </li>
              ))}
            </ul>
          )}
          {send.isPending ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Thinking…
            </p>
          ) : null}
          <div ref={end} />
        </div>

        <form
          className="grid gap-2 border-t p-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit(draft);
          }}
        >
          <div className="flex items-end gap-2">
            <Textarea
              aria-label="Message Lota AI"
              placeholder="Type here…"
              value={draft}
              maxLength={1000}
              rows={2}
              className="max-h-32 min-h-11 resize-none"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  submit(draft);
                }
              }}
            />
            <Button type="submit" size="icon" className="size-11 shrink-0 rounded-full" disabled={send.isPending || !draft.trim()} aria-label="Send">
              <SendHorizontal aria-hidden="true" />
            </Button>
          </div>
          {remaining !== null ? <p className="text-xs text-muted-foreground">{remaining} messages left this month</p> : null}
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default AssistantPanel;
