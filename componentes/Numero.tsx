"use client";
import { useRef } from "react"; import { gsap, useGSAP } from "./gsap";
// Conta do valor anterior até o novo
export default function Numero({ valor, calmo, formato = String, de = 0 }: { valor: number; calmo: boolean; formato?: (v: number) => string; de?: number }) {
  const r = useRef<HTMLSpanElement>(null), antes = useRef(de), f = useRef(formato); f.current = formato;
  useGSAP(() => { const e = r.current!, o = { v: antes.current }; if (calmo || antes.current === valor) { antes.current = valor; e.textContent = f.current(valor); return; }
    const inteiro = Number.isInteger(valor); gsap.to(o, { v: valor, duration: .9, ease: "expo.out", onUpdate: () => { antes.current = o.v; e.textContent = f.current(inteiro ? Math.round(o.v) : Math.round(o.v * 100) / 100); }, onComplete: () => { antes.current = valor; e.textContent = f.current(valor); } }); }, { dependencies: [valor, calmo] });
  return <span ref={r} className="conta-num" />;
}
