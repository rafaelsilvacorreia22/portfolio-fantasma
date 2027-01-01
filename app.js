{
// Links de download do palco. Os dos cartões ficam no index.html.
const LINKS = { roman: 'https://github.com/rafaelsilvacorreia22/portfolio-fantasma/releases/download/v1.0.0/ROMAN-1.0.zip', turbo: 'https://github.com/rafaelsilvacorreia22/portfolio-fantasma/releases/download/v1.0.0/TurboFPS.exe' };

const P = [
  { id: 'roman', nome: 'ROMAN', cor: '#fcee0a', px: [1440, 900], ic: '<img class="ic" src="img/roman-icon.png" alt="">',
    bt: 'Baixar o ROMAN', req: 'ROMAN 1.0, ZIP de 249 MB. Windows 10 ou 11, 64 bits.',
    partes: [['Clipe na hora', 'Alt+F10 ou o botão amarelo guardam o que acabou de acontecer.', [1025, 14, 403, 46]],
      ['Uma pasta por jogo', 'Os clipes se separam sozinhos por jogo.', [266, 84, 1146, 230]],
      ['Auto-clipe e comando de voz', 'Ligue no menu do app e ele salva quando você grita, ri ou diz “clipa isso”.', [5, 131, 234, 84]]] },
  { id: 'turbo', nome: 'TurboFPS', cor: '#22c55e', px: [878, 582], ic: '<svg class="ic" aria-hidden="true"><use href="#raio"/></svg>',
    bt: 'Baixar o TurboFPS', req: 'Um único .exe, sem instalação. Windows 10 ou 11, pede administrador.',
    partes: [['Boost num clique', 'Energia no máximo e o jogo em prioridade Alta.', [22, 75, 406, 174]],
      ['Seus jogos na lista', 'Adicione o .exe uma vez e o boost automático cuida do resto.', [22, 263, 406, 298]],
      ['Otimizações que dá para desfazer', 'Modo de Jogo, Game DVR e prioridade de GPU. Desmarcou, voltou.', [460, 377, 386, 46]],
      ['FPS na tela', 'Contador no canto enquanto você joga.', [460, 137, 386, 46]],
      ['Placa de vídeo', 'Diagnóstico do PC e ajustes do driver. Os ajustes são só para AMD, no momento.', [449, 510, 200, 52]]] },
  { id: 'ward', nome: 'WARD', cor: '#35d0ae', px: [1920, 676], ic: '<img class="ic" src="img/ward-icon.webp" alt="">',
    bt: 'Conhecer o WARD', url: 'https://wardbot.com.br/?ref=portfolio', req: 'Grátis. Você escolhe o canal de cada aviso num painel, sem código.',
    partes: [['Notas de patch', 'Saiu patch, o resumo oficial chega no canal, em português.', [22, 22, 664, 532]],
      ['Notícias oficiais', 'CBLOL, atualizações e comunicados, direto do site da Riot.', [711, 22, 664, 564]],
      ['Skins novas e em promoção', 'As que chegaram e as em promoção, com preço e data de fim da oferta.', [1400, 22, 496, 630]]] }
];
// Quanto o site cresceu em relação ao Full HD (1 até 1920, 2 em 4K)
const ESC = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
const $ = i => document.getElementById(i), parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.documentElement.classList.remove('sem-js');
$('ver').href = '#vitrine';
const celular = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
// No palco, quem não tem download leva ao próprio cartão. No celular, o app de Windows vira link para copiar
const botao = p => `<div class="bts">${LINKS[p.id] ? celular ? `<button class="bt p" data-copia="${p.id}">Copiar link para abrir no PC</button>` : `<a class="bt p" href="${LINKS[p.id]}">${p.bt}</a>` : `<a class="bt p" href="#${p.id}">Ver detalhes</a>`}<a class="bt ampliar" href="img/${p.id}-g.webp" data-amplia>Ampliar print</a></div>`;

let atual = 0, parte = 0, sem3d = false, troca = () => {};
$('sel').innerHTML = P.map((p, i) => `<button role="tab" aria-controls="info" id="aba-${p.id}" data-i="${i}">${p.ic}${p.nome}</button>`).join('');
const mostra = () => {
  const p = P[atual];
  $('vitrine').style.setProperty('--ac', p.cor);
  [...$('sel').children].forEach((b, i) => { b.setAttribute('aria-selected', i === atual); b.tabIndex = i === atual ? 0 : -1; });
  $('info').setAttribute('aria-labelledby', 'aba-' + p.id);
  $('info').innerHTML = `<div><h3>${p.nome}</h3>${botao(p)}${LINKS[p.id] ? `<p class="dica copiado" role="status"></p><p class="dica">${celular ? 'Este app é para Windows. ' : ''}${p.req} <a href="#abrir-${p.id}">Veja como abrir</a></p>` : ''}</div><div class="partes">${p.partes.map((x, i) => `<button id="parte-${i}" data-p="${i}" ${sem3d ? 'disabled' : `aria-pressed="${i === parte}"`}><b>${x[0]}</b><span>${x[1]}</span></button>`).join('')}</div>`;
};
const escolhe = i => { atual = (i + P.length) % P.length; parte = 0; mostra(); troca(); };
mostra();
$('sel').onclick = e => { const b = e.target.closest('button'); if (b) escolhe(+b.dataset.i); };
$('sel').onkeydown = e => { const d = { ArrowRight: atual + 1, ArrowLeft: atual - 1, Home: 0, End: P.length - 1 }[e.key]; if (d !== undefined) { e.preventDefault(); escolhe(d); $('sel').children[atual].focus(); } };
$('info').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { parte = +b.dataset.p; document.querySelectorAll('[data-p]').forEach((x, i) => x.setAttribute('aria-pressed', i === parte));
  // Em tela estreita os destaques ficam embaixo: volta ao palco se ele saiu da vista
  const p = $('palco'); if (p && matchMedia('(max-width:860px)').matches && p.getBoundingClientRect().top < 0) p.scrollIntoView(); } });

