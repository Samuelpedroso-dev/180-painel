"use client";
import { t } from "@/lib/idioma";
import { memo, useMemo, useRef, useState } from "react";
import { CORES, reais, type Vista } from "@/lib/regras";
import { gsap, Flip, useGSAP } from "./gsap"; import Titulo from "./Titulo"; import type { Filtro } from "./Painel";
type Ordem = "notas" | "saldo" | "velha"; const ORDENS: [Ordem, string][] = [["notas", "Mais notas"], ["saldo", "Maior saldo"], ["velha", "Mais antiga"]];
export default memo(Fornecedores);
function Fornecedores({ vistas, calmo, mostrar }: { vistas: Vista[]; calmo: boolean; mostrar: (f: Filtro, quem: string) => void }) {
  const [ordem, setOrdem] = useState<Ordem>("notas"), [todos, setTodos] = useState(false), raiz = useRef<HTMLElement>(null), antes = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const lista = useMemo(() => { const m = new Map<string, Vista[]>(); for (const v of vistas) if (v.situacao !== "retornada") m.set(v.fornecedor, [...(m.get(v.fornecedor) ?? []), v]);
    return [...m].map(([nome, l]) => ({ nome, l: [...l].sort((a, b) => b.idade - a.idade), saldo: l.reduce((s, v) => s + v.saldo, 0), velha: Math.max(...l.map(v => v.idade)) })); }, [vistas]);
  const ord = [...lista].sort((a, b) => (ordem === "notas" ? b.l.length - a.l.length : ordem === "saldo" ? b.saldo - a.saldo : b.velha - a.velha) || a.nome.localeCompare(b.nome)), porSaldo = ordem === "saldo", pico = Math.max(1, ...lista.map(f => f.l.length)), picoSaldo = Math.max(1, ...lista.map(f => f.saldo)), tudo = Math.max(1, lista.reduce((s, f) => s + f.saldo, 0));
  const troca = (o: Ordem) => { if (!calmo) antes.current = Flip.getState(raiz.current!.querySelectorAll(".forn")); setOrdem(o); };
  useGSAP(() => { if (antes.current) { Flip.from(antes.current, { duration: .95, ease: "expo.inOut", stagger: .028 }); antes.current = null; } }, { dependencies: [ordem], scope: raiz });
  useGSAP(() => { if (calmo) return; gsap.utils.toArray<HTMLElement>(".forn").forEach(f => { const q = gsap.utils.selector(f); gsap.timeline({ scrollTrigger: { trigger: f, start: "top 92%" } }).from(q(".quem"), { yPercent: 90, opacity: 0, duration: .85, ease: "expo.out" }).from(q(".barra i"), { scaleY: 0, transformOrigin: "50% 100%", duration: .55, ease: "back.out(2)", stagger: { amount: .4 }, clearProps: "transform" }, .08).from(q(".qt,.info"), { x: 40, opacity: 0, duration: .8, ease: "expo.out", stagger: .06 }, .18); }); gsap.fromTo(raiz.current, { clipPath: "inset(0 5% 0 5%)" }, { clipPath: "inset(0 0% 0 0%)", ease: "none", scrollTrigger: { trigger: raiz.current, start: "top bottom", end: "top 25%", scrub: .4 } }); }, { scope: raiz, dependencies: [calmo, vistas], revertOnUpdate: true });
  return <section id="fornecedores" className="escuro malha" ref={raiz}><div className="lado"><span>{t("Fornecedores")}</span></div><div className="corpo">
    <div className="cabeca"><Titulo calmo={calmo}>{t("Quem está devendo")}</Titulo><div className="opcoes" role="group" aria-label={t("Ordenar fornecedores")}>{ORDENS.map(([o, n]) => <button key={o} aria-pressed={ordem === o} onClick={() => troca(o)}>{t(n)}</button>)}</div></div>
    <div className="forns">{(todos ? ord : ord.slice(0, 12)).map(f => <button key={f.nome} className="forn" data-flip-id={f.nome} data-idade={f.velha} data-nota={f.nome + "\n" + reais(f.saldo) + "\n" + f.l.length + " " + t(f.l.length === 1 ? "nota" : "notas")} onClick={() => mostrar("todas", f.nome)}>
      <span className="quem">{f.nome}</span><span className="barra" style={{ width: (porSaldo ? f.saldo / picoSaldo : f.l.length / pico) * 100 + "%" }}>{f.l.map(v => <i key={v.numero} data-idade={v.idade} data-nota={t("Nota {0}", v.numero) + "\n" + reais(v.saldo) + "\n" + t("{0} dias", v.idade)} style={{ flex: porSaldo ? Math.max(0, v.saldo) + " 1 0" : undefined, background: v.nivel === 0 ? "#6f93ab" : v.nivel === 4 ? "#fff" : CORES[v.nivel] }} />)}</span>
      <span className="qt">{porSaldo ? Math.round((f.saldo / tudo) * 100) + "%" : f.l.length}</span><span className="info"><span>{reais(f.saldo)}{porSaldo && ", " + f.l.length + " " + t(f.l.length === 1 ? "nota" : "notas")}</span><span>{t("mais antiga há {0} dias", f.velha)}</span></span></button>)}</div>
    {ord.length > 12 && <button className="mais" onClick={() => setTodos(!todos)}>{todos ? t("Mostrar só os 12 primeiros") : t("Mostrar todos os {0}", ord.length)}</button>}
    <p className="legenda">{[["#6f93ab", "até 79 dias"], [CORES[1], "80 a 120"], [CORES[2], "121 a 160"], [CORES[3], "161 a 180"], ["#fff", "acima de 180"]].map(([c, x]) => <span key={x}><i style={{ background: c }} />{t(x)}</span>)}</p>
  </div></section>;
}
