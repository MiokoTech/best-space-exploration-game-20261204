// log.js — the exploration log: every scan, landing and find,
// timestamped on the mission clock. Pure logic; hud.js renders it.

export class ExplorationLog {
  constructor() {
    this.entries = [];
  }

  // kind: "info" | "find" | "good" | "bad"
  add(clockText, text, kind = "info") {
    this.entries.push({ time: clockText, text, kind });
    if (this.entries.length > 60) this.entries.shift();
    return this.entries[this.entries.length - 1];
  }

  count() {
    return this.entries.length;
  }

  finds() {
    return this.entries.filter((e) => e.kind === "find" || e.kind === "good").length;
  }

  last(n) {
    return this.entries.slice(-n);
  }

  // One-line mission summary for the end screen.
  summary() {
    const surveys = this.entries.filter((e) => e.text.startsWith("Surveyed")).length;
    const artifacts = this.entries.filter((e) => e.text.includes("Artifact")).length;
    return { surveys, artifacts, total: this.entries.length };
  }
}

// Mission clock: sols of 24 minutes, shown as SOL n · HH:MM.
export function formatClock(elapsedSeconds) {
  const totalMinutes = Math.floor(elapsedSeconds / 60);
  const sol = 1 + Math.floor(totalMinutes / (24 * 60));
  const mins = totalMinutes % (24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  return `SOL ${sol} · ${hh}:${mm}`;
}

// Short clock for log stamps: mission elapsed as MM:SS.
export function formatStamp(elapsedSeconds) {
  const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const ss = String(Math.floor(elapsedSeconds % 60)).padStart(2, "0");
  return `${mm}:${ss}`;
}
