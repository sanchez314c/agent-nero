// Agent NERO — Shared Memory Bus
// Key-value store shared between all agents and Master Control

import { MemoryEntry } from "./types.js";

export class MemoryBus {
  private store: Map<string, MemoryEntry> = new Map();

  write(key: string, value: string, author: string = "_master"): MemoryEntry {
    const existing = this.store.get(key);
    const entry: MemoryEntry = {
      key,
      value,
      writtenBy: author,
      writtenAt: new Date(),
      version: existing ? existing.version + 1 : 1,
    };
    this.store.set(key, entry);
    return entry;
  }

  read(key: string): MemoryEntry | undefined {
    return this.store.get(key);
  }

  readByPrefix(prefix: string): MemoryEntry[] {
    const results: MemoryEntry[] = [];
    for (const [key, entry] of this.store) {
      if (key.startsWith(prefix)) {
        results.push(entry);
      }
    }
    return results;
  }

  readAll(): MemoryEntry[] {
    return Array.from(this.store.values());
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  get size(): number {
    return this.store.size;
  }

  formatForContext(): string {
    if (this.store.size === 0) return "[No shared memory entries]";

    const lines: string[] = ["=== SHARED MEMORY BUS ==="];
    for (const [key, entry] of this.store) {
      lines.push(`[${key}] (by ${entry.writtenBy}, v${entry.version}):`);
      lines.push(entry.value);
      lines.push("");
    }
    lines.push("=== END SHARED MEMORY ===");
    return lines.join("\n");
  }
}
