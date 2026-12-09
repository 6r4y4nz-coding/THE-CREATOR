import React, { useEffect, useState } from "react";
import { LuPlus, LuPencil, LuArrowUpRight, LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { useStore, set, uid, key, addDays, fromKey, dueOn, ratio, streak, Habit } from "./store";
import { Head, Check, Del, Bar, Empty, Reveal, go } from "./ui";
import manga from "../img/manga.webp";

const WD = ["D", "S", "T", "Q", "Q", "S", "S"];
const WDN = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export const toggleHabit = (day: string, id: string) => set("log", (l) => {
  const d = l[day] || { done: [] };
  return { ...l, [day]: { ...d, done: d.done.includes(id) ? d.done.filter((x) => x !== id) : [...d.done, id] } };
});
const patchDay = (day: string, p: object) => set("log", (l) => ({ ...l, [day]: { done: [], ...l[day], ...p } }));

export function useNow() { const [n, setN] = useState(new Date()); useEffect(() => { const t = setInterval(() => setN(new Date()), 1000); return () => clearInterval(t); }, []); return n; }

export function Today() {
  const { state: s } = useStore();
  const now = useNow(); const today = key(now);
  const hr = now.getHours();
  const greet = hr < 5 ? "Boa madrugada" : hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite";
  const due = [...dueOn(s.habits, now)].sort((a, b) => a.time.localeCompare(b.time));
  const day = s.log[today] || { done: [] };
  const tasks = s.tasks.filter((t) => (!t.done && t.date <= today) || t.date === today || t.doneOn === today);
  const total = due.length + tasks.length;
  const got = due.filter((h) => day.done.includes(h.id)).length + tasks.filter((t) => t.done).length;
  const p = total ? got / total : 0;
  const [task, setTask] = useState(""); const [rem, setRem] = useState(""); const [at, setAt] = useState(""); const [note, setNote] = useState(""); const [saved, setSaved] = useState(false);
  const addTask = (e: any) => { e.preventDefault(); if (!task.trim()) return; set("tasks", (t) => [...t, { id: uid(), text: task.trim(), date: today, done: false }]); setTask(""); };
  const addRem = (e: any) => { e.preventDefault(); if (!rem.trim() || !at) return; set("reminders", (r) => [...r, { id: uid(), text: rem.trim(), at, done: false }]); setRem(""); setAt(""); };
  const quick = (e: any) => { e.preventDefault(); if (!note.trim()) return; set("notes", (n) => [{ id: uid(), title: note.trim().slice(0, 48), body: note.trim(), cat: s.settings.cats[0], pinned: false, updated: Date.now() }, ...n]); setNote(""); setSaved(true); setTimeout(() => setSaved(false), 2500); };
  const rems = [...s.reminders].sort((a, b) => Number(a.done) - Number(b.done) || a.at.localeCompare(b.at));
  const week = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6));

  return (
    <div className="page">
      <section className="command">
        <div>
          <span className="label">03 / CENTRO DE COMANDO</span>
          <h1>{greet},<br /><em>{s.settings.name}.</em></h1>
          <p className="date">{now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <div className="clock">{now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}<small>{String(now.getSeconds()).padStart(2, "0")}</small></div>
        <div className="progress">
          <strong>{Math.round(p * 100)}<i>%</i></strong>
          <Bar v={p} /><span>{got} de {total} concluídos · sequência de {streak(s)} dia(s)</span>
        </div>
      </section>

      <blockquote className="mantra"><b lang="ja">今</b>{s.settings.mantra}</blockquote>

      <section className="cols">
        <div className="col wide">
          <h2>PRÁTICAS <button className="link" onClick={() => go("rotina")}>editar <LuArrowUpRight /></button></h2>
          {!due.length && <Empty jp="道">Nenhuma prática para hoje. Crie uma em Rotina.</Empty>}
          {due.map((h) => { const on = day.done.includes(h.id); return (
            <div className={`row ${on ? "done" : ""}`} key={h.id}><time>{h.time}</time><span>{h.name}</span><Check on={on} label={h.name} onClick={() => toggleHabit(today, h.id)} /></div>
          ); })}
          <h2>TAREFAS</h2>
          <form onSubmit={addTask} className="line"><input value={task} onChange={(e) => setTask(e.target.value)} placeholder="O que precisa ser feito?" maxLength={200} aria-label="Nova tarefa" /><button aria-label="Adicionar tarefa"><LuPlus /></button></form>
          {!tasks.length && <p className="hint">Nenhuma tarefa ainda.</p>}
          {tasks.map((t) => (
            <div className={`row ${t.done ? "done" : ""}`} key={t.id}>
              <Check on={t.done} label={t.text} onClick={() => set("tasks", (a) => a.map((x) => x.id === t.id ? { ...x, done: !x.done, doneOn: x.done ? undefined : today } : x))} />
              <span>{t.text}{t.date < today && !t.done && <em className="late">pendente</em>}</span>
              <Del onYes={() => set("tasks", (a) => a.filter((x) => x.id !== t.id))} />
            </div>
          ))}
        </div>
        <div className="col">
          <h2>SONO</h2>
          <div className="sleep">
            <input type="number" min={0} max={16} step={0.5} inputMode="decimal" value={day.sleep ?? ""} placeholder="0" aria-label="Horas dormidas na última noite"
              onChange={(e) => patchDay(today, { sleep: e.target.value === "" ? undefined : Math.min(16, Math.max(0, +e.target.value)) })} />
            <span>horas dormidas<br />na última noite</span>
          </div>
          <h2>FOCO DO DIA</h2>
          <textarea className="focus" rows={2} value={day.focus || ""} onChange={(e) => patchDay(today, { focus: e.target.value })} placeholder="Uma coisa que importa hoje." aria-label="Foco do dia" />
          <h2>ANOTAÇÃO RÁPIDA</h2>
          <form onSubmit={quick}><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Capture o pensamento antes que ele passe." aria-label="Anotação rápida" /><button className="btn">{saved ? "Salvo em Notas ✓" : "Guardar"}</button></form>
          <h2>LEMBRETES</h2>
          <form onSubmit={addRem} className="rem-form">
            <input value={rem} onChange={(e) => setRem(e.target.value)} placeholder="Lembrar de..." aria-label="Texto do lembrete" />
            <div className="line"><input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} aria-label="Data e hora" /><button aria-label="Adicionar lembrete"><LuPlus /></button></div>
          </form>
          <p className="hint">Os avisos aparecem enquanto o site estiver aberto.</p>
          {rems.map((r) => (
            <div className={`row ${r.done ? "done" : ""} ${!r.done && new Date(r.at) <= now ? "alert" : ""}`} key={r.id}>
              <Check on={r.done} label={r.text} onClick={() => set("reminders", (a) => a.map((x) => x.id === r.id ? { ...x, done: !x.done } : x))} />
              <span>{r.text}<small>{new Date(r.at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</small></span>
              <Del onYes={() => set("reminders", (a) => a.filter((x) => x.id !== r.id))} />
            </div>
          ))}
        </div>
      </section>

      <section className="week">
        <h2>CONSISTÊNCIA / 7 DIAS</h2>
        <div>{week.map((d) => { const r = ratio(s, d); return (
          <figure key={key(d)}><div><i style={{ height: (r ?? 0) * 100 + "%" }} /></div><b>{r === null ? "—" : Math.round(r * 100) + "%"}</b><figcaption>{WDN[d.getDay()].slice(0, 3)}</figcaption></figure>
        ); })}</div>
      </section>
    </div>
  );
}

const blank = (): Habit => ({ id: "", name: "", time: "07:00", days: [0, 1, 2, 3, 4, 5, 6], created: key() });

export function Routine() {
  const { state: s } = useStore();
  const [form, setForm] = useState<Habit>(blank());
  const [sel, setSel] = useState(key());
  const date = fromKey(sel);
  const list = [...dueOn(s.habits, date)].sort((a, b) => a.time.localeCompare(b.time));
  const done = s.log[sel]?.done || [];
  const save = (e: any) => {
    e.preventDefault(); if (!form.name.trim() || !form.days.length) return;
    const h = { ...form, name: form.name.trim() };
    set("habits", (a) => h.id ? a.map((x) => x.id === h.id ? h : x) : [...a, { ...h, id: uid(), created: key() }]);
    setForm(blank());
  };
  const period = (t: string) => t < "12:00" ? "MANHÃ" : t < "18:00" ? "TARDE" : "NOITE";
  const month = Array.from({ length: 28 }, (_, i) => addDays(new Date(), i - 27));
  return (
    <div className="page">
      <Head n="04" title="ROTINA" jp="道" sub="Disciplina é o caminho repetido" tone="g" />
      <section className="split">
        <figure className="panel"><img src={manga} alt="Página colorida de mangá com Zoro desferindo um corte" /><figcaption lang="ja">剣</figcaption></figure>
        <div>
          <div className="daynav">
            <button aria-label="Dia anterior" onClick={() => setSel(key(addDays(date, -1)))}><LuChevronLeft /></button>
            <h2>{sel === key() ? "HOJE" : date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).toUpperCase()}<small>{WDN[date.getDay()]}</small></h2>
            <button aria-label="Próximo dia" disabled={sel >= key()} onClick={() => setSel(key(addDays(date, 1)))}><LuChevronRight /></button>
          </div>
          <Bar v={ratio(s, date) ?? 0} />
          {!list.length && <Empty jp="無">Nada programado para este dia.</Empty>}
          <ol className="timeline">
            {list.map((h, i) => { const on = done.includes(h.id); return (
              <li key={h.id} className={on ? "done" : ""}>
                {(i === 0 || period(list[i - 1].time) !== period(h.time)) && <em>{period(h.time)}</em>}
                <div className="row"><time>{h.time}</time><span>{h.name}</span>
                  <button className="icon" aria-label={"Editar " + h.name} onClick={() => { setForm(h); document.getElementById("habit-form")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}><LuPencil /></button>
                  <Check on={on} label={h.name} onClick={() => toggleHabit(sel, h.id)} /></div>
              </li>
            ); })}
          </ol>
          <form id="habit-form" className="editor" onSubmit={save}>
            <h3>{form.id ? "EDITAR PRÁTICA" : "NOVA PRÁTICA"}</h3>
            <div className="line"><input type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} aria-label="Horário" /><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Meditação" maxLength={60} aria-label="Nome da prática" /></div>
            <div className="days">{WD.map((d, i) => <button type="button" key={i} aria-label={WDN[i]} aria-pressed={form.days.includes(i)} onClick={() => setForm({ ...form, days: form.days.includes(i) ? form.days.filter((x) => x !== i) : [...form.days, i] })}>{d}</button>)}</div>
            <div className="actions"><button className="btn solid">{form.id ? "Salvar" : "Criar prática"}</button>
              {form.id && <><button type="button" className="btn" onClick={() => setForm(blank())}>Cancelar</button><Del onYes={() => { set("habits", (a) => a.filter((x) => x.id !== form.id)); setForm(blank()); }} /></>}</div>
          </form>
        </div>
      </section>
      <section className="matrix">
        <h2>28 DIAS</h2>
        {s.habits.map((h) => (
          <Reveal key={h.id} className="mrow"><span>{h.name}</span><div>{month.map((d) => { const k = key(d); const off = !h.days.includes(d.getDay()) || k < h.created; const on = s.log[k]?.done.includes(h.id);
            return <button key={k} disabled={!h.days.includes(d.getDay())} className={on ? "on" : off ? "off" : ""} title={d.toLocaleDateString("pt-BR")} aria-label={`${h.name} ${d.toLocaleDateString("pt-BR")}`} aria-pressed={!!on}
              onClick={() => { if (k < h.created) set("habits", (a) => a.map((x) => x.id === h.id ? { ...x, created: k } : x)); toggleHabit(k, h.id); }} />; })}</div></Reveal>
        ))}
        <p className="hint">Toque em um quadrado para corrigir um dia passado.</p>
      </section>
    </div>
  );
}
