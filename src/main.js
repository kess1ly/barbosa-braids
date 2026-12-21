import "./style.css";
import { WHATSAPP, MENSAGEM, INSTAGRAM, LOCAL, HERO_FOTO } from "./config.js";
import { PADRAO } from "./padrao.js";
import { listarPublico } from "./lista.js";

const $ = id => document.getElementById(id);
const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
const quando = ms => (reduz ? 0 : ms);
const zap = texto => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

/* ---------- links do WhatsApp ---------- */
document.querySelectorAll("[data-zap]").forEach(a => {
  a.href = zap(a.dataset.msg || MENSAGEM);
  a.target = "_blank";
  a.rel = "noopener";
});

/* ---------- galeria ---------- */
const grade = $("grade");

// Aceita tanto a linha do Supabase quanto os estilos iniciais (padrao.js)
// "A combinar" e "Sob consulta" são os valores antigos de quando nada foi preenchido: não mostramos.
const VAZIOS = ["a combinar", "sob consulta"];
const limpo = v => (v && !VAZIOS.includes(String(v).trim().toLowerCase()) ? String(v).trim() : "");

function normalizar(t) {
  return {
    id: t.id,
    nome: t.nome,
    desc: t.descricao ?? t.desc ?? "",
    tempo: limpo(t.tempo),
    preco: limpo(t.preco),
    src: t.foto_url || (t.foto ? `/fotos/${t.foto}.jpg` : "")
  };
}

// Coloca a foto em "caixa"; se não houver foto ou falhar, "marca" ganha o desenho de tranças.
function colocarFoto(caixa, marca, t, largura, altura, urgente) {
  caixa.textContent = "";
  marca.classList.remove("sem-foto");
  if (!t.src) { marca.classList.add("sem-foto"); return; }
  const img = new Image();
  img.alt = `Trabalho de ${t.nome}`;
  img.width = largura;
  img.height = altura;
  img.loading = urgente ? "eager" : "lazy";
  img.decoding = "async";
  img.addEventListener("error", () => marca.classList.add("sem-foto"));
  img.src = t.src;
  caixa.appendChild(img);
}

function montarGaleria(itens) {
  grade.textContent = "";
  const aparecer = "IntersectionObserver" in window && !reduz
    ? new IntersectionObserver((vistos, obs) => vistos.forEach(v => {
        if (v.isIntersecting) { v.target.classList.add("vis"); obs.unobserve(v.target); }
      }), { rootMargin: "0px 0px -8% 0px" })
    : null;

  itens.forEach((t, i) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.innerHTML = `<div class="foto"></div><span class="nome"><b></b><span class="mais" aria-hidden="true">+</span></span>`;
    card.querySelector("b").textContent = t.nome;
    card.style.transitionDelay = (i % 2) * 90 + "ms";
    colocarFoto(card.querySelector(".foto"), card, t, 450, 560, false);
    card.addEventListener("click", () => abrir(t, card));
    grade.appendChild(card);
    if (aparecer) aparecer.observe(card); else card.classList.add("vis");
  });
}

// Foto do hero: a do config.js, ou a do primeiro trabalho que tiver foto. Sem foto, fica o desenho de tranças.
function heroFoto(itens) {
  const t = HERO_FOTO
    ? { nome: "Barbosa Braids", src: HERO_FOTO }
    : (itens.find(x => x.src) || { nome: "Barbosa Braids", src: "" });
  colocarFoto($("hero-img"), $("hero-foto"), t, 720, 900, true);
}

async function carregar() {
  let lista = [];
  try { lista = await listarPublico(); } catch { /* sem internet ou Supabase fora: usa os iniciais */ }
  const itens = (lista.length ? lista : PADRAO).map(normalizar);
  montarGaleria(itens);
  heroFoto(itens);
}
carregar();

/* ---------- painel do trabalho ---------- */
const painel = $("painel");
let ultimoFoco = null;

