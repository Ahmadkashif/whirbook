import { deleteRecording } from "@/product/desk";
import { api } from "@/server/api";
export const DELETE = api(({ ws, params }) => deleteRecording(ws, params.id!));
