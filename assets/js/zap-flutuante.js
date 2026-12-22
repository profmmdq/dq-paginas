/*
 * zap-flutuante.js — botão flutuante de WhatsApp da consultora do IF.
 *
 * USO (antes de </body>):
 *   <script src="/assets/js/zap-flutuante.js" data-href="LINK PRONTO"></script>
 *
 * - data-href: link de WhatsApp PRONTO, colado (D3: o sistema nunca monta link).
 * No celular aparece só o ícone (não cobre os títulos); durante a digitação em
 * qualquer campo, ele some. No computador, ícone e texto.
 * O botão sobe quando há barra fixa no rodapé (compra ou aviso de cookies).
 */
(function () {
  "use strict";
  var script = document.currentScript;
  var href = script && script.getAttribute("data-href");
  if (!href || document.getElementById("zap")) return;

  var css = document.createElement("style");
  css.textContent =
    "#zap{position:fixed;right:16px;bottom:16px;z-index:45;display:flex;align-items:center;justify-content:center;gap:9px;min-height:52px;padding:0 18px 0 14px;border-radius:999px;background:#128c4b;color:#fff;font:700 16px/1.2 'Hanken Grotesk',system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 18px rgba(19,31,44,.32);transition:transform .2s,background .15s}" +
    "#zap:hover{background:#0f7a41}#zap svg{width:28px;height:28px;flex:none}" +
    "#zap:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 7px #131f2c}" +
    "#zap.some{visibility:hidden}" +
    "@media(max-width:899px){#zap{width:56px;min-height:56px;padding:0;right:12px;bottom:12px}#zap span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}" +
    "@media(min-width:900px){#zap{right:24px;bottom:24px}}" +
    "@media(prefers-reduced-motion:reduce){#zap{transition:none}}@media print{#zap{display:none}}";
  document.head.appendChild(css);

  var zap = document.createElement("a");
  zap.id = "zap";
  zap.href = href;
  zap.target = "_blank";
  zap.rel = "noopener";
  zap.setAttribute("data-posicao", "flutuante");
  zap.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 14.96L2 22l5.2-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.08.9.92-3-.2-.31a8.22 8.22 0 1 1 6.86 3.74Zm4.5-6.15c-.25-.12-1.46-.72-1.68-.8-.23-.08-.4-.12-.56.13-.17.24-.64.8-.79.96-.14.17-.29.19-.54.06a6.73 6.73 0 0 1-3.35-2.93c-.25-.43.25-.4.72-1.34.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.84-.2-.49-.4-.42-.56-.43h-.48a.92.92 0 0 0-.66.31 2.8 2.8 0 0 0-.87 2.08c0 1.22.89 2.4 1.01 2.57.13.17 1.76 2.68 4.26 3.76 1.58.68 2.2.74 3 .62.48-.07 1.46-.6 1.67-1.18.2-.57.2-1.07.14-1.17-.06-.1-.22-.17-.47-.29Z"/></svg><span>Falar com a consultora</span>';
  document.body.appendChild(zap);

  var estreita = window.matchMedia("(max-width: 899px)");
  function ajustar() {
    var foco = document.activeElement;
    zap.classList.toggle("some", estreita.matches && !!foco && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName));
    var alt = 0, filhos = document.body.children;
    for (var i = 0; i < filhos.length; i++) {
      var el = filhos[i];
      if (el === zap) continue;
      var cs = getComputedStyle(el);
      if (cs.position !== "fixed" || cs.bottom !== "0px" || cs.display === "none") continue;
      if (el.id === "fix" && !el.classList.contains("on")) continue; // barra de compra recolhida
      if (el.offsetHeight < window.innerHeight / 2) alt = Math.max(alt, el.offsetHeight);
    }
    zap.style.transform = alt ? "translateY(-" + alt + "px)" : "";
  }
  window.addEventListener("scroll", ajustar, { passive: true });
  window.addEventListener("resize", ajustar);
  document.addEventListener("focusin", ajustar);
  document.addEventListener("focusout", function () { setTimeout(ajustar, 0); });
  if (window.MutationObserver) {
    new MutationObserver(ajustar).observe(document.body, { childList: true });
    var fix = document.getElementById("fix");
    if (fix) new MutationObserver(ajustar).observe(fix, { attributes: true, attributeFilter: ["class"] });
  }
  ajustar();
})();
