import "./admin.css";
import * as api from "./api.js";
import { PADRAO } from "./padrao.js";

const raiz = document.getElementById("raiz");

/* ---------- utilidades ---------- */
const VAZIOS = ["a combinar", "sob consulta"]; // valores antigos: tratamos como "não preenchido"
const limpo = v => (v && !VAZIOS.includes(String(v).trim().toLowerCase()) ? String(v).trim() : "");

const ICONES = {
  grade: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  tela: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  recarregar: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  externo: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  olho: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  olhoOff: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><path d="M4 4l16 16"/>',
  lixo: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 10v6M14 10v6"/>',
  esq: '<path d="M15 18l-6-6 6-6"/>',
  dir: '<path d="M9 18l6-6-6-6"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'
};
function ic(nome) {
  const s = document.createElement("span");
  s.className = "ic";
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome]}</svg>`;
  return s;
}

function el(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  filhos.flat().forEach(f => f != null && e.append(f));
  return e;
}

let tAviso;
function aviso(msg, erro = false) {
  let t = document.getElementById("toast");
  if (!t) { t = el("div", { id: "toast", role: "status" }); document.body.append(t); }
  t.textContent = msg;
  t.className = "toast" + (erro ? " erro" : "") + " on";
  clearTimeout(tAviso);
  tAviso = setTimeout(() => t.classList.remove("on"), 3200);
}

function confirmar(titulo, texto, rotulo = "Apagar") {
  if (typeof HTMLDialogElement === "undefined") return Promise.resolve(confirm(texto));
  return new Promise(ok => {
    const d = el("dialog", { class: "dlg" },
      el("h2", {}, titulo),
      el("p", {}, texto),
      el("div", { class: "dlg-acoes" },
        el("button", { class: "btn sec", type: "button", onclick: () => d.close("nao") }, "Cancelar"),
        el("button", { class: "btn perigo", type: "button", onclick: () => d.close("sim") }, rotulo)));
    d.addEventListener("close", () => { d.remove(); ok(d.returnValue === "sim"); });
    document.body.append(d);
    d.showModal();
  });
}

/* ---------- foto: reduz e converte antes de enviar (site leve) ---------- */
// Fotos do iPhone costumam ser HEIC/HEIF, que Chrome, Firefox e Edge não abrem.
// No iPhone, "image/*" faz o próprio sistema entregar a foto já em JPG; nos outros aparelhos liberamos HEIC.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const ehHeic = f => /^image\/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);

// Abre a imagem por qualquer caminho que o navegador aceitar.
async function decodificar(blob) {
  try { return await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch {}
  try { return await createImageBitmap(blob); } catch {}
  const u = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = u;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(u); }
}

// Se for HEIC e o navegador não abrir sozinho (tudo, menos Safari), converte para JPEG.
// A biblioteca só é baixada nesse caso.
async function prepararFoto(arquivo) {
  if (!ehHeic(arquivo)) return arquivo;
  try { (await createImageBitmap(arquivo)).close?.(); return arquivo; } catch {}
  const { default: heic2any } = await import("heic2any");
  const r = await heic2any({ blob: arquivo, toType: "image/jpeg", quality: 0.85 });
  return Array.isArray(r) ? r[0] : r;
}

async function reduzir(arquivo) {
  const bmp = await decodificar(arquivo);
  const w0 = bmp.naturalWidth || bmp.width, h0 = bmp.naturalHeight || bmp.height;
  const esc = Math.min(1, 900 / w0, 1200 / h0);
  const w = Math.round(w0 * esc), h = Math.round(h0 * esc);
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  cv.getContext("2d").drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const blob = tipo => new Promise(ok => cv.toBlob(ok, tipo, 0.78));
  let b = await blob("image/webp");
  if (!b || b.type !== "image/webp") b = await blob("image/jpeg");
  return b;
}

/* ---------- peças de tela ---------- */
function topo() {
  return el("header", { class: "topo" },
    el("div", { class: "marca" }, el("span", { class: "selo" }, "BB"), "PAINEL"),
    el("button", { class: "sair", type: "button", onclick: () => { api.sair(); telaLogin(); } }, ic("sair"), "Sair"));
}

/* ---------- abas: Trabalhos | Ver o site ---------- */
function abas(atual) {
  const aba = (id, icone, rotulo, fn) => el("button", {
    type: "button", class: "aba" + (atual === id ? " on" : ""), "aria-current": atual === id ? "page" : false, onclick: fn
  }, ic(icone), rotulo);
  return el("nav", { class: "abas", "aria-label": "Seções do painel" },
    aba("trab", "grade", "Trabalhos", () => telaLista()),
    aba("site", "tela", "Ver o site", () => telaSite()));
}

/* ---------- ver o site (o mesmo que o cliente vê, dentro do painel) ---------- */
let aparelhoSite = "celular";
const urlSite = () => `/?previa&_=${Date.now()}`; // ?previa pula a intro (main.js)

function telaSite() {
  raiz.classList.add("largo");
  const quadro = el("iframe", { class: "site-quadro", title: "Prévia do site", src: urlSite() });
  const palco = el("div", { class: "aparelho " + aparelhoSite }, quadro);

  const botoes = [["celular", "Celular"], ["pc", "Computador"]].map(([id, rotulo]) =>
    el("button", { type: "button", class: "alt" + (aparelhoSite === id ? " on" : ""), onclick: () => {
      aparelhoSite = id;
      palco.className = "aparelho " + id;
      botoes.forEach(b => b.classList.toggle("on", b === botoes.find(x => x.textContent === rotulo)));
    } }, rotulo));

  raiz.replaceChildren(
    topo(), abas("site"),
    el("p", { class: "dica site-dica" }, "É o site de verdade, igual o cliente vê. Mudou um trabalho? Toque em Recarregar."),
    el("div", { class: "site-barra" },
      el("div", { class: "alternar", role: "group", "aria-label": "Tamanho da tela" }, botoes),
      el("button", { type: "button", class: "btn sec", onclick: () => { quadro.src = urlSite(); } }, ic("recarregar"), "Recarregar"),
      el("a", { class: "btn sec", href: "/", target: "_blank", rel: "noopener" }, ic("externo"), "Abrir o site")),
    el("div", { class: "site-palco" }, palco));
  window.scrollTo(0, 0);
}

function ib(icone, rotulo, fn, { perigo = false, off = false, ok = "" } = {}) {
  const b = el("button", { type: "button", class: "ib" + (perigo ? " perigo" : ""), title: rotulo, "aria-label": rotulo }, ic(icone));
  b.disabled = off;
  b.addEventListener("click", () => executar(b, fn, ok));
  return b;
}

// roda uma ação, atualiza a lista e avisa; trata sessão vencida e erros
async function executar(botao, fn, okMsg = "") {
  if (botao) botao.disabled = true;
  try {
    if ((await fn()) === false) { if (botao) botao.disabled = false; return; }
    await telaLista();
    if (okMsg) aviso(okMsg);
  } catch (x) {
    if (x.sessao) return telaLogin(x.message);
    if (botao) botao.disabled = false;
    aviso(x.message, true);
  }
}

/* ---------- login ---------- */
function telaLogin(msg = "") {
  raiz.classList.remove("largo");
  const erro = el("p", { class: "msg erro", role: "alert" }, msg);
  const email = el("input", { type: "email", required: true, autocomplete: "username", placeholder: "E-mail", "aria-label": "E-mail" });
  const senha = el("input", { type: "password", required: true, autocomplete: "current-password", placeholder: "Senha", "aria-label": "Senha" });
  const olho = el("button", { type: "button", class: "olho", "aria-label": "Mostrar senha", onclick: () => {
    const ver = senha.type === "password";
    senha.type = ver ? "text" : "password";
    olho.replaceChildren(ic(ver ? "olhoOff" : "olho"));
    olho.setAttribute("aria-label", ver ? "Esconder senha" : "Mostrar senha");
  } }, ic("olho"));
  const btn = el("button", { class: "btn cheio", type: "submit" }, "Entrar");
  const form = el("form", {
    class: "login",
    onsubmit: async e => {
      e.preventDefault();
      btn.disabled = true; erro.textContent = "";
      try { await api.entrar(email.value.trim(), senha.value); await telaLista(); }
      catch (x) { erro.textContent = x.message; btn.disabled = false; }
    }
  },
    el("span", { class: "selo" }, "BB"),
    el("h1", {}, "Entrar"),
    el("p", { class: "sub" }, "Área restrita da Barbosa Braids."),
    email,
    el("div", { class: "senha" }, senha, olho),
    erro, btn);
  raiz.replaceChildren(el("div", { class: "entrada" }, form));
}

/* ---------- lista ---------- */
async function mover(lista, i, d) {
  const j = i + d;
  if (j < 0 || j >= lista.length) return false;
  const nova = [...lista];
  [nova[i], nova[j]] = [nova[j], nova[i]];
  for (let k = 0; k < nova.length; k++) {
    if (nova[k].ordem !== k + 1) await api.atualizar(nova[k].id, { ordem: k + 1 });
  }
}

async function tirarFoto(t) {
  const sim = await confirmar("Remover a foto?",
    `Só a foto de "${t.nome}" será apagada. O trabalho continua no site, com uma imagem de trança no lugar.`, "Remover foto");
  if (!sim) return false;
  await api.atualizar(t.id, { foto_url: null });
  api.apagarFoto(t.foto_url).catch(() => {});
}

const stat = (n, rotulo) => el("div", { class: "stat" }, el("b", {}, String(n)), el("span", {}, rotulo));

async function telaLista() {
  raiz.classList.add("largo");
  raiz.replaceChildren(el("p", { class: "carregando" }, "Carregando…"));
  let lista;
  try { lista = await api.listar(); }
  catch (e) {
    if (e.sessao) return telaLogin(e.message);
    raiz.replaceChildren(topo(), el("p", { class: "msg erro" }, e.message));
    return;
  }

  const itens = lista.map((t, i) => {
    const xFoto = t.foto_url
      ? el("button", { type: "button", class: "x-foto", title: "Remover só a foto", "aria-label": "Remover só a foto" }, ic("x"))
      : null;
    if (xFoto) xFoto.addEventListener("click", () => executar(xFoto, () => tirarFoto(t), "Foto removida."));

    const detalhes = [limpo(t.tempo), limpo(t.preco)].filter(Boolean).join(" · ");
    return el("li", { class: "item" + (t.ativo ? "" : " off") },
      el("div", { class: "thumb" },
        t.foto_url ? el("img", { src: t.foto_url, alt: "", loading: "lazy" }) : el("span", { class: "sem" }, ic("camera")),
        xFoto),
      el("div", { class: "info" },
        el("b", {}, t.nome),
        el("span", { class: "estado" + (t.ativo ? "" : " off") }, t.ativo ? "Visível no site" : "Oculto no site"),
        detalhes ? el("span", { class: "det" }, detalhes) : null),
      el("div", { class: "acoes" },
        el("button", { type: "button", class: "btn sec", onclick: () => telaForm(t) }, ic("editar"), "Editar"),
        ib("esq", "Mover para antes", () => mover(lista, i, -1), { off: i === 0 }),
        ib("dir", "Mover para depois", () => mover(lista, i, 1), { off: i === lista.length - 1 }),
        ib(t.ativo ? "olho" : "olhoOff", t.ativo ? "Ocultar do site" : "Mostrar no site",
          () => api.atualizar(t.id, { ativo: !t.ativo }), { ok: t.ativo ? "Ocultado do site." : "Visível no site." }),
        ib("lixo", "Apagar trabalho", async () => {
          const sim = await confirmar("Apagar o trabalho?", `"${t.nome}" e a foto dele serão apagados. Não dá para desfazer.`);
          if (!sim) return false;
          await api.apagar(t);
        }, { perigo: true, ok: "Trabalho apagado." })));
  });

  let vazio = null;
  if (!lista.length) {
    const importar = el("button", { type: "button", class: "btn sec cheio" }, "Criar os 8 estilos iniciais");
    importar.addEventListener("click", () => executar(importar,
      () => api.criar(PADRAO.map((p, i) => ({ nome: p.nome, descricao: p.desc, ordem: i + 1 }))), "Estilos criados."));
    vazio = el("div", { class: "vazio-lista" },
      el("p", {}, "Ainda não há trabalhos cadastrados. Por enquanto o site mostra os 8 estilos iniciais."),
      importar);
  }

  raiz.replaceChildren(...[
    topo(),
    abas("trab"),
    el("div", { class: "cabeca" },
      el("div", { class: "titulo" }, el("h1", {}, "Trabalhos"), el("span", { class: "contagem" }, String(lista.length))),
      el("button", { class: "btn cheio novo", type: "button", onclick: () => telaForm() }, ic("mais"), "Novo trabalho")),
    lista.length ? el("div", { class: "resumo" },
      stat(lista.length, "Cadastrados"), stat(lista.filter(t => t.ativo).length, "No site"), stat(lista.filter(t => !t.ativo).length, "Ocultos")) : null,
    vazio,
    itens.length ? el("ul", { class: "lista" }, itens) : null
  ].filter(Boolean));
}

/* ---------- formulário ---------- */
function telaForm(t = null) {
  raiz.classList.add("largo");
  const atual = t?.foto_url || "";
  let arquivo = null;     // foto nova escolhida
  let remover = false;    // apagar a foto que já existe
  let url = "";

  const nome = el("input", { type: "text", required: true, maxlength: 60, value: t?.nome || "", placeholder: "Ex.: Box Braids" });
  const desc = el("textarea", { rows: 4, maxlength: 400, placeholder: "Conte um pouco sobre esse estilo" }, t?.descricao || "");
  const tempo = el("input", { type: "text", maxlength: 40, value: limpo(t?.tempo), placeholder: "Ex.: 5 a 7 horas" });
  const preco = el("input", { type: "text", maxlength: 40, value: limpo(t?.preco), placeholder: "Ex.: a partir de R$ 250" });

  const previa = el("div", { class: "previa" });
  const entrada = el("input", { type: "file", accept: IOS ? "image/*" : "image/*,.heic,.heif", class: "oculto" });
  const txtEscolher = el("span", {});
  const escolher = el("label", { class: "btn sec" }, ic("camera"), txtEscolher, entrada);
  const txtTirar = el("span", {});
  const tirar = el("button", { type: "button", class: "btn perigo" }, ic("lixo"), txtTirar);

  function pintar() {
    const temAtual = atual && !remover;
    previa.replaceChildren(
      arquivo ? el("img", { src: url, alt: "" })
        : temAtual ? el("img", { src: atual, alt: "" })
        : el("div", { class: "vazio" }, ic("camera"), el("span", {}, "Sem foto")));
    txtEscolher.textContent = arquivo || temAtual ? "Trocar foto" : "Adicionar foto";
    txtTirar.textContent = arquivo ? "Cancelar troca" : "Remover foto";
    tirar.hidden = !(arquivo || temAtual);
  }
  entrada.addEventListener("change", async () => {
    const f = entrada.files[0];
    if (!f) return;
    msg.className = "msg info"; msg.textContent = "Preparando a foto…"; salvar.disabled = true;
    try {
      const pronta = await prepararFoto(f);
      if (url) URL.revokeObjectURL(url);
      arquivo = pronta; url = URL.createObjectURL(pronta); remover = false;
      msg.className = "msg"; msg.textContent = "";
      pintar();
    } catch {
      entrada.value = "";
      msg.className = "msg erro";
      msg.textContent = "Não consegui abrir essa foto. Tente outra ou envie em JPG.";
    } finally { salvar.disabled = false; }
  });
  tirar.addEventListener("click", () => {
    if (arquivo) {                       // desfaz só a foto nova que acabou de escolher
      if (url) URL.revokeObjectURL(url);
      arquivo = null; url = ""; entrada.value = "";
    } else {                             // marca a foto salva para ser apagada ao salvar
      remover = true;
    }
    pintar();
  });

  const msg = el("p", { class: "msg", role: "alert" });
  const salvar = el("button", { class: "btn cheio", type: "submit" }, t ? "Salvar alterações" : "Adicionar trabalho");

  const form = el("form", {
    class: "form",
    onsubmit: async e => {
      e.preventDefault();
      salvar.disabled = true; msg.className = "msg info"; msg.textContent = "Salvando…";
      try {
        const dados = {
          nome: nome.value.trim(),
          descricao: desc.value.trim(),
          tempo: tempo.value.trim(),
          preco: preco.value.trim()
        };
        if (arquivo) {
          msg.textContent = "Reduzindo e enviando a foto…";
          dados.foto_url = await api.enviarFoto(await reduzir(arquivo));
        } else if (remover && atual) {
          dados.foto_url = null;
        }
        if (t) {
          await api.atualizar(t.id, dados);
          if (atual && (arquivo || remover)) api.apagarFoto(atual).catch(() => {});
        } else {
          dados.ordem = await api.proximaOrdem();
          await api.criar(dados);
        }
        await telaLista();
        aviso(t ? "Alterações salvas." : "Trabalho adicionado.");
      } catch (x) {
        if (x.sessao) return telaLogin(x.message);
        msg.className = "msg erro"; msg.textContent = x.message; salvar.disabled = false;
      }
    }
  },
    el("section", { class: "bloco" },
      el("h2", {}, "Foto"),
      el("div", { class: "foto-area" },
        previa,
        el("div", { class: "foto-botoes" },
          escolher, tirar,
          el("p", { class: "dica" }, "A foto é reduzida sozinha antes de enviar, para o site continuar leve. Prefira fotos na vertical.")))),
    el("section", { class: "bloco" },
      el("h2", {}, "Detalhes"),
      el("label", { class: "campo" }, el("span", {}, "Nome do estilo"), nome),
      el("label", { class: "campo" }, el("span", {}, "Descrição"), desc),
      el("label", { class: "campo" }, el("span", {}, "Duração (opcional)"), tempo),
      el("label", { class: "campo" }, el("span", {}, "Valor (opcional)"), preco)),
    el("div", { class: "barra-fixa" },
      msg, salvar,
      el("button", { class: "btn fantasma cheio", type: "button", onclick: () => telaLista() }, "Cancelar")));

  pintar();
  raiz.replaceChildren(
    topo(),
    el("button", { class: "voltar", type: "button", onclick: () => telaLista() }, ic("esq"), "Voltar"),
    el("div", { class: "titulo" }, el("h1", {}, t ? "Editar trabalho" : "Novo trabalho")),
    form);
  window.scrollTo(0, 0);
}

/* ---------- início ---------- */
if (api.sessao()) telaLista(); else telaLogin();