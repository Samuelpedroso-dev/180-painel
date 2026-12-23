"use client";
import { useEffect, useRef } from "react";
// Um número desenhado em pontos com mola. A troca corre como uma onda a partir do mouse.
export default function Reticula({ valor, cor, calmo }: { valor: number; cor: string; calmo: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), muda = useRef<(v: number, c: string) => void>(() => {});
  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!; let w = 0, h = 0, P = 11, q = 0, visto = true, atual = valor, tinta = cor, velha = cor, marca: CanvasGradient | null = null, n = 0, antes = performance.now(), sobra = 0, t = 0;
    let X = new Float32Array(0), Y = X, R = X, VR = X, A = X, DX = X, DY = X, VX = X, VY = X, D = X, SX = X, CY = X, onda = 1e9, novaCor = new Uint8Array(0); const m = { x: -999, y: -999, vx: 0, vy: 0 }, foco = { x: 0, y: 0 };
    const alvo = () => {
      const o = document.createElement("canvas"), W = o.width = Math.max(1, Math.round(w / P)) * 4, H = o.height = Math.max(1, Math.round(h / P)) * 4, g = o.getContext("2d", { willReadFrequently: true })!;
      const s0 = String(atual); let s = H * 1.1; g.font = `900 ${s}px "Figtree Variable",Arial`; const l = g.measureText(s0).width; if (l > W * .96) s *= (W * .96) / l;
      g.font = `900 ${s}px "Figtree Variable",Arial`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(s0, W / 2, H / 2 + s * .36);
      const d = g.getImageData(0, 0, W, H).data, cols = W / 4; for (let i = 0; i < n; i++) { const cx = (i % cols) * 4, cy = Math.floor(i / cols) * 4; let a = 0; for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) a += d[((cy + j) * W + cx + k) * 4 + 3]; A[i] = a / 4080; }
    };
    const parte = (fx: number, fy: number) => { foco.x = fx; foco.y = fy; onda = 0; for (let i = 0; i < n; i++) D[i] = Math.hypot(X[i] - fx, Y[i] - fy); novaCor.fill(0); };
    const monta = () => { marca = null;
      const b = c.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); w = c.clientWidth; h = c.clientHeight; if (!w || !h || !b) return; P = w < 480 ? 8 : 11; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0);
      const cols = Math.max(1, Math.round(w / P)), lin = Math.max(1, Math.round(h / P)); n = cols * lin; [X, Y, R, VR, A, DX, DY, VX, VY, D] = Array.from({ length: 10 }, () => new Float32Array(n)); novaCor = new Uint8Array(n);
      for (let i = 0; i < n; i++) { X[i] = ((i % cols) + .5) * P; Y[i] = (Math.floor(i / cols) + .5) * P; } alvo(); if (calmo) { R.set(A); novaCor.fill(1); pinta(); } else parte(w / 2, h / 2);
    };
    const passo = () => {
      onda += 21; t += 1 / 60; m.vx *= .86; m.vy *= .86;
      for (let i = 0; i < n; i++) {
        const frente = onda - D[i]; if (frente > 0) { if (!novaCor[i]) { novaCor[i] = 1; const f = 5.5 / (1 + D[i] * .0022), l = D[i] || 1; VX[i] += (X[i] - foco.x) / l * f; VY[i] += (Y[i] - foco.y) / l * f; } VR[i] = (VR[i] + (A[i] - R[i]) * .11) * .8; R[i] += VR[i]; }
        const dx = X[i] + DX[i] - m.x, dy = Y[i] + DY[i] - m.y, dd = dx * dx + dy * dy; if (dd < 14400) { const l = Math.sqrt(dd) || 1, f = (1 - l / 120) ** 2; VX[i] += dx / l * f * 2.7 + m.vx * f * .09 - dy / l * f * .8; VY[i] += dy / l * f * 2.7 + m.vy * f * .09 + dx / l * f * .8; }
        VX[i] = (VX[i] - DX[i] * .055) * .87; VY[i] = (VY[i] - DY[i] * .055) * .87; DX[i] += VX[i]; DY[i] += VY[i];
      }
    };
    const pinta = () => {
      x.clearRect(0, 0, w, h); const cheio = new Path2D(), antigo = new Path2D(), fundo = new Path2D(), cols = Math.max(1, Math.round(w / P)), lin = Math.ceil(n / cols); if (SX.length !== cols) SX = new Float32Array(cols); if (CY.length !== lin) CY = new Float32Array(lin); for (let i = 0; i < cols; i++) SX[i] = Math.sin((i + .5) * P * .012 + t * 1.1); for (let i = 0; i < lin; i++) CY[i] = Math.cos((i + .5) * P * .014 - t * .7);
      for (let i = 0; i < n; i++) { const o = calmo ? 0 : SX[i % cols] * CY[Math.floor(i / cols)], estica = 1 + Math.min(.35, Math.abs(VX[i]) * .03 + Math.abs(VY[i]) * .03), r = Math.max(0, R[i]) * P * (.54 + o * .1) * estica, px = X[i] + DX[i], py = Y[i] + DY[i];
        if (r > .7) { const k = novaCor[i] ? cheio : antigo; k.moveTo(px + r, py); k.arc(px, py, r, 0, 6.3); } else { const k = 1 + o * .45; fundo.moveTo(px + k, py); fundo.arc(px, py, k, 0, 6.3); } }
      x.fillStyle = "rgba(255,255,255,.2)"; x.fill(fundo); if (!marca) { marca = x.createLinearGradient(w * .1, h, w * .9, 0); marca.addColorStop(0, "#2f9be0"); marca.addColorStop(.5, "#62bbf0"); marca.addColorStop(1, "#b4e1fb"); } x.fillStyle = marca; x.fill(antigo); x.fill(cheio);
    };
    const laco = (agora: number) => { sobra = Math.min(50, sobra + agora - antes); antes = agora; while (sobra >= 16) { passo(); sobra -= 16.67; } pinta(); q = visto && !calmo ? requestAnimationFrame(laco) : 0; };
    muda.current = (v, k) => { velha = tinta; tinta = k; if (v !== atual || velha !== k) { atual = v; alvo(); if (!calmo) parte(m.x < -900 ? w / 2 : Math.min(w, Math.max(0, m.x)), m.x < -900 ? h / 2 : Math.min(h, Math.max(0, m.y))); } if (calmo) { R.set(A); pinta(); } };
    const move = (e: PointerEvent) => { const b = c.getBoundingClientRect(), nx = e.clientX - b.left, ny = e.clientY - b.top; if (m.x > -900) { m.vx = nx - m.x; m.vy = ny - m.y; } m.x = nx; m.y = ny; };
    const ro = new ResizeObserver(monta), io = new IntersectionObserver(([e]) => { visto = e.isIntersecting; if (visto && !q && !calmo) { antes = performance.now(); q = requestAnimationFrame(laco); } });
    const atraso = setTimeout(() => { ro.observe(c); io.observe(c); document.fonts?.load('900 40px "Figtree Variable"').then(monta); }, calmo || scrollY > 50 ? 0 : 1150); if (!calmo) addEventListener("pointermove", move, { passive: true });
    return () => { clearTimeout(atraso); ro.disconnect(); io.disconnect(); removeEventListener("pointermove", move); cancelAnimationFrame(q); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calmo]);
  useEffect(() => { muda.current(valor, cor); }, [valor, cor]);
  return <canvas ref={ref} className="numero" aria-hidden="true" />;
}
