// hud.js — the instrument panels: resource bars, numbers, nav target,
// exploration log, minimap hook, toasts and overlays. All DOM; the
// canvas world is drawn by render.js.

import { formatClock } from "./log.js";
import { distance, scanRangeOf, collectRangeOf } from "./world.js";

export class Hud {
  constructor() {
    this.el = (id) => document.getElementById(id);
    this.fuelBar = this.el("fuelBar");
    this.hullBar = this.el("hullBar");
    this.fuelNum = this.el("fuelNum");
    this.hullNum = this.el("hullNum");
    this.oreNum = this.el("oreNum");
    this.dataNum = this.el("dataNum");
    this.creditNum = this.el("creditNum");
    this.surveyNum = this.el("surveyNum");
    this.clockEl = this.el("clock");
    this.scoreEl = this.el("score");
    this.objectiveEl = this.el("objective");
    this.targetName = this.el("targetName");
    this.targetDist = this.el("targetDist");
    this.targetInfo = this.el("targetInfo");
    this.logList = this.el("logList");
    this.scanBtn = this.el("scanBtn");
    this.landBtn = this.el("landBtn");
    this.scanProgress = this.el("scanProgress");
    this.scanFill = this.el("scanFill");
    this.scanLabel = this.el("scanLabel");
    this.hintEl = this.el("hint");
    this.toastEl = this.el("toast");
    this.stage = this.el("stage");
    this.toastTimer = null;
    this.renderedLogCount = 0;
  }

  // Full refresh of numbers and bars, called every frame (cheap DOM).
  update(state) {
    const ship = state.ship;
    const fuelPct = Math.max(0, Math.round((ship.fuel / 100) * 100));
    const hullPct = Math.max(0, Math.round((ship.hull / 100) * 100));
    this.fuelBar.style.width = `${fuelPct}%`;
    this.hullBar.style.width = `${hullPct}%`;
    this.fuelBar.classList.toggle("low", fuelPct <= 25);
    this.hullBar.classList.toggle("low", hullPct <= 30);
    this.fuelNum.textContent = String(Math.floor(ship.fuel));
    this.hullNum.textContent = String(Math.floor(ship.hull));
    this.oreNum.textContent = String(ship.ore);
    this.dataNum.textContent = String(ship.data);
    this.creditNum.textContent = String(ship.credits);
    const surveyed = state.world.planets.filter((p) => p.surveyed).length;
    this.surveyNum.textContent = `${surveyed} / ${state.world.planets.length}`;
    this.clockEl.textContent = formatClock(state.elapsed);
    this.scoreEl.textContent = `SCORE ${ship.score(surveyed, state.elapsed)}`;
    this.objectiveEl.textContent =
      `Survey ${surveyed}/${state.world.planets.length} planets · Artifacts ${ship.data}/5`;
    this.updateTarget(state);
    this.updateButtons(state);
    this.renderLog(state.log);
  }

  updateTarget(state) {
    const t = state.target;
    if (!t) {
      this.targetName.textContent = "None — click a planet to plot a course";
      this.targetDist.textContent = " ";
      this.targetInfo.textContent = " ";
      return;
    }
    const d = Math.round(distance(state.ship.x, state.ship.y, t.x, t.y));
    this.targetName.textContent = `${t.name} — ${t.kind}`;
    this.targetDist.textContent = `${d.toLocaleString()} km away · ${Math.round(state.ship.speed())} m/s`;
    const scanR = scanRangeOf(t);
    const collR = collectRangeOf(t);
    if (d <= collR) {
      this.targetInfo.textContent = t.kind === "station"
        ? "Docked range — press F to refuel, repair or sell ore."
        : t.kind === "derelict"
          ? "In range — press F to board and search for artifacts."
          : t.scoops
            ? "In the clouds — scooping fuel. Press F to survey."
            : "In orbit — press F to land and survey.";
    } else if (d <= scanR) {
      this.targetInfo.textContent = "In scan range — press E to scan.";
    } else {
      this.targetInfo.textContent = `Scan range ${Math.round(scanR)} km — keep flying.`;
    }
  }

  updateButtons(state) {
    const t = state.target;
    const ship = state.ship;
    if (!t || state.phase !== "playing") {
      this.scanBtn.disabled = true;
      this.landBtn.disabled = true;
      return;
    }
    const d = distance(ship.x, ship.y, t.x, t.y);
    const inScan = d <= scanRangeOf(t);
    const inCollect = d <= collectRangeOf(t);
    const isPlanet = state.world.planets.includes(t);
    this.scanBtn.disabled = !(inScan && isPlanet && !t.surveyed && state.scan.progress <= 0);
    this.scanBtn.textContent = t.surveyed ? "SURVEYED ✓" : "SCAN [E]";
    this.landBtn.disabled = !inCollect;
    this.landBtn.textContent = t.kind === "station"
      ? "DOCK [F]"
      : t.kind === "derelict"
        ? "BOARD [F]"
        : t.scoops
          ? "SURVEY [F]"
          : "LAND [F]";
    if (state.scan.progress > 0) {
      this.scanProgress.classList.remove("hidden");
      this.scanFill.style.width = `${Math.round(state.scan.progress * 100)}%`;
      this.scanLabel.textContent = `SCANNING ${t.name.toUpperCase()}…`;
    } else {
      this.scanProgress.classList.add("hidden");
    }
  }

  // Incremental log render: only new entries are appended.
  renderLog(log) {
    if (log.entries.length === this.renderedLogCount) return;
    // Rebuild cheaply; the log is short (<= 60 entries).
    this.logList.innerHTML = "";
    for (const e of log.entries) {
      const li = document.createElement("li");
      if (e.kind !== "info") li.className = e.kind;
      const time = document.createElement("span");
      time.className = "log-time";
      time.textContent = e.time;
      li.appendChild(time);
      li.appendChild(document.createTextNode(e.text));
      this.logList.appendChild(li);
    }
    this.logList.scrollTop = this.logList.scrollHeight;
    this.renderedLogCount = log.entries.length;
  }

  toast(text, ms = 2600) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove("show"), ms);
  }

  flash() {
    this.stage.classList.remove("flash");
    void this.stage.offsetWidth; // restart the animation
    this.stage.classList.add("flash");
  }

  hint(text) {
    this.hintEl.textContent = text;
  }

  showOverlay(id) {
    for (const name of ["titleScreen", "pauseScreen", "endScreen"]) {
      this.el(name).classList.toggle("hidden", name !== id);
    }
  }

  hideOverlays() {
    for (const name of ["titleScreen", "pauseScreen", "endScreen"]) {
      this.el(name).classList.add("hidden");
    }
  }

  showEnd({ victory, title, kicker, text, stats }) {
    this.el("endKicker").textContent = kicker;
    this.el("endTitle").textContent = title;
    this.el("endText").textContent = text;
    const box = this.el("endStats");
    box.innerHTML = "";
    for (const [label, value] of stats) {
      const div = document.createElement("div");
      const a = document.createElement("span");
      a.textContent = label;
      const b = document.createElement("span");
      b.textContent = String(value);
      div.appendChild(a);
      div.appendChild(b);
      box.appendChild(div);
    }
    this.el("endTitle").style.color = victory ? "#7dffa8" : "#ff6b6b";
    this.showOverlay("endScreen");
  }
}
