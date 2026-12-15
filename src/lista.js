// Leitura pública da lista de trabalhos (só isto vai para o site dos clientes).
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

export async function listarPublico() {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const url =
      `${SUPABASE_URL}/rest/v1/trabalhos` +
      `?select=nome,descricao,tempo,preco,foto_url&ativo=eq.true&order=ordem.asc,criado_em.asc`;
    const r = await fetch(url, { headers: { apikey: SUPABASE_KEY }, signal: ctl.signal });
    if (!r.ok) return [];
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}