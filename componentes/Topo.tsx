"use client";
import { t } from "@/lib/idioma";
import { useEffect, useRef, useState } from "react";
import { irPara } from "./Painel";
export const SECOES = [["hoje", "Hoje"], ["prazo", "Prazo"], ["panorama", "Panorama"], ["fila", "Fila"], ["fornecedores", "Fornecedores"], ["notas", "Notas"]] as const;
export const Marca = () => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M3 3h12v6h6v12H9v-6H3z" fill="currentColor" /><path d="M9 15V9h6" fill="none" stroke="var(--furo,#fff)" strokeWidth="2.4" /></svg>;
// Com logo nas versões da empresa, com o símbolo do 180 na pública
export const LOGO = process.env.NEXT_PUBLIC_LOGO ?? "";
export const Selo = ({ logo }: { logo: string }) => logo ? <img className="logo" src={logo} width={920} height={320} alt={t("Logo da empresa")} /> : <Marca />;
const irmao = (n: string) => LOGO.replace("logo.png", n);
export const SIMBOLO = LOGO && irmao("simbolo.png");
export const LOGO_BRANCO = LOGO && irmao("logo-branco.png"), MARCAS = LOGO && irmao("marcas.png");
export const Simbolo = ({ classe }: { classe: string }) => LOGO ? <img className={classe} src={irmao("simbolo.png")} width={540} height={540} alt="" aria-hidden="true" /> : null;
// O símbolo dá uma volta a cada leitura nova da planilha
export type Leitura = { hora: string; sumiu: boolean; nome: string; visto: number };
const OFICIAL = process.env.NEXT_PUBLIC_OFICIAL ?? "";
export const Vivo = ({ hora, sumiu, nome, visto }: Leitura) => { const copia = !!OFICIAL && nome !== OFICIAL, velha = new Date(visto).toDateString() !== new Date().toDateString();
  return <span className={"vivo" + (sumiu || copia || velha ? " parou" : "")} role="status">{LOGO ? <Simbolo key={hora} classe="giro" /> : <i />}{sumiu ? t("Perdi o acesso à planilha. Tentando de novo.") : copia ? t("Atenção, este arquivo não é a planilha oficial. Lendo {0}, salvo em {1}", nome, hora) : velha ? t("Planilha sem mudança desde {0}", hora) : t("Ao vivo, planilha salva em {0}", hora)}</span>; };
export default function Topo({ logo, aoMarca, calmo, aoTrocar, aoAbrir, aoMenu, aberto }: { logo: string; aoMarca: () => void; calmo: boolean; aoTrocar: () => void; aoAbrir: () => void; aoMenu: () => void; aberto: boolean }) {
  const barra = useRef<HTMLDivElement>(null), [atual, setAtual] = useState("hoje"), [menu, setMenu] = useState(false);
  useEffect(() => {
    let q = 0; const f = () => { q = 0; const alt = document.documentElement.scrollHeight - innerHeight; barra.current?.style.setProperty("--p", String(alt > 0 ? scrollY / alt : 0));
      let a = "hoje"; for (const [id] of SECOES) { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top < innerHeight * .4) a = id; } setAtual(a); };
    const s = () => { if (!q) q = requestAnimationFrame(f); }; addEventListener("scroll", s, { passive: true }); f(); return () => { removeEventListener("scroll", s); cancelAnimationFrame(q); };
  }, []);
  const vai = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setMenu(false); irPara(id); };
  return <header className={"topo" + (menu ? " aberto" : "")}><nav aria-label={t("Principal")}>
    <a className="marca" href="#hoje" onClick={e => { if (!LOGO) return vai("hoje")(e); e.preventDefault(); aoMarca(); }} aria-label={t("180, início")}><Selo logo={logo} />{!LOGO && <b>180</b>}</a>
    <div className="elos" id="menu">{SECOES.map(([id, n]) => <a key={id} href={"#" + id} onClick={vai(id)} aria-current={atual === id ? "true" : undefined}>{t(n)}</a>)}
      <button onClick={aoTrocar} aria-pressed={!calmo}>{t(calmo ? "Ligar animações" : "Reduzir animações")}</button></div>
    <span className="vaga" />
    <button className="abre" onClick={aoAbrir}>{t("Abrir planilha")}</button>
    <button className="menu180" onClick={aoMenu} aria-haspopup="dialog" aria-expanded={aberto}>{t("Menu")}</button>
    <button className="hamb" aria-label={t("Seções")} aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}><i /><i /></button>
  </nav><div className="andou" ref={barra} aria-hidden="true"><i /></div></header>;
}
