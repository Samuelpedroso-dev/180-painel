"use client";
import { t } from "@/lib/idioma";
import { useEffect, useMemo, useRef, useState } from "react";
import { data, reais, type Vista } from "@/lib/regras";
import { gsap, SplitText, useGSAP } from "./gsap"; import Reticula from "./Reticula"; import Numero from "./Numero"; import { FILTROS, type Filtro } from "./Painel";
const LEITURAS: { f: Filtro; um: string[]; varios: string[]; rotulo: string; cor: string }[] = [
  { f: "cobrar", um: ["nota", "para", "cobrar"], varios: ["notas", "para", "cobrar"], rotulo: "Prontas para cobrança", cor: "#063553" },
  { f: "logo", um: ["vence", "em até", "30 dias"], varios: ["vencem", "em até", "30 dias"], rotulo: "Perto do limite legal", cor: "#f0443e" },
  { f: "nunca", um: ["nunca", "foi", "cobrada"], varios: ["nunca", "foram", "cobradas"], rotulo: "Sem nenhum contato", cor: "#5fa3dd" },
  { f: "conferir", um: ["parada", "para", "conferir"], varios: ["paradas", "para", "conferir"], rotulo: "Dependem de uma pessoa", cor: "#e2a800" },
];
export default function Abertura({ vistas, calmo, fonte, hoje, mostrar, aoAbrir, viva, pendente }: { viva: { hora: string; sumiu: boolean } | null; pendente: string; vistas: Vista[]; calmo: boolean; fonte: string | null; hoje: number; mostrar: (f: Filtro) => void; aoAbrir: () => void }) {
  const [i, setI] = useState(0), raiz = useRef<HTMLElement>(null), titulo = useRef<HTMLHeadingElement>(null), espera = useRef(0);
  const contas = useMemo(() => LEITURAS.map(l => vistas.filter(FILTROS[l.f].vale)), [vistas]);
  const l = LEITURAS[i], qtd = contas[i].length, linhas = (qtd === 1 ? l.um : l.varios).map(x => t(x)), saldo = contas[i].reduce((s, v) => s + v.saldo, 0);
  const escolhe = (k: number) => { clearTimeout(espera.current); espera.current = window.setTimeout(() => setI(k), 90); };
  useEffect(() => () => clearTimeout(espera.current), []);
  const primeira = useRef(true);
  useGSAP(() => { if (calmo) return; const s = SplitText.create(titulo.current, { type: "chars", aria: "none" }); const d = primeira.current ? 1.5 : 0; gsap.timeline({ delay: d }).from(s.chars, { yPercent: 118, rotate: 8, transformOrigin: "0% 100%", duration: 1, ease: "expo.out", stagger: { each: .02, from: "start" } }).from(s.chars, { fontWeight: 250, duration: 1, ease: "power3.out", stagger: .02 }, .06); primeira.current = false; }, { dependencies: [i, calmo], scope: raiz, revertOnUpdate: true });
  useGSAP(() => { if (calmo) return;
    gsap.from(".leitura", { yPercent: 105, duration: 1.1, ease: "expo.out", stagger: .07, delay: 1.6 }); gsap.from(".resumo>*", { y: 34, opacity: 0, duration: .9, ease: "expo.out", stagger: .09, delay: 1.75 });
    const st = { trigger: raiz.current, start: "top top", end: "bottom top", scrub: .5 }; gsap.to(".numero", { yPercent: 22, scale: .86, rotate: -5, transformOrigin: "30% 60%", ease: "none", scrollTrigger: st }); gsap.to(".tituloh", { xPercent: 16, ease: "none", scrollTrigger: st }); }, { scope: raiz, dependencies: [calmo] });
  return <section id="hoje" className="abertura" ref={raiz}>
    <div className="lado"><span>{data(hoje)}</span></div>
    <div className="palco"><Reticula valor={qtd} cor={l.cor} calmo={calmo} />
      <div className="tituloh"><h1 ref={titulo} key={i + "." + linhas[0]} aria-label={qtd + " " + linhas.join(" ")}>{linhas.map((x, k) => <span className="linha" key={k}>{x}</span>)}</h1></div></div>
    <div className="resumo"><p aria-live="polite"><b><Numero valor={saldo} calmo={calmo} formato={reais} /></b> {t("em aberto nestas notas")}</p>
      <p className="fonte">{viva ? <span className={"vivo" + (viva.sumiu ? " parou" : "")}><i />{viva.sumiu ? t("Perdi o acesso à planilha. Tentando de novo.") : t("Ao vivo, lida às {0}", viva.hora)}</span> : pendente ? <button onClick={aoAbrir}>{t("Continuar ao vivo com {0}", pendente)}</button> : fonte ? t("Lendo {0}", t(fonte)) : <>{t("Dados inventados para demonstração.")} <button onClick={aoAbrir}>{t("Abra a sua planilha")}</button> {t("para ver os números reais. Ela é lida neste navegador e não é enviada a lugar nenhum.")}</>}</p></div>
    <div className="leituras">{LEITURAS.map((x, k) => <button key={x.f} className="leitura" aria-current={k === i ? "true" : undefined} onPointerEnter={e => { if (e.pointerType === "mouse") escolhe(k); }} onFocus={() => escolhe(k)} onClick={() => { if (matchMedia("(hover: none)").matches && k !== i) setI(k); else mostrar(x.f); }}>
      <b style={{ ["--c" as string]: x.cor }}><Numero valor={contas[k].length} calmo={calmo} /></b><span>{t(x.rotulo)}</span></button>)}</div>
  </section>;
}
