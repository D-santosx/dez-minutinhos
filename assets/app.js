// Área da família: Hoje, Biblioteca, Historinhas, Dicas e Minha conta.
import * as api from "./api.js";
const { esc, reais, HABILIDADES, CADEADO, DEMO } = api;

document.getElementById("logo-svg").innerHTML = api.LOGO;
const tela = document.getElementById("tela");

const s = await api.sessao();
if (!s) location.replace("entrar.html");

const estado = {
  itens: [], conta: null, favoritos: new Set(), feitos: new Set(), perfil: {}, historias: [], dicas: [], planos: [], brincadeiras: [],
  filtro: { q: "", colecao: "todas", hab: "todas", idade: "", fav: false },
};
async function carregar() {
  const [itens, conta, fav, feitos, perfil, historias, dicas, planos, brincadeiras] = await Promise.all([
    api.catalogo(), api.conta(), api.favoritos(), api.feitos(), api.perfil(), api.historiasVitrine(), api.dicas(), api.planos(), api.brincadeiras()]);
  Object.assign(estado, { itens, conta, favoritos: fav, feitos, perfil, historias, dicas, planos, brincadeiras });
  api.ehAdmin().then((a) => { estado.admin = a; if (a) chipPlano(); }).catch(() => {});
  if (!estado.filtro.idade && perfil?.idade) estado.filtro.idade = String(perfil.idade);
}
await carregar();

const pode = (i) => api.podeAbrir(i, estado.conta);
const nomeCrianca = () => estado.perfil?.apelido ? esc(estado.perfil.apelido) : "";

/* ---------- componentes ---------- */
function card(i) {
  const aberto = pode(i), feito = estado.feitos.has(i.slug);
  return `<button class="card" data-item="${esc(i.slug)}" aria-label="${esc(i.titulo)}${aberto ? "" : " (bloqueada)"}">
    <div class="thumb"><img src="${esc(i.miniatura)}" alt="" loading="lazy" width="210" height="297">
      ${i.gratis ? `<span class="badge gratis">Grátis</span>` : ""}${feito ? `<span class="badge feito">✓ feita</span>` : ""}</div>
    ${aberto ? "" : `<div class="lock"><span>${CADEADO} Clube</span></div>`}
    <div class="info"><div class="tt">${esc(i.titulo)}</div><div class="meta">${esc(HABILIDADES[i.habilidade] ?? i.habilidade)} • ${i.idade_min}–${i.idade_max} anos</div></div>
  </button>`;
}

function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function atividadeDoDia() {
  const idade = Number(estado.perfil?.idade) || 4;
  let pool = estado.itens.filter((i) => pode(i) && i.idade_min <= idade && i.idade_max >= idade && i.tipo !== "rotina" && !estado.feitos.has(i.slug));
  if (!pool.length) pool = estado.itens.filter(pode);
  const hoje = new Date().toISOString().slice(0, 10);
  return pool[hash(hoje + s.id) % pool.length];
}
function proximoDaTrilha(colecao) {
  return estado.itens.filter((i) => i.colecao === colecao).sort((a, b) => a.ordem - b.ordem).find((i) => !estado.feitos.has(i.slug));
}

