"use client";
import { t } from "@/lib/idioma";
import { memo, useMemo, useRef } from "react";
import { NOMES, reais, type Vista } from "@/lib/regras";
import { ScrollTrigger, gsap, useGSAP } from "./gsap";
const FASES = [
  { de: 0, ate: 80, nome: "Dentro do prazo", diz: "Ninguém é cobrado. A nota só é acompanhada.", fundo: "#ffffff", tinta: "#063553" },
  { de: 81, ate: 120, nome: "Primeira cobrança", diz: "O fornecedor recebe o pedido da nota de retorno.", fundo: "#cde6f6", tinta: "#063553" },
  { de: 121, ate: 160, nome: "Cobrança formal", diz: "O tom sobe e pede uma data para a emissão.", fundo: "#0868a2", tinta: "#ffffff" },
  { de: 161, ate: 180, nome: "Urgente", diz: "Passa na frente da fila. O limite legal está perto.", fundo: "#063553", tinta: "#ffffff" },
  { de: 181, ate: 999, nome: "Fora do prazo", diz: "Não cobra mais sozinho. Uma pessoa trata com o fiscal.", fundo: "#d63a2f", tinta: "#ffffff" },
];

export default memo(Prazo);
function Prazo({ vistas, calmo, abrir }: { vistas: Vista[]; calmo: boolean; abrir: (n: string) => void }) {
  const raiz = useRef<HTMLElement>(null), trilho = useRef<HTMLDivElement>(null), janela = useRef<HTMLDivElement>(null);
  const abertas = useMemo(() => vistas.filter(v => v.situacao !== "retornada"), [vistas]);
  // Sem nota vencida a régua acaba logo depois do limite, para não rolar no vazio
  const FIM = abertas.some(v => v.idade > 180) ? 210 : 184;
  const colunas = useMemo(() => { const m = new Map<number, Vista[]>(); for (const v of abertas) { const d = Math.min(FIM, Math.max(0, v.idade)); m.set(d, [...(m.get(d) ?? []), v]); } return [...m].sort((a, b) => a[0] - b[0]); }, [abertas, FIM]);
  const contas = FASES.map(f => abertas.filter(v => v.idade >= f.de && v.idade <= f.ate).length), pico = Math.max(1, ...colunas.map(c => c[1].length));
  useGSAP(() => {
    const s = raiz.current!, tr = trilho.current!, j = janela.current!, q = <T extends Element>(x: string) => s.querySelector<T & HTMLElement>(x)!;
    const cols = gsap.utils.toArray<HTMLElement>(".pilha", s); let fase = -1, antes = -1, onda: gsap.core.Tween | null = null; const rolos = gsap.utils.toArray<HTMLElement>(".rolo", s), ola = q<HTMLElement>(".onda"), solta = gsap.quickTo(".pilha", "skewX", { duration: .5, ease: "power3" });
    const lido = { v: 0 }, assenta = gsap.delayedCall(.12, () => { const o = { v: lido.v }; gsap.to(o, { v: Math.round(lido.v), duration: .35, ease: "power3.out", id: "assenta", onUpdate: () => gira(o.v) }); }).pause();
    const gira = (bruto: number) => { const w = Math.min(1, Math.max(0, (bruto % 1 - .3) / .4)), v = Math.floor(bruto) + w * w * (3 - 2 * w); const u = v % 10, sobe = Math.max(0, u - 9), de = Math.floor(v / 10) % 10 + sobe, ce = Math.floor(v / 100) + (de > 9 ? de - 9 : 0); [ce, de, u].forEach((k, j) => { rolos[j].style.setProperty("--k", String(calmo ? Math.floor(k) : k)); }); rolos[0].classList.toggle("fora", v < 99.5); rolos[1].classList.toggle("fora", v < 9.5); };
    const mostra = (p: number) => { const dia = Math.round(p * FIM); if (calmo) gira(dia); else { gsap.getById("assenta")?.kill(); lido.v = p * FIM; gira(lido.v); assenta.restart(true); } if (dia === antes) return; antes = dia; q("[data-dia]").textContent = String(dia);
      for (const c of cols) { const ja = Number(c.dataset.d) <= dia; if (ja === c.classList.contains("passou")) continue; c.classList.toggle("passou", ja); if (!calmo) { const n = c.children.length, total = Math.min(220, n * 30); [...c.children].forEach((e, i) => { e.getAnimations().forEach(a => { if (!(a instanceof CSSTransition)) a.cancel(); }); if (ja) e.animate([{ transform: "scale(.62)" }, { transform: "translateY(-16px) scale(1.12)" }, { transform: "none" }], { duration: 550, delay: (i / n) * total, easing: "ease-out", fill: "backwards" }); else e.animate([{ transform: "none" }, { transform: "scale(.62)" }], { duration: 350, easing: "cubic-bezier(.2,.8,.3,1)" }); }); } }
      const f = FASES.findIndex(x => dia >= x.de && dia <= x.ate); if (f !== fase) { fase = f; const x = FASES[f]; const pri = antes === 0 && !onda; onda?.progress(1); if (calmo || pri) { s.style.setProperty("--fundo", x.fundo); s.style.setProperty("--tinta", x.tinta); onda = gsap.to({}, { duration: 0 }); } else { ola.style.background = x.fundo; s.style.setProperty("--tinta", x.tinta); const o = { r: 0 }; onda = gsap.to(o, { r: Math.hypot(innerWidth / 2, innerHeight) + 20, duration: .8, ease: "expo.inOut", onUpdate: () => { ola.style.clipPath = `circle(${o.r}px at 50% 100%)`; }, onComplete: () => { s.style.setProperty("--fundo", x.fundo); ola.style.clipPath = "circle(0px at 50% 100%)"; } }); } q("[data-fase]").textContent = t(x.nome); q("[data-diz]").textContent = t(x.diz); q("[data-conta]").textContent = t(contas[f] === 1 ? "{0} nota neste trecho" : "{0} notas neste trecho", contas[f]);
        if (!calmo) gsap.fromTo(s.querySelectorAll("[data-fase],[data-diz]"), { yPercent: 70, rotate: 2.5, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: .85, ease: "expo.out", stagger: .07, overwrite: true, transformOrigin: "0% 100%" }); } };
    // Começa um pouco antes da nota mais nova, para a tela nunca abrir vazia
    const p0 = Math.max(0, Math.min(80, ...colunas.map(c => c[0])) - 8) / FIM, para = () => solta(0); mostra(p0);
    if (calmo) { j.scrollLeft = p0 * (j.scrollWidth - j.clientWidth); const r = () => mostra(j.scrollLeft / Math.max(1, j.scrollWidth - j.clientWidth)); j.addEventListener("scroll", r, { passive: true }); return () => j.removeEventListener("scroll", r); }
    gsap.fromTo(tr, { x: () => -(tr.scrollWidth - innerWidth) * p0 }, { x: () => -(tr.scrollWidth - innerWidth), ease: "none", scrollTrigger: { trigger: s, pin: true, scrub: .6, start: "top top", end: () => "+=" + tr.scrollWidth * .5 * (1 - p0), invalidateOnRefresh: true, onUpdate: g => solta(gsap.utils.clamp(-14, 14, g.getVelocity() / -170)), onLeave: () => solta(0), onLeaveBack: () => solta(0) }, onUpdate: () => mostra(gsap.getProperty(tr, "x") as number / -(tr.scrollWidth - innerWidth)) });
    ScrollTrigger.addEventListener("scrollEnd", para); ScrollTrigger.refresh(); return () => { ScrollTrigger.removeEventListener("scrollEnd", para); onda?.kill(); assenta.kill(); };
  }, { scope: raiz, dependencies: [abertas, calmo, FIM], revertOnUpdate: true });
  return <div id="prazo"><section className={"prazo" + (calmo ? " calmo" : "")} ref={raiz} aria-label={t("Onde cada nota está nos 180 dias")}><div className="onda" aria-hidden="true" />
    <div className="contador"><strong><span className="oculto" data-dia>0</span>{["c", "d", "u"].map(k => <span key={k} className={"rolo" + (k === "u" ? "" : " fora")} aria-hidden="true"><i>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, j) => <b key={j}>{n}</b>)}</i></span>)}</strong><span>{t("dias desde")} <br />{t("a emissão")}</span></div>
    <div className="fase"><h2 data-fase>{t("Dentro do prazo")}</h2><p data-diz /><p data-conta className="conta" /></div>
    <div className="agulha" aria-hidden="true" />
    <div className="janela" ref={janela} tabIndex={calmo ? 0 : -1}><div className="trilho" ref={trilho} style={{ ["--pico" as string]: pico }}>
      <div className="regua">{[0, 81, 121, 161, 180].map(d => <i key={d} style={{ ["--d" as string]: d }}>{d}</i>)}
        {colunas.map(([d, l]) => <div className="pilha" key={d} data-d={d} style={{ ["--d" as string]: d }}>{l.map(v => <button key={v.numero} data-idade={v.idade} data-nota={t("Nota {0}", v.numero) + "\n" + v.fornecedor + "\n" + t("{0} dias", v.idade) + ", " + reais(v.saldo) + "\n" + t(NOMES[v.situacao])} onClick={() => abrir(v.numero)} aria-label={t("Nota {0}, {1}, {2} dias", v.numero, v.fornecedor, v.idade)} />)}</div>)}</div>
    </div></div>
    <p className="dica">{t("Cada bloco é uma nota, na coluna dos dias que ela tem. Cheio, o contador já passou por ela. Passe o mouse para ver e clique para abrir.")}{Math.max(0, ...abertas.map(v => v.idade)) > FIM ? t(" A última coluna junta tudo acima de {0} dias.", FIM) : ""}</p>
  </section></div>;
}
