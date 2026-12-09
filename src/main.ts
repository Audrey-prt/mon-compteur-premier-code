import "./styles/main.css";
import confetti from "canvas-confetti";
import {
  createIcons,
  Plus,
  Minus,
  RotateCcw,
  Undo2,
  Sparkles,
  LogOut,
  Lock,
  UserPlus,
  LogIn,
  Volume2,
  VolumeX,
  Trash2,
  Download,
  Upload,
  Trophy,
  Activity,
} from "lucide";
import {
  applyDelta,
  createCounter,
  getActiveCounter,
  loadState,
  saveState,
  undoCounter,
  type AppState,
  type ThemeId,
} from "./store";
import {
  getInitials,
  getSession,
  loginAsGuest,
  loginUser,
  logout,
  registerUser,
  type Session,
} from "./auth";
import { playCelebration, playTone } from "./sound";

const root = document.getElementById("app")!;

const THEMES: { id: ThemeId; label: string }[] = [
  { id: "neon", label: "Neon" },
  { id: "aurora", label: "Aurora" },
  { id: "sunset", label: "Sunset" },
  { id: "minimal", label: "Clair" },
];

let session: Session | null = getSession();
let state: AppState = session ? loadState(session.userId) : loadState("guest");
let authMode: "login" | "register" = "login";
let authError = "";

