"use client";
import { useRef, useState, type FormEvent } from "react";
import { t } from "@/lib/idioma"; import { DEMO, DOMINIO, criarSenha, entrar, type Conta } from "@/lib/empresa"; import { LINKS } from "@/lib/links";
import { gsap, useGSAP } from "./gsap"; import { LOGO, MARCAS, SIMBOLO, Selo } from "./Topo"; import Mistura from "./Mistura";
// Porta de entrada da empresa, com o formulário de um lado e a marca do outro
type P = { conta: Conta | null; erro: string; nuvem: boolean; pendente: string; lendo: boolean; calmo: boolean; entrou: (c: Conta) => void; abrir: () => void; sair: () => void };
export default function Entrada({ conta, erro, nuvem, pendente, lendo, calmo, entrou, abrir, sair }: P) {
  const raiz = useRef<HTMLDivElement>(null), [primeiro, setPrimeiro] = useState(false), [ver, setVer] = useState(false), [falha, setFalha] = useState(""), [indo, setIndo] = useState(false), etapa = conta ? "planilha" : primeiro ? "primeiro" : "entrar";
  useGSAP(() => { if (!calmo) gsap.from(".ent-caixa>*", { y: 22, opacity: 0, duration: .7, ease: "expo.out", stagger: .06, clearProps: "transform,opacity" }); }, { scope: raiz, dependencies: [etapa, calmo], revertOnUpdate: true });
  const mandar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (n: string) => String(f.get(n) ?? ""); setFalha(""); if (!v("email").trim() || !v("senha")) { setFalha("Preencha o email e a senha"); return; } if (primeiro && v("senha") !== v("repete")) { setFalha("As duas senhas estão diferentes"); return; }
    let email = v("email").trim(); if (!email.includes("@")) email += "@" + DOMINIO;
    setIndo(true); try { entrou(primeiro ? await criarSenha(email, v("convite"), v("senha")) : await entrar(email, v("senha"))); } catch (x) { setFalha((x as Error).message); } setIndo(false);
  };
  const aviso = falha || erro, tipo = ver ? "text" : "password";
  return <div className="entrada" ref={raiz}>
    <main className="ent-porta">{LOGO && <Selo logo={LOGO} />}<div className="ent-caixa" key={etapa}>
      {conta ? nuvem ? <><h1>{t(lendo ? "Abrindo a planilha" : "Conectar a planilha")}</h1>
        <p>{t(lendo ? "Buscando a Central de Retornos no OneDrive da empresa." : "O painel lê a Central de Retornos direto do OneDrive da empresa.")}</p>
        {aviso && <p className="ent-erro" role="alert">{t(aviso)}</p>}
        {!lendo && <button className="ent-forte" onClick={abrir}>{t("Continuar com a Microsoft")}</button>}
        <p className="ent-nota">{t("Você entrou como {0}.", conta.email)} <button className="ent-troca" onClick={sair}>{t("Sair")}</button></p></>
      : <><h1>{t(pendente ? "Continuar" : "Conectar a planilha")}</h1>
        <p>{pendente ? t("O navegador pede a sua confirmação para ler {0} de novo.", pendente) : t("Escolha a Central de Retornos na pasta do OneDrive deste computador. É só na primeira vez, depois o painel acompanha sozinho.")}</p>
        {aviso && <p className="ent-erro" role="alert">{t(aviso)}</p>}
        <button className="ent-forte" disabled={lendo} onClick={abrir}>{t(lendo ? "Lendo a planilha" : pendente ? "Abrir o painel" : "Escolher a planilha")}</button>
        {!pendente && LINKS && <a className="ent-leve" href={LINKS.principal.replace(/\?web=1$/, "?download=1")} target="_blank" rel="noopener noreferrer">{t("Não tenho o arquivo, baixar do OneDrive")}</a>}
        <p className="ent-nota">{t("Você entrou como {0}.", conta.email)} <button className="ent-troca" onClick={sair}>{t("Sair")}</button></p></>
      : <form onSubmit={mandar} noValidate><h1>{t(primeiro ? "Criar a senha" : "Notas de retorno")}</h1><p className="ent-sub">{t(primeiro ? "Use o seu email da empresa." : "Entre para acompanhar prazos, cobranças e respostas dos fornecedores.")}</p>
        <label><span>{t("Email")}</span><input name="email" type="text" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder={"nome@" + DOMINIO} required autoFocus /></label>
        {primeiro && <label><span>{t("Código do convite")}</span><input name="convite" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} placeholder="ABCDE 12345" /><small>{t("O administrador inicial deixa em branco.")}</small></label>}
        <label><span>{t(primeiro ? "Nova senha" : "Senha")}</span><span className="ent-senha"><input name="senha" type={tipo} autoComplete={primeiro ? "new-password" : "current-password"} minLength={primeiro ? 8 : undefined} required /><button type="button" aria-pressed={ver} onClick={() => setVer(!ver)}>{t(ver ? "Ocultar" : "Mostrar")}</button></span>{primeiro && <small>{t("Pelo menos 8 caracteres.")}</small>}</label>
        {primeiro && <label><span>{t("Repita a senha")}</span><input name="repete" type={tipo} autoComplete="new-password" required /></label>}
        {aviso && <p className="ent-erro" role="alert">{t(aviso)}</p>}
        <button className="ent-forte" disabled={indo}>{t(indo ? "Conferindo" : primeiro ? "Criar e entrar" : "Entrar")}</button>
        {!DEMO && <button type="button" className="ent-leve" onClick={() => { setPrimeiro(!primeiro); setFalha(""); }}>{t(primeiro ? "Já tenho senha" : "Primeiro acesso ou esqueci a senha")}</button>}</form>}</div><p className="ent-pe">{t("Os dados ficam no OneDrive da empresa. Este site não guarda nenhuma nota.")}</p></main>
    <aside className="ent-marca" aria-hidden="true">{SIMBOLO && <Mistura src={SIMBOLO} calmo={calmo} />}{MARCAS && <img className="marcas" src={MARCAS} width={973} height={31} alt="" />}</aside></div>;
}
