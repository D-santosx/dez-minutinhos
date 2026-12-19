// ====== CONFIGURAÇÃO ======
  // Número do WhatsApp Business com 55 + DDD + número, só algarismos. Ex.: "5527999998888"
  const WHATSAPP = "";
  // Enquanto não houver número, os botões levam pro direct do Instagram:
  const FALLBACK = "https://ig.me/m/dez.minutinhos";

  const PRODUTOS = {
    combo:   {nome: "Combo completo (4 kits + Natal pra colorir de presente)", preco: "R$ 47,00", kiwify: "https://pay.kiwify.com.br/9kX5qBc"},
    natal:   {nome: "Natal pra colorir", preco: "R$ 9,90", kiwify: "https://pay.kiwify.com.br/yNHgnqP"},
    ferias:  {nome: "Kit de Férias: 30 dias de atividades", preco: "R$ 19,90", kiwify: "https://pay.kiwify.com.br/bmtz2lF", desc: "30 atividades diferentes, uma por dia, com calendário e certificado no final. 34 páginas.", capa: "ferias/ferias-p1.png", prev: ["ferias/ferias-p16.png", "ferias/ferias-p23.png"], idade: "3 a 6 anos"},
    abc:     {nome: "Alfabetização Brincando", preco: "R$ 27,90", kiwify: "https://pay.kiwify.com.br/vDKAugF", desc: "De A a Z: cobrir o pontilhado, figura de cada letra e caça-letra. 56 páginas.", capa: "ferias/capa-abc.png", prev: ["ferias/abc-p4.png", "ferias/abc-p5.png"], idade: "4 a 6 anos"},
    colorir: {nome: "Livro de colorir", preco: "R$ 12,90", kiwify: "https://pay.kiwify.com.br/ddL6PGZ", desc: "30 desenhos com traço grosso, fáceis pra mãozinhas pequenas. 32 páginas.", capa: "ferias/capa-colorir.png", prev: ["ferias/colorir-p3.png", "ferias/colorir-p25.png"], idade: "3 a 6 anos"},
    rotina:  {nome: "Quadro de rotina", preco: "R$ 7,90", kiwify: "https://pay.kiwify.com.br/BH2Fsl5", desc: "Rotina da manhã e da noite, tarefas da casa e quadro de estrelinhas. 5 páginas.", capa: "ferias/capa-rotina.png", prev: ["ferias/rotina-p2.png", "ferias/rotina-p5.png"], idade: "3 a 6 anos"},
  };

  function link(id) {
    const p = PRODUTOS[id];
    if (p.kiwify) return p.kiwify;
    const txt = `Oi! Vim pelo site do 10 minutinhos e quero comprar: ${p.nome} (${p.preco}). Como faço o Pix?`;
    return WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}` : FALLBACK;
  }

  document.getElementById("produtos").innerHTML = ["ferias", "abc", "colorir", "rotina"].map(id => {
    const p = PRODUTOS[id];
    return `<div class="prod"><div class="top"><img src="${p.capa}" alt="Capa: ${p.nome}">
      <div><h3>${p.nome}</h3><p>${p.desc} Idade: ${p.idade}.</p><div class="pr">${p.preco}</div></div></div>
      <div class="mini">${p.prev.map(s => `<img src="${s}" alt="Página de exemplo: ${p.nome}" loading="lazy">`).join("")}</div>
      <a class="btn wa" data-produto="${id}" href="#">${p.kiwify ? "Quero este agora" : "Quero este pelo direct"}</a></div>`;
  }).join("");

  document.querySelectorAll("[data-produto]").forEach(a => {
    a.href = link(a.dataset.produto); a.target = "_blank"; a.rel = "noopener";
  });

  // ====== KIT GRÁTIS (lista no Supabase) ======
  const URL_API = "https://mmrixquswdkephehkozg.supabase.co/rest/v1/lista_espera";
  const KEY = "sb_publishable_QzVxyDsY4Qo3cwEsly3UtA_X6fVf1DD";
  const f = document.getElementById("f"), b = document.getElementById("b"), m = document.getElementById("m");
  function done(again) {
    f.hidden = true; document.getElementById("done").hidden = false;
    if (again) document.getElementById("doneTitle").textContent = "Você já tinha se cadastrado!";
  }
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); m.textContent = "";
    const nome = f.nome.value.trim(), email = f.email.value.trim(), idade = f.idade.value;
    if (!nome) { m.textContent = "Escreve seu nome, por favor."; f.nome.focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { m.textContent = "Confere o e-mail, parece que falta alguma coisa."; f.email.focus(); return; }
    if (!document.getElementById("ok").checked) { m.textContent = "Marca a caixinha pra gente poder te mandar o kit."; return; }
    b.disabled = true; b.textContent = "Enviando…";
    try {
      const r = await fetch(URL_API, { method: "POST",
        headers: { "apikey": KEY, "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ nome, email, idade, consentimento: true }) });
      if (r.ok) done(false); else if (r.status === 409) done(true); else throw new Error(r.status);
    } catch (err) {
      m.textContent = "Não deu certo agora. Tenta de novo em um minutinho.";
      b.disabled = false; b.textContent = "Quero o kit grátis";
    }
  });
