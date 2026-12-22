"use client";
import { t } from "@/lib/idioma";
import type { Regras } from "@/lib/regras"; import { SECOES, Marca } from "./Topo"; import { irPara } from "./Painel";
export default function Rodape({ viva, fonte, regras, aoAbrir, voltar }: { viva: boolean; fonte: string | null; regras: Regras; aoAbrir: () => void; voltar: () => void }) {
  return <footer className="escuro"><div className="chamada"><h2 className="titulo">{t(viva ? "O painel acompanha a planilha" : fonte ? "Atualizou a planilha?" : "Veja com os seus dados")}</h2><div><p>{t("Escolha a planilha na pasta do OneDrive do computador. O painel relê o arquivo a cada mudança, dentro do navegador, e nada é enviado para fora.")}</p><button onClick={aoAbrir}>{t(fonte ? "Abrir de novo" : "Abrir planilha")}</button>{fonte && <button onClick={voltar}>{t("Voltar ao exemplo")}</button>}</div></div>
    <div className="base"><div style={{ ["--furo" as string]: "#111" }}><Marca /><p>180</p></div><nav aria-label={t("Rodapé")}>{SECOES.map(([id, n]) => <a key={id} href={"#" + id} onClick={e => { e.preventDefault(); irPara(id); }}>{t(n)}</a>)}</nav>
      <ul><li>{t("Prazo legal de {0} dias", regras.prazo)}</li><li>{t("Primeira cobrança aos {0}", regras.inicio)}</li><li>{t("Repete a cada {0} dias úteis", regras.repetir)}</li><li>{t("Até {0} por dia", regras.maximo)}</li></ul></div></footer>;
}
