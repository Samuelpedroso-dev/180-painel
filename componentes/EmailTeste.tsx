"use client";
import { useState } from "react";
import { t } from "@/lib/idioma"; import { gravar, lerJson } from "@/lib/preferencias"; import type { Vista } from "@/lib/regras";
// Manda o email de cobrança de verdade, mas só para os endereços escolhidos aqui
const VALE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/, MAX = 5;
export default function EmailTeste({ notas, pronto, aviso, estado, ver, enviar }: { notas: Vista[]; pronto: boolean; aviso: string; estado: string; ver: (n: string) => void; enviar: (nota: string, emails: string[]) => void }) {
  const [emails, setEmails] = useState<string[]>(() => lerJson<string[]>("emailsTeste", []).filter(x => VALE.test(x)).slice(0, MAX)), [texto, setTexto] = useState(""), [erro, setErro] = useState(""), [nota, setNota] = useState(notas[0]?.numero ?? "");
  const guarda = (l: string[]) => { setEmails(l); gravar("emailsTeste", JSON.stringify(l)); };
  // Aceita vários de uma vez, separados por vírgula, espaço ou ponto e vírgula
  const junta = (x: string): string[] | null => {
    const novos = x.toLowerCase().split(/[\s,;]+/).filter(Boolean), ruim = novos.find(e => !VALE.test(e)), todos = [...new Set([...emails, ...novos])];
    if (ruim) { setErro(t("{0} não parece um email.", ruim)); return null; } if (todos.length > MAX) { setErro(t("No máximo {0} emails por teste.", MAX)); return null; }
    setErro(""); setTexto(""); if (novos.length) guarda(todos); return todos;
  };
  return <form className="envia-teste" onSubmit={e => { e.preventDefault(); junta(texto); }}><h3>{t("Enviar um email de teste")}</h3>
    <p>{t("O email sai igual ao da cobrança, com [TESTE] no assunto, e vai só para os endereços daqui. Não conta como cobrança.")}</p>
    <div className="campos"><label><span>{t("Emails")}</span><input value={texto} inputMode="email" autoComplete="off" spellCheck={false} placeholder={t("nome@empresa.com, outro@empresa.com")} aria-invalid={!!erro} onChange={e => { setTexto(e.target.value); setErro(""); }} onBlur={() => { if (texto.trim()) junta(texto); }} /></label>
      <label><span>{t("Nota")}</span><select value={nota} onChange={e => setNota(e.target.value)}>{notas.map(v => <option key={v.numero} value={v.numero}>{v.numero}, {v.fornecedor}, {t("{0} dias", v.idade)}</option>)}</select></label></div>
    {emails.length > 0 && <ul className="fichas">{emails.map(e => <li key={e}>{e}<button type="button" aria-label={t("Tirar {0}", e)} onClick={() => guarda(emails.filter(x => x !== e))}>×</button></li>)}</ul>}
    <div className="linha-acao"><button type="button" className="forte" disabled={!pronto || !nota || (!emails.length && !texto.trim())} onClick={() => { const l = junta(texto); if (l?.length) enviar(nota, l); }}>{t("Enviar teste")}</button><button type="button" className="leve" disabled={!nota} onClick={() => ver(nota)}>{t("Ver email")}</button>
      <p role="status" className={erro ? "ruim" : ""}>{erro || aviso || estado || t("Email cadastrado de fornecedor é recusado.")}</p></div></form>;
}
