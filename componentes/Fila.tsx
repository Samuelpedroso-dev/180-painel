"use client";
import { t } from "@/lib/idioma";
import { memo, useMemo, useRef } from "react";
import { CORES, PADRAO, data, simular, type Nota, type Regras } from "@/lib/regras";
import { FAIXAS } from "@/lib/panorama"; import { gsap, ScrollTrigger, useGSAP } from "./gsap"; import Titulo from "./Titulo"; import Numero from "./Numero";
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
function Controle({ id, nome, valor, min, max, base, unidade, muda }: { id: string; nome: string; valor: number; min: number; max: number; base: number; unidade: string; muda: (v: number) => void }) {
  return <div className="controle"><label htmlFor={id}>{nome}</label><output htmlFor={id}>{valor}<small>{unidade}</small></output>
    <input id={id} type="range" min={min} max={max} value={valor} onChange={e => muda(Number(e.target.value))} style={{ ["--v" as string]: (valor - min) / (max - min), ["--b" as string]: (base - min) / (max - min) }} /></div>;
}
export default memo(Fila);
function Fila({ notas, regras, r, setR, aplicar, hoje, calmo, abrir }: { notas: Nota[]; regras: Regras; r: Regras; setR: (r: Regras) => void; aplicar?: () => void; hoje: number; calmo: boolean; abrir: (n: string) => void }) {
  const raiz = useRef<HTMLElement>(null);
  const s = useMemo(() => simular(notas, hoje, r), [notas, hoje, r]), igual = r.maximo === regras.maximo && r.repetir === regras.repetir && r.inicio === regras.inicio;
  const fornecedor = useMemo(() => new Map(notas.map(n => [n.numero, n])), [notas]), ultimo = s.dias[s.dias.length - 1], presas = useMemo(() => notas.filter(n => n.semPdf && !n.retornada && !n.conferir && hoje - n.emissao > r.inicio && hoje - n.emissao <= r.prazo).length, [notas, hoje, r]);
  useGSAP(() => { if (calmo) return; gsap.from(".mesa", { clipPath: "inset(0 0 100% 0)", duration: 1.2, ease: "expo.inOut", clearProps: "clipPath", scrollTrigger: { trigger: ".mesa", start: "top 82%" } }); gsap.from(".controle", { x: -50, opacity: 0, duration: 1, ease: "expo.out", stagger: .09, delay: .35, scrollTrigger: { trigger: ".mesa", start: "top 82%" } }); gsap.from(".dia>:not(.blocos)", { y: 18, opacity: 0, duration: .7, ease: "expo.out", stagger: .012, scrollTrigger: { trigger: ".dias", start: "top 88%" } }); }, { scope: raiz, dependencies: [calmo] });
  const desenho = s.dias.map(d => d.envios.map(e => e.numero).join()).join("|"), chegou = useRef(false), quedas = useRef(new WeakMap<HTMLElement, Animation>());
  useGSAP(() => { if (calmo) return; // Animação do navegador, porque aqui podem cair centenas de blocos a cada passo do controle
    const cai = (d: number) => { const b = raiz.current!.querySelectorAll<HTMLElement>(".blocos button"); b.forEach((e, i) => { e.style.opacity = ""; quedas.current.get(e)?.cancel(); quedas.current.set(e, e.animate([{ transform: "translateY(-46px) scaleY(.3)", opacity: 0, transformOrigin: "50% 100%" }, { transform: "none", opacity: 1, transformOrigin: "50% 100%" }], { duration: 600, delay: (i / b.length) * d * 1000, easing: "cubic-bezier(.3,1.45,.55,1)", fill: "backwards" })); }); };
    if (chegou.current) { cai(.35); return; } gsap.set(".blocos button", { opacity: 0 }); ScrollTrigger.create({ trigger: ".dias", start: "top 88%", once: true, onEnter: () => { chegou.current = true; cai(.9); } }); }, { scope: raiz, dependencies: [desenho, calmo] });
  const alto = Math.max(1, ...s.dias.map(d => d.envios.length));
  return <section id="fila" className="fila malha" ref={raiz}><div className="corpo">
    <Titulo calmo={calmo}>{t("O limite dá conta?")}</Titulo>
    <div className="mesa">
      <div className="controles">
        <Controle id="maximo" nome={t("Cobranças por dia")} unidade={t(" emails")} valor={r.maximo} base={regras.maximo} min={1} max={Math.max(100, regras.maximo)} muda={v => setR({ ...r, maximo: v })} />
        <Controle id="repetir" nome={t("Repetir a cada")} unidade={t(" dias úteis")} valor={r.repetir} base={regras.repetir} min={1} max={Math.max(10, regras.repetir)} muda={v => setR({ ...r, repetir: v })} />
        <Controle id="inicio" nome={t("Cobrar quando passar de")} unidade={t(" dias")} valor={r.inicio} base={regras.inicio} min={Math.min(40, regras.inicio)} max={Math.max(150, regras.inicio)} muda={v => setR({ ...r, inicio: v })} />
        <button className="volta" disabled={igual} onClick={() => setR(regras)}>{t(igual ? "Usando a regra atual" : "Voltar à regra atual")}</button>{aplicar && !igual && <button className="volta" onClick={aplicar}>{t("Aplicar no sistema")}</button>}
      </div>
      <dl className="veredito" aria-live="polite">
        <div className={s.semCobranca.length ? "ruim" : ""}><dt>{t(s.semCobranca.length === 1 ? "vence sem nenhuma cobrança" : "vencem sem nenhuma cobrança")}</dt><dd><Numero valor={s.semCobranca.length} calmo={calmo} /></dd></div>
        <div><dt>{t("todas cobradas ao menos uma vez")}</dt><dd>{presas ? t("falta PDF") : s.todasEm === null ? t("não cabe") : s.todasEm === hoje ? t("hoje") : data(s.todasEm, false)}</dd></div>
        <div><dt>{t("emails em 20 dias úteis")}</dt><dd><Numero valor={s.emails} calmo={calmo} /></dd></div>
        <div><dt>{t("ainda esperando no último dia")}</dt><dd><Numero valor={ultimo.espera} calmo={calmo} /></dd></div>
      </dl>
    </div>
    <div className="dias" role="list" aria-label={t("Próximos 20 dias úteis")} tabIndex={0}>{s.dias.map(d => <div className="dia" role="listitem" key={d.dia}>
      <div className="blocos" style={{ ["--alto" as string]: alto }}>{d.envios.map(e => { const n = fornecedor.get(e.numero)!; return <button key={e.numero} className={e.primeira ? "primeira" : ""} style={{ background: CORES[e.nivel] }} data-idade={d.dia - n.emissao} title={t("Nota {0}, {1}", e.numero, n.fornecedor)} aria-label={t("Nota {0}, {1}", e.numero, n.fornecedor)} onClick={() => abrir(e.numero)} />; })}</div>
      <b>{data(d.dia, false)}</b><span>{t(d.dia === hoje ? "hoje" : SEMANA[new Date(d.dia * 864e5).getUTCDay()])}</span><small>{d.espera ? t("{0} na espera", d.espera) : d.envios.length || !presas ? t("fila zerada") : t("nada a enviar")}</small></div>)}</div>
    <ul className="chave-fila">{FAIXAS.slice(1, 4).map((x, i) => <li key={x}><i style={{ background: CORES[i + 1] }} />{t(x)}</li>)}<li><i className="furo" />{t("Primeira cobrança")}</li></ul>
    {presas > 0 && <p className="nota aviso-pdf"><b>{t(presas === 1 ? "{0} nota para cobrar está sem PDF na pasta." : "{0} notas para cobrar estão sem PDF na pasta.", presas)}</b> {t("Elas só entram nesta fila quando o PDF chegar.")}</p>}
    <p className="nota">{t("Os blocos com furo são primeiras cobranças. A conta supõe que ninguém responde e segue a ordem da fila, primeiro as acima de 160 dias, depois as nunca cobradas. Mexer aqui não muda a planilha.")}</p>
  </div></section>;
}
