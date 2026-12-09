export type ThemeId = "neon" | "aurora" | "sunset" | "minimal";

export interface CounterState {
  value: number;
  theme: ThemeId;
}

const STORAGE_KEY = "mon_compteur_ui_v2";

export function loadState(): CounterState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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

export function saveState(state: CounterState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
