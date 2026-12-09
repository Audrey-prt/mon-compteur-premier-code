import "./styles/main.css";
import { createIcons, Plus, Minus, RotateCcw, Sparkles, LogOut, Lock, UserPlus, LogIn } from "lucide";
import { loadState, saveState, type CounterState, type ThemeId } from "./store";
import { getInitials, getSession, loginAsGuest, loginUser, logout, registerUser, type Session } from "./auth";

const root = document.getElementById("app")!;

const THEMES: { id: ThemeId; label: string }[] = [
  { id: "neon", label: "Neon" },
  { id: "aurora", label: "Aurora" },
  { id: "sunset", label: "Sunset" },
  { id: "minimal", label: "Clair" },
];

let session: Session | null = getSession();
let state: CounterState = session ? loadState(session.userId) : { value: 0, theme: "neon" };
let authMode: "login" | "register" = "login";
let authError = "";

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
            <div class="brand-sub">Connecte-toi pour sauvegarder ton profil</div>
          </div>
        </div>

        <div class="auth-tabs" role="tablist">
          <button type="button" class="auth-tab ${authMode === "login" ? "active" : ""}" id="tabLogin">Connexion</button>
          <button type="button" class="auth-tab ${authMode === "register" ? "active" : ""}" id="tabRegister">Créer un compte</button>
        </div>

        ${authError ? `<div class="auth-error" role="alert">${authError}</div>` : ""}

        <form id="authForm" style="display:flex;flex-direction:column;gap:12px;">
          <input id="authUsername" class="input" type="text" placeholder="Nom d'utilisateur" autocomplete="username" required />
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

function renderApp(lastDelta?: number): void {
  if (!session) {
    renderAuth();
    return;
  }
  const activeSession = session;
  document.documentElement.setAttribute("data-theme", state.theme);

  root.innerHTML = `
    ${renderBackdrop()}
    <main class="app-shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-logo"><i data-lucide="sparkles"></i></div>
          <div>
            <h1>Mon Compteur Pro</h1>
            <div class="brand-sub">Espace de ${activeSession.username}</div>
          </div>
        </div>
        <div class="topbar-controls">
          <div class="theme-pills" role="group" aria-label="Choisir un thème">
            ${THEMES.map(
              (t) => `<button type="button" class="theme-pill ${state.theme === t.id ? "active" : ""}" data-theme-id="${t.id}">${t.label}</button>`
            ).join("")}
          </div>
          <div class="user-pill">
            <span class="avatar">${getInitials(activeSession.username)}</span>
            <span>${activeSession.username}</span>
          </div>
          <button id="btnLogout" class="btn btn-secondary btn-sm" type="button" title="Se déconnecter">
            <i data-lucide="log-out"></i>
          </button>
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

  createIcons({ icons: { Plus, Minus, RotateCcw, Sparkles, LogOut } });
  attachSpotlight();

  document.getElementById("btnLogout")?.addEventListener("click", () => {
    logout();
    session = null;
    renderAuth();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-theme-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.theme = btn.dataset.themeId as ThemeId;
      saveState(activeSession.userId, state);
      renderApp();
    });
  });

  document.getElementById("btnPlus")?.addEventListener("click", () => {
    state.value += 1;
    saveState(activeSession.userId, state);
    renderApp(1);
  });

  document.getElementById("btnMoins")?.addEventListener("click", () => {
    if (state.value > 0) {
      state.value -= 1;
      saveState(activeSession.userId, state);
      renderApp(-1);
    }
  });

  document.getElementById("btnReset")?.addEventListener("click", () => {
    const prev = state.value;
    state.value = 0;
    saveState(activeSession.userId, state);
    renderApp(prev ? -prev : undefined);
  });
}

renderApp();
