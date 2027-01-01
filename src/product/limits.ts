import { db } from "../server/db.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  machines: (id) => (db().prepare("select count(*) n from machine where workspace_id = ? and retired = 0").get(id) as { n: number }).n,
};
