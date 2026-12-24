"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { partes } from "@/lib/formato";
// Gráficos em SVG puro, sem biblioteca, para o painel tradicional
export type Fatia = { id: string; nome: string; valor: number; cor: string; dica?: string };
type Dica = { x: number; y: number; texto: ReactNode } | null;

export function useLargura<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const r = useRef<T>(null), [w, setW] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width))); o.observe(r.current!); return () => o.disconnect(); }, []);
  return [r, w];
}

export function Balao({ dica }: { dica: Dica }) {
  if (!dica) return null;
  const vira = dica.x > innerWidth - 240;
  return <div className="bi-balao" role="presentation" style={{ left: dica.x, top: dica.y, transform: `translate(${vira ? "calc(-100% - 14px)" : "14px"},-50%)` }}>{dica.texto}</div>;
}
export const useDica = () => {
  const [dica, setDica] = useState<Dica>(null);
  return { dica, solta: () => setDica(null), em: (texto: ReactNode) => (e: React.PointerEvent) => setDica({ x: e.clientX, y: e.clientY, texto }) };
};

const ponto = (r: number, a: number) => `${(100 + r * Math.sin(a)).toFixed(2)} ${(100 - r * Math.cos(a)).toFixed(2)}`;
const arco = (de: number, ate: number, r: number, furo: number) => {
  const fim = Math.min(ate, de + Math.PI * 2 - .0001), g = fim - de > Math.PI ? 1 : 0;
  return furo ? `M${ponto(r, de)}A${r} ${r} 0 ${g} 1 ${ponto(r, fim)}L${ponto(furo, fim)}A${furo} ${furo} 0 ${g} 0 ${ponto(furo, de)}Z` : `M100 100L${ponto(r, de)}A${r} ${r} 0 ${g} 1 ${ponto(r, fim)}Z`;
};

// Pizza ou rosca, com a legenda ao lado levando valor e porcentagem
export function Pizza({ fatias, furo = 0, centro, sub, formato, marcada, escolher }: { fatias: Fatia[]; furo?: number; centro?: string; sub?: string; formato: (v: number) => string; marcada: string; escolher?: (id: string) => void }) {
  const total = fatias.reduce((s, f) => s + f.valor, 0), { dica, em, solta } = useDica(), [sobre, setSobre] = useState("");
  const porc = partes(fatias.map(f => f.valor)); let a = 0;
  const apagada = (id: string) => (marcada && marcada !== id) || (sobre && sobre !== id);
  return <div className="bi-pizza"><svg viewBox="0 0 200 200" aria-hidden="true" onPointerLeave={() => { solta(); setSobre(""); }}>
      {!total && <circle cx="100" cy="100" r={furo ? (96 + furo) / 2 : 96} fill={furo ? "none" : "#eceff3"} stroke="#eceff3" strokeWidth={furo ? 96 - furo : 0} />}
      <g className="bi-gira">{fatias.map((f, k) => { if (!(f.valor > 0)) return null; const de = a; a += (f.valor / total) * Math.PI * 2; return <path key={f.id} d={arco(de, a, 96, furo)} fill={f.cor} className={apagada(f.id) ? "apagada" : ""} onPointerMove={e => { setSobre(f.id); em(<><b>{f.nome}</b><span>{formato(f.valor)}, {porc[k]}</span>{f.dica && <span>{f.dica}</span>}</>)(e); }} onClick={() => escolher?.(f.id)} style={{ cursor: escolher ? "pointer" : "default" }} />; })}</g>
      {centro && <><text x="100" y={sub ? 101 : 110} className="bi-centro">{centro}</text>{sub && <text x="100" y="121" className="bi-sub">{sub}</text>}</>}
    </svg>
    <ul className="bi-legenda">{fatias.map((f, k) => { const miolo = <><i style={{ background: f.cor }} /><span>{f.nome}</span><b>{formato(f.valor)}</b><em>{porc[k]}</em></>; return <li key={f.id} className={apagada(f.id) ? "apagada" : ""} onPointerEnter={() => setSobre(f.id)} onPointerLeave={() => setSobre("")}>{escolher ? <button aria-pressed={marcada === f.id} onClick={() => escolher(f.id)}>{miolo}</button> : <div>{miolo}</div>}</li>; })}</ul>
    <Balao dica={dica} /></div>;
}

