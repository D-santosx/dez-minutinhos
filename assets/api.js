// Camada de dados da plataforma. Fala com o Supabase; sem configuração, roda em modo demonstração.
import { CONFIG } from "./config.js";

const params = new URLSearchParams(location.search);
export const DEMO = !CONFIG.SUPABASE_URL || params.has("demo");
let sb = null;

// Biblioteca do Supabase servida pelo próprio site (versão fixa, sem depender de CDN de terceiros).
function carregarSupabase() {
  if (window.supabase?.createClient) return Promise.resolve(window.supabase);
  return new Promise((ok, falha) => {
    const s = document.createElement("script");
    s.src = new URL("vendor/supabase-2.120.1.js", import.meta.url).href;
    s.onload = () => ok(window.supabase); s.onerror = falha;
    document.head.append(s);
  });
}

async function cliente() {
  if (DEMO) return null;
  if (!sb) {
    const { createClient } = await carregarSupabase();
    sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
  }
  return sb;
}

const base = new URL("../", import.meta.url);
const local = async (arq) => (await fetch(new URL(`dados/${arq}`, base))).json();
const erro = (e) => { if (e) throw new Error(e.message ?? String(e)); };

/* ---------- estado do modo demonstração ---------- */
const demo = {
  assinante: sessionStorage.getItem("demo-assinante") === "1",
  favoritos: new Set(["kit-gratis-02-labirinto-do-sol"]),
  feitos: new Set(["kit-gratis-01-ligue-os-pontos", "kit-gratis-02-labirinto-do-sol", "kit-gratis-03-siga-o-tracejado"]),
  perfil: { apelido: "Bia", idade: 4 },
};
export function demoAssinante(v) { demo.assinante = v; sessionStorage.setItem("demo-assinante", v ? "1" : "0"); }
export const demoEhAssinante = () => demo.assinante;

/* ---------- vitrine (público) ---------- */
export async function catalogo() {
  const c = await cliente();
  if (!c) return local("catalogo.json");
  const { data, error } = await c.from("itens").select("slug,titulo,tipo,habilidade,idade_min,idade_max,colecao,gratis,ordem,dica,arquivo,miniatura,publicado_em")
    .order("colecao").order("ordem"); erro(error); return data;
}
export async function planos(publico = "familia") {
  const c = await cliente();
  if (!c) return (await local("planos.json")).filter((p) => (p.publico ?? "familia") === publico);
  const { data, error } = await c.from("planos").select("*").eq("publico", publico).order("ordem"); erro(error); return data;
}
export async function historiasVitrine() {
  const c = await cliente();
  if (!c) return (await local("historias.json")).map(({ texto, ...h }) => h);
  const { data, error } = await c.rpc("historias_vitrine"); erro(error); return data;
}
export async function historia(slug) {
  const c = await cliente();
  if (!c) return (await local("historias.json")).find((h) => h.slug === slug);
  const { data, error } = await c.from("historias").select("*").eq("slug", slug).maybeSingle(); erro(error); return data; // null = sem acesso
}
export async function brincadeiras() {
  const c = await cliente();
  if (!c) { const l = await local("brincadeiras.json"); return l.map((b) => ({ ...b, aberta: b.gratis || demo.assinante })); }
  const { data, error } = await c.rpc("brincadeiras_vitrine"); erro(error); return data;
}
export async function dicas() {
  const c = await cliente();
  if (!c) return local("dicas.json");
  const { data, error } = await c.from("dicas").select("*").order("publicado_em", { ascending: false }); erro(error); return data;
}

/* ---------- login sem senha (código de 6 dígitos por e-mail) ---------- */
export async function sessao() {
  const c = await cliente();
  if (!c) return { email: "familia.demo@exemplo.com", id: "demo" };
  const { data } = await c.auth.getSession();
  return data.session ? { email: data.session.user.email, id: data.session.user.id } : null;
}
export async function enviarCodigo(email, aceitaEmail = false) {
  const c = await cliente(); if (!c) return;
  // O aceite de e-mails de marketing fica registrado na conta, com data (LGPD).
  const data = aceitaEmail ? { aceita_email: true, aceite_em: new Date().toISOString() } : undefined;
  const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true, data } }); erro(error);
}
export async function ehAdmin() {
  const c = await cliente(); if (!c) return false;
  const { data, error } = await c.rpc("eh_admin"); return !error && data === true;
}
export async function painelAdmin() {
  const c = await cliente(); if (!c) return null;
  const { data, error } = await c.rpc("painel_admin"); erro(error); return data;
}
export async function confirmarCodigo(email, token) {
  const c = await cliente(); if (!c) return;
  const { error } = await c.auth.verifyOtp({ email, token, type: "email" }); erro(error);
}
export async function sair() { const c = await cliente(); if (c) await c.auth.signOut(); }

/* ---------- senha opcional (a pessoa cria depois de entrar com código) ---------- */
// A senha vai direto para o Supabase Auth, que guarda só o hash (bcrypt). Nunca passa pelo nosso banco.
export async function entrarComSenha(email, senha) {
  const c = await cliente(); if (!c) return;
  const { error } = await c.auth.signInWithPassword({ email, password: senha }); erro(error);
}
export async function definirSenha(senha) {
  const c = await cliente(); if (!c) return;
  const { error } = await c.auth.updateUser({ password: senha }); erro(error);
}
// Confere se a senha já apareceu em vazamentos (Have I Been Pwned, k-anonimato:
// só os 5 primeiros caracteres do hash SHA-1 saem do aparelho; a senha nunca é enviada).
export async function senhaVazada(senha) {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(senha));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const r = await fetch(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, { headers: { "Add-Padding": "true" } });
  if (!r.ok) return null; // serviço fora do ar: não bloqueia, o Supabase ainda valida no servidor
  const resto = hex.slice(5);
  return (await r.text()).split("\n").some((l) => { const [suf, n] = l.trim().split(":"); return suf === resto && Number(n) > 0; });
}