function abrir(t, origem) {
  ultimoFoco = origem;
  $("p-nome").textContent = t.nome;
  $("p-desc").textContent = t.desc;
  $("p-desc").hidden = !t.desc;
  const chips = $("p-chips");
  chips.textContent = "";
  [["Duração", t.tempo], ["Valor", t.preco]].forEach(([rotulo, valor]) => {
    if (!valor) return;
    const c = document.createElement("div");
    c.className = "chip";
    const s = document.createElement("small");
    s.textContent = rotulo;
    const b = document.createElement("b");
    b.textContent = valor;
    c.append(s, b);
    chips.append(c);
  });
  chips.hidden = !chips.children.length;
  $("p-zap").href = zap(`Oi! Quero agendar ${t.nome}.`);
  $("p-zap").target = "_blank";
  $("p-zap").rel = "noopener";

  const box = $("p-foto");
  box.className = "painel-foto";
  colocarFoto(box, box, t, 900, 1100, true);

  painel.classList.add("aberto");
  painel.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  painel.querySelector(".painel-x").focus();
  dispatchEvent(new CustomEvent("trabalho-aberto", { detail: t }));
}

function fechar() {
  painel.classList.remove("aberto");
  painel.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (ultimoFoco) ultimoFoco.focus();
}

painel.querySelectorAll("[data-fechar]").forEach(el => el.addEventListener("click", fechar));
addEventListener("keydown", e => {
  if (e.key === "Escape" && painel.classList.contains("aberto")) fechar();
});

/* ---------- topo ---------- */
const topo = $("topo");
let esperando = false;
function aoRolar() {
  esperando = false;
  topo.classList.toggle("solido", scrollY > 24);
}

addEventListener("scroll", () => { if (!esperando) { esperando = true; requestAnimationFrame(aoRolar); } }, { passive: true });
aoRolar();

/* ---------- rodapé: Instagram e local só aparecem se estiverem no config.js ---------- */
(function () {
  const alvo = $("rod-extra");
  if (!INSTAGRAM && !LOCAL) return;
  if (INSTAGRAM) {
    const a = document.createElement("a");
    a.href = `https://instagram.com/${INSTAGRAM.replace(/^@/, "")}`;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = INSTAGRAM.startsWith("@") ? INSTAGRAM : "@" + INSTAGRAM;
    alvo.append(a);
  }
  if (INSTAGRAM && LOCAL) alvo.append(" · ");
  if (LOCAL) alvo.append(LOCAL);
  alvo.hidden = false;
})();

/* =====================================================
   INTRO
   ===================================================== */
const intro = $("intro");
const marca = $("marca");

/* marca: duas linhas com máscara, letras sobem */
let n = 0;
["BARBOSA", "BRAIDS"].forEach(p => {
  const lin = document.createElement("span");
  lin.className = "lin";
  p.split("").forEach(ch => {
    const s = document.createElement("span");
    s.className = "l";
    s.textContent = ch;
    s.style.transitionDelay = n++ * 55 + "ms";
    lin.appendChild(s);
  });
  marca.appendChild(lin);
});

/* cartazes com tranças desenhadas no canvas */
const paletas = [
  ["#a3733c", "#5d3921", "#b8844a"],
  ["#d9a941", "#8a6a25", "#e8c068"],
  ["#a3733c", "#3b2114", "#5d3921"]
];
const cartazes = [...document.querySelectorAll(".cartaz")].map((el, i) => {
  const cv = el.querySelector("canvas");
  return { el, cv, g: cv.getContext("2d"), cores: paletas[i], inicio: null, feito: false, w: 0, h: 0, cw: 0, d: 1, sp: null };
});

// Cada "trança" é desenhada uma única vez num sprite; depois só é carimbada (bem mais leve).
function sprite(c, cor) {
  const rx = c.cw * 0.36, ry = c.cw * 0.21;
  const w = Math.ceil(rx * 2 + 4), h = Math.ceil(ry * 2 + 4);
  const s = document.createElement("canvas");
  s.width = Math.ceil(w * c.d);
  s.height = Math.ceil(h * c.d);
  const g = s.getContext("2d");
  g.scale(c.d, c.d);
  g.translate(w / 2, h / 2);
  g.lineWidth = 1.4;
  g.strokeStyle = "#1b0e08";
  g.beginPath();
  g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = cor;
  g.fill();
  g.stroke();
  g.beginPath();
  g.ellipse(-rx * 0.15, -ry * 0.3, rx * 0.55, ry * 0.28, 0, 0, Math.PI * 2);
  g.fillStyle = c.cores[2];
  g.globalAlpha = 0.45;
  g.fill();
  return { img: s, w, h };
}

function medir() {
  cartazes.forEach(c => {
    c.d = Math.min(devicePixelRatio || 1, 1.5);
    c.w = c.cv.clientWidth;
    c.h = c.cv.clientHeight;
    c.cw = c.w / 6;
    c.cv.width = Math.round(c.w * c.d);
    c.cv.height = Math.round(c.h * c.d);
    c.sp = [sprite(c, c.cores[1]), sprite(c, c.cores[0])]; // [esquerda, direita]
  });
}
medir();