export type Barra = { id: string; nome: string; valor: number; dica: string; rotulo: string; lado: string };
export function Barras({ itens, cor, marcada, escolher }: { itens: Barra[]; cor: string; marcada: string; escolher: (id: string) => void }) {
  const max = Math.max(1, ...itens.map(i => i.valor)), { dica, em, solta } = useDica();
  return <div className="bi-barras" onPointerLeave={solta}>{itens.map(i => <button key={i.id} aria-pressed={marcada === i.id} aria-label={i.nome + ", " + i.rotulo} className={marcada && marcada !== i.id ? "apagada" : ""} onClick={() => escolher(i.id)} onPointerMove={em(<><b>{i.nome}</b><span>{i.dica}</span></>)}>
    <span>{i.nome}</span><i><u style={{ width: (i.valor / max) * 100 + "%", background: cor }} /></i><b>{i.rotulo}</b><em>{i.lado}</em></button>)}<Balao dica={dica} /></div>;
}

// Escala com degraus redondos
const escala = (max: number) => { const alvo = Math.max(1, max) / 4, b = 10 ** Math.floor(Math.log10(alvo)), passo = Math.max(1, [1, 2, 5, 10].map(x => x * b).find(x => x >= alvo)!), n = Math.ceil(Math.max(1, max) / passo); return { topo: n * passo, marcas: Array.from({ length: n + 1 }, (_, i) => i * passo) }; };
const H = 240, ESQ = 34, BASE = 28, TOPO = 18;

export type Coluna = { id: string; nome: string; partes: { valor: number; cor: string }[]; valor?: string; dica: string };
export function Colunas({ itens, rotulo }: { itens: Coluna[]; rotulo: string }) {
  const [r, w] = useLargura<HTMLDivElement>(), { dica, em, solta } = useDica(), soma = (c: Coluna) => c.partes.reduce((s, p) => s + p.valor, 0), { topo, marcas } = escala(Math.max(0, ...itens.map(soma)));
  const y = (v: number) => H - BASE - (v / topo) * (H - BASE - TOPO), faixa = (w - ESQ) / Math.max(1, itens.length), larg = Math.min(24, faixa * .6);
  const extra = itens.some(c => c.valor) && faixa >= 50 ? 18 : 0;
  return <div ref={r} className="bi-tela">{w > 0 && <svg width={w} height={H + extra} role="img" aria-label={rotulo} onPointerLeave={solta}>
    {marcas.map(m => <g key={m}><line x1={ESQ} x2={w} y1={y(m)} y2={y(m)} className={m ? "bi-grade" : "bi-base"} /><text x={ESQ - 8} y={y(m) + 4} textAnchor="end">{m}</text></g>)}
    {itens.map((c, i) => { const x = ESQ + faixa * i + (faixa - larg) / 2, t = soma(c), vivas = c.partes.filter(p => p.valor > 0); let feito = 0; return <g key={c.id} className="bi-coluna">
      {vivas.map((p, j) => { const y1 = y(feito), y0 = y(feito + p.valor) + (j < vivas.length - 1 ? 2 : 0), k = j === vivas.length - 1 ? Math.min(4, y1 - y0) : 0; feito += p.valor; return <path key={j} fill={p.cor} d={`M${x} ${y1}V${y0 + k}q0 ${-k} ${k} ${-k}H${x + larg - k}q${k} 0 ${k} ${k}V${y1}Z`} />; })}
      {t > 0 && c.valor && faixa >= 50 && <text x={x + larg / 2} y={H + 10} textAnchor="middle" className="bi-colval">{c.valor}</text>}{t > 0 && <text x={x + larg / 2} y={y(t) - 6} textAnchor="middle" className="bi-valor">{t}</text>}{(faixa >= 46 || i % 2 === 0) && <text x={x + larg / 2} y={H - 8} textAnchor="middle">{c.nome}</text>}
      <rect x={ESQ + faixa * i} y="0" width={faixa} height={H} fill="transparent" onPointerMove={em(<><b>{c.nome}</b><span>{c.dica}</span></>)} /></g>; })}
  </svg>}<Balao dica={dica} /></div>;
}

