import { DEMO, catalogo, planos, historiasVitrine, comprar, reais, esc, HABILIDADES, LOGO, CADEADO } from "./api.js";

document.getElementById("logo-svg").innerHTML = LOGO;
document.getElementById("logo-svg-2").innerHTML = LOGO;
addEventListener("scroll", () => document.getElementById("topo").classList.toggle("scrolled", scrollY > 8), { passive: true });

const [itens, ps, hs] = await Promise.all([catalogo(), planos(), historiasVitrine()]);

// Folha do caderno: uma semana real no Clube (títulos do catálogo, das brincadeiras e das historinhas)
const SEMANA = [["Seg", "O chão é lava!", "brincadeira sem papel"], ["Ter", "Labirinto do sol", "PDF pra imprimir"],
  ["Qua", "A tartaruga apressada", "historinha pra ler junto"], ["Qui", "Boliche de garrafa PET", "brincadeira sem papel"],
  ["Sex", "Pinte pelo número", "PDF pra imprimir"]];
document.getElementById("dias").innerHTML = SEMANA.map(([d, t, tipo]) =>
  `<li><span class="dia">${d}</span><div><div class="aula">${t}</div><span class="tipo-dia">${tipo}</span></div></li>`).join("");

// Números reais do catálogo, numa frase
document.getElementById("stats").textContent =
  `No Clube: ${itens.length} atividades em PDF, 30 brincadeiras sem papel, ${hs.length} historinhas e um kit novo toda semana.`;

// Vitrine com filtro por habilidade
let hab = "todas";
const chips = document.getElementById("chips-hab");
const habs = ["todas", ...Object.keys(HABILIDADES).filter((h) => itens.some((i) => i.habilidade === h))];
function desenharChips() {
  chips.innerHTML = habs.map((h) => `<button class="chip" aria-pressed="${h === hab}" data-h="${h}">${h === "todas" ? "Todas" : HABILIDADES[h]}</button>`).join("");
}
function desenharVitrine() {
  const lista = itens.filter((i) => hab === "todas" || i.habilidade === hab);
  // mistura coleções pra vitrine não mostrar 12 letras seguidas
  const porCol = {}; lista.forEach((i) => (porCol[i.colecao] ??= []).push(i));
  const mix = []; for (let k = 0; mix.length < Math.min(12, lista.length); k++) Object.values(porCol).forEach((arr) => arr[k] && mix.length < 12 && mix.push(arr[k]));
  document.getElementById("vitrine").innerHTML = mix.map((i) => `
    <a class="card" href="${i.gratis ? "entrar.html?gratis=1" : "#planos"}">
      <div class="thumb"><img src="${esc(i.miniatura)}" alt="Página: ${esc(i.titulo)}" loading="lazy" width="210" height="297">
        ${i.gratis ? `<span class="badge gratis">Grátis</span>` : ""}</div>
      ${i.gratis ? "" : `<div class="lock"><span>${CADEADO} Clube</span></div>`}
      <div class="info"><div class="tt">${esc(i.titulo)}</div><div class="meta">${esc(i.colecao)} • ${i.idade_min} a ${i.idade_max} anos</div></div>
    </a>`).join("");
}
chips.addEventListener("click", (e) => { const b = e.target.closest("[data-h]"); if (!b) return; hab = b.dataset.h; desenharChips(); desenharVitrine(); });
desenharChips(); desenharVitrine();

// Planos
const anual = ps.find((p) => p.slug === "clube-anual"), mensal = ps.find((p) => p.slug === "clube-mensal");
const vantagens = [`Todas as ${itens.length} atividades e livros de colorir`, "Um kit novo toda semana", "Historinhas e dicas", "Atividade do dia pela idade", "Progresso e favoritos"];
document.getElementById("planos-box").innerHTML = `
  <div class="plano destaque"><span class="fita">Mais escolhido</span>
    <h3>Clube anual</h3><div class="preco">${reais(anual.preco_centavos)}<small>/ano</small></div>
    <div class="eq">sai por ${reais(Math.round(anual.preco_centavos / 12))} por mês</div>
    <ul>${vantagens.map((v) => `<li>${v}</li>`).join("")}<li>Garantia de 7 dias</li></ul>
    <button class="btn full" data-plano="clube-anual">Assinar por ${reais(anual.preco_centavos)}/ano</button></div>
  <div class="plano">
    <h3>Clube mensal</h3><div class="preco">${reais(mensal.preco_centavos)}<small>/mês</small></div>
    <div class="eq">cancele quando quiser</div>
    <ul>${vantagens.map((v) => `<li>${v}</li>`).join("")}</ul>
    <button class="btn navy full" data-plano="clube-mensal">Assinar mensal</button></div>`;
