import React, { useEffect, useRef, useState } from "react";
import { LuTrash2, LuCheck } from "react-icons/lu";

export const go = (r: string) => { location.hash = r; };

export function Reveal({ children, className = "", delay = 0 }: any) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.08 });
    io.observe(el); const t = setTimeout(() => setOn(true), 2500);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);
  return <div ref={ref} className={`rv ${on ? "in" : ""} ${className}`} style={{ transitionDelay: delay + "ms" }}>{children}</div>;
}

export const Letters = ({ text, start = 0 }: { text: string; start?: number }) => (
  <span className="letters" aria-label={text}>{[...text].map((c, i) => <span key={i} aria-hidden style={{ animationDelay: start + i * 55 + "ms" }}>{c === " " ? " " : c}</span>)}</span>
);

export const Head = ({ n, title, jp, sub, tone = "p", children }: any) => (
  <header className={`head t-${tone}`}>
    <div className="head-meta"><span>{n}</span><span>{sub}</span></div>
    <h1 style={{ "--len": title.length } as any}><Letters text={title} /></h1>
    <b className="head-jp" lang="ja">{jp}</b>
    {children}
  </header>
);

export const Check = ({ on, onClick, label }: any) => (
  <button className={`check ${on ? "on" : ""}`} onClick={onClick} role="checkbox" aria-checked={on} aria-label={label}><LuCheck /></button>
);

/* confirmação em dois toques (o navegador do artifact bloqueia confirm()) */
export function Del({ onYes, label = "Excluir" }: { onYes: () => void; label?: string }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (ask) { const t = setTimeout(() => setAsk(false), 3500); return () => clearTimeout(t); } }, [ask]);
  return <button className={`del ${ask ? "ask" : ""}`} aria-label={label} onClick={() => (ask ? onYes() : setAsk(true))}>{ask ? "Confirmar?" : <LuTrash2 />}</button>;
}

export const Bar = ({ v }: { v: number }) => <div className="bar"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, v))})` }} /></div>;
export const Empty = ({ jp, children }: any) => <div className="empty"><b lang="ja">{jp}</b><p>{children}</p></div>;

/* contador animado (respeita "sem animações") */
export function Count({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (document.documentElement.classList.contains("still")) { setV(to); return; }
    let f = 0; const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / 1100); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) f = requestAnimationFrame(tick); };
    f = requestAnimationFrame(tick); return () => cancelAnimationFrame(f);
  }, [to]);
  return <>{v}{suffix}</>;
}

/* camada global: brilho do cursor, corte de lâmina ao clicar e barra de progresso (sem partículas) */
export function FX({ on }: { on: boolean }) {
  const glow = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let q = 0;
    const move = (e: PointerEvent) => { if (!q) q = requestAnimationFrame(() => { q = 0; if (glow.current) glow.current.style.transform = `translate(${e.clientX - 260}px,${e.clientY - 260}px)`; }); };
    const cut = (e: PointerEvent) => { if (!on || (e.target as HTMLElement)?.closest?.("input,textarea,select")) return; const d = document.createElement("i"); d.className = "cut"; d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px"; document.body.appendChild(d); setTimeout(() => d.remove(), 520); };
    const scroll = () => { const m = document.documentElement.scrollHeight - innerHeight; if (bar.current) bar.current.style.transform = `scaleX(${m > 0 ? scrollY / m : 0})`; };
    addEventListener("pointermove", move); addEventListener("pointerdown", cut); addEventListener("scroll", scroll, { passive: true }); scroll();
    return () => { cancelAnimationFrame(q); removeEventListener("pointermove", move); removeEventListener("pointerdown", cut); removeEventListener("scroll", scroll); };
  }, [on]);
  return <><div className="topbar" ref={bar} aria-hidden /><div className="cursor-glow" ref={glow} aria-hidden /></>;
}
