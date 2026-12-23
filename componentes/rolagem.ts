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
// Troca de seção. A tela fecha em duas metades, a marca se junta no centro, espera um instante e abre
export function cortinar(troca: () => void) {
  const c = document.querySelector<HTMLElement>(".cortina"); if (!lenis || !c || ocupado) { troca(); return; } ocupado = true; const [cima, baixo] = gsap.utils.toArray<HTMLElement>(".metade", c);
  gsap.timeline({ onComplete: () => { ocupado = false; } }).set(c, { display: "block" }).set([cima.firstElementChild, baixo.firstElementChild], { opacity: 1, y: 0 })
    .fromTo(cima, { yPercent: -100 }, { yPercent: 0, duration: .6, ease: "expo.inOut" }).fromTo(baixo, { yPercent: 100 }, { yPercent: 0, duration: .6, ease: "expo.inOut" }, "<").add(() => { troca(); ScrollTrigger.update(); })
    .to(cima, { yPercent: -100, duration: .7, ease: "expo.inOut" }, "+=.45").to(baixo, { yPercent: 100, duration: .7, ease: "expo.inOut" }, "<").set(c, { display: "none" });
}
