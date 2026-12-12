import fs from "node:fs";
import path from "node:path";

export interface Hobby {
  name: string;
  priority: number; // 1 (low) to 5 (high)
  addedAt: number; // epoch ms
  lastSuggested: number | null; // epoch ms
}
export type Store = Record<string, Hobby[]>; // userId -> hobbies

const FILE = path.join(__dirname, "..", "hobbies.json");
const MAX_HOURS = 720; // 30 days

export function load(): Store {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return {};
    console.error(`Could not read ${FILE}; fix or remove it.`, err);
    process.exit(1);
  }
}

export function save(store: Store): void {
  fs.writeFileSync(FILE, JSON.stringify(store, null, 2));
}

// Weighted random pick: weight = priority * (1 + hours since last suggested, capped).
export function pickHobby(hobbies: Hobby[], now: number, rand: () => number = Math.random): Hobby | null {
  if (hobbies.length === 0) return null;
  const weight = (h: Hobby) =>
    h.priority * (1 + (h.lastSuggested === null ? MAX_HOURS : Math.min((now - h.lastSuggested) / 3_600_000, MAX_HOURS)));
  const total = hobbies.reduce((sum, h) => sum + weight(h), 0);
  let r = rand() * total;
  for (const h of hobbies) {
    r -= weight(h);
    if (r < 0) return h;
  }
  return hobbies[hobbies.length - 1];
}
