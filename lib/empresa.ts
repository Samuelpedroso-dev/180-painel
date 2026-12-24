import type { Marca } from "./email";
// Versão da empresa. O acesso tem níveis, e as notas nunca passam pelo site: a planilha é lida no próprio navegador.
export const EMPRESA = process.env.NEXT_PUBLIC_EMPRESA === "1", DOMINIO = process.env.NEXT_PUBLIC_DOMINIO ?? "";
// Demonstração. Qualquer email e senha entram, a senha não sai do navegador e o cadastro de acessos fica de fora
export const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
const CHAVE = "180.demo", lerDemo = (): Conta | null => { try { return JSON.parse(sessionStorage.getItem(CHAVE) ?? "null"); } catch { return null; } }, porDemo = (c: Conta | null) => { try { if (c) sessionStorage.setItem(CHAVE, JSON.stringify(c)); else sessionStorage.removeItem(CHAVE); } catch {} };
export type Nivel = "admin" | "equipe" | "leitura"; export type Conta = { email: string; nivel: Nivel }; export type Pessoa = Conta & { estado: string };
export const NIVEIS: [Nivel, string, string][] = [["admin", "Administrador", "cobra, muda as regras e cuida dos acessos"], ["equipe", "Equipe", "vê o painel, a planilha e os fluxos"], ["leitura", "Leitura", "só vê o painel"]];
async function pedir<T>(acao: string, corpo: unknown = {}): Promise<T> {
  let r: Response; try { r = await fetch("/api/acesso?acao=" + acao, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo), cache: "no-store" }); } catch { throw new Error("Sem conexão. Tente de novo"); }
  const d = await r.json().catch(() => ({ erro: "O acesso falhou agora. Tente de novo" })) as T & { erro?: string }; if (!r.ok) throw Object.assign(new Error(d.erro), { status: r.status }); return d;
}
// null quando não há sessão. Falha de rede vira erro, para não derrubar quem está dentro
export const eu = async (): Promise<Conta | null> => { if (DEMO) return lerDemo(); try { return await pedir<Conta>("eu"); } catch (e) { if ((e as { status?: number }).status === 401) return null; throw e; } };
export const entrar = async (email: string, senha: string): Promise<Conta> => { if (!DEMO) return pedir<Conta>("entrar", { email, senha }); const c: Conta = { email, nivel: "admin" }; porDemo(c); return c; };
export const criarSenha = (email: string, convite: string, senha: string) => pedir<Conta>("criarSenha", { email, convite, senha });
export const sair = async () => { if (DEMO) porDemo(null); else await pedir("sair"); }, trocarSenha = (atual: string, senha: string) => pedir<Conta>("trocarSenha", { atual, senha });
export const pessoas = async () => (await pedir<{ pessoas: Pessoa[] }>("pessoas")).pessoas, convidar = (email: string, nivel?: Nivel) => pedir<Conta & { codigo: string }>("convidar", { email, nivel });
export const mudarNivel = (email: string, nivel: Nivel) => pedir<Conta>("nivel", { email, nivel }), remover = (email: string) => pedir("remover", { email });
// O pedido sai por dentro do site. O servidor repassa ao fluxo, que envia pela caixa da empresa
export type Comando = { para: string; prefixo: string; minutos: number; envia: string };
export const COMANDO: Comando | null = process.env.NEXT_PUBLIC_COMANDO ? JSON.parse(process.env.NEXT_PUBLIC_COMANDO) : null;
export async function mandarComando(comando: string): Promise<void> {
  let r: Response; try { r = await fetch("/api/comando", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ comando }), cache: "no-store" }); } catch { throw new Error("Sem conexão. Tente de novo"); }
  if (!r.ok) throw new Error((await r.json().catch(() => null) as { erro?: string } | null)?.erro ?? "O envio falhou agora. Tente de novo");
}
// As imagens do email entram na prévia já embutidas, igual ao email que sai
let guardadaMarca: Promise<Marca> | null = null;
export const marcaReal = (): Promise<Marca> => guardadaMarca ??= (async () => {
  const x = JSON.parse(process.env.NEXT_PUBLIC_MARCA ?? "{}") as Marca, traz = async (n: string) => { const b = await (await fetch("/email/" + n)).blob(); return new Promise<string>(ok => { const l = new FileReader(); l.onload = () => ok(String(l.result)); l.readAsDataURL(b); }); };
  const [logo, rodape, icone, ...capas] = await Promise.all(["logo.png", "rodape.png", "icone.png", "capa1.jpg", "capa2.jpg", "capa3.jpg"].map(traz)); return { ...x, logo, rodape, icone, capas };
})().catch(e => { guardadaMarca = null; throw e; });
