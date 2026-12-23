import { DEMO, sessao, ehAdmin, painelAdmin, LOGO } from "./api.js";
document.getElementById("logo-svg").innerHTML = LOGO;
const tela = document.getElementById("adm");
const R = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const N = (n) => Number(n ?? 0).toLocaleString("pt-BR");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dataBR = (d) => new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

function grafico(serie, campo, cor, formato) {
  const W = 560, H = 170, pl = 8, pb = 22, pt = 18;
  const vals = serie.map((d) => Number(d[campo]));
  const max = Math.max(1, ...vals), bw = (W - pl * 2) / serie.length;
  const barras = serie.map((d, i) => {
    const h = (Number(d[campo]) / max) * (H - pb - pt);
    const t = `${new Date(d.dia + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}: ${formato(d[campo])}`;
    return `<rect x="${(pl + i * bw + 1).toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${Math.max(h, 0).toFixed(1)}" rx="2" fill="${cor}"><title>${t}</title></rect>`;
  }).join("");
  const rot = [0, 14, 29].map((i) => serie[i] ? `<text x="${pl + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${new Date(serie[i].dia + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</text>` : "").join("");
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${campo} por dia nos últimos 30 dias">
    <line x1="${pl}" x2="${W - pl}" y1="${H - pb}" y2="${H - pb}" stroke="#E6DDD0"/>${barras}${rot}
    <text x="${W - pl}" y="12" text-anchor="end">máx. ${formato(max)}</text></svg>`;
}

function desenhar(d) {
  const r = d.receita, a = d.assinaturas, c = d.cadastros, e = d.engajamento, f = d.fundadora, s = d.saude;
  const usadas = f.total - f.restantes;
  const prazo = f.prazo ? new Date(f.prazo).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "";
  const problemas = [];
  if (s.erros_mp_d7 > 0) problemas.push(`${s.erros_mp_d7} aviso(s) do Mercado Pago com erro nos últimos 7 dias`);
  if (s.pedidos_pendentes > 0) problemas.push(`${s.pedidos_pendentes} pedido(s) aguardando pagamento nas últimas 48 h`);
  tela.innerHTML = `
    <h1>Números da plataforma</h1>
    <p class="sub">Atualizado em ${dataBR(d.gerado_em)}. Vendas feitas pelo site 10minutinhos.com.br (as da Kiwify ficam no painel da Kiwify).</p>
    <div class="kpis">
      <div class="kpi dest"><div class="n">${R(r.hoje)}</div><div class="l">Vendido hoje</div></div>
      <div class="kpi"><div class="n">${R(r.d7)}</div><div class="l">Últimos 7 dias</div></div>
      <div class="kpi"><div class="n">${R(r.mes)}</div><div class="l">Neste mês</div></div>
      <div class="kpi"><div class="n">${R(r.total)}</div><div class="l">Total desde o início (${N(r.vendas_total)} vendas)</div></div>
    </div>
    ${problemas.length ? `<div class="aviso">Atenção: ${problemas.join(" • ")}. Me chame para conferir.</div>` : `<div class="aviso ok">Pagamentos funcionando: ${N(s.avisos_mp_d7)} aviso(s) do Mercado Pago nos últimos 7 dias, nenhum com erro.</div>`}
    <h2>Últimos 30 dias</h2>
    <div class="duas">
      <div class="cx"><h3>Vendas por dia</h3><p class="nota">${R(r.d30)} em ${N(r.vendas_d30)} vendas</p>${grafico(d.serie, "receita", "#E05C3D", R)}</div>
      <div class="cx"><h3>Cadastros novos por dia</h3><p class="nota">${N(c.d30)} cadastros</p>${grafico(d.serie, "cadastros", "#178C80", N)}</div>
    </div>
    <div class="duas" style="margin-top:18px">
      <div class="cx"><h3>Assinaturas ativas</h3>
        <div class="lin"><span>Clube (famílias)</span><b>${N(a.clube)}</b></div>
        <div class="lin"><span>Plano Professora e Escola</span><b>${N(a.professora)}</b></div>
        <div class="lin"><span>Canceladas nos últimos 30 dias</span><b>${N(a.canceladas_d30)}</b></div>
        <h3 style="margin-top:14px">Fundadora</h3><p class="nota">${N(usadas)} de ${N(f.total)} vagas usadas • vale até ${prazo}</p>
        <div class="barra"><i style="width:${(usadas / f.total) * 100}%"></i></div></div>
      <div class="cx"><h3>Pessoas</h3>
        <div class="lin"><span>Contas criadas (total)</span><b>${N(c.total)}</b></div>
        <div class="lin"><span>Novas hoje / 7 dias</span><b>${N(c.hoje)} / ${N(c.d7)}</b></div>
        <div class="lin"><span>Aceitaram receber e-mails</span><b>${N(c.aceitam_email)}</b></div>
        <div class="lin"><span>Lista do site antigo (com aceite)</span><b>${N(c.lista_antiga)}</b></div>
        <div class="lin"><span>Famílias que fizeram atividade (7 dias)</span><b>${N(e.familias_ativas_d7)}</b></div>
        <div class="lin"><span>Atividades marcadas como feitas (7 dias)</span><b>${N(e.atividades_feitas_d7)}</b></div></div>
    </div>
    <h2>O que mais vendeu (30 dias)</h2>
    <div class="cx">${d.por_plano.length ? `<table class="t"><tr><th>Produto</th><th>Para</th><th style="text-align:right">Vendas</th><th style="text-align:right">Valor</th></tr>
      ${d.por_plano.map((p) => `<tr><td>${esc(p.plano)}</td><td>${p.publico === "professora" ? "Professoras" : "Famílias"}</td><td class="num">${N(p.vendas)}</td><td class="num">${R(p.receita)}</td></tr>`).join("")}</table>`
      : `<p class="vazio">Nenhuma venda nos últimos 30 dias.</p>`}</div>
    <h2>Últimos pedidos</h2>
    <div class="cx">${d.ultimos.length ? `<table class="t"><tr><th>Quando</th><th>Produto</th><th>Cliente</th><th>Situação</th><th style="text-align:right">Valor</th></tr>
      ${d.ultimos.map((p) => `<tr><td>${dataBR(p.quando)}</td><td>${esc(p.plano)}</td><td>${esc(p.email)}</td><td><span class="st ${esc(p.status)}">${esc(p.status)}</span></td><td class="num">${R(p.valor)}</td></tr>`).join("")}</table>`
      : `<p class="vazio">Nenhum pedido ainda.</p>`}
      <p class="nota" style="margin-top:8px">O e-mail aparece parcial por privacidade. O completo fica no Mercado Pago.</p></div>`;
}

async function carregar() {
  tela.setAttribute("aria-busy", "true");
  try {
    if (DEMO) { tela.innerHTML = `<p class="vazio">O painel só funciona com a plataforma conectada.</p>`; return; }
    if (!(await sessao())) { location.replace("entrar.html?volta=admin"); return; }
    if (!(await ehAdmin())) { tela.innerHTML = `<h1>Área restrita</h1><p class="sub">Esta página é só para a administração do 10 minutinhos.</p><a class="btn" href="./">Voltar ao site</a>`; return; }
    desenhar(await painelAdmin());
  } catch { tela.innerHTML = `<h1>Não deu para carregar</h1><p class="sub">Confira a internet e toque em Atualizar.</p>`; }
  finally { tela.removeAttribute("aria-busy"); }
}
document.getElementById("atualizar").onclick = carregar;
carregar();
