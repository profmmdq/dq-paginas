// Inventário das páginas do site: o que está no ar e o que só leva para outro endereço.
//
// Uso:  node scripts/inventario.mjs            → imprime o inventário em JSON
//       node scripts/inventario.mjs --resumo   → imprime uma linha por endereço, para conferir a olho
//
// O workflow .github/workflows/inventario-paginas.yml grava o JSON como paginas.json na branch `dados-links`
// a cada mudança na main. A tela "Páginas e Links" do CRM lê esse arquivo para mostrar as páginas no ar e
// os redirecionamentos, sem ninguém precisar repetir no CRM o que já está decidido aqui.
//
// A classificação é a mesma de scripts/conferir-rastreio.mjs: página ativa é qualquer index.html publicado
// que não seja só um redirecionamento.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const RAIZ = process.cwd();
const SITE = "https://site.dissecandoquestoes.com/";
const IGNORAR = new Set([".git", ".github", "node_modules", "assets", "scripts", "templates"]);

function pastasComPagina(dir, saida = []) {
  for (const nome of readdirSync(dir)) {
    if (IGNORAR.has(nome) || nome.startsWith("_TEMPLATE-")) continue;
    const caminho = join(dir, nome);
    if (!statSync(caminho).isDirectory()) continue;
    try {
      // Página de link curto (scripts/gerar-links-curtos.mjs) não é página do site: o CRM já lista os links.
      const pagina = join(caminho, "index.html");
      if (statSync(pagina).isFile() && !readFileSync(pagina, "utf8").includes('name="dq-link-curto"')) saida.push(caminho);
    } catch { /* pasta sem página */ }
    pastasComPagina(caminho, saida);
  }
  return saida;
}

function ehRedirecionamento(html) {
  if (/<meta[^>]+http-equiv=["']?refresh/i.test(html)) return true;
  const corpo = (html.split(/<body[^>]*>/i)[1] || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, "").trim();
  return corpo.length < 80 && /location\.(replace|href)\s*[=(]/.test(html);
}

// Destino sem os parâmetros: endereço do próprio site vira "secao/pagina"; de fora fica completo.
function destinoDe(html) {
  const m = html.match(/http-equiv=["']?refresh["']?[^>]*content=["']\s*\d+\s*;\s*url=([^"']+)/i)
    || html.match(/var\s+base\s*=\s*["']([^"']+)["']/)
    || html.match(/location\.(?:replace|href)\s*[=(]\s*["']([^"']+)["']/);
  if (!m) return null;
  const limpo = m[1].replace(/[?#].*$/, "");
  return limpo.startsWith(SITE) ? limpo.slice(SITE.length).replace(/\/+$/, "") : limpo;
}

function titulo(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!m) return null;
  return m[1].replace(/\s+/g, " ").trim()
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ") || null;
}

function checkouts(html) {
  const achados = html.match(/https:\/\/checkout\.dissecandoquestoes\.com(?:\.br)?\/[^"'\s<>?#]+/g) || [];
  return [...new Set(achados)].sort();
}

const paginas = pastasComPagina(RAIZ).map((pasta) => {
  const endereco = relative(RAIZ, pasta).split(sep).join("/");
  const html = readFileSync(join(pasta, "index.html"), "utf8");
  if (ehRedirecionamento(html)) {
    const desde = (html.match(/desativada em (\d{2}\/\d{2}\/\d{4})/i) || [])[1] || null;
    return { endereco, tipo: "redirecionamento", destino: destinoDe(html), desde };
  }
  return {
    endereco,
    tipo: "ativa",
    titulo: titulo(html),
    // Formulário de cadastro governado pelo CRM: o envio só é aceito se a página estiver ativa lá.
    formulario: /lead-capture\.js|api-pagina-externa/.test(html),
    checkout: checkouts(html),
  };
}).sort((a, b) => a.endereco.localeCompare(b.endereco));

if (process.argv[2] === "--resumo") {
  for (const p of paginas) {
    console.log(p.tipo === "ativa" ? `no ar   ${p.endereco}` : `leva    ${p.endereco} -> ${p.destino ?? "?"}`);
  }
  const ativas = paginas.filter((p) => p.tipo === "ativa").length;
  console.log(`\n${paginas.length} endereços: ${ativas} no ar, ${paginas.length - ativas} redirecionamentos.`);
} else {
  const semDestino = paginas.filter((p) => p.tipo === "redirecionamento" && !p.destino);
  if (semDestino.length) {
    console.error("Redirecionamento sem destino reconhecido: " + semDestino.map((p) => p.endereco).join(", "));
    process.exit(1);
  }
  console.log(JSON.stringify({
    gerado_em: new Date().toISOString(),
    commit: process.env.GITHUB_SHA ? process.env.GITHUB_SHA.slice(0, 7) : null,
    paginas,
  }, null, 1));
}
