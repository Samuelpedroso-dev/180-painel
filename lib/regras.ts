import { idiomaAtual } from "./idioma.ts";
// Regras de cobrança, as mesmas usadas pelo script da planilha. Datas são dias inteiros desde 1970.
export type Situacao = "cobrar" | "aguardando" | "conferir" | "prazo" | "vencida" | "retornada";
export type Nivel = 0 | 1 | 2 | 3 | 4;
export type Nota = {
  numero: string; fornecedor: string; emissao: number; saldo: number; operacao: string;
  retornada: boolean; ativa: boolean; conferir: string; temEmail: boolean; referencia: string; total: number | null; envios: number[]; resposta?: string; origem?: string; donoOrigem?: string; semPdf?: boolean;
};
export type Regras = { prazo: number; inicio: number; repetir: number; maximo: number; abre?: number; fecha?: number };
export type Vista = Nota & { idade: number; restam: number; limite: number; situacao: Situacao; nivel: Nivel; falta: string[]; ultimo: number | null };

export const PADRAO: Regras = { prazo: 180, inicio: 80, repetir: 2, maximo: 5 };
export const CORES = ["#c3d5e3", "#5eaee0", "#0868a2", "#063553", "#d63a2f"] as const;
// Sobre o azul escuro a escala se inverte, e o mais velho é o mais claro
export const CORES_ESCURO = ["#5a9dca", "#a5daf8", "#d9effb", "#ffffff", "#ff8273"] as const;
export const NOMES: Record<Situacao, string> = { cobrar: "Para cobrar", aguardando: "Aguardando resposta", conferir: "Para conferir", prazo: "No prazo", vencida: "Passou do prazo", retornada: "Retornada" };

