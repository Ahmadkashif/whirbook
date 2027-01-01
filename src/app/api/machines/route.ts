import { addMachine, board, FirstLife, NewMachine } from "@/product/desk";
import { api } from "@/server/api";
export const GET = api(({ ws }) => ({ machines: board(ws).map(({ m, spindle, last, open, grade, due }) => ({ id: m.id, name: m.name, customer: m.customer, serial: m.serial, spindle: `${spindle.maker} ${spindle.model}`, grade, last: last?.day ?? null, open: open?.id ?? null, due })) }));
export const POST = api(async ({ ws, body }) => { const { started, reason, ...m } = await body(NewMachine.extend(FirstLife.shape)); return { machine: addMachine(ws, m, { started, reason }) }; });
