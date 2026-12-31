// Testa a origem de quem chega por endereço antigo (redir_de), com os arquivos reais de assets/js.
// Nenhuma chamada sai para a rede: navegador, cookies e fetch são de mentira.
//
// Uso:  node --test scripts/origem-endereco-antigo.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const fonte = (nome) => readFileSync(new URL(`../assets/js/${nome}`, import.meta.url), "utf8");
const ANTIGO = "redir_de=crm%2Fdossie%2Fpadrao";
const ORIGEM = { utm_source: "redirecionamento", utm_medium: "endereco-antigo", utm_content: "crm/dossie/padrao" };

// Abre uma página falsa com o dq-cookies.js, como no <head>.
function abrir(busca, cookies = {}, guardado = {}) {
  const pote = new Map(Object.entries(cookies));
  const armazem = new Map(Object.entries(guardado));
  const envios = [];
  const ouvintes = {};
  const location = new URL(`https://site.dissecandoquestoes.com/lps/mentoria-dossie-dqif/${busca}#investimento`);
  const botao = {
    tagName: "A", href: "https://checkout.dissecandoquestoes.com.br/pl/original",
    setAttribute(nome, valor) { this[nome] = valor; }, getAttribute(nome) { return this[nome]; },
  };
  const document = {
    referrer: "", head: { appendChild() {} }, documentElement: { classList: { add() {} } }, body: null,
    get cookie() { return [...pote].map(([k, v]) => `${k}=${v}`).join("; "); },
    set cookie(texto) {
      const [nome, valor] = texto.split(";")[0].split("=");
      if (/max-age=0/.test(texto)) pote.delete(nome); else pote.set(nome, valor);
    },
    addEventListener(tipo, f) { (ouvintes[tipo] ||= []).push(f); },
    querySelector: () => null,
    querySelectorAll: (s) => (s === "[data-dq-checkout]" ? [botao] : []),
    createElement: () => ({ setAttribute() {}, style: {}, classList: { add() {}, remove() {} } }),
    currentScript: { src: "", getAttribute: (n) => ({ "data-secao": "lps", "data-slug": "mentoria-dossie-dqif" })[n] },
  };
  const window = {
    location, document, crypto: globalThis.crypto, navigator: { userAgent: "teste" },
    history: { state: null, replaceState(_e, _t, url) { location.href = new URL(url, location).href; } },
    localStorage: {
      getItem: (k) => armazem.get(k) ?? null, setItem: (k, v) => armazem.set(k, v), removeItem: (k) => armazem.delete(k),
    },
    sessionStorage: { getItem: () => null, setItem() {} },
    addEventListener() {}, dispatchEvent() {},
    fetch(url, opcoes) {
      envios.push({ url: String(url), corpo: opcoes?.body ? JSON.parse(opcoes.body) : null });
      const json = { success: true, default_url: "https://checkout.dissecandoquestoes.com.br/pl/do-crm" };
      return Promise.resolve({ ok: true, status: 200, json: async () => json, clone() { return this; } });
    },
  };
  const contexto = vm.createContext(Object.assign(window, {
    window, URL, URLSearchParams, Event, AbortController, setTimeout, clearTimeout, console,
  }));
  const rodar = (nome) => vm.runInContext(fonte(nome), contexto);
  rodar("dq-cookies.js");
  return { window, location, envios, ouvintes, botao, armazem, pote, rodar };
}

const utms = (params) => Object.fromEntries(
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].filter((k) => params.get(k)).map((k) => [k, params.get(k)]));
const visita = (p) => p.envios.find((e) => e.url.endsWith("/api-captura-utm"));

