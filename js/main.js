/* Entrada, menu e entradas das seções */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), limita = v => Math.min(1, Math.max(0, v));
  const suave = (a, b, x) => { x = limita((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* títulos em palavras; quem usa leitor de tela continua ouvindo a frase inteira */
  $$('[data-palavras]').forEach(el => {
    const fala = Object.assign(document.createElement('span'), { className: 'so-leitor', textContent: el.textContent }), v = document.createElement('span');
    v.setAttribute('aria-hidden', 'true');
    el.textContent.split(/\s+/).filter(Boolean).forEach((p, i) => {
      const s = document.createElement('span'); s.className = 'palavra'; s.style.setProperty('--i', i);
      s.append(Object.assign(document.createElement('span'), { textContent: p })); v.append(s, ' ');
    });
    el.replaceChildren(fala, v);
  });
  const olho = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { if (e.intersectionRatio >= .18 || e.intersectionRect.height > innerHeight * .4) e.target.classList.add('dentro'); } else e.target.classList.remove('dentro');
  }), { threshold: [0, .18, .4] });
  $$('[data-surge],[data-acende],[data-ato]').forEach(e => olho.observe(e));
  $$('[data-com]').forEach(a => a.addEventListener('click', () => dispatchEvent(new CustomEvent('pedido', { detail: { artista: a.dataset.com } }))));

  /* ---------- entrada: ao rolar, o nome se abre para os lados e a câmera chega perto do dragão ---------- */
  const topo = $('[data-topo]'), cab = $('[data-cabecalho]'), convite = $('[data-convite]'), plano = $('.topo-video', topo), pausa = $('[data-pausa]');
  let parado = false, naTela = true, feito = -1;
  pausa.hidden = calmo.matches;
  pausa.addEventListener('click', () => { parado = !parado; pausa.classList.toggle('parado', parado); pausa.setAttribute('aria-label', parado ? 'Continuar o movimento' : 'Pausar o movimento'); });
  topo.classList.toggle('viva', !calmo.matches);
  let atual = 0, antes = 0;
  const quadro = t => {
    requestAnimationFrame(quadro); if (!naTela) { antes = t; return; }
    const r = topo.getBoundingClientRect(), p = limita(-r.top / Math.max(1, r.height - innerHeight));
    atual += (p - atual) * (1 - Math.exp(-Math.min(60, t - antes) / 80)); antes = t; if (Math.abs(p - atual) < .0005) atual = p;
    cab.classList.toggle('passou', r.bottom < innerHeight * .95);
    if (feito === atual || calmo.matches) return; feito = atual;
    plano.style.transform = `scale(${(1 + suave(0, 1, atual) * .3).toFixed(4)})`; topo.style.setProperty('--v', suave(.04, .85, atual).toFixed(4));
    const o = 1 - suave(.35, .7, atual); convite.style.opacity = o; convite.inert = o < .3;
  };
  requestAnimationFrame(quadro);
  new IntersectionObserver(([e]) => { naTela = e.isIntersecting; if (!naTela) cab.classList.add('passou'); }).observe(topo);

  /* ---------- tatuadores: a cena fica parada enquanto passam as três tatuagens de cada um ---------- */
  const atos = $$('[data-ato]');
  if (!calmo.matches) {
    let pede = 0;
    const mede = () => {
      pede = 0; const h = innerHeight;
      atos.forEach((a, i) => {
        const r = a.getBoundingClientRect(); if (r.top > h * 1.2 || r.bottom < -h) return;
        const e = limita((1 - r.top / h) * 1.15), p = limita(-r.top / Math.max(1, r.height - h)), n = Math.min(2, Math.floor(p * 3));
        a.style.setProperty('--e', e.toFixed(3));
        if (a.n !== n) { a.n = n; a.querySelectorAll('figure').forEach((f, k) => f.classList.toggle('on', k === n)); }
      });
    };
    addEventListener('scroll', () => { pede ||= requestAnimationFrame(mede); }, { passive: true }); addEventListener('resize', mede); mede();
  }
})();
