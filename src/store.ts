export type ThemeId = "neon" | "aurora" | "sunset" | "minimal";

export interface HistoryEntry {
  label: string;
  delta: number;
  result: number;
  time: string;
}

export interface CounterItem {
  id: string;
  name: string;
  value: number;
  step: number;
  goal: number | null;
  allowNegative: boolean;
  totalActions: number;
  peakValue: number;
  history: HistoryEntry[];
  undoStack: number[];
}

export interface AppState {
  activeId: string;
  theme: ThemeId;
  soundEnabled: boolean;
  counters: CounterItem[];
}

const MAX_HISTORY = 25;
const MAX_UNDO = 30;

export function createCounter(name: string, initialValue = 0): CounterItem {
  return {
    id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    value: initialValue,
    step: 1,
    goal: null,
    allowNegative: false,
    totalActions: 0,
    peakValue: initialValue,
    history: [],
    undoStack: [],
  };
}

export function createDefaultState(): AppState {
  const first = createCounter("Compteur principal", 0);
  return {
    activeId: first.id,
    theme: "neon",
    soundEnabled: true,
    counters: [first],
  };
}

function storageKeyFor(userId: string): string {
  return `mon_compteur_pro_v2_${userId}`;
}

export function loadState(userId: string): AppState {
  try {
    const raw = localStorage.getItem(storageKeyFor(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const validThemes: ThemeId[] = ["neon", "aurora", "sunset", "minimal"];
      if (parsed && Array.isArray(parsed.counters) && parsed.counters.length > 0) {
        return {
          activeId: typeof parsed.activeId === "string" ? parsed.activeId : parsed.counters[0].id,
          theme: parsed.theme && validThemes.includes(parsed.theme) ? parsed.theme : "neon",
          soundEnabled: parsed.soundEnabled !== false,
          counters: parsed.counters,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return createDefaultState();
}

export function saveState(userId: string, state: AppState): void {
  try {
    localStorage.setItem(storageKeyFor(userId), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getActiveCounter(state: AppState): CounterItem {
  return state.counters.find((c) => c.id === state.activeId) ?? state.counters[0];
}

export function applyDelta(
  counter: CounterItem,
  delta: number,
  label: string,
  timeStr: string
): { changed: boolean; actualDelta: number; goalJustReached: boolean } {
  const prev = counter.value;
  let next = prev + delta;
  if (!counter.allowNegative && next < 0) {
    next = 0;
  }
  if (next === prev) {
    return { changed: false, actualDelta: 0, goalJustReached: false };
  }

  const actualDelta = next - prev;
  counter.undoStack.push(prev);
  if (counter.undoStack.length > MAX_UNDO) counter.undoStack.shift();

  counter.value = next;
  counter.totalActions += 1;
  if (next > counter.peakValue) counter.peakValue = next;

  counter.history.unshift({ label, delta: actualDelta, result: next, time: timeStr });
  if (counter.history.length > MAX_HISTORY) counter.history.pop();

  const goalJustReached = Boolean(counter.goal && prev < counter.goal && next >= counter.goal);
  return { changed: true, actualDelta, goalJustReached };
}

export function undoCounter(counter: CounterItem, timeStr: string): number | null {
  if (counter.undoStack.length === 0) return null;
  const prev = counter.undoStack.pop()!;
  const delta = prev - counter.value;
  counter.value = prev;
  counter.history.unshift({ label: "Annulation", delta, result: prev, time: timeStr });
  if (counter.history.length > MAX_HISTORY) counter.history.pop();
  return delta;
}
