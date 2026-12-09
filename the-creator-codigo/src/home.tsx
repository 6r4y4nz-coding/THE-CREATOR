import React, { useEffect, useRef } from "react";
import { LuArrowUpRight, LuArrowDown } from "react-icons/lu";
import { useStore, ratio, streak, dueOn, key } from "./store";
import { Reveal, Letters, go, Count } from "./ui";
import face from "../img/face_bw.webp";
import green from "../img/green.webp";
import stand from "../img/stand_bw.webp";
import storm from "../img/storm.webp";

const DOORS = [
  ["hoje", "HOJE", "今", "Comando do dia"], ["rotina", "ROTINA", "道", "Disciplina"],
  ["notas", "NOTAS", "知", "Conhecimento"], ["projetos", "PROJETOS", "創", "Criação"],
];

export function Home() {
  const { state: s } = useStore();
  const hero = useRef<HTMLElement>(null);
  const coord = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = hero.current!; let f = 0, x = 0, y = 0;
    const paint = () => { f = 0; el.style.setProperty("--mx", String(x)); el.style.setProperty("--my", String(y)); el.style.setProperty("--sy", String(Math.min(scrollY, 900))); if (coord.current) coord.current.textContent = `X ${Math.round((x + .5) * 100)} · Y ${Math.round((y + .5) * 100)}`; };
    const q = () => { f ||= requestAnimationFrame(paint); };
    const mm = (e: PointerEvent) => { x = e.clientX / innerWidth - 0.5; y = e.clientY / innerHeight - 0.5; q(); };
    addEventListener("pointermove", mm); addEventListener("scroll", q, { passive: true });
    return () => { removeEventListener("pointermove", mm); removeEventListener("scroll", q); cancelAnimationFrame(f); };
  }, []);
  const due = dueOn(s.habits, new Date());
  const done = due.filter((h) => s.log[key()]?.done.includes(h.id)).length;
  const open = s.tasks.filter((t) => !t.done).length;

  return (
    <>
      <section className="hero" ref={hero}>
        <div className="hero-grid" aria-hidden />
        <div className="hero-stripe" aria-hidden />
        <div className="hero-panel" />
        <h1 className="hero-title">
          <span className="the"><Letters text="THE" start={150} /></span>
          <span className="creator" data-text="CREATOR"><Letters text="CREATOR" start={300} /></span>
        </h1>
        <div className="hero-title alt" aria-hidden><span className="the">&nbsp;</span><span className="creator"><Letters text="CREATOR" start={300} /></span></div>
        <div className="hero-cast">
          <div className="face">
            <img src={face} alt="Roronoa Zoro em close, sorrindo com a espada entre os dentes e o olho brilhando em vermelho" />
            <i className="eye-glow" aria-hidden />
            <svg className="reticle" viewBox="0 0 100 100" aria-hidden><circle className="r1" cx="50" cy="50" r="46" /><circle className="r2" cx="50" cy="50" r="33" /><path d="M50 0v14M50 86v14M0 50h14M86 50h14" /></svg>
          </div>
          <i className="corner tl" /><i className="corner br" />
        </div>
        <div className="scan" aria-hidden />
        <div className="hero-kanji" lang="ja">剣の道</div>
        <div className="hud hud-tl" aria-hidden><b /> SISTEMA ONLINE<span>THE CREATOR // V1.0</span></div>
        <div className="hero-phrase">
          <p>{s.settings.phrase}</p>
          <small>O universo pessoal de {s.settings.name}.</small>
          <button className="btn solid" onClick={() => go("hoje")}>Entrar no dia <LuArrowUpRight /></button>
        </div>
        <div className="hero-side"><span className="coord" ref={coord}>X 50 · Y 50</span><span>VOL. 01</span><span lang="ja">精神 · 強さ</span></div>
        <button className="hero-scroll" onClick={() => document.getElementById("portas")?.scrollIntoView({ behavior: "smooth" })}>ROLE <LuArrowDown /></button>
      </section>

      <div className="marquee" aria-hidden><div>{[0, 1].map((i) => <span key={i}>OBSERVAR ✦ CRIAR ✦ EVOLUIR ✦ <em lang="ja">道</em> ✦ DISCIPLINA ✦ CONSCIÊNCIA ✦ <em lang="ja">剣</em> ✦ </span>)}</div></div>

      <section className="doors" id="portas">
        {DOORS.map(([r, t, jp, d], i) => (
          <Reveal key={r} delay={i * 90}>
            <button className={`door d${i}`} onClick={() => go(r)}>
              <b lang="ja">{jp}</b><span>{d}</span><strong>{t}</strong><LuArrowUpRight />
            </button>
          </Reveal>
        ))}
      </section>

      <section className="storm">
        <Reveal className="wipe"><img src={storm} alt="Zoro cruzando duas espadas diante de montanhas geladas" /></Reveal>
        <div className="storm-copy">
          <h2>A MENTE É<br />O COMEÇO.</h2>
          <p>A criação é a expressão.</p>
        </div>
      </section>

      <section className="pulse">
        <h2>AGORA<span lang="ja">今</span></h2>
        <div><strong><Count to={done} /><i>/{due.length}</i></strong><span>práticas de hoje</span></div>
        <div><strong className="g"><Count to={streak(s)} /></strong><span>dias completos em sequência</span></div>
        <div><strong className="r"><Count to={open} /></strong><span>tarefas abertas</span></div>
        <div><strong><Count to={Math.round((ratio(s, new Date()) ?? 0) * 100)} /><i>%</i></strong><span>do dia concluído</span></div>
      </section>

      <section className="finale">
        <img src={green} alt="Close do olho vermelho de Zoro entre traços verdes, com a lâmina cruzando o rosto" />
        <div className="finale-copy">
          <span className="label">QUEM CONSTRÓI ISTO</span>
          <h2>{s.settings.name.toUpperCase()}</h2>
          <p>Filosofia, consciência, tecnologia e disciplina no mesmo caminho.</p>
          <button className="btn solid" onClick={() => go("sobre")}>Conhecer <LuArrowUpRight /></button>
        </div>
      </section>
    </>
  );
}

