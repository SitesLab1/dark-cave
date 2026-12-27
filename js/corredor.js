/* Corredor de pedra: a rolagem anda, as tatuagens estão penduradas no caminho */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), SAI = 'cubic-bezier(.23,1,.32,1)', limita = v => Math.min(1, Math.max(0, v));
  const sec = $('[data-corredor]'), cena = $('.corredor-cena', sec), quadros = $$('.quadro', sec), paradas = $$('[data-para]', sec), botoes = quadros.map(q => $('button', q));

  if (!calmo.matches) {
    sec.classList.add('anda');
    const PASSO = .64, itens = [];
    /* z em "olhares": 1 é a distância em que a foto fica no tamanho certo */
    itens.push({ el: $('h2', sec), z: .95, x: 0, y: -.03 });
    quadros.forEach((el, i) => itens.push({ el, z: 1.75 + i * PASSO, x: (i % 2 ? 1 : -1) * (.235 + (i % 3) * .018), y: [.0, -.05, .05, -.02][i % 4], obra: i }));
    const ultimo = 1.75 + 11 * PASSO;
    itens.push({ el: $('.sua', sec), z: ultimo + 1.05, x: 0, y: 0 });
    for (let i = 0, z = .8; z < ultimo + 1.9; i++, z += PASSO * 1.5) {
      const el = new Image(); el.src = `img/arco-${i % 3 + 1}.webp`; el.alt = ''; el.className = 'arco'; if (i % 2) el.dataset.vira = 1; $('.quadros', sec).before(el);
      itens.push({ el, z, x: 0, y: 0, arco: true });
    }
    itens.sort((a, b) => a.z - b.z).forEach((o, i) => { o.el.style.zIndex = 200 - i; });
    const FIM = ultimo + .2; let L, A, cam = -1, naTela = false, mx = 0, my = 0, ax = 0, ay = 0, antes = 0;
    const mede = () => { L = cena.clientWidth; A = cena.clientHeight; };
    const alvo = () => { const r = sec.getBoundingClientRect(); return limita(-r.top / (r.height - A)) * FIM; };
    const pinta = () => {
      for (const o of itens) {
        const d = o.z - cam, perto = o.arco ? .3 : .34;
        if (d < perto || d > 4.4) { if (!o.some) { o.el.style.visibility = 'hidden'; o.some = 1; } continue; }
        const s = 1 / d, estreita = L < 768 ? .6 : 1, x = (o.x * estreita * L - ax * 46) * s, y = (o.y * A - ay * 26) * s;
        const longe = limita((4.4 - d) / 1.9); o.some = 0;
        o.el.style.cssText = `z-index:${o.el.style.zIndex};visibility:visible;opacity:${(o.arco ? longe : longe * limita((d - perto) / .16)).toFixed(3)};transform:translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(s * (o.el.dataset.vira ? -1 : 1)).toFixed(4)},${s.toFixed(4)})` + (o.el.style.getPropertyValue('--a') ? `;--a:${o.el.style.getPropertyValue('--a')}` : '');
      }
      let ativo = null, menor = 9; for (const o of itens) if (o.obra !== undefined) { const d = Math.abs(o.z - cam - .95); if (d < menor) { menor = d; ativo = o.el; } }
      paradas.forEach(b => b.classList.toggle('aqui', cam > .35 && b.dataset.para === ativo.dataset.de));
    };
    const quadro = t => {
      if (!naTela) return; requestAnimationFrame(quadro);
      const k = 1 - Math.exp(-Math.min(60, t - antes) / 110), a = alvo(); antes = t;
      if (Math.abs(a - cam) + Math.abs(mx - ax) + Math.abs(my - ay) < .0008) return;
      cam += (a - cam) * k; ax += (mx - ax) * k * .5; ay += (my - ay) * k * .5; pinta();
    };
    mede(); cam = alvo(); pinta();
    new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !naTela) { naTela = v; antes = performance.now(); requestAnimationFrame(quadro); } naTela = v; }).observe(sec);
    addEventListener('resize', () => { mede(); pinta(); });
    if (matchMedia('(hover: hover)').matches) cena.addEventListener('pointermove', e => { mx = e.clientX / L * 2 - 1; my = e.clientY / A * 2 - 1; });
    const leva = (z, jeito) => { const y = sec.getBoundingClientRect().top + scrollY + limita((z - .95) / FIM) * (sec.offsetHeight - A); scrollTo({ top: y, behavior: jeito }); };
    paradas.forEach(b => b.addEventListener('click', () => leva(itens.find(o => o.obra !== undefined && o.el.dataset.de === b.dataset.para).z, 'smooth')));
    botoes.forEach(b => b.addEventListener('focus', () => { if (b.matches(':focus-visible')) leva(itens.find(o => o.el === b.parentElement).z, 'instant'); }));
  } else $('.paradas', sec).hidden = true;

  /* foto ampliada */
  const visor = $('[data-visor]'), foto = $('[data-visor-img]'), nome = $('#visor-nome'), texto = $('[data-visor-texto]');
  let atual;
  const mostra = b => {
    atual = b; const d = b.dataset, i = $('img', b);
    foto.src = i.src; foto.width = i.width; foto.alt = `${d.nome}, tatuagem ${d.estilo.toLowerCase()}, ${d.lugar}`;
    nome.textContent = d.nome; texto.textContent = `${d.estilo}, por ${d.por}. Lugar: ${d.lugar}.`;
  };
  const anda = n => {
    mostra(botoes[(botoes.indexOf(atual) + n + botoes.length) % botoes.length]);
    if (!calmo.matches) foto.animate([{ opacity: 0, transform: `translateX(${n * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: SAI });
  };
  botoes.forEach(b => b.addEventListener('click', () => {
    const de = b.getBoundingClientRect(); mostra(b); visor.showModal(); if (calmo.matches) return;
    const v = visor.getBoundingClientRect(), k = Math.max(.2, de.width / v.width);
    visor.animate([{ opacity: 0, transform: `translate(${de.left + de.width / 2 - v.left - v.width / 2}px,${de.top + de.height / 2 - v.top - v.height / 2}px) scale(${k})` }, { opacity: 1, offset: .4 }, { opacity: 1, transform: 'none' }], { duration: 380, easing: SAI });
  }));
  $$('[data-visor-anda]').forEach(b => b.addEventListener('click', () => anda(+b.dataset.visorAnda)));
  $('[data-visor-fecha]').addEventListener('click', () => visor.close());
  visor.addEventListener('click', e => { if (e.target === visor) visor.close(); });
  visor.addEventListener('keydown', e => { if (e.key === 'ArrowRight') anda(1); if (e.key === 'ArrowLeft') anda(-1); });
  let x0 = null; const caixa = $('.visor-foto');
  caixa.addEventListener('pointerdown', e => { x0 = e.clientX; });
  caixa.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) anda(e.clientX < x0 ? 1 : -1); x0 = null; });
  caixa.addEventListener('dragstart', e => e.preventDefault());
  $('[data-visor-quero]').addEventListener('click', () => {
    const d = atual.dataset; visor.close();
    dispatchEvent(new CustomEvent('pedido', { detail: { artista: d.peca.slice(0, -2), peca: { nome: d.nome, por: d.por, img: `img/trabalho-${d.peca}-560.webp` } } }));
    $('#pedido').scrollIntoView({ behavior: 'auto' });
  });
})();
