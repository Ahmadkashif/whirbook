import { z } from "zod";
import type { VisitRow } from "@/product/types";
import { visitor } from "@/server/api";
import { Oops } from "@/server/errors";
/** What the machine's owner answers from the link: they have read it, or they want a call. */
export const POST = visitor<VisitRow>("visit", async ({ visit, body }) => {
  const { answer } = await body(z.object({ answer: z.enum(["seen", "call"]) }));
  if (!visit.row.decided_at) throw new Oops(404, "This link does not work any more. Ask the person who sent it for a new one.", "link_gone");
  visit.update({ answer, answered_at: new Date().toISOString() });
  visit.record("Customer", "report.answered", visit.row.day, visit.row.answer, answer);
});
