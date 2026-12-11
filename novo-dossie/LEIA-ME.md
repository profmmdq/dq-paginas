# LEIA-ME · Página de captura · Live de lançamento do Novo Dossiê IF

Para a Ágatha replicar na estrutura do site (`site.dissecandoquestoes.com/captacao/...`), no mesmo esquema do Aulão SEEDF.

## O que tem na pasta

- `index.html`: página inteira, CSS e JS dentro do arquivo, sem CDN e sem fonte externa.
- `assets/`: `manoel-polo-recorte.webp` (topo), `manoel-polo-bio.webp` (moldura da bio), `logo-dissecador.webp`.
- `COPY.md`: toda a copy, na ordem das dobras.
- `screenshots/`: dobra e página inteira em 390 e 1440 px.

## Configurações (igual ao SEEDF)

1. Formulário `<form id="form-inscricao">`, campos `nome`, `email`, `telefone` (máscara `(11) 99999-9999`, sem o +55). Hoje ele só confere os dados e mostra o aviso de prévia.
2. Ligar o envio no fim do `<script>` (trocar `aviso.hidden=false;`) para o webhook de captação no Unnichat da conexão **Consultor de Carreira - Dissecador de Questões**, com as tags `lead-novo-dossie-if-cadastrado` e `captacao-dezembro`, CRM e Supabase como no SEEDF.
3. Depois do envio, redirecionar para a página de obrigado com o link do grupo (SendFlow).
4. No SendFlow, o webhook de entrada no grupo aplica `lead-novo-dossie-if-entrou-grupo`. Essa tag decide se a pessoa recebe só as boas-vindas ou o convite pro grupo.
5. Apagar a `<div class="aviso">` depois de ligar.

## Pendências

1. Links de Política de Privacidade e Termos de Uso (hoje `#`).
2. Instagram do selo: `@if.dissecadordequestoes` (confirmar).

_FPI_
