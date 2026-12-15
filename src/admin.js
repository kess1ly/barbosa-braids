import "./admin.css";
import * as api from "./api.js";
import { PADRAO } from "./padrao.js";

const raiz = document.getElementById("raiz");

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

function campo(rotulo, entrada) {
  return el("label", { class: "campo" }, el("span", {}, rotulo), entrada);
}

/* ---------- foto: reduz e converte antes de enviar (site leve) ---------- */
async function reduzir(arquivo) {
  const bmp = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const esc = Math.min(1, 900 / bmp.width, 1200 / bmp.height);
  const w = Math.round(bmp.width * esc), h = Math.round(bmp.height * esc);
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  cv.getContext("2d").drawImage(bmp, 0, 0, w, h);
  const blob = tipo => new Promise(ok => cv.toBlob(ok, tipo, 0.78));
  let b = await blob("image/webp");
  if (!b || b.type !== "image/webp") b = await blob("image/jpeg");
  return b;
}

/* ---------- telas ---------- */
function telaLogin(msg = "") {
  const erro = el("p", { class: "erro", role: "alert" }, msg);
  const email = el("input", { type: "email", required: true, autocomplete: "username", placeholder: "E-mail" });
  const senha = el("input", { type: "password", required: true, autocomplete: "current-password", placeholder: "Senha" });
  const btn = el("button", { class: "btn", type: "submit" }, "Entrar");
  const form = el("form", {
    class: "caixa",
    onsubmit: async e => {
      e.preventDefault();
      btn.disabled = true; erro.textContent = "";
      try { await api.entrar(email.value.trim(), senha.value); await telaLista(); }
      catch (x) { erro.textContent = x.message; btn.disabled = false; }
    }
  }, el("h1", {}, "Entrar"), email, senha, erro, btn);
  raiz.replaceChildren(el("div", { class: "centro" }, form));
}

function topo(titulo) {
  return el("div", { class: "topo" },
    el("h1", {}, titulo),
    el("button", { class: "mini", type: "button", onclick: () => { api.sair(); telaLogin(); } }, "Sair"));
}

async function mover(lista, i, d) {
  const j = i + d;
  if (j < 0 || j >= lista.length) return;
  const nova = [...lista];
  [nova[i], nova[j]] = [nova[j], nova[i]];
  for (let k = 0; k < nova.length; k++) {
    if (nova[k].ordem !== k + 1) await api.atualizar(nova[k].id, { ordem: k + 1 });
  }
}

async function telaLista(aviso = "") {
  raiz.replaceChildren(el("p", { class: "carregando" }, "Carregando…"));
  let lista;
  try { lista = await api.listar(); }
  catch (e) {
    if (e.sessao) return telaLogin(e.message);
    raiz.replaceChildren(topo("Trabalhos"), el("p", { class: "erro" }, e.message));
    return;
  }

  const falhou = x => (x.sessao ? telaLogin(x.message) : alert(x.message));
  const acao = (rotulo, fn, { perigo = false, desligado = false } = {}) => {
    const b = el("button", {
      type: "button", class: "mini" + (perigo ? " perigo" : ""),
      onclick: async () => {
        b.disabled = true;
        try { await fn(); await telaLista(); } catch (x) { b.disabled = false; falhou(x); }
      }
    }, rotulo);
    b.disabled = desligado;
    return b;
  };

  const itens = lista.map((t, i) =>
    el("li", { class: "item" + (t.ativo ? "" : " oculto") },
      el("div", { class: "mini-foto" }, t.foto_url ? el("img", { src: t.foto_url, alt: "", loading: "lazy" }) : "sem foto"),
      el("div", { class: "info" }, el("b", {}, t.nome), el("small", {}, t.ativo ? "Visível no site" : "Oculto no site")),
      el("div", { class: "acoes" },
        acao("▲", () => mover(lista, i, -1), { desligado: i === 0 }),
        acao("▼", () => mover(lista, i, 1), { desligado: i === lista.length - 1 }),
        el("button", { type: "button", class: "mini", onclick: () => telaForm(t) }, "Editar"),
        acao(t.ativo ? "Ocultar" : "Mostrar", () => api.atualizar(t.id, { ativo: !t.ativo })),
        acao("Apagar", async () => {
          if (!confirm(`Apagar "${t.nome}"? Não dá para desfazer.`)) throw new Error("Cancelado.");
          await api.apagar(t);
        }, { perigo: true }))));

  const barra = el("div", { class: "barra" },
    el("button", { class: "btn cheio", type: "button", onclick: () => telaForm() }, "+ Novo trabalho"));

  let vazio = null;
  if (!lista.length) {
    vazio = el("div", { class: "barra" },
      el("p", { class: "aviso" }, "Ainda não há trabalhos cadastrados. Por enquanto o site mostra os 8 estilos iniciais."),
      acao("Criar os 8 estilos iniciais para editar", () =>
        api.criar(PADRAO.map((p, i) => ({ nome: p.nome, descricao: p.desc, ordem: i + 1 })))));
    vazio.lastChild.className = "btn borda cheio";
  }

  raiz.replaceChildren(...[
    topo("Trabalhos"),
    aviso ? el("p", { class: "aviso" }, aviso) : null,
    barra,
    vazio,
    el("ul", { class: "lista" }, itens)
  ].filter(Boolean));
}

