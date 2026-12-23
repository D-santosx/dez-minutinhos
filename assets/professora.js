import * as api from "./api.js";
const { esc, reais, DEMO, LOGO } = api;
document.querySelectorAll(".arco").forEach((el) => { el.innerHTML = LOGO; });

const [ps, semanas, sessao] = await Promise.all([api.planos("professora"), api.semanasProfessora(), api.sessao()]);
const logado = DEMO || !!sessao;
const conta = logado ? await api.contaProfessora() : null;
const vagas = ps.some((p) => p.slug === "professora-fundadora") ? await api.vagasRestantes("professora-fundadora") : 0;
const plano = (slug) => ps.find((p) => p.slug === slug);

/* ---------- a folha da Semana 1 e o sumário (conteúdo real dos PDFs) ---------- */
const SEMANA1 = {
  pre: {
    nome: "Pré-escola", paginas: 22,
    aulas: [["Seg", "Meu nome é especial", ["EI03EO04", "EI03EF01", "EI03EF09"]],
            ["Ter", "Cada um do seu jeito", ["EI03EO05", "EI03CG01", "EI03TS02"]],
            ["Qua", "Do que a turma gosta?", ["EI03EO01", "EI03ET07", "EI03ET08"]],
            ["Qui", "Minha história", ["EI03ET06", "EI03EF01", "EI03ET04"]],
            ["Sex", "Nossa turma, nossos combinados", ["EI03EO03", "EI03EO07", "EI03CG02"]]],
    rodape: "4 e 5 anos • campos de experiências da Educação Infantil",
    sumario: [["Capa e visão geral da semana", "As 5 aulas, os objetivos e os códigos da BNCC", "1–2"],
              ["Rotina do dia", "Um dia completo na pré-escola e a lista de materiais", "3"],
              ["Aulas de segunda a sexta", "Passo a passo com tempo, adaptações, inclusão e o que observar", "4–13"],
              ["História original", "\"O desfile da floresta\", com perguntas para conversar", "14"],
              ["Materiais de apoio", "Crachás, fichas, gráfico da turma, linha do tempo e cartaz", "15–20"],
              ["Bilhete às famílias", "Dois por página, pronto para recortar", "21"],
              ["Ficha de observação", "Uma por criança, sem nota", "22"]],
  },
  alfa: {
    nome: "Alfabetização", paginas: 26,
    aulas: [["Seg", "As letras do meu nome", ["EF01LP02", "EF01LP10", "EF15LP09"]],
            ["Ter", "Nome em pedacinhos", ["EF01LP06", "EF01LP09", "EF15LP19"]],
            ["Qua", "O bicho preferido da turma", ["EF01MA22", "EF01MA21", "EF15LP10"]],
            ["Qui", "Eu cresci! Parecidos e diferentes", ["EF01HI01", "EF01CI04", "EF01MA15"]],
            ["Sex", "Os combinados da nossa turma", ["EF01GE04", "EF01LP21", "EF12LP03"]]],
    rodape: "1º e 2º ano • 6 e 7 anos • com adaptação para o 2º ano em cada aula",
    sumario: [["Capa e visão geral da semana", "As 5 aulas, os objetivos e os componentes curriculares", "1–2"],
              ["Rotina do dia", "Um dia no 1º ano e a lista de materiais", "3"],
              ["Sondagem de escrita", "Como aplicar, as hipóteses explicadas e a folha da criança", "4–5"],
              ["Aulas de segunda a sexta", "Passo a passo com tempo, adaptações, inclusão e o que observar", "6–15"],
              ["História original", "\"A joaninha sem nome\", com perguntas para conversar", "16"],
              ["Atividades e gabarito", "Crachás, meu nome, sílabas, alfabeto da turma, pesquisa com gráfico e mais", "17–24"],
              ["Bilhete às famílias", "Dois por página, pronto para recortar", "25"],
              ["Ficha de acompanhamento", "Uma por criança, com a hipótese de escrita", "26"]],
  },
};
let trilhaFolha = "pre";
function desenharFolha() {
  const t = SEMANA1[trilhaFolha];
  document.getElementById("dias").innerHTML = t.aulas.map(([d, titulo, cods]) =>
    `<li><span class="dia">${d}</span><div><div class="aula">${titulo}</div><div class="codigos">${cods.map((c) => `<span class="codigo">${c}</span>`).join("")}</div></div></li>`).join("");
  document.getElementById("folha-rodape").textContent = t.rodape;
  document.getElementById("sumario").innerHTML = t.sumario.map(([n, d, p]) =>
    `<li><div><b>${n}</b><span>${d}</span></div><span class="pag">p. ${p}</span></li>`).join("");
  document.getElementById("sumario-trilha").textContent = `Mostrando a trilha ${t.nome}: ${t.paginas} páginas.`;
  document.querySelectorAll("[data-trilha]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.trilha === trilhaFolha)));
}
desenharFolha();
document.querySelectorAll("[data-trilha]").forEach((b) => b.addEventListener("click", () => { trilhaFolha = b.dataset.trilha; desenharFolha(); }));

/* ---------- próximas semanas ---------- */
const CAL = [["Semana 1", "Quem sou eu?", true], ["Semana 2", "Minha família", false], ["Semana 3", "Nossa escola", false], ["Semana 4", "Meu corpo e os sentidos", false]];
document.getElementById("calendario").innerHTML = CAL.map(([n, t, ok]) =>
  `<li class="${ok ? "ok" : ""}">${n}: ${t}<small>${ok ? "Já liberada" : "Chega até 10 de janeiro"}</small></li>`).join("");

/* ---------- planos ---------- */
const escolha = { mensal: "pre", fundadora: "pre" };
const SLUG_FUND = { pre: "professora-fundadora-pre", alfa: "professora-fundadora-alfa", duas: "professora-fundadora" };
const NOME_T = { pre: "Pré-escola", alfa: "Alfabetização" };
const data = (iso) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
function botoesEscolha(grupo, opcoes) {
  return `<div class="escolha" role="group" aria-label="Escolha a trilha">${opcoes.map(([v, n]) =>
    `<button type="button" data-escolha="${grupo}" data-v="${v}" aria-pressed="${escolha[grupo] === v}">${n}</button>`).join("")}</div>`;
}
function desenharPlanos() {
  const f = plano(SLUG_FUND[escolha.fundadora]);
  const temFundadora = f && vagas > 0;
  const duas = escolha.fundadora === "duas";
  const anualPre = plano("professora-pre-anual");
  const m = plano(`professora-${escolha.mensal}-mensal`);
  const em = plano("escola-mensal"), ea = plano("escola-anual");
  const comum = ["A semana seguinte chega todo sábado: 5 aulas, uma para cada dia", "Roteiro de cada aula, com o tempo de cada momento", "Códigos da BNCC já indicados em cada aula", "Atividades prontas para imprimir", "Garantia de 7 dias"];
  const li = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join("")}</ul>`;

  const blocoPrincipal = temFundadora ? `
    <div class="plano fundadora">
      <span class="etiqueta">Lançamento: 100 vagas ou até ${data(f.vende_ate)}</span>
      <h3>Fundadora</h3>
      <div class="preco">${reais(f.preco_centavos)}<small> por ano</small></div>
      <p class="obs">${duas ? "As duas trilhas" : `Trilha ${NOME_T[escolha.fundadora]}`}. Preço normal: ${reais(duas ? 2 * anualPre.preco_centavos : anualPre.preco_centavos)} por ano.</p>
      ${botoesEscolha("fundadora", [["pre", "Pré-escola"], ["alfa", "Alfabetização"], ["duas", "As duas"]])}
      <p class="vagas">${vagas} de ${f.limite_vendas} vagas disponíveis</p>
      ${li(["O preço de fundadora fica mantido nas renovações", ...comum])}
      <div class="acao"><button class="botao cheio" data-plano="${f.slug}">Assinar como fundadora</button></div>
    </div>` : `
    <div class="plano fundadora">
      <h3>Professora anual</h3>
      <div class="preco">${reais(anualPre.preco_centavos)}<small> por ano</small></div>
      <p class="obs">Uma trilha por 12 meses, ${reais(Math.round(anualPre.preco_centavos / 12))} por mês.</p>
      ${botoesEscolha("mensal", [["pre", "Pré-escola"], ["alfa", "Alfabetização"]])}
      ${li(comum)}
      <div class="acao"><button class="botao cheio" data-plano="professora-${escolha.mensal}-anual">Assinar anual</button></div>
    </div>`;

  document.getElementById("planos-prof").innerHTML = `<div class="planos">
    ${blocoPrincipal}
    <div class="plano">
      <h3>Professora mensal</h3>
      <div class="preco">${reais(m.preco_centavos)}<small> por mês</small></div>
      <p class="obs">Uma trilha. Cancele quando quiser.</p>
      ${botoesEscolha("mensal", [["pre", "Pré-escola"], ["alfa", "Alfabetização"]])}
      ${li(comum)}
      <div class="acao"><button class="botao contorno cheio" data-plano="${m.slug}">Assinar mensal</button></div>
    </div>
    <div class="plano">
      <h3>Escola</h3>
      <div class="preco">${reais(em.preco_centavos)}<small> por mês</small></div>
      <p class="obs">Ou ${reais(ea.preco_centavos)} por ano.</p>
      ${li(["As duas trilhas", "Uso por até 10 professoras da mesma unidade", "A semana seguinte chega todo sábado", "Garantia de 7 dias"])}
      <div class="acao">
        <button class="botao contorno cheio" data-plano="escola-mensal">Assinar mensal</button>
        <button class="botao contorno cheio" data-plano="escola-anual">Assinar anual</button>
      </div>
    </div>
  </div>`;
}
desenharPlanos();
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-escolha]");
  if (t) { escolha[t.dataset.escolha] = t.dataset.v; desenharPlanos(); return; }
  const b = e.target.closest("[data-plano]");
  if (b) abrirCompra(plano(b.dataset.plano));
});

/* ---------- área da professora (logada) ---------- */
const area = document.getElementById("area"), box = document.getElementById("area-box");
const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
function desenharArea() {
  if (!logado) { document.getElementById("cta-amostra").href = "entrar.html?volta=professora"; return; }
  document.getElementById("nav-conta").innerHTML = `<a class="link-sair" href="senha.html?volta=professora">Minha senha</a> <button class="link-sair" id="sair">Sair</button>`;
  document.getElementById("sair").onclick = async () => { await api.sair(); location.replace("professora.html"); };
  const ativas = conta?.professora ?? [];
  const algum = ativas.length > 0;
  const coluna = (t) => {
    const libera = ativas.some((a) => a.colecao === `Professora • ${t}`);
    const vis = semanas.filter((s) => s.trilha === t && s.publicado_em <= hoje() && (libera ? s.numero > 0 : s.numero === 0));
    return `<div><h3>Trilha ${t} ${libera ? '<span class="selo">liberada</span>' : ""}</h3>${vis.map((s) => `
      <div class="semana"><div><h4>${esc(s.titulo)}</h4><p>${esc(s.resumo)} ${s.paginas} páginas.</p></div>
      <button class="botao pequeno" data-baixar="${esc(s.slug)}">Baixar PDF</button></div>`).join("") || "<p>Em breve.</p>"}</div>`;
  };
  box.innerHTML = `<div class="area-cab"><h2>${algum ? "Seus planejamentos" : "Amostra grátis"}</h2>
    <p>${algum ? "Baixe o PDF e imprima quando quiser. Dá para baixar de novo a qualquer momento." : "Baixe a amostra da Semana 1 de cada trilha. Para liberar as semanas completas, escolha um plano mais abaixo."}</p></div>
    <div class="area-trilhas">${["Pré-escola", "Alfabetização"].map(coluna).join("")}</div>
    <p class="msg" id="area-msg" role="alert"></p>`;
  area.hidden = false;
  document.getElementById("cta-amostra").href = "#area";
}
desenharArea();
box.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-baixar]"); if (!b) return;
  const s = semanas.find((x) => x.slug === b.dataset.baixar);
  const msg = document.getElementById("area-msg"); msg.textContent = "";
  if (DEMO) { msg.className = "msg ok"; msg.textContent = "Modo demonstração: aqui o PDF seria baixado."; return; }
  b.disabled = true; b.textContent = "Preparando o PDF";
  try {
    location.href = await api.linkDoPdf({ titulo: `Plano Professora ${s.trilha} ${s.titulo}`, arquivo: s.arquivo });
  } catch { msg.className = "msg"; msg.textContent = "O PDF não foi baixado. Confira se a sua assinatura está ativa e tente de novo."; }
  finally { b.disabled = false; b.textContent = "Baixar PDF"; }
});

/* ---------- compra ---------- */
function abrirCompra(p) {
  if (!p) return;
  const antes = document.activeElement;
  const veu = document.createElement("div"); veu.className = "veu";
  veu.innerHTML = `<div class="caixa" role="dialog" aria-modal="true" aria-labelledby="t-compra">
    <button class="fechar" aria-label="Fechar">×</button>
    <h2 id="t-compra">${esc(p.nome)}</h2>
    <p class="valor">${reais(p.preco_centavos)} ${p.intervalo_meses === 12 ? "por ano" : "por mês"}</p>
    <p class="pequena">${esc(p.descricao ?? "")}</p>
    <form novalidate>
      <label class="campo"><span>Seu e-mail</span><input type="email" name="email" autocomplete="email" inputmode="email" required value="${esc(conta?.email ?? "")}"></label>
      <p class="pequena">Você entra na área da professora com este e-mail. O pagamento é pelo Mercado Pago, com Pix ou cartão. A assinatura renova sozinha e pode ser cancelada quando quiser.</p>
      <button class="botao cheio" style="margin-top:16px">Ir para o pagamento</button>
      <div class="msg" role="alert"></div>
    </form></div>`;
  document.body.append(veu);
  const fechar = () => { veu.remove(); removeEventListener("keydown", tecla); antes?.focus?.(); };
  const tecla = (e) => { if (e.key === "Escape") fechar(); };
  addEventListener("keydown", tecla);
  veu.addEventListener("click", (e) => { if (e.target === veu || e.target.closest(".fechar")) fechar(); });
  const f = veu.querySelector("form"), msg = veu.querySelector(".msg"), btn = f.querySelector("button");
  f.email.focus();
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); msg.className = "msg"; msg.textContent = "";
    const email = f.email.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { msg.textContent = "Confira o e-mail: falta alguma parte, como o @ ou o domínio."; return; }
    btn.disabled = true; btn.textContent = "Abrindo o pagamento";
    try {
      const r = await api.comprar(p.slug, email);
      if (r.demo) { msg.className = "msg ok"; msg.textContent = "Modo demonstração: aqui abriria o pagamento do Mercado Pago."; btn.disabled = false; btn.textContent = "Ir para o pagamento"; return; }
      location.href = r.url;
    } catch (err) { msg.textContent = err.message; btn.disabled = false; btn.textContent = "Ir para o pagamento"; }
  });
}

if (DEMO) {
  const bar = document.createElement("div"); bar.className = "demo-bar";
  bar.innerHTML = `Demonstração: vendo como ${api.demoEhProfessora() ? "assinante" : "professora sem plano"} <button>${api.demoEhProfessora() ? "Ver sem plano" : "Ver como assinante"}</button>`;
  bar.querySelector("button").onclick = () => { api.demoProfessora(!api.demoEhProfessora()); location.reload(); };
  document.body.append(bar);
}
