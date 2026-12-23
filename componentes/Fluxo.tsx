"use client";
import { useEffect, useRef } from "react";
// Uma fita de linhas finas que torce devagar, como líquido em mistura. O mouse inclina a fita.
export default function Fluxo({ calmo, claro = false }: { calmo: boolean; claro?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!; let w = 0, h = 0, q = 0, visto = false, mx = 0, my = 0, ax = 0, ay = 0, tinta: CanvasGradient; const L = 46, P = 70;
    const monta = () => { const d = Math.min(devicePixelRatio, 2); w = c.clientWidth; h = c.clientHeight; if (!w || !h) return; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); tinta = x.createLinearGradient(0, 0, w, 0); const cores = claro ? ["rgba(255,255,255,0)", "rgba(255,255,255,.34)", "rgba(166,220,250,.6)"] : ["rgba(8,104,162,0)", "rgba(8,104,162,.4)", "rgba(20,140,214,.75)"]; tinta.addColorStop(0, cores[0]); tinta.addColorStop(.45, cores[1]); tinta.addColorStop(1, cores[2]); pinta(calmo ? 9 : performance.now() / 1000); };
    const pinta = (t: number) => { x.clearRect(0, 0, w, h); x.strokeStyle = tinta; x.lineWidth = 1; ax += (mx - ax) * .04; ay += (my - ay) * .04;
      for (let k = 0; k < L; k++) { const f = k / (L - 1) - .5; x.beginPath();
        for (let i = 0; i <= P; i++) { const u = i / P, meio = h * (.86 - .62 * u * u * (1.7 - .7 * u)) + Math.sin(u * 5.2 + t * .22) * h * .045, abre = h * (.1 + .4 * u), torce = Math.cos(u * 4.1 - 1.1 + t * .16 + ax * .7) + .22 * Math.sin(u * 9 + f * 3 + t * .3), y = meio + f * abre * torce + ay * 26 * u; if (i) x.lineTo(u * w, y); else x.moveTo(0, y); } x.stroke(); } };
    const laco = (a: number) => { pinta(a / 1000); q = visto ? requestAnimationFrame(laco) : 0; };
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; };
    const ro = new ResizeObserver(monta), io = new IntersectionObserver(([e]) => { visto = e.isIntersecting; if (visto && !q && !calmo) q = requestAnimationFrame(laco); }); ro.observe(c); io.observe(c); if (!calmo) addEventListener("pointermove", move, { passive: true });
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(q); q = 0; visto = false; removeEventListener("pointermove", move); };
  }, [calmo, claro]);
  return <canvas ref={ref} className="fluxo" aria-hidden="true" />;
}
