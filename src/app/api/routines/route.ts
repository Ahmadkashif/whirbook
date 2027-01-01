import { addRoutine, NewRoutine } from "@/product/desk";
import { api } from "@/server/api";
export const POST = api(async ({ ws, body }) => ({ routine: addRoutine(ws, await body(NewRoutine)) }));
