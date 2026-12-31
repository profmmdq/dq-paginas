@AGENTS.md

# DQ Páginas — entrada curta para Claude

- As regras operacionais estão em `AGENTS.md` (sessão única). O restante deste arquivo é o
  contexto do repositório: estrutura, moldes, contrato com o CRM e regras técnicas.
- Lembrete deste repo: push na `main` É deploy (GitHub Pages). Produção começa no merge, e a
  validação é por tela e diff; não há build.

---

# DQ Páginas de Captação

## Sobre
Landing pages e páginas de captação da Dissecando Questões (DQ), hospedadas em
site.dissecandoquestoes.com via GitHub Pages. Público: professores
estudando pra concursos de Instituto Federal (IF), TAE, Magistério
Superior e Perícia Criminal.

## Marca
- Cores e tipografia: as do design system do repo `dq-sistema` (`design/<vertical>/DESIGN.md` e
  `tokens.json`; a base de cada vertical está em `verticais/<vertical>/base/10_DESIGN-DA-VERTICAL.md`):
  laranja `#ff751f` para CTA com texto azul-noite,
  bege `#f1f3e6`, azul-noite `#131f2c`, azul autoridade `#0c3d64`, azul petróleo `#16495c`.
  Laranja nunca é cor de texto. O verde `#6EA27C` foi aposentado; verde só como cor funcional
  de status.
- **Tipografia de página**: a do `10_DESIGN-DA-VERTICAL.md` da vertical, uma família por página,
  nunca duas camadas:
  - **DQ IF**: Bricolage Grotesque (títulos) + Hanken Grotesk (corpo) + Geist Mono (rótulos).
  - **DQ Perícia**: Bricolage Grotesque condensada 800 em caixa alta (títulos) + Hanken Grotesk
    + Geist Mono.
  - **DQ Concursos Personalizado**: Fraunces 500 a 700 nos títulos (itálico na palavra que
    personaliza) + Figtree no texto e nas etiquetas (600, caixa alta espaçada).
  - Página nova nasce dos moldes `_TEMPLATE-*` e usa a família da vertical. Documento (e-book,
    PDF) usa Playfair Display e e-mail usa Georgia e Arial: não valem para página.
- Tom de voz: direto, técnico, motivador. A empresa, a marca e o método se chamam
  Dissecando Questões. "Dissecador de Questões" (e "Dissecadores de Questões") é a persona do
  Prof. Manoel e o nome do aluno e do seguidor, só em contexto de comunidade e de alunos; a
  empresa nunca é chamada assim. "RAQUeR" não se usa (`dq-sistema`, `nucleo/marca.md`, Nomes
  da marca).
- Nunca tom genérico de infoproduto — professor falando com professor

