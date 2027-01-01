import { addSensor, NewSensor } from "@/product/desk";
import { api } from "@/server/api";
export const POST = api(async ({ ws, body }) => ({ sensor: addSensor(ws, await body(NewSensor)) }));
