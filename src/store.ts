export interface CounterState {
  value: number;
  darkMode: boolean;
}

const STORAGE_KEY = "mon_compteur_vite_v1";

export function loadState(): CounterState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CounterState>;
      return {
        value: typeof parsed.value === "number" && Number.isFinite(parsed.value) ? parsed.value : 0,
        darkMode: Boolean(parsed.darkMode),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { value: 0, darkMode: false };
}

export function saveState(state: CounterState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
