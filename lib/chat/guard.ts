import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { chatLog } from "@/lib/db/schema";
import { overLimit } from "./cards";
import { askCellar, type ChatEvent, type ChatMessage, type ChatResult } from "./index";

function clean(messages: unknown): ChatMessage[] {
  if (!Array.isArray(messages)) return [];
  const out: ChatMessage[] = [];
  for (const m of messages.slice(-10)) {
    if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
    const content = String(m.content ?? "").trim().slice(0, 1000);
    if (content) out.push({ role: m.role, content });
  }
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

// Rejects a missing user and a user over 20 questions an hour (counted from
// the saved questions), asks, then saves the question with what it used.
export async function askGuarded(
  userId: string | null | undefined,
  messages: unknown,
  emit: (event: ChatEvent) => void = () => {},
): Promise<ChatResult> {
  if (!userId) throw new Error("Not signed in");
  const convo = clean(messages);
  if (convo.length === 0 || convo[convo.length - 1].role !== "user") {
    throw new Error("Ask a question first.");
  }
  const question = convo[convo.length - 1].content;
  // Count and save in one step per user, so questions sent at the same
  // moment cannot all slip under the limit.
  const rowId = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
    const [{ asked }] = await tx
      .select({ asked: sql<number>`count(*)::int` })
      .from(chatLog)
      .where(
        and(eq(chatLog.userId, userId), gt(chatLog.askedAt, sql`now() - interval '1 hour'`)),
      );
    if (overLimit(asked)) return null;
    const [row] = await tx
      .insert(chatLog)
      .values({ userId, question })
      .returning({ id: chatLog.id });
    return row.id;
  });
  if (rowId === null) {
    throw new Error("You have asked 20 questions in the last hour. Try again later.");
  }
  let result: ChatResult;
  try {
    result = await askCellar(userId, convo, emit);
  } catch (err) {
    await db
      .update(chatLog)
      .set({ ok: false })
      .where(eq(chatLog.id, rowId))
      .catch((e) => console.error("chat log write failed", e));
    throw err;
  }
  // The answer has already gone out; a failed log write must not undo it.
  await db
    .update(chatLog)
    .set({
      tools: result.toolsRun.join(","),
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      ok: true,
    })
    .where(eq(chatLog.id, rowId))
    .catch((e) => console.error("chat log write failed", e));
  return result;
}
