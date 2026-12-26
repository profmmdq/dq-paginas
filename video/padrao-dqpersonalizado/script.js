const crm = "https://kqvwmmiguoqfuseabmtt.supabase.co";
const pagina = "video/padrao-dqpersonalizado";
// Chave pública anônima usada pelas páginas externas para a contagem de visitas.
if (window.dqCookies?.permitido()) {
  const anon = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtxdndtbWlndW9xZnVzZWFibXR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM1Mjc2MTAsImV4cCI6MjA4OTEwMzYxMH0.61Qh2PKIHXJDtWHXiG-l5-u3NSKYUu9q25om2ABzG2o";
  fetch(crm + "/rest/v1/rpc/fn_registrar_visita", {
    method: "POST", keepalive: true,
    headers: {"Content-Type":"application/json", apikey:anon, Authorization:"Bearer " + anon},
    body: JSON.stringify({p_pagina:pagina})
  }).catch(() => {});
}

// Ativação: URL de incorporação aprovada.
const video = "";
if (video) {
  const frame = document.createElement("iframe");
  frame.title = "Vídeo do Prof. Manoel Machado";
  frame.allowFullscreen = true;
  frame.src = video;
  document.getElementById("player").replaceChildren(frame);
  const lead = window.dqCookies?.leadId();
  if (lead) {
    fetch(crm + "/functions/v1/api-track-evento", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({lead_id:lead, dados_extra:{pagina}, tipo:"video1_visualizou", canal:"pagina", origem:"crm"})
    }).catch(() => {});
    window.dataLayer.push({event:"ViewContent", content_name:pagina, content_type:"video"});
  }
}
