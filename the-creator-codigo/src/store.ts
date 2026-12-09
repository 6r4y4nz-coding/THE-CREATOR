/* Camada de dados: localStorage sempre; banco privado do artifact quando disponível.
   Para ligar um backend próprio no futuro, basta trocar connect() e push(). */
import { useSyncExternalStore } from "react";

export type Habit = { id: string; name: string; time: string; days: number[]; created: string };
export type Task = { id: string; text: string; date: string; done: boolean; doneOn?: string };
export type Reminder = { id: string; text: string; at: string; done: boolean };
export type Note = { id: string; title: string; body: string; cat: string; pinned: boolean; updated: number };
export type Project = { id: string; title: string; desc: string; status: string; progress: number; start: string; due: string; notes: string };
export type Day = { done: string[]; sleep?: number; focus?: string };
export type Settings = { name: string; phrase: string; mantra: string; motion: boolean; grain: boolean; accent: string; cats: string[] };
export type State = { habits: Habit[]; log: Record<string, Day>; tasks: Task[]; reminders: Reminder[]; notes: Note[]; projects: Project[]; settings: Settings };

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const key = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const fromKey = (k: string) => new Date(k + "T12:00:00");
const ALL = [0, 1, 2, 3, 4, 5, 6];
const h = (id: string, name: string, time: string): Habit => ({ id, name, time, days: ALL, created: key() });

const initial = (): State => ({
  habits: [h("h-banho", "Banho gelado", "06:30"), h("h-treino", "Treino", "07:00"), h("h-leitura", "Leitura e estudo", "20:00"), h("h-dormir", "Dormir no horário", "22:30")],
  log: {}, tasks: [], reminders: [], notes: [], projects: [],
  settings: { name: "Brayan", phrase: "OBSERVE. CRIE. EVOLUA.", mantra: "Eu não sou a mente. Sou a serenidade infinita, o espaço onde pensamentos, sentimentos e emoções nascem e morrem: o eterno agora.",
    motion: true, grain: true, accent: "#9B5CFF", cats: ["Pensamentos", "Filosofia", "Ideias", "Observações", "Projetos"] },
});

const SLICES = ["habits", "log", "tasks", "reminders", "notes", "projects", "settings"] as const;
const LS = "the-creator:v1";
let state = initial();
let stamps: Record<string, number> = {};
let sync = "local";
let snap = { state, sync };
const subs = new Set<() => void>();
const emit = () => { snap = { state, sync }; subs.forEach((f) => f()); };

try {
  const raw = JSON.parse(localStorage.getItem(LS) || "null");
  if (raw) { state = { ...state, ...raw.state, settings: { ...state.settings, ...raw.state.settings } }; stamps = raw.stamps || {}; }
} catch { /* armazenamento indisponível */ }

const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify({ state, stamps })); } catch { sync = "erro"; } };

let col: any = null;
const timers: Record<string, any> = {};
const chains: Record<string, Promise<void>> = {};
/* notas vão uma por documento (limite de 256 KB por documento) */
const docsOf = (s: string): [string, any][] => s === "notes"
  ? [["notes", { ids: state.notes.map((n) => n.id) }], ...state.notes.map((n) => ["note_" + n.id, n] as [string, any])]
  : [[s, (state as any)[s]]];
const sent: Record<string, string> = {};

function push(s: string) {
  if (!col) return;
  clearTimeout(timers[s]);
  timers[s] = setTimeout(() => {
    chains[s] = (chains[s] || Promise.resolve()).then(async () => {
      try {
        for (const [id, v] of docsOf(s)) {
          const j = JSON.stringify(v);
          if (sent[id] === j) continue;
          await col.doc(id).set({ u: stamps[s] || Date.now(), v: JSON.parse(j) });
          sent[id] = j;
        }
        if (s === "notes") for (const id of Object.keys(sent)) if (id.startsWith("note_") && !state.notes.some((n) => "note_" + n.id === id)) { await col.doc(id).delete(); delete sent[id]; }
        sync = "nuvem";
      } catch { sync = "erro"; }
      emit();
    });
  }, 700);
}

export function set<K extends keyof State>(k: K, v: State[K] | ((old: State[K]) => State[K])) {
  state = { ...state, [k]: typeof v === "function" ? (v as any)(state[k]) : v };
  stamps[k] = Date.now(); saveLocal(); push(k); emit();
}
export const replaceAll = (next: Partial<State>) => SLICES.forEach((s) => { if (next[s] !== undefined) set(s, next[s] as any); });
export const reset = () => replaceAll(initial());
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => snap);

export async function connect() {
  try {
    const c = (window as any).claude;
    if (!c?.use) return;
    const [db, user] = await Promise.all([c.use("db"), c.use("user")]);
    const id = user && (await user.id());
    if (!db || !id) return;
    const ref = db.collection("data/users/" + id);
    const q = await ref.get();
    const remote: Record<string, any> = {};
    q.docs.forEach((d: any) => { remote[d.id] = d.data(); });
    for (const s of SLICES) {
      const r = remote[s];
      if (!r || (stamps[s] || 0) > r.u) continue;
      let v = r.v;
      if (s === "notes") v = (r.v.ids || []).map((i: string) => remote["note_" + i]?.v).filter(Boolean);
      state = { ...state, [s]: v }; stamps[s] = r.u;
    }
    Object.entries(remote).forEach(([k, r]) => { sent[k] = JSON.stringify(r.v); });
    col = ref; sync = "nuvem"; saveLocal(); emit();
    SLICES.forEach((s) => { if (stamps[s]) push(s); });
  } catch { sync = "local"; emit(); }
}

/* ---------- cálculos (somente dados reais) ---------- */
export const dueOn = (habits: Habit[], d: Date) => habits.filter((x) => x.days.includes(d.getDay()) && x.created <= key(d));
export function ratio(s: State, d: Date): number | null {
  const due = dueOn(s.habits, d); const done = s.log[key(d)]?.done || [];
  if (!due.length) return null;
  return due.filter((x) => done.includes(x.id)).length / due.length;
}
export function streak(s: State) {
  let n = 0; let d = new Date();
  if ((ratio(s, d) ?? 0) < 1) d = addDays(d, -1);
  for (let i = 0; i < 730; i++, d = addDays(d, -1)) { const r = ratio(s, d); if (r === null) { if (!s.habits.length || key(d) < s.habits.map((x) => x.created).sort()[0]) break; continue; } if (r < 1) break; n++; }
  return n;
}
