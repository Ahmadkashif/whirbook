import { z } from "zod";
import { changeMachine, deleteMachine, NewMachine } from "@/product/desk";
import { api } from "@/server/api";
export const PATCH = api(async ({ ws, params, body }) => { ws.data.get("machine", params.id!, "That machine"); return { machine: changeMachine(ws, params.id!, await body(NewMachine.partial().extend({ retired: z.boolean().optional() }))) }; });
export const DELETE = api(({ ws, params }) => deleteMachine(ws, params.id!), { owner: true });
