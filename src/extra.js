// Só é baixado por quem tem sessão do painel neste aparelho.
const css = `
:root{--bh:46px}
.barra-admin{position:fixed;top:0;left:0;right:0;z-index:60;height:calc(var(--bh) + env(safe-area-inset-top,0px));
  padding:env(safe-area-inset-top,0px) 12px 0;display:flex;align-items:center;gap:8px;background:#0b0908;border-bottom:1px solid var(--ouro);
  transition:transform .3s ease}
.barra-admin span{font-size:.68rem;font-weight:800;letter-spacing:.14em;color:var(--ouro);margin-right:4px}
.barra-admin a{display:inline-flex;align-items:center;min-height:34px;padding:0 14px;border-radius:999px;font-size:.78rem;font-weight:800;background:rgba(239,228,210,.1)}
.barra-admin a.n{margin-left:auto;background:var(--ouro);color:var(--preto)}
body.sem-barra .barra-admin{transform:translateY(-100%)}
body.tem-barra .topo{top:calc(var(--bh) + env(safe-area-inset-top,0px));padding-top:8px;
  transition:top .3s ease,background .25s ease,box-shadow .25s ease}
body.tem-barra.sem-barra .topo{top:0;padding-top:calc(env(safe-area-inset-top,0px) + 8px)}
body.tem-barra .hero{padding-top:calc(var(--hero-top,96px) + var(--bh))}
.ed-admin{margin-top:10px;border:2px solid var(--preto);color:var(--preto)}
`;
const st = document.createElement("style");
st.textContent = css;
document.head.append(st);

const barra = document.createElement("div");
barra.className = "barra-admin";
barra.innerHTML = '<span>ADMIN</span><a href="/painel-admin">← Painel</a><a class="n" href="/painel-admin#novo">+ Novo trabalho</a>';
document.body.prepend(barra);
document.body.classList.add("tem-barra");

// a barra sobe quando a página rola e volta quando chega ao topo
const alternar = () => document.body.classList.toggle("sem-barra", scrollY > 8);
addEventListener("scroll", alternar, { passive: true });
alternar();

// botão "Editar este trabalho" dentro do painel do trabalho
const editar = document.createElement("a");
editar.className = "btn btn-cheio ed-admin";
editar.textContent = "Editar este trabalho";
editar.hidden = true;
document.querySelector(".painel-texto").append(editar);
addEventListener("trabalho-aberto", e => {
  const id = e.detail?.id;
  editar.hidden = !id;
  if (id) editar.href = `/painel-admin#editar=${encodeURIComponent(id)}`;
});