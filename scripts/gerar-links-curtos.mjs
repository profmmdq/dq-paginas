// Gera uma página própria para cada link curto (site.dissecandoquestoes.com/<nome>), para o link mostrar
// título, descrição e imagem quando é colado no WhatsApp, no Instagram ou em outro aplicativo.
//
// Por quê: o link curto é resolvido pelo 404.html, com JavaScript. Quem monta a prévia (WhatsApp e afins) não
// executa JavaScript e recebia uma resposta 404 sem título de página, então o link saía só com o domínio.
// A página gerada aqui responde 200, carrega o título, a descrição e a imagem do DESTINO do link e faz o
// mesmo encaminhamento do 404.html (o destino continua sendo perguntado ao CRM na hora do clique).
//
// Uso:  node scripts/gerar-links-curtos.mjs            → busca os links no CRM e grava <nome>/index.html
//       node scripts/gerar-links-curtos.mjs --conferir → não grava; falha (exit 1) se algo estiver desatualizado
//
// A página gerada é o 404.html com as etiquetas de prévia no lugar do <title>. Mudou o 404.html, rode de novo.
// Só mexe em pasta cuja index.html tem a marca META_MARCA; nunca sobrescreve página ou seção do site. Link
// curto que deixou de existir no CRM tem a pasta removida. Link novo funciona antes de ter a pasta (pelo
// 404.html); só fica sem a prévia até este script rodar de novo.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RAIZ = process.cwd();
const SITE = "https://site.dissecandoquestoes.com/";
const CRM = "https://kqvwmmiguoqfuseabmtt.supabase.co/functions/v1/api-pagina-externa?action=links";
const META_MARCA = 'name="dq-link-curto"';
const NOME_VALIDO = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/; // a mesma regra do 404.html
const LEITOR = "WhatsApp/2.23.20.0"; // páginas de fora são lidas como o WhatsApp lê

const decodificar = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const escapar = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function etiqueta(html, atributo, nome) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    if (!new RegExp(`${atributo}=["']${nome}["']`, "i").test(tag)) continue;
    const m = tag.match(/content="([^"]*)"/i) || tag.match(/content='([^']*)'/i);
    if (m && m[1].trim()) return decodificar(m[1].trim());
  }
  return null;
}

function previaDe(html) {
  const titulo = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
  // A bio pode indicar um retrato quadrado sem trocar o card horizontal da página.
  const retrato = etiqueta(html, "name", "dq-imagem-link-curto");
  const lado = etiqueta(html, "name", "dq-lado-link-curto");
  return {
    titulo: etiqueta(html, "property", "og:title") || (titulo ? decodificar(titulo.replace(/\s+/g, " ").trim()) : null),
    descricao: etiqueta(html, "property", "og:description") || etiqueta(html, "name", "description"),
    imagem: retrato || etiqueta(html, "property", "og:image"),
    largura: retrato ? lado : etiqueta(html, "property", "og:image:width"),
    altura: retrato ? lado : etiqueta(html, "property", "og:image:height"),
  };
}

