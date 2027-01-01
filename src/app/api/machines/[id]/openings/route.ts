import { addOpening, NewOpening } from "@/product/desk";
import { api, form } from "@/server/api";
export const POST = api(async ({ ws, params, req }) => {
  ws.data.get("machine", params.id!, "That machine");
  const f = await form(req, 15), photo = f.get("photo"), text = Object.fromEntries([...f].filter(([, v]) => typeof v === "string"));
  return { opening: await addOpening(ws, params.id!, NewOpening.parse(text), photo instanceof File && photo.size ? photo : undefined) };
});
