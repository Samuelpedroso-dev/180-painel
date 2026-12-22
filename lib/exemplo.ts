import type { Nota } from "./regras.ts";
import { util } from "./regras.ts";
// Dados inventados, sempre calculados a partir de hoje para o exemplo não envelhecer
const FORNECEDORES = ["Torno Fictício", "Caldeiraria Modelo", "Usinagem Exemplo", "Solda Imaginária", "Fresa Inventada", "Metal de Mentira", "Polimento Amostra", "Flange Teste", "Corte Hipotético", "Têmpera Simulada", "Eixo Ilustrativo"];
const PESO = [19, 15, 13, 11, 9, 8, 7, 5, 4, 3, 2];
export function exemplo(hoje: number): Nota[] {
  let s = 4711; const a = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const notas: Nota[] = []; const soma = PESO.reduce((x, y) => x + y, 0);
  for (let i = 0; i < 118; i++) {
    let p = a() * soma, f = 0; while (p > PESO[f]) { p -= PESO[f]; f++; }
    const idade = Math.round(a() < 0.42 ? 4 + a() * 78 : a() < 0.94 ? 80 + Math.pow(a(), 1.35) * 101 : 181 + a() * 26);
    let emissao = hoje - idade; while (!util(emissao)) emissao--;
    const real = hoje - emissao, v = a(), envios: number[] = [];
    if (real >= 84 && a() > 0.42) { let d = emissao + 82 + Math.floor(a() * 6); while (d <= hoje && envios.length < 6) { if (util(d)) envios.push(d); d += 3 + Math.floor(a() * 9); } }
    const saldo = Math.round((600 + Math.pow(a(), 3) * 68000) * 100) / 100, completa = a() > 0.3;
    notas.push({ numero: String(40100 + i * 7 + Math.floor(a() * 6)), fornecedor: FORNECEDORES[f], emissao, saldo, operacao: a() > 0.8 ? "Remessa simbólica" : "Remessa para industrialização",
      retornada: v < 0.13, ativa: true, conferir: v > 0.94 ? (a() > 0.5 ? "Retorno encontrado, NF " + (900 + i) : "Fornecedor respondeu") : "", temEmail: a() > 0.03,
      referencia: completa ? "MAT " + (3000 + i * 3) : "", total: completa ? Math.round(saldo * (1 + a()) * 100) / 100 : null, envios });
  }
  return notas;
}
