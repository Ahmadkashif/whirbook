import { sampleRecording } from "@/product/seed";
import { api, download } from "@/server/api";
import { Oops } from "@/server/errors";
/** Made-up recordings to try the upload with. */
export const GET = api(({ req }) => {
  const f = sampleRecording(new URL(req.url).searchParams.get("name") ?? "");
  if (!f) throw new Oops(404, "There is no such sample.");
  return download(f.bytes, f.name, "audio/wav");
});
