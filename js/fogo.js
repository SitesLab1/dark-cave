/* Do papel para a pele: cada foto queima pelas bordas e mostra a próxima */
(() => {
  const sec = document.querySelector('[data-queima]'), tela = sec.querySelector('canvas'), itens = [...sec.querySelectorAll('li')], fotos = itens.map(i => i.querySelector('img'));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = tela.getContext('2d'), MW = 432, MH = 243, novo = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const masc = novo(MW, MH), brasa = novo(MW, MH), camada = novo(1280, 720), mg = masc.getContext('2d'), bg = brasa.getContext('2d'), cg = camada.getContext('2d');
  const mi = mg.createImageData(MW, MH), bi = bg.createImageData(MW, MH), mapas = [];
  /* mapa de queima: ruído em várias escalas mais a distância do ponto onde o fogo começa */
  const mapa = (sx, sy, semente) => {
    const f = new Float32Array(MW * MH), h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + semente) * 43758.5453; return s - Math.floor(s); };
    const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
    let mn = 9, mx = -9;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      let v = 0, a = .5, e = 5.5 / MW; for (let o = 0; o < 6; o++) { v += n(x * e, y * e) * a; a *= .52; e *= 2.05; }
      v = v * .95 + Math.hypot((x / MW - sx) * 1.6, y / MH - sy) * .62; f[y * MW + x] = v; mn = Math.min(mn, v); mx = Math.max(mx, v);
    }
    for (let i = 0; i < f.length; i++) f[i] = (f[i] - mn) / (mx - mn); return f;
  };
  const queima = (f, t) => {
    const m = mi.data, b = bi.data;
    for (let i = 0, k = 3; i < f.length; i++, k += 4) {
      const d = t - f[i]; m[k] = d <= 0 ? 0 : d > .012 ? 255 : d * 21250;
      if (d > -.05 && d < .035) { // carvão na frente do fogo, brasa na borda
        const c = d < 0 ? 1 + d / .05 : 0, q = d < 0 ? Math.max(0, 1 + d / .014) : 1 - d / .035;
        b[k - 3] = 255 * Math.min(1, q * 1.7); b[k - 2] = 105 * q * q + 95 * q ** 5; b[k - 1] = 12 * q + 90 * q ** 8; b[k] = 255 * Math.max(c * .92, q);
      } else b[k] = 0;
    }
    mg.putImageData(mi, 0, 0); bg.putImageData(bi, 0, 0);
  };
  /* a tela acompanha os pixels do monitor, para a foto nunca ser ampliada */
  let L = 1280, A = 720;
  const mede = () => {
    const d = Math.min(devicePixelRatio || 1, 2), w = tela.clientWidth * d, h = tela.clientHeight * d, k = Math.min(1, 2688 / Math.max(w, h)); if (!w || !h) return;
    L = Math.round(w * k); A = Math.round(h * k); if (tela.width === L && tela.height === A) return;
    tela.width = camada.width = L; tela.height = camada.height = A; g.imageSmoothingQuality = cg.imageSmoothingQuality = 'high'; ultimo = -1;
  };
  const prontas = [], cobre = (c, i) => { const im = prontas[i], e = Math.max(L / im.width, A / im.height), w = im.width * e, h = im.height * e; c.drawImage(im, (L - w) * (fotos[i].dataset.foco || .5), (A - h) * .42, w, h); };
  const mapaDe = i => mapas[i] ||= mapa([.82, .12][i], [.1, .95][i], i * 9 + 3);
  let ultimo = -1, atual = 0, naTela = false, antes = 0, pronta = false;
  const limita = v => Math.min(1, Math.max(0, v));
  const pinta = p => {
    const i = Math.min(fotos.length - 2, Math.floor(p)), t = limita((p - i - .28) / .62);
    g.globalCompositeOperation = 'source-over'; cobre(g, t >= 1 ? i + 1 : i);
    if (t > 0 && t < 1) {
      queima(mapaDe(i), t * 1.06 - .02);
      cg.globalCompositeOperation = 'copy'; cg.drawImage(masc, 0, 0, L, A); cg.globalCompositeOperation = 'source-in'; cobre(cg, i + 1);
      g.drawImage(camada, 0, 0); g.drawImage(brasa, 0, 0, L, A);
    }
    const vale = t > .5 ? i + 1 : i; itens.forEach((e, k) => e.classList.toggle('vale', k === vale));
  };
  const quadro = t => {
    if (!naTela) return; requestAnimationFrame(quadro);
    const r = sec.getBoundingClientRect(), a = limita(-r.top / (r.height - innerHeight)) * (fotos.length - 1);
    atual += (a - atual) * (1 - Math.exp(-Math.min(60, t - antes) / 100)); antes = t;
    if (sec.classList.contains('viva') && Math.abs(atual - ultimo) > .0006) { ultimo = atual; pinta(atual); }
  };
  new IntersectionObserver(([e], o) => {
    if (e.isIntersecting && !pronta) { pronta = true; fotos.forEach(f => { f.loading = 'eager'; }); Promise.all(fotos.map((f, i) => f.decode().then(() => createImageBitmap(f)).then(b => { prontas[i] = b; }))).then(() => { [0, 1].forEach(i => setTimeout(mapaDe, 200 + i * 200, i)); sec.classList.add('viva'); mede(); ultimo = -1; addEventListener('resize', mede); }).catch(() => { pronta = false; }); }
    const v = e.isIntersecting; if (v && !naTela) { naTela = true; requestAnimationFrame(quadro); } naTela = v;
  }, { rootMargin: '150% 0px' }).observe(sec);
})();
