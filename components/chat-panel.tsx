"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatShowDate } from "@/components/format";
import { BookLink, SeatText } from "@/components/show-actions";
import type { ShowCard } from "@/lib/chat/cards";

type Message = {
  role: "user" | "assistant";
  content: string;
  cards?: ShowCard[];
};

const STORE = "cellar-chat";
const BOOKING_HOST = "https://www.comedycellar.com/";
const PLAN = "Plan my night: which of my shows should I go to?";
const examples = [
  "Anything good tonight with seats left?",
  "Who should I check out this week?",
  "Who are the regulars?",
  "How often does Michael Che play?",
];

// Answers are plain text; drop any stray markdown marks.
function tidy(text: string): string {
  return text.replace(/\*\*|__|^#+\s*/gm, "");
}

// Turns the Cellar's own booking address in an answer into a button that
// opens in a new tab. Any other address stays plain text.
function linkify(text: string) {
  return text.split(/(https:\/\/[^\s]+[^\s.,)!?])/g).map((part, i) =>
    part.startsWith(BOOKING_HOST) ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="btn-brand my-1">
        Book this show
      </a>
    ) : (
      part
    ),
  );
}

function Cards({ cards }: { cards: ShowCard[] }) {
  return (
    <ul className="mt-2 flex flex-col gap-2">
      {cards.map((c) => (
        <li key={c.id} className="rounded-2xl border border-line bg-page p-3">
          <p className="text-[15px] font-bold">
            {formatShowDate(c.showDate)} · {c.showTime}
          </p>
          <p className="text-[13px] text-muted">{c.room}</p>
          {c.names.length > 0 && (
            <p className="mt-1 line-clamp-2 text-[13px]">{c.names.join(", ")}</p>
          )}
          <div className="mt-2 flex items-center justify-between gap-2">
            <SeatText capacity={c.capacity} booked={c.booked} />
            <BookLink
              showDate={c.showDate}
              showTime={c.showTime}
              capacity={c.capacity}
              booked={c.booked}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

// The chat: a round button in the corner that opens a panel over the page.
// The conversation is kept for this browser tab, so it survives moving
// between pages.
export function ChatPanel() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  // When open: typing starts in the box, and Escape closes the panel.
  useEffect(() => {
    if (!open) return;
    // Not on a phone: there the keyboard would cover the starter questions.
    if (window.matchMedia("(pointer: fine)").matches) {
      input.current?.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The saved conversation is read when the panel is first opened.
  function openPanel() {
    if (!loaded.current) {
      loaded.current = true;
      try {
        const saved = sessionStorage.getItem(STORE);
        const parsed: unknown = saved ? JSON.parse(saved) : null;
        if (Array.isArray(parsed)) {
          setMessages(
            parsed.filter(
              (m): m is Message =>
                !!m &&
                (m.role === "user" || m.role === "assistant") &&
                typeof m.content === "string" &&
                (m.cards === undefined || Array.isArray(m.cards)),
            ),
          );
        }
      } catch {
        // nothing saved, or not readable: start empty
      }
    }
    setOpen(true);
  }

  useEffect(() => {
    if (!loaded.current) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-20)));
    } catch {
      // storage full or off: the chat still works for this page
    }
    end.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  async function send(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const history: Message[] = [...messages, { role: "user", content: q }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setText("");
    setError("");
    setBusy(true);

    let answer = "";
    let cards: ShowCard[] | undefined;
    const show = () =>
      setMessages([...history, { role: "assistant", content: tidy(answer), cards }]);
    const fail = (message: string) => {
      setError(message);
      setMessages(answer ? [...history, { role: "assistant", content: tidy(answer), cards }] : history);
    };

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      if (!res.ok || !res.body || !res.headers.get("content-type")?.includes("ndjson")) {
        fail(res.status === 401 ? "Please sign in again." : "Something went wrong. Please try again.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let failed = "";
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.type === "text") answer += event.delta;
          else if (event.type === "reset") answer = "";
          else if (event.type === "cards") cards = event.cards;
          else if (event.type === "error") failed = event.message;
          else if (event.type === "done") {
            finished = true;
            if (event.cutOff) failed = "That answer was cut short. Try asking for less at once.";
            if (event.followed) router.refresh();
          }
        }
        show();
      }
      if (failed) fail(failed);
      else if (!finished) fail("The answer was cut off. Please try again.");
    } catch {
      fail("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={openPanel}
        aria-label="Ask the Cellar"
        title="Ask the Cellar"
        className="fixed bottom-4 left-3 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white shadow-lg shadow-black/25"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
          <path d="M12 3C6.9 3 3 6.5 3 10.9c0 2.4 1.2 4.5 3.1 5.9L5.3 21l4.2-2.3c.8.2 1.6.3 2.5.3 5.1 0 9-3.5 9-7.9S17.1 3 12 3z" />
        </svg>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Ask the Cellar"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[85dvh] w-full max-w-2xl flex-col rounded-t-3xl border border-line bg-card shadow-2xl shadow-black/30 sm:bottom-4 sm:left-4 sm:right-auto sm:mx-0 sm:w-[420px] sm:rounded-3xl"
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <p className="text-lg font-extrabold tracking-tight">Ask the Cellar</p>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setMessages([]);
                setError("");
              }}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted disabled:opacity-50"
            >
              New chat
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close the chat"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-chip text-lg leading-none"
          >
            &times;
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-start gap-2">
            <button type="button" onClick={() => send(PLAN)} className="btn-brand">
              Plan my night
            </button>
            {examples.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => send(e)}
                className="rounded-full border border-line bg-card px-4 py-2 text-left text-sm"
              >
                {e}
              </button>
            ))}
          </div>
        )}
        <ul className="flex flex-col gap-3" aria-live="polite">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <li key={i} className="max-w-[85%] self-end rounded-2xl bg-ink px-4 py-2 text-[15px] text-white">
                {m.content}
              </li>
            ) : (
              <li key={i} className="whitespace-pre-wrap rounded-2xl bg-chip px-4 py-3 text-[15px]">
                {m.content ? linkify(m.content) : <span className="text-muted">Looking it up</span>}
                {m.cards && <Cards cards={m.cards} />}
              </li>
            ),
          )}
        </ul>
        {error && (
          <p role="alert" className="mt-2 text-sm text-brand">
            {error}
          </p>
        )}
        <div ref={end} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="flex gap-2 border-t border-line p-3"
      >
        <input
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Ask about the lineups"
          aria-label="Your question"
          className="min-w-0 flex-1 rounded-2xl border-2 border-ink bg-card px-4 py-3 text-base"
        />
        <button type="submit" disabled={busy || !text.trim()} className="btn-brand disabled:opacity-50">
          Ask
        </button>
      </form>
    </div>
  );
}
