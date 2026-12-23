// Relê a planilha do próprio computador sempre que ela muda. Nada sai do navegador.
export type Alca = { name: string; getFile: () => Promise<File>; queryPermission?: (o: { mode: "read" }) => Promise<string>; requestPermission?: (o: { mode: "read" }) => Promise<string> };
const banco = () => new Promise<IDBObjectStore>((ok, erro) => { const p = indexedDB.open("180", 1); p.onupgradeneeded = () => p.result.createObjectStore("alca"); p.onerror = () => erro(p.error); p.onsuccess = () => ok(p.result.transaction("alca", "readwrite").objectStore("alca")); });
export async function guardar(a: Alca | null) { try { const s = await banco(); if (a) s.put(a, "planilha"); else s.delete("planilha"); } catch {} }
export async function guardada(): Promise<Alca | null> { try { const s = await banco(); return await new Promise(ok => { const r = s.get("planilha"); r.onsuccess = () => ok(r.result ?? null); r.onerror = () => ok(null); }); } catch { return null; } }
export const liberada = async (a: Alca, pedir = false) => { try { if (await a.queryPermission?.({ mode: "read" }) === "granted") return true; return pedir && await a.requestPermission?.({ mode: "read" }) === "granted"; } catch { return false; } };
// null quando o navegador não oferece a escolha, "" quando a pessoa cancela
export async function escolher(): Promise<Alca | null | ""> {
  const w = window as unknown as { showOpenFilePicker?: (o: unknown) => Promise<Alca[]> }; if (!w.showOpenFilePicker) return null;
  try { return (await w.showOpenFilePicker({ types: [{ description: "Excel", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] } }] }))[0]; } catch (e) { return (e as Error).name === "AbortError" ? "" : null; }
}
export function vigiar(a: Alca, inicio: number, mudou: (f: File) => Promise<void>, sumiu: (s: boolean) => void, cada = 2000) {
  let visto = inicio, vivo = true, ocupado = false;
  const olha = async () => { if (!vivo || ocupado) return; ocupado = true; try { const f = await a.getFile(); if (vivo && f.lastModified !== visto) { await mudou(f); visto = f.lastModified; } if (vivo) sumiu(false); } catch { if (vivo) sumiu(true); } ocupado = false; };
  // Com a aba escondida o navegador atrasa os relógios, então ela também olha na hora em que volta
  const volta = () => { if (!document.hidden) olha(); }, r = setInterval(olha, cada); addEventListener("focus", volta); document.addEventListener("visibilitychange", volta);
  return () => { vivo = false; clearInterval(r); removeEventListener("focus", volta); document.removeEventListener("visibilitychange", volta); };
}
