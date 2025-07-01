// Agent NERO — Shared Memory Bus
// Key-value store shared between all agents and Master Control

import { MemoryEntry } from "./types.js";

const MAX_ENTRIES = 1000;
const MAX_VALUE_SIZE = 100000; // chars
const MAX_CONTEXT_OUTPUT = 50000; // chars — cap on formatForContext() total output

export class MemoryBus {
  private store: Map<string, MemoryEntry> = new Map();

  write(key: string, value: string, author: string = "_master"): MemoryEntry {
    const existing = this.store.get(key);

    // Truncate value if it exceeds MAX_VALUE_SIZE
    const safeValue =
      value.length > MAX_VALUE_SIZE
        ? value.slice(0, MAX_VALUE_SIZE)
        : value;

    // If we're at capacity and this is a new key, evict the oldest entry
    if (!existing && this.store.size >= MAX_ENTRIES) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
        process.stderr.write(`[NERO] MemoryBus: evicted oldest entry "${oldestKey}" (MAX_ENTRIES=${MAX_ENTRIES} reached)\n`);
      }
    }

    const entry: MemoryEntry = {
      key,
      value: safeValue,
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

    // Build entries newest-first so truncation drops oldest entries
    const allEntries = Array.from(this.store.entries());
    const header = "=== SHARED MEMORY BUS ===\n";
    const footer = "=== END SHARED MEMORY ===";

    const segments: string[] = [];
    let totalChars = header.length + footer.length;
    let truncatedCount = 0;

    for (let i = allEntries.length - 1; i >= 0; i--) {
      const [key, entry] = allEntries[i];
      const segment = `[${key}] (by ${entry.writtenBy}, v${entry.version}):\n${entry.value}\n\n`;
      if (totalChars + segment.length > MAX_CONTEXT_OUTPUT) {
        truncatedCount = i + 1;
        break;
      }
      segments.unshift(segment);
      totalChars += segment.length;
    }

    const truncationNote =
      truncatedCount > 0
        ? `[... ${truncatedCount} older entr${truncatedCount === 1 ? "y" : "ies"} truncated due to size limit]\n\n`
        : "";

    return header + truncationNote + segments.join("") + footer;
  }
}
