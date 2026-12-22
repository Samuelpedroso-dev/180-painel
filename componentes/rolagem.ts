"use client";
import Lenis from "lenis"; import { gsap, ScrollTrigger } from "./gsap";
let lenis: Lenis | null = null, ocupado = false;
// Rolagem com inércia, no mesmo relógio das animações
export function ligarRolagem() {
  lenis = new Lenis({ lerp: .1, wheelMultiplier: 1, autoRaf: false }); const l = lenis, passo = (t: number) => l.raf(t * 1000);
  l.on("scroll", ScrollTrigger.update); gsap.ticker.add(passo); gsap.ticker.lagSmoothing(0); return () => { gsap.ticker.remove(passo); l.destroy(); if (lenis === l) lenis = null; };
}
export const pararRolagem = (p: boolean) => { if (p) lenis?.stop(); else lenis?.start(); };
export const saltar = (y: number) => { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: "instant" as ScrollBehavior }); };
// Troca de seção com as colunas da entrada
export function cortinar(troca: () => void) {
  const c = document.querySelector<HTMLElement>(".cortina"); if (!lenis || !c || ocupado) { troca(); return; } ocupado = true; const i = c.querySelectorAll("i");
  gsap.timeline({ onComplete: () => { ocupado = false; } }).set(c, { display: "flex" }).set(i, { transformOrigin: "bottom", scaleY: 0 }).to(i, { scaleY: 1, duration: .5, ease: "expo.inOut", stagger: .035 }).add(() => { troca(); ScrollTrigger.update(); })
    .set(i, { transformOrigin: "top" }, "+=.06").to(i, { scaleY: 0, duration: .65, ease: "expo.inOut", stagger: .035 }).set(c, { display: "none" });
}