## Estrutura (v2 — seções)
URLs no formato **/{secao}/{pagina}/** (ex: `/grupo/noticias-dqif/`).
- **Seção** = primeiro nível da URL, criada na tela do CRM (botão "Seções"
  na aba Captação Externa). Seção é SÓ endereço — não herda comportamento.
  Acessar `/{secao}/` sozinho dá 404 (não criar index de seção).
- **Página** = pasta dentro da seção: `/{secao}/{pagina}/index.html`.
- Página de obrigado (quando o final é "obrigado"): subpasta própria
  `/{secao}/{pagina}/obrigado/index.html` com copy estática (convenção —
  o CRM redireciona pra ela; não há override).
- **Links curtos** (`/<nome>`, ex.: `/diagnostico-equipe`): cada um tem uma pasta de topo com
  `index.html` GERADA por `node scripts/gerar-links-curtos.mjs` (marca `<meta name="dq-link-curto">`).
  Ela existe só para o link mostrar título, descrição e imagem do destino no WhatsApp; o
  encaminhamento é o mesmo do `404.html`. Não editar à mão nem tratar como seção. Criou link
  curto no CRM ou mudou a prévia de um destino: rodar o script e subir por PR (o link novo já
  funciona antes disso, só sem a prévia).
- Slugs de topo RESERVADOS (não criar seção com esses nomes): `assets`,
  `iscas` (aposentada), `templates`.
- CSS é inline por página (dentro do `<style>` de cada `index.html`);
  `assets/css/style.css` está MORTO — nenhuma página o linka. Não reaproveitar
  nem re-linkar; cada página carrega o próprio estilo (ver os `_TEMPLATE-*`).
- Existe um `.nojekyll` na raiz (GitHub Pages serve os arquivos as-is;
  sem ele, pastas com prefixo `_` não publicam). Não remover.

## Templates (estrutura oficial — ponto de partida de toda página)

Toda página nova NASCE da cópia de um dos 3 moldes `_TEMPLATE-*` da raiz —
nunca montar do zero nem clonar uma página no ar. Escolha o molde pelo final
da página (o `tipo_final` cadastrado no CRM — o **Kit da Página** no card da
página já indica o template recomendado; em caso de dúvida, ele é a fonte):

- **`_TEMPLATE-CAPTACAO/` → Gate.** Libera o conteúdo na hora, na própria
  página (ex: `/brinde/ifs-por-disciplina/`). Contrato: `form.dq-lead-form`
  (`data-secao`/`data-slug` + `nome`/`whatsapp`/`email` + extras),
  `lead-capture.js`, `[data-dq-error]` e o gate `#dataZone` / `dq:unlock`.
- **`_TEMPLATE-CAPTACAO-REDIRECT/` → Redirect.** Após o cadastro leva pra
  outro lugar (Obrigado / Link externo / Brinde). Mesmo contrato do de
  captação, **sem** o gate — o CRM devolve `{redirect}` e o `lead-capture.js`
  navega sozinho.
- **`_TEMPLATE-VENDA/` → Venda.** LP com botão de compra, **sem formulário**.
  Contrato: botão `<a data-dq-checkout href="FALLBACK">`, `checkout-links.js`
  (`data-secao`/`data-slug`) e o push `InitiateCheckout` no clique.

Regras dos moldes:

- **O contrato vive em blocos `<!-- NÃO REMOVER -->`** — as linhas que ligam a
  página ao sistema (form/scripts/gate ou botão de checkout). Se uma sair, o
  cadastro/checkout para de funcionar e o erro é SILENCIOSO. Todo o resto
  (`<!-- EDITE À VONTADE -->` + placeholders `{{...}}`) é 100% visual e livre.
- **Cada molde traz um `README.txt` do lado** explicando, naquele template,
  o que é contrato e o que é livre. Leitura de 1 min antes de copiar.
- **`templates/formulario.html` NÃO é molde de página** — é o snippet canônico
  só do formulário (referência histórica citada pelo `lead-capture.js` e pelo
  Kit da Página do CRM). Página nova nasce SEMPRE de um `_TEMPLATE-*`. O shape
  do snippet diverge do dos moldes (sem `[data-dq-error]`, placeholders
  `TROCAR-PELA-SECAO` vs `{{SECAO}}`); a convergência é backlog pareado com o
  gerador do Kit no dq-crm — não consolidar os dois por conta própria.
- **Venda = Path A é o padrão.** O molde de venda roteia o checkout via
  `data-dq-checkout` + `/assets/js/checkout-links.js`: o `href` é um fallback
  PRONTO (fail-open, ainda leva os UTMs) e o CRM roteia por campanha quando há
  config de checkout cadastrada. A LP de referência em Path A é
  `lps/mentoria-dossie-dqif` (com config de checkout no CRM). Página que ganhar
  CTA de venda recebe `data-dq-checkout` + `checkout-links.js` E a config de
  checkout cadastrada no CRM (passo pareado).
- Passo a passo não-técnico da designer: **`MANUAL-DESIGNER.md`** na raiz.

## CTAs de WhatsApp (D3 — regra dura)
O SISTEMA NUNCA MONTA LINK DE WHATSAPP. Links de WhatsApp/grupo dentro do
CONTEÚDO da página são apresentação: a designer cola o link traqueado
pronto (ex: app.wa.link, sndflw.com) direto no HTML. O final pós-cadastro
"Link externo" também recebe um link PRONTO, colado na tela do CRM.
Link de conversa no WhatsApp é sempre wa.link (decisão do Manoel em 31/12/2026);
o da consultora de IF é https://wa.link/dq-consultor. Nunca wa.me nem número direto.

## Regras técnicas
- HTML/CSS puro, mobile-first, sem frameworks pesados
- Sempre incluir meta tags Open Graph (título, descrição, imagem) pra
  preview bom quando o link for compartilhado no Instagram/WhatsApp
- Anúncios Meta apontam DIRETO pra página com UTMs na URL (padrão template
  Meta) — o lead-capture.js repassa os 5 utm_* automaticamente no submit.
  Não codificar página/canal/pessoa dentro de UTM: isso vem do cadastro
  da página no CRM (tags automáticas).

## Formulário de captação integrado ao CRM

Toda página com formulário usa o módulo de páginas externas do CRM DQ.

### Fluxo (designer + Claude Code) — 5 passos
1. **Garantir a seção**: na tela do CRM (Páginas / UTMs → aba "Captação
   Externa" → botão **Seções**), confira se a seção existe; crie se não.
2. **Criar a automação no UnniChat** (se a página aciona automação):
   duplicar a automação-modelo de LP e configurar a tag da página no bloco
   **"Listagem de tags"** (a tag vive DENTRO da automação, não no site nem
   no CRM). Copiar o link de acionamento (`https://unnichat.com.br/a/start/...`).
3. **Cadastrar a página na tela do CRM**: seção + slug, **final pós-cadastro**
   (Conteúdo / Link externo / Obrigado / Brinde), **campos extras** (se o form
   tiver campos além de nome/whatsapp/email — ex: instituto), campanha
   opcional, link de acionamento UnniChat. O campo "Tag UnniChat" ali é só
   registro. A tela governa APENAS comportamento — nenhum texto de
   apresentação vive no CRM. Ao salvar, o card da página ganha o **Kit da
   Página** (botão Kit): URL final, template recomendado, snippet do form com
   `data-secao`/`data-slug` e campos extras já preenchidos, snippet de
   checkout (quando houver), tags automáticas e checklist de publicação.
4. **Pedir o layout ao Claude Code informando seção + slug** — antes, abrir o
   **Kit da Página** no CRM (card da página → botão Kit) e copiar o snippet
   pronto do formulário; colar o Kit no pedido elimina erro de contrato.
   Seção e slug são os nomes das pastas (`/{secao}/{slug}/index.html`). O layout parte da CÓPIA de
   um dos moldes `_TEMPLATE-*` da raiz: `_TEMPLATE-CAPTACAO/` (gate — libera
   conteúdo na hora), `_TEMPLATE-CAPTACAO-REDIRECT/` (Obrigado / Link externo /
   Brinde) ou `_TEMPLATE-VENDA/` (LP com botão de compra). Os moldes de captação
   já trazem o `form.dq-lead-form` (`data-secao` + `data-slug` + campos
   `nome`/`whatsapp`/`email` + extras) e o `/assets/js/lead-capture.js` nos
   blocos `NÃO REMOVER`; o de venda traz o botão `data-dq-checkout` e o
   `/assets/js/checkout-links.js`. Passo a passo da designer: `MANUAL-DESIGNER.md`.
5. **Push na main** = deploy (GitHub Pages). Validar usando a URL final e o
   checklist de publicação do Kit da Página.

### A designer é dona de 100% da copy
Todo texto que o lead vê (títulos, subtítulos, bullets, texto do botão,
OG tags, CTAs de conteúdo e a página de obrigado) é ESTÁTICO no HTML —
o HTML é a fonte única de apresentação. Alterar copy = editar o HTML e
pushar. O CRM não tem campos de texto para páginas externas.

### Como funciona (não mexer sem necessidade)
- `lead-capture.js` (v3) só intercepta o submit de `form.dq-lead-form`
  com `data-secao` + `data-slug`: envia nome/whatsapp/email + campos
  extras + UTMs da URL pro CRM. A resposta decide o final:
  - **Conteúdo**: `{unlock:true}` → o script dispara o evento `dq:unlock`
    no `document` (a página escuta e revela o conteúdo — ex: /brinde/ifs-por-disciplina/)
    e revela elementos `[data-dq-gate]` automaticamente.
  - **Link externo / Obrigado / Brinde**: `{redirect}` → navegação.
  - Página desativada no CRM → mensagem amigável no próprio formulário.
- **Máscara de WhatsApp (v3.1)**: o `lead-capture.js` mascara ao vivo e
  normaliza qualquer `form.dq-lead-form input[name="whatsapp"]` — insere o
  `9` do celular SÓ quando falta, preserva fixo (10 díg.) e o DDD 55, corta
  `+55` e zero de tronco. O payload envia dígitos nacionais normalizados
  (11/10), não o texto cru. Desligar num campo: `data-dq-no-mask`. Cada
  página NÃO precisa de máscara própria (não duplicar; ver histórico do radar).
- **Campos extras** viram valor no lead + tag automática no CRM
  (ex: `instituto-ifba-ba`). O lead também ganha sempre as tags
  `pagina-{secao}-{slug}` e `campanha-{slug}` (se houver campanha).
- **A tag do UnniChat NÃO existe no HTML nem no payload** — o CRM faz
  POST no link de acionamento da automação e a tag é aplicada dentro
  dela. Nunca colocar tag, link de acionamento ou segredo no repo.
- Editar final/campos/campanha/automação = tela do CRM; editar copy = HTML.
- Página de referência (gate de conteúdo + campo extra): `/brinde/ifs-por-disciplina/`.
