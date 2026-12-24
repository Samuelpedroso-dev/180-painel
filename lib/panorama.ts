import { CORES, NOMES, type Situacao, type Vista } from "./regras.ts";
import { curto, mesDe, partes, rotuloMes, simbolica } from "./formato.ts";
import { t } from "./idioma.ts";
// Calcula onde cada nota fica em cada cena do panorama. Sem desenho aqui, só posições.
export type Caixa = { x: number; y: number; w: number; h: number };
export type Alvo = Caixa & { cor: string; oco?: boolean; a: number };
export type Rotulo = { x: number; y: number; w: number; nome: string; valor: string; meio?: boolean; fino?: boolean; pilha?: boolean };
export type Cena = { alvos: Map<string, Alvo>; rotulos: Rotulo[]; meses?: { de: number; larg: number; x: number } };
type Grupo = { nome: string; valor: string; l: Vista[]; cor: (v: Vista) => string; oco?: (v: Vista) => boolean };
export const CENAS = ["Retorno", "Situação", "Idade", "Fornecedores", "Remessa", "Meses", "Previsão"] as const;
export const COR_SIT: Record<Situacao, string> = { cobrar: "#0868a2", conferir: "#f2a03d", aguardando: "#5eaee0", prazo: "#c3d5e3", vencida: "#d63a2f", retornada: "#ffffff" };
export const FAIXAS = ["até 80 dias", "81 a 120", "121 a 160", "161 a 180", "acima de 180"];
export const soma = (l: Vista[]) => l.reduce((s, v) => s + v.saldo, 0);
// O número leva o nome junto, para não ser lido como porcentagem
const quantas = (n: number, p: string) => `${n} ${t(n === 1 ? "nota" : "notas")} (${p})`;
const TIT = 30, VAO = 3, porNivel = (v: Vista) => CORES[v.nivel];

