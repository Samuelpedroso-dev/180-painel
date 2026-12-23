// Preferências guardadas no navegador. O prefixo evita misturar com outros sites do mesmo endereço github.io
const chave = (k: string) => "180." + k;
export const ler = (k: string): string | null => { try { return localStorage.getItem(chave(k)) ?? localStorage.getItem(k); } catch { return null; } };
export const gravar = (k: string, v: string) => { try { localStorage.setItem(chave(k), v); } catch {} };
export const lerJson = <T,>(k: string, padrao: T): T => { try { return (JSON.parse(ler(k) ?? "null") as T | null) ?? padrao; } catch { return padrao; } };
