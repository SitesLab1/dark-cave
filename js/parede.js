/* Parede de desenhos: a pedra fica escura e a lanterna mostra o que está riscado nela. Tudo numa tela única, para não pesar. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const gruta = $('[data-gruta]'), tela = $('canvas', gruta), g = tela.getContext('2d'), botoes = $$('.desenhos button', gruta);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), pontos = $$('.achados i'), conta = $('[data-conta]');
  const leva = detail => dispatchEvent(new CustomEvent('pedido', { detail }));
  botoes.forEach(b => b.addEventListener('click', () => {
    leva({ artista: b.dataset.de, peca: { nome: b.dataset.nome, por: b.dataset.por, img: $('img', b).getAttribute('src') } });
    $('#pedido').scrollIntoView({ behavior: calmo.matches ? 'auto' : 'smooth' });
  }));
  const pinta = () => {
    const n = achou.size; pontos.forEach((p, i) => p.classList.toggle('sim', i < n));
    conta.textContent = n === botoes.length ? 'Você achou todos' : `${n} de ${botoes.length} desenhos`;
  };
  const achou = new Set();
  if (calmo.matches) { botoes.forEach((_, i) => achou.add(i)); pinta(); tela.remove(); return; }

  const pedra = new Image(), clara = document.createElement('canvas'), escura = document.createElement('canvas'), facho = document.createElement('canvas');
  let L = 0, A = 0, R = 0, k = 1, alvo = null, x = 0, y = 0, ultimo = -1e4, naTela = false, quadro = 0, tudo = 0, lugares = [];
  const cobre = c => {
    const e = Math.max(L / pedra.naturalWidth, A / pedra.naturalHeight), w = pedra.naturalWidth * e, h = pedra.naturalHeight * e;
    c.drawImage(pedra, (L - w) / 2, (A - h) / 2, w, h);
  };
  const prepara = () => {
    const q = gruta.getBoundingClientRect(); if (!q.width || !pedra.naturalWidth) return;
    k = Math.min(devicePixelRatio || 1, 1.5); L = q.width; A = q.height; R = Math.max(230, Math.min(400, L * .24));
    for (const c of [tela, clara, escura]) { c.width = L * k; c.height = A * k; }
    lugares = botoes.map(b => { const r = b.getBoundingClientRect(); return { x: r.left - q.left + r.width / 2, y: r.top - q.top + r.height / 2, w: r.width, h: r.height }; });
    const c = clara.getContext('2d'), e = escura.getContext('2d');
    c.scale(k, k); cobre(c); c.globalCompositeOperation = 'multiply';
    botoes.forEach((b, i) => {
      const m = $('img', b), l = lugares[i], z = Math.min(l.w / m.naturalWidth, l.h / m.naturalHeight), w = m.naturalWidth * z, h = m.naturalHeight * z;
      // a pedra é limpa atrás do desenho, para o traço ler bem
      c.globalCompositeOperation = 'soft-light'; const o = Math.max(w, h) * .66, v = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, o); v.addColorStop(0, 'rgb(255 236 200/.95)'); v.addColorStop(.7, 'rgb(255 226 180/.7)'); v.addColorStop(1, 'rgb(255 220 170/0)');
      c.fillStyle = v; c.fillRect(l.x - o, l.y - o, o * 2, o * 2); c.globalCompositeOperation = 'screen'; c.globalAlpha = .34; c.fillRect(l.x - o, l.y - o, o * 2, o * 2); c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over'; for (let n = 0; n < 2; n++) c.drawImage(m, l.x - w / 2, l.y - h / 2, w, h); // duas passadas: tinta mais cheia
    });
    e.scale(k, k); cobre(e); e.globalCompositeOperation = 'multiply'; e.fillStyle = '#211d1b'; e.fillRect(0, 0, L, A);
    facho.width = facho.height = R * 2 * k;
    if (!x) { x = L * .3; y = A * .4; }
  };
  const recorte = document.createElement('canvas');
  const desenha = t => {
    quadro = 0; if (!naTela) return;
    // sem mouse nem dedo por perto, a lanterna passeia de desenho em desenho
    if (t - ultimo > 2600 && lugares.length) { const i = Math.floor(t / 2100) % lugares.length, l = lugares[(i * 5 + 1) % lugares.length]; alvo = { x: l.x + Math.sin(t / 700) * 26, y: l.y + Math.cos(t / 900) * 18 }; }
    if (alvo) { const f = t - ultimo > 2600 ? .035 : .16; x += (alvo.x - x) * f; y += (alvo.y - y) * f; }
    const treme = 1 + Math.sin(t / 91) * .012 + Math.sin(t / 37) * .008, r = R * treme;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(escura, 0, 0);
    if (tudo > 0) { g.globalAlpha = tudo * .5; g.drawImage(clara, 0, 0); g.globalAlpha = 1; }
    const f = facho.getContext('2d'), w = facho.width; f.globalCompositeOperation = 'copy';
    f.drawImage(clara, (x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k, 0, 0, w, w);
    f.globalCompositeOperation = 'destination-in'; const v = f.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    v.addColorStop(0, '#000'); v.addColorStop(.42, 'rgb(0 0 0/.94)'); v.addColorStop(.74, 'rgb(0 0 0/.36)'); v.addColorStop(1, 'transparent'); f.fillStyle = v; f.fillRect(0, 0, w, w);
    g.drawImage(facho, (x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k);
    lugares.forEach((l, i) => { if (!achou.has(i) && Math.hypot(l.x - x, l.y - y) < R * .34) { achou.add(i); pinta(); } });
    if (achou.size === botoes.length && tudo < 1) tudo = Math.min(1, tudo + .008);
    quadro = requestAnimationFrame(desenha);
  };
  const acorda = () => { if (naTela) quadro ||= requestAnimationFrame(desenha); };
  const aponta = e => { const q = gruta.getBoundingClientRect(); alvo = { x: e.clientX - q.left, y: e.clientY - q.top }; ultimo = performance.now(); };
  gruta.addEventListener('pointermove', aponta, { passive: true }); gruta.addEventListener('pointerdown', aponta, { passive: true });
  botoes.forEach((b, i) => b.addEventListener('focus', () => { if (lugares[i]) { alvo = { x: lugares[i].x, y: lugares[i].y }; ultimo = performance.now() + 6000; } }));
  pedra.src = innerWidth < 768 ? 'img/parede-900.webp' : 'img/parede-1672.webp';
  Promise.all([pedra, ...botoes.map(b => $('img', b))].map(m => m.decode())).then(() => {
    prepara(); gruta.classList.add('viva'); pinta();
    new IntersectionObserver(([e]) => { naTela = e.isIntersecting; acorda(); }).observe(gruta);
    let espera; addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(prepara, 160); });
  }).catch(() => tela.remove());
})();
