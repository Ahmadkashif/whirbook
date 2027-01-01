import { z } from "zod";
import { addRecording } from "@/product/desk";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";
const Fields = z.object({ step: z.coerce.number().int().min(0).max(5), column: z.string().max(200).optional(), rate: z.coerce.number().positive().max(5e6).optional() });
export const POST = api(async ({ ws, params, req }) => {
  ws.data.get("visit", params.id!, "That visit");
  const f = await form(req), file = f.get("file");
  if (!(file instanceof File)) throw new Oops(400, "Choose a file.");
  const { step, column, rate } = Fields.parse(Object.fromEntries([...f].filter(([, v]) => typeof v === "string" && v)));
  const out = await addRecording(ws, params.id!, { step, column, rate, name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
  return "choose" in out ? out : { recording: { id: out.id } };
});
