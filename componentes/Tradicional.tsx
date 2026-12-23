"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { t } from "@/lib/idioma"; import { gravar, lerJson } from "@/lib/preferencias";
import { CORES, NOMES, data, proximo, reais, simular, type Problema, type Regras, type Situacao, type Vista } from "@/lib/regras"; import { curto, mesDe, rotuloMes, simbolica } from "@/lib/formato"; import { FAIXAS, soma } from "@/lib/panorama"; import { FILTROS, type Filtro } from "./Painel";
import { Area, Barras, Colunas, Pizza } from "./graficos";
import { Selo } from "./Topo";
// O mesmo painel com cara de BI. Clicar numa fatia, legenda ou barra filtra todos os outros gráficos.
const SITUACOES: [Situacao, string][] = [["cobrar", "#347ac0"], ["conferir", "#f2a600"], ["aguardando", "#6a4ce2"], ["prazo", "#00b894"], ["vencida", "#ec4647"]];
const CATEGORIAS = ["#347ac0", "#f47230", "#00b894", "#f2a600", "#ee7fac"], AZUL = "#347ac0", VERMELHO = "#ec4647", OUTROS = "~outros";
const tipoDe = (v: Vista) => (simbolica(v.operacao) ? "simbolica" : "industrializacao"), limpo = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
type Dim = "situacao" | "faixa" | "fornecedor" | "tipo" | "foco"; type Filtros = Record<Dim, string>;
const LIMPO: Filtros = { situacao: "", faixa: "", fornecedor: "", tipo: "", foco: "" }, PAGINA = 10;
type Campo = "passo" | "numero" | "fornecedor" | "idade" | "limite" | "saldo" | "envios";
const COLS: [Campo, string][] = [["numero", "Nota"], ["passo", "O que fazer"], ["fornecedor", "Fornecedor"], ["idade", "Dias"], ["limite", "Limite"], ["saldo", "Saldo"], ["envios", "Cobranças"]];
const conta = (n: number) => n + " " + t(n === 1 ? "nota" : "notas");

const Cartao = ({ titulo, sub, vao, larga, children }: { larga?: boolean; titulo: string; sub?: string; vao: number; children: ReactNode }) => <section className={"bi-cartao" + (larga ? " larga" : "")} style={{ ["--vao" as string]: vao }}><h2>{titulo}</h2>{sub && <p>{sub}</p>}{children}</section>;

