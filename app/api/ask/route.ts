import { askGuarded } from "@/lib/chat/guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

// The chat. Checks the signed-in user, then sends the answer back as it is
// written: one JSON object per line (text pieces, show cards, then done or
// an error).
export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }
  const userId = data.user.id;
  if (Number(request.headers.get("content-length") ?? 0) > 50_000) {
    return Response.json({ error: "That is too long." }, { status: 413 });
  }
  let messages: unknown;
  try {
    messages = (await request.json())?.messages;
  } catch {
    return Response.json({ error: "Ask a question first." }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // If the reader has gone (tab closed), stop sending but let the answer
      // finish so the saved question still gets its tools and token counts.
      let gone = false;
      const send = (event: object) => {
        if (gone) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        } catch {
          gone = true;
        }
      };
      try {
        const result = await askGuarded(userId, messages, send);
        send({ type: "done", followed: result.followed, cutOff: result.cutOff });
      } catch (e) {
        console.error("ask failed", e);
        send({
          type: "error",
          // Only our own messages reach the page, never a raw failure.
          message:
            e instanceof Error && /^(You have asked|Ask a question)/.test(e.message)
              ? e.message
              : "Something went wrong. Please try again.",
        });
      }
      try {
        controller.close();
      } catch {
        // already closed by the reader
      }
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
