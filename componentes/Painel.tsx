"use client";
import { t } from "@/lib/idioma";
import dynamic from "next/dynamic"; import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PADRAO, diaDe, revisar, ver, type Nota, type Regras, type Vista } from "@/lib/regras";
import { exemplo } from "@/lib/exemplo"; import { gravar, ler, lerJson } from "@/lib/preferencias";
import { escolher, guardada, guardar, liberada, vigiar, type Alca } from "@/lib/aovivo"; import { lerPlanilha } from "@/lib/planilha"; import { MARCA, type Marca } from "@/lib/email";
export type Interno = { destino: string; envia?: string; ponte: string; prefixo: string; ligado: boolean; conector: string; minutos: number; legenda: string; marca: Marca; links?: Links };
import { LINKS, abrirFora, type Links } from "@/lib/links";
import { COMANDO, EMPRESA, eu, sair as fecharConta, type Conta } from "@/lib/empresa"; import Carga from "./Carga"; import Entrada from "./Entrada";
import { NUVEM, PrecisaEntrar, conectar, entrarMicrosoft, esquecer } from "@/lib/nuvem";
import { gsap, ScrollTrigger, useGSAP } from "./gsap";
import { cortinar, ligarRolagem, saltar } from "./rolagem"; import Rastro from "./Rastro"; import Topo, { LOGO, LOGO_BRANCO, Simbolo } from "./Topo"; import Abertura from "./Abertura"; import Prazo from "./Prazo"; import Panorama from "./Panorama"; import Fila from "./Fila"; import type { Aba, Linha } from "./Menu"; import { fixarIdioma, type Idioma } from "@/lib/idioma"; import Fornecedores from "./Fornecedores"; import Notas from "./Notas"; import Rodape from "./Rodape";
// O que não aparece na abertura chega depois, em arquivos separados
const Menu = dynamic(() => import("./Menu"), { ssr: false }), Ficha = dynamic(() => import("./Ficha"), { ssr: false }), Tradicional = dynamic(() => import("./Tradicional"), { ssr: false });
export type Modo = "cinema" | "tradicional";

export type Filtro = "todas" | "cobrar" | "logo" | "nunca" | "aguardando" | "conferir" | "incompletas" | "vencida" | "prazo";
export const FILTROS: Record<Filtro, { nome: string; vale: (v: Vista) => boolean }> = {
  todas: { nome: "Todas em aberto", vale: v => v.situacao !== "retornada" },
  cobrar: { nome: "Para cobrar", vale: v => v.situacao === "cobrar" },
  logo: { nome: "Vencem em 30 dias", vale: v => v.situacao !== "retornada" && v.restam >= 0 && v.restam <= 30 },
  nunca: { nome: "Nunca cobradas", vale: v => (v.situacao === "cobrar" || v.situacao === "vencida") && !v.envios.length },
  aguardando: { nome: "Aguardando resposta", vale: v => v.situacao === "aguardando" },
  conferir: { nome: "Para conferir", vale: v => v.situacao === "conferir" },
  incompletas: { nome: "Com dado faltando", vale: v => v.situacao !== "retornada" && v.idade > 80 && v.falta.length > 0 },
  vencida: { nome: "Passaram do prazo", vale: v => v.situacao === "vencida" },
  prazo: { nome: "Ainda no prazo", vale: v => v.situacao === "prazo" },
};
export const irPara = (id: string) => { const e = document.getElementById(id); if (!e) return; cortinar(() => saltar(document.getElementById(id)!.getBoundingClientRect().top + scrollY - (innerWidth < 900 ? 56 : 78))); };

