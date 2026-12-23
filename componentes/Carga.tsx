"use client";
import { useEffect, useRef, useState } from "react";
import { t } from "@/lib/idioma";
// Carregamento da empresa. Partículas espalhadas se juntam até formar o logo, e a tela sobe quando os dados estão prontos.
const MINIMO = 1900;
export default function Carga({ logo, pronto, calmo, fim, volta }: { volta?: boolean; logo: string; pronto: boolean; calmo: boolean; fim: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null), inicio = useRef(0), [saindo, setSaindo] = useState(false), [nitido, setNitido] = useState(false), acabou = useRef(fim); acabou.current = fim;
  useEffect(() => { inicio.current = performance.now(); }, []);
  useEffect(() => { if (!pronto) return; const falta = Math.max(0, (calmo ? 500 : MINIMO) - (performance.now() - inicio.current)), a = setTimeout(() => setSaindo(true), falta), b = setTimeout(() => acabou.current(), falta + (calmo ? 200 : 750)); return () => { clearTimeout(a); clearTimeout(b); }; }, [pronto, calmo]);
  useEffect(() => {
    if (calmo) { setNitido(true); return; } const c = tela.current!, x = c.getContext("2d")!, img = new Image(); let q = 0, vivo = true;
    img.onload = () => { if (!vivo) return;
      const d = Math.min(devicePixelRatio, 2), w = innerWidth, h = innerHeight, larg = Math.min(400, w * .7), alt = larg * img.naturalHeight / img.naturalWidth, ox = (w - larg) / 2, oy = (h - alt) / 2; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0);
      const o = document.createElement("canvas"), W = o.width = Math.round(larg), H = o.height = Math.round(alt), g = o.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
      const p = g.getImageData(0, 0, W, H).data, passo = 2, pt: { x: number; y: number; a: number; b: number; c: string; t: number }[] = [];
      for (let j = 0; j < H; j += passo) for (let i = 0; i < W; i += passo) { const k = (j * W + i) * 4; if (p[k] + p[k + 1] + p[k + 2] > 640) continue; const s = Math.random() * 6.283, r = (.25 + Math.random() * .75) * Math.max(w, h) * .5; pt.push({ x: ox + i, y: oy + j, a: w / 2 + Math.cos(s) * r, b: h / 2 + Math.sin(s) * r, c: `rgb(${p[k]},${p[k + 1]},${p[k + 2]})`, t: (i / W) * 420 + Math.random() * 180 }); }
      pt.sort((m, n) => (m.c < n.c ? -1 : 1)); const ini = performance.now();
      const pinta = (agora: number) => { const e = agora - ini; x.clearRect(0, 0, w, h); let cor = ""; for (const z of pt) { const k = Math.min(1, Math.max(0, (e - z.t) / 900)), f = 1 - (1 - k) ** 4, gira = (1 - f) * .9, dx = z.a - z.x, dy = z.b - z.y, m = 1 - f; if (k <= 0) continue; if (z.c !== cor) x.fillStyle = cor = z.c; const tam = passo * (1 + m * .7); x.fillRect(z.x + (dx * Math.cos(gira) - dy * Math.sin(gira)) * m, z.y + (dx * Math.sin(gira) + dy * Math.cos(gira)) * m, tam, tam); } if (e < 1520) q = requestAnimationFrame(pinta); else setNitido(true); };
      q = requestAnimationFrame(pinta); };
    img.src = logo; return () => { vivo = false; cancelAnimationFrame(q); };
  }, [logo, calmo]);
  return <div className={"carga" + (volta ? " repete" : "") + (saindo ? " saindo" : "") + (nitido ? " nitida" : "")} role="status" aria-label={t("Carregando")}><canvas ref={tela} aria-hidden="true" /><img src={logo} alt="" width={920} height={320} /></div>;
}
