import "./style.css";

/* =====================================================
   CONFIGURAÇÃO — o que você troca
   ===================================================== */
// WhatsApp da Barbosa Braids: só dígitos, com 55 + DDD + número. TROCAR!
const WHATSAPP = "5500000000000";
const MENSAGEM = "Oi! Vim pelo site da Barbosa Braids e quero agendar um horário.";

// Lista de trabalhos. A foto de cada um é /public/fotos/<foto>.jpg
// Se a foto ainda não existir, o cartaz mostra um desenho de tranças.
const TRABALHOS = [
  { foto: "box-braids",     nome: "Box Braids",     desc: "A clássica: tranças soltas em partições quadradas, versáteis e duradouras." },
  { foto: "gypsy-braids",   nome: "Gypsy Braids",   desc: "Tranças com pontas soltas e cacheadas, num visual livre e cheio de movimento." },
  { foto: "goddess-braids", nome: "Goddess Braids", desc: "Tranças mais grossas e marcantes, com acabamento que lembra uma coroa." },
  { foto: "ghana-braids",   nome: "Ghana Braids",   desc: "Tranças rentes ao couro cabeludo, em desenhos que acompanham a cabeça." },
  { foto: "boho-braids",    nome: "Boho Braids",    desc: "Tranças com mechas onduladas soltas, num estilo leve e descontraído." },
  { foto: "nago-masculina", nome: "Nagô Masculina", desc: "Nagô feita para eles, com desenhos limpos e alinhados." },
  { foto: "nago-tiara",     nome: "Nagô Tiara",     desc: "Nagô com uma trança contornando a cabeça, como uma tiara." },
  { foto: "nago-lateral",   nome: "Nagô Lateral",   desc: "Nagô com o desenho caindo para o lado, em um penteado cheio de personalidade." }
].map(t => ({ tempo: "A combinar", preco: "Sob consulta", ...t }));

/* ===================================================== */
const $ = id => document.getElementById(id);
const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
const quando = ms => (reduz ? 0 : ms);
const zap = texto => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

/* ---------- links do WhatsApp ---------- */
document.querySelectorAll("[data-zap]").forEach(a => {
  a.href = zap(MENSAGEM);
  a.target = "_blank";
  a.rel = "noopener";
});

/* ---------- galeria ---------- */
const grade = $("grade");

function foto(t, largura, altura) {
  const img = new Image();
  img.src = `/fotos/${t.foto}.jpg`;
  img.alt = `Trabalho de ${t.nome}`;
  img.width = largura;
  img.height = altura;
  img.loading = "lazy";
  img.decoding = "async";
  return img;
}

TRABALHOS.forEach(t => {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card";
  card.innerHTML = `<i class="fita"></i><div class="foto"></div><b></b><small>ver detalhes</small>`;
  card.querySelector("b").textContent = t.nome;

  const img = foto(t, 450, 560);
  img.addEventListener("error", () => card.classList.add("sem-foto"));
  card.querySelector(".foto").appendChild(img);

  card.addEventListener("click", () => abrir(t, card));
  grade.appendChild(card);
});

/* ---------- painel do trabalho ---------- */
const painel = $("painel");
let ultimoFoco = null;

function abrir(t, origem) {
  ultimoFoco = origem;
  $("p-nome").textContent = t.nome;
  $("p-desc").textContent = t.desc;
  $("p-tempo").textContent = t.tempo;
  $("p-preco").textContent = t.preco;
  $("p-zap").href = zap(`Oi! Quero agendar ${t.nome}.`);
  $("p-zap").target = "_blank";
  $("p-zap").rel = "noopener";

  const box = $("p-foto");
  box.className = "painel-foto";
  box.textContent = "";
  const img = foto(t, 900, 1100);
  img.loading = "eager";
  img.addEventListener("error", () => box.classList.add("sem-foto"));
  box.appendChild(img);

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
setTimeout(() => $("tag").classList.add("on2"), quando(3000));
setTimeout(() => $("entrar").classList.add("on2"), quando(3600));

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