// Print ampliado: a câmera desliza e aproxima até o destaque escolhido. Sem JavaScript, o link abre a imagem direto
const PRINTS = Object.fromEntries(P.map(p => [p.id, p])), LARG = { roman: 2560, roman2: 2560, turbo: 1580, ward: 1920, ward2: 2560 };
PRINTS.roman2 = { cor: P[0].cor, px: [1280, 800], partes: [
  ['Auto-clipe', 'Você riu ou gritou, ele espera a reação e salva o clipe sozinho.', [243, 82, 817, 82]],
  ['Ponto de disparo', 'Segue a sua voz ou usa um volume fixo que você escolhe.', [243, 179, 817, 340]],
  ['Ignora o som do jogo', 'Explosão, tiro e música do jogo não disparam o clipe.', [263, 528, 781, 122]]] };
PRINTS.ward2 = { cor: P[2].cor, px: [1280, 412], partes: P[2].partes.map((x, i) => [x[0], x[1], [40 + i * 406, 24, 388, 382]]) };
const lupa = $('lupa'), tela = lupa.querySelector('.tela'), mov = tela.firstChild, opcoes = lupa.querySelector('.partes');
let print = null, vendo = -1, espera = 0, alt = 1; // alt: altura do print em relação ao quadro
const aproxima = (cx, cy, z) => { const lim = (c, z) => Math.min(0, Math.max(1 - z, .5 - c * z)); mov.style.setProperty('--z', z); mov.style.transform = `translate(${lim(cx, z) * 100}%, ${lim(cy, z) * 100}%) scale(${z})`; };
// i = -1 mostra o print inteiro
const foca = i => {
  vendo = i; tela.classList.toggle('focado', i >= 0); clearTimeout(espera);
  [...opcoes.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i + 1));
  if (i < 0) return aproxima(.5, .5, 1);
  const [W, H] = print.px, q = print.partes[i][2], x = q[0] / W, w = q[2] / W, y = (1 - alt) / 2 + q[1] / H * alt, h = q[3] / H * alt, f = mov.querySelector('.foco');
  Object.assign(f.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' });
  f.classList.remove('chega'); void f.offsetWidth; f.classList.add('chega');
  aproxima(x + w / 2, y + h / 2, Math.max(1, Math.min(.86 / w, .86 / h, tela.clientWidth < 600 ? 3.2 : 2, 1.25 * print.larg * ESC() / tela.clientWidth)));
};
const abre = (id, nome, i) => {
  // Prints muito largos ganham um quadro mais alto, para a aproximação caber
  const p = print = PRINTS[id], prop = p.px[0] / p.px[1], quadro = Math.min(prop, innerWidth <= 860 ? 1.3 : 1.7); alt = quadro / prop;
  const [base, hd] = mov.querySelectorAll('img');
  p.larg = LARG[id]; lupa.style.setProperty('--ac', p.cor); lupa.style.setProperty('--r', quadro);
  base.src = `img/${id}.jpg`; base.alt = nome; hd.classList.remove('ok'); hd.onload = () => hd.classList.add('ok'); hd.src = `img/${id}-g.webp`;
  if (hd.complete && hd.naturalWidth) hd.classList.add('ok');
  opcoes.innerHTML = [['Print inteiro', 'Veja a tela completa.'], ...p.partes].map((x, k) => `<button data-foco="${k - 1}"><b>${x[0]}</b><span>${x[1]}</span></button>`).join('');
  lupa.classList.add('abrindo'); foca(-1); lupa.showModal(); void lupa.offsetWidth; lupa.classList.remove('abrindo');
  // Mostra o print inteiro por um instante e então desliza até o destaque
  espera = setTimeout(() => foca(i), parado ? 0 : 650);
};
document.addEventListener('click', e => { const f = e.target.closest('.foto,[data-amplia]'); if (!f || e.ctrlKey || e.metaKey || e.shiftKey || !lupa.showModal) return; e.preventDefault(); const id = f.getAttribute('href').match(/(\w+)-g/)[1], palco = f.matches('[data-amplia]'); abre(id, palco ? 'Print do ' + P[atual].nome : f.querySelector('img').alt, palco ? parte : 0); });
lupa.addEventListener('click', e => {
  const b = e.target.closest('[data-foco]');
  if (b) foca(+b.dataset.foco);
  else if (tela.contains(e.target)) { // Clique no print: aproxima naquele ponto ou volta ao inteiro
    if (vendo >= 0 || mov.classList.contains('solto')) { mov.classList.remove('solto'); foca(-1); return; }
    const r = tela.getBoundingClientRect(); clearTimeout(espera); aproxima((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 2.2); mov.classList.add('solto'); return;
  } else if (!opcoes.contains(e.target)) lupa.close();
  mov.classList.remove('solto');
});
lupa.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = opcoes.children.length, i = (vendo + 1 + d + n) % n; foca(i - 1); opcoes.children[i].focus({ preventScroll: false }); });
lupa.addEventListener('close', () => { clearTimeout(espera); mov.classList.remove('solto'); });

