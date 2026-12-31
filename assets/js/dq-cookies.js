/* DQ — rastreamento comum das páginas (v3): preferências de cookies, cookie do lead e sessão de UTM
 *
 * Compartilhado com as páginas públicas do CRM pelos cookies `dq_cookies` e `dq_aviso`
 * no domínio .dissecandoquestoes.com.
 *
 * Modelo: o rastreamento próprio (cookie do lead `dq_lead_id` e eventos de visita) funciona
 * desde o primeiro acesso e pode ser DESATIVADO por escolha expressa do visitante.
 *   - O silêncio não grava preferência: `dq_cookies` só existe depois de uma escolha.
 *   - Fechar a barra grava só `dq_aviso=1`, para o aviso não reaparecer.
 *   - `dq_cookies=recusado` (inclusive de antes desta versão) continua valendo.
 *
 * O aviso é uma barra compacta no rodapé: sem modal, sem escurecer a página, sem bloqueio.
 * Os detalhes e o controle ficam na página de privacidade, em qualquer elemento com
 * [data-dq-cookies-controle].
 *
 * Sessão de UTM (`dq_utm_session`, 1 dia, mesmo domínio): a visita que chega com UTM ou fbclid abre
 * a sessão e é registrada no CRM com a página específica (caminho completo). As páginas seguintes da mesma
 * sessão, no site ou no CRM, também são registradas, mesmo sem UTM na URL; o CRM só aceita essa
 * continuidade de sessão que já tem origem registrada. Visita sem origem de campanha não é
 * registrada, e nenhuma origem é fabricada (a única derivada é a do endereço antigo, abaixo).
 *
 * Endereço antigo (`redir_de`): todo redirecionamento de página que saiu do ar, deste site ou do app do CRM,
 * acrescenta redir_de=<endereço antigo> ao destino. Quando a visita chega assim, sem origem nenhuma (sem
 * utm_source, fbclid ou gclid no endereço e sem sessão aberta), ela passa a valer como
 * utm_source=redirecionamento, utm_medium=endereco-antigo e utm_content=<endereço antigo>. A regra vive só
 * aqui (comOrigemDeEnderecoAntigo): as UTMs entram no endereço da página antes de os outros scripts lerem,
 * e por isso chegam iguais à visita, ao cadastro e ao checkout. Teste: scripts/origem-endereco-antigo.test.mjs.
 *
 * Origem no checkout: a última UTM com que a visita chegou nesta sessão fica guardada neste navegador
 * (`dq_utm_origem`, presa à sessão de UTM e com a mesma duração). Quando a pessoa clica num link de
 * checkout que não tem UTM, por ter navegado até a página de venda sem parâmetros, o link recebe essa
 * origem. Link que já tem UTM própria fica como está, e sem sessão nada é acrescentado.
 *
 * Cadastros: todo cadastro ou identificação que a página envia ao CRM (qualquer função api-*, menos as de
 * registro de visita e de evento) leva a sessão de UTM e, na volta, grava o cookie do lead. Não há lista de
 * funções de cadastro para manter: formulário ou função nova já nasce coberto.
 *
 * Google Tag Manager: este arquivo também carrega o contêiner do GTM (Pixel da Meta, GA4 e a cópia
 * de servidor dos eventos pelo CRM) em toda página, a não ser que a página já o traga no HTML ou o
 * visitante tenha desativado o rastreamento. Página nova não precisa colar o trecho do GTM.
 *
 * TODA página publicada carrega este arquivo (scripts/conferir-rastreio.mjs confere a cada PR).
 *
 * Uso nas páginas: window.dqCookies.permitido() | leadId() | gravarLead(id) | pagina() | sessaoUtm() | origem()
 */