function telaForm(t = null) {
  const nome = el("input", { type: "text", required: true, maxlength: 60, value: t?.nome || "", placeholder: "Ex.: Box Braids" });
  const desc = el("textarea", { rows: 4, maxlength: 400, placeholder: "Conte um pouco sobre esse estilo" }, t?.descricao || "");
  const tempo = el("input", { type: "text", maxlength: 40, value: t?.tempo || "", placeholder: "Ex.: 5 a 7 horas" });
  const preco = el("input", { type: "text", maxlength: 40, value: t?.preco || "", placeholder: "Ex.: a partir de R$ 250" });
  const previa = el("div", { class: "previa" }, t?.foto_url ? el("img", { src: t.foto_url, alt: "" }) : "Nenhuma foto");
  const arquivo = el("input", {
    type: "file", accept: "image/*",
    onchange: () => {
      const f = arquivo.files[0];
      if (f) previa.replaceChildren(el("img", { src: URL.createObjectURL(f), alt: "" }));
    }
  });
  const msg = el("p", { class: "erro", role: "alert" });
  const btn = el("button", { class: "btn cheio", type: "submit" }, t ? "Salvar" : "Adicionar");

  const form = el("form", {
    class: "form",
    onsubmit: async e => {
      e.preventDefault();
      btn.disabled = true; msg.className = "aviso"; msg.textContent = "Salvando…";
      try {
        const dados = {
          nome: nome.value.trim(),
          descricao: desc.value.trim(),
          tempo: tempo.value.trim() || "A combinar",
          preco: preco.value.trim() || "Sob consulta"
        };
        const arq = arquivo.files[0];
        if (arq) {
          msg.textContent = "Reduzindo e enviando a foto…";
          dados.foto_url = await api.enviarFoto(await reduzir(arq));
        }
        if (t) {
          await api.atualizar(t.id, dados);
          if (arq && t.foto_url) api.apagarFoto(t.foto_url).catch(() => {});
        } else {
          dados.ordem = await api.proximaOrdem();
          await api.criar(dados);
        }
        await telaLista(t ? "Alterações salvas." : "Trabalho adicionado.");
      } catch (x) {
        if (x.sessao) return telaLogin(x.message);
        msg.className = "erro"; msg.textContent = x.message; btn.disabled = false;
      }
    }
  },
    campo("Nome do estilo", nome),
    campo("Descrição", desc),
    campo("Duração", tempo),
    campo("Valor", preco),
    el("div", { class: "campo" }, el("span", {}, "Foto"), previa, arquivo,
      el("p", { class: "dica" }, "A foto é reduzida sozinha antes de enviar, para o site continuar leve.")),
    msg, btn,
    el("button", { class: "btn borda cheio", type: "button", onclick: () => telaLista() }, "Cancelar"));

  raiz.replaceChildren(topo(t ? "Editar trabalho" : "Novo trabalho"), form);
  window.scrollTo(0, 0);
}

/* ---------- início ---------- */
if (api.sessao()) telaLista(); else telaLogin();