// Rolagem: o início fica parado enquanto a vitrine sobe por cima, e o conteúdo surge ao entrar na tela
const heroi = document.querySelector('.heroi'); let saiu = 0;
const rola = () => {
  // Se o início for mais alto que a tela, ele rola até o fim antes de parar
  const h = heroi.offsetHeight, topo = Math.min(0, innerHeight - h); heroi.style.top = topo + 'px';
  saiu = Math.min(1, Math.max(0, (scrollY + topo) / innerHeight));
  heroi.style.setProperty('--p', parado ? 0 : saiu.toFixed(4)); document.querySelector('.cab').classList.toggle('desceu', scrollY > 24);
};
addEventListener('scroll', rola, { passive: true }); new ResizeObserver(rola).observe(heroi); addEventListener('resize', rola); rola();
// O início fica preso atrás da vitrine: se o teclado voltar para ele, a página volta junto
heroi.addEventListener('focusin', () => { if (saiu > .15) scrollTo({ top: 0, behavior: 'instant' }); });
// A vitrine só existe com JavaScript: quem abre o link direto nela chega aqui antes de ela aparecer
if (location.hash === '#vitrine') $('vitrine').scrollIntoView({ behavior: 'instant' });
if (!parado && 'IntersectionObserver' in window) {
  const mostraAo = margem => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('viu'); io.unobserve(e.target); } }), { rootMargin: margem }); return io; };
  // O rodapé não tem margem: em janela alta a página acaba antes de ele subir os 12%
  const io = mostraAo('0px 0px -12% 0px'), fim = mostraAo('0px');
  document.querySelectorAll('.topo h2,.sel,#palco,#info,#projetos h2,.cena,.cena+div,footer .w').forEach(x => { x.classList.add('rola'); (x.closest('footer') ? fim : io).observe(x); });
}

// No celular: avisa que o app é de Windows e deixa copiar o link
if (celular) document.querySelectorAll('.celular').forEach(c => { c.hidden = false; c.nextElementSibling.classList.remove('p'); });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copia]'); if (!b) return;
  const id = b.dataset.copia || b.closest('.proj').id, s = b.dataset.copia ? $('info').querySelector('.copiado') : b.closest('.celular').querySelector('[role=status]'), u = location.origin + '/#' + id;
  try { await navigator.clipboard.writeText(u); s.textContent = 'Link copiado.'; } catch { s.textContent = u; }
});

