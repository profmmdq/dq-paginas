/* DQ — aviso e preferências de cookies (v2, opt-out)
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
 * Uso nas páginas: window.dqCookies.permitido() | leadId() | gravarLead(id) | pagina()
 */
(function () {
  "use strict";
  if (window.dqCookies) return;

  var VALIDADE = 60 * 60 * 24 * 180; // 180 dias
  var VALIDADE_LEAD = 60 * 60 * 24 * 30; // 30 dias
  var POLITICA = "/politica-de-privacidade/#cookies";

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

  // Página específica no formato grupo/slug (ex.: "lps/dossie"), a partir do caminho.
  function pagina() {
    var partes = window.location.pathname.split("/").filter(function (p) {
      return p && p !== "index.html";
    });
    return partes.length >= 2 ? partes[0] + "/" + partes[1] : partes[0] || null;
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

  window.dqCookies = {
    preferencia: preferencia,
    permitido: permitido,
    definir: definir,
    leadId: leadId,
    gravarLead: gravarLead,
    pagina: pagina,
  };

  if (document.body) iniciar();
  else document.addEventListener("DOMContentLoaded", iniciar);
})();
