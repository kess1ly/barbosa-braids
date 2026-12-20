// API do painel (login, tabela e fotos). Sem dependências: só fetch.
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

const CHAVE = "bb_sessao";
const PREFIXO_FOTO = `${SUPABASE_URL}/storage/v1/object/public/fotos/`;
let s = null;

function semRede() {
  const e = new Error("Sem conexão com a internet. Confira o sinal e tente de novo.");
  e.rede = true;
  return e;
}

function semSessao() {
  const e = new Error("Sua sessão acabou. Entre de novo.");
  e.sessao = true;
  return e;
}

function salvar(x) {
  s = x;
  try { x ? localStorage.setItem(CHAVE, JSON.stringify(x)) : localStorage.removeItem(CHAVE); } catch {}
}

export function sessao() {
  if (!s) { try { s = JSON.parse(localStorage.getItem(CHAVE)); } catch { s = null; } }
  return s;
}

async function pedirToken(grant, corpo) {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(corpo)
  }).catch(() => { throw semRede(); });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(r.status === 400 ? "E-mail ou senha incorretos." : "Não foi possível entrar. Tente de novo.");
    e.sessao = true;
    throw e;
  }
  return d;
}

function guardar(d, email) {
  salvar({ access: d.access_token, refresh: d.refresh_token, exp: Date.now() + d.expires_in * 1000, email });
}

export async function entrar(email, senha) {
  guardar(await pedirToken("password", { email, password: senha }), email);
}

export function sair() { salvar(null); }

async function token() {
  if (!sessao()) throw semSessao();
  if (Date.now() > s.exp - 60000) {
    try { guardar(await pedirToken("refresh_token", { refresh_token: s.refresh }), s.email); }
    catch (e) { if (e.rede) throw e; salvar(null); throw semSessao(); }  // falha de sinal não desloga
  }
  return s.access;
}

async function pedir(caminho, opcoes = {}) {
  const tk = await token();
  const r = await fetch(`${SUPABASE_URL}${caminho}`, {
    ...opcoes,
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${tk}`, ...(opcoes.headers || {}) }
  }).catch(() => { throw semRede(); });
  if (r.status === 401) { salvar(null); throw semSessao(); }
  if (!r.ok) {
    let m = "";
    try { const j = await r.json(); m = j.message || j.error || ""; } catch {}
    throw new Error(r.status === 413
      ? "A foto é grande demais. Tente outra."
      : "Não foi possível concluir. Tente de novo em instantes." + (m ? ` (${m})` : ""));
  }
  return r;
}

const JSONH = { "Content-Type": "application/json", Prefer: "return=representation" };
const TABELA = "/rest/v1/trabalhos";

export async function listar() {
  return (await pedir(`${TABELA}?select=*&order=ordem.asc,criado_em.asc`)).json();
}

export async function proximaOrdem() {
  const r = await (await pedir(`${TABELA}?select=ordem&order=ordem.desc&limit=1`)).json();
  return (r[0]?.ordem || 0) + 1;
}

export async function criar(dados) {
  return (await pedir(TABELA, { method: "POST", headers: JSONH, body: JSON.stringify(dados) })).json();
}

export async function atualizar(id, dados) {
  return (await pedir(`${TABELA}?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH", headers: JSONH, body: JSON.stringify(dados)
  })).json();
}

export async function apagar(t) {
  await pedir(`${TABELA}?id=eq.${encodeURIComponent(t.id)}`, { method: "DELETE" });
  if (t.foto_url) apagarFoto(t.foto_url).catch(() => {});
}

export async function enviarFoto(blob) {
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const nome = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await pedir(`/storage/v1/object/fotos/${nome}`, {
    method: "POST",
    headers: { "Content-Type": blob.type, "cache-control": "max-age=31536000" },
    body: blob
  });
  return PREFIXO_FOTO + nome;
}

export async function apagarFoto(url) {
  if (!url || !url.startsWith(PREFIXO_FOTO)) return;
  await pedir(`/storage/v1/object/fotos/${url.slice(PREFIXO_FOTO.length)}`, { method: "DELETE" });
}