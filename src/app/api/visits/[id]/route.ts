import { z } from "zod";
import { deleteVisit, nameGood } from "@/product/desk";
import { api } from "@/server/api";
export const PATCH = api(async ({ ws, params, body }) => { ws.data.get("visit", params.id!, "That visit"); return { visit: nameGood(ws, params.id!, (await body(z.object({ good: z.boolean() }))).good) }; });
export const DELETE = api(({ ws, params }) => deleteVisit(ws, params.id!));
