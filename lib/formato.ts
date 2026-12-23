import { idiomaAtual } from "./idioma.ts";
// Valor resumido, como R$ 1,94 mi
export const curto = (v: number) => { const en = idiomaAtual() === "en", [n, u] = v >= 1e6 ? [v / 1e6, en ? "M" : " mi"] : v >= 1e3 ? [v / 1e3, en ? "K" : " mil"] : [v, ""]; return "R$ " + n.toLocaleString(en ? "en-US" : "pt-BR", { maximumFractionDigits: n < 10 && u ? 2 : 0 }) + u; };
export const pct = (v: number, total: number) => (total ? Math.round((v / total) * 100) : 0) + "%";
export const simbolica = (operacao: string) => /SIMB/i.test(operacao);
const MESES = [["janeiro", "January"], ["fevereiro", "February"], ["março", "March"], ["abril", "April"], ["maio", "May"], ["junho", "June"], ["julho", "July"], ["agosto", "August"], ["setembro", "September"], ["outubro", "October"], ["novembro", "November"], ["dezembro", "December"]];
export const nomeMes = (m: number) => MESES[m][idiomaAtual() === "en" ? 1 : 0];
export const mesDe = (dia: number) => { const d = new Date(dia * 864e5); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const rotuloMes = (m: number) => String((m % 12) + 1).padStart(2, "0") + "/" + String(Math.floor(m / 12)).slice(2);
