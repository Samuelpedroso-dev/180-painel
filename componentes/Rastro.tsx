"use client";
import { useEffect, useRef } from "react";
import { t } from "@/lib/idioma"; import { CORES, nivelDe } from "@/lib/regras";
// O rastro do mouse é a régua do prazo, do azul ao vermelho. Sobre uma nota ele assume a cor dela.
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const REGUA = ["#4f8dff", "#8a7bf0", "#ffc72c", "#ff8a3c", "#f0443e"].map(rgb);
const N = 44;
export default function Rastro() {
  const tela = useRef<HTMLCanvasElement>(null), etiqueta = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const c = tela.current!, x = c.getContext("2d")!, e = etiqueta.current!; let w = 0, h = 0, vivo = 0, parado = 0, viu = false;
    const ajusta = () => { const d = Math.min(devicePixelRatio, 2); w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); }; ajusta();
    const alvo = { x: 0, y: 0 }, p = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
    const base = p.map((_, i) => { const t = (i / (N - 1)) * (REGUA.length - 1), j = Math.min(REGUA.length - 2, Math.floor(t)); return REGUA[j].map((v, k) => v + (REGUA[j + 1][k] - v) * (t - j)); });
    const cor = base.map(v => [...v]); let fixo: number[] | null = null, raio = 0, raioAlvo = 0;
    let antes = 0, veloz = 0, vr = 0, toque = 0; const ima = { x: 0, y: 0, k: 0, alvo: 0 };
    const desenha = (agora: number) => {
      const f = Math.min(3, (agora - (antes || agora - 16)) / 16.67); antes = agora; const s = (k: number) => 1 - Math.pow(1 - k, f); ima.k += (ima.alvo - ima.k) * s(.14);
      const ax = alvo.x + (ima.x - alvo.x) * ima.k * .32, ay = alvo.y + (ima.y - alvo.y) * ima.k * .32, vx = (ax - p[0].x) * s(.5), vy = (ay - p[0].y) * s(.5); p[0].x += vx; p[0].y += vy; veloz += (Math.min(1, Math.hypot(vx, vy) / f / 34) - veloz) * s(.16);
      let mexe = Math.abs(ax - p[0].x) + Math.abs(ay - p[0].y); for (let i = 1; i < N; i++) { const k = s(.5 - i * .0042); p[i].x += (p[i - 1].x - p[i].x) * k; p[i].y += (p[i - 1].y - p[i].y) * k; } mexe += Math.abs(p[0].x - p[N - 1].x) + Math.abs(p[0].y - p[N - 1].y);
      vr = (vr + (raioAlvo - raio) * .16 * f) * Math.pow(.72, f); raio += vr; toque *= Math.pow(.86, f); x.clearRect(0, 0, w, h); x.lineCap = "round"; x.lineJoin = "round"; const g = Math.max(0, 1 - raio * .55);
      for (let i = N - 2; i > 0; i--) {
        const a = fixo ?? base[i]; for (let k = 0; k < 3; k++) cor[i][k] += (a[k] - cor[i][k]) * s(.05 + .16 * (1 - i / N)); const u = 1 - i / N;
        x.strokeStyle = `rgb(${cor[i].map(Math.round).join()})`; x.lineWidth = Math.max(.5, 27 * g * Math.pow(u, .72 + veloz * .5) * (1 + veloz * .16)); x.beginPath(); x.moveTo((p[i + 1].x + p[i].x) / 2, (p[i + 1].y + p[i].y) / 2); x.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i - 1].x) / 2, (p[i].y + p[i - 1].y) / 2); x.stroke();
      }
      if (raio > .02 || toque > .02) { x.strokeStyle = `rgb(${cor[1].map(Math.round).join()})`; x.globalAlpha = Math.min(1, Math.max(raio, toque)); x.lineWidth = 2.5 + toque * 5; x.beginPath(); x.arc(p[0].x, p[0].y, Math.max(1, 12 + raio * 16 - toque * 9), 0, 7); x.stroke(); x.globalAlpha = 1; }
      e.style.transform = `translate(${p[2].x + (e.classList.contains("vira") ? -30 - e.offsetWidth : 30)}px,${p[2].y - 40}px) rotate(${Math.max(-9, Math.min(9, vx * .35))}deg)`;
      parado = mexe < .4 && Math.abs(raio - raioAlvo) < .01 && toque < .02 ? parado + 1 : 0; vivo = parado < 50 ? requestAnimationFrame(desenha) : 0; if (!vivo) antes = 0;
    };
    const acorda = () => { parado = 0; if (!vivo) vivo = requestAnimationFrame(desenha); };
    const le = (el: Element | null) => {
      const bt = el?.closest?.("a,button"), q = bt?.getBoundingClientRect(); if (q && q.width < 280) { ima.x = q.x + q.width / 2; ima.y = q.y + q.height / 2; ima.alvo = 1; } else ima.alvo = 0;
      const d = el?.closest?.<HTMLElement>("[data-idade]"), idade = d ? Number(d.dataset.idade) : null;
      fixo = idade === null ? null : rgb(CORES[nivelDe(idade)]); raioAlvo = d || el?.closest?.("a,button,input,select,label") ? 1 : 0;
      e.textContent = idade === null ? "" : d!.dataset.nota ?? t("{0} dias", idade); e.classList.toggle("vira", alvo.x > w - 340); e.style.opacity = idade === null ? "0" : "1"; acorda();
    };
    let rola = 0; const rolou = () => { if (viu && !rola) rola = window.setTimeout(() => { rola = 0; le(document.elementFromPoint(alvo.x, alvo.y)); }, 60); };
    const move = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") return; alvo.x = ev.clientX; alvo.y = ev.clientY; if (!viu) { viu = true; p.forEach(q => Object.assign(q, alvo)); }
      le(ev.target as Element | null);
    };
    addEventListener("scroll", rolou, { passive: true }); const aperta = () => { toque = 1; acorda(); }, vigia = setInterval(() => { if (e.style.opacity === "1") rolou(); }, 250); addEventListener("pointerdown", aperta); addEventListener("pointermove", move, { passive: true }); addEventListener("resize", ajusta);
    return () => { clearInterval(vigia); removeEventListener("pointerdown", aperta); clearTimeout(rola); removeEventListener("scroll", rolou); removeEventListener("pointermove", move); removeEventListener("resize", ajusta); cancelAnimationFrame(vivo); };
  }, []);
  return <><canvas ref={tela} className="rastro" aria-hidden="true" /><div ref={etiqueta} className="etiqueta" aria-hidden="true" /></>;
}