// Blocos iguais, em grupos um embaixo do outro, no maior tamanho que couber
function blocos(gs: Grupo[], c: Caixa): Cena {
  const grupos = gs.filter(g => g.l.length), folga = 14; let s = 64, cols = 1;
  for (; s > 4; s--) { cols = Math.max(1, Math.floor(c.w / s)); if (grupos.reduce((h, g) => h + Math.ceil(g.l.length / cols) * s + TIT + folga, 0) <= c.h) break; }
  const alvos = new Map<string, Alvo>(), rotulos: Rotulo[] = []; let y = c.y + Math.max(0, (c.h - grupos.reduce((h, g) => h + Math.ceil(g.l.length / cols) * s + TIT + folga, 0)) / 2);
  for (const g of grupos) { if (g.nome) rotulos.push({ x: c.x, y, w: c.w, nome: g.nome, valor: g.valor }); y += TIT; g.l.forEach((v, i) => alvos.set(v.numero, { x: c.x + (i % cols) * s, y: y + Math.floor(i / cols) * s, w: s - VAO, h: s - VAO, cor: g.cor(v), oco: g.oco?.(v), a: 1 })); y += Math.ceil(g.l.length / cols) * s + folga; }
  return { alvos, rotulos };
}
// Uma faixa por grupo, com a largura no tamanho do saldo e cada nota como uma fatia
function faixas(gs: Grupo[], c: Caixa): Cena {
  const max = Math.max(1, ...gs.map(g => soma(g.l))), alto = Math.min(110, c.h / gs.length), alvos = new Map<string, Alvo>(), rotulos: Rotulo[] = [], topo = c.y + (c.h - alto * gs.length) / 2;
  gs.forEach((g, i) => { const y = topo + i * alto; rotulos.push({ x: c.x, y, w: c.w, nome: g.nome, valor: g.valor }); let x = c.x; const larg = (soma(g.l) / max) * c.w, vao = larg / Math.max(1, g.l.length) > 6 ? 2 : larg / Math.max(1, g.l.length) > 2.5 ? 1 : 0;
    for (const v of [...g.l].sort((a, b) => b.saldo - a.saldo)) { const w = (v.saldo / max) * c.w; alvos.set(v.numero, { x, y: y + TIT, w: Math.max(.6, w - vao), h: alto - TIT - 14, cor: g.cor(v), a: 1 }); x += w; } });
  return { alvos, rotulos };
}
// Mapa de áreas proporcionais ao valor
function mosaico<T>(itens: { d: T; v: number }[], c: Caixa): { d: T; c: Caixa }[] {
  const r: { d: T; c: Caixa }[] = [], fila = itens.filter(i => i.v > 0).sort((a, b) => b.v - a.v), total = fila.reduce((s, i) => s + i.v, 0); let { x, y, w, h } = c; const esc = (c.w * c.h) / (total || 1); let i = 0;
  while (i < fila.length) {
    const lado = Math.min(w, h); let linha: typeof fila = [], area = 0, pior = Infinity;
    for (let j = i; j < fila.length; j++) { const nova = area + fila[j].v * esc, esp = nova / lado, teste = [...linha, fila[j]], p = Math.max(...teste.map(k => { const o = (k.v * esc) / esp; return Math.max(o / esp, esp / o); })); if (p > pior) break; pior = p; linha = teste; area = nova; }
    const esp = area / lado; let q = 0; for (const k of linha) { const o = (k.v * esc) / esp; r.push({ d: k.d, c: w >= h ? { x, y: y + q, w: esp, h: o } : { x: x + q, y, w: o, h: esp } }); q += o; }
    if (w >= h) { x += esp; w -= esp; } else { y += esp; h -= esp; } i += linha.length;
  }
  return r;
}
function areas(gs: Grupo[], c: Caixa): Cena {
  const alvos = new Map<string, Alvo>(), rotulos: Rotulo[] = [];
  for (const { d: g, c: b } of mosaico(gs.map(d => ({ d, v: soma(d.l) })), c)) { rotulos.push({ x: b.x, y: b.y, w: b.w - 10, nome: g.nome, valor: b.w < 130 ? g.valor.match(/\((.*)\)/)?.[1] ?? g.valor : g.valor, pilha: true });
    for (const { d: v, c: k } of mosaico(g.l.map(d => ({ d, v: d.saldo })), { x: b.x, y: b.y + TIT + 16, w: Math.max(4, b.w - 14), h: Math.max(4, b.h - TIT - 28) })) { const f = Math.min(2, k.w * .2, k.h * .2); alvos.set(v.numero, { x: k.x, y: k.y, w: k.w - f, h: k.h - f, cor: g.cor(v), a: 1 }); } }
  return { alvos, rotulos };
}
function meses(l: Vista[], c: Caixa, cor: (v: Vista) => string): Cena {
  const m = new Map<number, Vista[]>(); for (const v of l) { const k = mesDe(v.limite); m.set(k, [...(m.get(k) ?? []), v]); }
  const de = Math.min(...m.keys()), n = Math.max(...m.keys()) - de + 1, larg = c.w / n, util = larg * .82, pico = Math.max(...[...m.values()].map(x => x.length)), h = c.h - 70; let s = Math.min(46, util), k = 1;
  for (; s > 3; s -= .5) { k = Math.max(1, Math.floor(util / s)); if (Math.ceil(pico / k) * s <= h) break; }
  const alvos = new Map<string, Alvo>(), rotulos: Rotulo[] = [], chao = c.y + c.h - 52;
  for (let i = 0; i < n; i++) { const g = (m.get(de + i) ?? []).sort((a, b) => a.limite - b.limite), x = c.x + i * larg, w = Math.min(k, Math.max(1, g.length)) * s; g.forEach((v, j) => alvos.set(v.numero, { x: x + (larg - w) / 2 + (j % k) * s, y: chao - (Math.floor(j / k) + 1) * s, w: s - Math.min(VAO, s * .25), h: s - Math.min(VAO, s * .25), cor: cor(v), a: 1 }));
    rotulos.push({ x: x + larg / 2, y: chao + 8, w: larg, nome: larg < 44 && i % 2 ? "" : rotuloMes(de + i), valor: "", meio: true }); if (g.length) rotulos.push({ x: x + larg / 2, y: chao - Math.ceil(g.length / k) * s - 30, w: larg, nome: "", valor: String(g.length), meio: true });
    if (g.length && larg >= 44) rotulos.push({ x: x + larg / 2, y: chao + 26, w: larg, nome: "", valor: curto(soma(g)).replace("R$ ", ""), meio: true, fino: true }); }
  return { alvos, rotulos, meses: { de, larg, x: c.x } };
}