const FERIADOS = ["01/01", "21/04", "01/05", "09/07", "07/09", "12/10", "02/11", "15/11", "20/11", "25/12", "2026-02-16", "2026-02-17", "2026-04-03", "2026-06-04", "2027-02-08", "2027-02-09", "2027-03-26", "2027-05-27"];
export const diaDe = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const iso = (dia: number) => new Date(dia * 864e5).toISOString().slice(0, 10);
const MES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const data = (dia: number, ano = true) => { const t = iso(dia); if (idiomaAtual() === "en") return Number(t.slice(8)) + " " + MES[Number(t.slice(5, 7)) - 1] + (ano ? " " + t.slice(0, 4) : ""); return t.slice(8) + "/" + t.slice(5, 7) + (ano ? "/" + t.slice(0, 4) : ""); };
export const reais = (v: number) => "R$ " + v.toLocaleString(idiomaAtual() === "en" ? "en-US" : "pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const util = (dia: number) => { const t = iso(dia), s = new Date(dia * 864e5).getUTCDay(); return s > 0 && s < 6 && !FERIADOS.includes(t) && !FERIADOS.includes(t.slice(8) + "/" + t.slice(5, 7)); };
export const uteisEntre = (de: number, ate: number) => { let n = 0; for (let d = de + 1; d <= ate; d++) if (util(d)) n++; return n; };
export const nivelDe = (idade: number): Nivel => (idade > 180 ? 4 : idade > 160 ? 3 : idade > 120 ? 2 : idade > 80 ? 1 : 0);

// O que a planilha diz sobre o retorno. Só RETORNAD conta como retornada, qualquer outro texto espera uma pessoa
export function lerRetorno(decisao: string, pendencia: string, achado: string, resposta: string): { retornada: boolean; conferir: string } {
  const p = pendencia.trim().toUpperCase(), nao = { retornada: false, conferir: "" };
  if (decisao === "Retornou") return { retornada: true, conferir: "" };
  if (p.startsWith("SAIU")) return { retornada: false, conferir: "Saiu da entrada" };
  if (decisao === "Ainda falta") return nao;
  if (p.startsWith("RETORNAD")) return { retornada: true, conferir: "" };
  if (!p.startsWith("PENDENTE")) return { retornada: false, conferir: "Na planilha, " + (p ? p.charAt(0) + p.slice(1).toLowerCase() : "pendência em branco") };
  return { retornada: false, conferir: achado ? "Retorno encontrado, " + achado : / em XML$/.test(resposta) ? "Fornecedor respondeu, " + resposta : "" };
}
export function ver(n: Nota, hoje: number, r: Regras): Vista {
  const idade = hoje - n.emissao, ultimo = n.envios.length ? Math.max(...n.envios) : null;
  const situacao: Situacao = n.retornada ? "retornada" : n.conferir ? "conferir" : idade > r.prazo ? "vencida" : idade <= r.inicio ? "prazo"
    : ultimo !== null && uteisEntre(ultimo, hoje) < r.repetir ? "aguardando" : "cobrar";
  const falta = [n.referencia ? "" : "referência", n.total === null ? "valor total" : "", n.temEmail ? "" : "email", n.semPdf ? "PDF" : ""].filter(Boolean);
  return { ...n, idade, restam: r.prazo - idade, limite: n.emissao + r.prazo, situacao, nivel: nivelDe(idade), falta, ultimo };
}

// Ordem da fila: acima de 160 dias, depois quem nunca foi cobrado, depois o último contato mais antigo, depois a idade
export type Item = { nota: Nota; ultimo: number | null };
export function fila(itens: Item[], dia: number, r: Regras): Item[] {
  const apta = ({ nota, ultimo }: Item) => { const i = dia - nota.emissao; return !nota.retornada && !nota.conferir && nota.ativa && nota.temEmail && !nota.semPdf && i > r.inicio && i <= r.prazo && (ultimo === null || uteisEntre(ultimo, dia) >= r.repetir); };
  const chave = ({ nota, ultimo }: Item) => { const i = dia - nota.emissao; return [i > 160 ? 0 : 1, ultimo === null ? 0 : 1, ultimo ?? 0, -i]; };
  return itens.filter(apta).sort((a, b) => { const x = chave(a), y = chave(b); for (let j = 0; j < 4; j++) if (x[j] !== y[j]) return x[j] - y[j]; return 0; });
}

export type Dia = { dia: number; envios: { numero: string; nivel: Nivel; primeira: boolean }[]; espera: number };
export type Simulacao = { dias: Dia[]; emails: number; todasEm: number | null; semCobranca: string[]; vencem: number };
// Simula os próximos dias úteis supondo que ninguém responde
export function simular(notas: Nota[], hoje: number, r: Regras, quantos = 20): Simulacao {
  const itens: Item[] = notas.map(nota => ({ nota, ultimo: nota.envios.length ? Math.max(...nota.envios) : null }));
  const dias: Dia[] = []; const vencidas = new Set<string>(), sem = new Set<string>(); let emails = 0, d = hoje, todasEm: number | null = null;
  const aberta = (n: Nota) => !n.retornada && !n.conferir;
  while (dias.length < quantos) {
    if (util(d)) {
      const f = fila(itens, d, r), hojeVai = f.slice(0, r.maximo), feitos = itens.filter(i => i.ultimo === d).length;
      const vao = feitos ? hojeVai.slice(0, Math.max(0, r.maximo - feitos)) : hojeVai;
      const envios = vao.map(i => ({ numero: i.nota.numero, nivel: nivelDe(d - i.nota.emissao), primeira: i.ultimo === null }));
      vao.forEach(i => { i.ultimo = d; }); emails += vao.length;
      dias.push({ dia: d, envios, espera: f.length - vao.length });
      if (todasEm === null && !f.slice(vao.length).some(i => i.ultimo === null)) todasEm = d;
    }
    d++;
    for (const { nota, ultimo } of itens) if (aberta(nota) && d - nota.emissao === r.prazo + 1) { vencidas.add(nota.numero); if (ultimo === null) sem.add(nota.numero); }
  }
  return { dias, emails, todasEm, semCobranca: [...sem], vencem: vencidas.size };
}

// O que fazer com cada nota e quem faz. A ordem põe primeiro o que depende de alguém.
export type Passo = { ordem: number; quem: "pessoa" | "sistema" | "ninguem"; curto: string; valor?: string };
export function proximo(v: Vista, r: Regras): Passo {
  if (v.situacao === "retornada") return { ordem: 9, quem: "ninguem", curto: "Nada a fazer" };
  if (v.situacao === "vencida") return { ordem: 0, quem: "pessoa", curto: "Tratar com o fiscal" };
  // Resposta sem a nota certa não para a cobrança, mas alguém precisa ler
  if (v.resposta && !v.conferir) return { ordem: 1, quem: "pessoa", curto: "Ler a resposta" };
  if (v.situacao === "conferir") return { ordem: 1, quem: "pessoa", curto: v.conferir.startsWith("Retorno") ? "Conferir o retorno" : v.conferir.startsWith("Fornecedor") ? "Ler a resposta" : "Conferir a nota" };
  if (v.situacao === "prazo") return { ordem: 6, quem: "ninguem", curto: "Entra na fila em {0}", valor: data(v.emissao + r.inicio + 1, false) };
  if (!v.temEmail) return { ordem: 2, quem: "pessoa", curto: "Cadastrar o email" };
  if (v.semPdf && v.situacao === "cobrar") return { ordem: 2, quem: "pessoa", curto: "Colocar o PDF na pasta" };
  if (!v.ativa) return { ordem: 3, quem: "pessoa", curto: "Envio desligado nesta nota" };
  return v.situacao === "aguardando" ? { ordem: 5, quem: "sistema", curto: "Esperar a resposta" } : { ordem: 4, quem: "sistema", curto: "Cobrar, já está na fila" };
}
export const podeCobrar = (v: Vista, r: Regras) => (v.situacao === "cobrar" || v.situacao === "aguardando") && v.temEmail && v.idade > r.inicio && v.idade <= r.prazo;

// Problemas da planilha. Número repetido conta uma vez só, para o saldo não dobrar.
export type Problema = { nome: string; notas: string[] };
export function revisar(notas: Nota[], hoje: number): { notas: Nota[]; problemas: Problema[] } {
  const vistas = new Set<string>(), repetidas = new Set<string>(), unicas = notas.filter(n => { if (vistas.has(n.numero)) { repetidas.add(n.numero); return false; } vistas.add(n.numero); return true; });
  const abertas = unicas.filter(n => !n.retornada), quais = (f: (n: Nota) => boolean) => abertas.filter(f).map(n => n.numero);
  return { notas: unicas, problemas: [{ nome: "Número repetido", notas: [...repetidas] }, { nome: "Emissão no futuro", notas: quais(n => n.emissao > hoje) }, { nome: "Sem fornecedor", notas: quais(n => !n.fornecedor) }, { nome: "Saldo zerado ou negativo", notas: quais(n => n.saldo <= 0) }, { nome: "Sem email", notas: quais(n => !n.temEmail) }, { nome: "Sem PDF na pasta, a cobrança não sai", notas: quais(n => !!n.semPdf) }, { nome: "Sem referência", notas: quais(n => !n.referencia) }, { nome: "Sem valor total", notas: quais(n => n.total === null) }].filter(p => p.notas.length) };
}
