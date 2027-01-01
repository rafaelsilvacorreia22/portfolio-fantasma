'use strict';
// Navegação por controle de videogame. Só roda com um controle conectado e a página em foco,
// para o site não se mexer sozinho enquanto a pessoa joga em outra janela.
(() => {
  if (!navigator.getGamepads) return;
  const S = window.SITE, casa = !!S, lupa = casa && S.lupa, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, raiz = document.documentElement, E = () => parseFloat(getComputedStyle(raiz).fontSize) / 16;
  const janela = () => casa && lupa.open ? lupa : null;
  let rodando = false, antes = 0, eram = [], repete = 0, resto = 0, aviso = 0, segura = 0, acelerou = false, tremeu = 0;

  // ---------- Ajuda na tela, com os nomes dos botões de cada marca ----------
  const barra = document.createElement('div'); barra.className = 'ajuda-controle'; barra.setAttribute('role', 'status');
  const marca = id => /054c|sony|dualsh|dualsense|playstation/i.test(id) ? ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Options'] : /057e|nintendo|joy-con/i.test(id) ? ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '+'] : ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Menu'];
  const mostraAjuda = (pad, tempo) => {
    const b = marca(pad.id), x = casa ? [['Analógico esquerdo', 'rolar'], ['Analógico direito', 'girar o fantasma'], ['Direcional', 'escolher'], [b[0], 'abrir'], [b[1], 'voltar'], [b[2], 'assustar, segure para acelerar'], [b[3], 'ampliar print'], [b[4] + ' ' + b[5], 'trocar projeto'], [b[6] + ' ' + b[7], 'mudar de parte'], [b[8], 'ajuda']]
      : [['Analógico esquerdo', 'rolar'], ['Direcional', 'escolher'], [b[0], 'abrir'], [b[1], 'voltar ao início'], [b[6] + ' ' + b[7], 'mudar de parte'], [b[8], 'ajuda']];
    barra.innerHTML = x.map(([t, o]) => `<span><kbd>${t}</kbd>${o}</span>`).join('');
    (janela() || document.body).append(barra); void barra.offsetWidth; barra.classList.add('aberta');
    clearTimeout(aviso); if (tempo) aviso = setTimeout(escondeAjuda, tempo);
  };
  const escondeAjuda = () => { clearTimeout(aviso); barra.classList.remove('aberta'); };

  // ---------- Escolher com o direcional ----------
  // O menu do topo está sempre à vista; o resto pode estar escondido atrás dele
  const naTela = e => { const r = e.getBoundingClientRect(); return !!e.closest('.cab') || r.bottom > 70 * E() && r.top < innerHeight - 10; };
  const opcoesDe = () => {
    const j = janela(), y = scrollY > innerHeight * .4;
    return [...(j || document).querySelectorAll('a[href],button:not([disabled])')].filter(e => e.getClientRects().length && !e.closest('[hidden]') && (j || !e.closest('dialog')) && !(y && e.closest('.heroi')));
  };
  const mira = e => {
    e.focus({ preventScroll: true });
    const r = e.getBoundingClientRect();
    if (!e.closest('.cab,.heroi') && (r.top < 110 * E() || r.bottom > innerHeight - 90 * E())) e.scrollIntoView({ block: 'center', behavior: calmo ? 'instant' : 'smooth' });
    // Botão de baixar escolhido: o fantasma reage como no mouse
    if (casa) { document.querySelectorAll('.espia.susto').forEach(x => x.classList.remove('susto')); S.reage('sorriso'); if (e.matches(S.BAIXA)) S.humorBotao(e, 'surpreso'); }
  };
  const anda = (dx, dy) => {
    const todos = opcoesDe(), a = document.activeElement, r = a && a !== document.body && todos.includes(a) ? a.getBoundingClientRect() : null;
    if (!r || !naTela(a) && !janela()) {
      // Nada escolhido na tela: começa pelo primeiro item visível que não seja do menu
      const v = todos.filter(e => naTela(e)), e = v.find(e => !e.closest('.cab')) || v[0]; if (e) mira(e); return;
    }
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, noMenu = !!a.closest('.cab'); if (noMenu && dy < 0) return; let melhor = null, nota = 1e9;
    for (const e of todos) {
      if (e === a) continue;
      const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, menu = !!e.closest('.cab'); let n;
      if (dx) { // Para os lados: só o que está na mesma linha
        if (menu !== noMenu || (x - cx) * dx <= 2 || Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) < 4) continue;
        n = Math.abs(x - cx);
      } else {
        if (menu && (dy > 0 || noMenu)) continue;
        const longe = menu ? 5000 : dy > 0 ? q.top - r.bottom : r.top - q.bottom;
        if (!menu && (noMenu ? q.top < 60 : (y - cy) * dy <= 2 || longe < -r.height * .6)) continue;
        n = Math.max(0, longe) + Math.max(0, Math.abs(x - cx) - (q.width + r.width) / 2) * .6 + Math.abs(x - cx) * .1;
      }
      if (n < nota) { nota = n; melhor = e; }
    }
    // Acima da vitrine só resta o início, que fica parado atrás dela
    if (dy < 0 && casa && !janela() && scrollY > innerHeight * .4 && (!melhor || melhor.closest('.cab'))) melhor = document.getElementById('ver');
    if (melhor) mira(melhor);
  };

  // ---------- Pular entre as partes da página ----------
  const pula = d => {
    if (janela()) return;
    const fim = raiz.scrollHeight - innerHeight, y = [...document.querySelectorAll('.heroi,#vitrine,.proj,.sobre,.bloco,.contato,footer')].map(e => e.matches('.heroi,.sobre') ? 0 : Math.min(fim, e.getBoundingClientRect().top + scrollY - (e.id === 'vitrine' ? 40 : 76) * E())).sort((a, b) => a - b);
    const alvo = d > 0 ? y.find(v => v > scrollY + 12) : y.reverse().find(v => v < scrollY - 12);
    if (alvo !== undefined) scrollTo({ top: alvo, behavior: calmo ? 'instant' : 'smooth' });
  };
  const seta = d => lupa.dispatchEvent(new KeyboardEvent('keydown', { key: d > 0 ? 'ArrowDown' : 'ArrowUp' }));
  const projeto = d => {
    if (!casa) return; if (janela()) return seta(d);
    S.escolhe(S.atual + d); const p = document.getElementById('palco').getBoundingClientRect();
    if (p.top < 0 || p.bottom > innerHeight + 80) document.getElementById('vitrine').scrollIntoView({ behavior: calmo ? 'instant' : 'smooth' });
    document.getElementById('sel').children[S.atual].focus({ preventScroll: true });
  };
  const treme = (pad, f, ms) => { if (!calmo && pad.vibrationActuator) pad.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f }).catch(() => {}); };

  const ACOES = {
    0: () => { const a = document.activeElement; if (a && a !== document.body && opcoesDe().includes(a) && naTela(a)) a.click(); else anda(0, 1); },
    1: () => { if (janela()) lupa.close(); else if (barra.classList.contains('aberta') && !aviso) escondeAjuda(); else if (!casa) location.href = '/'; else { document.activeElement.blur(); scrollTo({ top: 0, behavior: calmo ? 'instant' : 'smooth' }); } },
    2: pad => { if (casa && S.fantasma && !janela() && S.saiu < .5) { S.fantasma.impulso(); treme(pad, .5, 180); segura = performance.now(); } },
    3: () => { if (!casa) return; if (janela()) return lupa.close(); const b = document.querySelector('#info [data-amplia]'), f = document.activeElement.closest('.proj'); (f ? f.querySelector('.foto') : b).click(); },
    4: () => projeto(-1), 5: () => projeto(1), 6: () => pula(-1), 7: () => pula(1),
    9: pad => { if (barra.classList.contains('aberta')) escondeAjuda(); else { mostraAjuda(pad, 0); aviso = 0; } }
  };

  // X segurado: acelera o fantasma, com a vibração crescendo junto
  const largaX = () => { if (acelerou) S.fantasma.solta(); segura = 0; acelerou = false; };
  const seguraX = (pad, apertado, t, dt) => {
    if (!segura) return;
    if (!apertado || janela() || S.saiu >= .5) return largaX();
    if (t - segura < 220) return;
    acelerou = true; const f = S.fantasma.acelera(dt);
    if (t - tremeu > 120) { tremeu = t; treme(pad, Math.min(1, .15 + f * .85), 160); }
  };
  const morto = v => Math.abs(v) < .18 ? 0 : (v - Math.sign(v) * .18) / .82;
  const quadro = t => {
    const pads = [...navigator.getGamepads()].filter(p => p && p.connected); if (!pads.length) { largaX(); rodando = false; return; }
    requestAnimationFrame(quadro);
    const dt = Math.min(.05, (t - antes) / 1000); antes = t;
    // Com mais de um controle ligado, vale o que está sendo usado
    const pad = pads.find(p => p.buttons.some(b => b.pressed) || p.axes.slice(0, 4).some(v => Math.abs(v) > .4)) || pads[0];
    const b = pad.buttons.map(x => x.pressed || x.value > .5);
    // Controle genérico: o direcional pode vir como um eixo só, de -1 (cima) a 1, no sentido do relógio
    if (pad.mapping !== 'standard' && pad.axes.length > 9 && Math.abs(pad.axes[9]) <= 1.01) { const h = Math.round((pad.axes[9] + 1) * 3.5); b[12] = h === 0 || h === 1 || h === 7; b[15] = h > 0 && h < 4; b[13] = h > 2 && h < 6; b[14] = h > 4 && h < 8; }
    if (!document.hasFocus()) { largaX(); eram = b; return; }
    const [ex, ey, dxr] = [0, 1, 2].map(i => morto(pad.axes[i] || 0));
    if (b.some((v, i) => v && !eram[i]) || ex || ey || dxr) raiz.classList.add('controle');
    for (const i in ACOES) if (b[i] && !eram[i]) ACOES[i](pad);
    seguraX(pad, b[2], t, dt);
    const dx = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), dy = (b[13] ? 1 : 0) - (b[12] ? 1 : 0);
    if (!dx && !dy) repete = 0; else if (!repete || t > repete) { const primeiro = !repete; dy ? anda(0, dy) : anda(dx, 0); repete = t + (primeiro ? 380 : 150); }
    if (ey) { resto += ey * Math.abs(ey) * 1900 * dt; const n = Math.trunc(resto); resto -= n; if (n) (janela() || window).scrollBy({ top: n, behavior: 'instant' }); }
    if (dxr && casa && S.fantasma && !janela() && S.saiu < .9) S.fantasma.gira(dxr, dt);
    eram = b;
  };
  const liga = pad => {
    if (rodando) return; rodando = true; antes = performance.now();
    // Botão que já estava apertado ao abrir a página não conta como toque novo
    eram = pad.buttons.map(x => x.pressed); requestAnimationFrame(quadro);
    mostraAjuda(pad, 9000);
  };
  addEventListener('gamepadconnected', e => liga(e.gamepad));
  addEventListener('gamepaddisconnected', () => { if (![...navigator.getGamepads()].some(p => p && p.connected)) { escondeAjuda(); raiz.classList.remove('controle'); } });
  // Voltou ao mouse, ao toque ou ao teclado: some o destaque do controle
  for (const n of ['pointerdown', 'wheel']) addEventListener(n, () => raiz.classList.remove('controle'), { passive: true });
  addEventListener('keydown', e => { if (e.isTrusted) raiz.classList.remove('controle'); });
})();
