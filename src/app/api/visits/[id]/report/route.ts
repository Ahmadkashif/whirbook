import { reportPdf } from "@/product/papers";
import { api, download } from "@/server/api";
export const GET = api(async ({ ws, params }) => { const { bytes, name } = await reportPdf(ws, params.id!); return download(bytes, name, "application/pdf"); });
