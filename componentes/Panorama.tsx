"use client";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { t } from "@/lib/idioma"; import { data, reais, type Vista } from "@/lib/regras"; import { curto, mesDe, nomeMes, pct, partes } from "@/lib/formato";
import { CENAS, agrupar, montar, soma, type Alvo, type Caixa, type Cena, type Rotulo } from "@/lib/panorama";
import { ScrollTrigger, SplitText, gsap, useGSAP } from "./gsap"; import { saltar } from "./rolagem";
// Cada nota é um bloco. A rolagem troca a pergunta e os mesmos blocos se rearranjam para responder.
const PASSO = .8, FINAL = 1.9, TOTAL = PASSO * 6 + FINAL, SEMANAS = 26, ULTIMA = CENAS.length - 1;
type Bloco = { v: Vista; de: Alvo; para: Alvo; agora: Alvo; atraso: number; rubro: number };
const rgb = new Map<string, number[]>(), ler = (h: string) => { let c = rgb.get(h); if (!c) rgb.set(h, c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); return c; };
const junto = (x: string) => x.replace(/R\$ /g, "R$\u00a0").replace(/ (mil?)\b/g, "\u00a0$1"); // o valor não se separa na quebra de linha
const DUR = 950, suave = (k: number) => (k >= 1 ? 1 : k <= 0 ? 0 : k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2);

