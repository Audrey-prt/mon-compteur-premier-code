export type ThemeId = "neon" | "aurora" | "sunset" | "minimal";

export interface CounterState {
  value: number;
  theme: ThemeId;
}

function storageKeyFor(userId: string): string {
  return `mon_compteur_user_state_${userId}`;
}

export function loadState(userId: string): CounterState {
  try {
    const raw = localStorage.getItem(storageKeyFor(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CounterState>;
      const validThemes: ThemeId[] = ["neon", "aurora", "sunset", "minimal"];
      return {
        value: typeof parsed.value === "number" && Number.isFinite(parsed.value) ? parsed.value : 0,
        theme: parsed.theme && validThemes.includes(parsed.theme) ? parsed.theme : "neon",
      };
    }
  } catch {
    // ignore storage errors
  }
  return { value: 0, theme: "neon" };
}

export function saveState(userId: string, state: CounterState): void {
  try {
    localStorage.setItem(storageKeyFor(userId), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
