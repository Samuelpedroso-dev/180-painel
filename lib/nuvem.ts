// Fala direto com o Microsoft 365 pela conta de quem abriu o painel. Lê a planilha no OneDrive e manda o pedido de cobrança. Nada passa pelo servidor do site.
import type { Alca } from "./aovivo.ts";
const CLIENTE = process.env.NEXT_PUBLIC_CLIENTE ?? "", TENANT = process.env.NEXT_PUBLIC_TENANT ?? "", ARQUIVO = process.env.NEXT_PUBLIC_ARQUIVO ?? "", ESCOPO = "openid offline_access Files.Read Mail.Send";
export const NUVEM = !!(CLIENTE && TENANT && ARQUIVO);
const BASE = "https://login.microsoftonline.com/" + TENANT + "/oauth2/v2.0/", VOLTA = "180.volta", CHAVE = "180.token";
type Token = { acesso: string; renova: string; fim: number };
const pega = (k: string) => { try { return JSON.parse(sessionStorage.getItem(k) ?? "null"); } catch { return null; } }, poe = (k: string, v: unknown) => { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch {} };
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), sorte = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const casa = () => location.origin + "/";
// Precisa de clique quando a Microsoft pede senha, segunda etapa ou autorização
export class PrecisaEntrar extends Error { constructor(m = "Entre com a sua conta Microsoft para abrir a planilha") { super(m); } }
export async function entrarMicrosoft(calado: boolean, email = "") {
  const verifica = sorte(), estado = sorte(), desafio = b64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifica)))); poe(VOLTA, { verifica, estado, calado });
  location.assign(BASE + "authorize?" + new URLSearchParams({ client_id: CLIENTE, response_type: "code", redirect_uri: casa(), response_mode: "fragment", scope: ESCOPO, state: estado, code_challenge: desafio, code_challenge_method: "S256", ...(calado ? { prompt: "none" } : {}), ...(email.includes("@") ? { login_hint: email } : {}) }));
}
async function troca(corpo: Record<string, string>): Promise<string> {
  const r = await fetch(BASE + "token", { method: "POST", body: new URLSearchParams({ client_id: CLIENTE, scope: ESCOPO, ...corpo }) }), d = await r.json(); if (!r.ok) { poe(CHAVE, null); throw new PrecisaEntrar(); }
  poe(CHAVE, { acesso: d.access_token, renova: d.refresh_token ?? "", fim: Date.now() + (d.expires_in - 120) * 1000 } satisfies Token); return d.access_token;
}
let correndo: Promise<string> | null = null;
const token = () => (correndo ??= (async () => { const k = pega(CHAVE) as Token | null; if (k && k.fim > Date.now()) return k.acesso; if (k?.renova) return troca({ grant_type: "refresh_token", refresh_token: k.renova }); throw new PrecisaEntrar(); })().finally(() => { correndo = null; }));
export const esquecer = () => { poe(CHAVE, null); poe(VOLTA, null); };
// Devolve a planilha pronta para acompanhar. false quando a página vai sair para a Microsoft e voltar sozinha
export async function conectar(email: string): Promise<Alca | false> {
  const h = new URLSearchParams(location.hash.slice(1)), v = pega(VOLTA) as { verifica: string; estado: string; calado: boolean } | null;
  if (h.get("state")) { history.replaceState(null, "", location.pathname); poe(VOLTA, null); if (!v || v.estado !== h.get("state")) throw new PrecisaEntrar(); const c = h.get("code"); if (!c) throw new PrecisaEntrar(/consent|AADSTS65|AADSTS90094/.test((h.get("error") ?? "") + (h.get("error_description") ?? "")) && !v.calado ? "A TI precisa autorizar o painel a ler a planilha" : undefined); await troca({ grant_type: "authorization_code", code: c, redirect_uri: casa(), code_verifier: v.verifica }); }
  else if (!pega(CHAVE)) { await entrarMicrosoft(true, email); return false; }
  let marca = "", ultimo: File | null = null; const item = "https://graph.microsoft.com/v1.0/shares/u!" + b64(new TextEncoder().encode(ARQUIVO)) + "/driveItem?$select=name,eTag,lastModifiedDateTime,@microsoft.graph.downloadUrl";
  return { name: "Central de Retornos", getFile: async () => {
    const r = await fetch(item, { headers: { Authorization: "Bearer " + await token() }, cache: "no-store" }); if (r.status === 401) { poe(CHAVE, null); throw new PrecisaEntrar(); } if (r.status === 403 || r.status === 404) throw new Error("A sua conta não tem acesso à Central de Retornos"); if (!r.ok) throw new Error("O OneDrive não respondeu. Tente de novo");
    const d = await r.json(); if (ultimo && d.eTag === marca) return ultimo; const f = await fetch(d["@microsoft.graph.downloadUrl"]); if (!f.ok) throw new Error("O OneDrive não respondeu. Tente de novo");
    ultimo = new File([await f.blob()], d.name, { lastModified: Date.parse(d.lastModifiedDateTime) }); marca = d.eTag; return ultimo; } };
}
// O pedido vai como mensagem da própria pessoa, e o fluxo ComandosPainel executa. O script da planilha confere tudo de novo
export async function pedirCobranca(para: string, assunto: string): Promise<void> {
  let r: Response; try { r = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", { method: "POST", headers: { Authorization: "Bearer " + await token(), "Content-Type": "application/json" }, body: JSON.stringify({ message: { subject: assunto, body: { contentType: "Text", content: "Comando do painel 180." }, toRecipients: [{ emailAddress: { address: para } }] }, saveToSentItems: false }) }); }
  catch (e) { throw e instanceof PrecisaEntrar ? e : new Error("Sem conexão. Tente de novo"); }
  if (!r.ok) throw new Error(r.status === 403 ? "A TI precisa autorizar o painel a enviar pela sua conta" : "O envio falhou agora. Tente de novo");
}
