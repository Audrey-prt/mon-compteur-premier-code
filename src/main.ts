import "./styles/main.css";
import { createIcons, Plus, Minus, RotateCcw, Sparkles } from "lucide";
import { loadState, saveState, type ThemeId } from "./store";

const root = document.getElementById("app")!;
const state = loadState();

const THEMES: { id: ThemeId; label: string }[] = [
  { id: "neon", label: "Neon" },
  { id: "aurora", label: "Aurora" },
  { id: "sunset", label: "Sunset" },
  { id: "minimal", label: "Clair" },
];

function attachSpotlight(): void {
  document.querySelectorAll<HTMLElement>(".glass-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });
}

function render(lastDelta?: number): void {
  document.documentElement.setAttribute("data-theme", state.theme);

  root.innerHTML = `
    <div class="bg-scene" aria-hidden="true">
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
      <div class="orb orb-3"></div>
      <div class="bg-grid"></div>
    </div>
    <main class="app-shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-logo"><i data-lucide="sparkles"></i></div>
          <div>
            <h1>Mon Compteur Pro</h1>
            <div class="brand-sub">Glassmorphism &amp; Thèmes Néon</div>
          </div>
        </div>
        <div class="theme-pills" role="group" aria-label="Choisir un thème">
          ${THEMES.map(
            (t) => `<button type="button" class="theme-pill ${state.theme === t.id ? "active" : ""}" data-theme-id="${t.id}">${t.label}</button>`
          ).join("")}
        </div>
      </header>

      <section class="glass-card hero-card">
        <div class="counter-stage">
          <output id="counter" class="counter-number ${lastDelta && lastDelta > 0 ? "pop-up" : lastDelta && lastDelta < 0 ? "pop-down" : ""}" aria-live="polite">${state.value}</output>
          ${lastDelta ? `<span class="delta-float ${lastDelta > 0 ? "pos" : "neg"}">${lastDelta > 0 ? `+${lastDelta}` : lastDelta}</span>` : ""}
        </div>

        <div class="controls-grid">
          <button id="btnMoins" class="btn btn-secondary btn-lg" type="button" ${state.value <= 0 ? "disabled" : ""}>
            <i data-lucide="minus"></i> 1
          </button>
          <button id="btnPlus" class="btn btn-primary btn-lg" type="button">
            <i data-lucide="plus"></i> 1
          </button>
        </div>

        <div class="controls-row">
          <button id="btnReset" class="btn btn-danger btn-md" type="button" ${state.value === 0 ? "disabled" : ""}>
            <i data-lucide="rotate-ccw"></i> Réinitialiser
          </button>
        </div>
      </section>
    </main>
  `;

  createIcons({ icons: { Plus, Minus, RotateCcw, Sparkles } });
  attachSpotlight();

  document.querySelectorAll<HTMLButtonElement>("[data-theme-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.theme = btn.dataset.themeId as ThemeId;
      saveState(state);
      render();
    });
  });

  document.getElementById("btnPlus")?.addEventListener("click", () => {
    state.value += 1;
    saveState(state);
    render(1);
  });

  document.getElementById("btnMoins")?.addEventListener("click", () => {
    if (state.value > 0) {
      state.value -= 1;
      saveState(state);
      render(-1);
    }
  });

  document.getElementById("btnReset")?.addEventListener("click", () => {
    const prev = state.value;
    state.value = 0;
    saveState(state);
    render(prev ? -prev : undefined);
  });
}

render();
