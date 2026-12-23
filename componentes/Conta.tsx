"use client";
import { useState, type FormEvent } from "react";
import { t } from "@/lib/idioma"; import { DEMO, NIVEIS, trocarSenha, type Conta as Dados } from "@/lib/empresa";
export default function Conta({ conta, sair }: { conta: Dados; sair: () => void }) {
  const [aberto, setAberto] = useState(false), [diz, setDiz] = useState<{ texto: string; ok: boolean } | null>(null), [indo, setIndo] = useState(false);
  const envia = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget, d = new FormData(f); setIndo(true); setDiz(null); try { await trocarSenha(String(d.get("atual")), String(d.get("senha"))); setDiz({ texto: "Senha trocada", ok: true }); setAberto(false); } catch (x) { setDiz({ texto: (x as Error).message, ok: false }); } setIndo(false); };
  return <div><h3>{t("Conta")}</h3><p>{conta.email}, {t(NIVEIS.find(n => n[0] === conta.nivel)![1])}</p><div className="par">{!DEMO && <button aria-expanded={aberto} onClick={() => { setAberto(!aberto); setDiz(null); }}>{t("Trocar senha")}</button>}<button onClick={sair}>{t("Sair da conta")}</button></div>
    {aberto && <form className="campos troca" onSubmit={envia}><input type="text" name="usuario" autoComplete="username" value={conta.email} readOnly hidden /><label><span>{t("Senha atual")}</span><input name="atual" type="password" autoComplete="current-password" required /></label><label><span>{t("Nova senha")}</span><input name="senha" type="password" autoComplete="new-password" minLength={8} required /></label><button className="forte" disabled={indo}>{t("Salvar")}</button></form>}
    {diz && <p role="status" className={diz.ok ? "" : "ent-erro"}>{t(diz.texto)}</p>}</div>;
}