const Fazer = ({ v, r }: { v: Vista; r: Regras }) => { const p = proximo(v, r); return <span className={"bi-fazer " + p.quem}>{t(p.curto, p.valor ?? "")}</span>; };
export default function Tradicional({ problemas, vistas, hoje, regras, viva, fonte, pendente, calmo, abrir, aoAbrir, aoMenu, aberto, logo }: { logo: string; problemas: Problema[]; vistas: Vista[]; hoje: number; regras: Regras; viva: { hora: string; sumiu: boolean } | null; fonte: string | null; pendente: string; calmo: boolean; abrir: (n: string) => void; aoAbrir: () => void; aoMenu: () => void; aberto: boolean }) {
  const [f, setF] = useState<Filtros>(LIMPO), [salva] = useState(() => lerJson<{ campo: Campo; desce: boolean }>("lista", { campo: "passo", desce: false })), [campo, setCampo] = useState<Campo>(COLS.some(c => c[0] === salva.campo) ? salva.campo : "passo"), [desce, setDesce] = useState(salva.desce === true), [pagina, setPagina] = useState(0), [busca, setBusca] = useState(""), [copiou, setCopiou] = useState("");
  useEffect(() => gravar("lista", JSON.stringify({ campo, desce })), [campo, desce]);
  const muda = (d: Dim, x: string) => { setPagina(0); setF(a => ({ ...a, [d]: a[d] === x ? "" : x })); };
  // Os cinco maiores fornecedores guardam a cor, qualquer que seja o filtro
  const nomes = useMemo(() => { const m = new Map<string, number>(); for (const v of vistas) if (v.situacao !== "retornada") m.set(v.fornecedor, (m.get(v.fornecedor) ?? 0) + v.saldo); return [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]); }, [vistas]), cinco = nomes.slice(0, 5);
  const vale = (v: Vista, fora?: Dim) => (fora === "situacao" || !f.situacao || v.situacao === f.situacao) && (fora === "faixa" || !f.faixa || String(v.nivel) === f.faixa) && (fora === "fornecedor" || !f.fornecedor || (f.fornecedor === OUTROS ? !cinco.includes(v.fornecedor) : v.fornecedor === f.fornecedor)) && (fora === "tipo" || !f.tipo || tipoDe(v) === f.tipo) && (fora === "foco" || !f.foco || FILTROS[f.foco as Filtro].vale(v));
  const abertas = vistas.filter(v => v.situacao !== "retornada"), sel = abertas.filter(v => vale(v)), sem = (d: Dim) => abertas.filter(v => vale(v, d));
  const base = vistas.filter(v => (!f.fornecedor || (f.fornecedor === OUTROS ? !cinco.includes(v.fornecedor) : v.fornecedor === f.fornecedor)) && (!f.tipo || tipoDe(v) === f.tipo)), voltaram = base.filter(v => v.situacao === "retornada").length;
  const porFoco = sem("foco");

  const porSit = sem("situacao"), porFaixa = sem("faixa"), porForn = sem("fornecedor"), porTipo = sem("tipo");
  const situacoes = SITUACOES.map(([s, cor]) => { const l = porSit.filter(v => v.situacao === s); return { id: s, nome: t(NOMES[s]), valor: l.length, cor, dica: reais(soma(l)) }; });
  const faixas = FAIXAS.map((nome, i) => { const l = porFaixa.filter(v => v.nivel === i); return { id: String(i), nome: t(nome), valor: soma(l), cor: CORES[i], dica: conta(l.length) }; });
  const resto = porForn.filter(v => !cinco.includes(v.fornecedor));
  const saldos = [...cinco.map((n, i) => { const l = porForn.filter(v => v.fornecedor === n); return { id: n, nome: n, valor: soma(l), cor: CATEGORIAS[i], dica: conta(l.length) }; }), ...(nomes.length > 5 ? [{ id: OUTROS, nome: t("Outros {0}", nomes.length - 5), valor: soma(resto), cor: "#b8bec7", dica: conta(resto.length) }] : [])];
  const tipos = [["industrializacao", "Industrialização", AZUL], ["simbolica", "Simbólica", "#f47230"]].map(([id, nome, cor]) => { const l = porTipo.filter(v => tipoDe(v) === id); return { id, nome: t(nome), valor: l.length, cor, dica: reais(soma(l)) }; });
  const barras = nomes.map(n => { const l = porForn.filter(v => v.fornecedor === n); return { id: n, nome: n, valor: l.length, dica: reais(soma(l)) }; }).filter(x => x.valor).sort((a, b) => b.valor - a.valor).slice(0, 8);
  const meses = [...new Set(abertas.map(v => mesDe(v.limite)))].sort((a, b) => a - b), cheios = meses.length ? Array.from({ length: Math.min(14, meses[meses.length - 1] - meses[0] + 1) }, (_, i) => meses[0] + i) : [];
  const colunas = cheios.map(m => { const l = sel.filter(v => mesDe(v.limite) === m), p = l.filter(v => v.limite < hoje).length; return { id: String(m), nome: rotuloMes(m), partes: [{ valor: p, cor: VERMELHO }, { valor: l.length - p, cor: AZUL }], valor: curto(soma(l)).replace("R$ ", ""), dica: conta(l.length) + ", " + reais(soma(l)) }; });
  const pontos = Array.from({ length: 27 }, (_, i) => { const d = hoje + i * 7, l = sel.filter(v => v.limite < d); return { nome: data(d, false), valor: l.length, dica: conta(l.length) + ", " + reais(soma(l)) }; });

  // A previsão usa a fila inteira, e o filtro só escolhe o que aparece
  const previsto = useMemo(() => simular(vistas, hoje, regras, 10), [vistas, hoje, regras]), visiveis = new Map(sel.map(v => [v.numero, v]));
  const envios = previsto.dias.map(x => { const l = x.envios.filter(k => visiveis.has(k.numero)); return { id: String(x.dia), nome: data(x.dia, false), partes: [1, 2, 3].map(n => ({ valor: l.filter(k => k.nivel === n).length, cor: CORES[n] })), dica: t(l.length === 1 ? "{0} email" : "{0} emails", l.length) + ", " + t("{0} na espera", x.espera) }; });
  const procura = limpo(busca.trim()), lista = sel.filter(v => !procura || limpo(v.numero + " " + v.fornecedor + " " + v.referencia).includes(procura)).sort((a, b) => { const g = (v: Vista) => (campo === "passo" ? proximo(v, regras).ordem : campo === "envios" ? v.envios.length : campo === "numero" ? Number(v.numero) : v[campo]), x = g(a), y = g(b), r = typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number); return (desce ? -r : r) || b.idade - a.idade; });
  const dependem = lista.filter(v => proximo(v, regras).quem === "pessoa").length;
  const paginas = Math.max(1, Math.ceil(lista.length / PAGINA)), pag = Math.min(pagina, paginas - 1), taxa = base.length ? Math.round((voltaram / base.length) * 100) : 0;
  const FOCOS: Filtro[] = ["vencida", "conferir", "cobrar", "logo", "nunca", "incompletas"];
  const copia = async () => { const linhas = [["Nota", "Fornecedor", "Emissão", "Dias", "Limite", "Saldo", "Cobranças", "Último contato", "Situação", "O que fazer", "Falta"].map(x => t(x)), ...lista.map(v => [v.numero, v.fornecedor, data(v.emissao), v.idade, data(v.limite), v.saldo.toFixed(2).replace(".", ","), v.envios.length, v.ultimo === null ? "" : data(v.ultimo), t(NOMES[v.situacao]), t(proximo(v, regras).curto, proximo(v, regras).valor ?? ""), v.falta.map(x => t(x)).join(t(" e "))])].map(l => l.join("\t")).join("\n"); try { await navigator.clipboard.writeText(linhas); setCopiou(t("Copiado, cole no Excel")); } catch { setCopiou(t("O navegador bloqueou a cópia")); } setTimeout(() => setCopiou(""), 2500); };
  const seletor = (d: Dim, rotulo: string, ops: [string, string][]) => <label><span>{t(rotulo)}</span><select value={f[d]} onChange={e => { setPagina(0); setF({ ...f, [d]: e.target.value }); }}><option value="">{t("Todos")}</option>{ops.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>;

  return <div className={"bi" + (calmo ? " calmo" : "")}>
    <header className="bi-topo"><Selo logo={logo} /><h1>180</h1><p>{viva ? <span className={"vivo" + (viva.sumiu ? " parou" : "")}><i />{viva.sumiu ? t("Perdi o acesso à planilha. Tentando de novo.") : t("Ao vivo, lida às {0}", viva.hora)}</span> : fonte ? t("Lendo {0}", t(fonte)) : t("Dados inventados para demonstração.")}</p>
      <button className="bi-botao" onClick={aoAbrir}>{pendente ? t("Continuar ao vivo") : t("Abrir planilha")}</button><button className="menu180" onClick={aoMenu} aria-haspopup="dialog" aria-expanded={aberto}><span>{t("Menu")}</span><i /><i /><i /></button></header>
    <main className="bi-corpo">
      <div className="bi-filtros">{seletor("fornecedor", "Fornecedor", [...[...nomes].sort((a, b) => a.localeCompare(b)).map(n => [n, n] as [string, string]), ...(f.fornecedor === OUTROS ? [[OUTROS, t("Outros {0}", nomes.length - 5)] as [string, string]] : [])])}{seletor("situacao", "Situação", SITUACOES.map(([s]) => [s, t(NOMES[s])]))}{seletor("faixa", "Idade da nota", FAIXAS.map((n, i) => [String(i), t(n)]))}{seletor("tipo", "Tipo de remessa", tipos.map(x => [x.id, x.nome]))}
        <button className="bi-botao" disabled={!busca && !Object.values(f).some(Boolean)} onClick={() => { setF(LIMPO); setBusca(""); setPagina(0); }}>{t("Limpar filtros")}</button></div>
      <div className="bi-kpis"><div><span>{t("Saldo em aberto")}</span><b>{curto(soma(sel))}</b><span>{conta(sel.length)}</span></div>
        {FOCOS.map(k => { const l = porFoco.filter(FILTROS[k].vale); return <button key={k} aria-pressed={f.foco === k} onClick={() => muda("foco", k)}><span>{t(FILTROS[k].nome)}</span><b>{l.length}</b><span>{curto(soma(l))}</span></button>; })}
        <div><span>{t("Já retornaram")}</span><b>{taxa}%</b><span>{t("{0} de {1} notas", voltaram, base.length)}</span></div></div>
      <Cartao vao={12} titulo={t(f.foco ? FILTROS[f.foco as Filtro].nome : "Lista de trabalho")} sub={conta(lista.length) + ", " + reais(soma(lista)) + ". " + t(dependem === 1 ? "{0} depende de uma pessoa" : "{0} dependem de uma pessoa", dependem) + "."}>
        <div className="bi-ferramentas"><input value={busca} onChange={e => { setBusca(e.target.value); setPagina(0); }} placeholder={t("Número, fornecedor ou referência")} aria-label={t("Número, fornecedor ou referência")} /><button className="bi-botao" onClick={copia} disabled={!lista.length}><span role="status">{copiou || t("Copiar lista")}</span></button></div>
        {lista.length ? <div className="bi-rola"><table><thead><tr>{COLS.map(([c, n]) => <th key={c} className={"b-" + c} aria-sort={campo === c ? (desce ? "descending" : "ascending") : undefined}><button onClick={() => { if (campo === c) setDesce(!desce); else { setCampo(c); setDesce(c !== "fornecedor" && c !== "limite" && c !== "passo"); } setPagina(0); }}>{t(n)}</button></th>)}<th>{t("Situação")}</th></tr></thead>
          <tbody>{lista.slice(pag * PAGINA, pag * PAGINA + PAGINA).map(v => <tr key={v.numero} onClick={() => abrir(v.numero)}><td><button onClick={e => { e.stopPropagation(); abrir(v.numero); }}>{v.numero}</button></td><td><Fazer v={v} r={regras} /></td><td>{v.fornecedor}</td><td className="b-idade"><i style={{ background: CORES[v.nivel] }} />{v.idade}</td><td className="b-limite">{data(v.limite)}</td><td className="b-saldo">{reais(v.saldo)}</td><td className="b-envios">{v.envios.length}{v.ultimo !== null && <small>{t("última {0}", data(v.ultimo, false))}</small>}</td><td><span className="bi-sit"><i style={{ background: SITUACOES.find(s => s[0] === v.situacao)?.[1] }} />{t(NOMES[v.situacao])}</span></td></tr>)}</tbody></table></div>
          : <p className="bi-vazio">{t("Nenhuma nota com esses filtros.")}</p>}
        {paginas > 1 && <div className="bi-paginas"><button className="bi-botao" disabled={!pag} onClick={() => setPagina(pag - 1)}>{t("Anterior")}</button><span>{t("{0} de {1}", pag + 1, paginas)}</span><button className="bi-botao" disabled={pag >= paginas - 1} onClick={() => setPagina(pag + 1)}>{t("Próxima")}</button></div>}
      </Cartao>
      <Cartao vao={4} titulo={t("Situação das notas")}><Pizza fatias={situacoes} formato={String} marcada={f.situacao} escolher={x => muda("situacao", x)} /></Cartao>
      <Cartao vao={4} titulo={t("Saldo por idade da nota")}><Pizza furo={60} centro={curto(soma(porFaixa)).replace("R$ ", "")} sub={t("reais")} fatias={faixas} formato={curto} marcada={f.faixa} escolher={x => muda("faixa", x)} /></Cartao>
      <Cartao vao={4} titulo={t("Saldo por fornecedor")}><Pizza fatias={saldos} formato={curto} marcada={f.fornecedor} escolher={x => muda("fornecedor", x)} /></Cartao>
      <Cartao vao={8} titulo={t("Vencimento do prazo legal por mês")} sub={t("Notas que completam {0} dias em cada mês, com o valor em reais embaixo", regras.prazo)}><Colunas itens={colunas} rotulo={t("Vencimento do prazo legal por mês")} /><ul className="bi-chave"><li><i style={{ background: VERMELHO }} />{t("Já venceu")}</li><li><i style={{ background: AZUL }} />{t("Ainda vai vencer")}</li></ul></Cartao>
      <Cartao vao={4} titulo={t("Tipo de remessa")}><Pizza furo={60} centro={String(porTipo.length)} sub={t(porTipo.length === 1 ? "nota" : "notas")} fatias={tipos} formato={String} marcada={f.tipo} escolher={x => muda("tipo", x)} /></Cartao>
      <Cartao vao={4} titulo={t("Notas em aberto por fornecedor")}><Barras itens={barras} cor={AZUL} marcada={f.fornecedor} escolher={x => muda("fornecedor", x)} /></Cartao>
      <Cartao vao={4} titulo={t("Se nenhuma nota voltar")} sub={t("Total de notas fora do prazo nas próximas 26 semanas")}><Area pontos={pontos} cor={VERMELHO} rotulo={t("Se nenhuma nota voltar")} /></Cartao>
      <Cartao vao={4} larga titulo={t("Próximas cobranças")} sub={t("Emails por dia útil, com limite de {0}, se ninguém responder", regras.maximo)}><Colunas itens={envios} rotulo={t("Próximas cobranças")} /><ul className="bi-chave">{[1, 2, 3].map(n => <li key={n}><i style={{ background: CORES[n] }} />{t(FAIXAS[n])}</li>)}</ul></Cartao>
      {problemas.length > 0 && <Cartao vao={12} titulo={t("Dados para corrigir na planilha")}><ul className="bi-revisar">{problemas.map(p => <li key={p.nome}><details><summary><b>{p.notas.length}</b> {t(p.nome)}</summary><p>{p.notas.slice(0, 60).map(n => vistas.some(v => v.numero === n) ? <button key={n} onClick={() => abrir(n)}>{n}</button> : <span key={n}>{n}</span>)}{p.notas.length > 60 && <span>{t("e mais {0}", p.notas.length - 60)}</span>}</p></details></li>)}</ul></Cartao>}
    </main></div>;
}
