import "./style.css";
import { WHATSAPP, MENSAGEM } from "./config.js";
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
    card.innerHTML = `<i class="fita"></i><div class="foto"></div><span class="nome"><b></b><span class="mais" aria-hidden="true">+</span></span>`;
    card.querySelector("b").textContent = t.nome;
    card.style.transitionDelay = (i % 2) * 90 + "ms";
    colocarFoto(card.querySelector(".foto"), card, t, 450, 560, false);
    card.addEventListener("click", () => abrir(t, card));
    grade.appendChild(card);
    if (aparecer) aparecer.observe(card); else card.classList.add("vis");
  });
}

async function carregar() {
  let lista = [];
  try { lista = await listarPublico(); } catch { /* sem internet ou Supabase fora: usa os iniciais */ }
  montarGaleria((lista.length ? lista : PADRAO).map(normalizar));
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

/* ---------- topo e botão flutuante do WhatsApp ---------- */
const topo = $("topo"), flut = $("zap-flut"), hero = $("inicio"), final = $("final");
let esperando = false;
function aoRolar() {
  esperando = false;
  const y = scrollY;
  topo.classList.toggle("solido", y > 24);
  const passouHero = y > hero.offsetHeight * 0.6;
  const noFinal = final.getBoundingClientRect().top < innerHeight * 0.8;
  const mostrar = passouHero && !noFinal;
  flut.classList.toggle("mostra", mostrar);
  flut.tabIndex = mostrar ? 0 : -1;
}
addEventListener("scroll", () => { if (!esperando) { esperando = true; requestAnimationFrame(aoRolar); } }, { passive: true });
addEventListener("resize", aoRolar);
aoRolar();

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
  return { el, cv, g: cv.getContext("2d"), cores: paletas[i], inicio: null, w: 0, h: 0 };
});

function medir() {
  const d = Math.min(devicePixelRatio || 1, 2);
  cartazes.forEach(c => {
    c.w = c.cv.clientWidth;
    c.h = c.cv.clientHeight;
    c.cv.width = c.w * d;
    c.cv.height = c.h * d;
    c.g.setTransform(d, 0, 0, d, 0, 0);
  });
}
medir();
addEventListener("resize", medir);

function trancas(c, prog, t) {
  const g = c.g, cols = 6, cw = c.w / cols, rx = cw * 0.36, ry = cw * 0.21;
  const passo = ry * 1.2, linhas = Math.ceil(c.h / passo) + 1;
  g.fillStyle = "#1b0e08";
  g.fillRect(0, 0, c.w, c.h);
  g.lineWidth = 1.4;
  g.strokeStyle = "#1b0e08";
  for (let col = 0; col < cols; col++) {
    for (let r = 0; r < linhas; r++) {
      const q = (r / linhas) * 0.7 + (col / cols) * 0.3;
      const k = Math.min(Math.max((prog - q) / 0.18, 0), 1);
      if (k <= 0) continue;
      const fund = 0.3 + 0.9 * (r / linhas);
      const cx = col * cw + cw / 2 + Math.sin(r * 0.2 + col * 0.9 + t * 0.0007) * cw * 0.24 * fund;
      const cy = r * passo + ry;
      const lado = r % 2 ? 1 : -1;
      [-1, 1].forEach(d => {
        g.save();
        g.translate(cx + d * rx * 0.4, cy);
        g.rotate(d * lado * 0.6);
        g.scale(k, k);
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fillStyle = d > 0 ? c.cores[0] : c.cores[1];
        g.fill();
        g.stroke();
        g.beginPath();
        g.ellipse(-rx * 0.15, -ry * 0.3, rx * 0.55, ry * 0.28, 0, 0, Math.PI * 2);
        g.fillStyle = c.cores[2];
        g.globalAlpha = 0.45;
        g.fill();
        g.globalAlpha = 1;
        g.restore();
      });
    }
  }
}

let vivo = true;
function quadro(agora) {
  if (!vivo) return;
  cartazes.forEach(c => {
    if (c.inicio === null) return;
    const p = reduz ? 1 : Math.min((agora - c.inicio) / 2200, 1);
    trancas(c, p, reduz ? 0 : agora);
  });
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);

/* sequência */
setTimeout(() => intro.classList.add("on"), quando(300));
cartazes.forEach((c, i) =>
  setTimeout(() => {
    c.el.classList.add("cai");
    c.inicio = performance.now() + (reduz ? 0 : 400);
  }, quando(1300 + i * 450))
);
setTimeout(() => $("tag")?.classList.add("on2"), quando(3000));
setTimeout(() => $("entrar")?.classList.add("on2"), quando(3600));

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

/* prévia dentro do painel do admin: /?previa pula a intro */
if (new URLSearchParams(location.search).has("previa")) {
  saiu = true;
  vivo = false;
  intro.remove();
  document.body.classList.remove("travado");
}