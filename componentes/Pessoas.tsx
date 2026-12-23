"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { t } from "@/lib/idioma"; import { DOMINIO, NIVEIS, convidar, mudarNivel, pessoas, remover, type Conta, type Nivel, type Pessoa } from "@/lib/empresa";
// Quem entra e o que cada um pode. Só o administrador vê esta tela, e o servidor confere de novo.
export default function Pessoas({ conta }: { conta: Conta }) {
  const [lista, setLista] = useState<Pessoa[] | null>(null), [erro, setErro] = useState(""), [novo, setNovo] = useState<{ email: string; codigo: string } | null>(null), [copiou, setCopiou] = useState(false), [tirar, setTirar] = useState(""), [nivel, setNivel] = useState<Nivel>("leitura"), [indo, setIndo] = useState(false);
  const ler = useCallback(() => pessoas().then(setLista).catch(e => setErro((e as Error).message)), []); useEffect(() => { ler(); }, [ler]);
  const faz = async (f: () => Promise<unknown>) => { setErro(""); setIndo(true); try { await f(); await ler(); } catch (e) { setErro((e as Error).message); } setIndo(false); };
  const chama = (email: string, n?: Nivel) => faz(async () => { const r = await convidar(email, n); setCopiou(false); setNovo({ email: r.email, codigo: r.codigo }); });
  const envia = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget; let m = String(new FormData(f).get("email") ?? "").trim(); if (m && !m.includes("@")) m += "@" + DOMINIO; chama(m, nivel).then(() => f.reset()); };
  const copia = async () => { if (!novo) return; try { await navigator.clipboard.writeText(t("Seu acesso ao painel 180") + "\n" + location.origin + "\n" + t("Clique em Primeiro acesso e use o email {0} com o código {1}. Ele vale por 7 dias.", novo.email, novo.codigo)); setCopiou(true); } catch { setErro("O navegador bloqueou a cópia"); } };
  return <div className="pessoas"><form className="campos" onSubmit={envia}><label><span>{t("Email")}</span><input name="email" type="text" inputMode="email" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={"nome@" + DOMINIO} required /></label>
      <label><span>{t("Nível")}</span><select value={nivel} onChange={e => setNivel(e.target.value as Nivel)}>{NIVEIS.map(([k, n, d]) => <option key={k} value={k}>{t(n)}, {t(d)}</option>)}</select></label><button className="forte" disabled={indo}>{t("Criar convite")}</button></form>
    {novo && <div className="convite" role="status"><p>{t("Convite de {0}", novo.email)}</p><b>{novo.codigo}</b><button className="leve" onClick={copia}>{t(copiou ? "Copiado" : "Copiar convite")}</button><p>{t("Aparece só agora e vale por 7 dias.")}</p></div>}
    {erro && <p className="ent-erro" role="alert">{t(erro)}</p>}
    {!lista ? !erro && <p>{t("Carregando")}</p> : <ul>{lista.map(p => { const eu = p.email === conta.email; return <li key={p.email}><div><b>{p.email}</b><span>{eu ? t("Você") : t(p.estado === "ativa" ? "Ativa" : p.estado === "convidada" ? "Convite aberto" : "Sem senha")}</span></div>
      <select aria-label={t("Nível de {0}", p.email)} value={p.nivel} disabled={eu || indo} onChange={e => faz(() => mudarNivel(p.email, e.target.value as Nivel))}>{NIVEIS.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select>
      {eu ? <span /> : tirar === p.email ? <span className="par2"><button className="leve perigo" disabled={indo} onClick={() => faz(async () => { await remover(p.email); setTirar(""); })}>{t("Confirmar remoção")}</button><button className="leve" onClick={() => setTirar("")}>{t("Cancelar")}</button></span> : <span className="par2"><button className="leve" disabled={indo} onClick={() => chama(p.email)}>{t("Nova senha")}</button><button className="leve" onClick={() => setTirar(p.email)}>{t("Remover")}</button></span>}</li>; })}</ul>}
  </div>;
}