const COS = Math.cos(0.6), SIN = Math.sin(0.6);
function trancas(c, prog, t) {
  const g = c.g, cols = 6, cw = c.cw, rx = cw * 0.36, ry = cw * 0.21, D = c.d;
  const passo = ry * 1.2, linhas = Math.ceil(c.h / passo) + 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#1b0e08";
  g.fillRect(0, 0, c.cv.width, c.cv.height);
  for (let col = 0; col < cols; col++) {
    for (let r = 0; r < linhas; r++) {
      const q = (r / linhas) * 0.7 + (col / cols) * 0.3;
      const k = Math.min(Math.max((prog - q) / 0.18, 0), 1);
      if (k <= 0) continue;
      const fund = 0.3 + 0.9 * (r / linhas);
      const cx = col * cw + cw / 2 + Math.sin(r * 0.2 + col * 0.9 + t * 0.0007) * cw * 0.24 * fund;
      const cy = r * passo + ry;
      const lado = r % 2 ? 1 : -1;
      for (let i = 0; i < 2; i++) {
        const d = i ? 1 : -1;
        const cs = COS * k * D, sn = d * lado * SIN * k * D, sp = c.sp[i];
        g.setTransform(cs, sn, -sn, cs, (cx + d * rx * 0.4) * D, cy * D);
        g.drawImage(sp.img, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
      }
    }
  }
}

// O desenho só roda enquanto as tranças "crescem". Depois que termina, fica parado e não gasta mais nada.
let vivo = true, rodando = false;
function quadro(agora) {
  let ativo = false;
  cartazes.forEach(c => {
    if (c.feito) return;
    ativo = true;
    if (c.inicio === null) return;
    const p = reduz ? 1 : Math.min((agora - c.inicio) / 2200, 1);
    trancas(c, p, reduz ? 0 : agora);
    if (p >= 1) c.feito = true;
  });
  rodando = ativo && vivo;
  if (rodando) requestAnimationFrame(quadro);
}
function acordar() {
  if (!rodando && vivo) { rodando = true; requestAnimationFrame(quadro); }
}
acordar();

let rz;
addEventListener("resize", () => {
  cancelAnimationFrame(rz);
  rz = requestAnimationFrame(() => {
    medir();
    cartazes.forEach(c => { if (c.feito) { c.feito = false; c.inicio = -1e9; } });
    acordar();
  });
});

/* sequência: espera as fontes carregarem para não dar tranco no meio da animação */
const fontes = Promise.race([
  document.fonts
    ? Promise.all([document.fonts.load("800 1em Archivo"), document.fonts.load('1em "Permanent Marker"')])
    : Promise.resolve(),
  new Promise(ok => setTimeout(ok, 1200))
]).catch(() => {});
fontes.then(() => {
  setTimeout(() => intro.classList.add("on"), quando(100));
  cartazes.forEach((c, i) =>
    setTimeout(() => {
      c.el.classList.add("cai");
      c.inicio = performance.now() + (reduz ? 0 : 300);
    }, quando(800 + i * 380))
  );
  setTimeout(() => $("tag")?.classList.add("on2"), quando(2200));
  setTimeout(() => $("entrar")?.classList.add("on2"), quando(2700));
});

/* saída: a cortina sobe e revela o site; a animação para */
let saiu = false;
function entrar() {
  if (saiu) return;
  saiu = true;
  intro.classList.add("saindo");
  setTimeout(() => {
    intro.classList.add("fim");
    document.body.classList.remove("travado");
    scrollTo(0, 0);
    setTimeout(() => {
      vivo = false;
      intro.remove();
    }, 900);
  }, reduz ? 50 : 850);
}
$("entrar").addEventListener("click", entrar);
$("pular").addEventListener("click", entrar);
addEventListener("keydown", e => {
  if (e.key === "Enter" && !saiu && !painel.classList.contains("aberto")) entrar();
});

/* /?previa pula a intro */
if (new URLSearchParams(location.search).has("previa")) {
  saiu = true;
  vivo = false;
  intro.remove();
  document.body.classList.remove("travado");
}

/* extras só para quem tem sessão neste aparelho */
try { if (localStorage.getItem("bb_sessao")) import("./extra.js"); } catch {}