// Kits avulsos saíram da página inicial em 25/12/2026: o foco é a assinatura do Clube.
if (document.getElementById("avulsos")) document.getElementById("avulsos").innerHTML = `<h3>Prefere comprar um kit só? Fica seu pra sempre.</h3>` +
  ps.filter((p) => p.tipo === "avulso").map((p) => `<div class="avulso"><b>${esc(p.nome)}</b><span>${reais(p.preco_centavos)}</span>
    <button class="btn sm ghost" data-plano="${p.slug}">Comprar</button></div>`).join("");

// Compra: pede o e-mail e manda pro checkout do Mercado Pago
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-plano]"); if (!b) return;
  const p = ps.find((x) => x.slug === b.dataset.plano);
  abrirCompra(p);
});
function abrirCompra(p) {
  const veu = document.createElement("div"); veu.className = "veu";
  veu.innerHTML = `<div class="caixa" role="dialog" aria-modal="true" aria-labelledby="t-compra">
    <button class="fechar" aria-label="Fechar">×</button>
    <span class="kicker">${p.tipo === "assinatura" ? "Assinatura" : "Compra única"}</span>
    <h2 id="t-compra" style="font-size:28px;margin-top:8px">${esc(p.nome)}</h2>
    <p style="font-weight:800;margin:6px 0 0">${reais(p.preco_centavos)}${p.intervalo_meses === 12 ? " por ano" : p.intervalo_meses === 1 ? " por mês" : ""}</p>
    <form novalidate>
      <label class="campo"><span>Seu melhor e-mail</span><input type="email" name="email" autocomplete="email" inputmode="email" required></label>
      <p style="font-size:14px;color:var(--muted);font-weight:700;margin:8px 0 0">É com ele que você entra na sua área depois. Pagamento seguro pelo Mercado Pago (Pix ou cartão).</p>
      <button class="btn full" style="margin-top:16px">Ir para o pagamento</button>
      <div class="msg" role="alert"></div>
    </form></div>`;
  document.body.append(veu);
  const fechar = () => veu.remove();
  veu.addEventListener("click", (e) => { if (e.target === veu || e.target.closest(".fechar")) fechar(); });
  addEventListener("keydown", function esc_(e) { if (e.key === "Escape") { fechar(); removeEventListener("keydown", esc_); } });
  const f = veu.querySelector("form"), msg = veu.querySelector(".msg"), btn = f.querySelector("button");
  f.email.focus();
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); msg.className = "msg"; msg.textContent = "";
    const email = f.email.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { msg.textContent = "Confere o e-mail, parece que falta alguma coisa."; return; }
    btn.disabled = true; btn.textContent = "Abrindo o pagamento…";
    try {
      const r = await comprar(p.slug, email);
      if (r.demo) { msg.className = "msg ok"; msg.textContent = "Modo demonstração: aqui a cliente iria pro checkout do Mercado Pago."; btn.disabled = false; btn.textContent = "Ir para o pagamento"; return; }
      location.href = r.url;
    } catch (err) { msg.textContent = err.message; btn.disabled = false; btn.textContent = "Ir para o pagamento"; }
  });
}

if (new URLSearchParams(location.search).get("pagamento") === "falhou")
  document.getElementById("planos").insertAdjacentHTML("afterbegin", `<div class="wrap"><p class="msg" style="text-align:center">O pagamento não foi concluído. Pode tentar de novo, com Pix ou outro cartão.</p></div>`);
if (DEMO) document.body.insertAdjacentHTML("beforeend", `<div class="demo-bar">Modo demonstração <a href="app.html" style="color:#FFE9A8">ver a área da família →</a></div>`);
