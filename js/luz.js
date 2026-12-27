/* Estúdio no escuro: puxar a cordinha acende cada sala */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, salas = [...document.querySelectorAll('[data-sala]')];
  const troca = (s, sim = !s.classList.contains('acesa')) => { s.classList.toggle('acesa', sim); s.querySelector('.fio').setAttribute('aria-pressed', sim); };
  salas.forEach(s => {
    const fio = s.querySelector('.fio'); let y0 = null, d = 0, mexeu = false;
    const solta = () => {
      if (y0 === null) return; y0 = null; const de = d; d = 0; fio.style.setProperty('--puxa', '0px');
      if (de > 26) { troca(s); mexeu = true; }
    };
    fio.addEventListener('pointerdown', e => { y0 = e.clientY; mexeu = false; fio.setPointerCapture(e.pointerId); fio.classList.add('presa'); });
    fio.addEventListener('pointermove', e => { if (y0 !== null) { d = Math.max(0, e.clientY - y0); d = d < 60 ? d : 60 + (d - 60) * .25; fio.style.setProperty('--puxa', `${d}px`); } });
    ['pointerup', 'pointercancel'].forEach(n => fio.addEventListener(n, () => { fio.classList.remove('presa'); solta(); }));
    fio.addEventListener('click', () => { if (mexeu) { mexeu = false; return; } fio.classList.add('presa'); fio.style.setProperty('--puxa', '34px'); setTimeout(() => { fio.classList.remove('presa'); fio.style.setProperty('--puxa', '0px'); troca(s); }, calmo ? 0 : 150); });
  });
  if (calmo) { salas.forEach(s => troca(s, true)); return; }
  /* a sala do meio acende sozinha ao chegar e apaga na volta, até a pessoa mexer nela */
  const meio = salas[1]; let espera = 0, dela = false; meio.querySelector('.fio').addEventListener('click', e => { if (e.isTrusted) dela = true; });
  new IntersectionObserver(l => {
    const e = l.at(-1); if (dela) return;
    if (e.intersectionRatio >= .5) { clearTimeout(espera); espera = setTimeout(() => { if (!dela && !meio.classList.contains('acesa')) meio.querySelector('.fio').click(); }, 700); }
    else if (e.intersectionRatio < .15 && e.boundingClientRect.top > 0) { clearTimeout(espera); troca(meio, false); }
  }, { threshold: [0, .15, .5] }).observe(meio);
})();
