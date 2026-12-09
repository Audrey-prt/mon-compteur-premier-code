export interface UserAccount {
  id: string;
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface Session {
  userId: string;
  username: string;
  isGuest: boolean;
  loggedInAt: string;
}

const USERS_KEY = "mon_compteur_users_v1";
const SESSION_KEY = "mon_compteur_session_v1";

function randomSalt(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Deterministic fallback when subtle crypto is unavailable (e.g. non-HTTPS file://)
  let h = 2166136261;
  for (const byte of data) {
    h ^= byte;
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function loadUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users: UserAccount[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

function saveSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function logout(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function loginAsGuest(): Session {
  const session: Session = {
    userId: "guest",
    username: "Invité",
    isGuest: true,
    loggedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return session;
}

export async function registerUser(
  usernameRaw: string,
  password: string
): Promise<{ ok: true; session: Session } | { ok: false; error: string }> {
  const username = usernameRaw.trim();
  if (username.length < 3 || username.length > 24) {
    return { ok: false, error: "Le nom d'utilisateur doit contenir entre 3 et 24 caractères." };
  }
  if (password.length < 4) {
    return { ok: false, error: "Le mot de passe doit contenir au moins 4 caractères." };
  }

  const users = loadUsers();
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    return { ok: false, error: "Ce nom d'utilisateur existe déjà." };
  }

  const salt = randomSalt();
  const passwordHash = await hashPassword(password, salt);
  const account: UserAccount = {
    id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    username,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  users.push(account);
  saveUsers(users);

  const session: Session = {
    userId: account.id,
    username: account.username,
    isGuest: false,
    loggedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return { ok: true, session };
}

export async function loginUser(
  usernameRaw: string,
  password: string
): Promise<{ ok: true; session: Session } | { ok: false; error: string }> {
  const username = usernameRaw.trim();
  const users = loadUsers();
  const found = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!found) {
    return { ok: false, error: "Compte introuvable." };
  }
  const candidate = await hashPassword(password, found.salt);
  if (candidate !== found.passwordHash) {
    return { ok: false, error: "Mot de passe incorrect." };
  }

  const session: Session = {
    userId: found.id,
    username: found.username,
    isGuest: false,
    loggedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return { ok: true, session };
}

export function getInitials(username: string): string {
  return username.trim().slice(0, 2).toUpperCase() || "?";
}
