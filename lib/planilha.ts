import type { Nota, Regras } from "./regras.ts";
import { PADRAO } from "./regras.ts";
// Lê o .xlsx dentro do navegador. Nada é enviado para servidor nenhum e nada fica guardado.
type Linha = string[];
async function abrir(buf: ArrayBuffer) {
  const b = new Uint8Array(buf), v = new DataView(buf); let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("Este arquivo não é uma planilha .xlsx");
  const mapa = new Map<string, () => Promise<string>>(); let p = v.getUint32(e + 16, true);
  for (let i = 0; i < v.getUint16(e + 10, true); i++) {
    const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), ini = v.getUint32(p + 42, true);
    const nome = new TextDecoder().decode(b.subarray(p + 46, p + 46 + n)), de = ini + 30 + v.getUint16(ini + 26, true) + v.getUint16(ini + 28, true);
    mapa.set(nome, () => { const parte = new Blob([b.slice(de, de + tam)]); return metodo ? new Response(parte.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() : parte.text(); });
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return mapa;
}
const xml = (t: string) => new DOMParser().parseFromString(t, "application/xml");
const tags = (d: Document | Element, t: string) => Array.from(d.getElementsByTagName(t));
const texto = (e: Element) => tags(e, "t").filter(t => t.parentElement?.tagName !== "rPh").map(t => t.textContent ?? "").join("");
const coluna = (ref: string) => [...ref.replace(/\d/g, "")].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;

export async function lerPlanilha(arquivo: File): Promise<{ notas: Nota[]; regras: Regras; ligado: boolean | null }> {
  const z = await abrir(await arquivo.arrayBuffer()); const parte = async (n: string) => { const f = z.get(n); return f ? xml(await f()) : null; };
  const livro = await parte("xl/workbook.xml"), rels = await parte("xl/_rels/workbook.xml.rels"), ss = await parte("xl/sharedStrings.xml");
  if (!livro || !rels) throw new Error("Não consegui ler esta planilha");
  const textos = ss ? tags(ss, "si").map(texto) : [];
  const aba = async (nome: string): Promise<Linha[]> => {
    const s = tags(livro, "sheet").find(x => x.getAttribute("name") === nome); if (!s) return [];
    const alvo = tags(rels, "Relationship").find(r => r.getAttribute("Id") === s.getAttribute("r:id"))?.getAttribute("Target") ?? "";
    const d = await parte("xl/" + alvo.replace(/^\/?(xl\/)?/, "")); if (!d) return [];
    const linhas: Linha[] = []; for (const r of tags(d, "row")) { const l: Linha = []; for (const c of tags(r, "c")) { const v = tags(c, "v")[0]?.textContent ?? "", t = c.getAttribute("t"); l[coluna(c.getAttribute("r") ?? "A1")] = t === "s" ? textos[Number(v)] ?? "" : t === "inlineStr" ? texto(c) : v; } linhas[Number(r.getAttribute("r") ?? linhas.length + 1) - 1] = Array.from(l, x => x ?? ""); }
    return Array.from(linhas, x => x ?? []);
  };
  const rem = await aba("Remessas"); if (rem.length < 2) throw new Error("Não achei a aba Remessas nesta planilha");
  const cab = rem[0].map(x => x.trim()), col = (...n: string[]) => cab.findIndex(c => n.includes(c));
  const c = { n: col("Nota"), f: col("Fornecedor"), e: col("Emissão"), d: col("Decisão"), a: col("Automático"), k: col("Retorno encontrado"), r: col("Última resposta"), m1: col("Email 1"), m2: col("Email 2"), s: col("Saldo (R$)", "Saldo"), o: col("Operação"), p: col("Pendência na planilha", "Pendência") };
  // Quem edita mexe na aba Entrada Remessas. O script leva até alguns minutos para copiar, então o painel já lê de lá
  const ent = await aba("Entrada Remessas"), ce = (ent[0] ?? []).map(x => x.trim()), ei = ["NUM. NF", "DES. CLIENTE", "DT. EMISSAO", "EMAIL 01", "EMAIL 02", "SALDO", "OPERACAO SAIDA", "PENDECIA"].map(x => ce.indexOf(x));
  if (ei.every(x => x >= 0) && c.n >= 0) {
    const novas = new Map<string, Linha>(); for (const l of ent.slice(1)) { const k = (l[ei[0]] ?? "").trim(); if (k && Number(l[ei[2]]) && !novas.has(k)) novas.set(k, l); }
    const conhecidas = rem.slice(1).filter(l => l[c.n]?.trim()), vivas = conhecidas.filter(l => !(l[c.p] ?? "").startsWith("SAIU"));
    // Uma entrada muito menor que a anterior é colagem pela metade, a mesma trava do script
    if (novas.size && novas.size >= vivas.length * .7) {
      const para = [c.f, c.e, c.m1, c.m2, c.s, c.o, c.p], leva = (l: Linha, e: Linha) => para.forEach((k, j) => { const v = (e[ei[j + 1]] ?? "").trim(); if (k >= 0 && (v || k === c.p)) l[k] = v; });
      for (const l of conhecidas) { const k = l[c.n].trim(), e = novas.get(k); if (e) { leva(l, e); novas.delete(k); } else if (c.p >= 0 && !(l[c.p] ?? "").startsWith("SAIU")) l[c.p] = "SAIU DA ENTRADA, conferir"; }
      for (const [k, e] of novas) { const l: Linha = Array(cab.length).fill(""); l[c.n] = k; if (c.a >= 0) l[c.a] = "Sim"; leva(l, e); rem.push(l); }
    }
  }
  const faltam = [["Nota", c.n], ["Fornecedor", c.f], ["Emissão", c.e], ["Pendência na planilha", c.p]].filter(x => (x[1] as number) < 0).map(x => x[0]);
  if (faltam.length) throw new Error("Faltam colunas na aba Remessas, " + faltam.join(", "));
  const dia = (v: string) => Math.floor(Number(v)) - 25569, envios = new Map<string, number[]>();
  // Só contam as cobranças do ambiente em uso. Teste, Piloto e Produção têm históricos separados
  const amb = (await aba("Regras")).find(l => l[0]?.trim() === "Ambiente")?.[1]?.trim() || "Teste";
  for (const l of (await aba("Envios")).slice(1)) if (l[7] === "Enviado" && (l[8] || "Teste") === amb && l[6] !== "Aviso" && l[6] !== "Prova" && Number(l[1])) envios.set(l[2], [...(envios.get(l[2]) ?? []), dia(l[1])]);
  const extra = new Map((await aba("Complementos")).slice(1).map(l => [l[0], l] as const));
  // A aba Pendencias lista o que impede a cobrança. O painel mostra a falta do PDF
  const semPdf = new Set((await aba("Pendencias")).slice(1).filter(l => /PDF/.test(l[2] ?? "")).map(l => l[0]));
  const notas: Nota[] = [];
  for (const l of rem.slice(1)) {
    const g = (i: number) => (i < 0 ? "" : (l[i] ?? "").trim()); if (!g(c.n) || !Number(g(c.e))) continue;
    const dec = g(c.d), pend = g(c.p).toUpperCase(), x = extra.get(g(c.n)), falta = dec === "Ainda falta";
    const conferir = falta || dec === "Retornou" ? "" : pend.startsWith("SAIU") ? "Saiu da entrada" : !pend.startsWith("PENDENTE") ? "" : g(c.k) ? "Retorno encontrado, " + g(c.k) : / em XML$/.test(g(c.r)) ? "Fornecedor respondeu, " + g(c.r) : "";
    notas.push({ numero: g(c.n), fornecedor: g(c.f), emissao: dia(g(c.e)), saldo: Number(g(c.s)) || 0, operacao: g(c.o), retornada: dec === "Retornou" || (!falta && !pend.startsWith("PENDENTE") && !pend.startsWith("SAIU")), ativa: c.a < 0 || g(c.a) === "Sim",
      conferir, temEmail: (g(c.m1) + g(c.m2)).includes("@"), referencia: x?.[1] ?? "", total: x?.[2] && Number(x[2]) ? Number(x[2]) : null, envios: envios.get(g(c.n)) ?? [], resposta: falta ? "" : g(c.r), origem: x?.[4] ?? "", donoOrigem: x?.[5] ?? "", semPdf: semPdf.has(g(c.n)) });
  }
  const rg = await aba("Regras"), acha = (t: string) => rg.find(l => (l[0] ?? "").startsWith(t))?.[1];
  // As regras têm nome na planilha. Sem o nome, vale o texto da aba Regras.
  const nomeado = async (nome: string) => { const m = /^'?([^'!]+)'?!\$?([A-Z]+)\$?(\d+)$/.exec(tags(livro, "definedName").find(x => x.getAttribute("name") === nome)?.textContent ?? ""); return m ? (await aba(m[1]))[Number(m[3]) - 1]?.[coluna(m[2])] : undefined; };
  const val = async (nome: string, t: string, pad: number) => { const v = Number(await nomeado(nome) || acha(t)); return v > 0 ? v : pad; };
  const modo = await nomeado("Modo");
  return { notas, ligado: modo === "Automático" ? true : modo === "Manual" ? false : null, regras: { prazo: await val("PrazoLegal", "Prazo legal", PADRAO.prazo), inicio: await val("PrimeiroContato", "Cobrar quando", PADRAO.inicio), repetir: await val("Repetir", "Repetir a cobrança", PADRAO.repetir), maximo: await val("MaximoDia", "Máximo", PADRAO.maximo), abre: await val("HoraInicio", "Enviar no automático", 9), fecha: await val("HoraFim", "Parar o automático", 18) } };
}
