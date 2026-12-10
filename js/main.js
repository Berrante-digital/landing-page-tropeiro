/* TROPEIRO — landing page
   Sem dependências. Ajuste as configurações abaixo antes de publicar. */

const CONFIG = {
  whatsappNumber: '5531997266055',

  // PENDÊNCIA: endpoint que recebe o formulário de diagnóstico (ex.: Formspree, RD Station, webhook).
  // Enquanto estiver vazio, o formulário NÃO exibe "recebido": ele abre o WhatsApp com os dados preenchidos.
  formEndpoint: '',

  // PENDÊNCIA: URL da política de privacidade. Vazio = link desativado.
  privacyUrl: '',

  // SIMULAÇÃO: endereços provisórios das lojas.
  // Substituir pelos links oficiais quando o app for publicado.
  stores: {
    ios: 'https://apps.apple.com/br/app/tropeiro-app/id0000000000',
    android: 'https://play.google.com/store/apps/details?id=br.com.tropeiroagro.app'
  },

  // Mensagens do WhatsApp por origem do clique
  whatsappMessages: {
    servico: 'Olá! Vim pelo site da Tropeiro e quero falar com um especialista sobre as compras da minha operação.',
    diagnostico: 'Olá! Vim pelo site da Tropeiro e quero descobrir como comprar melhor para a minha operação.',
    geral: 'Olá! Vim pelo site da Tropeiro e gostaria de conversar.'
  }
};

/* ---------- Mensuração ----------
   Envia eventos para Google Tag Manager (dataLayer) e/ou GA4 (gtag), se estiverem instalados.
   PENDÊNCIA: instalar a ferramenta de analytics escolhida no <head>. */
function track(event, params = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
  if (typeof window.gtag === 'function') window.gtag('event', event, params);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-track]');
  if (!el) return;
  track(el.dataset.track, {
    local: el.dataset.trackLocal || '',
    destino: el.getAttribute('href') || '',
    texto: el.textContent.trim().replace(/\s+/g, ' ')
  });
});

/* ---------- Ano corrente ---------- */
document.getElementById('ano').textContent = new Date().getFullYear();

/* ---------- WhatsApp contextual ---------- */
function waLink(text) {
  return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
document.querySelectorAll('[data-wa]').forEach((a) => {
  const msg = CONFIG.whatsappMessages[a.dataset.wa] || CONFIG.whatsappMessages.geral;
  a.href = waLink(msg);
  a.target = '_blank';
  a.rel = 'noopener';
});

/* ---------- Baixe o app: iPhone/iPad → App Store; demais → Google Play ---------- */
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
document.querySelectorAll('.js-app-download').forEach((a) => {
  a.href = isIOS ? CONFIG.stores.ios : CONFIG.stores.android;
  a.dataset.trackLocal = `${a.dataset.trackLocal || ''}_${isIOS ? 'ios' : 'android'}`;
});

/* ---------- Números subindo (seção Resultados) ----------
   O valor final já está no HTML; a animação só roda se o navegador suportar e o
   visitante não tiver pedido movimento reduzido. */
const counters = document.querySelectorAll('[data-count]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
  const fmt = (el, n) => `${el.dataset.prefix || ''}${n}${el.dataset.suffix || ''}`;
  const run = (el) => {
    const target = Number(el.dataset.count);
    const duration = 1600;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3); // desacelera no final
      el.textContent = fmt(el, Math.round(target * eased));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  counters.forEach((el) => { el.textContent = fmt(el, 0); });
  const co = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      run(en.target);
      co.unobserve(en.target);
    });
  }, { threshold: 0.6 });
  counters.forEach((el) => co.observe(el));
}

/* ---------- Política de privacidade ---------- */
document.querySelectorAll('.js-privacy').forEach((a) => {
  if (CONFIG.privacyUrl) {
    a.href = CONFIG.privacyUrl;
    a.target = '_blank';
    a.rel = 'noopener';
  } else {
    // Sem URL definida: mantém o texto, sem link quebrado.
    const span = document.createElement('span');
    span.textContent = a.textContent;
    span.dataset.pending = 'politica-privacidade';
    a.replaceWith(span);
  }
});

