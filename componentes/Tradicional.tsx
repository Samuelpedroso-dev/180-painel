"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { t } from "@/lib/idioma"; import { gravar, lerJson } from "@/lib/preferencias";
import { CORES, NOMES, data, reais, type Situacao, type Vista } from "@/lib/regras";
import { Area, Barras, Colunas, Pizza } from "./graficos";
import { Marca } from "./Topo";
// O mesmo painel com cara de BI. Clicar numa fatia, legenda ou barra filtra todos os outros gráficos.
const SITUACOES: [Situacao, string][] = [["cobrar", "#257de0"], ["conferir", "#f2a600"], ["aguardando", "#6a4ce2"], ["prazo", "#00b894"], ["vencida", "#ec4647"]];
const FAIXAS = ["até 79 dias", "80 a 120", "121 a 160", "161 a 180", "acima de 180"];
const CATEGORIAS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"], AZUL = "#257de0", VERMELHO = "#ec4647", OUTROS = "~outros";
const tipoDe = (v: Vista) => (/SIMB/i.test(v.operacao) ? "simbolica" : "industrializacao");
type Dim = "situacao" | "faixa" | "fornecedor" | "tipo"; type Filtros = Record<Dim, string>;
const LIMPO: Filtros = { situacao: "", faixa: "", fornecedor: "", tipo: "" }, PAGINA = 12;
type Campo = "numero" | "fornecedor" | "idade" | "limite" | "saldo" | "envios";
const COLS: [Campo, string][] = [["numero", "Nota"], ["fornecedor", "Fornecedor"], ["idade", "Dias"], ["limite", "Limite"], ["saldo", "Saldo"], ["envios", "Cobranças"]];
const curto = (v: number) => { const [n, u] = v >= 1e6 ? [v / 1e6, " mi"] : v >= 1e3 ? [v / 1e3, " mil"] : [v, ""]; return "R$ " + n.toLocaleString("pt-BR", { maximumFractionDigits: n < 10 && u ? 2 : 0 }) + t(u); };
const soma = (l: Vista[]) => l.reduce((s, v) => s + v.saldo, 0), conta = (n: number) => n + " " + t(n === 1 ? "nota" : "notas");

const Cartao = ({ titulo, sub, vao, children }: { titulo: string; sub?: string; vao: number; children: ReactNode }) => <section className="bi-cartao" style={{ ["--vao" as string]: vao }}><h2>{titulo}</h2>{sub && <p>{sub}</p>}{children}</section>;