export default memo(Panorama);
function Panorama({ vistas, hoje, prazo, calmo, abrir }: { vistas: Vista[]; hoje: number; prazo: number; calmo: boolean; abrir: (n: string) => void }) {
  const raiz = useRef<HTMLElement>(null), tela = useRef<HTMLCanvasElement>(null), titulo = useRef<HTMLHeadingElement>(null), contador = useRef<HTMLParagraphElement>(null), gatilho = useRef<ScrollTrigger | null>(null);
  const [cena, setCena] = useState(0), [rotulos, setRotulos] = useState<Rotulo[]>([]), [semana, setSemana] = useState(SEMANAS), d = useMemo(() => agrupar(vistas), [vistas]);
  const e = useRef({ blocos: [] as Bloco[], w: 0, h: 0, inicio: 0, quadro: 0, visto: false, dia: hoje, cena: 0, plano: null as Cena | null, caixa: { x: 0, y: 0, w: 0, h: 0 } as Caixa, sobre: "" });

  const pintar = useCallback(() => {
    const s = e.current, x = tela.current?.getContext("2d"); s.quadro = 0; if (!x) return; const agora = performance.now(), passou = agora - s.inicio; let vivo = false; x.clearRect(0, 0, s.w, s.h);
    for (const b of s.blocos) {
      const k = suave((passou - b.atraso) / DUR), { de, para, agora: a } = b; if (passou < b.atraso + DUR) vivo = true;
      const arco = Math.sin(Math.PI * k) * Math.min(70, Math.hypot(para.x - de.x, para.y - de.y) * .14); a.x = de.x + (para.x - de.x) * k; a.y = de.y + (para.y - de.y) * k - arco; a.w = de.w + (para.w - de.w) * k; a.h = de.h + (para.h - de.h) * k; a.a = de.a + (para.a - de.a) * k; a.oco = k > .5 ? para.oco : de.oco;
      if (a.a < .01) continue; const vence = s.cena === ULTIMA && b.v.limite < s.dia; if (vence && !b.rubro) b.rubro = agora; else if (!vence) b.rubro = 0;
      const p = b.rubro ? Math.min(1, (agora - b.rubro) / 420) : 1; if (p < 1) vivo = true; const c1 = ler(de.cor), c2 = ler(para.cor), cor = vence ? "#d63a2f" : `rgb(${c1.map((v, i) => Math.round(v + (c2[i] - v) * k)).join()})`, z = (vence && p < 1 ? 1 + Math.sin(p * Math.PI) * .45 : 1) * (s.sobre === b.v.numero ? Math.min(1.12, 1 + 8 / Math.max(a.w, a.h, 1)) : 1), w = a.w * z, h = a.h * z, px = a.x - (w - a.w) / 2, py = a.y - (h - a.h) / 2 - (vence && p < 1 ? Math.sin(p * Math.PI) * 9 : 0);
      x.globalAlpha = a.a; if (a.oco) { x.strokeStyle = "#063553"; x.lineWidth = 1.5; x.strokeRect(px + .75, py + .75, Math.max(0, w - 1.5), Math.max(0, h - 1.5)); } else { x.fillStyle = cor; x.fillRect(px, py, w, h); }
    }
    x.globalAlpha = 1; const m = s.plano?.meses;
    if (s.cena === ULTIMA && m) { const q = new Date(s.dia * 864e5), dias = new Date(Date.UTC(q.getUTCFullYear(), q.getUTCMonth() + 1, 0)).getUTCDate(), px = Math.min(s.caixa.x + s.caixa.w, m.x + (mesDe(s.dia) - m.de + (q.getUTCDate() - 1) / dias) * m.larg); if (px >= m.x) { x.fillStyle = "#063553"; x.fillRect(px - 1, s.caixa.y, 2, s.caixa.h - 34); } }
    if (vivo && s.visto) s.quadro = requestAnimationFrame(pintar);
  }, []);
  const acorda = useCallback(() => { const s = e.current; if (!s.quadro && s.visto) s.quadro = requestAnimationFrame(pintar); }, [pintar]);

  // Contas da última cena, atualizadas direto na página para acompanhar a rolagem
  const avanca = useCallback((k: number) => { const s = e.current, dia = hoje + Math.round(k * SEMANAS * 7); s.dia = dia; const l = d.abertas.filter(v => v.limite < dia), c = contador.current; if (c) { c.querySelector("b")!.textContent = String(l.length); c.querySelector("span")!.textContent = t(l.length === 1 ? "nota fora do prazo em {0}, somando {1}" : "notas fora do prazo em {0}, somando {1}", data(dia), junto(curto(soma(l)))); } acorda(); }, [hoje, d, acorda]);

  const arruma = useCallback((k: number, anima: boolean) => {
    const s = e.current; if (!s.w) return; const largo = s.w >= 900, pad = Math.min(48, Math.max(18, s.w * .035)); s.caixa = largo ? { x: s.w * .43, y: 118, w: s.w * .57 - pad, h: s.h - 118 - 64 } : { x: pad, y: s.h * .39, w: s.w - pad * 2, h: s.h * .61 - 62 };
    const plano = montar(k, d, s.caixa, hoje), antes = new Map(s.blocos.map(b => [b.v.numero, b])), n = d.todas.length; s.plano = plano; s.cena = k; s.inicio = performance.now();
    s.blocos = d.todas.map((v, i) => { const b = antes.get(v.numero), alvo = plano.alvos.get(v.numero), fora = { x: s.w * (.45 + .5 * ((i * 37) % 100) / 100), y: -90, w: 22, h: 22, cor: "#063553", oco: true, a: 0 }, para = alvo ?? fora, de = b ? { ...b.agora, cor: b.para.cor } : { ...para, a: 0, y: para.y + 60 }; return { v, de: anima ? de : { ...para }, para, agora: { ...(anima ? de : para) }, atraso: anima ? (i / Math.max(1, n)) * 380 : 0, rubro: anima ? 0 : 1 }; });
    if (!anima) s.inicio = -1e6; setRotulos(plano.rotulos); acorda();
  }, [d, hoje, acorda]);

  const cenaRef = useRef(cena); cenaRef.current = cena;
  useEffect(() => {
    const s = e.current, c = tela.current!; const mede = () => { const w = c.clientWidth, h = c.clientHeight; if (!w || (w === s.w && h === s.h)) return; const r = Math.min(devicePixelRatio, 2); s.w = w; s.h = h; c.width = w * r; c.height = h * r; c.getContext("2d")!.setTransform(r, 0, 0, r, 0, 0); arruma(cenaRef.current, false); };
    s.w = 0; mede(); const ro = new ResizeObserver(mede), io = new IntersectionObserver(([x]) => { s.visto = x.isIntersecting; if (s.visto) acorda(); }); ro.observe(c); io.observe(c); return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(s.quadro); s.quadro = 0; };
  }, [arruma, acorda]);
  const primeira = useRef(true); useEffect(() => { if (primeira.current) { primeira.current = false; return; } arruma(cena, !calmo); }, [cena]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (calmo) avanca(semana / SEMANAS); }, [calmo, semana, avanca, cena]);

  useGSAP(() => {
    if (calmo) return; const st = ScrollTrigger.create({ trigger: raiz.current, pin: true, start: "top top", end: () => "+=" + innerHeight * TOTAL, invalidateOnRefresh: true, onUpdate: g => { const u = g.progress * TOTAL, k = Math.min(ULTIMA, Math.floor(u / PASSO)); setCena(k); avanca(Math.min(1, Math.max(0, (u - PASSO * ULTIMA - .35) / (FINAL - .6)))); } });
    gatilho.current = st; avanca(0); return () => { gatilho.current = null; };
  }, { scope: raiz, dependencies: [calmo, d], revertOnUpdate: true });
  useGSAP(() => { if (calmo) return; const s = SplitText.create(titulo.current, { type: "words,chars", aria: "none" }); gsap.from(s.chars, { yPercent: 70, opacity: 0, rotate: 7, transformOrigin: "0% 100%", duration: .8, ease: "expo.out", stagger: .014 }); gsap.from(".pan-texto>p", { y: 26, opacity: 0, duration: .8, ease: "expo.out", delay: .15 }); }, { scope: raiz, dependencies: [cena, calmo], revertOnUpdate: true });
  const ir = (k: number) => { const g = gatilho.current; if (!g || calmo) { setCena(k); return; } saltar(g.start + ((k * PASSO + .12) / TOTAL) * (g.end - g.start)); };

  const acha = (ev: React.PointerEvent | React.MouseEvent) => { const r = tela.current!.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; return e.current.blocos.find(({ agora: a }) => a.a > .5 && x >= a.x - 1 && x <= a.x + a.w + 1 && y >= a.y - 1 && y <= a.y + a.h + 1); };
  const mexe = (ev: React.PointerEvent) => { const b = acha(ev), c = tela.current!; if (b) { c.dataset.idade = String(b.v.idade); c.dataset.nota = b.v.fornecedor + "\n" + reais(b.v.saldo) + "\n" + t("Nota {0}", b.v.numero) + ", " + t("{0} dias", b.v.idade); } else { delete c.dataset.idade; delete c.dataset.nota; } c.style.cursor = b ? "pointer" : ""; const n = b?.v.numero ?? ""; if (n !== e.current.sobre) { e.current.sobre = n; acorda(); } };

  const maior = <T extends { l: Vista[] }>(l: T[], f: (x: Vista[]) => number) => l.reduce((a, b) => (f(b.l) > f(a.l) ? b : a), l[0]), { abertas, total } = d, n = abertas.length, voltou = vistas.length - n;
  const sit = maior(d.situacoes, l => l.length), ida = maior(d.idades, soma), seis = d.fornecedores.slice(0, 5), [ind, sim] = d.tipos, porMes = new Map<number, Vista[]>(); for (const v of abertas) porMes.set(mesDe(v.limite), [...(porMes.get(mesDe(v.limite)) ?? []), v]);
  const pico = [...porMes].reduce<[number, Vista[]] | null>((a, b) => (!a || b[1].length > a[1].length ? b : a), null);
  const dentro = (x: string) => /\((.*)\)/.exec(x)?.[1] ?? "";
  const TEXTOS: [string, string][] = !n ? CENAS.map(() => [t("Tudo voltou"), t("Nenhuma nota em aberto.")]) : [
    [t("{0} já voltou", partes([voltou, n])[0]), t("De {0} notas enviadas, {1} retornaram. As outras {2} somam {3} em aberto.", vistas.length, voltou, n, reais(total))],
    [dentro(sit.valor) + " " + sit.nome.toLowerCase(), t("É a maior parte das {0} notas em aberto, com {1}.", n, reais(soma(sit.l)))],
    [t("Onde está o dinheiro"), t("{0} do saldo está na faixa {1}. São {2} em {3} notas.", dentro(ida.valor), ida.nome, reais(soma(ida.l)), ida.l.length)],
    [t("{0} do saldo em {1} mãos", pct(seis.reduce((s, g) => s + soma(g.l), 0), total), seis.length), t("{0} é quem mais concentra, com {1}. A cor de cada nota é a idade dela.", seis[0].nome, reais(soma(seis[0].l)))],
    [t("Duas rotas"), t("{0} notas foram para industrialização, com {1}. As simbólicas são {2}, com {3}.", ind.l.length, reais(soma(ind.l)), sim.l.length, reais(soma(sim.l)))],
    [t("O pico é {0}", nomeMes((pico?.[0] ?? 0) % 12)), t("{0} notas completam {1} dias nesse mês e somam {2}.", pico?.[1].length ?? 0, prazo, reais(soma(pico?.[1] ?? [])))],
    [t("Se nenhuma voltar"), ""]];
  return <div id="panorama"><section className="panorama" ref={raiz} aria-label={t("Panorama")}>
    <canvas ref={tela} aria-hidden="true" onPointerMove={mexe} onPointerLeave={() => { e.current.sobre = ""; acorda(); }} onClick={ev => { const b = acha(ev); if (b) abrir(b.v.numero); }} />
    <div className="pan-texto"><h2 ref={titulo} key={cena + TEXTOS[cena][0]}>{TEXTOS[cena][0]}</h2>{cena < ULTIMA && <p>{junto(TEXTOS[cena][1])}</p>}<p className="pan-conta" ref={contador} hidden={cena !== ULTIMA || !n}><b>0</b><span /></p>{calmo && cena === ULTIMA && <input type="range" min={0} max={SEMANAS} value={semana} onChange={x => setSemana(Number(x.target.value))} aria-label={t("Semanas à frente")} />}</div>
    <div className="pan-rotulos" key={cena} style={calmo ? { animation: "none" } : undefined}>{rotulos.map((r, i) => <div key={i} className={r.fino ? "meio fino" : r.meio ? "meio" : r.pilha ? "empilha" : ""} style={{ left: r.x, top: r.y, width: r.w }}>{r.nome && <span>{r.nome}</span>}{r.valor && <b>{r.valor}</b>}</div>)}</div>
    <nav className="pan-passos" aria-label={t("Cenas do panorama")}>{CENAS.map((c, k) => <button key={c} aria-current={k === cena ? "step" : undefined} onClick={() => ir(k)}><i />{<span>{t(c)}</span>}</button>)}</nav>
  </section></div>;
}
