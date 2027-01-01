import { z } from "zod";
import { putAway } from "@/product/desk";
import { api } from "@/server/api";
export const PATCH = api(async ({ ws, params, body }) => putAway(ws, "routine", params.id!, (await body(z.object({ retired: z.boolean().optional() }))).retired ?? true));
export const DELETE = api(({ ws, params }) => putAway(ws, "routine", params.id!));
