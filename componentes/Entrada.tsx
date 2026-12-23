"use client";
import { useRef, useState, type FormEvent } from "react";
import { t } from "@/lib/idioma"; import { DOMINIO, criarSenha, entrar, type Conta } from "@/lib/empresa"; import { LINKS } from "@/lib/links";
import { gsap, useGSAP } from "./gsap"; import { LOGO, MARCAS, Selo, Simbolo } from "./Topo";
// Porta de entrada da empresa. A contagem anda junto com a régua, e o peso dos números responde ao mouse.
type P = { conta: Conta | null; erro: string; pendente: string; lendo: boolean; calmo: boolean; entrou: (c: Conta) => void; abrir: () => void; sair: () => void };
export default function Entrada({ conta, erro, pendente, lendo, calmo, entrou, abrir, sair }: P) {
  const raiz = useRef<HTMLDivElement>(null), [primeiro, setPrimeiro] = useState(false), [ver, setVer] = useState(false), [falha, setFalha] = useState(""), [indo, setIndo] = useState(false), etapa = conta ? "planilha" : primeiro ? "primeiro" : "entrar";
  useGSAP((_, seguro) => {
    if (calmo) return; const q = gsap.utils.selector(raiz), d = q<HTMLElement>(".ent-num span"), o = { v: 0 };
    gsap.timeline().from(d, { yPercent: 112, duration: 1.1, ease: "expo.out", stagger: .09 }, .1)
      .to(o, { v: 180, duration: 1.7, ease: "expo.inOut", onUpdate: () => { const s = String(Math.round(o.v)).padStart(3, "0"); d.forEach((e, i) => { e.textContent = s[i]; }); gsap.set(q(".ent-regua i"), { scaleX: o.v / 180 }); } }, .15)
      .from(q(".ent-ponta"), { y: 14, opacity: 0, duration: .7, ease: "expo.out", stagger: .08 }, 1.35).from(q(".ent-lado>p"), { opacity: 0, y: 16, duration: .9, ease: "expo.out", stagger: .1 }, .6)
      .fromTo(q(".ent-regua b"), { left: "0%", opacity: 0 }, { left: "100%", opacity: 1, duration: 7, ease: "sine.inOut", repeat: -1, yoyo: true }, 1.9);
    if (!matchMedia("(hover: hover)").matches) return;
    const pesos = d.map(e => gsap.quickTo(e, "fontWeight", { duration: .6, ease: "power3" })), move = seguro!((e: PointerEvent) => d.forEach((x, i) => { const r = x.getBoundingClientRect(), k = Math.min(1, Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) / (r.height * 1.1)); pesos[i](320 + 460 * k); })), solta = seguro!(() => pesos.forEach(p => p(780)));
    const lado = q<HTMLElement>(".ent-lado")[0]; lado.addEventListener("pointermove", move); lado.addEventListener("pointerleave", solta); return () => { lado.removeEventListener("pointermove", move); lado.removeEventListener("pointerleave", solta); };
  }, { scope: raiz, dependencies: [calmo], revertOnUpdate: true });
  useGSAP(() => { if (!calmo) gsap.from(".ent-caixa>*", { y: 22, opacity: 0, duration: .7, ease: "expo.out", stagger: .06, clearProps: "transform,opacity" }); }, { scope: raiz, dependencies: [etapa, calmo], revertOnUpdate: true });
  const mandar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (n: string) => String(f.get(n) ?? ""); setFalha(""); if (primeiro && v("senha") !== v("repete")) { setFalha("As duas senhas estão diferentes"); return; }
    let email = v("email").trim(); if (email && !email.includes("@")) email += "@" + DOMINIO;
    setIndo(true); try { entrou(primeiro ? await criarSenha(email, v("convite"), v("senha")) : await entrar(email, v("senha"))); } catch (x) { setFalha((x as Error).message); } setIndo(false);
  };
  const aviso = falha || erro, tipo = ver ? "text" : "password";
  return <div className="entrada" ref={raiz}>
    <aside className="ent-lado"><Simbolo classe="marcadagua" /><p>{t("Notas de retorno")}</p>
      <div className="ent-meio"><div className="ent-num" role="img" aria-label="180">{["1", "8", "0"].map((n, i) => <span key={i} aria-hidden="true">{n}</span>)}</div>
        <div className="ent-regua" aria-hidden="true"><i /><b /></div><div className="ent-pontas" aria-hidden="true"><span className="ent-ponta">{t("Emissão")}</span><span className="ent-ponta">{t("Limite")}</span></div></div>
      <p>{t("Os dados ficam no OneDrive da empresa. Este site não guarda nenhuma nota.")}</p>{MARCAS && <img className="marcas" src={MARCAS} width={973} height={31} alt={t("Marcas do grupo")} />}</aside>
    <main className="ent-porta"><div className="ent-caixa" key={etapa}>{LOGO && <Selo logo={LOGO} />}
      {conta ? <><h1>{t(pendente ? "Continuar" : "Conectar a planilha")}</h1>
        <p>{pendente ? t("O navegador pede a sua confirmação para ler {0} de novo.", pendente) : t("Escolha a Central de Retornos na pasta do OneDrive deste computador. É só na primeira vez, depois o painel acompanha sozinho.")}</p>
        {aviso && <p className="ent-erro" role="alert">{t(aviso)}</p>}
        <button className="ent-forte" disabled={lendo} onClick={abrir}>{t(lendo ? "Lendo a planilha" : pendente ? "Abrir o painel" : "Escolher a planilha")}</button>
        {!pendente && LINKS && <a className="ent-leve" href={LINKS.principal.replace(/\?web=1$/, "?download=1")} target="_blank" rel="noopener noreferrer">{t("Não tenho o arquivo, baixar do OneDrive")}</a>}
        <p className="ent-nota">{t("Você entrou como {0}.", conta.email)} <button className="ent-troca" onClick={sair}>{t("Sair")}</button></p></>
      : <form onSubmit={mandar} noValidate><h1>{t(primeiro ? "Criar a senha" : "Entrar")}</h1>
        <label><span>{t("Email")}</span><input name="email" type="text" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder={"nome@" + DOMINIO} required autoFocus /></label>
        {primeiro && <label><span>{t("Código do convite")}</span><input name="convite" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} placeholder="ABCDE 12345" /><small>{t("O administrador inicial deixa em branco.")}</small></label>}
        <label><span>{t(primeiro ? "Nova senha" : "Senha")}</span><span className="ent-senha"><input name="senha" type={tipo} autoComplete={primeiro ? "new-password" : "current-password"} minLength={primeiro ? 8 : undefined} required /><button type="button" aria-pressed={ver} onClick={() => setVer(!ver)}>{t(ver ? "Ocultar" : "Mostrar")}</button></span>{primeiro && <small>{t("Pelo menos 8 caracteres.")}</small>}</label>
        {primeiro && <label><span>{t("Repita a senha")}</span><input name="repete" type={tipo} autoComplete="new-password" required /></label>}
        {aviso && <p className="ent-erro" role="alert">{t(aviso)}</p>}
        <button className="ent-forte" disabled={indo}>{t(indo ? "Conferindo" : primeiro ? "Criar e entrar" : "Entrar")}</button>
        <button type="button" className="ent-leve" onClick={() => { setPrimeiro(!primeiro); setFalha(""); }}>{t(primeiro ? "Já tenho senha" : "Primeiro acesso ou esqueci a senha")}</button></form>}</div></main></div>;
}
