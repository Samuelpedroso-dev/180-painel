"use client";
import { useRef } from "react";
import { t } from "@/lib/idioma"; import { DOMINIO, temConta } from "@/lib/empresa";
import { gsap, useGSAP } from "./gsap"; import { LOGO, Selo } from "./Topo";
// Porta de entrada da empresa. A contagem anda junto com a régua, e o peso dos números responde ao mouse.
export default function Entrada({ estado, erro, pendente, calmo, entrar, abrir }: { estado: "abrindo" | "fora"; erro: string; pendente: string; calmo: boolean; entrar: () => void; abrir: () => void }) {
  const raiz = useRef<HTMLDivElement>(null), abrindo = estado === "abrindo";
  useGSAP((_, seguro) => {
    if (calmo) return; const q = gsap.utils.selector(raiz), d = q<HTMLElement>(".ent-num span"), o = { v: 0 };
    gsap.timeline().from(d, { yPercent: 112, duration: 1.1, ease: "expo.out", stagger: .09 }, .1)
      .to(o, { v: 180, duration: 1.7, ease: "expo.inOut", onUpdate: () => { const s = String(Math.round(o.v)).padStart(3, "0"); d.forEach((e, i) => { e.textContent = s[i]; }); gsap.set(q(".ent-regua i"), { scaleX: o.v / 180 }); } }, .15)
      .from(q(".ent-ponta"), { y: 14, opacity: 0, duration: .7, ease: "expo.out", stagger: .08 }, 1.35)
      .from(q(".ent-lado>p"), { opacity: 0, y: 16, duration: .9, ease: "expo.out", stagger: .1 }, .6)
      .fromTo(q(".ent-regua b"), { left: "0%", opacity: 0 }, { left: "100%", opacity: 1, duration: 7, ease: "sine.inOut", repeat: -1, yoyo: true }, 1.9);
    if (!matchMedia("(hover: hover)").matches) return;
    const pesos = d.map(e => gsap.quickTo(e, "fontWeight", { duration: .6, ease: "power3" })), move = seguro!((e: PointerEvent) => d.forEach((x, i) => { const r = x.getBoundingClientRect(), k = Math.min(1, Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) / (r.height * 1.1)); pesos[i](260 + 590 * k); })), solta = seguro!(() => pesos.forEach(p => p(850)));
    const lado = q<HTMLElement>(".ent-lado")[0]; lado.addEventListener("pointermove", move); lado.addEventListener("pointerleave", solta); return () => { lado.removeEventListener("pointermove", move); lado.removeEventListener("pointerleave", solta); };
  }, { scope: raiz, dependencies: [calmo], revertOnUpdate: true });
  useGSAP(() => { if (!calmo) gsap.from(".ent-caixa>*", { y: 28, opacity: 0, duration: .8, ease: "expo.out", stagger: .07, clearProps: "transform,opacity" }); }, { scope: raiz, dependencies: [estado, calmo], revertOnUpdate: true });
  return <div className="entrada" ref={raiz}>
    <aside className="ent-lado"><p>{t("Notas de retorno")}</p>
      <div className="ent-meio"><div className="ent-num" role="img" aria-label="180">{["1", "8", "0"].map((n, i) => <span key={i} aria-hidden="true">{n}</span>)}</div>
        <div className="ent-regua" aria-hidden="true"><i /><b /></div><div className="ent-pontas" aria-hidden="true"><span className="ent-ponta">{t("Emissão")}</span><span className="ent-ponta">{t("Limite")}</span></div></div>
      <p>{t("Os dados ficam no OneDrive da empresa. Este site não guarda nada.")}</p></aside>
    <main className="ent-porta"><div className="ent-caixa" key={estado}>{LOGO && <Selo logo={LOGO} />}{abrindo ? <><h1>{t("Abrindo")}</h1><p role="status">{t("Procurando a sua conta e a planilha.")}</p></>
      : <><h1>{t("Entrar")}</h1><p>{temConta ? t("Use a sua conta Microsoft @{0}. Se ela já estiver aberta neste navegador, a entrada é direta.", DOMINIO) : t("A entrada com a conta Microsoft @{0} ainda espera a liberação da TI.", DOMINIO)}</p>
        {erro && <p className="ent-erro" role="alert">{t(erro)}</p>}
        <button className="ent-forte" disabled={!temConta} onClick={entrar}>{t("Entrar com a conta Microsoft")}</button>
        <button className="ent-leve" onClick={abrir}>{pendente ? t("Continuar com {0}", pendente) : t("Abrir a planilha deste computador")}</button>
        <p className="ent-nota">{t("A planilha aberta por aqui é lida no próprio navegador e não é enviada a lugar nenhum.")}</p></>}</div></main></div>;
}
