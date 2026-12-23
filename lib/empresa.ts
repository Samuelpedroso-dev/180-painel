// Versão da empresa. A pessoa entra com a conta Microsoft dela e o navegador lê a planilha direto do OneDrive.
// O site não tem servidor nem banco. Quem não tem permissão na planilha não vê nada.
import type { AccountInfo, IPublicClientApplication } from "@azure/msal-browser";
const TENANT = process.env.NEXT_PUBLIC_TENANT ?? "", CLIENTE = process.env.NEXT_PUBLIC_CLIENTE ?? "", PLANILHA = process.env.NEXT_PUBLIC_PLANILHA ?? "";
export const EMPRESA = process.env.NEXT_PUBLIC_EMPRESA === "1", DOMINIO = process.env.NEXT_PUBLIC_DOMINIO ?? "", temConta = !!(TENANT && CLIENTE && PLANILHA);
const ORIGEM = PLANILHA ? new URL(PLANILHA).origin : "", ESCOPO = { scopes: [ORIGEM + "/AllSites.Read"] };
let app: IPublicClientApplication | null = null, conta: AccountInfo | null = null;
const marca = (k: string, v?: string) => { try { if (v !== undefined) sessionStorage.setItem("180." + k, v); return sessionStorage.getItem("180." + k); } catch { return "1"; } };
const nunca = () => new Promise<never>(() => {}); // a página está saindo para o login

async function abrir() {
  if (app) return app; const { PublicClientApplication } = await import("@azure/msal-browser");
  const a = new PublicClientApplication({ auth: { clientId: CLIENTE, authority: "https://login.microsoftonline.com/" + TENANT, redirectUri: location.origin + "/" }, cache: { cacheLocation: "localStorage" } });
  await a.initialize(); return (app = a);
}
// Devolve o email de quem já está com a conta aberta no navegador, sem pedir nada. Vazio quando precisa clicar em entrar.
export async function reconhecer(): Promise<string> {
  if (!temConta) return ""; const a = await abrir(); let recusou = false;
  const r = await a.handleRedirectPromise().catch(e => { recusou = true; console.warn("login", (e as { errorCode?: string }).errorCode); return null; });
  conta = r?.account ?? a.getAllAccounts().find(c => c.tenantId === TENANT) ?? null;
  if (!conta && !recusou && !marca("tentou")) { marca("tentou", "1"); await a.loginRedirect({ ...ESCOPO, prompt: "none", domainHint: DOMINIO }); return nunca(); }
  if (conta && !conta.username.toLowerCase().endsWith("@" + DOMINIO)) { await a.clearCache({ account: conta }); conta = null; throw new Error("Use a sua conta @" + DOMINIO); }
  return conta?.username ?? "";
}
export async function entrar() { const a = await abrir(); await a.loginRedirect({ ...ESCOPO, prompt: "select_account", domainHint: DOMINIO }); return nunca(); }
// Sai só do painel. A conta Microsoft continua aberta no navegador.
export async function sair() { marca("tentou", "1"); if (app && conta) await app.clearCache({ account: conta }); location.reload(); }

async function pedir(caminho: string) {
  const a = await abrir(), { InteractionRequiredAuthError } = await import("@azure/msal-browser");
  const k = await a.acquireTokenSilent({ ...ESCOPO, account: conta! }).catch(async e => { if (e instanceof InteractionRequiredAuthError) { await a.acquireTokenRedirect({ ...ESCOPO, account: conta! }); return nunca(); } throw e; });
  const u = new URL(PLANILHA), rel = decodeURIComponent(u.pathname), site = rel.split("/").slice(0, 3).join("/");
  const r = await fetch(`${u.origin}${encodeURI(site)}/_api/web/GetFileByServerRelativePath(decodedurl='${encodeURIComponent(rel.replace(/'/g, "''"))}')${caminho}`, { headers: { Authorization: "Bearer " + k.accessToken, Accept: "application/json;odata=nometadata" }, cache: "no-store" });
  if ([401, 403, 404].includes(r.status)) throw new Error("A sua conta não tem acesso à planilha. Peça para o dono compartilhar com você"); if (!r.ok) throw new Error("O OneDrive não respondeu. Tente de novo"); return r;
}
export const versao = async () => ((await (await pedir("?$select=TimeLastModified")).json()) as { TimeLastModified: string }).TimeLastModified;
export const baixar = async () => new File([await (await pedir("/$value")).blob()], decodeURIComponent(PLANILHA.split("/").pop()!));
// Confere de minuto em minuto se a planilha mudou, só com a aba à vista
export function vigiarNuvem(inicio: string, mudou: (f: File) => Promise<void>, sumiu: (s: boolean) => void) {
  let visto = inicio, vivo = true, ocupado = false;
  const olha = async () => { if (!vivo || ocupado || document.hidden) return; ocupado = true; try { const v = await versao(); if (vivo && v !== visto) { await mudou(await baixar()); visto = v; } if (vivo) sumiu(false); } catch { if (vivo) sumiu(true); } ocupado = false; };
  const r = setInterval(olha, 60000); document.addEventListener("visibilitychange", olha); return () => { vivo = false; clearInterval(r); document.removeEventListener("visibilitychange", olha); };
}