// Quais notas ficaram diferentes entre duas leituras
const diferentes = (a: Nota[], b: Nota[]) => { const m = new Map(a.map(n => [n.numero, JSON.stringify(n)])), r = new Set(b.filter(n => m.get(n.numero) !== JSON.stringify(n)).map(n => n.numero)); const ficou = new Set(b.map(n => n.numero)); for (const n of a) if (!ficou.has(n.numero)) r.add(n.numero); return r; };
// Hora em que a planilha foi salva, e não a hora em que o painel leu
const relogio = (x: number) => { const d = new Date(x), n = (v: number) => String(v).padStart(2, "0"); return n(d.getDate()) + "/" + n(d.getMonth() + 1) + " " + n(d.getHours()) + ":" + n(d.getMinutes()); };
export default function Painel() {
  const [hoje, setHoje] = useState<number | null>(null), [notas, setNotas] = useState<Nota[]>([]), [regras, setRegras] = useState<Regras>(PADRAO);
  const [fonte, setFonte] = useState<string | null>(null), [erro, setErro] = useState(""), [arrasta, setArrasta] = useState(false), [calmo, setCalmo] = useState(false);
  const [interno, setInterno] = useState<Interno | null>(null), [idioma, setIdioma] = useState<Idioma>("pt"), [menu, setMenu] = useState<Aba | null>(null), [proposta, setProposta] = useState<Regras>(PADRAO), [ligado, setLigado] = useState(true), [registro, setRegistro] = useState<Linha[]>([]), inicial = useRef<{ notas: Nota[]; regras: Regras; fonte: string | null } | null>(null); fixarIdioma(idioma);
  const [filtro, setFiltro] = useState<Filtro>("todas"), [fornecedor, setFornecedor] = useState(""), [aberta, setAberta] = useState<string | null>(null);
  const [modo, setModo] = useState<Modo>("cinema"), bi = modo === "tradicional", cortina = useRef<HTMLDivElement>(null), arquivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = diaDe(new Date()); // A escolha feita no menu vale mais que a do sistema
    const m = ler("movimento"), c = m ? m === "nao" : matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCalmo(c); if ((ler("modo") ?? (EMPRESA || process.env.NEXT_PUBLIC_INTERNO === "1" ? "tradicional" : "")) === "tradicional") setModo("tradicional"); if (ler("idioma") === "en") setIdioma("en"); setRegistro(lerJson<Linha[]>("registro", []));
    // A versão interna traz um dados.json ao lado da página. A pública não tem esse arquivo e abre com o exemplo.
    if (EMPRESA) return;
    if (process.env.NEXT_PUBLIC_INTERNO !== "1") { const n = exemplo(h); inicial.current = { notas: n, regras: PADRAO, fonte: null }; setNotas(n); setHoje(h); return; }
    fetch("./dados.json").then(r => r.json()).then((d: { interno: Interno; regras: Regras; notas: Nota[] }) => { const a = lerJson<{ regras?: Regras; ligado?: boolean }>("aplicado", {}); d.regras = { ...d.regras, ...a.regras }; setLigado(a.ligado ?? d.interno.ligado); inicial.current = { notas: d.notas, regras: d.regras, fonte: d.interno.legenda }; setInterno(d.interno); setRegras(d.regras); setNotas(d.notas); setFonte(d.interno.legenda); }).catch(() => { const n = exemplo(h); inicial.current = { notas: n, regras: PADRAO, fonte: null }; setNotas(n); }).finally(() => setHoje(h));
  }, []);
  const revisao = useMemo(() => revisar(notas, hoje ?? 0), [notas, hoje]), vistas = useMemo(() => (hoje === null ? [] : revisao.notas.map(n => ver(n, hoje, regras))), [revisao, hoje, regras]);

  const [viva, setViva] = useState<{ alca: Alca | null; visto: number; hora: string; nome: string; sumiu: boolean } | null>(null), [espera, setEspera] = useState<Alca | null>(null);
  const [conta, setConta] = useState<Conta | null>(null), [porta, setPorta] = useState(EMPRESA), [olhou, setOlhou] = useState(false), [lendo, setLendo] = useState(false), [carga, setCarga] = useState(!!LOGO);
  const [mudou, setMudou] = useState<Set<string>>(new Set()), ultimas = useRef<Nota[]>([]); useEffect(() => { ultimas.current = notas; }, [notas]); useEffect(() => { if (!mudou.size) return; const r = setTimeout(() => setMudou(new Set()), 9000); return () => clearTimeout(r); }, [mudou]);
  // O painel fica aberto dias seguidos, e a idade das notas precisa virar junto com a data
  useEffect(() => { const r = setInterval(() => setHoje(h => (h === null ? h : diaDe(new Date()))), 30000); return () => clearInterval(r); }, []);
  const carregar = useCallback(async (f: File, novo: boolean) => {
    const r = await lerPlanilha(f); if (!r.notas.length) throw new Error("A aba Remessas está vazia");
    const dif = diferentes(ultimas.current, r.notas); if (!novo) setMudou(dif); if (novo || dif.size) setNotas(r.notas); setRegras(x => (JSON.stringify(x) === JSON.stringify(r.regras) ? x : r.regras)); setFonte(f.name); if (r.ligado !== null) setLigado(r.ligado); setHoje(diaDe(new Date()));
    if (novo) { setFiltro("todas"); setFornecedor(""); setAberta(null); scrollTo(0, 0); }
  }, []);
  const seguir = useCallback(async (a: Alca, novo = true) => {
    setErro(""); setLendo(true); try { const f = await a.getFile(); await carregar(f, novo); setEspera(null); setViva({ alca: a, visto: f.lastModified, hora: relogio(f.lastModified), nome: f.name, sumiu: false }); guardar(a); } catch (e) { if ((e as Error).name === "NotFoundError") { setEspera(null); guardar(null); setErro("A planilha mudou de lugar. Escolha de novo"); } else setErro(e instanceof Error ? e.message : "Não consegui ler o arquivo"); } setLendo(false);
  }, [carregar]);
  const receber = useCallback(async (f?: File) => {
    if (!f) return; setErro(""); try { await carregar(f, true); setViva(null); setEspera(null); guardar(null); } catch (e) { setErro(e instanceof Error ? e.message : "Não consegui ler o arquivo"); }
  }, [carregar]);
  // Quem já escolheu a planilha uma vez volta direto para ela
  // Na versão da empresa a conta vem antes. A sessão é conferida de novo ao voltar para a aba, porque o nível pode mudar
  useEffect(() => { if (!EMPRESA) return; let vivo = true; const olha = () => eu().then(c => { if (vivo) setConta(v => (v?.email === c?.email && v?.nivel === c?.nivel ? v : c)); }).catch(e => { if (vivo) setErro((e as Error).message); }).finally(() => { if (vivo) setPorta(false); }); olha();
    const volta = () => { if (!document.hidden) olha(); }, r = setInterval(volta, 600000); document.addEventListener("visibilitychange", volta); return () => { vivo = false; clearInterval(r); document.removeEventListener("visibilitychange", volta); }; }, []);
  const [pede, setPede] = useState(false), [tentativa, setTentativa] = useState(0);
  // Na empresa a planilha vem sempre da web, sem escolher arquivo
  useEffect(() => { if (!EMPRESA || !NUVEM || !conta || viva) return; let vivo = true; setLendo(true); setPede(false); setErro(""); conectar(conta.email).then(async a => { if (a && vivo) { await seguir(a); setOlhou(true); } }).catch(e => { if (!vivo) return; if (e instanceof PrecisaEntrar) setPede(true); setErro((e as Error).message); setLendo(false); setOlhou(true); }); return () => { vivo = false; }; }, [conta, tentativa]); // eslint-disable-line react-hooks/exhaustive-deps
  const sairDaConta = async () => { esquecer(); try { await fecharConta(); } catch {} setMenu(null); setAberta(null); setViva(null); setNotas([]); setHoje(null); setOlhou(false); setConta(null); };
  const pronto = EMPRESA ? !NUVEM && !!conta : hoje !== null; useEffect(() => { if (pronto) guardada().then(async a => { if (!a) return; if (await liberada(a)) await seguir(a); else setEspera(a); }).finally(() => setOlhou(true)); }, [pronto, seguir]);
  const alca = viva?.alca; useEffect(() => { if (!alca || !viva) return; return vigiar(alca, viva.visto, async f => { await carregar(f, false); setViva(v => v && { ...v, visto: f.lastModified, hora: relogio(f.lastModified), nome: f.name }); }, x => setViva(v => (v && v.sumiu !== x ? { ...v, sumiu: x } : v)), NUVEM ? 6000 : undefined); }, [alca, carregar]); // eslint-disable-line react-hooks/exhaustive-deps
  // Com planilha oficial, o botão abre ela no Excel. Sem ela, escolhe um arquivo do computador.
  const links = interno?.links ?? LINKS, abrirBase = links ? () => abrirFora(links.principal) : null;
  const abrirPlanilha = async () => { if (EMPRESA && NUVEM) { if (pede) entrarMicrosoft(false, conta?.email); else setTentativa(n => n + 1); return; } if (espera && await liberada(espera, true)) { seguir(espera, true); return; } const a = await escolher(); if (a) seguir(a, true); else if (a === null) arquivo.current?.click(); };
  useEffect(() => { if (EMPRESA && NUVEM) return;
    const so = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const sobre = (e: DragEvent) => { if (so(e)) { e.preventDefault(); setArrasta(true); } }, sai = (e: DragEvent) => { if (!e.relatedTarget) setArrasta(false); };
    const solta = (e: DragEvent) => { if (so(e)) { e.preventDefault(); setArrasta(false); const f = e.dataTransfer?.files[0], i = e.dataTransfer?.items[0] as unknown as { getAsFileSystemHandle?: () => Promise<Alca | null> } | undefined; if (i?.getAsFileSystemHandle) i.getAsFileSystemHandle().then(a => (a ? seguir(a, true) : receber(f))).catch(() => receber(f)); else receber(f); } };
    addEventListener("dragover", sobre); addEventListener("dragleave", sai); addEventListener("drop", solta);
    return () => { removeEventListener("dragover", sobre); removeEventListener("dragleave", sai); removeEventListener("drop", solta); };
  }, [receber, seguir]);

  // Entrada da versão pública. As duas metades da marca se encontram no centro e a tela abre
  useGSAP(() => {
    if (hoje === null || !cortina.current) return;
    if (calmo || bi || LOGO) { gsap.set(cortina.current, { display: "none" }); return; }
    const [cima, baixo] = gsap.utils.toArray<HTMLElement>(".metade", cortina.current), marca = (e: HTMLElement) => e.firstElementChild!;
    gsap.timeline().set([marca(cima), marca(baixo)], { opacity: 1 }).fromTo(marca(cima), { y: () => -innerHeight * .6 }, { y: 0, duration: 1, ease: "expo.inOut" }).fromTo(marca(baixo), { y: () => innerHeight * .6 }, { y: 0, duration: 1, ease: "expo.inOut" }, 0)
      .to(cima, { yPercent: -100, duration: .85, ease: "expo.inOut" }, "+=.45").to(baixo, { yPercent: 100, duration: .85, ease: "expo.inOut" }, "<").set(cortina.current, { display: "none" });
  }, { dependencies: [hoje !== null] });
  useEffect(() => { if (hoje !== null && !calmo && !bi) return ligarRolagem(); }, [hoje, calmo, bi]);
  useEffect(() => { document.fonts?.ready.then(() => ScrollTrigger.refresh()); }, [vistas]);

  useEffect(() => { document.documentElement.lang = idioma === "en" ? "en" : "pt-BR"; }, [idioma]);
  useEffect(() => setProposta(regras), [regras]);
  // O que foi aplicado pelo menu passa a valer no painel inteiro
  const aplicou = (m: { regras?: Regras; ligado?: boolean }) => { if (m.regras) { setRegras(m.regras); if (inicial.current) inicial.current.regras = m.regras; } if (m.ligado !== undefined) setLigado(m.ligado); gravar("aplicado", JSON.stringify({ ...lerJson("aplicado", {}), ...m })); };
  const trocaIdioma = (i: Idioma) => { setIdioma(i); gravar("idioma", i); }, registra = (l: Linha[]) => { setRegistro(l); gravar("registro", JSON.stringify(l.slice(0, 60))); };
  const voltar = () => { const i = inicial.current; if (i) { setNotas(i.notas); setRegras(i.regras); setFonte(i.fonte); setViva(null); guardar(null); setFornecedor(""); setFiltro("todas"); scrollTo(0, 0); } };
  const trocaMovimento = () => { const c = !calmo; setCalmo(c); gravar("movimento", c ? "nao" : "sim"); };
  const mostrar = useCallback((f: Filtro, quem = "") => { setFiltro(f); setFornecedor(quem); requestAnimationFrame(() => irPara("notas")); }, []), aplicar = useCallback(() => setMenu("automacao"), []);
  const trocaModo = (m: Modo) => { setModo(m); scrollTo(0, 0); gravar("modo", m); };
  // Busca o menu e a ficha com o navegador parado, para abrirem na hora
  useEffect(() => { if (hoje === null) return; const r = setTimeout(() => { import("./Menu"); import("./Ficha"); }, 2500); return () => clearTimeout(r); }, [hoje]);
  const logo = LOGO || interno?.marca.logo || "";
  // Clicar na logo repete a abertura e volta ao começo, com a troca escondida atrás dela
  const [vez, setVez] = useState(0), aoMarca = () => { if (!LOGO) { saltar(0); return; } if (carga) return; setVez(v => v + 1); setCarga(true); setTimeout(() => saltar(0), 350); };
  const [cobrar, setCobrar] = useState(""), nota = vistas.find(v => v.numero === aberta) ?? null;

  if (EMPRESA && (!conta || hoje === null)) return <><input ref={arquivo} type="file" accept=".xlsx" hidden onChange={e => { receber(e.target.files?.[0]); e.target.value = ""; }} />{!porta && (!conta || olhou) && <Entrada conta={conta} erro={erro} nuvem={NUVEM} pendente={espera?.name ?? ""} lendo={lendo} calmo={calmo} entrou={c => { setErro(""); setConta(c); }} abrir={abrirPlanilha} sair={sairDaConta} />}{carga && <Carga logo={LOGO} calmo={calmo} pronto={!porta && (!conta || olhou)} fim={() => setCarga(false)} />}</>;
  const tudo = !EMPRESA || conta?.nivel === "admin", links2 = !EMPRESA || conta?.nivel !== "leitura" ? links : null;
  return <>
    {carga && <Carga key={vez} volta={vez > 0} logo={LOGO} calmo={calmo} pronto={hoje !== null} fim={() => setCarga(false)} />}
    <div className="cortina" ref={cortina} aria-hidden="true">{["cima", "baixo"].map(m => <div key={m} className={"metade " + m}>{LOGO_BRANCO ? <img src={LOGO_BRANCO} width={920} height={320} alt="" /> : <b>180</b>}</div>)}</div>
    <input ref={arquivo} type="file" accept=".xlsx" hidden onChange={e => { receber(e.target.files?.[0]); e.target.value = ""; }} />
    {bi ? <div inert={menu !== null} key={idioma}>{hoje !== null && <Tradicional aoMarca={aoMarca} mudou={mudou} logo={LOGO_BRANCO || logo} problemas={revisao.problemas} vistas={vistas} hoje={hoje} regras={regras} viva={viva} fonte={fonte} pendente={espera?.name ?? ""} calmo={calmo} abrir={setAberta} aoAbrir={espera ? abrirPlanilha : links2 && abrirBase || abrirPlanilha} aoMenu={() => setMenu("")} aberto={menu !== null} />}</div>
    : <div inert={menu !== null} key={idioma}><Topo logo={logo} aoMarca={aoMarca} calmo={calmo} aoTrocar={trocaMovimento} aoAbrir={links2 && abrirBase || abrirPlanilha} aoMenu={() => setMenu("")} aberto={menu !== null} />
    {hoje !== null && <main>
      <Abertura viva={viva} pendente={espera?.name ?? ""} vistas={vistas} calmo={calmo} fonte={fonte} mostrar={mostrar} aoAbrir={abrirPlanilha} />
      <Prazo vistas={vistas} calmo={calmo} abrir={setAberta} />
      <Panorama vistas={vistas} hoje={hoje} prazo={regras.prazo} calmo={calmo} abrir={setAberta} />
      <Fila r={proposta} setR={setProposta} aplicar={interno || EMPRESA && tudo ? aplicar : undefined} notas={revisao.notas} regras={regras} hoje={hoje} calmo={calmo} abrir={setAberta} />
      <Fornecedores vistas={vistas} calmo={calmo} mostrar={mostrar} />
      <Notas vistas={vistas} filtro={filtro} setFiltro={setFiltro} fornecedor={fornecedor} setFornecedor={setFornecedor} abrir={setAberta} travado={!!nota || menu !== null} calmo={calmo} />
    </main>}
    <Rodape aoBase={abrirBase} viva={!!viva} fonte={fonte} regras={regras} aoAbrir={abrirPlanilha} voltar={voltar} /></div>}
    {!calmo && !bi && <Rastro />}
    {menu !== null && hoje !== null && <Menu conta={conta} aoSair={sairDaConta} comando={EMPRESA && tudo && viva ? COMANDO : null} links={links2} aoBase={links2 ? abrirBase : null} vistas={vistas} regras={regras} hoje={hoje} calmo={calmo} interno={interno} marca={interno?.marca ?? MARCA} fechar={() => { setMenu(null); setCobrar(""); }} comeco={menu} marcar={cobrar} proposta={proposta} propor={setProposta} ligado={ligado} aplicou={aplicou} modo={modo} trocarModo={trocaModo} idioma={idioma} trocarIdioma={trocaIdioma} trocarMovimento={trocaMovimento} aoAbrir={abrirPlanilha} voltar={voltar} registro={registro} registrar={registra} />}
    {nota && hoje !== null && <Ficha nota={nota} hoje={hoje} regras={regras} calmo={calmo} fechar={() => { setAberta(null); }} cobrar={!tudo ? undefined : () => { setCobrar(nota.numero); setMenu("envios"); }} />}
    {viva && mudou.size > 0 && <div className="novidade" role="status"><Simbolo classe="giro" /><span>{t(mudou.size === 1 ? "A planilha mudou. {0} nota atualizada" : "A planilha mudou. {0} notas atualizadas", mudou.size)}</span></div>}
    {arrasta && <div className="solte"><p>{t("Solte a planilha aqui")}</p></div>}
    {erro && <div className="erro" role="alert"><span>{t("{0}. Confira se é a planilha de retornos em .xlsx.", t(erro))}</span><button onClick={() => setErro("")}>{t("Fechar")}</button></div>}
  </>;
}