/* ---------- Formulário de diagnóstico ---------- */
const form = document.getElementById('form-diagnostico');
if (form) {
  const statusBox = form.querySelector('.form__status');
  const submitBtn = form.querySelector('button[type="submit"]');
  const f = form.elements;

  // Máscara simples de telefone: (31) 9 9726-6055
  f.whatsapp.addEventListener('input', () => {
    const d = f.whatsapp.value.replace(/\D/g, '').slice(0, 11);
    let out = d;
    if (d.length > 2) out = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length === 11) out = `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
    else if (d.length > 6) out = `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    f.whatsapp.value = out;
  });

  const setError = (input, show) => {
    const err = document.getElementById(`${input.id}-err`);
    input.setAttribute('aria-invalid', String(show));
    if (show) input.setAttribute('aria-describedby', err.id); else input.removeAttribute('aria-describedby');
    err.hidden = !show;
  };

  const showStatus = (html, isError = false) => {
    statusBox.innerHTML = html;
    statusBox.classList.toggle('is-error', isError);
    statusBox.hidden = false;
    statusBox.focus();
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const digits = f.whatsapp.value.replace(/\D/g, '');
    const email = f.email.value.trim();
    const checks = [
      [f.nome, f.nome.value.trim().length >= 3],
      [f.whatsapp, digits.length >= 10 && digits.length <= 11],
      [f.email, !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)],
      [f.tipo, Boolean(f.tipo.value)],
      [f.volume, Boolean(f.volume.value)]
    ];
    checks.forEach(([input, ok]) => setError(input, !ok));
    const firstBad = checks.find(([, ok]) => !ok);
    if (firstBad) { firstBad[0].focus(); return; }

    const data = {
      nome: f.nome.value.trim(),
      whatsapp: f.whatsapp.value,
      email,
      tipo_operacao: f.tipo.value,
      volume_mensal: f.volume.value,
      mensagem: f.mensagem.value.trim(),
      pagina: location.href
    };

    if (CONFIG.formEndpoint) {
      submitBtn.disabled = true;
      try {
        const res = await fetch(CONFIG.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        track('form_submit', { formulario: 'diagnostico', tipo_operacao: data.tipo_operacao, volume_mensal: data.volume_mensal });
        form.reset();
        showStatus('<strong>Recebido.</strong> Sua solicitação chegou até nós. Em breve, um especialista TROPEIRO entra em contato pelo seu WhatsApp para agendar o diagnóstico.');
      } catch (err) {
        track('form_error', { formulario: 'diagnostico', motivo: String(err) });
        showStatus(`Não foi possível enviar agora. Tente novamente ou <a href="${waLink('Quero agendar meu Diagnóstico TROPEIRO')}" target="_blank" rel="noopener">fale pelo WhatsApp</a>.`, true);
      } finally {
        submitBtn.disabled = false;
      }
      return;
    }

    // Sem integração configurada: encaminha pelo WhatsApp, sem simular envio.
    const texto = [
      'Quero agendar meu Diagnóstico TROPEIRO.',
      `Nome: ${data.nome}`,
      `WhatsApp: ${data.whatsapp}`,
      data.email ? `E-mail: ${data.email}` : '',
      `Tipo de operação: ${data.tipo_operacao}`,
      `Volume mensal de compras: ${data.volume_mensal}`,
      data.mensagem ? `Sobre a operação: ${data.mensagem}` : ''
    ].filter(Boolean).join('\n');
    const link = waLink(texto);
    track('form_whatsapp', { formulario: 'diagnostico', tipo_operacao: data.tipo_operacao, volume_mensal: data.volume_mensal });
    window.open(link, '_blank', 'noopener');
    showStatus(`Abrimos o WhatsApp com a sua solicitação. <strong>Para concluir, toque em enviar no WhatsApp.</strong> Se a conversa não abriu, <a href="${link}" target="_blank" rel="noopener">clique aqui</a>.`);
  });
}

/* ---------- Cabeçalho ---------- */
const header = document.querySelector('.header');
const toggle = document.querySelector('.header__toggle');
const nav = document.getElementById('nav');

const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  toggle.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
}
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
});
window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });

/* Item ativo no menu */
const navLinks = [...nav.querySelectorAll('ul a')];
const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => {
        if (a.getAttribute('href') === `#${en.target.id}`) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => io.observe(s));
}
