// Confere que toda página publicada do site carrega o rastreamento comum (assets/js/dq-cookies.js).
//
// Uso:  node scripts/conferir-rastreio.mjs            → falha (exit 1) se alguma página ativa estiver sem
//       node scripts/conferir-rastreio.mjs --lista    → imprime o inventário (ativa, redirecionamento, modelo)
//       node scripts/conferir-rastreio.mjs --instalar → acrescenta o script nas páginas ativas e nos modelos
//
// Página ativa = qualquer .html publicado que não seja só um redirecionamento.
// Roda no GitHub Actions a cada PR e a cada push na main (.github/workflows/conferir-rastreio.yml).
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const RAIZ = process.cwd();
const TAG = '<script src="/assets/js/dq-cookies.js"></script>';
const COMENTARIO = "<!-- Rastreamento comum do DQ (cookies, sessão de UTM, preferências). NÃO REMOVER -->";
const IGNORAR = new Set([".git", ".github", "node_modules", "assets", "scripts", "templates"]); // templates/ guarda trechos, não páginas

function listar(dir, saida = []) {
  for (const nome of readdirSync(dir)) {
    if (IGNORAR.has(nome)) continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) listar(caminho, saida);
    else if (nome.endsWith(".html")) saida.push(caminho);
  }
  return saida;
}

function classificar(arquivo, html) {
  const rel = relative(RAIZ, arquivo).split(sep).join("/");
  if (rel.startsWith("_TEMPLATE-")) return "modelo";
  // Redirecionamento: meta refresh, ou página sem conteúdo visível que só troca de endereço.
  if (/<meta[^>]+http-equiv=["']?refresh/i.test(html)) return "redirecionamento";
  const corpo = (html.split(/<body[^>]*>/i)[1] || "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, "").trim();
  if (corpo.length < 80 && /location\.(replace|href)\s*[=(]/.test(html)) return "redirecionamento";
  return "ativa";
}

const modo = process.argv[2] || "";
const linhas = [];
const faltando = [];
for (const arquivo of listar(RAIZ).sort()) {
  let html = readFileSync(arquivo, "utf8");
  const rel = relative(RAIZ, arquivo).split(sep).join("/");
  const tipo = classificar(arquivo, html);
  let tem = html.includes("assets/js/dq-cookies.js");
  if (!tem && tipo !== "redirecionamento" && modo === "--instalar") {
    const i = html.search(/<\/head>/i);
    if (i >= 0) {
      const nl = html.includes("\r\n") ? "\r\n" : "\n";
      html = html.slice(0, i) + "  " + COMENTARIO + nl + "  " + TAG + nl + html.slice(i);
      writeFileSync(arquivo, html);
      tem = true;
    }
  }
  linhas.push(`${tipo.padEnd(16)} ${tem ? "com rastreio" : "SEM rastreio"}  ${rel}`);
  if (!tem && tipo !== "redirecionamento") faltando.push(rel);
}

if (modo === "--lista" || modo === "--instalar") console.log(linhas.join("\n"));
const total = (t) => linhas.filter((l) => l.startsWith(t)).length;
console.log(`\n${linhas.length} páginas: ${total("ativa")} ativas, ${total("redirecionamento")} redirecionamentos, ${total("modelo")} modelos.`);
if (faltando.length) {
  console.error(`\nFALTA o rastreamento comum em ${faltando.length} página(s):\n  ` + faltando.join("\n  "));
  console.error(`\nAcrescente antes de </head>:\n  ${TAG}\nou rode: node scripts/conferir-rastreio.mjs --instalar`);
  process.exit(1);
}
console.log("Todas as páginas ativas e os modelos carregam o rastreamento comum.");
