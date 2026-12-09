import "./styles/main.css";
import { createIcons, Plus, Minus, RotateCcw, Moon, Sun } from "lucide";
import { loadState, saveState } from "./store";

const root = document.getElementById("app")!;
const state = loadState();

function render(): void {
  document.body.classList.toggle("dark-mode", state.darkMode);
  root.innerHTML = `
    <main class="shell">
      <h1 id="counter" aria-live="polite">${state.value}</h1>
      <div class="actions">
        <button id="btnMoins" type="button" ${state.value <= 0 ? "disabled" : ""}>
          <i data-lucide="minus"></i>
        </button>
        <button id="btnPlus" type="button">
          <i data-lucide="plus"></i>
        </button>
        <button id="btnReset" type="button">
          <i data-lucide="rotate-ccw"></i> Reset
        </button>
        <button id="toggleMode" type="button">
          <i data-lucide="${state.darkMode ? "sun" : "moon"}"></i>
          ${state.darkMode ? "Mode clair" : "Mode sombre"}
        </button>
      </div>
    </main>
  `;

  createIcons({ icons: { Plus, Minus, RotateCcw, Moon, Sun } });

  document.getElementById("btnPlus")?.addEventListener("click", () => {
    state.value += 1;
    saveState(state);
    render();
  });
  document.getElementById("btnMoins")?.addEventListener("click", () => {
    if (state.value > 0) {
      state.value -= 1;
      saveState(state);
      render();
    }
  });
  document.getElementById("btnReset")?.addEventListener("click", () => {
    state.value = 0;
    saveState(state);
    render();
  });
  document.getElementById("toggleMode")?.addEventListener("click", () => {
    state.darkMode = !state.darkMode;
    saveState(state);
    render();
  });
}

render();
