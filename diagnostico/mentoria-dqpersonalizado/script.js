(function () {
  "use strict";

  /* Diagnóstico da mentoria individual para qualquer concurso (vertical Personalizado).
     Seis seções, uma por tela; as perguntas de cada seção aparecem juntas.
     Envio: api-formulario do CRM, tipo "diagnostico", com o endereço desta página (campo `pagina`),
     de onde o CRM lê a vertical e escolhe a campanha. Mudar uma pergunta é editar a lista SECOES. */

  var SB = "https://kqvwmmiguoqfuseabmtt.supabase.co";
  var ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtxdndtbWlndW9xZnVzZWFibXR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM1Mjc2MTAsImV4cCI6MjA4OTEwMzYxMH0.61Qh2PKIHXJDtWHXiG-l5-u3NSKYUu9q25om2ABzG2o";
  var PAGINA = "diagnostico/mentoria-dqpersonalizado";
  var RASCUNHO = "dq_diagnostico_personalizado";

  var ANCORA =
    '<div class="ancora"><span class="rotulo">Antes da última pergunta</span>' +
    "<p>A remuneração média dos cargos públicos fica entre R$ 8 mil e R$ 20 mil por mês. Somando os 12 salários, o 13º e as férias, isso representa:</p>" +
    '<p class="soma">R$ 106 mil a R$ 266 mil<small>por ano</small></p>' +
    '<p class="pct">O investimento na mentoria, de R$ 2.997, equivale a <b>entre 1,1% e 2,8%</b> do que você recebe só no primeiro ano de cargo.</p></div>';

  var SECOES = [
    { id: "voce", nome: "Você", titulo: "Primeiro, <em>quem</em> é você", lead: "Só o necessário para eu saber com quem estou falando e como responder.",
      qs: [
        { id: "nome", t: "text", p: "Qual é o seu nome?", ac: "name" },
        { id: "email", t: "email", p: "Seu melhor e-mail", ac: "email", meia: 1 },
        { id: "whats", t: "tel", p: "WhatsApp com DDD", ac: "tel", meia: 1, ph: "(00) 0 0000-0000" },
        { id: "formacao", t: "text", p: "Sua formação e o que você faz hoje", dica: "Ex.: Direito, analista em um banco. Isso define quais cargos cabem para você." }
      ] },
    { id: "alvo", nome: "Seu alvo", titulo: "Qual é o <em>seu</em> concurso", lead: "Tudo na mentoria é montado em cima do edital que você escolher. Quanto mais preciso aqui, mais certeiro o diagnóstico.",
      qs: [
        { id: "cargo", t: "text", p: "Qual concurso ou cargo você quer?", ph: "Ex.: Auditor fiscal, Técnico judiciário, Agente de polícia" },
        { id: "orgao", t: "text", p: "Instituição ou órgão", meia: 1, ph: "Ex.: TRT, Sefaz, Polícia Civil" },
        { id: "banca", t: "text", p: "Banca", opc: "se já souber", meia: 1, ph: "Ex.: FGV, Cebraspe, FCC" },
        { id: "momento", t: "radio", p: "Em que momento está esse concurso?", ops: ["Ainda sem previsão de edital", "Concurso anunciado ou autorizado", "Banca definida, edital próximo", "Edital publicado", "Prova já marcada"] },
        { id: "dataprova", t: "text", p: "Quando é a prova?", ph: "Ex.: 15/03/2027", se: function (a) { return a.momento === "Edital publicado" || a.momento === "Prova já marcada"; } },
        { id: "foco", t: "radio", p: "Como está o seu foco hoje?", dica: "Quem mira em tudo divide o pouco tempo que tem. Preciso saber de onde você parte.", ops: ["Só nesse concurso", "Nesse e em mais um parecido", "Faço as provas que aparecem"] },
        { id: "segundo", t: "text", p: "Qual é o segundo concurso?", se: function (a) { return a.foco === "Nesse e em mais um parecido"; } }
      ] },
    { id: "historico", nome: "Histórico", titulo: "De onde você <em>parte</em>", lead: "Não existe resposta certa. Existe a sua realidade, e é com ela que eu trabalho.",
      qs: [
        { id: "tempo", t: "radio", col2: 1, p: "Há quanto tempo você estuda para concurso?", ops: ["Ainda não comecei", "Menos de 6 meses", "De 6 meses a 1 ano", "De 1 a 3 anos", "Mais de 3 anos"] },
        { id: "provas", t: "radio", p: "Qual foi o seu melhor resultado em prova até hoje?", ops: ["Nunca fiz prova", "Fiz e fiquei longe da nota de corte", "Fiz e fiquei perto da nota de corte", "Fui aprovado fora das vagas", "Já fui aprovado em outro concurso"] },
        { id: "acertos", t: "radio", col2: 1, p: "Em questões da sua banca, quanto você acerta hoje?", ops: ["Não sei, não meço", "Menos de 50%", "De 50% a 70%", "De 70% a 85%", "Mais de 85%"] },
        { id: "base", t: "radio", col2: 1, p: "Quanto do conteúdo do edital você já viu ao menos uma vez?", ops: ["Não sei o que cai", "Quase nada", "Menos da metade", "Mais da metade", "Quase tudo"] }
      ] },
    { id: "rotina", nome: "Rotina", titulo: "O tempo que você <em>realmente</em> tem", lead: "Responda pelo que acontece numa semana comum, não pela semana ideal.",
      qs: [
        { id: "trabalho", t: "radio", col2: 1, p: "Como é o seu trabalho hoje?", ops: ["Tempo integral", "Meio período", "Escala ou plantão", "Não trabalho no momento"] },
        { id: "horas", t: "radio", col2: 1, p: "Num dia de estudo, quanto tempo líquido você tem?", dica: "Tempo sentado estudando, sem contar deslocamento e pausas.", ops: ["Menos de 1 hora", "De 1 a 2 horas", "De 2 a 4 horas", "Mais de 4 horas"] },
        { id: "dias", t: "radio", col2: 1, p: "Quantos dias por semana você consegue estudar?", ops: ["1 a 2 dias", "3 a 4 dias", "5 a 6 dias", "Todos os dias"] },
        { id: "constancia", t: "radio", col2: 1, p: "Nas últimas 4 semanas, em quantas você cumpriu o que planejou?", ops: ["Não tinha plano", "Nenhuma", "Uma", "Duas ou três", "Todas"] },
        { id: "trava", t: "multi", max: 2, p: "O que mais tira você do plano?", dica: "Marque até 2.", ops: ["Cansaço depois do trabalho", "Imprevistos de casa e família", "Não saber o que estudar no dia", "Desânimo por não ver evolução", "Celular e distrações", "Volume de conteúdo que não acaba"] }
      ] },
    { id: "estudo", nome: "Estudo", titulo: "Como você estuda <em>hoje</em>", lead: "É aqui que os gargalos costumam aparecer.",
      qs: [
        { id: "materiais", t: "multi", col2: 1, p: "O que você usa para estudar?", dica: "Marque tudo o que usa de verdade.", ops: ["Videoaulas", "PDFs de curso", "Livros e doutrina", "Lei seca", "Plataforma de questões", "Resumos próprios", "Ainda não tenho material"] },
        { id: "questoes", t: "radio", col2: 1, p: "De cada 10 horas de estudo, quantas vão para questões?", ops: ["Nenhuma ou quase nenhuma", "1 a 2 horas", "3 a 5 horas", "Mais de 5 horas"] },
        { id: "erro", t: "radio", p: "Quando você erra uma questão, o que faz?", ops: ["Vejo o gabarito e sigo em frente", "Leio o comentário da questão", "Volto à teoria do assunto", "Anoto o erro e retorno a ele depois"] },
        { id: "revisao", t: "radio", p: "Como você revisa?", ops: ["Não reviso", "Reviso quando sobra tempo, sem critério", "Releio o material ou meus resumos", "Refaço questões", "Uso flashcards ou revisão programada"] },
        { id: "cronograma", t: "radio", col2: 1, p: "Você tem um cronograma?", ops: ["Não tenho", "Tenho, mas não sigo", "Tenho e sigo em parte", "Tenho e sigo"] },
        { id: "dificuldade", t: "multi", max: 3, col2: 1, p: "Onde está a sua maior dificuldade?", dica: "Marque até 3.", ops: ["Organizar os horários", "Planejar as revisões", "Encontrar bons materiais", "Selecionar as questões que importam", "Ter um método que caiba na rotina", "Manter a constância", "Saber se estou evoluindo"] }
      ] },
    { id: "decisao", nome: "Decisão", titulo: "O que você <em>quer</em> daqui", lead: "Última parte. As respostas em texto são as que eu leio com mais atenção.",
      qs: [
        { id: "resultado", t: "area", p: "Ao final da mentoria, o que você quer conseguir fazer que hoje não consegue?", dica: "Ex.: usar bem o pouco tempo que tenho, revisar sem me perder, chegar a 85% de acertos na minha banca." },
        { id: "tentou", t: "area", p: "O que você já tentou e não funcionou?", opc: "opcional" },
        { id: "compromisso", t: "escala", p: "De 0 a 10, qual é o seu compromisso com essa aprovação nos próximos 12 meses?", pontas: ["Estou só sondando", "É a minha prioridade"] },
        { id: "investimento", t: "radio", antes: ANCORA, p: "O Conselho · Mentoria Individual dura 12 meses. Se você tiver o perfil, como prefere investir?", ops: ["R$ 2.997 à vista", "12x de R$ 299,70 no cartão", "Quero entender melhor antes de decidir", "Agora não é o momento para investir"] },
        { id: "origem", t: "radio", col2: 1, p: "Como você chegou até aqui?", ops: ["Anúncio", "Instagram", "YouTube", "WhatsApp", "Indicação", "Já sou ou fui aluno do Dissecando Questões"] }
      ] }
  ];

  var HORAS = { "Menos de 1 hora": 0.75, "De 1 a 2 horas": 1.5, "De 2 a 4 horas": 3, "Mais de 4 horas": 5 };
  var DIAS = { "1 a 2 dias": 1.5, "3 a 4 dias": 3.5, "5 a 6 dias": 5.5, "Todos os dias": 7 };

  var S = { step: 0, max: 0, a: {} };
  var enviando = false, enviado = false;
  var TODAS = [];
  SECOES.forEach(function (s) { s.qs.forEach(function (q) { TODAS.push(q); }); });

  function $(sel) { return document.querySelector(sel); }
  function esc(s) {
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function qPor(id) { for (var i = 0; i < TODAS.length; i++) if (TODAS[i].id === id) return TODAS[i]; return null; }
  function visivel(q) { return !q.se || q.se(S.a); }
  function texto(v) { return typeof v === "string" ? v : ""; }

  /* ─── WhatsApp (mesmas regras do diagnóstico do IF) ─── */
  function formatWhats(v) {
    var d = (v || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
    if (!d) return "";
    if (d.length <= 2) return "(" + d;
    if (d.length <= 3) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 7) return "(" + d.slice(0, 2) + ") " + d[2] + " " + d.slice(3);
    return "(" + d.slice(0, 2) + ") " + d[2] + " " + d.slice(3, 7) + "-" + d.slice(7);
  }
  function validWhats(d) { return d.length === 11 && d[2] === "9"; }
  function normalizeWhats(raw) {
    var d = (raw || "").replace(/\D/g, "");
    if (d.indexOf("55") === 0 && d.length >= 12) return d;
    if (d.length === 10 || d.length === 11) return "55" + d;
    return d;
  }

  function getUtms() {
    var p = new URLSearchParams(window.location.search);
    return {
      utm_source: p.get("utm_source") || "", utm_medium: p.get("utm_medium") || "",
      utm_campaign: p.get("utm_campaign") || "", utm_content: p.get("utm_content") || "",
      utm_term: p.get("utm_term") || ""
    };
  }

  /* ─── Ficha ─── */
  function estudoPorSemana(a) {
    var h = HORAS[a.horas], d = DIAS[a.dias];
    return h && d ? "cerca de " + Math.round(h * d) + " h" : "";
  }
  function linhasDaFicha(a) {
    var temData = (a.momento === "Edital publicado" || a.momento === "Prova já marcada") && texto(a.dataprova);
    return [
      ["Nome", texto(a.nome)], ["Cargo", texto(a.cargo)], ["Instituição ou órgão", texto(a.orgao)], ["Banca", texto(a.banca)],
      ["Momento", temData ? a.momento + " · prova em " + a.dataprova : texto(a.momento)],
      ["Estuda há", texto(a.tempo)], ["Acertos hoje", texto(a.acertos)], ["Estudo por semana", estudoPorSemana(a)],
      ["Compromisso", texto(a.compromisso) ? a.compromisso + " de 10" : ""]
    ];
  }
  function fichaHTML() {
    return '<section class="ficha" aria-label="Sua ficha"><span class="rotulo">Sua ficha</span><h3>Diagnóstico em montagem</h3><dl>' +
      linhasDaFicha(S.a).map(function (l) {
        return "<div><dt>" + l[0] + '</dt><dd class="' + (l[1] ? "" : "vazio") + '">' + (l[1] ? esc(l[1]) : "a preencher") + "</dd></div>";
      }).join("") + "</dl></section>";
  }

  /* ─── Rascunho no navegador da pessoa ─── */
  var UUID_ENVIO = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  function novaTentativa() {
    if (window.crypto.randomUUID) return window.crypto.randomUUID();
    var bytes = window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    return Array.from(bytes, function (b, i) {
      return ([4, 6, 8, 10].indexOf(i) >= 0 ? "-" : "") + ("0" + b.toString(16)).slice(-2);
    }).join("");
  }
  function lerRascunho() {
    try {
      var d = JSON.parse(localStorage.getItem(RASCUNHO) || "null");
      if (d && typeof d === "object" && d.a && typeof d.a === "object") {
        // Não enviar uma condição antiga que já não aparece entre as opções.
        if (qPor("investimento").ops.indexOf(d.a.investimento) === -1) {
          delete d.a.investimento;
          delete d.tentativa;
        }
        var n = SECOES.length;
        S = { step: Math.min(Math.max(d.step | 0, 0), n), max: Math.min(Math.max(d.max | 0, 0), n), a: d.a };
        if (UUID_ENVIO.test(d.tentativa)) S.tentativa = d.tentativa;
      }
    } catch (x) { /* sem armazenamento: o formulário funciona, só não guarda o rascunho */ }
  }
  function guardarRascunho() {
    if (enviado) return;
    try { localStorage.setItem(RASCUNHO, JSON.stringify(S)); } catch (x) {}
  }

  /* ─── Campos ─── */
  function campo(q) {
    var v = S.a[q.id];
    var opc = q.opc ? '<span class="opc">' + q.opc + "</span>" : "";
    var dica = q.dica ? '<p class="dica" id="d-' + q.id + '">' + q.dica + "</p>" : "";
    var desc = q.dica ? ' aria-describedby="d-' + q.id + '"' : "";
    var h;
    if (q.t === "text" || q.t === "email" || q.t === "tel") {
      h = '<label class="t" for="f-' + q.id + '">' + q.p + opc + "</label>" + dica +
        '<input class="campo" id="f-' + q.id + '" type="' + q.t + '" data-id="' + q.id + '" value="' + esc(v) + '"' +
        (q.t === "tel" ? ' inputmode="numeric"' : "") + (q.ac ? ' autocomplete="' + q.ac + '"' : "") +
        (q.ph ? ' placeholder="' + q.ph + '"' : "") + desc + ">";
      return '<div class="q" data-q="' + q.id + '">' + h + "</div>";
    }
    if (q.t === "area") {
      h = '<label class="t" for="f-' + q.id + '">' + q.p + opc + "</label>" + dica +
        '<textarea class="campo" id="f-' + q.id + '" data-id="' + q.id + '"' + desc + ">" + esc(v) + "</textarea>";
      return '<div class="q" data-q="' + q.id + '">' + h + "</div>";
    }
    if (q.t === "escala") {
      h = '<div class="escala">';
      for (var i = 0; i <= 10; i++) {
        h += '<label class="nota"><input type="radio" name="' + q.id + '" data-id="' + q.id + '" value="' + i + '"' +
          (String(v) === String(i) ? " checked" : "") + "><span>" + i + "</span></label>";
      }
      h += '</div><div class="pontas"><span>' + q.pontas[0] + "</span><span>" + q.pontas[1] + "</span></div>";
    } else {
      var multi = q.t === "multi", arr = multi && Array.isArray(v) ? v : [];
      h = '<div class="ops' + (q.col2 ? " col2" : "") + '">' + q.ops.map(function (o) {
        var on = multi ? arr.indexOf(o) !== -1 : v === o;
        return '<label class="op' + (multi ? " multi" : "") + '"><input type="' + (multi ? "checkbox" : "radio") + '" name="' + q.id +
          '" data-id="' + q.id + '" value="' + esc(o) + '"' + (on ? " checked" : "") + "><span>" + o + "</span></label>";
      }).join("") + "</div>";
    }
    return (q.antes || "") + '<fieldset class="q" data-q="' + q.id + '"><legend>' + q.p + opc + "</legend>" + dica + h + "</fieldset>";
  }
  function agrupa(qs) { // campos curtos vizinhos dividem a mesma linha
    var out = "", i = 0;
    while (i < qs.length) {
      if (qs[i].meia && qs[i + 1] && qs[i + 1].meia) { out += '<div class="duas">' + campo(qs[i]) + campo(qs[i + 1]) + "</div>"; i += 2; }
      else { out += campo(qs[i]); i++; }
    }
    return out;
  }
  function condicoes() {
    var els = document.querySelectorAll(".q[data-q]");
    for (var i = 0; i < els.length; i++) {
      var q = qPor(els[i].getAttribute("data-q"));
      els[i].hidden = !visivel(q);
      if (q.t === "multi" && q.max) {
        var n = (S.a[q.id] || []).length, ins = els[i].querySelectorAll("input");
        for (var j = 0; j < ins.length; j++) ins[j].disabled = !ins[j].checked && n >= q.max;
      }
    }
  }

  /* ─── Telas ─── */
  function render(foco) {
    var main = $("#main"), lado = $("#lado"), palco = $("#palco"), n = SECOES.length;
    if (enviado) {
      var primeiro = texto(S.a.nome).trim().split(/\s+/)[0];
      palco.className = "palco so"; lado.hidden = true;
      main.innerHTML = '<div class="fim"><span class="rotulo">Diagnóstico recebido</span>' +
        "<h1>Pronto" + (primeiro ? ", " + esc(primeiro) : "") + ". Suas respostas <em>chegaram</em>.</h1>" +
        "<p>Você vai receber, pela nossa equipe, um retorno com o diagnóstico do próprio Prof. Manoel, no WhatsApp informado.</p>" +
        fichaHTML() + "</div>";
    } else if (S.step === 0) {
      palco.className = "palco so"; lado.hidden = true;
      main.innerHTML = $("#abertura").innerHTML;
      var b = main.querySelector("[data-comecar]");
      if (b && S.max > 0) b.textContent = "Continuar de onde parei";
    } else {
      var s = SECOES[S.step - 1];
      palco.className = "palco"; lado.hidden = false;
      main.innerHTML = '<ol class="passos">' + SECOES.map(function (x, i) {
        var k = i + 1, c = k === S.step ? "atual" : (k <= S.max ? "feito" : "");
        return '<li><button type="button" class="' + c + '" ' + (c === "feito" ? 'data-ir="' + k + '"' : "disabled") +
          (k === S.step ? ' aria-current="step"' : "") + ">" + k + ". " + x.nome + "</button></li>";
      }).join("") + "</ol>" +
        '<form class="secao" novalidate><span class="rotulo">Parte ' + S.step + " de " + n + "</span>" +
        "<h2>" + s.titulo + '</h2><p class="lead">' + s.lead + "</p>" + agrupa(s.qs) +
        '<p class="erro-envio" id="erroEnvio" role="alert" data-dq-error hidden></p>' +
        '<div class="nav"><button type="button" class="bt volta" data-ir="' + (S.step - 1) + '">Voltar</button>' +
        '<button type="submit" class="bt' + (S.step === n ? " cta" : "") + '" id="btEnviar">' +
        (S.step === n ? "Enviar meu diagnóstico" : "Continuar") + "</button></div></form>";
      lado.innerHTML = fichaHTML();
      condicoes();
    }
    if (foco) { window.scrollTo(0, 0); try { main.focus({ preventScroll: true }); } catch (x) {} }
  }

  function ir(k) {
    S.step = k; S.max = Math.max(S.max, Math.min(k, SECOES.length));
    guardarRascunho(); render(true);
  }

  function erroDa(q) {
    if (!visivel(q)) return "";
    var v = S.a[q.id];
    var vazio = Array.isArray(v) ? v.length === 0 : !texto(v).trim();
    if (vazio) {
      if (q.opc) return "";
      return (q.t === "radio" || q.t === "multi" || q.t === "escala") ? "Escolha uma opção para continuar." : "Preencha este campo para continuar.";
    }
    if (q.t === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) return "Confira o e-mail: parece incompleto.";
    if (q.t === "tel" && !validWhats(v.replace(/\D/g, ""))) return "Informe um WhatsApp válido com DDD + 9 + número (11 dígitos).";
    return "";
  }
  // O navegador permite voltar a uma etapa já visitada e saltar para a última.
  function validarTudo() {
    for (var i = 0; i < SECOES.length; i++) {
      if (SECOES[i].qs.some(erroDa)) {
        if (S.step !== i + 1) ir(i + 1);
        validar();
        return false;
      }
    }
    return true;
  }

  function validar() {
    var qs = SECOES[S.step - 1].qs, primeiro = null;
    qs.forEach(function (q) {
      var el = document.querySelector('.q[data-q="' + q.id + '"]');
      el.classList.remove("falta");
      var antigo = el.querySelector(".erro"); if (antigo) antigo.remove();
      var msg = erroDa(q);
      if (msg) {
        el.classList.add("falta");
        el.insertAdjacentHTML("beforeend", '<p class="erro" role="alert">' + msg + "</p>");
        if (!primeiro) primeiro = el;
      }
    });
    if (primeiro) {
      primeiro.scrollIntoView({ block: "center", behavior: "smooth" });
      var alvo = primeiro.querySelector("input,textarea");
      if (alvo) { try { alvo.focus({ preventScroll: true }); } catch (x) {} }
    }
    return !primeiro;
  }

  /* ─── Envio ─── */
  function mostrarErroEnvio(msg) {
    var e = $("#erroEnvio"); if (!e) return;
    e.textContent = msg; e.hidden = false;
  }
  function enviar() {
    if (enviando || enviado) return;
    // Uma repetição após timeout, inclusive depois de recarregar, usa a mesma tentativa.
    if (!S.tentativa) S.tentativa = novaTentativa();
    guardarRascunho();
    enviando = true;
    var bt = $("#btEnviar"); if (bt) { bt.disabled = true; bt.textContent = "Enviando..."; }
    var e = $("#erroEnvio"); if (e) e.hidden = true;

    var respostas = { formulario: "personalizado" };
    TODAS.forEach(function (q) {
      if (q.id === "nome" || q.id === "email" || q.id === "whats" || !visivel(q)) return;
      var v = S.a[q.id];
      respostas[q.id] = Array.isArray(v) ? v : texto(v).trim();
    });
    respostas.estudo_por_semana = estudoPorSemana(S.a);

    var body = {
      tipo: "diagnostico",
      diagnostico_id: S.tentativa,
      slug: "personalizado",
      nome: texto(S.a.nome).trim(),
      email: texto(S.a.email).trim(),
      whatsapp: normalizeWhats(texto(S.a.whats)),
      respostas: respostas,
      pagina: PAGINA,          // o CRM lê a vertical e a campanha por este endereço
      subfonte: PAGINA,
      pagina_origem: "/" + PAGINA + "/"
    };
    var utms = getUtms();
    for (var k in utms) if (utms.hasOwnProperty(k)) body[k] = utms[k];
    try {
      var sessao = window.dqCookies && window.dqCookies.sessaoUtm && window.dqCookies.sessaoUtm();
      if (sessao) body.utm_session_id = sessao;
    } catch (x) {}

    var ctl = new AbortController();
    var to = setTimeout(function () { ctl.abort(); }, 20000);
    fetch(SB + "/functions/v1/api-formulario", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal
    }).then(function (resp) {
      clearTimeout(to);
      if (!resp.ok) {
        return resp.json().catch(function () { return {}; }).then(function (r) {
          throw new Error(r.error || "Não foi possível enviar. Tente de novo em instantes.");
        });
      }
      return resp.json();
    }).then(function (res) {
      if (!res || res.success !== true || typeof res.lead_id !== "string" || !res.lead_id.trim() ||
          res.diagnostico_id !== body.diagnostico_id || S.tentativa !== body.diagnostico_id) {
        throw new Error("Não foi possível confirmar suas respostas. Tente novamente.");
      }
      try { if (window.dqCookies) window.dqCookies.gravarLead(res.lead_id); } catch (x) {}
      try {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: "DiagnosticCompleted", content_name: PAGINA, form_slug: "personalizado" });
      } catch (x) {}
      enviado = true; enviando = false;
      try { localStorage.removeItem(RASCUNHO); } catch (x) {}
      render(true);
    }).catch(function (err) {
      clearTimeout(to);
      enviando = false;
      var b = $("#btEnviar"); if (b) { b.disabled = false; b.textContent = "Enviar meu diagnóstico"; }
      mostrarErroEnvio(err && err.name === "AbortError" ? "A conexão demorou demais. Tente novamente."
        : (err && err.message) || "Não foi possível enviar. Tente de novo em instantes.");
    });
  }

  /* ─── Eventos ─── */
  document.addEventListener("input", function (e) {
    var id = e.target && e.target.getAttribute && e.target.getAttribute("data-id");
    if (!id) return;
    var q = qPor(id);
    var anterior = S.a[id];
    if (q.t === "multi") {
      var marc = document.querySelectorAll('input[name="' + id + '"]:checked'), arr = [];
      for (var i = 0; i < marc.length; i++) arr.push(marc[i].value);
      S.a[id] = arr;
    } else if (q.t === "tel") {
      e.target.value = formatWhats(e.target.value);
      S.a[id] = e.target.value;
    } else {
      S.a[id] = e.target.value;
    }
    if (JSON.stringify(anterior) !== JSON.stringify(S.a[id])) delete S.tentativa;
    var el = e.target.closest(".q");
    if (el) { el.classList.remove("falta"); var er = el.querySelector(".erro"); if (er) er.remove(); }
    condicoes();
    $("#lado").innerHTML = fichaHTML();
    guardarRascunho();
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ir]");
    if (b) { ir(+b.getAttribute("data-ir")); return; }
    if (e.target.closest && e.target.closest("[data-comecar]")) ir(Math.max(1, S.max));
  });
  document.addEventListener("submit", function (e) {
    e.preventDefault();
    if (enviando || enviado) return;
    if (S.step < SECOES.length) {
      if (validar()) ir(S.step + 1);
    } else if (validarTudo()) {
      enviar();
    }
  });

  /* ─── Início ─── */
  function boot() {
    lerRascunho();
    render(false);
    // visita da página (não bloqueia nada)
    try {
      fetch(SB + "/rest/v1/rpc/fn_registrar_visita", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: ANON, Authorization: "Bearer " + ANON },
        body: JSON.stringify({ p_pagina: PAGINA })
      }).catch(function () {});
    } catch (x) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
