"use client";
import { t } from "@/lib/idioma";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { CORES, NOMES, data, reais, type Vista } from "@/lib/regras";
import { FILTROS, type Filtro } from "./Painel"; import { gsap, useGSAP } from "./gsap";
type Campo = "numero" | "fornecedor" | "idade" | "restam" | "saldo" | "envios"; const COLS: [Campo, string][] = [["numero", "Nota"], ["fornecedor", "Fornecedor"], ["idade", "Dias"], ["restam", "Limite"], ["saldo", "Saldo"], ["envios", "Cobranças"]];
const limpo = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export default memo(Notas);
function Notas({ vistas, filtro, setFiltro, fornecedor, setFornecedor, abrir, travado, calmo }: { calmo: boolean; vistas: Vista[]; filtro: Filtro; setFiltro: (f: Filtro) => void; fornecedor: string; setFornecedor: (f: string) => void; abrir: (n: string) => void; travado: boolean }) {
  const [busca, setBusca] = useState(""), [campo, setCampo] = useState<Campo>("idade"), [desce, setDesce] = useState(true), [quantas, setQuantas] = useState(25), [copiou, setCopiou] = useState(""), caixa = useRef<HTMLInputElement>(null);
  useEffect(() => { const tecla = (e: KeyboardEvent) => { if (e.key === "/" && !travado && !/INPUT|SELECT|TEXTAREA/.test((e.target as Element).tagName)) { e.preventDefault(); caixa.current?.focus(); } }; addEventListener("keydown", tecla); return () => removeEventListener("keydown", tecla); }, [travado]);
  useEffect(() => setQuantas(25), [filtro, fornecedor, busca]);
  const base = useMemo(() => vistas.filter(v => (!fornecedor || v.fornecedor === fornecedor) && (!busca || limpo(v.numero + " " + v.fornecedor + " " + v.referencia).includes(limpo(busca.trim())))), [vistas, fornecedor, busca]);
  const lista = useMemo(() => { const g = (v: Vista) => (campo === "envios" ? v.envios.length : campo === "numero" ? Number(v.numero) : v[campo]); return base.filter(FILTROS[filtro].vale).sort((a, b) => { const x = g(a), y = g(b), r = typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number); return desce ? -r : r; }); }, [base, filtro, campo, desce]);
  const raiz = useRef<HTMLElement>(null), ordem = lista.slice(0, 25).map(v => v.numero).join();
  useGSAP(() => { if (calmo) return; const st = { trigger: "table", start: "top 95%", once: true }; if (!raiz.current!.querySelector("table")) return; gsap.from("tbody tr:nth-child(-n+25)", { y: 26, opacity: 0, duration: .55, ease: "expo.out", stagger: { amount: .3 }, clearProps: "transform,opacity", scrollTrigger: st }); gsap.from("tbody tr:nth-child(-n+25) td.c-idade i", { scaleX: 0, transformOrigin: "left", duration: .85, ease: "expo.out", stagger: { amount: .3 }, delay: .08, scrollTrigger: st }); }, { scope: raiz, dependencies: [ordem, calmo], revertOnUpdate: true });
  const nomes = useMemo(() => [...new Set(vistas.map(v => v.fornecedor))].sort((a, b) => a.localeCompare(b)), [vistas]);
  const copia = async () => { const linhas = [["Nota", "Fornecedor", "Emissão", "Dias", "Limite", "Saldo", "Cobranças", "Situação", "Falta"].map(x => t(x)), ...lista.map(v => [v.numero, v.fornecedor, data(v.emissao), v.idade, data(v.limite), v.saldo.toFixed(2).replace(".", ","), v.envios.length, t(NOMES[v.situacao]), v.falta.map(x => t(x)).join(t(" e "))])].map(l => l.join("\t")).join("\n");
    try { await navigator.clipboard.writeText(linhas); setCopiou(t("Copiado, cole no Excel")); } catch { setCopiou(t("O navegador bloqueou a cópia")); } setTimeout(() => setCopiou(""), 2500); };
  return <section id="notas" className="malha notas" ref={raiz}><div className="lado"><span>{t("Notas")}</span></div><div className="corpo">
    <div className="cabeca"><h2 className="titulo">{t("Todas as notas")}</h2><p>{lista.length} {t(lista.length === 1 ? "nota" : "notas")}, {reais(lista.reduce((s, v) => s + v.saldo, 0))}</p></div>
    <div className="busca"><input id="busca" ref={caixa} value={busca} onChange={e => setBusca(e.target.value)} placeholder={t("Número, fornecedor ou referência")} aria-label={t("Buscar notas, tecla barra")} /><kbd>/</kbd>
      <select id="fornecedor" value={fornecedor} onChange={e => setFornecedor(e.target.value)} aria-label={t("Fornecedor")}><option value="">{t("Todos os fornecedores")}</option>{nomes.map(n => <option key={n}>{n}</option>)}</select>
      <button onClick={copia} disabled={!lista.length}><span role="status">{copiou || t("Copiar lista")}</span></button></div>
    <div className="filtros" role="group" aria-label={t("Situação")}>{(Object.keys(FILTROS) as Filtro[]).map(f => <button key={f} aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{t(FILTROS[f].nome)} <b>{base.filter(FILTROS[f].vale).length}</b></button>)}</div>
    {lista.length ? <table><thead><tr>{COLS.map(([c, n]) => <th key={c} aria-sort={campo === c ? (desce ? "descending" : "ascending") : undefined} className={"c-" + c}><button onClick={() => { if (campo === c) setDesce(!desce); else { setCampo(c); setDesce(c !== "fornecedor" && c !== "restam"); } }}>{t(n)}</button></th>)}<th className="c-sit">{t("Situação")}</th></tr></thead>
      <tbody>{lista.slice(0, quantas).map(v => <tr key={v.numero} data-idade={v.idade} onClick={() => abrir(v.numero)}>
        <td className="c-numero"><button onClick={e => { e.stopPropagation(); abrir(v.numero); }}>{v.numero}</button></td><td className="c-fornecedor">{v.fornecedor}</td>
        <td className="c-idade"><i style={{ width: Math.min(100, (v.idade / 180) * 100) + "%", background: CORES[v.nivel] }} /><b>{v.idade}</b></td><td className="c-restam">{data(v.limite)}</td><td className="c-saldo">{reais(v.saldo)}</td><td className="c-envios">{v.envios.length || t("nenhuma")}</td>
        <td className="c-sit">{t(NOMES[v.situacao])}{v.falta.length > 0 && v.idade >= 80 && <small>{t("falta {0}", v.falta.map(x => t(x)).join(t(" e ")))}</small>}</td></tr>)}</tbody></table>
      : <div className="vazio"><p>{t("Nenhuma nota com esses filtros.")}</p><button onClick={() => { setBusca(""); setFiltro("todas"); setFornecedor(""); }}>{t("Limpar filtros")}</button></div>}
    {lista.length > quantas && <button className="mais" onClick={() => setQuantas(quantas + 50)}>{t("Mostrar mais {0}", Math.min(50, lista.length - quantas))}</button>}
  </div></section>;
}
