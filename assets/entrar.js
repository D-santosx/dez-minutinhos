import { DEMO, enviarCodigo, confirmarCodigo, entrarComSenha, sessao, ehAdmin, LOGO } from "./api.js";
document.getElementById("logo-svg").innerHTML = LOGO;
const q = new URLSearchParams(location.search);
const gratis = q.has("gratis");
const destino = q.get("volta") === "professora" ? "professora.html" : "app.html";
// Quem é da administração vai direto para o painel; para os outros, nada muda.
const seguir = async () => location.replace((await ehAdmin().catch(() => false)) ? "admin.html" : destino);
if (gratis) {
  document.getElementById("kick").textContent = "Kit grátis";
  document.getElementById("titulo").textContent = "Crie sua conta grátis";
  document.getElementById("sub").textContent = "E já abra 10 atividades e 1 brincadeira sem papel hoje. Sem senha, sem cartão.";
  document.getElementById("lgpd").hidden = false;
  document.getElementById("modo").hidden = true; // conta nova: o primeiro acesso é sempre por código
}
if (q.get("volta") === "professora") {
  document.getElementById("kick").textContent = "Plano Professora";
  document.getElementById("titulo").textContent = "Entrar na área da professora";
}
if (DEMO) { location.replace(destino + (location.search || "")); }
else if (await sessao()) await seguir();

const fe = document.getElementById("f-email"), fc = document.getElementById("f-codigo");
if (q.get("email")) fe.email.value = q.get("email");
let email = "";
fe.addEventListener("submit", async (e) => {
  e.preventDefault(); const m = fe.querySelector(".msg"); m.textContent = "";
  email = fe.email.value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { m.textContent = "Confere o e-mail."; return; }
  if (gratis && !fe.ok.checked) { m.textContent = "Marca a caixinha pra gente poder te mandar o código e o kit."; return; }
  const b = fe.querySelector("button"); b.disabled = true; b.textContent = "Enviando…";
  try { await enviarCodigo(email, gratis && fe.ok.checked); document.getElementById("pra").textContent = email; fe.hidden = true; fc.hidden = false; fc.codigo.focus(); }
  catch (err) { m.textContent = /rate|limit/i.test(err.message) ? "Muitas tentativas. Espera um minutinho e tenta de novo." : "Não deu certo agora. Tenta de novo."; }
  finally { b.disabled = false; b.textContent = "Receber código"; }
});
fc.addEventListener("submit", async (e) => {
  e.preventDefault(); const m = fc.querySelector(".msg"); m.textContent = "";
  const cod = fc.codigo.value.replace(/\D/g, "");
  if (cod.length < 6 || cod.length > 8) { m.textContent = "Confira o código: são só números, do jeito que chegou no e-mail."; return; }
  try { await confirmarCodigo(email, cod); await seguir(); }
  catch { m.textContent = "Código errado ou vencido. Confere ou peça outro."; }
});
document.getElementById("voltar").onclick = () => { fc.hidden = true; fe.hidden = false; };

/* ---------- entrar com senha ---------- */
const fs = document.getElementById("f-senha");
function modo(m) {
  document.querySelectorAll("#modo [data-modo]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.modo === m)));
  fc.hidden = true; fe.hidden = m !== "codigo"; fs.hidden = m !== "senha";
  if (m === "senha" && fe.email.value && !fs.email.value) fs.email.value = fe.email.value;
  if (m === "codigo" && fs.email.value && !fe.email.value) fe.email.value = fs.email.value;
}
document.getElementById("modo").addEventListener("click", (e) => { const b = e.target.closest("[data-modo]"); if (b) modo(b.dataset.modo); });
document.getElementById("esqueci").onclick = () => modo("codigo");
let falhas = 0;
fs.addEventListener("submit", async (e) => {
  e.preventDefault(); const m = fs.querySelector(".msg"); m.textContent = "";
  const em = fs.email.value.trim().toLowerCase(), pw = fs.senha.value;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(em) || !pw) { m.textContent = "Preencha o e-mail e a senha."; return; }
  const b = fs.querySelector("button"); b.disabled = true; b.textContent = "Entrando…";
  try { await entrarComSenha(em, pw); fs.senha.value = ""; await seguir(); }
  catch (err) {
    falhas++;
    // Mensagem igual para e-mail inexistente e senha errada: não revela quem tem conta.
    m.textContent = /rate|limit|many/i.test(err.message) ? "Muitas tentativas. Espere alguns minutos ou entre com o código."
      : falhas >= 3 ? "E-mail ou senha incorretos. Se esqueceu a senha, entre com o código e crie uma nova." : "E-mail ou senha incorretos.";
    // Pausa crescente entre tentativas no mesmo aparelho (o Supabase também limita no servidor).
    await new Promise((r) => setTimeout(r, Math.min(8000, 800 * 2 ** (falhas - 1))));
  } finally { b.disabled = false; b.textContent = "Entrar"; }
});
