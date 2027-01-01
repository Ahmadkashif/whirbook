import { expect, test } from "vitest";
import { readFile } from "@/server/files";
import { pdf, signUp, upload } from "./helpers";

test("a stored file is read into memory of its own", async () => {
  // Node keeps small files side by side in one block. A library that opens `.buffer` would start in somebody else's file.
  const p = await signUp(), ids: string[] = [];
  for (const n of [1, 2]) ids.push((await p.ok("POST", "/api/files", upload(`${n}.pdf`, `${pdf}\n%${n}`))).file.id);
  for (const [i, id] of ids.entries()) {
    const { data } = readFile(p.ws, id);
    expect(data.toString()).toBe(`${pdf}\n%${i + 1}`);
    expect(Buffer.from(data.buffer).equals(data)).toBe(true);
  }
});