export default function Tradicional({ vistas, hoje, prazo, viva, fonte, pendente, calmo, abrir, aoAbrir, aoMenu, aberto }: { vistas: Vista[]; hoje: number; prazo: number; viva: { hora: string; sumiu: boolean } | null; fonte: string | null; pendente: string; calmo: boolean; abrir: (n: string) => void; aoAbrir: () => void; aoMenu: () => void; aberto: boolean }) {
  const [f, setF] = useState<Filtros>(LIMPO), [salva] = useState(() => lerJson<{ campo: Campo; desce: boolean }>("ordem", { campo: "idade", desce: true })), [campo, setCampo] = useState<Campo>(COLS.some(c => c[0] === salva.campo) ? salva.campo : "idade"), [desce, setDesce] = useState(salva.desce !== false), [pagina, setPagina] = useState(0);
  useEffect(() => gravar("ordem", JSON.stringify({ campo, desce })), [campo, desce]);
  const muda = (d: Dim, x: string) => { setPagina(0); setF(a => ({ ...a, [d]: a[d] === x ? "" : x })); };
  // Os cinco maiores fornecedores guardam a cor, qualquer que seja o filtro
  const nomes = useMemo(() => { const m = new Map<string, number>(); for (const v of vistas) if (v.situacao !== "retornada") m.set(v.fornecedor, (m.get(v.fornecedor) ?? 0) + v.saldo); return [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]); }, [vistas]), cinco = nomes.slice(0, 5);
  const vale = (v: Vista, fora?: Dim) => (fora === "situacao" || !f.situacao || v.situacao === f.situacao) && (fora === "faixa" || !f.faixa || String(v.nivel) === f.faixa) && (fora === "fornecedor" || !f.fornecedor || (f.fornecedor === OUTROS ? !cinco.includes(v.fornecedor) : v.fornecedor === f.fornecedor)) && (fora === "tipo" || !f.tipo || tipoDe(v) === f.tipo);
  const abertas = vistas.filter(v => v.situacao !== "retornada"), sel = abertas.filter(v => vale(v)), sem = (d: Dim) => abertas.filter(v => vale(v, d));
  const base = vistas.filter(v => (!f.fornecedor || (f.fornecedor === OUTROS ? !cinco.includes(v.fornecedor) : v.fornecedor === f.fornecedor)) && (!f.tipo || tipoDe(v) === f.tipo)), voltaram = base.filter(v => v.situacao === "retornada").length;
  const cobrar = sel.filter(v => v.situacao === "cobrar"), logo = sel.filter(v => v.restam >= 0 && v.restam <= 30), fora = sel.filter(v => v.restam < 0);

  const porSit = sem("situacao"), porFaixa = sem("faixa"), porForn = sem("fornecedor"), porTipo = sem("tipo");
  const situacoes = SITUACOES.map(([s, cor]) => { const l = porSit.filter(v => v.situacao === s); return { id: s, nome: t(NOMES[s]), valor: l.length, cor, dica: reais(soma(l)) }; });
  const faixas = FAIXAS.map((nome, i) => { const l = porFaixa.filter(v => v.nivel === i); return { id: String(i), nome: t(nome), valor: soma(l), cor: CORES[i], dica: conta(l.length) }; });
  const resto = porForn.filter(v => !cinco.includes(v.fornecedor));
  const saldos = [...cinco.map((n, i) => { const l = porForn.filter(v => v.fornecedor === n); return { id: n, nome: n, valor: soma(l), cor: CATEGORIAS[i], dica: conta(l.length) }; }), ...(nomes.length > 5 ? [{ id: OUTROS, nome: t("Outros {0}", nomes.length - 5), valor: soma(resto), cor: "#b8bec7", dica: conta(resto.length) }] : [])];
  const tipos = [["industrializacao", "Industrialização", AZUL], ["simbolica", "Simbólica", "#f47230"]].map(([id, nome, cor]) => { const l = porTipo.filter(v => tipoDe(v) === id); return { id, nome: t(nome), valor: l.length, cor, dica: reais(soma(l)) }; });
  const barras = nomes.map(n => { const l = porForn.filter(v => v.fornecedor === n); return { id: n, nome: n, valor: l.length, dica: reais(soma(l)) }; }).filter(x => x.valor).sort((a, b) => b.valor - a.valor).slice(0, 8);
  const meses = useMemo(() => { const lim = abertas.map(v => v.limite); if (!lim.length) return []; const d = (x: number) => new Date(x * 864e5), a = d(Math.min(...lim)), b = d(Math.max(...lim)), r: { id: string; nome: string }[] = []; for (let y = a.getUTCFullYear(), m = a.getUTCMonth(); y < b.getUTCFullYear() || (y === b.getUTCFullYear() && m <= b.getUTCMonth()); m === 11 ? (y++, m = 0) : m++) r.push({ id: `${y}-${m}`, nome: String(m + 1).padStart(2, "0") + "/" + String(y).slice(2) }); return r.slice(-14); }, [vistas]); // eslint-disable-line react-hooks/exhaustive-deps
  const colunas = meses.map(m => { const l = sel.filter(v => { const d = new Date(v.limite * 864e5); return `${d.getUTCFullYear()}-${d.getUTCMonth()}` === m.id; }), p = l.filter(v => v.limite < hoje).length; return { ...m, partes: [{ valor: p, cor: VERMELHO }, { valor: l.length - p, cor: AZUL }], dica: conta(l.length) + ", " + reais(soma(l)) }; });
  const pontos = Array.from({ length: 27 }, (_, i) => { const d = hoje + i * 7, l = sel.filter(v => v.limite < d); return { nome: data(d, false), valor: l.length, dica: conta(l.length) + ", " + reais(soma(l)) }; });

  const lista = [...sel].sort((a, b) => { const g = (v: Vista) => (campo === "envios" ? v.envios.length : campo === "numero" ? Number(v.numero) : v[campo]), x = g(a), y = g(b), r = typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number); return desce ? -r : r; });
  const paginas = Math.max(1, Math.ceil(lista.length / PAGINA)), pag = Math.min(pagina, paginas - 1), taxa = base.length ? Math.round((voltaram / base.length) * 100) : 0;
  const KPIS: [string, string, string][] = [["Saldo em aberto", curto(soma(sel)), conta(sel.length)], ["Para cobrar", String(cobrar.length), curto(soma(cobrar))], ["Vencem em 30 dias", String(logo.length), curto(soma(logo))], ["Passaram do prazo", String(fora.length), curto(soma(fora))], ["Já retornaram", taxa + "%", t("{0} de {1} notas", voltaram, base.length)]];
  const seletor = (d: Dim, rotulo: string, ops: [string, string][]) => <label><span>{t(rotulo)}</span><select value={f[d]} onChange={e => { setPagina(0); setF({ ...f, [d]: e.target.value }); }}><option value="">{t("Todos")}</option>{ops.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>;

  return <div className={"bi" + (calmo ? " calmo" : "")}>
    <header className="bi-topo"><Marca /><h1>180</h1><p>{viva ? <span className={"vivo" + (viva.sumiu ? " parou" : "")}><i />{viva.sumiu ? t("Perdi o acesso à planilha. Tentando de novo.") : t("Ao vivo, lida às {0}", viva.hora)}</span> : fonte ? t("Lendo {0}", t(fonte)) : t("Dados inventados para demonstração.")}</p>
      <button className="bi-botao" onClick={aoAbrir}>{pendente ? t("Continuar ao vivo") : t("Abrir planilha")}</button><button className="menu180" onClick={aoMenu} aria-haspopup="dialog" aria-expanded={aberto}><span>{t("Menu")}</span><i /><i /><i /></button></header>
    <main className="bi-corpo">
      <div className="bi-filtros">{seletor("fornecedor", "Fornecedor", [...[...nomes].sort((a, b) => a.localeCompare(b)).map(n => [n, n] as [string, string]), ...(f.fornecedor === OUTROS ? [[OUTROS, t("Outros {0}", nomes.length - 5)] as [string, string]] : [])])}{seletor("situacao", "Situação", SITUACOES.map(([s]) => [s, t(NOMES[s])]))}{seletor("faixa", "Idade da nota", FAIXAS.map((n, i) => [String(i), t(n)]))}{seletor("tipo", "Tipo de remessa", tipos.map(x => [x.id, x.nome]))}
        <button className="bi-botao" disabled={!Object.values(f).some(Boolean)} onClick={() => { setF(LIMPO); setPagina(0); }}>{t("Limpar filtros")}</button></div>
      <dl className="bi-kpis">{KPIS.map(([r, n, d]) => <div key={r}><dt>{t(r)}</dt><dd>{n}</dd><dd>{d}</dd></div>)}</dl>
      <Cartao vao={4} titulo={t("Situação das notas")}><Pizza fatias={situacoes} formato={String} marcada={f.situacao} escolher={x => muda("situacao", x)} /></Cartao>
      <Cartao vao={4} titulo={t("Saldo por idade da nota")}><Pizza furo={60} centro={curto(soma(porFaixa)).replace("R$ ", "")} sub={t("reais")} fatias={faixas} formato={curto} marcada={f.faixa} escolher={x => muda("faixa", x)} /></Cartao>
      <Cartao vao={4} titulo={t("Saldo por fornecedor")}><Pizza fatias={saldos} formato={curto} marcada={f.fornecedor} escolher={x => muda("fornecedor", x)} /></Cartao>
      <Cartao vao={8} titulo={t("Vencimento do prazo legal por mês")} sub={t("Notas que completam {0} dias em cada mês", prazo)}><Colunas itens={colunas} rotulo={t("Vencimento do prazo legal por mês")} /><ul className="bi-chave"><li><i style={{ background: VERMELHO }} />{t("Já venceu")}</li><li><i style={{ background: AZUL }} />{t("Ainda vai vencer")}</li></ul></Cartao>
      <Cartao vao={4} titulo={t("Tipo de remessa")}><Pizza furo={60} centro={String(porTipo.length)} sub={t(porTipo.length === 1 ? "nota" : "notas")} fatias={tipos} formato={String} marcada={f.tipo} escolher={x => muda("tipo", x)} /></Cartao>
      <Cartao vao={5} titulo={t("Notas em aberto por fornecedor")}><Barras itens={barras} cor={AZUL} marcada={f.fornecedor} escolher={x => muda("fornecedor", x)} /></Cartao>
      <Cartao vao={7} titulo={t("Se nenhuma nota voltar")} sub={t("Total de notas fora do prazo nas próximas 26 semanas")}><Area pontos={pontos} cor={VERMELHO} rotulo={t("Se nenhuma nota voltar")} /></Cartao>
      <Cartao vao={12} titulo={t("Notas")} sub={conta(lista.length) + ", " + reais(soma(lista))}>
        {lista.length ? <div className="bi-rola"><table><thead><tr>{COLS.map(([c, n]) => <th key={c} className={"b-" + c} aria-sort={campo === c ? (desce ? "descending" : "ascending") : undefined}><button onClick={() => { if (campo === c) setDesce(!desce); else { setCampo(c); setDesce(c !== "fornecedor" && c !== "limite"); } setPagina(0); }}>{t(n)}</button></th>)}<th>{t("Situação")}</th></tr></thead>
          <tbody>{lista.slice(pag * PAGINA, pag * PAGINA + PAGINA).map(v => <tr key={v.numero} onClick={() => abrir(v.numero)}><td><button onClick={e => { e.stopPropagation(); abrir(v.numero); }}>{v.numero}</button></td><td>{v.fornecedor}</td><td className="b-idade"><i style={{ background: CORES[v.nivel] }} />{v.idade}</td><td className="b-limite">{data(v.limite)}</td><td className="b-saldo">{reais(v.saldo)}</td><td className="b-envios">{v.envios.length}</td><td><span className="bi-sit"><i style={{ background: SITUACOES.find(s => s[0] === v.situacao)?.[1] }} />{t(NOMES[v.situacao])}</span></td></tr>)}</tbody></table></div>
          : <p className="bi-vazio">{t("Nenhuma nota com esses filtros.")}</p>}
        {paginas > 1 && <div className="bi-paginas"><button className="bi-botao" disabled={!pag} onClick={() => setPagina(pag - 1)}>{t("Anterior")}</button><span>{t("{0} de {1}", pag + 1, paginas)}</span><button className="bi-botao" disabled={pag >= paginas - 1} onClick={() => setPagina(pag + 1)}>{t("Próxima")}</button></div>}
      </Cartao>
    </main></div>;
}
