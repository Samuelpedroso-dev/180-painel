// Endereços das planilhas, fluxos e repositórios. Vêm de fora do código, e a versão pública não tem nenhum.
export type Links = { principal: string; grupos: { nome: string; itens: { nome: string; diz: string; url: string }[] }[] };
export const LINKS: Links | null = process.env.NEXT_PUBLIC_LINKS ? JSON.parse(process.env.NEXT_PUBLIC_LINKS) : null;
export const abrirFora = (url: string) => { const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; document.body.append(a); a.click(); a.remove(); };
