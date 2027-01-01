import { NewSpindle, saveSpindle } from "@/product/desk";
import { api } from "@/server/api";
export const POST = api(async ({ ws, body }) => ({ spindle: saveSpindle(ws, await body(NewSpindle)) }));