// Página do próprio site é lida do repositório, seguindo "página movida" até a página de verdade.
function htmlDoSite(endereco) {
  let caminho = endereco;
  for (let salto = 0; salto < 4; salto++) {
    const arquivo = join(RAIZ, ...caminho.split("/").filter(Boolean), "index.html");
    if (!existsSync(arquivo)) return null;
    const html = readFileSync(arquivo, "utf8");
    const m = html.match(/http-equiv=["']?refresh["']?[^>]*content=["']\s*\d+\s*;\s*url=([^"']+)/i);
    if (!m || !m[1].startsWith(SITE)) return html;
    caminho = m[1].slice(SITE.length).replace(/[?#].*$/, "");
  }
  return null;
}

async function htmlDeFora(url) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": LEITOR }, signal: AbortSignal.timeout(15000) });
    return r.ok ? await r.text() : null;
  } catch { return null; }
}

function pagina(base, nome, previa) {
  const linhas = [`<title>${escapar(previa.titulo || "Dissecando Questões")}</title>`];
  linhas.push(`<meta ${META_MARCA} content="${nome}">`);
  linhas.push("<!-- Página gerada por scripts/gerar-links-curtos.mjs a partir do 404.html. Não editar à mão. -->");
  if (previa.descricao) linhas.push(`<meta name="description" content="${escapar(previa.descricao)}">`);
  linhas.push('<meta property="og:type" content="website">');
  if (previa.titulo) linhas.push(`<meta property="og:title" content="${escapar(previa.titulo)}">`);
  if (previa.descricao) linhas.push(`<meta property="og:description" content="${escapar(previa.descricao)}">`);
  if (previa.imagem) {
    linhas.push(`<meta property="og:image" content="${escapar(previa.imagem)}">`);
    if (previa.largura && previa.altura) {
      linhas.push(`<meta property="og:image:width" content="${escapar(previa.largura)}">`);
      linhas.push(`<meta property="og:image:height" content="${escapar(previa.altura)}">`);
    }
    linhas.push('<meta name="twitter:card" content="summary_large_image">');
  }
  return base.replace(/<title>[^<]*<\/title>/i, () => linhas.join("\n"));
}

const ehGerada = (pasta) => {
  try { return readFileSync(join(pasta, "index.html"), "utf8").includes(META_MARCA); } catch { return false; }
};

const conferir = process.argv[2] === "--conferir";
const base = readFileSync(join(RAIZ, "404.html"), "utf8");
if (!/<title>[^<]*<\/title>/i.test(base)) throw new Error("404.html sem <title>: não há onde pôr as etiquetas.");

const resposta = await (await fetch(CRM, { signal: AbortSignal.timeout(30000) })).json();
if (!resposta || resposta.success !== true || typeof resposta.links !== "object" || resposta.links === null) {
  throw new Error("Resposta inesperada do CRM; nada foi alterado.");
}

const mudancas = [];
const avisos = [];
const nomes = Object.keys(resposta.links).filter((n) => NOME_VALIDO.test(n)).sort();
for (const nome of nomes) {
  const destino = String(resposta.links[nome]);
  if (!/^https:\/\//i.test(destino)) continue;
  const pasta = join(RAIZ, nome);
  if (existsSync(pasta) && !ehGerada(pasta)) {
    avisos.push(`${nome}: já existe uma pasta do site com esse nome; o link segue pelo 404.html, sem prévia.`);
    continue;
  }
  const html = destino.startsWith(SITE)
    ? htmlDoSite(destino.slice(SITE.length).replace(/[?#].*$/, ""))
    : await htmlDeFora(destino);
  if (html === null) avisos.push(`${nome}: não consegui ler o destino (${destino.replace(/[?#].*$/, "")}); prévia só com o nome do site.`);
  const previa = html === null ? {} : previaDe(html);
  if (html !== null && !previa.imagem) avisos.push(`${nome}: o destino não tem imagem de prévia (og:image).`);
  const novo = pagina(base, nome, previa);
  const arquivo = join(pasta, "index.html");
  // Compara sem olhar o fim de linha: no Windows o git pode entregar os arquivos com CRLF.
  const lf = (t) => t.replace(/\r\n/g, "\n");
  if (existsSync(arquivo) && lf(readFileSync(arquivo, "utf8")) === lf(novo)) continue;
  mudancas.push(`${existsSync(arquivo) ? "atualiza" : "cria"}  ${nome}/`);
  if (!conferir) { mkdirSync(pasta, { recursive: true }); writeFileSync(arquivo, novo); }
}

for (const nome of readdirSync(RAIZ)) {
  const pasta = join(RAIZ, nome);
  if (nomes.includes(nome) || nome.startsWith(".") || !statSync(pasta).isDirectory() || !ehGerada(pasta)) continue;
  mudancas.push(`remove  ${nome}/`);
  if (!conferir) rmSync(pasta, { recursive: true });
}

if (avisos.length) console.log("Avisos:\n  " + avisos.join("\n  ") + "\n");
console.log(mudancas.length ? mudancas.join("\n") : "Nenhuma mudança.");
console.log(`\n${nomes.length} links curtos no CRM; ${mudancas.length} ${conferir ? "pendência(s)" : "mudança(s)"}.`);
if (conferir && mudancas.length) process.exit(1);
