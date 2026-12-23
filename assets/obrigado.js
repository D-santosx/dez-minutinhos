const q = new URLSearchParams(location.search);
if (q.get("s") === "pendente") { document.getElementById("t").textContent = "Pagamento em processamento"; document.getElementById("s").textContent = "Assim que o Mercado Pago confirmar, o acesso é liberado e você recebe um e-mail."; }
if (q.has("clube")) document.getElementById("t").textContent = "Bem-vinda ao Clube! 🌈";
if (q.has("prof")) {
  document.getElementById("t").textContent = "Bem-vinda ao Plano Professora! 🍎";
  const a = document.querySelector('a[href^="entrar.html"]'); if (a) a.href = "entrar.html?volta=professora";
}
