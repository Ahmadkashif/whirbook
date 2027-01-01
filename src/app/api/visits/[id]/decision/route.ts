import { decide, Decision, takeBack } from "@/product/desk";
import { api } from "@/server/api";
export const POST = api(async ({ ws, params, body }) => { ws.data.get("visit", params.id!, "That visit"); return { visit: decide(ws, params.id!, await body(Decision)) }; });
export const DELETE = api(({ ws, params }) => ({ visit: takeBack(ws, params.id!) }));
