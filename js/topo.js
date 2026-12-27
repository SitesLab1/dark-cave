/* Topo: o vídeo é uma cena única em tela cheia. Por cima vão só a brasa na tinta do dragão, as fagulhas,
   a poeira na luz da lâmpada e a luz do mouse na pedra. Um canvas pequeno, do tamanho da área da cena. */
(() => {
  const $ = s => document.querySelector(s), raiz = document.documentElement;
  const topo = $('[data-topo]'), cena = $('.topo-cena'), caixa = $('.topo-video'), foto = $('.topo-foto'), pausa = $('[data-pausa]'), lume = $('[data-lume]');
  const teste = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
  let leve = !teste; teste?.getExtension('WEBGL_lose_context')?.loseContext();
  raiz.classList.toggle('leve', leve);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const retrato = matchMedia('(max-width: 767px), (orientation: portrait)');

  /* onde a foto está na tela: mesmo encaixe do object-fit: cover */
  const AREA = { x: 800, y: 120, w: 480, h: 520 };
  let W, H, e, ox, oy;
  const mede = () => {
    const m = retrato.matches, lv = m ? 640 : 1280, pos = getComputedStyle(foto).objectPosition.split(' ').map(v => parseFloat(v) / 100);
    W = foto.offsetWidth; H = foto.offsetHeight; e = Math.max(W / lv, H / 720);
    ox = (W - lv * e) * pos[0] - (1280 - lv) * e; oy = foto.offsetTop + (H - 720 * e) * pos[1];
  };

  /* luz do mouse: mostra a pedra clareada só dentro do círculo */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const img = lume.firstElementChild; let x = 0, y = 0, ax = 0, ay = 0, anda = 0; const R = 230;
    const segue = () => {
      ax += (x - ax) * .24; ay += (y - ay) * .24;
      lume.style.transform = `translate(${ax - R}px,${ay - R}px)`; img.style.transform = `translate(${ox - ax + R}px,${oy - ay + R}px)`;
      anda = Math.abs(x - ax) + Math.abs(y - ay) > .5 ? requestAnimationFrame(segue) : 0;
    };
    cena.addEventListener('pointermove', ev => {
      const c = cena.getBoundingClientRect(); x = ev.clientX - c.left; y = ev.clientY - c.top;
      if (!lume.classList.contains('acesa')) { ax = x; ay = y; img.src ||= 'img/topo-luz.webp'; img.style.width = `${1280 * e}px`; lume.classList.add('acesa'); }
      anda ||= requestAnimationFrame(segue);
    });
    cena.addEventListener('pointerleave', () => lume.classList.remove('acesa'));
    addEventListener('resize', () => { img.style.width = `${1280 * e}px`; });
  }
  mede(); addEventListener('resize', mede);

  const tela = document.createElement('canvas'); tela.className = 'topo-brasa'; tela.setAttribute('aria-hidden', 'true');
  const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return;
  /* mapa: R = tinta, G = posição da cabeça (0) à cauda (1), B = clarão em volta */
  const BRASA_V = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
  const BRASA_F = `varying vec2 v;uniform sampler2D tex;uniform float t,onda,forca;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 m=texture2D(tex,v).rgb;if(m.r+m.b<.02){gl_FragColor=vec4(0.);return;}
      float d=onda-m.g,a=exp(-d*d*300.)*1.15+step(0.,d)*exp(-d*2.4)*.8,nu=m.r*a,ha=m.b*a;
      vec3 c=vec3(1.,.5,.12)*nu+vec3(1.,.82,.5)*nu*nu*.5+vec3(1.,.3,.04)*ha*.7;
      gl_FragColor=vec4(c*forca*(.74+.4*n(v*vec2(17.,18.)+vec2(t*.5,-t*.9))),0.);}`;
  const PO_V = 'attribute vec4 a;varying float o,k;uniform float d;void main(){gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);gl_PointSize=(abs(a.z)*2.+1.5)*d;o=a.w;k=step(0.,a.z);}';
  const PO_F = 'varying float o,k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.,.55,.18),vec3(.95,.74,.38),k)*o*(1.-smoothstep(.45,1.,r)),0.);}';
  const programa = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, f] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, 'precision highp float;' + fs]]) { const s = gl.createShader(t); gl.shaderSource(s, f); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return { p, u: n => gl.getUniformLocation(p, n) };
  };
  /* linha do dragão, da cabeça à cauda, em pixels do vídeo */
  const DRAGAO = [[874, 383], [918, 381], [956, 389], [902, 420], [897, 436], [928, 446], [992, 425], [995, 446], [969, 466], [928, 477], [892, 492], [897, 518], [928, 533], [964, 536], [977, 554], [954, 568]].map(([x, y]) => [(x - AREA.x) / AREA.w, (y - AREA.y) / AREA.h]);
  const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  const mapa = new Image(); mapa.src = DRAGAO_TINTA;
  mapa.decode().then(() => {
    const br = programa(BRASA_V, BRASA_F), po = programa(PO_V, PO_F), uT = br.u('t'), uO = br.u('onda'), uF = br.u('forca'), uD = po.u('d');
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, mapa);
    const cheio = gl.createBuffer(), pontos = gl.createBuffer(), dados = new Float32Array(110 * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, cheio); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, pontos); gl.bufferData(gl.ARRAY_BUFFER, dados.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    let d;
    const ajusta = () => {
      d = leve ? .8 : Math.min(devicePixelRatio || 1, 1.5); const w = AREA.w * e, h = AREA.h * e;
      tela.style.cssText = `left:${ox + AREA.x * e}px;top:${oy + AREA.y * e}px;width:${w}px;height:${h}px`; tela.width = Math.round(w * d); tela.height = Math.round(h * d); gl.viewport(0, 0, tela.width, tela.height);
    };
    ajusta(); caixa.append(tela); addEventListener('resize', ajusta);
    let vivo = true; tela.addEventListener('webglcontextlost', () => { vivo = false; tela.remove(); });

    const graos = Array.from({ length: 24 }, () => ({ x: .3 + Math.random() * .6, y: Math.random() * .7, r: .4 + Math.random() * 1.1, vx: -.012 - Math.random() * .02, vy: -.01 - Math.random() * .025, f: Math.random() * 6.3 }));
    let fagulhas = [], visivel = true, relogio = 0, antes = 0, solta = 0, volta = 0, ultimo = 0, vistos = 0, lentos = 0;
    new IntersectionObserver(([x]) => { visivel = x.isIntersecting; }).observe(topo);
    const FUMO_F = `varying vec2 v;uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float m(vec2 p){return n(p)*.52+n(p*2.1+3.)*.28+n(p*4.3+7.)*.2;}
      void main(){vec2 d=(v-vec2(.6,.31))/vec2(.3,.3);float a=smoothstep(1.,.1,length(d));
        vec2 p=v*vec2(4.6,5.2)+vec2(t*.05,t*.2);float w=m(p+m(p*1.3+t*.08)*1.7);
        float r=.5+.5*sin(t*.9)*.6+.2*sin(t*2.3);vec2 l=(v-vec2(.76,.2))/vec2(.24,.2);
        float g=exp(-dot(l,l)*2.6)*smoothstep(0.,.08,v.y);
        gl_FragColor=vec4(vec3(1.,.62,.28)*(a*smoothstep(.42,.86,w)*.34+g*.1*r),0.);}`;
    const fu = programa(BRASA_V, FUMO_F), uFt = fu.u('t');
    const quadro = agora => {
      if (!vivo) return; requestAnimationFrame(quadro);
      const dt = agora - antes;
      if (!visivel || document.hidden || pausa.classList.contains('parado')) { antes = agora; return; }
      if (dt < (leve ? 38 : 14)) return;
      antes = agora; const seg = Math.min(dt, 60) / 1000; relogio += seg;
      if (!leve && vistos < 90) { vistos++; if (dt > 26) lentos++; if (vistos === 90 && lentos > 40) { leve = true; raiz.classList.add('leve'); ajusta(); } }
      if (parseFloat(topo.style.getPropertyValue('--p')) > .9) return;
      /* a brasa corre em uma volta sim, outra não, enquanto a mão está longe do desenho */
      const s = relogio % 6; if (s < ultimo - 1) volta++; ultimo = s;
      const onda = -.1 + suave(.25, 2.7, s) * 1.3, forca = volta % 2 ? 0 : suave(.2, .5, s) * (1 - suave(2.5, 3.7, s));
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!leve) { gl.useProgram(fu.p); gl.bindBuffer(gl.ARRAY_BUFFER, cheio); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform1f(uFt, relogio); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (forca > .002) {
        gl.useProgram(br.p); gl.bindBuffer(gl.ARRAY_BUFFER, cheio); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(uT, relogio); gl.uniform1f(uO, onda); gl.uniform1f(uF, forca); gl.drawArrays(gl.TRIANGLES, 0, 3);
        const pos = onda * (DRAGAO.length - 1);
        if (pos > 0 && pos < DRAGAO.length - 1 && relogio - solta > .07) {
          solta = relogio; const i = Math.floor(pos), k = pos - i, A = DRAGAO[i], B = DRAGAO[i + 1];
          for (let j = 0; j < 2; j++) fagulhas.push({ x: A[0] + (B[0] - A[0]) * k + (Math.random() - .5) * .04, y: A[1] + (B[1] - A[1]) * k + (Math.random() - .5) * .04, vx: (Math.random() - .6) * .06, vy: -.04 - Math.random() * .08, r: .5 + Math.random() * 1.2, v: 1, d: 1.1 + Math.random() * 1.4, f: Math.random() * 6 });
        }
      }
      let q = 0; const poe = (x, y, r, o) => { dados[q++] = x; dados[q++] = y; dados[q++] = r; dados[q++] = o; };
      for (const g of graos) {
        g.x += (g.vx + Math.sin(relogio * .7 + g.f) * .012) * seg; g.y += g.vy * seg;
        if (g.y < .02 || g.x < .04) { g.x = .35 + Math.random() * .55; g.y = .35 + Math.random() * .35; }
        poe(g.x, g.y, g.r, (.14 + .36 * (.5 + .5 * Math.sin(relogio * 1.1 + g.f))) * Math.min(1, (g.y - .02) * 8, (g.x - .04) * 8, (.98 - g.x) * 12));
      }
      fagulhas = fagulhas.filter(g => (g.v -= seg / g.d) > 0).slice(-80);
      for (const g of fagulhas) { g.x += (g.vx + Math.sin(relogio * 3.8 + g.f) * .03) * seg; g.y += g.vy * seg; poe(g.x, g.y, -g.r * (.5 + g.v * .5), g.v); }
      gl.useProgram(po.p); gl.uniform1f(uD, d); gl.bindBuffer(gl.ARRAY_BUFFER, pontos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dados.subarray(0, q)); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, q / 4);
    };
    requestAnimationFrame(quadro);
  }).catch(x => { console.error('topo', x); tela.remove(); });
})();