export type Ponto = { nome: string; valor: number; dica: string };
export function Area({ pontos, cor, rotulo }: { pontos: Ponto[]; cor: string; rotulo: string }) {
  const [r, w] = useLargura<HTMLDivElement>(), { dica, em, solta } = useDica(), [em_, setEm] = useState(-1), id = useId(), { topo, marcas } = escala(Math.max(0, ...pontos.map(p => p.valor)));
  const y = (v: number) => H - BASE - (v / topo) * (H - BASE - TOPO), x = (i: number) => ESQ + 6 + ((w - ESQ - 40) * i) / Math.max(1, pontos.length - 1), linha = pontos.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.valor).toFixed(1)).join(""), fim = pontos.length - 1, cada = Math.ceil(pontos.length / Math.max(2, Math.floor(w / 80)));
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(), i = Math.max(0, Math.min(fim, Math.round(((e.clientX - b.left - ESQ - 6) / (w - ESQ - 40)) * fim))); setEm(i); em(<><b>{pontos[i].nome}</b><span>{pontos[i].dica}</span></>)(e); };
  return <div ref={r} className="bi-tela">{w > 0 && <svg width={w} height={H} role="img" aria-label={rotulo} onPointerMove={move} onPointerLeave={() => { solta(); setEm(-1); }}>
    <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={cor} stopOpacity=".22" /><stop offset="1" stopColor={cor} stopOpacity=".03" /></linearGradient></defs>
    {marcas.map(m => <g key={m}><line x1={ESQ} x2={w} y1={y(m)} y2={y(m)} className={m ? "bi-grade" : "bi-base"} /><text x={ESQ - 8} y={y(m) + 4} textAnchor="end">{m}</text></g>)}
    {pontos.map((p, i) => i % cada === 0 && <text key={i} x={x(i)} y={H - 8} textAnchor={i ? "middle" : "start"}>{p.nome}</text>)}
    <path d={`${linha}L${x(fim)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={`url(#${id})`} /><path d={linha} fill="none" stroke={cor} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    {em_ >= 0 && <line x1={x(em_)} x2={x(em_)} y1={TOPO} y2={y(0)} className="bi-mira" />}<circle cx={x(em_ < 0 ? fim : em_)} cy={y(pontos[em_ < 0 ? fim : em_].valor)} r="5" fill={cor} stroke="#fff" strokeWidth="2" />
    {em_ < 0 && <text x={x(fim)} y={y(pontos[fim].valor) - 10} textAnchor="middle" className="bi-valor">{pontos[fim].valor}</text>}
  </svg>}<Balao dica={dica} /></div>;
}

// Todas as notas em aberto na régua dos 180 dias, uma coluna por dia de idade
export function Regua({ dias, cores, inicio, prazo, faixa, escolher, rotulo, hoje }: { dias: { idade: number; nivel: number; n: number; dica: string; titulo: string }[]; cores: readonly string[]; inicio: number; prazo: number; faixa: string; escolher: (nivel: string) => void; rotulo: string; hoje: [string, string] }) {
  const [r, w] = useLargura<HTMLDivElement>(), { dica, em, solta } = useDica(), alto = 188, chao = alto - 30, fim = Math.max(prazo + 8, ...dias.map(d => d.idade + 3)), x = (d: number) => (d / fim) * w, larg = Math.max(2, w / fim - 1.5), pico = Math.max(1, ...dias.map(d => d.n)), y = (n: number) => (n / pico) * (chao - 30);
  return <div ref={r} className="regua180" onPointerLeave={solta}>{w > 0 && <svg width={w} height={alto} role="img" aria-label={rotulo}>
    <rect x={x(inicio)} width={x(prazo) - x(inicio)} y="0" height={chao} className="r-zona" />
    <line x1="0" x2={w} y1={chao} y2={chao} className="r-chao" />
    {[0, inicio, prazo].map((d, i) => <g key={d}>{i > 0 && <line x1={x(d)} x2={x(d)} y1="0" y2={chao} className={i === 2 ? "r-limite" : "r-marco"} />}<text x={x(d) + (i ? 0 : 0)} y={alto - 8} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"}>{d + " " + hoje[1]}</text>{i > 0 && <text x={x(d) - 8} y="14" textAnchor="end" className="r-nome">{i === 1 ? hoje[0].split("|")[0] : hoje[0].split("|")[1]}</text>}</g>)}
    {dias.map(d => <g key={d.idade} className={"r-dia" + (faixa && faixa !== String(d.nivel) ? " apagada" : "")} onPointerMove={em(<><b>{d.titulo}</b><span>{d.dica}</span></>)} onClick={() => escolher(String(d.nivel))}><rect x={x(d.idade) - 1} width={larg + 2} y="0" height={chao} fill="transparent" /><rect x={x(d.idade)} width={larg} y={chao - Math.max(4, y(d.n))} height={Math.max(4, y(d.n))} rx={Math.min(3, larg / 2)} fill={cores[d.nivel]} /></g>)}
  </svg>}<Balao dica={dica} /></div>;
}
