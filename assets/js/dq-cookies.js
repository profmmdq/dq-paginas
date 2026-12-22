/* DQ — preferências de cookies (v1)
 *
 * Aviso simples, compartilhado com as páginas públicas do CRM (mesmo cookie `dq_cookies`,
 * domínio .dissecandoquestoes.com). NÃO bloqueia nada: a página, o cadastro e a compra
 * funcionam com aceite, com recusa ou sem resposta.
 *
 * A preferência decide só o rastreamento opcional ligado à pessoa: o cookie do lead
 * (`dq_lead_id`) e os eventos de visita enviados com ele. Sem aceite, `leadId()` devolve
 * null e `gravarLead()` não grava.
 *
 * Uso nas páginas: window.dqCookies.permitido() | leadId() | gravarLead(id) | pagina()
 */
(function () {
  "use strict";
  if (window.dqCookies) return;

  var NOME = "dq_cookies";
  var VALIDADE = 60 * 60 * 24 * 180; // 180 dias
  var VALIDADE_LEAD = 60 * 60 * 24 * 30; // 30 dias

  function dominio() {
    return window.location.hostname.indexOf("dissecandoquestoes.com") !== -1
      ? "; domain=.dissecandoquestoes.com"
      : "";
  }

  function ler(nome) {
    var m = document.cookie.match(new RegExp("(?:^|;\\s*)" + nome + "=([^;]+)"));
    return m ? m[1] : null;
  }

  function preferencia() {
    var v = ler(NOME);
    return v === "aceito" || v === "recusado" ? v : null;
  }

  function permitido() {
    return preferencia() === "aceito";
  }

  function apagarLead() {
    document.cookie = "dq_lead_id=; path=/; max-age=0; SameSite=Lax" + dominio();
    document.cookie = "dq_lead_id=; path=/; max-age=0; SameSite=Lax";
  }

  function gravarPreferencia(p) {
    document.cookie = NOME + "=" + p + "; path=/; max-age=" + VALIDADE + "; SameSite=Lax" + dominio();
    if (p === "recusado") apagarLead();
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

  // ---- aviso ----
  var caixa = null;

  function botao(texto, cheio) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = texto;
    b.style.cssText =
      "font:inherit;font-size:14px;padding:8px 16px;border-radius:8px;cursor:pointer;border:1px solid #111;" +
      (cheio ? "background:#111;color:#fff;" : "background:#fff;color:#111;");
    return b;
  }

  function fechar() {
    if (caixa && caixa.parentNode) caixa.parentNode.removeChild(caixa);
    caixa = null;
  }

  function mostrarLink() {
    fechar();
    caixa = document.createElement("button");
    caixa.type = "button";
    caixa.textContent = "Cookies";
    caixa.style.cssText =
      "position:fixed;left:8px;bottom:8px;z-index:2147483000;font:inherit;font-size:12px;color:#555;" +
      "background:rgba(255,255,255,.9);border:0;border-radius:6px;padding:4px 8px;text-decoration:underline;cursor:pointer;";
    caixa.onclick = mostrarAviso;
    document.body.appendChild(caixa);
  }

  function mostrarAviso() {
    fechar();
    caixa = document.createElement("div");
    caixa.setAttribute("role", "region");
    caixa.setAttribute("aria-label", "Preferências de cookies");
    caixa.style.cssText =
      "position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:#fff;color:#111;" +
      "border-top:1px solid #ddd;box-shadow:0 -4px 16px rgba(0,0,0,.12);padding:14px 16px;" +
      "display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;font-size:14px;line-height:1.4;";
    var texto = document.createElement("p");
    texto.style.cssText = "margin:0;max-width:640px;";
    texto.textContent =
      "Com o seu aceite, guardamos um cookie que reconhece o seu cadastro nas próximas visitas, para você " +
      "não precisar se identificar de novo. Se recusar, tudo continua funcionando normalmente.";
    var acoes = document.createElement("div");
    acoes.style.cssText = "display:flex;gap:8px;flex-shrink:0;";
    var recusar = botao("Recusar", false);
    var aceitar = botao("Aceitar", true);
    recusar.onclick = function () { gravarPreferencia("recusado"); mostrarLink(); };
    aceitar.onclick = function () { gravarPreferencia("aceito"); mostrarLink(); };
    acoes.appendChild(recusar);
    acoes.appendChild(aceitar);
    caixa.appendChild(texto);
    caixa.appendChild(acoes);
    document.body.appendChild(caixa);
  }

  function iniciar() {
    if (preferencia()) mostrarLink();
    else mostrarAviso();
  }

  window.dqCookies = {
    preferencia: preferencia,
    permitido: permitido,
    leadId: leadId,
    gravarLead: gravarLead,
    pagina: pagina,
    abrir: mostrarAviso,
  };

  if (document.body) iniciar();
  else document.addEventListener("DOMContentLoaded", iniciar);
})();
