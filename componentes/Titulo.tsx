"use client";
import { useRef } from "react"; import { gsap, SplitText, useGSAP } from "./gsap";
export default function Titulo({ children, calmo }: { children: string; calmo: boolean }) {
  const r = useRef<HTMLHeadingElement>(null);
  useGSAP(() => { if (calmo) return; SplitText.create(r.current, { type: "lines,chars", mask: "lines", linesClass: "fx", autoSplit: true, onSplit: s => gsap.timeline({ scrollTrigger: { trigger: r.current, start: "top 86%" } }).from(s.chars, { yPercent: 118, rotate: 9, transformOrigin: "0% 100%", duration: 1.05, ease: "expo.out", stagger: { each: .018, from: "start" } }).from(s.chars, { fontWeight: 250, duration: 1.1, ease: "power3.out", stagger: .018 }, .08) }); }, { dependencies: [calmo, children], revertOnUpdate: true });
  return <h2 ref={r} className="titulo">{children}</h2>;
}
