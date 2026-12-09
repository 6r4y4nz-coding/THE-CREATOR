import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { LuMenu, LuX, LuBellRing } from "react-icons/lu";
import { useStore, connect, set } from "./store";
import { Home, About } from "./home";
import { Today, Routine, useNow } from "./daily";
import { Notes, Projects, Insights, Settings } from "./work";
import { FX } from "./ui";

const NAV: [string, string, string, React.FC][] = [
  ["inicio", "Início", "始", Home], ["sobre", "Sobre", "私", About], ["hoje", "Hoje", "今", Today], ["rotina", "Rotina", "道", Routine],
  ["notas", "Notas", "知", Notes], ["projetos", "Projetos", "創", Projects], ["evolucao", "Evolução", "強", Insights], ["ajustes", "Ajustes", "調", Settings],
];
const read = () => NAV.find((n) => n[0] === location.hash.slice(1))?.[0] || "inicio";

function Alerts() {
  const { state: s } = useStore(); const now = useNow();
  const [hidden, setHidden] = useState<string[]>([]);
  const r = s.reminders.find((x) => !x.done && new Date(x.at) <= now && !hidden.includes(x.id));
  if (!r) return null;
  return <div className="toast" role="alert"><LuBellRing /><span>{r.text}</span>
    <button onClick={() => set("reminders", (a) => a.map((x) => x.id === r.id ? { ...x, done: true } : x))}>Feito</button>
    <button onClick={() => setHidden([...hidden, r.id])}>Depois</button></div>;
}

function App() {
  const { state: s } = useStore();
  const [route, setRoute] = useState(read);
  const [menu, setMenu] = useState(false);
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    connect();
    const h = () => { setRoute(read()); setMenu(false); scrollTo(0, 0); };
    addEventListener("hashchange", h); const t = setTimeout(() => setIntro(false), 2300);
    return () => { removeEventListener("hashchange", h); clearTimeout(t); };
  }, []);
  useEffect(() => {
    const r = document.documentElement;
    r.style.setProperty("--accent", s.settings.accent);
    r.classList.toggle("still", !s.settings.motion); r.classList.toggle("grain", s.settings.grain);
  }, [s.settings]);
  const Page = NAV.find((n) => n[0] === route)![3];
  return (
    <>
      {intro && s.settings.motion && <button className="intro" onClick={() => setIntro(false)} aria-label="Pular entrada"><b lang="ja">道</b><i /><span>THE CREATOR</span></button>}
      <nav className={menu ? "open" : ""}>
        <a href="#inicio" className="logo">TC<sup lang="ja">道</sup></a>
        <div className="links">{NAV.slice(1).map(([r, t, jp]) => <a key={r} href={"#" + r} aria-current={r === route ? "page" : undefined}><b lang="ja">{jp}</b>{t}</a>)}</div>
        <button className="burger" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>{menu ? <LuX /> : <LuMenu />}</button>
      </nav>
      <main key={route + (intro ? "i" : "")}><div className="slash" aria-hidden /><Page /></main>
      <footer className="foot"><strong>THE CREATOR</strong><span>OBSERVE · CRIE · EVOLUA</span><span lang="ja">精神の道</span></footer>
      <Alerts />
      <FX on={s.settings.motion} />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