// Botões de baixar: susto ao passar o mouse, sorriso ao clicar. No palco reage o fantasma 3D; nos cartões, um espia ao lado do botão
let reage = () => {}, calma = 0, fantasma = null; // fantasma: usado pelo controle.js
const BAIXA = 'a[href*="/releases/"],[data-copia]';
document.querySelectorAll('.proj').forEach(p => p.querySelectorAll(BAIXA).forEach(b => {
  const c = document.createElement('span'); c.className = 'espia'; b.replaceWith(c);
  c.innerHTML = '<span class="cabeca" aria-hidden="true"><img src="img/susto.webp" width="150" height="150" alt=""><img src="img/riso.webp" width="150" height="150" alt=""></span>'; c.prepend(b);
}));
const humorBotao = (b, nome) => { const c = b.closest('.espia'); if (c) { c.classList.toggle('susto', nome === 'surpreso'); c.classList.toggle('riso', nome === 'riso'); } else reage(nome === 'surpreso' ? nome : 'sorriso'); };
const botaoDe = e => e.target.closest && e.target.closest(BAIXA);
document.addEventListener('pointerover', e => { const b = botaoDe(e); if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget)) { clearTimeout(calma); humorBotao(b, 'surpreso'); } });
document.addEventListener('pointerout', e => { const b = botaoDe(e); if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget)) humorBotao(b, ''); });
document.addEventListener('click', e => { const b = botaoDe(e); if (!b) return; clearTimeout(calma); humorBotao(b, 'riso'); calma = setTimeout(() => humorBotao(b, ''), 2200); });

// Rodapé: o fantasma sobe sorrindo quando a pessoa chega ao fim
{ const f = document.querySelector('.espreita'); if (f && 'IntersectionObserver' in window) { f.classList.add('baixo'); new IntersectionObserver(e => f.classList.toggle('baixo', !e[e.length - 1].isIntersecting), { threshold: .6 }).observe(f); } }

// ---------- 3D ----------
// Celular e PC fraco usam malhas menores e sombra mais simples
const leve = matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
const palco3d = (cv, larg, alt, olho, mira, coberto = () => false) => {
  const r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: !leve || cv.id === 'palco', powerPreference: 'high-performance' });
  // Nível 0 é o melhor; se o aparelho não acompanhar, baixa a resolução e depois tira a sombra
  let nivel = 0, soma = 0, conta = -20; const RES = (leve ? [1.5, 1.2, 1, 1] : [2, 1.4, 1, 1]).map(k => Math.min(devicePixelRatio, k));
  const TETO = [3.6e6, 2.2e6, 1.2e6, 1.2e6]; r.outputEncoding = THREE.sRGBEncoding;
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(28, 1, .1, 100), dir = olho.clone().sub(mira).normalize();
  const luz = new THREE.DirectionalLight('#fff', .6); luz.position.set(-4, 6, 7); s.add(luz, new THREE.AmbientLight('#fff', .42));
  r.shadowMap.enabled = true; r.shadowMap.type = leve ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; luz.castShadow = true; luz.shadow.mapSize.setScalar(leve ? 512 : 1024); r.shadowMap.autoUpdate = !leve; luz.shadow.normalBias = .05; luz.shadow.bias = -.001; luz.shadow.radius = 3;
  const lim = larg / 2 + .8; Object.assign(luz.shadow.camera, { left: -lim, right: lim, top: 4.5, bottom: -4.5, near: 1, far: 20 });
  const mede = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    // Teto de pontos desenhados: em 4K o 3D não pode pesar várias vezes mais que em Full HD
    r.setPixelRatio(Math.min(RES[nivel], Math.sqrt(TETO[nivel] / (w * h)))); r.setSize(w, h, false); c.aspect = w / h;
    const d = Math.max(alt / 2, larg / 2 / c.aspect) / Math.tan(14 * Math.PI / 180);
    c.position.copy(mira).addScaledVector(dir, d); c.lookAt(mira); c.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(mede); ro.observe(cv); mede();
  let visivel = true; const io = new IntersectionObserver(e => visivel = e[e.length - 1].isIntersecting); io.observe(cv);
  return { s, r, desenha: f => { let a = 0, vez = 0; const q = m => { requestAnimationFrame(q); if (!visivel || coberto()) return; const t = m / 1000, real = t - a, dt = Math.min(.12, real); a = t; f(t, dt);
    if (leve) r.shadowMap.needsUpdate = vez++ % 2 === 0;
    r.render(s, c);
    // Média de 30 quadros, sem contar a abertura nem a volta de uma pausa. Muito lento: vai direto ao mais leve
    if (nivel < 3 && real < .5 && ++conta > 0) { soma += real; const muito = conta > 7 && soma / conta > .05; if (conta === 30 || muito) { if (muito || soma > 30 / 34) { nivel = muito ? 3 : nivel + 1; conta = -10; if (nivel > 1) luz.castShadow = false; mede(); } else conta = 0; soma = 0; } }
  }; requestAnimationFrame(q); } };
};
const halo = (cor, op) => {
  const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, cor); g.addColorStop(1, cor + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, opacity: op, depthWrite: false });
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), brilho = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).convertSRGBToLinear() });
const deita = m => { m.rotation.x = -Math.PI / 2; return m; };

