import { deleteOpening } from "@/product/desk";
import { api } from "@/server/api";
export const DELETE = api(({ ws, params }) => deleteOpening(ws, params.id!));
