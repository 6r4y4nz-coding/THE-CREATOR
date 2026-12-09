import React, { useState } from "react";
import { LuPlus, LuSearch, LuPin, LuArrowLeft } from "react-icons/lu";
import { useStore, set, uid, key, addDays, ratio, streak, dueOn, replaceAll, reset, Note, Project } from "./store";
import { Head, Del, Bar, Empty, Reveal, Count } from "./ui";
import red from "../img/red.webp";

export function Notes() {
  const { state: s, sync } = useStore();
  const [q, setQ] = useState(""); const [cat, setCat] = useState("Todas"); const [id, setId] = useState<string | null>(null); const [nc, setNc] = useState("");
  const list = s.notes.filter((n) => (cat === "Todas" || n.cat === cat) && (n.title + " " + n.body).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated);
  const note = s.notes.find((n) => n.id === id);
  const patch = (p: Partial<Note>) => set("notes", (a) => a.map((n) => n.id === id ? { ...n, ...p, updated: Date.now() } : n));
  const create = () => { const n: Note = { id: uid(), title: "", body: "", cat: cat === "Todas" ? s.settings.cats[0] : cat, pinned: false, updated: Date.now() }; set("notes", (a) => [n, ...a]); setQ(""); setId(n.id); };
  const addCat = (e: any) => { e.preventDefault(); const v = nc.trim(); if (!v || s.settings.cats.includes(v) || v === "Todas") return; set("settings", (x) => ({ ...x, cats: [...x.cats, v] })); setCat(v); setNc(""); };
  const words = note ? note.body.trim().split(/\s+/).filter(Boolean).length : 0;
  return (
    <div className="page">
      <Head n="05" title="NOTAS" jp="知" sub="Diário de conhecimento" tone="p" />
      <section className={`journal ${note ? "open" : ""}`}>
        <aside>
          <button className="btn solid" onClick={create}><LuPlus /> Nova nota</button>
          <label className="search"><LuSearch /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" aria-label="Buscar notas" /></label>
          <div className="chips">{["Todas", ...s.settings.cats].map((c) => <button key={c} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}</div>
          <form onSubmit={addCat} className="line"><input value={nc} onChange={(e) => setNc(e.target.value)} placeholder="Nova categoria" maxLength={24} aria-label="Nova categoria" /><button aria-label="Criar categoria"><LuPlus /></button></form>
          <ul>{list.map((n) => (
            <li key={n.id}><button className={n.id === id ? "on" : ""} onClick={() => setId(n.id)}>
              <small>{n.pinned && <LuPin />} {n.cat} · {new Date(n.updated).toLocaleDateString("pt-BR")}</small><strong>{n.title || "Sem título"}</strong><p>{n.body.slice(0, 90)}</p>
            </button></li>
          ))}</ul>
          {!list.length && <p className="hint">{s.notes.length ? "Nada encontrado." : "Seu diário está em branco."}</p>}
        </aside>
        <article>
          {!note ? <Empty jp="書">Escolha uma nota ou comece uma nova.</Empty> : <>
            <div className="tools">
              <button className="icon back" onClick={() => setId(null)} aria-label="Voltar"><LuArrowLeft /></button>
              <select value={note.cat} onChange={(e) => patch({ cat: e.target.value })} aria-label="Categoria">{[...new Set([...s.settings.cats, note.cat])].map((c) => <option key={c}>{c}</option>)}</select>
              <button className={`icon ${note.pinned ? "on" : ""}`} onClick={() => patch({ pinned: !note.pinned })} aria-label="Fixar nota" aria-pressed={note.pinned}><LuPin /></button>
              <Del onYes={() => { set("notes", (a) => a.filter((n) => n.id !== id)); setId(null); }} />
            </div>
            <input className="title" value={note.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Título" aria-label="Título" maxLength={120} />
            <textarea className="body" value={note.body} onChange={(e) => patch({ body: e.target.value })} placeholder="Escreva sem pressa." aria-label="Texto da nota" maxLength={60000} />
            <footer>{words} palavra(s) · salvo automaticamente {sync === "nuvem" ? "na sua conta" : "neste navegador"}</footer>
          </>}
        </article>
      </section>
    </div>
  );
}

const ST = ["Ideia", "Em andamento", "Pausado", "Concluído"];
const blankP = (): Project => ({ id: "", title: "", desc: "", status: ST[0], progress: 0, start: key(), due: "", notes: "" });
const fmt = (k: string) => k ? k.split("-").reverse().join("/") : "sem data";

export function Projects() {
  const { state: s } = useStore();
  const [f, setF] = useState("Todos"); const [id, setId] = useState<string | null>(null);
  const p = s.projects.find((x) => x.id === id);
  const patch = (v: Partial<Project>) => set("projects", (a) => a.map((x) => x.id === id ? { ...x, ...v } : x));
  const create = () => { const n = { ...blankP(), id: uid() }; set("projects", (a) => [n, ...a]); setId(n.id); setF("Todos"); scrollTo({ top: 0, behavior: "smooth" }); };
  const list = s.projects.filter((x) => f === "Todos" || x.status === f);
  if (p) return (
    <div className="page project-edit">
      <button className="btn" onClick={() => setId(null)}><LuArrowLeft /> Todos os projetos</button>
      <input className="title" value={p.title} onChange={(e) => patch({ title: e.target.value })} placeholder="NOME DO PROJETO" aria-label="Título do projeto" maxLength={60} autoFocus />
      <textarea rows={3} value={p.desc} onChange={(e) => patch({ desc: e.target.value })} placeholder="Descrição: o que é e por que existe." aria-label="Descrição" />
      <div className="grid4">
        <label>Status<select value={p.status} onChange={(e) => patch({ status: e.target.value, progress: e.target.value === ST[3] ? 100 : p.progress })}>{ST.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Início<input type="date" value={p.start} onChange={(e) => patch({ start: e.target.value })} /></label>
        <label>Prazo<input type="date" value={p.due} onChange={(e) => patch({ due: e.target.value })} /></label>
        <label>Progresso: {p.progress}%<input type="range" min={0} max={100} step={5} value={p.progress} onChange={(e) => patch({ progress: +e.target.value })} /></label>
      </div>
      <Bar v={p.progress / 100} />
      <label>Notas<textarea rows={10} value={p.notes} onChange={(e) => patch({ notes: e.target.value })} placeholder="Próximos passos, aprendizados, links." /></label>
      <div className="actions"><span className="hint">Salvo automaticamente.</span><Del onYes={() => { set("projects", (a) => a.filter((x) => x.id !== id)); setId(null); }} /></div>
    </div>
  );
  return (
    <div className="page">
      <Head n="06" title="PROJETOS" jp="創" sub="Negócios, ideias e experimentos" tone="r" />
      <figure className="band"><img src={red} alt="Silhueta vermelha de Zoro com uma espada na boca e duas lâminas abertas" /><figcaption><span>NADA SE CRIA</span><span>SEM CORTAR O EXCESSO.</span></figcaption></figure>
      <div className="toolbar"><div className="chips">{["Todos", ...ST].map((x) => <button key={x} aria-pressed={x === f} onClick={() => setF(x)}>{x}</button>)}</div><button className="btn solid" onClick={create}><LuPlus /> Novo projeto</button></div>
      {!list.length && <Empty jp="創">{s.projects.length ? "Nenhum projeto com esse status." : "O primeiro projeto começa com um nome."}</Empty>}
      <div className="projects">{list.map((x, i) => (
        <Reveal key={x.id}><button className="project" onClick={() => { setId(x.id); scrollTo(0, 0); }}>
          <span className="num">{String(i + 1).padStart(2, "0")}</span>
          <div><small data-s={ST.indexOf(x.status)}>{x.status}</small><h2>{x.title || "SEM NOME"}</h2><p>{x.desc}</p></div>
          <div className="meta"><strong>{x.progress}%</strong><Bar v={x.progress / 100} /><span>{fmt(x.start)} → {fmt(x.due)}</span></div>
        </button></Reveal>
      ))}</div>
    </div>
  );
}

export function Insights() {
  const { state: s } = useStore();
  const now = new Date();
  const first = new Date(); first.setDate(first.getDate() - 83 - ((now.getDay() + 1) % 7));
  const heat: Date[] = []; for (let d = addDays(now, -(11 * 7 + now.getDay())); key(d) <= key(now); d = addDays(d, 1)) heat.push(d);
  const last = (n: number) => Array.from({ length: n }, (_, i) => addDays(now, i - n + 1));
  const rs = last(30).map((d) => ratio(s, d)).filter((x): x is number => x !== null);
  const avg = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0;
  const checks = Object.values(s.log).reduce((a, d) => a + d.done.length, 0);
  const tdone = s.tasks.filter((t) => t.done).length;
  const perDay = last(14).map((d) => ({ d, n: s.tasks.filter((t) => t.doneOn === key(d)).length }));
  const max = Math.max(1, ...perDay.map((x) => x.n));
  const sleep = last(14).map((d) => ({ d, h: s.log[key(d)]?.sleep }));
  const sl = sleep.filter((x) => x.h !== undefined);
  const rates = s.habits.map((h) => {
    const due = last(30).filter((d) => dueOn([h], d).length);
    const ok = due.filter((d) => s.log[key(d)]?.done.includes(h.id)).length;
    return { h, ok, n: due.length, r: due.length ? ok / due.length : 0 };
  }).sort((a, b) => b.r - a.r);
  return (
    <div className="page">
      <Head n="07" title="EVOLUÇÃO" jp="強さ" sub="Somente o que você realmente fez" tone="g" />
      <section className="stats">
        <div><strong><Count to={Math.round(avg * 100)} /><i>%</i></strong><span>consistência média ({rs.length} dia(s) registrados, até 30)</span></div>
        <div><strong><Count to={streak(s)} /></strong><span>sequência de dias completos</span></div>
        <div><strong><Count to={checks} /></strong><span>práticas concluídas no total</span></div>
        <div><strong><Count to={tdone} /></strong><span>tarefas concluídas</span></div>
      </section>
      {!checks && !tdone && !sl.length && <Empty jp="始">Os gráficos ganham forma conforme você marca práticas, tarefas e sono.</Empty>}
      <section className="chart"><h2>12 SEMANAS</h2>
        <div className="heat">{heat.map((d) => { const r = ratio(s, d); return <i key={key(d)} data-l={r === null ? "n" : r === 0 ? 0 : r < 0.5 ? 1 : r < 1 ? 2 : 3} title={`${d.toLocaleDateString("pt-BR")}: ${r === null ? "sem práticas" : Math.round(r * 100) + "%"}`} />; })}</div>
        <p className="legend">Cinza: nada · roxo: parcial · verde: dia completo</p>
      </section>
      <section className="chart"><h2>PRÁTICAS / 30 DIAS</h2>
        {rates.map((x) => <Reveal key={x.h.id} className="rate"><span>{x.h.name}</span><Bar v={x.r} /><b>{x.ok}/{x.n}</b></Reveal>)}
      </section>
      <section className="duo">
        <div className="chart"><h2>TAREFAS / 14 DIAS</h2>
          <div className="cols14">{perDay.map((x) => <figure key={key(x.d)}><b>{x.n || ""}</b><i style={{ height: (x.n / max) * 100 + "%" }} /><figcaption>{x.d.getDate()}</figcaption></figure>)}</div>
        </div>
        <div className="chart"><h2>SONO / 14 DIAS</h2>
          <div className="cols14 sl">{sleep.map((x) => <figure key={key(x.d)}><b>{x.h ?? ""}</b><i style={{ height: ((x.h || 0) / 16) * 100 + "%" }} /><figcaption>{x.d.getDate()}</figcaption></figure>)}</div>
          <p className="legend">{sl.length ? `Média de ${(sl.reduce((a, b) => a + b.h!, 0) / sl.length).toFixed(1).replace(".", ",")} h em ${sl.length} noite(s).` : "Registre o sono na tela Hoje."}</p>
        </div>
      </section>
    </div>
  );
}

export function Settings() {
  const { state: s, sync } = useStore();
  const [io, setIo] = useState(""); const [msg, setMsg] = useState("");
  const up = (v: object) => set("settings", (x) => ({ ...x, ...v }));
  const exp = async () => { const t = JSON.stringify(s); setIo(t); try { await navigator.clipboard.writeText(t); setMsg("Backup copiado."); } catch { setMsg("Selecione o texto abaixo e copie."); } };
  const imp = () => {
    try {
      const d = JSON.parse(io);
      if (!Array.isArray(d.habits) || !Array.isArray(d.notes) || !d.settings || typeof d.log !== "object") throw 0;
      replaceAll({ ...d, settings: { ...s.settings, ...d.settings } }); setMsg("Backup restaurado."); setIo("");
    } catch { setMsg("Esse texto não é um backup válido do THE CREATOR."); }
  };
  return (
    <div className="page settings">
      <Head n="08" title="AJUSTES" jp="調" sub="Seu ambiente, suas regras" tone="p" />
      <section><h2>IDENTIDADE</h2>
        <label>Nome<input value={s.settings.name} onChange={(e) => up({ name: e.target.value })} maxLength={30} /></label>
        <label>Frase da entrada<input value={s.settings.phrase} onChange={(e) => up({ phrase: e.target.value })} maxLength={80} /></label>
        <label>Lembrete diário<textarea rows={3} value={s.settings.mantra} onChange={(e) => up({ mantra: e.target.value })} /></label>
      </section>
      <section><h2>INTERFACE</h2>
        <div className="opt"><span>Cor de destaque</span><div className="swatches">{["#9B5CFF", "#A6FF00", "#F02038", "#EAEAEA"].map((c) => <button key={c} style={{ background: c }} aria-label={"Cor " + c} aria-pressed={s.settings.accent === c} onClick={() => up({ accent: c })} />)}</div></div>
        {([["motion", "Animações"], ["grain", "Textura de papel"]] as const).map(([k, t]) => <div className="opt" key={k}><span>{t}</span><button className="switch" role="switch" aria-checked={s.settings[k]} aria-label={t} onClick={() => up({ [k]: !s.settings[k] })}><i /></button></div>)}
      </section>
      <section><h2>DADOS</h2>
        <p className="hint">{sync === "nuvem" ? "Sincronizado de forma privada na sua conta." : sync === "erro" ? "Não foi possível salvar agora. Faça um backup." : "Salvo apenas neste navegador."}</p>
        <div className="actions"><button className="btn solid" onClick={exp}>Exportar backup</button><button className="btn" onClick={imp} disabled={!io.trim()}>Importar texto</button><Del label="Apagar tudo" onYes={() => { reset(); setMsg("Tudo voltou ao início."); }} /></div>
        <textarea rows={5} value={io} onChange={(e) => setIo(e.target.value)} placeholder="Cole aqui um backup para importar." aria-label="Backup" />
        <p className="hint" role="status">{msg || "A lixeira acima apaga todos os dados (pede confirmação)."}</p>
      </section>
    </div>
  );
}