(function () {
  "use strict";
  if (window.dqCookies) return;

  var VALIDADE = 60 * 60 * 24 * 180; // 180 dias
  var VALIDADE_LEAD = 60 * 60 * 24 * 30; // 30 dias
  var POLITICA = "/politica-de-privacidade/#cookies";
  var API_UTM = "https://kqvwmmiguoqfuseabmtt.supabase.co/functions/v1/api-captura-utm";
  var GTM_ID = "GTM-W5TCMGSW";
  var CHAVE_ORIGEM = "dq_utm_origem";
  var CAMPOS_UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

  function dominio() {
    return window.location.hostname.indexOf("dissecandoquestoes.com") !== -1
      ? "; domain=.dissecandoquestoes.com"
      : "";
  }

  function ler(nome) {
    var m = document.cookie.match(new RegExp("(?:^|;\\s*)" + nome + "=([^;]+)"));
    return m ? m[1] : null;
  }

  // Escolha expressa do visitante; null quando ele nunca escolheu.
  function preferencia() {
    var v = ler("dq_cookies");
    return v === "aceito" || v === "recusado" ? v : null;
  }

  // O rastreamento próprio vale até o visitante desativar.
  function permitido() {
    return preferencia() !== "recusado";
  }

  function definir(p) {
    if (p !== "aceito" && p !== "recusado") return;
    document.cookie = "dq_cookies=" + p + "; path=/; max-age=" + VALIDADE + "; SameSite=Lax" + dominio();
    if (p === "recusado") {
      document.cookie = "dq_lead_id=; path=/; max-age=0; SameSite=Lax" + dominio();
      document.cookie = "dq_lead_id=; path=/; max-age=0; SameSite=Lax";
      document.cookie = "dq_utm_session=; path=/; max-age=0; SameSite=Lax" + dominio();
      document.cookie = "dq_utm_session=; path=/; max-age=0; SameSite=Lax";
      try { window.localStorage.removeItem(CHAVE_ORIGEM); } catch (e) { /* no-op */ }
    }
    try {
      window.dispatchEvent(new Event("dq:cookies"));
    } catch (e) { /* no-op */ }
  }

  function leadId() {
    return permitido() ? ler("dq_lead_id") : null;
  }

  function gravarLead(id) {
    if (!id || !permitido()) return false;
    document.cookie = "dq_lead_id=" + id + "; path=/; max-age=" + VALIDADE_LEAD + "; SameSite=Lax" + dominio();
    return true;
  }

  // Página específica: o caminho completo normalizado, sem domínio, parâmetros, barra final nem
  // index.html (ex.: "lps/dossie", "aula/webinar/sala-de-espera"). Cada etapa tem a sua página.
  function pagina() {
    var partes = window.location.pathname.split("/").filter(function (p) {
      return p && p !== "index.html";
    });
    return partes.length ? partes.join("/") : "/"; // a página inicial é "/"
  }

  // ---- chegada por endereço antigo ----
  // Função pura: recebe a parte de parâmetros do endereço ("?a=1&b=2") e devolve a mesma, com a origem do
  // endereço antigo quando há redir_de e não há origem própria. Nos outros casos devolve o texto recebido.
  function comOrigemDeEnderecoAntigo(busca) {
    var q = new URLSearchParams(busca || "");
    var antigo = (q.get("redir_de") || "").trim();
    if (!antigo || q.get("utm_source") || q.get("fbclid") || q.get("gclid")) return busca;
    q.set("utm_source", "redirecionamento");
    q.set("utm_medium", "endereco-antigo");
    q.set("utm_content", antigo.slice(0, 300));
    return "?" + q.toString();
  }

  // Sessão aberta já tem origem (anúncio, grupo, bio): passar por um endereço antigo não a substitui.
  function aplicarOrigemDeEnderecoAntigo() {
    try {
      if (!permitido() || ler("dq_utm_session")) return;
      var busca = window.location.search;
      var nova = comOrigemDeEnderecoAntigo(busca);
      if (nova === busca) return;
      window.history.replaceState(window.history.state, "", window.location.pathname + nova + window.location.hash);
    } catch (e) { /* a página segue com o endereço como chegou */ }
  }

  // ---- sessão de UTM ----
  function sessaoUtm() {
    return permitido() ? ler("dq_utm_session") : null;
  }

  function registrarSessaoUtm() {
    try {
      if (!permitido()) return;
      var pag = pagina();
      if (!pag) return;
      var q = new URLSearchParams(window.location.search);
      var dados = {
        utm_source: q.get("utm_source"), utm_medium: q.get("utm_medium"), utm_campaign: q.get("utm_campaign"),
        utm_content: q.get("utm_content"), utm_term: q.get("utm_term"), fbclid: q.get("fbclid")
      };
      var temUtm = dados.utm_source || dados.utm_medium || dados.utm_campaign || dados.utm_content || dados.utm_term || dados.fbclid;
      var sessao = ler("dq_utm_session");
      // Sem UTM e sem sessão aberta: não há o que continuar.
      if (!temUtm && !sessao) return;
      if (!sessao) {
        sessao = (window.crypto && window.crypto.randomUUID)
          ? window.crypto.randomUUID()
          : "s-" + Date.now() + "-" + Math.random().toString(16).slice(2);
        document.cookie = "dq_utm_session=" + sessao + "; path=/; max-age=86400; SameSite=Lax" + dominio();
      }
      guardarOrigem(sessao, dados);
      dados.session_id = sessao;
      dados.lead_id = leadId();
      dados.pagina = pag;
      dados.url_completa = window.location.href;
      dados.referrer = document.referrer || null;
      dados.user_agent = navigator.userAgent;
      fetch(API_UTM, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
        keepalive: true
      }).catch(function () {});
    } catch (e) { /* rastreamento nunca quebra a página */ }
  }

  // ---- origem da sessão no checkout ----
  // Guarda a última UTM com que a visita chegou nesta sessão. Fica presa ao identificador da
  // sessão: quando a sessão acaba, a origem guardada deixa de valer.
  function guardarOrigem(sessao, dados) {
    try {
      if (!dados.utm_source) return;
      var o = { s: sessao };
      var campos = CAMPOS_UTM.concat(["fbclid"]);
      for (var i = 0; i < campos.length; i++) {
        if (dados[campos[i]]) o[campos[i]] = String(dados[campos[i]]).slice(0, 300);
      }
      window.localStorage.setItem(CHAVE_ORIGEM, JSON.stringify(o));
    } catch (e) { /* sem armazenamento, o link segue como está */ }
  }

  function origem() {
    try {
      var sessao = sessaoUtm();
      if (!sessao) return null;
      var o = JSON.parse(window.localStorage.getItem(CHAVE_ORIGEM) || "null");
      return o && o.s === sessao && o.utm_source ? o : null;
    } catch (e) {
      return null;
    }
  }

  // No clique em link de checkout sem UTM, acrescenta a origem da sessão. Vale para qualquer página,
  // inclusive as novas, sem depender de marcação no HTML. Link com UTM própria não é alterado.
  function levarOrigemAoCheckout(ev) {
    try {
      var alvo = ev.target;
      var a = alvo && alvo.closest ? alvo.closest("a[href]") : null;
      if (!a || !/^checkout\.dissecandoquestoes\.com(\.br)?$/i.test(a.hostname || "")) return;
      var o = origem();
      if (!o) return;
      var url = new URL(a.href);
      var i;
      for (i = 0; i < CAMPOS_UTM.length; i++) {
        if (url.searchParams.get(CAMPOS_UTM[i])) return;
      }
      for (i = 0; i < CAMPOS_UTM.length; i++) {
        if (o[CAMPOS_UTM[i]]) url.searchParams.set(CAMPOS_UTM[i], o[CAMPOS_UTM[i]]);
      }
      if (o.fbclid && !url.searchParams.get("fbclid")) url.searchParams.set("fbclid", o.fbclid);
      a.href = url.toString();
    } catch (e) { /* o link segue como está */ }
  }

  function avisoVisto() {
    return ler("dq_aviso") === "1" || preferencia() !== null;
  }

  function marcarAvisoVisto() {
    document.cookie = "dq_aviso=1; path=/; max-age=" + VALIDADE + "; SameSite=Lax" + dominio();
  }

  // ---- controle (ativado / desativado), usado na barra e na página de privacidade ----
  function montarControle(el) {
    function pintar() {
      el.textContent = "";
      var estado = document.createElement("span");
      estado.textContent = permitido()
        ? "Reconhecimento de visitas ativado. "
        : "Reconhecimento de visitas desativado. ";
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = permitido() ? "Desativar" : "Reativar";
      b.style.cssText = "font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer;";
      b.onclick = function () {
        definir(permitido() ? "recusado" : "aceito");
        pintar();
      };
      el.appendChild(estado);
      el.appendChild(b);
    }
    pintar();
    window.addEventListener("dq:cookies", pintar);
  }

  // ---- barra de aviso ----
  function mostrarAviso() {
    var barra = document.createElement("div");
    barra.setAttribute("role", "region");
    barra.setAttribute("aria-label", "Aviso de cookies");
    barra.style.cssText =
      "position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:rgba(255,255,255,.97);color:#222;" +
      "border-top:1px solid #ddd;padding:8px 12px;display:flex;gap:12px;align-items:flex-start;" +
      "font-size:12px;line-height:1.4;";
    var texto = document.createElement("p");
    texto.style.cssText = "margin:0;flex:1;";
    texto.appendChild(document.createTextNode(
      "Utilizamos cookies para reconhecer visitas e medir o desempenho das campanhas. "));
    var politica = document.createElement("a");
    politica.href = POLITICA;
    politica.target = "_blank";
    politica.rel = "noopener";
    politica.textContent = "Política de privacidade";
    politica.style.cssText = "color:inherit;text-decoration:underline;";
    var prefs = document.createElement("button");
    prefs.type = "button";
    prefs.textContent = "Preferências";
    prefs.style.cssText = "font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer;";
    var controle = document.createElement("span");
    controle.style.cssText = "display:none;margin-top:4px;";
    prefs.onclick = function () {
      if (controle.style.display === "none") {
        controle.style.display = "block";
        if (!controle.firstChild) montarControle(controle);
      } else {
        controle.style.display = "none";
      }
    };
    texto.appendChild(politica);
    texto.appendChild(document.createTextNode(" · "));
    texto.appendChild(prefs);
    texto.appendChild(controle);
    var fechar = document.createElement("button");
    fechar.type = "button";
    fechar.setAttribute("aria-label", "Fechar aviso de cookies");
    fechar.textContent = "×";
    fechar.style.cssText = "font:inherit;font-size:16px;line-height:1;color:#666;background:none;border:0;padding:2px 4px;cursor:pointer;flex-shrink:0;";
    fechar.onclick = function () {
      marcarAvisoVisto();
      if (barra.parentNode) barra.parentNode.removeChild(barra);
    };
    barra.appendChild(texto);
    barra.appendChild(fechar);
    document.body.appendChild(barra);
  }

  function iniciar() {
    var controles = document.querySelectorAll("[data-dq-cookies-controle]");
    for (var i = 0; i < controles.length; i++) montarControle(controles[i]);
    // Na página que já traz o controle (privacidade) a barra é redundante.
    if (!avisoVisto() && controles.length === 0) mostrarAviso();
  }

  // ---- sessão e cookie do lead em todo cadastro ----
  // Qualquer cadastro ou identificação enviado ao CRM por esta página leva a sessão de UTM aberta (é ela
  // que liga a origem da visita ao lead) e, na volta, grava o cookie do lead que o CRM devolve. Nenhum
  // formulário precisa lembrar de fazer isso.
  // Vale para TODA função do CRM (api-*), sem lista de funções de cadastro: função nova já nasce coberta.
  // Ficam de fora só as que não são cadastro (registro de visita e de evento).
  var NAO_SAO_CADASTRO = { "api-captura-utm": true, "api-track-evento": true, "api-evento-meta": true };
  var ID_DE_LEAD = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function ehCadastro(url, opcoes) {
    if (!opcoes || typeof opcoes.body !== "string") return false;
    var m = /\/functions\/v1\/(api-[a-z0-9-]+)(\?|$)/.exec(url);
    return !!m && !NAO_SAO_CADASTRO[m[1]];
  }

  function gravarLeadDaResposta(resposta, pesquisa) {
    try {
      if (!resposta || !resposta.ok || typeof resposta.clone !== "function") return;
      resposta.clone().json().then(function (dados) {
        if (pesquisa && (!dados || dados.success !== true || typeof dados.pesquisa_id !== "string" || !dados.pesquisa_id.trim())) return;
        if (dados && typeof dados.lead_id === "string" && ID_DE_LEAD.test(dados.lead_id)) gravarLead(dados.lead_id);
      }, function () { /* resposta sem JSON: nada a gravar */ });
    } catch (e) { /* a página segue normalmente */ }
  }

  function encaminharSessaoNosCadastros() {
    if (!window.fetch || window.fetch.dqSessao) return;
    var original = window.fetch;
    var comSessao = function (recurso, opcoes) {
      var cadastro = false, pesquisa = false;
      try {
        var url = typeof recurso === "string" ? recurso : (recurso && recurso.url) || "";
        cadastro = ehCadastro(url, opcoes);
        var sessao = cadastro ? sessaoUtm() : null;
        if (sessao || (cadastro && /\/api-formulario(?:\?|$)/.test(url))) {
          var corpo = JSON.parse(opcoes.body);
          pesquisa = !!corpo && corpo.tipo === "pesquisa" && /\/api-formulario(?:\?|$)/.test(url);
          if (sessao && corpo && typeof corpo === "object" && !Array.isArray(corpo) && !corpo.utm_session_id) {
            corpo.utm_session_id = sessao;
            var novas = {};
            for (var k in opcoes) novas[k] = opcoes[k];
            novas.body = JSON.stringify(corpo);
            opcoes = novas;
          }
        }
      } catch (e) { /* o cadastro segue como foi montado */ }
      var resposta = original.call(this, recurso, opcoes);
      if (cadastro && resposta && typeof resposta.then === "function") {
        resposta.then(function (r) { gravarLeadDaResposta(r, pesquisa); }, function () { /* falha de rede é tratada pela página */ });
      }
      return resposta;
    };
    comSessao.dqSessao = true;
    window.fetch = comSessao;
  }

  // ---- Google Tag Manager em toda página ----
  // Carrega o contêiner uma vez só: a página que já traz o trecho do GTM no HTML não recebe outro.
  // Quem desativou o rastreamento não carrega.
  function carregarGtm() {
    try {
      if (!permitido()) return;
      if (window.google_tag_manager && window.google_tag_manager[GTM_ID]) return;
      if (document.querySelector('script[src*="googletagmanager.com/gtm.js"]')) return;
      window.dataLayer = window.dataLayer || [];
      for (var i = 0; i < window.dataLayer.length; i++) {
        if (window.dataLayer[i] && window.dataLayer[i].event === "gtm.js") return;
      }
      window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
      (document.head || document.documentElement).appendChild(s);
    } catch (e) { /* a página segue sem o GTM */ }
  }

  window.dqCookies = {
    preferencia: preferencia,
    permitido: permitido,
    definir: definir,
    leadId: leadId,
    gravarLead: gravarLead,
    pagina: pagina,
    sessaoUtm: sessaoUtm,
    origem: origem,
    comOrigemDeEnderecoAntigo: comOrigemDeEnderecoAntigo,
  };

  aplicarOrigemDeEnderecoAntigo(); // antes de qualquer leitura das UTMs do endereço
  registrarSessaoUtm();
  encaminharSessaoNosCadastros();
  // Antes do clique (toque, botão do meio, abrir em nova aba) e no próprio clique (teclado).
  document.addEventListener("pointerdown", levarOrigemAoCheckout, true);
  document.addEventListener("click", levarOrigemAoCheckout, true);
  carregarGtm();

  if (document.body) iniciar();
  else document.addEventListener("DOMContentLoaded", iniciar);
})();
