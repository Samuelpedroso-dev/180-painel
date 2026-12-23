"use client";
import { useEffect, useRef } from "react";
// O símbolo da empresa feito de partículas em suspensão. O mouse agita como um misturador, e elas voltam ao lugar.
export default function Mistura({ src, calmo }: { src: string; calmo: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!, img = new Image(), m = { x: -999, y: -999, f: 0 }; let q = 0, vivo = true, w = 0, h = 0, n = 0, t0 = performance.now(), visto = true;
    let X = new Float32Array(0), Y = X, PX = X, PY = X, VX = X, VY = X, F = X, T = new Uint8Array(0); const TONS = ["#ffffff", "#cdeafa", "#8fcdf1"];
    const monta = () => {
      const d = Math.min(devicePixelRatio, 2); w = c.clientWidth; h = c.clientHeight; if (!w || !h || !img.naturalWidth) return; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0);
      const lado = Math.round(Math.min(w * .74, h * .82)), passo = Math.max(4, lado / 118), k = Math.ceil(lado / passo), o = document.createElement("canvas"); o.width = o.height = k; const g = o.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0, k, k);
      const p = g.getImageData(0, 0, k, k).data, pts: number[][] = []; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const a = (j * k + i) * 4; if (p[a + 3] > 110) pts.push([(w - lado) / 2 + (i + .5) * passo, (h - lado) / 2 + (j + .5) * passo, p[a + 2]]); }
      n = pts.length; [X, Y, PX, PY, VX, VY, F] = Array.from({ length: 7 }, () => new Float32Array(n)); T = new Uint8Array(n);
      pts.forEach(([a, b, azul], i) => { X[i] = a; Y[i] = b; F[i] = Math.random() * 6.283; T[i] = azul < 128 ? 2 : azul < 155 ? 1 : 0; const g = Math.random() * 6.283, r = calmo ? 0 : (.35 + Math.random() * .5) * Math.max(w, h); PX[i] = calmo ? a : w / 2 + Math.cos(g) * r; PY[i] = calmo ? b : h / 2 + Math.sin(g) * r; });
      t0 = performance.now(); if (calmo) pinta(0); else if (!q) q = requestAnimationFrame(laco);
    };
    const pinta = (t: number) => { x.clearRect(0, 0, w, h); const r = Math.max(1.5, Math.min(w * .74, h * .82) / 118 * .37); for (let k = 0; k < 3; k++) { x.fillStyle = TONS[k]; x.beginPath(); for (let i = 0; i < n; i++) if (T[i] === k) { const s = calmo ? r : r * (1 + .22 * Math.sin(t * 1.3 + (X[i] + Y[i]) * .011)); x.moveTo(PX[i] + s, PY[i]); x.arc(PX[i], PY[i], s, 0, 6.283); } x.fill(); } };
    const laco = (agora: number) => {
      const t = (agora - t0) / 1000, solta = Math.min(1, t / 1.6), k = .012 + .05 * solta; m.f *= .94;
      for (let i = 0; i < n; i++) {
        const ax = X[i] + Math.sin(t * .7 + F[i]) * 1.1, ay = Y[i] + Math.cos(t * .6 + F[i]) * 1.1, dx = PX[i] - m.x, dy = PY[i] - m.y, dd = dx * dx + dy * dy;
        if (dd < 19600) { const l = Math.sqrt(dd) || 1, f = (1 - l / 140) ** 2 * (.5 + m.f); VX[i] += (-dy / l * 3 + dx / l * 1.5) * f; VY[i] += (dx / l * 3 + dy / l * 1.5) * f; }
        VX[i] = (VX[i] + (ax - PX[i]) * k) * .84; VY[i] = (VY[i] + (ay - PY[i]) * k) * .84; PX[i] += VX[i]; PY[i] += VY[i];
      }
      pinta(t); q = vivo && visto ? requestAnimationFrame(laco) : 0;
    };
    const move = (e: PointerEvent) => { const b = c.getBoundingClientRect(), nx = e.clientX - b.left, ny = e.clientY - b.top; m.f = Math.min(1.4, m.f + Math.hypot(nx - m.x, ny - m.y) / 260); m.x = nx; m.y = ny; }, some = () => { m.x = m.y = -999; };
    const ro = new ResizeObserver(() => { if (c.clientWidth !== w || c.clientHeight !== h) monta(); }), io = new IntersectionObserver(([e]) => { visto = e.isIntersecting; if (visto && !q && n && !calmo) q = requestAnimationFrame(laco); });
    img.onload = () => { if (vivo) { monta(); ro.observe(c); io.observe(c); } }; img.src = src; const pai = c.parentElement!; if (!calmo) { pai.addEventListener("pointermove", move, { passive: true }); pai.addEventListener("pointerleave", some); }
    return () => { vivo = false; cancelAnimationFrame(q); ro.disconnect(); io.disconnect(); pai.removeEventListener("pointermove", move); pai.removeEventListener("pointerleave", some); };
  }, [src, calmo]);
  return <canvas ref={ref} aria-hidden="true" />;
}
