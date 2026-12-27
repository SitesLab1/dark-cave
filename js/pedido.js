/* Pedido guiado. Nada sai do aparelho: não há envio, e a foto só é mostrada na tela. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), guia = $('[data-guia]'), campo = guia.elements;
  const REGIOES = { ombro: 'Ombro', peito: 'Peito', clavicula: 'Clavícula', braco: 'Braço', antebraco: 'Antebraço', costas: 'Costas', costela: 'Costela', coxa: 'Coxa', panturrilha: 'Panturrilha' };
  const NOMES = { nara: 'Nara', caio: 'Caio', yuri: 'Yuri', livia: 'Lívia' };
  const p = { regiao: '', artista: '', peca: null, foto: '', dia: null, hora: '' };
  let passo = 1, pronto = false;

  /* 1. lugar */
  const caixa = $('[data-regioes]');
  const corpo = () => campo.corpo.value, fotoRegiao = r => `img/regiao-${corpo() === 'f' ? 'f-' : ''}${r}-400.webp`;
  const montaRegioes = () => {
    const f = corpo() === 'f';
    if (p.regiao === (f ? 'peito' : 'clavicula')) p.regiao = '';
    caixa.replaceChildren(...Object.keys(REGIOES).filter(r => r !== (f ? 'peito' : 'clavicula')).map(r => {
      const l = document.createElement('label'), i = document.createElement('input'), m = new Image(400, 400), s = document.createElement('span');
      l.className = 'regiao'; i.type = 'radio'; i.name = 'regiao'; i.value = r; i.checked = r === p.regiao; m.alt = ''; m.loading = 'lazy'; m.src = fotoRegiao(r); s.textContent = REGIOES[r];
      l.append(i, m, s); return l;
    }));
  };
  guia.addEventListener('change', e => {
    const { name, value } = e.target;
    if (name === 'corpo') { montaRegioes(); if (!calmo.matches) $$('.regiao img', caixa).forEach((m, i) => m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: i * 25, fill: 'backwards' })); }
    if (name === 'regiao') { p.regiao = value; campo.outro.value = ''; }
    if (name === 'artista') p.artista = value;
    atualiza();
  });
  guia.addEventListener('input', e => {
    if (e.target.name === 'outro' && e.target.value.trim()) { p.regiao = ''; $$('[name=regiao]', caixa).forEach(i => { i.checked = false; }); }
    atualiza();
  });

  /* 2. ideia */
  const solta = $('[data-solta]'), arquivo = $('#exemplo'), vazia = $('[data-solta-vazia]'), cheia = $('[data-solta-cheia]'), parecido = $('[data-parecido]');
  const recebe = f => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp|gif|avif|bmp)$/.test(f.type)) return diz('Esse arquivo não abre aqui. Tente uma foto em JPG ou PNG.');
    if (p.foto) URL.revokeObjectURL(p.foto);
    p.foto = URL.createObjectURL(f); $('img', cheia).src = p.foto; vazia.hidden = true; cheia.hidden = false; atualiza();
  };
  arquivo.addEventListener('change', () => { recebe(arquivo.files[0]); arquivo.value = ''; });
  $('button', cheia).addEventListener('click', () => arquivo.click());
  for (const t of ['dragover', 'dragleave', 'drop']) solta.addEventListener(t, e => { e.preventDefault(); solta.classList.toggle('em-cima', t === 'dragover'); if (t === 'drop') recebe(e.dataTransfer.files[0]); });
  const mostraPeca = () => { parecido.hidden = !p.peca; if (p.peca) { $('img', parecido).src = p.peca.img; $('p', parecido).textContent = `Parecido com: ${p.peca.nome}, por ${p.peca.por}`; } };
  $('button', parecido).addEventListener('click', () => { p.peca = null; mostraPeca(); atualiza(); campo.ideia.focus(); });

  /* 4. dia e hora */
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const limite = new Date(hoje); limite.setDate(limite.getDate() + 75);
  const dias = $('[data-dias]'), horas = $('[data-horas]'), setas = $$('[data-mes]');
  let mes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const escreve = (d, o) => new Intl.DateTimeFormat('pt-BR', o).format(d), LONGO = { weekday: 'long', day: 'numeric', month: 'long' };
  const abreNoDia = d => d > hoje && d <= limite && d.getDay() > 1 && !(d.getMonth() === 11 && d.getDate() === 25) && !(d.getMonth() === 0 && d.getDate() === 1);
  if (![...Array(31)].some((_, i) => { const d = new Date(mes.getFullYear(), mes.getMonth(), i + 1); return d.getMonth() === mes.getMonth() && abreNoDia(d); })) mes.setMonth(mes.getMonth() + 1);
  const primeiro = new Date(mes);
  const botao = (texto, marcado, faz) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = texto; b.setAttribute('aria-pressed', marcado); b.addEventListener('click', faz); return b; };
  const montaDias = () => {
    $('[data-mes-nome]').textContent = escreve(mes, { month: 'long', year: 'numeric' });
    const n = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
    dias.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const d = new Date(mes.getFullYear(), mes.getMonth(), i + 1), b = botao(i + 1, +d === +p.dia, () => { p.dia = d; p.hora = ''; $$('button', dias).forEach(x => x.setAttribute('aria-pressed', x === b)); montaHoras(); atualiza(); });
      b.disabled = !abreNoDia(d); b.setAttribute('aria-label', escreve(d, LONGO)); if (!i) b.style.gridColumnStart = d.getDay() + 1; return b;
    }));
    setas[0].disabled = +mes <= +primeiro; setas[1].disabled = new Date(mes.getFullYear(), mes.getMonth() + 1, 1) > limite;
  };
  const montaHoras = () => {
    $('[data-horas-titulo]').textContent = p.dia ? escreve(p.dia, LONGO) : 'Escolha um dia para ver os horários.';
    horas.replaceChildren(...(p.dia ? p.dia.getDay() === 6 ? ['10h', '11h30', '14h'] : ['10h', '11h30', '14h', '15h30', '17h', '19h'] : []).map(h => { const b = botao(h, h === p.hora, () => { p.hora = h; $$('button', horas).forEach(x => x.setAttribute('aria-pressed', x === b)); atualiza(); }); return b; }));
    if (!calmo.matches) $$('button', horas).forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: [0, 35, 65, 90, 110, 125][i], fill: 'backwards', easing: 'cubic-bezier(.23,1,.32,1)' }));
  };
  setas.forEach(b => b.addEventListener('click', () => { mes = new Date(mes.getFullYear(), mes.getMonth() + +b.dataset.mes, 1); montaDias(); }));

  /* resumo e navegação */
  const lugar = () => campo.outro.value.trim() || REGIOES[p.regiao] || '', ideia = () => campo.ideia.value.trim();
  const completo = n => [0, lugar(), ideia() || p.foto || p.peca, p.artista, p.dia && p.hora, 1][n];
  const FALTA = [0, 'Escolha uma foto ou escreva o lugar.', 'Escreva a ideia ou mande uma foto.', 'Escolha um tatuador ou peça ajuda.', 'Escolha o dia e o horário.'];
  const alcanca = n => { for (let i = 1; i < n; i++) if (!completo(i)) return false; return true; };
  const ficha = $('[data-ficha]'), erro = $('[data-erro]'), diz = t => { erro.textContent = t; };
  const linhas = [['Lugar', () => lugar(), () => p.regiao && fotoRegiao(p.regiao)], ['Ideia', () => ideia() || (p.foto ? 'Foto de exemplo' : p.peca ? `Parecido com ${p.peca.nome}` : ''), () => p.foto || p.peca?.img],
    ['Tatuador', () => p.artista === 'ajuda' ? 'Escolher na conversa' : NOMES[p.artista], () => NOMES[p.artista] && `img/tatuador-${p.artista}-560.webp`], ['Conversa', () => p.dia ? `${escreve(p.dia, LONGO)}${p.hora ? `, ${p.hora}` : ''}` : '', () => '']]
    .map(([t, v, f], i) => {
      const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'), r = document.createElement('small'), x = document.createElement('b'), m = new Image(52, 52);
      b.type = 'button'; r.textContent = t; m.alt = ''; s.append(r, x); b.append(s, m); li.append(b); ficha.append(li); b.addEventListener('click', () => vai(i + 1));
      return () => {
        const valor = v() || '', src = f() || ''; x.textContent = valor || 'Falta escolher'; b.disabled = pronto || !valor || !alcanca(i + 1);
        m.hidden = !src; if (src && m.getAttribute('src') !== src) { m.src = src; if (!calmo.matches) m.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.23,1,.32,1)' }); }
      };
    });
  const atualiza = () => {
    if (completo(passo)) diz(''); linhas.forEach(f => f());
    $$('[data-trilho] li').forEach((li, i) => { const b = li.firstElementChild, n = i + 1; li.classList.toggle('feito', pronto || n < passo && !!completo(n) || n === passo); b.disabled = pronto || !alcanca(n); n === passo ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  };
  const troca = (el, lado, foca) => {
    $$('.passo', guia).forEach(x => { x.hidden = x !== el; });
    if (!calmo.matches) el.animate([{ opacity: 0, transform: `translateX(${lado * 32}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.23,1,.32,1)' });
    if (!foca) return;
    $('legend,h3', el).focus({ preventScroll: true });
    const t = guia.getBoundingClientRect().top; if (t < 60 || t > innerHeight * .6) scrollBy({ top: t - 90, behavior: calmo.matches ? 'auto' : 'smooth' });
  };
  const vai = (n, foca = true) => {
    if (pronto || !alcanca(n)) return; const lado = n < passo ? -1 : 1; passo = n; diz('');
    $('[data-volta]').hidden = n === 1; $('[data-segue]').textContent = n === 5 ? 'Enviar pedido' : 'Continuar'; guia.classList.toggle('no-fim', n === 5);
    troca($(`[data-passo="${n}"]`), lado, foca); atualiza();
  };
  $$('[data-vai]').forEach(b => b.addEventListener('click', () => vai(+b.dataset.vai)));
  $('[data-volta]').addEventListener('click', () => vai(passo - 1));
  guia.addEventListener('submit', e => {
    e.preventDefault(); if (pronto) return;
    if (!completo(passo)) return diz(FALTA[passo]);
    if (passo < 5) return vai(passo + 1);
    const nome = campo.nome.value.trim(); if (!nome) { diz('Escreva o seu nome.'); return campo.nome.focus(); }
    pronto = true; const fim = $('[data-fim]'); $('h3', fim).textContent = `Pedido montado, ${nome}`; $('[data-comandos]').hidden = true; troca(fim, 1, true); atualiza();
  });
  $('[data-de-novo]').addEventListener('click', () => {
    if (p.foto) URL.revokeObjectURL(p.foto); guia.reset(); Object.assign(p, { regiao: '', artista: '', peca: null, foto: '', dia: null, hora: '' });
    pronto = false; vazia.hidden = false; cheia.hidden = true; $('[data-comandos]').hidden = false; montaRegioes(); montaDias(); montaHoras(); mostraPeca(); vai(1);
  });
  addEventListener('pedido', ({ detail }) => {
    if (pronto) $('[data-de-novo]').click();
    p.artista = detail.artista; $$('[name=artista]', guia).forEach(i => { i.checked = i.value === p.artista; });
    if (detail.peca) { p.peca = detail.peca; mostraPeca(); }
    atualiza();
  });
  montaRegioes(); montaDias(); montaHoras(); vai(1, false);
})();
