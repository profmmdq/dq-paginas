const crm = "https://kqvwmmiguoqfuseabmtt.supabase.co";
const pagina = "lps/bio-dqpersonalizado";
// Chave pública anônima usada pelas páginas externas para a contagem de visitas.
if (window.dqCookies?.permitido()) {
  const anon = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtxdndtbWlndW9xZnVzZWFibXR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM1Mjc2MTAsImV4cCI6MjA4OTEwMzYxMH0.61Qh2PKIHXJDtWHXiG-l5-u3NSKYUu9q25om2ABzG2o";
  fetch(crm + "/rest/v1/rpc/fn_registrar_visita", {
    method: "POST", keepalive: true,
    headers: {"Content-Type":"application/json", apikey:anon, Authorization:"Bearer " + anon},
    body: JSON.stringify({p_pagina:pagina})
  }).catch(() => {});
}

// Levar as UTMs para a página do Conselho, que as repassa ao diagnóstico. O link do WhatsApp permanece intacto.
const link = document.getElementById("conselho");
const destino = new URL(link.href);
const entrada = new URLSearchParams(location.search);
for (const chave of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
  if (entrada.get(chave)) destino.searchParams.set(chave, entrada.get(chave));
}
link.href = destino.href;