function nowTime(): string {
  return new Date().toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderBackdrop(): string {
  return `
    <div class="bg-scene" aria-hidden="true">
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
      <div class="orb orb-3"></div>
      <div class="bg-grid"></div>
    </div>
  `;
}

function attachSpotlight(): void {
  document.querySelectorAll<HTMLElement>(".glass-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });
}

function persist(): void {
  if (session) saveState(session.userId, state);
}

function renderAuth(): void {
  document.documentElement.setAttribute("data-theme", state.theme);
  root.innerHTML = `
    ${renderBackdrop()}
    <main class="auth-wrapper">
      <section class="glass-card auth-card">
        <div class="brand">
          <div class="brand-logo"><i data-lucide="lock"></i></div>
          <div>
            <h1>Mon Compteur Pro</h1>
            <div class="brand-sub">Connecte-toi pour accéder à ton espace personnel</div>
          </div>
        </div>

        <div class="auth-tabs" role="tablist">
          <button type="button" class="auth-tab ${authMode === "login" ? "active" : ""}" id="tabLogin">Connexion</button>
          <button type="button" class="auth-tab ${authMode === "register" ? "active" : ""}" id="tabRegister">Créer un compte</button>
        </div>

        ${authError ? `<div class="auth-error" role="alert">${escapeHtml(authError)}</div>` : ""}

        <form id="authForm" style="display:flex;flex-direction:column;gap:12px;">
          <input id="authUsername" class="input" type="text" placeholder="Nom d'utilisateur (3+ car.)" autocomplete="username" required />
          <input id="authPassword" class="input" type="password" placeholder="Mot de passe (4+ car.)" autocomplete="${authMode === "login" ? "current-password" : "new-password"}" required />
          <button type="submit" class="btn btn-primary btn-md">
            <i data-lucide="${authMode === "login" ? "log-in" : "user-plus"}"></i>
            ${authMode === "login" ? "Se connecter" : "S'inscrire"}
          </button>
        </form>

        <button type="button" id="btnGuest" class="btn btn-secondary btn-md">
          Continuer en mode Invité
        </button>
      </section>
    </main>
  `;

  createIcons({ icons: { Lock, LogIn, UserPlus } });
  attachSpotlight();

  document.getElementById("tabLogin")?.addEventListener("click", () => {
    authMode = "login";
    authError = "";
    renderAuth();
  });

  document.getElementById("tabRegister")?.addEventListener("click", () => {
    authMode = "register";
    authError = "";
    renderAuth();
  });

  document.getElementById("btnGuest")?.addEventListener("click", () => {
    session = loginAsGuest();
    state = loadState(session.userId);
    renderApp();
  });

  document.getElementById("authForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const u = (document.getElementById("authUsername") as HTMLInputElement).value;
    const p = (document.getElementById("authPassword") as HTMLInputElement).value;
    const res = authMode === "login" ? await loginUser(u, p) : await registerUser(u, p);
    if (!res.ok) {
      authError = res.error;
      renderAuth();
      return;
    }
    authError = "";
    session = res.session;
    state = loadState(session.userId);
    renderApp();
  });
}

function triggerDelta(delta: number, label: string): void {
  const active = getActiveCounter(state);
  const res = applyDelta(active, delta, label, nowTime());
  if (!res.changed) return;

  playTone(state.soundEnabled, res.actualDelta > 0 ? 540 : 340);
  if (res.goalJustReached) {
    playCelebration(state.soundEnabled);
    void confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
  }
  persist();
  renderApp(res.actualDelta);
}

function triggerReset(): void {
  const active = getActiveCounter(state);
  if (active.value === 0) return;
  triggerDelta(-active.value, "Reset");
}

function triggerUndo(): void {
  const active = getActiveCounter(state);
  const delta = undoCounter(active, nowTime());
  if (delta === null) return;
  playTone(state.soundEnabled, 420, 0.05);
  persist();
  renderApp(delta);
}

function renderApp(lastDelta?: number): void {
  if (!session) {
    renderAuth();
    return;
  }
  const activeSession = session;
  const active = getActiveCounter(state);
  document.documentElement.setAttribute("data-theme", state.theme);

  const goalPct =
    active.goal && active.goal > 0
      ? Math.max(0, Math.min(100, Math.round((active.value / active.goal) * 100)))
      : 0;
  const goalDone = Boolean(active.goal && active.value >= active.goal);

  const sparkValues = active.history
    .slice(0, 12)
    .reverse()
    .map((h) => Math.max(0, h.result));
  const sparkMax = Math.max(1, ...sparkValues);

  root.innerHTML = `
    ${renderBackdrop()}
    <main class="app-shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-logo"><i data-lucide="sparkles"></i></div>
          <div>
            <h1>Mon Compteur Pro</h1>
            <div class="brand-sub">v2.0 • Vite + TypeScript + Auth</div>
          </div>
        </div>
        <div class="topbar-controls">
          <div class="theme-pills" role="group" aria-label="Thèmes">
            ${THEMES.map(
              (t) => `<button type="button" class="theme-pill ${state.theme === t.id ? "active" : ""}" data-theme-id="${t.id}">${t.label}</button>`
            ).join("")}
          </div>
          <button id="btnSound" class="btn btn-secondary btn-sm" type="button" title="Sons (S)" aria-pressed="${state.soundEnabled}">
            <i data-lucide="${state.soundEnabled ? "volume-2" : "volume-x"}"></i>
          </button>
          <div class="user-pill">
            <span class="avatar">${escapeHtml(getInitials(activeSession.username))}</span>
            <span>${escapeHtml(activeSession.username)}</span>
          </div>
          <button id="btnLogout" class="btn btn-secondary btn-sm" type="button" title="Déconnexion">
            <i data-lucide="log-out"></i>
          </button>
        </div>
      </header>

      <nav class="tabs-bar" aria-label="Compteurs">
        ${state.counters
          .map(
            (c) => `
            <button type="button" class="tab-chip ${c.id === active.id ? "active" : ""}" data-counter-id="${c.id}">
              ${escapeHtml(c.name)} (${c.value})
            </button>`
          )
          .join("")}
        <button id="btnAddCounter" type="button" class="tab-chip">+ Nouveau</button>
      </nav>

      <section class="glass-card hero-card">
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <input id="counterNameInput" class="input" style="max-width:300px;font-weight:700;" type="text" maxlength="32" value="${escapeHtml(active.name)}" aria-label="Nom du compteur" />
          ${
            state.counters.length > 1
              ? `<button id="btnDeleteCounter" class="btn btn-danger btn-sm" type="button" title="Supprimer"><i data-lucide="trash-2"></i></button>`
              : ""
          }
        </div>

        <div class="counter-stage">
          <output id="counter" class="counter-number ${lastDelta && lastDelta > 0 ? "pop-up" : lastDelta && lastDelta < 0 ? "pop-down" : ""}" aria-live="polite">${active.value}</output>
          ${lastDelta ? `<span class="delta-float ${lastDelta > 0 ? "pos" : "neg"}">${lastDelta > 0 ? `+${lastDelta}` : lastDelta}</span>` : ""}
        </div>

        ${
          active.goal
            ? `
          <div class="goal-box">
            <div class="goal-header">
              <span><i data-lucide="trophy" style="width:14px;height:14px;vertical-align:-2px;"></i> ${
                goalDone ? "Objectif atteint !" : `Objectif : ${active.value} / ${active.goal}`
              }</span>
              <span>${goalPct}%</span>
            </div>
            <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${goalPct}">
              <div class="progress-fill ${goalDone ? "done" : ""}" style="width:${goalPct}%"></div>
            </div>
          </div>`
            : ""
        }

        <div class="controls-grid">
          <button id="btnMoins" class="btn btn-secondary btn-lg" type="button" ${!active.allowNegative && active.value <= 0 ? "disabled" : ""}>
            <i data-lucide="minus"></i> ${active.step}
          </button>
          <button id="btnPlus" class="btn btn-primary btn-lg" type="button">
            <i data-lucide="plus"></i> ${active.step}
          </button>
        </div>

        <div class="controls-row">
          <button id="btnUndo" class="btn btn-secondary btn-md" type="button" ${active.undoStack.length === 0 ? "disabled" : ""}>
            <i data-lucide="undo-2"></i> Annuler
          </button>
          <button id="btnReset" class="btn btn-danger btn-md" type="button" ${active.value === 0 ? "disabled" : ""}>
            <i data-lucide="rotate-ccw"></i> Reset
          </button>
          <button id="btnExport" class="btn btn-secondary btn-md" type="button" title="Exporter en JSON">
            <i data-lucide="download"></i> Export
          </button>
          <label class="btn btn-secondary btn-md" style="margin:0;">
            <i data-lucide="upload"></i> Import
            <input id="importInput" type="file" accept="application/json" hidden />
          </label>
        </div>
      </section>

      <section class="dashboard-grid">
        <div class="glass-card">
          <h2 class="panel-title">Options du compteur</h2>
          <div class="option-row">
            <label for="stepInput">Pas d'incrément</label>
            <div style="display:flex;gap:6px;align-items:center;">
              ${[1, 5, 10]
                .map(
                  (s) => `<button type="button" class="btn btn-sm ${active.step === s ? "btn-primary" : "btn-secondary"}" data-step="${s}">${s}</button>`
                )
                .join("")}
              <input id="stepInput" class="input input-sm" type="number" min="1" max="10000" value="${active.step}" />
            </div>
          </div>
          <div class="option-row">
            <label for="goalInput">Objectif</label>
            <div style="display:flex;gap:6px;align-items:center;">
              <input id="goalInput" class="input input-sm" type="number" min="1" max="1000000" placeholder="Aucun" value="${active.goal ?? ""}" />
              ${active.goal ? `<button id="btnClearGoal" type="button" class="btn btn-secondary btn-sm">✕</button>` : ""}
            </div>
          </div>
          <div class="option-row">
            <label for="allowNeg">Autoriser les négatifs</label>
            <input id="allowNeg" type="checkbox" ${active.allowNegative ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--accent);cursor:pointer;" />
          </div>
        </div>

        <div class="glass-card">
          <h2 class="panel-title">
            <span><i data-lucide="activity" style="width:16px;height:16px;vertical-align:-2px;"></i> Statistiques</span>
          </h2>
          <div class="stats-row">
            <div class="stat-tile">
              <div class="stat-val">${active.totalActions}</div>
              <div class="stat-lbl">Actions</div>
            </div>
            <div class="stat-tile">
              <div class="stat-val">${active.peakValue}</div>
              <div class="stat-lbl">Record</div>
            </div>
            <div class="stat-tile">
              <div class="stat-val">${state.counters.length}</div>
              <div class="stat-lbl">Compteurs</div>
            </div>
          </div>
          <div class="sparkline" aria-label="Évolution récente">
            ${
              sparkValues.length > 0
                ? sparkValues
                    .map(
                      (v) => `<div class="spark-bar" style="height:${Math.max(10, Math.round((v / sparkMax) * 100))}%" title="Valeur : ${v}"></div>`
                    )
                    .join("")
                : `<span style="color:var(--text-muted);font-size:0.82rem;margin:auto;">Effectue quelques clics pour voir le graphique.</span>`
            }
          </div>
        </div>

        <div class="glass-card">
          <h2 class="panel-title">
            <span>Historique récent</span>
            ${active.history.length > 0 ? `<button id="btnClearHistory" type="button" class="btn btn-secondary btn-sm">Effacer</button>` : ""}
          </h2>
          <ul class="history-list">
            ${
              active.history.length === 0
                ? `<li style="color:var(--text-muted);font-size:0.85rem;text-align:center;padding:18px 0;">Aucune action pour le moment.</li>`
                : active.history
                    .map(
                      (h) => `
                  <li class="history-item">
                    <span>
                      <strong style="color:${h.delta >= 0 ? "var(--success)" : "var(--danger)"}">${h.delta > 0 ? `+${h.delta}` : h.delta}</strong>
                      (${escapeHtml(h.label)}) → <strong>${h.result}</strong>
                    </span>
                    <span style="color:var(--text-muted);font-size:0.75rem;">${h.time}</span>
                  </li>`
                    )
                    .join("")
            }
          </ul>
        </div>
      </section>

      <footer class="shortcuts-footer">
        <span><kbd>+</kbd> / <kbd>↑</kbd> Incrémenter</span>
        <span><kbd>−</kbd> / <kbd>↓</kbd> Décrémenter</span>
        <span><kbd>R</kbd> Reset</span>
        <span><kbd>Ctrl+Z</kbd> Annuler</span>
        <span><kbd>S</kbd> Son</span>
      </footer>
    </main>
  `;

  createIcons({
    icons: {
      Plus,
      Minus,
      RotateCcw,
      Undo2,
      Sparkles,
      LogOut,
      Volume2,
      VolumeX,
      Trash2,
      Download,
      Upload,
      Trophy,
      Activity,
    },
  });
  attachSpotlight();

  // Bindings
  document.getElementById("btnLogout")?.addEventListener("click", () => {
    logout();
    session = null;
    renderAuth();
  });

  document.getElementById("btnSound")?.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    if (state.soundEnabled) playTone(true, 620, 0.05);
    persist();
    renderApp();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-theme-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.theme = btn.dataset.themeId as ThemeId;
      persist();
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-counter-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeId = btn.dataset.counterId!;
      persist();
      renderApp();
    });
  });

  document.getElementById("btnAddCounter")?.addEventListener("click", () => {
    const created = createCounter(`Compteur ${state.counters.length + 1}`);
    state.counters.push(created);
    state.activeId = created.id;
    persist();
    renderApp();
  });

  document.getElementById("btnDeleteCounter")?.addEventListener("click", () => {
    if (state.counters.length <= 1) return;
    state.counters = state.counters.filter((c) => c.id !== active.id);
    state.activeId = state.counters[0].id;
    persist();
    renderApp();
  });

  document.getElementById("counterNameInput")?.addEventListener("change", (e) => {
    active.name = (e.target as HTMLInputElement).value.trim() || "Sans titre";
    persist();
    renderApp();
  });

  document.getElementById("btnPlus")?.addEventListener("click", () => triggerDelta(active.step, "Ajout"));
  document.getElementById("btnMoins")?.addEventListener("click", () => triggerDelta(-active.step, "Retrait"));
  document.getElementById("btnReset")?.addEventListener("click", triggerReset);
  document.getElementById("btnUndo")?.addEventListener("click", triggerUndo);

  document.querySelectorAll<HTMLButtonElement>("[data-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      active.step = Number(btn.dataset.step);
      persist();
      renderApp();
    });
  });

  document.getElementById("stepInput")?.addEventListener("change", (e) => {
    const v = Math.max(1, Math.min(10000, Math.floor(Number((e.target as HTMLInputElement).value)) || 1));
    active.step = v;
    persist();
    renderApp();
  });

  document.getElementById("goalInput")?.addEventListener("change", (e) => {
    const raw = (e.target as HTMLInputElement).value.trim();
    const num = Number(raw);
    active.goal = raw && Number.isFinite(num) && num > 0 ? Math.floor(num) : null;
    persist();
    renderApp();
  });

  document.getElementById("btnClearGoal")?.addEventListener("click", () => {
    active.goal = null;
    persist();
    renderApp();
  });

  document.getElementById("allowNeg")?.addEventListener("change", (e) => {
    active.allowNegative = (e.target as HTMLInputElement).checked;
    if (!active.allowNegative && active.value < 0) active.value = 0;
    persist();
    renderApp();
  });

  document.getElementById("btnClearHistory")?.addEventListener("click", () => {
    active.history = [];
    persist();
    renderApp();
  });

  document.getElementById("btnExport")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mon-compteur-${activeSession.username}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("importInput")?.addEventListener("change", async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<AppState>;
      if (parsed && Array.isArray(parsed.counters) && parsed.counters.length > 0) {
        state.counters = parsed.counters;
        state.activeId = parsed.activeId ?? parsed.counters[0].id;
        persist();
        renderApp();
      }
    } catch {
      // Ignore invalid JSON import
    }
  });
}

// Global keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (!session) return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    triggerUndo();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const active = getActiveCounter(state);
  if (e.key === "+" || e.key === "=" || e.key === "ArrowUp") {
    e.preventDefault();
    triggerDelta(active.step, "Clavier");
  } else if (e.key === "-" || e.key === "ArrowDown") {
    e.preventDefault();
    triggerDelta(-active.step, "Clavier");
  } else if (e.key.toLowerCase() === "r") {
    e.preventDefault();
    triggerReset();
  } else if (e.key.toLowerCase() === "s") {
    e.preventDefault();
    state.soundEnabled = !state.soundEnabled;
    persist();
    renderApp();
  }
});

renderApp();