try {
  // Fantasma principal: gira e flutua como item de GTA San Andreas
  const H = palco3d($('fant'), 8, 6.2, V(0, 1.6, 12), V(0, -.35, 0), () => saiu >= (leve ? .55 : 1)), F = criaFantasma({ leve }), item = new THREE.Group();
  item.add(F.group); H.s.add(item);
  const chao = deita(new THREE.Mesh(new THREE.PlaneGeometry(6, 6), halo('#0f5a45', .5))); chao.position.y = -2.75; H.s.add(chao);
  const anel = deita(new THREE.Mesh(new THREE.RingGeometry(1.75, 1.85, 72), new THREE.MeshBasicMaterial({ color: '#0fae86', transparent: true, side: 2 }))); anel.position.y = -2.72; H.s.add(anel);
  const piso = deita(new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ color: '#0b3d2f', opacity: .22 }))); piso.position.y = -2.74; piso.receiveShadow = true; H.s.add(piso);
  let giro = .45, vel = 0, pega = null, andou = 0, ultimo = 0, surgiu = false;
  // Humor: clique dá susto, giro rápido dá nervoso, e depois ele volta a sorrir
  let agora = 0, ate = 0, rapidez = 0, agito = 0, antes = giro; F.calmo = parado;
  // No toque a tela é estreita e o dedo não gira tanto
  const limite = matchMedia('(pointer:coarse)').matches ? 9.5 : 14;
  const sente = (nome, tempo) => { F.humor(nome); ate = agora + tempo; };
  // Velocidade para o giro terminar de frente, com o rosto à mostra
  const deFrente = (lado, minimo) => { const volta = Math.PI * 2; let d = ((lado * ((parado ? 0 : -.9) - giro)) % volta + volta) % volta; while (d < minimo) d += volta; return lado * d * 2.2; };
  ['surpreso', 'nervoso'].forEach((n, i) => setTimeout(() => F.prepara(n, H.r), 1500 + i * 500));
  const cv = $('fant');
  cv.onpointerdown = e => { pega = e.clientX; andou = 0; $('dica-giro').classList.add('sumiu'); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (pega === null) return; const d = e.clientX - pega; pega = e.clientX; andou += Math.abs(d); giro += d * .011; vel = d * .3; ultimo = e.timeStamp; };
  cv.onpointerup = e => { if (pega !== null) { if (andou < 5) assusta(); else if (e.timeStamp - ultimo > 80) vel = 0; else if (F.rosto === 'nervoso') vel = deFrente(Math.sign(vel) || 1, Math.min(9, Math.abs(vel) / 2.2 - 3)); } pega = null; };
  cv.onpointercancel = () => pega = null;
  const assusta = () => { vel = deFrente(1, 3.6); sente('surpreso', 2.8); };
  // X do controle: cada toque soma velocidade, segurar acelera até o máximo e soltar termina de frente
  const MAXIMO = 38, veloz = () => Math.max(0, vel);
  let toques = 0, pousa = 0; // toques seguidos sobem um degrau cada; quando param, o giro é ajustado para terminar de frente
  const impulso = () => { if (!pousa) toques = Math.max(0, Math.round((veloz() - 11) / 4)); toques++; pousa = agora + 1; if (toques < 2) return assusta(); vel = Math.max(veloz(), Math.min(MAXIMO, 11 + toques * 4)); if (vel > 22) sente('nervoso', 2); else sente('surpreso', 2.8); };
  const acelera = dt => { const v = veloz(); pousa = 0; vel = Math.min(MAXIMO, v + (13 + 2.2 * v) * dt); if (vel > 22) sente('nervoso', 2); else sente('surpreso', 1); return vel / MAXIMO; };
  const solta = () => { vel = deFrente(1, Math.max(3.6, vel / 2.2 - 3)); };
  fantasma = { impulso: parado ? assusta : impulso, acelera: parado ? () => 0 : acelera, solta: parado ? () => {} : solta, gira: (x, dt) => { vel += (x * 19 - vel) * Math.min(1, dt * 7); $('dica-giro').classList.add('sumiu'); } };
  H.desenha((t, dt) => {
    if (pega === null) { giro += ((parado ? 0 : .75) + vel) * dt; vel *= Math.exp(-2.2 * dt); }
    item.rotation.y = giro + (parado ? 0 : saiu * 4); item.position.y = parado ? 0 : Math.sin(t * 2) * .13;
    const p = parado ? 0 : t * .7 % 1; anel.scale.setScalar(.75 + p * .75); anel.material.opacity = .75 * (1 - p);
    agora = t; rapidez += (Math.abs(giro - antes) / Math.max(dt, .004) - rapidez) * Math.min(1, dt * 9); antes = giro;
    // Nervoso só com giro muito rápido e mantido: um puxão sozinho não basta
    agito = F.rosto === 'surpreso' ? 0 : Math.max(0, Math.min(1, agito + (rapidez > limite ? dt : -dt * .7)));
    if (agito > .8) sente('nervoso', 2);
    else if (F.rosto === 'nervoso' && rapidez > 2.5) ate = t + 2;
    if (pousa && t > pousa) { if (toques > 1) solta(); toques = pousa = 0; }
    if (t > ate) F.humor('sorriso');
    F.tick(parado ? 0 : t);
    if (!surgiu) { surgiu = true; requestAnimationFrame(() => { cv.classList.add('pronto'); $('esboco').classList.add('sai'); }); }
  });

  // Palco: seletor, tapete, print e fantasma em ação. Só é montado quando a pessoa chega perto, para a página abrir rápido
  const monta = () => {
  const S = palco3d($('palco'), 11, 6.5, V(-1.2, 2.5, 12), V(0, -.15, 0)), M = criaFantasma({ leve }); M.calmo = parado; reage = n => M.humor(n); setTimeout(() => M.prepara('surpreso', S.r), 800);
  const tapete = new THREE.Mesh(new THREE.BoxGeometry(9.4, .12, 4.4), new THREE.MeshLambertMaterial({ color: '#141c1a' })); tapete.position.y = -1.9; tapete.receiveShadow = true; S.s.add(tapete);
  const borda = new THREE.LineSegments(new THREE.EdgesGeometry(tapete.geometry), new THREE.LineBasicMaterial({ color: '#3aab8d' })); borda.position.copy(tapete.position); S.s.add(borda);
  const fant = new THREE.Group(); M.group.scale.setScalar(.6); fant.add(M.group); fant.position.set(-2.85, -.1, .9); S.s.add(fant);
  const luzes = [-2.85, 1.4].map(x => { const h = deita(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.6), halo('#ffffff', .22))); h.position.set(x, -1.82, .3); S.s.add(h); return h; });

  const tela = new THREE.Group(); tela.position.set(1.45, .55, -.2); S.s.add(tela);
  const caixa = new THREE.Mesh(new THREE.BoxGeometry(5.3, 3.4, .16), toonMat('#26312e')); tela.add(caixa);
  const aro = new THREE.LineSegments(new THREE.EdgesGeometry(caixa.geometry), new THREE.LineBasicMaterial()); tela.add(aro);
  const vidro = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' })); vidro.position.z = .085; tela.add(vidro);
  const pe = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.9, 16), toonMat('#4a5753')); pe.position.set(1.45, -.9, -.32); S.s.add(pe);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.8, .9, .1, 40), toonMat('#4a5753')); base.position.set(1.45, -1.8, -.2); S.s.add(base);
  const foco = new THREE.Group(), fMat = new THREE.MeshBasicMaterial(), lados = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fMat); foco.add(m); return m; });
  const veu = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true })); foco.add(veu); foco.position.z = .16; tela.add(foco);

  const carrega = new THREE.TextureLoader();
  P.forEach(p => { p.tex = carrega.load(`img/${p.id}.jpg`); p.tex.encoding = THREE.sRGBEncoding; p.tex.anisotropy = 8; const k = Math.min(5.1 / p.px[0], 3.2 / p.px[1]); p.tam = [p.px[0] * k, p.px[1] * k]; });

  // Objeto de cada projeto na mão do fantasma
  const objs = {};
  { const g = objs.roman = new THREE.Group();
    const preto = new THREE.MeshBasicMaterial({ color: new THREE.Color('#06231d').convertSRGBToLinear(), side: THREE.BackSide });
    // Cada volume tem um contorno próprio um pouco maior, sem abrir nos cantos
    const rolo = (a, b, alt, cor, x, y, z, deitado) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, alt, 32), toonMat(cor)), l = new THREE.Mesh(new THREE.CylinderGeometry(a + .025, b + .025, alt + .05, 32), preto), k = new THREE.Group(); m.receiveShadow = true; k.add(m, l); k.position.set(x, y, z); if (deitado) k.rotation.x = Math.PI / 2; g.add(k); };
    const c = new THREE.Shape(), a = .4, b = .25, q = .08;
    c.moveTo(-a + q, -b); c.lineTo(a - q, -b); c.quadraticCurveTo(a, -b, a, -b + q); c.lineTo(a, b - q); c.quadraticCurveTo(a, b, a - q, b); c.lineTo(-a + q, b); c.quadraticCurveTo(-a, b, -a, b - q); c.lineTo(-a, -b + q); c.quadraticCurveTo(-a, -b, -a + q, -b);
    const corpo = chapaToon(c, .4, toonMat('#fcee0a')); corpo.position.z = -.2; g.add(corpo);
    rolo(.17, .22, .3, '#26312e', -.08, 0, .34, true); rolo(.09, .09, .06, '#26312e', .24, .28, 0);
    const o = new THREE.Mesh(new THREE.CircleGeometry(.125, 32), brilho('#02d7f2')); o.position.set(-.08, 0, .52); g.add(o);
    const r = new THREE.Mesh(new THREE.CircleGeometry(.035, 20), brilho('#e8fdff')); r.position.set(-.13, .05, .525); g.add(r);
    // Luz de gravação: acende e apaga aos poucos, sem sumir
    g.rec = new THREE.Mesh(new THREE.SphereGeometry(.065, 18, 14), new THREE.MeshBasicMaterial()); g.rec.position.set(.24, .33, 0);
    g.aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo('#ff003c', 1).map, transparent: true, depthWrite: false })); g.aura.position.copy(g.rec.position); g.aura.scale.setScalar(.5); g.add(g.rec, g.aura); }
  { const g = objs.turbo = new THREE.Group(), s = new THREE.Shape([[.1, .75], [-.42, -.08], [-.06, -.08], [-.16, -.75], [.42, .16], [.04, .16]].map(a => new THREE.Vector2(...a)));
    const r = chapaToon(s, .18, toonMat('#22c55e')); r.position.z = -.09; g.add(r); }
  { const g = objs.ward = new THREE.Group();
    g.add(pecaToon(new THREE.CylinderGeometry(.07, .03, 1, 12), toonMat('#a8843a')));
    for (const s of [-1, 1]) g.add(pecaToon(tuboToon([[0, .35, 0], [s * .3, .5, 0], [s * .36, .85, 0], [s * .2, 1.1, 0]], k => .07 * (1.1 - k)), toonMat('#c8a24a')));
    g.olho = pecaToon(new THREE.SphereGeometry(.2, 24, 18), brilho('#35ffc8')); g.olho.position.y = .72; g.add(g.olho); }
  Object.values(objs).forEach(o => S.s.add(o));
  const riscos = [...Array(9)].map((_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.9, .025, .025), brilho('#22c55e')); m.position.set(0, -1.3 + i * .38, -1 + i % 3 * .45); S.s.add(m); return m; });
  const area = deita(new THREE.Mesh(new THREE.RingGeometry(.95, 1, 72), new THREE.MeshBasicMaterial({ color: '#35ffc8', transparent: true, side: 2 }))); S.s.add(area);

  let falta = 0, feito = true;
  const pinta = () => {
    const p = P[atual], c = new THREE.Color(p.cor);
    vidro.material.map = p.tex; vidro.material.needsUpdate = true; vidro.scale.set(...p.tam, 1); caixa.scale.y = aro.scale.y = (p.tam[1] + .2) / 3.4;
    aro.material.color.copy(c); borda.material.color.copy(c).multiplyScalar(.6); fMat.color.copy(c).convertSRGBToLinear(); veu.material.color.copy(fMat.color); luzes.forEach(l => l.material.color.copy(c));
    for (const k in objs) objs[k].visible = k === p.id;
    riscos.forEach(r => r.visible = p.id === 'turbo'); area.visible = p.id === 'ward';
  };
  troca = () => { if (parado) pinta(); else { if (falta < Math.PI) falta += Math.PI * 2; feito = false; } };
  pinta();

  const q = [0, 0, 1, 1];
  S.desenha((t, dt) => {
    if (parado) t = 0;
    falta = falta < .003 ? 0 : falta * Math.exp(-4.5 * dt); if (!feito && falta < 4.4) { pinta(); feito = true; }
    const p = P[atual], id = P.find(x => objs[x.id].visible).id;
    tela.rotation.y = -.24 + Math.sin(t * .7) * .07 - falta; tela.position.y = .55 + Math.sin(t * 1.3) * .04;

    // Destaque desliza até a parte escolhida do print
    const [x, y, w, h] = p.partes[parte][2], k = p.tam[0] / p.px[0], alvo = [(x + w / 2) * k - p.tam[0] / 2, p.tam[1] / 2 - (y + h / 2) * k, w * k, h * k];
    alvo.forEach((a, i) => q[i] += (a - q[i]) * (parado ? 1 : 1 - Math.exp(-9 * dt)));
    foco.position.x = q[0]; foco.position.y = q[1]; foco.visible = falta < 1.2; const g = .035;
    lados[0].position.y = q[3] / 2; lados[1].position.y = -q[3] / 2; lados[2].position.x = -q[2] / 2; lados[3].position.x = q[2] / 2;
    lados[0].scale.set(q[2] + g, g, 1); lados[1].scale.set(q[2] + g, g, 1); lados[2].scale.set(g, q[3] + g, 1); lados[3].scale.set(g, q[3] + g, 1);
    veu.scale.set(q[2], q[3], 1); veu.material.opacity = .1 + .07 * Math.sin(t * 4);

    // Cada projeto tem seu movimento
    const o = objs[id]; let fy = -.1, rx = 0, ry = .3, rz = 0, fx = -2.85;
    if (id === 'roman') { ry = .35 + Math.sin(t * 1.1) * .45; fy += Math.sin(t * 2) * .06; o.position.set(-2.85 + Math.sin(ry) * 1.75, -.55 + Math.sin(t * 2) * .06, .9 + Math.cos(ry) * 1.35); o.rotation.y = ry; const l = parado ? 1 : THREE.MathUtils.smoothstep(Math.sin(t * 4), -.5, .5); o.rec.material.color.setRGB(.16 + .84 * l, 0, .01 + .04 * l); o.aura.material.opacity = .75 * l; }
    if (id === 'turbo') { rx = .22; rz = -.1 + Math.sin(t * 34) * .012; fy += Math.sin(t * 5) * .09; fx += Math.sin(t * 27) * .02; o.position.set(-1.6, 1.75 + Math.sin(t * 3) * .1, 1.2); o.rotation.y = t * 3.4 + .3; riscos.forEach((r, i) => r.position.x = -1.75 - (t * (4 + i % 4) + i * 1.7) % 3.4); }
    if (id === 'ward') { const c = parado ? .5 : t % 2.2 / 2.2, s = Math.abs(Math.sin(c * Math.PI * 2)); fy += s * .38; rz = Math.sin(c * Math.PI * 2) * .1; o.position.set(-1.05, -1.3, 1.5); o.olho.scale.setScalar(1 + .12 * Math.sin(t * 4)); area.position.set(-1.05, -1.8, 1.5); area.scale.setScalar(.2 + c * 1.6); area.material.opacity = 1 - c; }
    fant.position.set(fx, fy, .9); fant.rotation.set(rx, ry + falta, rz);
    // Na corrida do TurboFPS o vento vem de frente e a capa voa para trás
    M.sopro.set(...(id === 'turbo' ? [-3.2, .9, -1.4] : [1.1, .25, -.9]));
    M.tick(t);
  });
  };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(e => { if (e[e.length - 1].isIntersecting) { io.disconnect(); monta(); } }, { rootMargin: '0px 0px 60% 0px' }); io.observe($('palco')); } else monta();
} catch (e) {
  console.error(e);
  // Sem WebGL: mostra o desenho original e o print, sem a dica de girar nem destaques clicáveis
  $('dica-giro').remove(); $('esboco').remove(); sem3d = true; mostra();
  const i = new Image(); i.src = 'img/fantasma.png'; i.alt = 'Fantasma de capa verde'; i.id = 'fant'; i.className = 'pronto'; i.style.objectFit = 'contain'; $('fant').replaceWith(i); const t = new Image(); t.id = 'palco-img'; troca = () => { t.src = `img/${P[atual].id}.jpg`; t.alt = `Print do ${P[atual].nome}`; }; troca(); $('palco').replaceWith(t);
}
// O que o controle.js usa
window.SITE = { lupa, BAIXA, escolhe, humorBotao, reage: n => reage(n), get atual() { return atual; }, get saiu() { return saiu; }, get fantasma() { return fantasma; } };
}
