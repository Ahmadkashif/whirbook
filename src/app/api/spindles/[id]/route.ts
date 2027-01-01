import { NewSpindle, putAway, saveSpindle } from "@/product/desk";
import { api } from "@/server/api";
export const PUT = api(async ({ ws, params, body }) => { ws.data.get("spindle", params.id!, "That spindle"); return { spindle: saveSpindle(ws, await body(NewSpindle), params.id) }; });
export const DELETE = api(({ ws, params }) => putAway(ws, "spindle", params.id!));
