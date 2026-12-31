// Somente os dois pontos de consultoria. O checkout configurado pelo CRM tem prioridade.
(() => {
  const link = document.querySelector('[data-consultoria]');
  if (!link) return;
  const area = link.dataset.consultoria;
  const pericia = area === 'pericia';
  const rota = pericia ? 'lps-mentoria-dossie-dqpericia' : 'lps-bio-dqpersonalizado';
  const cta = pericia ? 'dossie-pericia-consultoria' : 'bio-personalizado-consultoria';
  const visita = { visita: crypto.randomUUID(), rota, aberta_em: new Date().toISOString(), acoes: [] };
  const permitido = () => window.dqCookies?.permitido?.() === true;
  const dialog = document.createElement('dialog');
  dialog.id = 'dq-consultoria';
  dialog.setAttribute('aria-labelledby', 'titulo-consultoria');
  dialog.className = area;
  dialog.innerHTML = `
    <form method="dialog">
      <button type="button" aria-label="Fechar" class="fechar">×</button>
      <h2 id="titulo-consultoria">Fale com a consultora</h2>
      <label>Nome<input autocomplete="name" name="nome" required maxlength="100" autofocus></label>
      <label>E-mail<input autocomplete="email" name="email" type="email" required maxlength="254"></label>
      <label>WhatsApp com DDD<input autocomplete="tel" name="whatsapp" type="tel" required maxlength="22"></label>
      <label>Área de interesse<select name="area">
        <option value="personalizado">Mentoria Individual Personalizada</option>
        <option value="pericia">Perícias</option>
        <option value="if">Institutos Federais</option>
      </select></label>
      <p>Registramos seu pedido para orientar o atendimento. Você envia a mensagem no WhatsApp. <a href="/politica-de-privacidade/" target="_blank" rel="noopener">Privacidade</a></p>
      <p role="alert" hidden></p>
      <button type="submit">Continuar no WhatsApp</button>
    </form>`;
  document.body.appendChild(dialog);
  const form = dialog.querySelector('form'), fields = form.elements;
  const erro = form.querySelector('[role=alert]'), botao = form.querySelector('[type=submit]');
  fields.area.value = area;
  let tentativa, abertura;
  link.addEventListener('click', e => {
    if (link.getAttribute('href') !== 'https://www.dissecandoquestoes.com/#contato') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    abertura = crypto.randomUUID();
    if (permitido()) visita.acoes.push({acao:'consultora', em:new Date().toISOString()});
    dialog.showModal();
  }, true);
  dialog.querySelector('.fechar').onclick = () => dialog.close();
  window.addEventListener('dq:cookies', () => { if (!permitido()) visita.acoes = []; });
  function falha(texto) {
    erro.textContent = texto;
    erro.hidden = false;
  }
  form.onsubmit = async e => {
    e.preventDefault();
    if (botao.disabled) return;
    const tela = abertura;
    const nome = fields.nome.value.trim(), email = fields.email.value.trim();
    const whatsapp = fields.whatsapp.value.replace(/[\s()+.-]/g,'').replace(/^55(?=\d{10,11}$)/,'').replace(/^0(?=\d{10,11}$)/,'');
    const area = fields.area.value;
    if (!/\p{L}.*\p{L}/u.test(nome)) return falha('Confira seu nome.');
    if (!/^.+@[^@.]+(?:\.[^@.]+)+$/.test(email)) return falha('Confira seu e-mail.');
    if (!/^[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(whatsapp) || /^(\d)\1+$/.test(whatsapp)) return falha('Confira o telefone com DDD.');
    const chave = JSON.stringify([nome,email,whatsapp,area]);
    if (tentativa?.chave !== chave) tentativa = {chave,id:crypto.randomUUID(),prova:crypto.randomUUID()};
    const {id,prova} = tentativa;
    const rastreio = permitido();
    const jornada = {id,prova,area,cta,assunto:pericia?'planos':'orientacao',rastreio,
      visitas:[rastreio ? visita : {...visita,acoes:[]}]};
    const body = {action:'submit',secao:'institucional',slug:'consultoria-dq'+area,nome,email,whatsapp,jornada};
    if (rastreio) {
      const params = new URLSearchParams(location.search);
      for (const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid']) {
        if (params.get(k)) body[k] = params.get(k);
      }
      body.capi_event_id = id;
    }
    erro.hidden = true;
    const bloquear = valor => {
      for (const campo of form.querySelectorAll('input,select,button[type=submit]')) campo.disabled = valor;
      botao.textContent = valor ? 'Registrando pedido…' : 'Continuar no WhatsApp';
    };
    bloquear(true);
    const ctrl = new AbortController(), timer = setTimeout(()=>ctrl.abort(),12000);
    try {
      const res = await fetch('https://kqvwmmiguoqfuseabmtt.supabase.co/functions/v1/api-pagina-externa',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
        signal:ctrl.signal,referrerPolicy:'no-referrer'
      });
      const resposta = await res.json();
      if (!res.ok || !resposta.success || resposta.recibo !== id) throw Error();
      // Link de WhatsApp é sempre wa.link (decisão do Manoel em 31/12/2026): outro destino é recusado.
      const url = new URL(resposta.redirect);
      if (url.protocol !== 'https:' || url.username || url.password || url.port ||
          url.hostname !== 'wa.link' || url.pathname.length < 2) throw Error();
      tentativa = null;
      if (rastreio && permitido() && !resposta.repetido) window.dataLayer?.push({event:'Lead', event_id:id});
      if (dialog.open && tela === abertura) { dialog.close(); location.assign(url.href); }
    } catch {
      falha('Não foi possível confirmar o pedido. Confira os dados e tente novamente.');
    } finally {
      clearTimeout(timer);
      bloquear(false);
    }
  };
})();
