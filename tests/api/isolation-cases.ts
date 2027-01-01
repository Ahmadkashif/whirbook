import { pdf, type Person, upload } from "./helpers";
import { addMachine, day, form, shop, startVisit, visit, wavFile } from "./shop";

const machine = (p: Person) => addMachine(p, "SECRET-A", { customer: "SECRET-A" });
const decided = async (p: Person) => visit(p, await machine(p), 5);
/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.txt", "SECRET-A plain words"))).file.id}` },
  "/api/sensors/[id]": { make: async (p) => `/api/sensors/${(await shop(p)).sensor}`, change: { retired: true } },
  "/api/routines/[id]": { make: async (p) => `/api/routines/${(await shop(p)).routine}`, change: { retired: true } },
  "/api/spindles/[id]": { make: async (p) => `/api/spindles/${(await shop(p)).spindle}`, change: { maker: "x", model: "stolen", max_rpm: null, bearings: [], source: "" } },
  "/api/machines/[id]": { make: async (p) => `/api/machines/${(await machine(p)).id}`, change: { name: "stolen" } },
  "/api/machines/[id]/visits": { make: async (p) => `/api/machines/${(await machine(p)).id}/visits`, change: { day: day(0), sensor_id: "x", note: "" } },
  "/api/machines/[id]/openings": { make: async (p) => `/api/machines/${(await machine(p)).id}/openings`, change: form({ day: day(0), finding: "bearing", part: "", after: "new", note: "" }) },
  "/api/openings/[id]": { make: async (p) => `/api/openings/${(await p.ok("POST", `/api/machines/${(await machine(p)).id}/openings`, form({ day: day(0), finding: "bearing", part: "", after: "new", note: "SECRET-A" }))).opening.id}` },
  "/api/visits/[id]": { make: async (p) => `/api/visits/${await decided(p)}`, change: { good: false } },
  "/api/visits/[id]/recordings": { make: async (p) => `/api/visits/${await startVisit(p, await machine(p))}/recordings`, change: form({ step: 0, file: wavFile() }) },
  "/api/visits/[id]/decision": { make: async (p) => `/api/visits/${await visit(p, await machine(p), 5, [{}], null)}/decision`, change: { grade: null, reason: "", good: false } },
  "/api/visits/[id]/report": { make: async (p) => `/api/visits/${await decided(p)}/report` },
  "/api/recordings/[id]": { make: async (p) => { const v = await startVisit(p, await machine(p)); return `/api/recordings/${(await p.ok("POST", `/api/visits/${v}/recordings`, form({ step: 0, file: wavFile() }))).recording.id}`; } },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