test("regra pura: só deriva com redir_de e sem origem própria", () => {
  const f = abrir("").window.dqCookies.comOrigemDeEnderecoAntigo;
  assert.deepEqual(utms(new URLSearchParams(f(`?${ANTIGO}`))), ORIGEM);
  assert.equal(new URLSearchParams(f(`?${ANTIGO}&p=1`)).get("p"), "1");
  for (const igual of [
    "", "?p=1", "?redir_de=", `?utm_source=facebook&utm_medium=cpc&${ANTIGO}`,
    `?fbclid=abc&${ANTIGO}`, `?gclid=abc&${ANTIGO}`,
  ]) assert.equal(f(igual), igual);
  // Campanha que já veio no endereço é mantida; nenhuma é inventada.
  assert.equal(utms(new URLSearchParams(f(`?utm_campaign=x&${ANTIGO}`))).utm_campaign, "x");
});

test("com redir_de e sem UTM: a mesma origem na visita, no cadastro e no checkout", async () => {
  const p = abrir(`?${ANTIGO}`);
  const { corpo } = visita(p);
  assert.deepEqual({ utm_source: corpo.utm_source, utm_medium: corpo.utm_medium, utm_content: corpo.utm_content }, ORIGEM);
  assert.equal(corpo.utm_campaign, null);
  assert.equal(p.location.hash, "#investimento");
  assert.equal(p.window.dqCookies.origem().utm_source, "redirecionamento");

  p.rodar("checkout-links.js");
  await new Promise((r) => setTimeout(r, 5));
  assert.match(p.botao.href, /\/pl\/do-crm\?/);
  assert.deepEqual(utms(new URL(p.botao.href).searchParams), ORIGEM);

  p.rodar("lead-capture.js");
  const campo = (value) => ({ value });
  const form = {
    classList: { contains: (c) => c === "dq-lead-form" },
    getAttribute: (n) => ({ "data-secao": "lps", "data-slug": "teste" })[n],
    elements: Object.assign([], { nome: campo("Pessoa Teste"), whatsapp: campo("11999990000") }),
    querySelector: (s) => (s === "[data-dq-error]" ? { classList: { add() {}, remove() {} }, hasAttribute: () => false } : null),
  };
  p.ouvintes.submit[0]({ target: form, preventDefault() {} });
  const cadastro = p.envios.find((e) => e.corpo?.action === "submit").corpo;
  for (const k in ORIGEM) assert.equal(cadastro[k], ORIGEM[k]);
  assert.equal(cadastro.utm_session_id, p.pote.get("dq_utm_session"));
});

test("com redir_de e com UTM própria: nada muda", () => {
  const busca = `?utm_source=facebook&utm_medium=cpc&utm_content=ad1&${ANTIGO}`;
  const p = abrir(busca);
  assert.equal(p.location.search, busca);
  assert.equal(visita(p).corpo.utm_source, "facebook");
  assert.equal(visita(p).corpo.utm_content, "ad1");
});

test("sem redir_de: nada muda e visita sem origem não é registrada", () => {
  const p = abrir("?p=1");
  assert.equal(p.location.search, "?p=1");
  assert.equal(visita(p), undefined);
});

test("com fbclid ou gclid: o clique de anúncio não vira endereço antigo", () => {
  for (const clique of ["fbclid", "gclid"]) {
    const p = abrir(`?${clique}=abc&${ANTIGO}`);
    assert.equal(p.location.search, `?${clique}=abc&${ANTIGO}`);
  }
});

test("sessão já aberta com origem de anúncio: a origem continua a do anúncio", () => {
  const p = abrir(`?${ANTIGO}`, { dq_utm_session: "s1" },
    { dq_utm_origem: JSON.stringify({ s: "s1", utm_source: "facebook", utm_medium: "cpc" }) });
  assert.equal(p.location.search, `?${ANTIGO}`);
  assert.equal(visita(p).corpo.utm_source, null); // continuidade da sessão
  assert.equal(p.window.dqCookies.origem().utm_source, "facebook");
});

test("rastreamento desativado pelo visitante: nada é derivado nem registrado", () => {
  const p = abrir(`?${ANTIGO}`, { dq_cookies: "recusado" });
  assert.equal(p.location.search, `?${ANTIGO}`);
  assert.equal(visita(p), undefined);
});
