import { track } from "@/product/desk";
import { FINDINGS, GRADES, PARTS } from "@/product/types";
import { csv } from "@/product/words";
import { api, download } from "@/server/api";
export const GET = api(({ ws }) => download(csv([["Opened", "Customer", "Machine", "Call before", "Call on", "Found", "Part", "Note", "Written by"], ...track(ws).list.map(({ o, m, v }) => [o.day, m.customer, m.name, v?.grade ? GRADES[v.grade] : "", v?.day ?? "", FINDINGS[o.finding], o.part in PARTS ? PARTS[o.part as keyof typeof PARTS] : o.part, o.note, o.by_name])]), "whirbook-what-was-found.csv", "text/csv; charset=utf-8"));
