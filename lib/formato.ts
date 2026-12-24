import { idiomaAtual } from "./idioma.ts";
// Valor resumido, como R$ 1,94 mi
export const curto = (v: number) => { const en = idiomaAtual() === "en", [n, u] = v >= 1e6 ? [v / 1e6, en ? "M" : " mi"] : v >= 1e3 ? [v / 1e3, en ? "K" : " mil"] : [v, ""]; return "R$ " + n.toLocaleString(en ? "en-US" : "pt-BR", { maximumFractionDigits: n < 10 && u ? 2 : 0 }) + u; };
const umaCasa = (v: number) => v.toLocaleString(idiomaAtual() === "en" ? "en-US" : "pt-BR", { maximumFractionDigits: 1 }) + "%";
export const pct = (v: number, total: number) => umaCasa(total ? Math.round((v / total) * 1000) / 10 : 0);
// Porcentagens de um grupo inteiro, com uma casa, que sempre somam 100%
export function partes(l: number[]): string[] {
  const total = l.reduce((a, b) => a + b, 0); if (!total) return l.map(() => "0%");
  const bruto = l.map(v => (v / total) * 1000), base = bruto.map(Math.floor), resto = 1000 - base.reduce((a, b) => a + b, 0);
  bruto.map((v, i) => [v - base[i], i]).sort((a, b) => b[0] - a[0]).slice(0, resto).forEach(([, i]) => base[i]++);
  return base.map(v => umaCasa(v / 10));
}
export const simbolica = (operacao: string) => /SIMB/i.test(operacao);
const MESES = [["janeiro", "January"], ["fevereiro", "February"], ["março", "March"], ["abril", "April"], ["maio", "May"], ["junho", "June"], ["julho", "July"], ["agosto", "August"], ["setembro", "September"], ["outubro", "October"], ["novembro", "November"], ["dezembro", "December"]];
export const nomeMes = (m: number) => MESES[m][idiomaAtual() === "en" ? 1 : 0];
export const mesDe = (dia: number) => { const d = new Date(dia * 864e5); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const rotuloMes = (m: number) => String((m % 12) + 1).padStart(2, "0") + "/" + String(Math.floor(m / 12)).slice(2);