const FIELDS = [
  ["精神", "CONSCIÊNCIA", "Observar antes de reagir. A atenção é o primeiro território a conquistar."],
  ["理", "FILOSOFIA", "Metafísica, hermetismo e princípios universais como mapa, nunca como gaiola."],
  ["心", "PSICOLOGIA", "Entender a mente para deixar de ser arrastado por ela."],
  ["技", "TECNOLOGIA", "Inteligência artificial e criação digital: ferramentas que dão forma à ideia."],
  ["商", "EMPREENDER", "Autonomia financeira construída com projetos reais."],
  ["強さ", "DISCIPLINA", "Corpo, hábito e repetição. Evolução é o que se faz também nos dias difíceis."],
];

export function About() {
  const { state: s } = useStore();
  return (
    <div className="about">
      <section className="about-top">
        <div className="about-text">
          <span className="label">02 / QUEM SOU</span>
          <h1><Letters text="EU SOU" /><br /><em><Letters text={s.settings.name.toUpperCase()} start={400} /></em></h1>
          <p className="lead">Crio a minha realidade com ação e consciência.</p>
          <p>Penso por conta própria, estudo o que há por trás das coisas e transformo isso em algo que existe no mundo.</p>
        </div>
        <figure className="about-img"><img src={stand} alt="Zoro de braços cruzados, desenhado em tinta preta" /><figcaption lang="ja">道</figcaption><span className="tag">NOTA 01 · POSTURA</span></figure>
      </section>
      <section className="fields">
        {FIELDS.map(([jp, t, d], i) => (
          <Reveal key={t} className="field"><span>{String(i + 1).padStart(2, "0")}</span><h3>{t}</h3><p>{d}</p><b lang="ja">{jp}</b></Reveal>
        ))}
      </section>
      <section className="creed">
        {["AUTONOMIA", "CONHECIMENTO", "DISCIPLINA", "EVOLUÇÃO"].map((w) => <Reveal key={w}><h2>{w}</h2></Reveal>)}
        <Reveal><blockquote>{s.settings.mantra}</blockquote></Reveal>
      </section>
    </div>
  );
}
