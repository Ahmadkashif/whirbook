import { addVisit, NewVisit } from "@/product/desk";
import { api } from "@/server/api";
export const POST = api(async ({ ws, params, body }) => { ws.data.get("machine", params.id!, "That machine"); return { visit: addVisit(ws, params.id!, await body(NewVisit)) }; });