/* ---------- conta e acessos ---------- */
export async function conta() {
  const c = await cliente();
  if (!c) return demo.assinante
    ? { email: "familia.demo@exemplo.com", clube_ativo: true, clube_ate: new Date(Date.now() + 300 * 864e5).toISOString(), colecoes: ["*"] }
    : { email: "familia.demo@exemplo.com", clube_ativo: false, clube_ate: null, colecoes: [] };
  const { data, error } = await c.rpc("minha_conta"); erro(error); return data;
}
/* ---------- Plano Professora ---------- */
export function demoProfessora(v) { sessionStorage.setItem("demo-prof", v ? "1" : "0"); }
export const demoEhProfessora = () => sessionStorage.getItem("demo-prof") === "1";
export async function contaProfessora() {
  const c = await cliente();
  if (!c) return { email: "professora.demo@exemplo.com", professora: demoEhProfessora()
    ? [{ colecao: "Professora • Pré-escola", fim: null }, { colecao: "Professora • Alfabetização", fim: null }] : [] };
  const { data, error } = await c.rpc("minha_conta"); erro(error); return data;
}
export async function semanasProfessora() {
  const c = await cliente();
  if (!c) return local("semanas_professora.json");
  const { data, error } = await c.from("semanas_professora").select("*").order("trilha").order("numero"); erro(error); return data;
}
export async function vagasRestantes(plano) {
  const c = await cliente();
  if (!c) return 100;
  const { data, error } = await c.rpc("vagas_restantes", { p_plano: plano }); erro(error); return data;
}
export const podeAbrirSemana = (s, cta, logado = true) =>
  (s.gratis && logado) || (cta?.professora ?? []).some((a) => a.colecao === s.colecao);

export const podeAbrir = (item, cta, logado = true) =>
  (item.gratis && logado) || cta?.clube_ativo || (cta?.colecoes ?? []).includes(item.colecao);

/** Baixa o PDF pro aparelho (fica salvo pra imprimir quando der, quantas vezes quiser).
 *  O banco só gera o download se a pessoa tiver acesso; dá pra baixar de novo a qualquer hora pela plataforma. */
export async function linkDoPdf(item) {
  const c = await cliente();
  if (!c) return null;
  const nome = `${item.titulo} - 10 minutinhos.pdf`.replace(/[^\p{L}\p{N} ._-]/gu, "");
  const { data, error } = await c.storage.from("conteudo").createSignedUrl(item.arquivo, 3600, { download: nome });
  erro(error); return data.signedUrl;
}

/* ---------- favoritos, feitos e perfil ---------- */
async function conjunto(tabela) {
  const c = await cliente();
  if (!c) return new Set(demo[tabela]);
  const { data, error } = await c.from(tabela).select("item_slug"); erro(error);
  return new Set(data.map((r) => r.item_slug));
}
async function alternar(tabela, slug, ligado) {
  const c = await cliente();
  if (!c) { ligado ? demo[tabela].add(slug) : demo[tabela].delete(slug); return; }
  const s = await sessao();
  const q = ligado ? c.from(tabela).upsert({ user_id: s.id, item_slug: slug }) : c.from(tabela).delete().eq("item_slug", slug);
  const { error } = await q; erro(error);
}
export const favoritos = () => conjunto("favoritos");
export const feitos = () => conjunto("feitos");
export const marcarFavorito = (slug, v) => alternar("favoritos", slug, v);
export const marcarFeito = (slug, v) => alternar("feitos", slug, v);

export async function perfil() {
  const c = await cliente(); if (!c) return { ...demo.perfil };
  const { data } = await c.from("perfis").select("apelido,idade").maybeSingle(); return data ?? { apelido: "", idade: null };
}
export async function salvarPerfil(p) {
  const c = await cliente(); if (!c) { demo.perfil = { ...p }; return; }
  const s = await sessao();
  const { error } = await c.from("perfis").upsert({ user_id: s.id, apelido: p.apelido || null, idade: p.idade || null }); erro(error);
}

/* ---------- compra ---------- */
export async function comprar(plano, email) {
  if (DEMO) return { demo: true };
  const r = await fetch(`${CONFIG.SUPABASE_URL}/functions/v1/checkout`, {
    method: "POST", headers: { "Content-Type": "application/json", apikey: CONFIG.SUPABASE_ANON_KEY },
    body: JSON.stringify({ plano, email }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro ?? "Não deu certo agora. Tenta de novo em um minutinho.");
  return j; // { url }
}

/* ---------- utilidades de tela ---------- */
export const reais = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
export const HABILIDADES = { letras: "Letras", numeros: "Números", colorir: "Colorir", atencao: "Atenção", coordenacao: "Coordenação",
  logica: "Lógica", cores: "Cores", desenho: "Desenho", rotina: "Rotina", memoria: "Memória",
  movimento: "Movimento", emocoes: "Emoções", brincar: "Faz de conta" };
export const LOGO = `<svg width="44" height="25" viewBox="0 0 420 230" aria-hidden="true"><path d="M20 220 A190 190 0 0 1 400 220" fill="none" stroke="#E05C3D" stroke-width="40"/><path d="M68 220 A142 142 0 0 1 352 220" fill="none" stroke="#F2B705" stroke-width="40"/><path d="M116 220 A94 94 0 0 1 304 220" fill="none" stroke="#178C80" stroke-width="40"/></svg>`;
export const CADEADO = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
