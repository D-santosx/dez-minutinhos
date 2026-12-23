import { DEMO, sessao, definirSenha, senhaVazada, LOGO } from "./api.js";
document.getElementById("logo-svg").innerHTML = LOGO;
const q = new URLSearchParams(location.search);
const voltar = q.get("volta") === "professora" ? "professora.html" : q.get("volta") === "admin" ? "admin.html" : "app.html#conta";
document.getElementById("voltar").href = voltar;
const s = await sessao();
if (!s) location.replace("entrar.html" + (q.get("volta") === "professora" ? "?volta=professora" : ""));
const email = (s?.email ?? "").toLowerCase();
document.getElementById("quem").textContent = email;
const f = document.getElementById("f-nova"); f.usuario.value = email;

const COMUNS = ["1234567890", "12345678910", "0123456789", "senha12345", "senha1234567", "qwertyuiop", "abcdefghij", "10minutinhos", "dezminutinhos", "minutinhos", "brasil2026", "brasil2027", "aaaaaaaaaa", "iloveyou12", "password12"];
function regras() {
  const a = f.senha.value, b = f.senha2.value, al = a.toLowerCase();
  const usuario = email.split("@")[0];
  const r = {
    tam: a.length >= 10,
    mix: /[a-zA-ZÀ-ÿ]/.test(a) && /[0-9\W_]/.test(a),
    email: a.length > 0 && !(usuario.length >= 3 && al.includes(usuario)) && !/minutinhos/.test(al) && !COMUNS.includes(al) && !/^(.)\1+$/.test(a),
    igual: a.length > 0 && a === b,
  };
  for (const [k, v] of Object.entries(r)) f.querySelector(`[data-r="${k}"]`).classList.toggle("ok", v);
  return Object.values(r).every(Boolean);
}
f.addEventListener("input", regras);
f.addEventListener("submit", async (e) => {
  e.preventDefault(); const m = f.querySelector(".msg"); m.textContent = "";
  if (!regras()) { m.textContent = "A senha ainda não cumpre todos os itens da lista."; return; }
  const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Conferindo…";
  try {
    if (DEMO) { m.textContent = "Modo demonstração: a senha não foi salva."; return; }
    let vaz = null; try { vaz = await senhaVazada(f.senha.value); } catch { vaz = null; }
    if (vaz) { m.textContent = "Essa senha já apareceu em vazamentos de outros sites. Escolha outra, por segurança."; return; }
    btn.textContent = "Salvando…";
    await definirSenha(f.senha.value);
    f.senha.value = ""; f.senha2.value = ""; regras();
    m.textContent = "Senha salva! Na próxima vez, é só escolher “Senha” na tela de entrar.";
  } catch (err) {
    const t = String(err?.message ?? "");
    m.textContent = /reauth|recent|nonce/i.test(t) ? "Por segurança, saia e entre de novo com o código antes de trocar a senha."
      : /weak|pwned|leak|characters|length/i.test(t) ? "Essa senha não passou na verificação de segurança. Escolha outra mais forte."
      : /same/i.test(t) ? "Essa já é a sua senha atual." : "Não deu certo agora. Tente de novo.";
  } finally { btn.disabled = false; btn.textContent = "Salvar senha"; }
});
