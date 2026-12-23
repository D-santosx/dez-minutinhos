import { DEMO, enviarCodigo, confirmarCodigo, sessao, LOGO } from "./api.js";
document.getElementById("logo-svg").innerHTML = LOGO;
const q = new URLSearchParams(location.search);
const gratis = q.has("gratis");
const destino = q.get("volta") === "professora" ? "professora.html" : "app.html";
if (gratis) {
  document.getElementById("kick").textContent = "Kit grátis";
  document.getElementById("titulo").textContent = "Crie sua conta grátis";
  document.getElementById("sub").textContent = "E já abra 10 atividades e 1 brincadeira sem papel hoje. Sem senha, sem cartão.";
  document.getElementById("lgpd").hidden = false;
}
if (q.get("volta") === "professora") {
  document.getElementById("kick").textContent = "Plano Professora";
  document.getElementById("titulo").textContent = "Entrar na área da professora";
}
if (DEMO) { location.replace(destino + (location.search || "")); }
else if (await sessao()) location.replace(destino);

const fe = document.getElementById("f-email"), fc = document.getElementById("f-codigo");
if (q.get("email")) fe.email.value = q.get("email");
let email = "";
fe.addEventListener("submit", async (e) => {
  e.preventDefault(); const m = fe.querySelector(".msg"); m.textContent = "";
  email = fe.email.value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { m.textContent = "Confere o e-mail."; return; }
  if (gratis && !fe.ok.checked) { m.textContent = "Marca a caixinha pra gente poder te mandar o código e o kit."; return; }
  const b = fe.querySelector("button"); b.disabled = true; b.textContent = "Enviando…";
  try { await enviarCodigo(email); document.getElementById("pra").textContent = email; fe.hidden = true; fc.hidden = false; fc.codigo.focus(); }
  catch (err) { m.textContent = /rate|limit/i.test(err.message) ? "Muitas tentativas. Espera um minutinho e tenta de novo." : "Não deu certo agora. Tenta de novo."; }
  finally { b.disabled = false; b.textContent = "Receber código"; }
});
fc.addEventListener("submit", async (e) => {
  e.preventDefault(); const m = fc.querySelector(".msg"); m.textContent = "";
  const cod = fc.codigo.value.replace(/\D/g, "");
  if (cod.length < 6 || cod.length > 8) { m.textContent = "Confira o código: são só números, do jeito que chegou no e-mail."; return; }
  try { await confirmarCodigo(email, cod); location.replace(destino); }
  catch { m.textContent = "Código errado ou vencido. Confere ou peça outro."; }
});
document.getElementById("voltar").onclick = () => { fc.hidden = true; fe.hidden = false; };
