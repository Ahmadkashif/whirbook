import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Workspace } from "../server/workspace.ts";

/** The proof behind a call: a visit that was decided once, a recording that it had then, and what was found inside. The database sets the marks. */
type Who = Pick<Workspace, "id" | "role">;
export const canDelete = (ws: Pick<Who, "role">, mark: string | null) => ws.role === "owner" || !mark;

/** Says who can do it. Everyone in a workspace sees these names in Settings. */
export function askOwner(ws: Pick<Who, "id">, todo = "delete it") {
  const names = (db().prepare("select u.name from member m join user u on u.id = m.userId where m.organizationId = ? and m.role = 'owner' order by m.createdAt").all(ws.id) as { name: string }[]).map((o) => o.name);
  return `Only an owner can ${todo}. Ask ${names.length > 3 ? `${names.slice(0, 3).join(", ")} or another owner` : names.join(" or ")}.`;
}
export function assertCanDelete(ws: Who, mark: string | null, why: string, todo?: string) {
  if (!canDelete(ws, mark)) throw new Oops(403, `${why} ${askOwner(ws, todo)}`, "owner_only");
}