/* ---------- abas ---------- */
const ABAS = {
  hoje() {
    const d = atividadeDoDia(), nome = nomeCrianca();
    const abertos = estado.itens.filter(pode), feitosAbertos = abertos.filter((i) => estado.feitos.has(i.slug)).length;
    const pct = abertos.length ? Math.round((feitosAbertos / abertos.length) * 100) : 0;
    const colecoesAbertas = [...new Set(abertos.map((i) => i.colecao))];
    const trilhas = colecoesAbertas.map((c) => ({ c, prox: proximoDaTrilha(c), tot: estado.itens.filter((i) => i.colecao === c).length,
      feitos: estado.itens.filter((i) => i.colecao === c && estado.feitos.has(i.slug)).length })).filter((t) => t.prox);
    const novidades = [...estado.itens].sort((a, b) => (b.publicado_em ?? "").localeCompare(a.publicado_em ?? "") || Number(pode(b)) - Number(pode(a)) || a.ordem - b.ordem).slice(0, 10);
    const hora = new Date().getHours(), oi = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
    return `
      <div class="saud"><div><h1>${oi}${nome ? `, família da ${nome}` : ""}! 👋</h1><p>${new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p></div>
        ${estado.conta.clube_ativo ? "" : `<a class="btn sm" href="#conta" data-ir="conta">Liberar tudo no Clube</a>`}</div>
      <div class="hoje">
        ${d ? `<article class="do-dia">
          <div class="thumb"><img src="${esc(d.miniatura)}" alt="" width="210" height="297"></div>
          <div class="corpo"><span class="kicker">☀️ Atividade do dia</span><h2>${esc(d.titulo)}</h2>
            <div class="meta" style="font-weight:800;color:var(--muted)">${esc(d.colecao)} • ${esc(HABILIDADES[d.habilidade] ?? "")}</div>
            ${d.dica ? `<div class="dica"><b>Dica pro adulto:</b> ${esc(d.dica)}</div>` : ""}
            <div class="acoes"><button class="btn teal" data-baixar="${esc(d.slug)}">Baixar PDF</button>
              <button class="btn ghost" data-feito="${esc(d.slug)}">${estado.feitos.has(d.slug) ? "✓ Feita" : "Marcar como feita"}</button></div></div>
        </article>` : `<div class="painel">Abra uma coleção pra começar.</div>`}
        <div style="display:grid;gap:20px;align-content:start">
          <div class="painel"><h3>Nossa coleção</h3><div class="progresso">
            <div class="anel" style="--p:${pct}"><b>${feitosAbertos}</b></div>
            <div><b style="font-size:18px">${feitosAbertos} de ${abertos.length} feitas</b><div style="color:var(--muted);font-weight:700;font-size:15px">Cada atividade marcada vira uma conquista. Comemore!</div></div></div></div>
          <div class="painel"><h3>📚 Historinha de hoje</h3>${historiaDoDia()}</div>
        </div>
      </div>
      ${trilhas.length ? `<div class="linha-titulo"><h2>Continuar trilhas</h2></div>
        <div class="trilha">${trilhas.map((t) => `<div style="min-width:150px;max-width:150px">${card(t.prox)}
          <div style="font-size:13px;font-weight:800;color:var(--muted);margin-top:6px">${esc(t.c)} • ${t.feitos}/${t.tot}</div></div>`).join("")}</div>` : ""}
      <div class="linha-titulo"><h2>Chegou na biblioteca</h2><button data-ir="biblioteca">Ver tudo →</button></div>
      <div class="trilha">${novidades.map(card).join("")}</div>`;
  },

  biblioteca() {
    const f = estado.filtro;
    const colecoes = [...new Set(estado.itens.map((i) => i.colecao))];
    const habs = Object.keys(HABILIDADES).filter((h) => estado.itens.some((i) => i.habilidade === h));
    const q = f.q.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const lista = estado.itens.filter((i) =>
      (f.colecao === "todas" || i.colecao === f.colecao) && (f.hab === "todas" || i.habilidade === f.hab) &&
      (!f.idade || (i.idade_min <= +f.idade && i.idade_max >= +f.idade)) && (!f.fav || estado.favoritos.has(i.slug)) &&
      (!q || (i.titulo + " " + i.colecao).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().includes(q)))
      .sort((a, b) => Number(pode(b)) - Number(pode(a)));
    return `
      <div class="saud"><div><h1>Biblioteca</h1><p>${estado.itens.length} atividades • ${estado.itens.filter(pode).length} liberadas pra você</p></div></div>
      <div class="filtros">
        <div class="busca">
          <label class="sr" for="q">Buscar</label><input id="q" type="search" placeholder="Buscar: letra A, labirinto, Natal…" value="${esc(f.q)}">
          <label class="sr" for="idade">Idade</label><select id="idade"><option value="">Todas as idades</option>${[3, 4, 5, 6].map((n) => `<option value="${n}" ${f.idade == n ? "selected" : ""}>${n} anos</option>`).join("")}</select>
          <button class="chip" id="fav" aria-pressed="${f.fav}">♥ Favoritas</button>
        </div>
        <div class="chips scroll" role="group" aria-label="Coleção">${["todas", ...colecoes].map((c) => `<button class="chip" data-col="${esc(c)}" aria-pressed="${f.colecao === c}">${c === "todas" ? "Todas as coleções" : esc(c)}</button>`).join("")}</div>
        <div class="chips scroll" role="group" aria-label="Habilidade">${["todas", ...habs].map((h) => `<button class="chip" data-hab="${h}" aria-pressed="${f.hab === h}">${h === "todas" ? "Todas as habilidades" : HABILIDADES[h]}</button>`).join("")}</div>
      </div>
      ${lista.length ? `<div class="grade">${lista.map(card).join("")}</div>` : `<div class="vazio">Nada encontrado com esses filtros.</div>`}`;
  },

  historias() {
    const cores = ["#FCE3DB", "#FFF1C9", "#DDF1EE", "#E3EAF2"];
    const EMOJI = { "casinha-01-amigo": "🏠", "casinha-02-arco-cor": "🌈", "casinha-03-letra-escondida": "🐝", "casinha-04-sol-horta": "☀️",
      "casinha-05-chuva-bolinhas": "🔢", "casinha-06-quadrado-rolar": "🚗", "casinha-07-estrela-arvore": "⭐", "casinha-08-vento-letras": "🍃",
      "casinha-09-estacoes": "🌸", "casinha-10-festa": "🎉", "biblia-criacao": "🌍", "biblia-noe": "🌈", "biblia-jose": "🧥", "biblia-moises": "🧺",
      "biblia-davi": "🪨", "biblia-jonas": "🐟", "biblia-daniel": "🦁", "biblia-nascimento": "⭐", "biblia-paes": "🍞", "biblia-ovelha": "🐑",
      "o-sol-que-acordou-cedo": "☀️", "o-peixinho-que-queria-voar": "🐟", "a-caixa-de-papelao": "📦", "o-dia-que-choveu-cores": "🌈",
      "a-tartaruga-apressada": "🐢", "o-monstro-do-escuro": "🌙" };
    const series = [...new Set(estado.historias.map((h) => h.serie ?? "Historinhas 10 minutinhos"))];
    const sel = estado.filtro.serie ?? "todas";
    const lista = estado.historias.filter((h) => sel === "todas" || (h.serie ?? "Historinhas 10 minutinhos") === sel);
    return `<div class="saud"><div><h1>Historinhas</h1><p>${estado.historias.length} histórias curtinhas pra ler junto. Cada uma termina com uma pergunta pra conversar.</p></div></div>
      <div class="chips scroll" role="group" aria-label="Série" style="margin-bottom:20px">${["todas", ...series].map((x) =>
        `<button class="chip" data-serie="${esc(x)}" aria-pressed="${sel === x}">${x === "todas" ? "Todas" : esc(x)}</button>`).join("")}</div>
      <div class="historias">${lista.map((h, k) => {
        const serie = h.serie ?? "Historinhas 10 minutinhos";
        const em = EMOJI[h.slug] ?? "📖";
        const aberta = h.gratis || estado.conta.clube_ativo;
        return `<button class="historia" data-historia="${esc(h.slug)}">
          <div class="capa" style="background:${cores[k % 4]}">${em}</div>
          ${h.gratis ? `<span class="badge gratis" style="top:30px;left:30px;bottom:auto">Grátis</span>` : ""}
          <div style="font-size:12px;font-weight:900;letter-spacing:1px;text-transform:uppercase;color:var(--teal-d)">${esc(serie)}</div>
          <h3>${esc(h.titulo)}</h3><p>${esc(h.resumo)}</p>
          <div style="font-size:13px;font-weight:900;color:${aberta ? "var(--teal-d)" : "var(--coral-d)"}">${aberta ? `${h.minutos} min de leitura • a partir de ${h.idade_min} anos` : `${CADEADO} Exclusiva do Clube`}</div></button>`;
      }).join("")}</div>`;
  },

  brincar() {
    const temas = [...new Set(estado.brincadeiras.map((b) => b.tema))], f = estado.filtro.tema ?? "todos";
    const lista = estado.brincadeiras.filter((b) => f === "todos" || b.tema === f);
    return `<div class="saud"><div><h1>Brincar sem papel</h1><p>${estado.brincadeiras.length} brincadeiras com o que já tem em casa. Nada pra imprimir, nada de tela.</p></div></div>
      <div class="chips scroll" role="group" aria-label="Tema">${["todos", ...temas].map((t) => `<button class="chip" data-tema="${esc(t)}" aria-pressed="${f === t}">${t === "todos" ? "Todas" : esc(t)}</button>`).join("")}</div>
      <div class="dicas">${lista.map((b) => `<article class="dica-card brinc">
        <div class="tema">${esc(b.tema)} • a partir de ${b.idade_min} anos • ${b.minutos} min${b.gratis ? ` • <span style="color:var(--teal-d)">grátis</span>` : ""}</div>
        <h3>${esc(b.titulo)}</h3><p><b>Precisa de:</b> ${esc(b.materiais)}</p>
        ${b.aberta ? `<p>${esc(b.como)}</p>${b.variacao ? `<p><b>Pra variar:</b> ${esc(b.variacao)}</p>` : ""}${b.cuidado ? `<div class="fonte"><b>Cuidado:</b> ${esc(b.cuidado)}</div>` : ""}`
          : `<p style="font-weight:800;color:var(--coral-d)">${CADEADO} Passo a passo no Clube</p><button class="btn sm" data-assinar="clube-anual">Liberar no Clube</button>`}
      </article>`).join("")}</div>`;
  },

  dicas() {
    return `<div class="saud"><div><h1>Dicas</h1><p>Curtas, práticas e com fonte. Em caso de dúvida sobre saúde, converse com o pediatra.</p></div></div>
      <div class="dicas">${estado.dicas.map((d) => `<article class="dica-card"><div class="tema">${esc(d.tema)}</div><h3>${esc(d.titulo)}</h3>
        <p>${esc(d.texto)}</p>${d.fonte ? `<div class="fonte">Fonte: ${esc(d.fonte)}</div>` : ""}</article>`).join("")}</div>`;
  },

  conta() {
    const c = estado.conta, p = estado.perfil;
    const anual = estado.planos.find((x) => x.slug === "clube-anual"), mensal = estado.planos.find((x) => x.slug === "clube-mensal");
    return `<div class="saud"><div><h1>Minha conta</h1><p>${esc(c.email)}</p></div></div>
      <div class="conta">
        <div class="painel"><h3>Seu acesso</h3>
          ${c.clube_ativo ? `<p><span class="tag">Clube ativo</span> até ${new Date(c.clube_ate).toLocaleDateString("pt-BR")}</p>
            <p style="font-weight:700;color:var(--muted);font-size:15px">A assinatura renova sozinha. Pra cancelar ou trocar o cartão, use o Mercado Pago. Você continua com acesso até o fim do período pago.</p>
            <a class="btn sm ghost" href="https://www.mercadopago.com.br/subscriptions" target="_blank" rel="noopener">Gerenciar no Mercado Pago</a>`
          : `<p><span class="tag off">Sem Clube</span></p>
            <p style="font-weight:700">Coleções liberadas: ${(c.colecoes ?? []).filter((x) => x !== "*" && !x.startsWith("Professora")).map((x) => `<span class="tag">${esc(x)}</span>`).join("") || "só as grátis"}</p>
            <div style="display:grid;gap:10px;margin-top:12px">
              <button class="btn" data-assinar="clube-anual">Assinar anual • ${reais(anual.preco_centavos)}/ano</button>
              <button class="btn navy" data-assinar="clube-mensal">Assinar mensal • ${reais(mensal.preco_centavos)}/mês</button></div>`}
        </div>
        <div class="painel"><h3>Sobre a criança</h3>
          <p style="font-weight:700;color:var(--muted);font-size:15px;margin-top:0">Usamos só pra escolher a atividade do dia. Opcional.</p>
          <form id="f-perfil">
            <label class="campo"><span>Apelido (aparece na saudação)</span><input name="apelido" maxlength="30" value="${esc(p?.apelido ?? "")}"></label>
            <label class="campo"><span>Idade</span><select name="idade"><option value="">Prefiro não dizer</option>${[2, 3, 4, 5, 6, 7, 8].map((n) => `<option ${p?.idade == n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
            <button class="btn teal" style="margin-top:14px">Salvar</button><div class="msg" role="status"></div>
          </form></div>
        <div class="painel"><h3>Senha de acesso</h3>
          <p style="font-weight:700;color:var(--muted);font-size:15px;margin-top:0">Opcional. Com senha, você entra sem esperar o código no e-mail.</p>
          <a class="btn sm teal" href="senha.html">Criar ou trocar senha</a></div>
        <div class="painel"><h3>Seus dados</h3>
          <p style="font-weight:700;font-size:15px;margin-top:0">Guardamos só seu e-mail, compras, favoritos e o que vocês marcaram como feito. Pra baixar ou apagar seus dados, escreva pra gente.</p>
          <a class="btn sm ghost" href="privacidade.html">Política de privacidade</a></div>
      </div>`;
  },
};

/* ---------- navegação ---------- */
let atual = "hoje";
function ir(aba, foco = true) {
  atual = ABAS[aba] ? aba : "hoje";
  document.querySelectorAll(".aba").forEach((b) => b.setAttribute("aria-selected", b.dataset.aba === atual));
  tela.innerHTML = ABAS[atual]();
  if (history.replaceState) history.replaceState(null, "", "#" + atual);
  if (foco) { tela.focus({ preventScroll: true }); scrollTo({ top: 0 }); }
  chipPlano();
}
function chipPlano() {
  document.getElementById("plano-chip").innerHTML = (estado.conta.clube_ativo ? `<span class="tag" style="margin:0">Clube ativo</span>` : "")
    + ((estado.conta.professora ?? []).length ? ` <a class="btn sm teal" href="professora.html">Área da professora</a>` : "")
    + (estado.admin ? ` <a class="btn sm navy" href="admin.html">Administração</a>` : "");
}
document.querySelector(".abas").addEventListener("click", (e) => { const b = e.target.closest(".aba"); if (b) ir(b.dataset.aba); });

/* ---------- ações ---------- */
tela.addEventListener("click", async (e) => {
  const t = e.target;
  const irPara = t.closest("[data-ir]"); if (irPara) { e.preventDefault(); return ir(irPara.dataset.ir); }
  const item = t.closest("[data-item]"); if (item) return abrirItem(estado.itens.find((i) => i.slug === item.dataset.item));
  const bx = t.closest("[data-baixar]"); if (bx) return baixar(estado.itens.find((i) => i.slug === bx.dataset.baixar), bx);
  const fe = t.closest("[data-feito]"); if (fe) { await alternarFeito(fe.dataset.feito); return ir(atual, false); }
  const tm = t.closest("[data-tema]"); if (tm) { estado.filtro.tema = tm.dataset.tema; return ir("brincar", false); }
  const ser = t.closest("[data-serie]"); if (ser) { estado.filtro.serie = ser.dataset.serie; return ir("historias", false); }
  const col = t.closest("[data-col]"); if (col) { estado.filtro.colecao = col.dataset.col; return ir("biblioteca", false); }
  const hab = t.closest("[data-hab]"); if (hab) { estado.filtro.hab = hab.dataset.hab; return ir("biblioteca", false); }
  if (t.closest("#fav")) { estado.filtro.fav = !estado.filtro.fav; return ir("biblioteca", false); }
  const h = t.closest("[data-historia]"); if (h) return abrirHistoria(h.dataset.historia);
  const as = t.closest("[data-assinar]"); if (as) return assinar(as.dataset.assinar, as);
});
let digitando;
tela.addEventListener("input", (e) => {
  if (e.target.id === "q") { clearTimeout(digitando); const pos = e.target.selectionStart;
    digitando = setTimeout(() => { estado.filtro.q = e.target.value; ir("biblioteca", false); const q = document.getElementById("q"); q.focus(); q.setSelectionRange(pos, pos); }, 200); }
});
tela.addEventListener("change", (e) => { if (e.target.id === "idade") { estado.filtro.idade = e.target.value; ir("biblioteca", false); } });
tela.addEventListener("submit", async (e) => {
  if (e.target.id !== "f-perfil") return; e.preventDefault();
  const f = e.target, m = f.querySelector(".msg");
  try { await api.salvarPerfil({ apelido: f.apelido.value.trim(), idade: Number(f.idade.value) || null });
    estado.perfil = await api.perfil(); m.className = "msg ok"; m.textContent = "Salvo!"; }
  catch { m.className = "msg"; m.textContent = "Não deu pra salvar agora."; }
});

async function alternarFeito(slug) {
  const v = !estado.feitos.has(slug); await api.marcarFeito(slug, v);
  v ? estado.feitos.add(slug) : estado.feitos.delete(slug);
}

async function baixar(i, botao) {
  if (!pode(i)) return abrirItem(i);
  if (DEMO) return aviso("Modo demonstração", "Aqui o PDF desta atividade seria baixado e ficaria salvo no aparelho, pra imprimir quando der. Dá pra baixar de novo sempre que quiser.");
  const txt = botao?.textContent; if (botao) { botao.disabled = true; botao.textContent = "Baixando…"; }
  // abre a aba antes do await pra não ser bloqueada no celular
  const janela = open("", "_blank");
  try { const url = await api.linkDoPdf(i); if (janela) janela.location = url; else location.href = url; }
  catch { janela?.close(); aviso("Ops", "Não deu pra baixar agora. Tenta de novo em um minutinho."); }
  finally { if (botao) { botao.disabled = false; botao.textContent = txt; } }
}

function modal(html, larga = false) {
  const veu = document.createElement("div"); veu.className = "veu";
  veu.innerHTML = `<div class="caixa ${larga ? "larga" : ""}" role="dialog" aria-modal="true"><button class="fechar" aria-label="Fechar">×</button>${html}</div>`;
  document.body.append(veu);
  const fechar = () => { veu.remove(); removeEventListener("keydown", tecla); };
  const tecla = (e) => e.key === "Escape" && fechar();
  addEventListener("keydown", tecla);
  veu.addEventListener("click", (e) => { if (e.target === veu || e.target.closest(".fechar")) fechar(); });
  veu.querySelector(".fechar").focus();
  return { veu, fechar };
}
const aviso = (t, m) => modal(`<h2 style="font-size:26px">${esc(t)}</h2><p style="font-weight:700">${esc(m)}</p>`);

function abrirItem(i) {
  const aberto = pode(i), fav = estado.favoritos.has(i.slug), feito = estado.feitos.has(i.slug);
  const { veu, fechar } = modal(`<div class="det">
    <img src="${esc(i.miniatura)}" alt="Prévia: ${esc(i.titulo)}" width="210" height="297">
    <div><span class="kicker">${esc(i.colecao)}</span><h2 style="margin-top:6px">${esc(i.titulo)}</h2>
      <p style="font-weight:800;color:var(--muted)">${esc(HABILIDADES[i.habilidade] ?? "")} • ${i.idade_min} a ${i.idade_max} anos • uns 10 minutinhos</p>
      ${i.dica ? `<div class="dica" style="background:var(--cream);border-radius:16px;padding:14px;font-weight:700"><b>Dica pro adulto:</b> ${esc(i.dica)}</div>` : ""}
      <div class="acoes">${aberto ? `
        <button class="btn teal full" data-a="baixar">Baixar PDF</button>
        <p style="font-size:14px;font-weight:700;color:var(--muted);margin:0">Fica salvo no seu celular: imprima quando der, em casa ou na papelaria. Pode baixar de novo sempre que quiser.</p>
        <button class="btn ghost full" data-a="feito">${feito ? "✓ Feita (desmarcar)" : "Marcar como feita"}</button>
        <button class="btn ghost full" data-a="fav">${fav ? "♥ Nas favoritas" : "♡ Favoritar"}</button>`
      : `<p style="font-weight:800;margin:0">Essa atividade é do Clube 10 minutinhos.</p>
        <button class="btn full" data-assinar="clube-anual">Liberar tudo no Clube</button>`}</div></div></div>`, true);
  veu.addEventListener("click", async (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "baixar") baixar(i, e.target.closest("button"));
    if (a === "feito") { await alternarFeito(i.slug); fechar(); ir(atual, false); }
    if (a === "fav") { const v = !estado.favoritos.has(i.slug); await api.marcarFavorito(i.slug, v); v ? estado.favoritos.add(i.slug) : estado.favoritos.delete(i.slug); fechar(); abrirItem(i); }
    const as = e.target.closest("[data-assinar]"); if (as) { fechar(); assinar(as.dataset.assinar, as); }
  });
}

function historiaDoDia() {
  const abertas = estado.historias.filter((h) => h.gratis || estado.conta.clube_ativo);
  if (!abertas.length) return `<p style="font-weight:700">Assine o Clube pra ler as historinhas.</p>`;
  const h = abertas[hash(new Date().toISOString().slice(0, 10)) % abertas.length];
  return `<button class="historia" style="box-shadow:none;padding:0" data-historia="${esc(h.slug)}"><b style="font-size:18px">${esc(h.titulo)}</b><p>${esc(h.resumo)}</p>
    <span style="font-weight:900;color:var(--coral-d)">Ler agora →</span></button>`;
}
// Historinhas abrem a partir de qualquer painel
document.addEventListener("click", (e) => { const h = e.target.closest(".painel [data-historia]"); if (h && !tela.contains(h)) abrirHistoria(h.dataset.historia); });

async function abrirHistoria(slug) {
  const v = estado.historias.find((h) => h.slug === slug);
  if (!(v.gratis || estado.conta.clube_ativo)) return modal(`<h2 style="font-size:26px">${esc(v.titulo)}</h2><p style="font-weight:700">${esc(v.resumo)}</p>
    <p style="font-weight:800">Essa historinha é exclusiva do Clube.</p><button class="btn full" data-assinar-m="clube-anual">Liberar no Clube</button>`)
    .veu.addEventListener("click", (e) => { const b = e.target.closest("[data-assinar-m]"); if (b) assinar(b.dataset.assinarM, b); });
  const h = await api.historia(slug);
  if (!h) return aviso("Ops", "Não deu pra abrir essa historinha.");
  const ps = h.texto.split(/\n\s*\n/);
  const ultimo = ps.at(-1);
  const corpo = ps.slice(0, -1).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("") + `<p class="pergunta">${esc(ultimo)}</p>`;
  modal(`<article class="leitor"><span class="kicker">Historinha • ${h.minutos} min</span><h2 style="margin-top:8px">${esc(h.titulo)}</h2>${corpo}</article>`, true);
}

async function assinar(plano, botao) {
  const conta = estado.conta;
  try {
    if (botao) { botao.disabled = true; }
    const r = await api.comprar(plano, conta.email);
    if (r.demo) return aviso("Modo demonstração", "Aqui a família iria pro checkout de assinatura do Mercado Pago (Pix ou cartão). Use o botão lá embaixo pra ver a área como assinante.");
    location.href = r.url;
  } catch (err) { aviso("Ops", err.message); }
  finally { if (botao) botao.disabled = false; }
}

document.getElementById("sair").onclick = async () => { await api.sair(); location.replace("./"); };

if (DEMO) {
  const bar = document.createElement("div"); bar.className = "demo-bar";
  const desenhar = () => { bar.innerHTML = `Demonstração • vendo como ${api.demoEhAssinante() ? "assinante do Clube" : "quem só fez o cadastro grátis"}
    <button>${api.demoEhAssinante() ? "Ver sem Clube" : "Ver como assinante"}</button>`; };
  desenhar(); document.body.append(bar);
  bar.addEventListener("click", async (e) => { if (!e.target.closest("button")) return;
    api.demoAssinante(!api.demoEhAssinante()); estado.conta = await api.conta(); estado.brincadeiras = await api.brincadeiras(); desenhar(); ir(atual, false); });
}

addEventListener("hashchange", () => { const a = location.hash.slice(1); if (a !== atual && ABAS[a]) ir(a); });
ir(location.hash.slice(1) || "hoje", false);