export type Dados = { todas: Vista[]; abertas: Vista[]; total: number; idades: Grupo[]; situacoes: Grupo[]; fornecedores: Grupo[]; tipos: Grupo[] };
export function agrupar(todas: Vista[]): Dados {
  const abertas = todas.filter(v => v.situacao !== "retornada").sort((a, b) => b.idade - a.idade), total = soma(abertas);
  const conta = (nome: string, l: Vista[], cor: (v: Vista) => string): Grupo => ({ nome, valor: "", l, cor }), valor = (nome: string, l: Vista[]): Grupo => ({ nome, valor: "", l, cor: porNivel });
  const f = new Map<string, Vista[]>(); for (const v of abertas) f.set(v.fornecedor, [...(f.get(v.fornecedor) ?? []), v]); const ord = [...f].sort((a, b) => soma(b[1]) - soma(a[1])), resto = ord.slice(5);
  // A porcentagem sai do grupo inteiro de uma vez, para a soma fechar em 100%
  const porNota = (g: Grupo[]) => { const p = partes(g.map(x => x.l.length)); return g.map((x, i) => ({ ...x, valor: quantas(x.l.length, p[i]) })); }, porSaldo = (g: Grupo[]) => { const p = partes(g.map(x => soma(x.l))); return g.map((x, i) => ({ ...x, valor: `${curto(soma(x.l))} (${p[i]})` })); };
  return { todas, abertas, total, situacoes: porNota((["cobrar", "aguardando", "conferir", "vencida", "prazo"] as Situacao[]).map(s => conta(t(NOMES[s]), abertas.filter(v => v.situacao === s), v => COR_SIT[v.situacao]))), idades: porSaldo(FAIXAS.map((x, i) => valor(t(x), abertas.filter(v => v.nivel === i)))),
    fornecedores: porSaldo([...ord.slice(0, 5).map(([x, l]) => valor(x, l)), ...(resto.length ? [valor(t("Outros {0}", resto.length), resto.flatMap(x => x[1]))] : [])]), tipos: porNota([conta(t("Industrialização"), abertas.filter(v => !simbolica(v.operacao)), porNivel), conta(t("Simbólica"), abertas.filter(v => simbolica(v.operacao)), porNivel)]) };
}
export function montar(k: number, d: Dados, c: Caixa, hoje: number): Cena {
  if (!d.abertas.length || k === 0) { const voltou = d.todas.filter(v => v.situacao === "retornada"), p = partes([voltou.length, d.abertas.length]); return blocos([{ nome: t("Já retornaram"), valor: quantas(voltou.length, p[0]), l: voltou, cor: () => "#063553", oco: () => true }, { nome: t("Ainda em aberto"), valor: quantas(d.abertas.length, p[1]), l: d.abertas, cor: () => "#0868a2" }], c); }
  return k === 1 ? blocos(d.situacoes, c) : k === 2 ? faixas(d.idades, c) : k === 3 ? areas(d.fornecedores, c) : k === 4 ? blocos(d.tipos, c) : meses(d.abertas, c, v => (v.limite < hoje ? "#d63a2f" : k === 5 ? "#0868a2" : "#c3d5e3"));
}
