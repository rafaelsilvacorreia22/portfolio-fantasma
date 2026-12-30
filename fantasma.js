// Fantasma em 3D (three.js r128). criaFantasma() devolve { group, tick(t) }.
// Unidade: 150 px do desenho original; origem na altura das argolas.
(() => {
  const T = THREE, PI = Math.PI;
  const C = { teal: '#3aab8d', escuro: '#21705a', pano: '#dbe5e2', sombra: '#97a09d', linha: '#06231d', neon: '#1dffc6', metal: '#b9c1be' };

  // Três tons com passagem macia; o tom mais escuro é quase igual ao da sombra projetada
  const passo = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const ramp = new T.DataTexture(new Uint8Array([...Array(128)].map((_, i) => { const x = i / 127; return 255 * (.1 + .5 * passo(.5, .56, x) + .4 * passo(.7, .78, x)); })), 128, 1, T.LuminanceFormat);
  ramp.minFilter = ramp.magFilter = T.LinearFilter; ramp.needsUpdate = true;
  // Toon com luz de recorte na silhueta, degradê vertical e, no metal, um reflexo
  const toon = (color, side = T.FrontSide, { rim = .22, metal = 0, grad = 0 } = {}) => {
    const m = new T.MeshToonMaterial({ color: new T.Color(color).convertSRGBToLinear(), gradientMap: ramp, side });
    m.shadowSide = T.DoubleSide;
    m.userData = { rim, metal, grad };
    m.onBeforeCompile = s => {
      s.uniforms.uRim = { value: rim }; s.uniforms.uMetal = { value: metal }; s.uniforms.uGrad = { value: grad };
      s.vertexShader = 'varying float vAlt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlt = position.y;');
      s.fragmentShader = 'uniform float uRim, uMetal, uGrad;\nvarying float vAlt;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', `
        vec3 olhar = normalize(vViewPosition);
        float beira = 1. - clamp(dot(olhar, normal), 0., 1.);
        gl_FragColor.rgb *= mix(1., mix(.62, 1.06, smoothstep(-2.3, 1.4, vAlt)), uGrad);
        gl_FragColor.rgb += (diffuseColor.rgb * .7 + .3) * uRim * smoothstep(.55, .8, beira) * smoothstep(-.3, .6, normal.y + normal.x * .5);
        // Prata polida: reflete um estúdio imaginário (chão, horizonte escuro, faixa de luz, teto)
        if (uMetal > 0.) {
          vec3 rf = reflect(-olhar, normal);
          float h = rf.y + rf.x * .3 + vAlt * .35;
          float p = mix(.2, .5, smoothstep(-1., -.5, h));
          p = mix(p, .15, smoothstep(-.5, -.34, h));
          p = mix(p, .58, smoothstep(-.3, -.12, h));
          p = mix(p, .95, smoothstep(.08, .22, h));
          p = mix(p, .42, smoothstep(.34, .6, h));
          p = mix(p, .8, smoothstep(.75, 1., h));
          float luzAqui = clamp(dot(gl_FragColor.rgb, vec3(.333)) / max(dot(diffuseColor.rgb, vec3(.333)), .01), .5, 1.05);
          vec3 prata = p * luzAqui * mix(vec3(.9, .95, 1.), vec3(1.), p);
          prata += .9 * smoothstep(.955, .985, dot(normal, normalize(vec3(-.35, .55, .75))));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, prata, uMetal);
        }
        #include <tonemapping_fragment>`);
    };
    return m;
  };

  // Contorno de desenho: a mesma malha, virada do avesso e um pouco inflada
  const contorno = esp => {
    const m = new T.MeshBasicMaterial({ color: new T.Color(C.linha).convertSRGBToLinear(), side: T.BackSide });
    m.onBeforeCompile = s => {
      s.uniforms.esp = { value: esp };
      s.vertexShader = 'uniform float esp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * esp;');
    };
    return m;
  };
  const LINHA = contorno(.032), LINHA_FINA = contorno(.02);

  const peca = (geo, mat, linha = LINHA_FINA) => {
    const g = new T.Group();
    const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = !!mat.isMeshToonMaterial; g.add(m);
    if (linha) g.add(new T.Mesh(geo, linha));
    return g;
  };

  // Curva suave por pontos [x, y]; x decrescente ou crescente
  const curva = pts => x => {
    const s = pts[0][0] > pts[pts.length - 1][0] ? -1 : 1;
    let i = 0;
    while (i < pts.length - 2 && s * x > s * pts[i + 1][0]) i++;
    const [a, b] = [pts[i], pts[i + 1]], k = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
    const p = pts[i - 1] || a, n = pts[i + 2] || b, h = b[0] - a[0];
    const m0 = (b[1] - p[1]) / ((b[0] - p[0]) || 1) * h, m1 = (n[1] - a[1]) / ((n[0] - a[0]) || 1) * h;
    const k2 = k * k, k3 = k2 * k;
    return (2 * k3 - 3 * k2 + 1) * a[1] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[1] + (k3 - k2) * m1;
  };

  // Superfície f(u, v, vetor) numa grade, com a face externa para fora
  const malha = (nu, nv, f) => {
    const g = new T.BufferGeometry(), pos = new Float32Array((nu + 1) * (nv + 1) * 3), idx = [], p = new T.Vector3();
    const preenche = t => {
      let k = 0;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i / nu, j / nv, p, t); pos[k++] = p.x; pos[k++] = p.y; pos[k++] = p.z; }
    };
    preenche(0);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = ((nv >> 1) * (nu + 1) + (nu >> 1)) * 3, n = g.attributes.normal.array;
    if (pos[m] * n[m] + pos[m + 2] * n[m + 2] < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    g.base = { nu, nv, f };
    g.anima = t => { preenche(t); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
    return g;
  };

  // Traço grosso que acompanha a beirada de um pano aberto
  const beirada = (geo, ids, e = .022) => {
    const n = ids.length, g = new T.BufferGeometry(), pos = new Float32Array(n * 12), idx = [], src = geo.attributes.position;
    const a = new T.Vector3(), b = new T.Vector3(), t = new T.Vector3(), q = new T.Vector3(), w = new T.Vector3();
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) { const p = i * 4 + j, r = i * 4 + (j + 1) % 4; idx.push(p, r, p + 4, r, r + 4, p + 4); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx);
    g.anima = () => {
      for (let i = 0; i < n; i++) {
        a.fromBufferAttribute(src, ids[Math.max(0, i - 1)]); b.fromBufferAttribute(src, ids[Math.min(n - 1, i + 1)]); t.subVectors(b, a).normalize();
        a.fromBufferAttribute(src, ids[i]); q.set(a.x, 0, a.z).cross(t).normalize(); w.crossVectors(q, t).normalize();
        [[q, e], [w, e], [q, -e], [w, -e]].forEach(([v, k], j) => { b.copy(a).addScaledVector(v, k); pos.set([b.x, b.y, b.z], (i * 4 + j) * 3); });
      }
      g.attributes.position.needsUpdate = true;
    };
    g.anima();
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(C.linha).convertSRGBToLinear(), side: T.DoubleSide })); m.frustumCulled = false;
    return m;
  };
  // Peça chapada extrudada com contorno por igual
  const chapa = (forma, prof, mat) => {
    const g = new T.Group(), op = (d, b) => ({ depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 });
    g.add(new T.Mesh(new T.ExtrudeGeometry(forma, op(prof, .01)), mat), new T.Mesh(new T.ExtrudeGeometry(forma, op(prof, .04)), new T.MeshBasicMaterial({ color: new T.Color(C.linha).convertSRGBToLinear(), side: T.BackSide })));
    g.children[0].castShadow = g.children[0].receiveShadow = true;
    return g;
  };

  // Tubo que afina nas pontas (sobrancelhas, fita, borda do capuz)
  const tubo = (pts, raio, achata = 1, n = 40) => {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
    c.arcLengthDivisions = n * 2;
    const g = new T.TubeGeometry(c, n, 1, 10, false);
    const a = g.attributes.position, nn = g.attributes.normal, o = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      c.getPointAt(i / n, o); const r = raio(i / n);
      for (let j = 0; j <= 10; j++) { const k = i * 11 + j; a.setXYZ(k, o.x + nn.getX(k) * r, o.y + nn.getY(k) * r, o.z + nn.getZ(k) * r * achata); }
    }
    g.computeVertexNormals();
    return g;
  };

  const raioCorpo = curva([[1.86, .02], [1.82, .3], [1.72, .5], [1.55, .65], [1.3, .73], [.8, .79], [.3, .86], [-.1, .97], [-.6, 1.28], [-1.25, 1.72]]);
  const raioCapuz = curva([[2.2, .004], [1.95, .34], [1.7, .66], [1.3, 1.08], [.98, 1.44], [.78, 1.5], [.5, 1.3], [.25, 1.08], [0, 1.04]]);
  const abertura = curva([[2.2, .14], [1.95, .48], [1.7, .66], [1.3, .96], [.98, 1.12], [.78, 1.18], [.5, 1.02], [.25, .74], [0, .62]]);
  const FZ = .82;

  // Rosto desenhado nas coordenadas do desenho original
  const rosto = () => {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const x = c.getContext('2d'), W = 250;
    x.scale(1024 / W, 1024 / W); x.translate(-343, -205); x.lineJoin = x.lineCap = 'round';
    const f = (d, cor, l) => { const p = new Path2D(d); if (cor) { x.fillStyle = cor; x.fill(p); } if (l) { x.lineWidth = l; x.strokeStyle = C.linha; x.stroke(p); } };
    const esq = 'M368 305 C370 280 388 270 407 270 C432 271 446 290 447 311 C420 317 392 318 374 313 Z', dir = 'M479 303 C482 279 502 266 522 266 C546 267 560 285 563 308 C540 314 505 313 479 303 Z';
    f(esq, '#1f2b29', 3); f(dir, '#1f2b29', 3);
    x.shadowColor = C.neon; x.shadowBlur = 26;
    x.fillStyle = C.neon;
    for (const [a, b] of [[394, 294], [499, 290]]) { x.beginPath(); x.ellipse(a, b, 5.5, 9.5, 0, 0, 7); x.fill(); }
    x.shadowBlur = 0;
    f('M374 308 C382 303 392 306 392 311 C386 318 377 315 374 308 Z', '#7fe3e0', 2);
    f('M541 300 C548 297 552 304 558 298 C561 304 556 308 559 313 C557 319 549 317 549 309 C543 308 539 305 541 300 Z', '#7fe3e0', 2);
    const boca = 'M372 325 C400 334 430 332 465 335 C500 331 535 331 566 319 C556 362 532 398 514 428 C500 447 452 448 437 424 C414 394 388 366 372 325 Z';
    f(boca, '#176851', 0);
    x.save(); x.clip(new Path2D(boca));
    f('M437 424 C438 404 456 398 471 409 C487 394 514 400 516 424 C510 452 446 452 437 424 Z', C.neon, 3);
    f('M455 373 C453 361 463 358 468 364 C476 359 487 364 485 376 C481 393 460 393 455 373 Z', '#04140f', 0);
    const dentes = [[385, 331, 420, 334, 417, 360], [434, 333, 460, 335, 450, 357], [481, 334, 505, 332, 492, 354], [526, 331, 562, 322, 541, 354]];
    for (const [a, b, d, e, g, h] of dentes) f(`M${a} ${b} L${d} ${e} L${g} ${h} Z`, '#fff', 3);
    for (const [a, b, d, e, g, h] of [[428, 420, 441, 428, 433, 402], [452, 442, 465, 445, 457, 422], [473, 445, 484, 444, 479, 424], [495, 440, 509, 432, 503, 414], [521, 408, 531, 392, 525, 388]]) f(`M${a} ${b} L${d} ${e} L${g} ${h} Z`, '#fff', 3);
    x.restore();
    f(boca, null, 4.5);
    f('M367 328 C370 324 374 323 378 325 M560 317 C564 316 568 317 569 321', null, 4);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return t;
  };

  // ===== Física do tecido =====
  // Pano de partículas (Verlet + distâncias fixas) no espaço do fantasma: quando ele gira ou sobe, as partículas ficam para trás.
  // A simulação usa metade da malha; o resto é interpolado.
  const GRAV = 6, DT = 1 / 60;
  const RAIOS = [...Array(160)].map((_, i) => raioCorpo(-2.6 + i * .03)), raioEm = y => RAIOS[Math.max(0, Math.min(159, Math.round((y + 2.6) / .03)))];
  // Contorno real do corpo (que também é pano) por ângulo e altura, para a capa não atravessar as dobras dele
  const NA = 48, NY = 44, setor = (x, z) => Math.floor((Math.atan2(x, z) / PI + 1) * NA / 2) % NA, faixa = y => Math.floor((y + 2.6) / .08);
  const silhueta = (P, N, tab, L) => {
    tab.fill(0);
    for (let k = 0; k < N * 3; k += 3) {
      const z = P[k + 2] / FZ, d = Math.hypot(P[k], z), a = setor(P[k], z), h = faixa(P[k + 1]);
      for (let i = -L; i <= L; i++) for (let j = Math.max(0, h - L); j <= Math.min(NY - 1, h + L); j++) { const q = (a + i + NA) % NA * NY + j; if (tab[q] < d) tab[q] = d; }
    }
  };
  // Normais suaves direto nos arrays (bem mais rápido que computeVertexNormals)
  const normais = geo => {
    const p = geo.attributes.position.array, n = geo.attributes.normal.array, ix = geo.index.array; n.fill(0);
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = p[c] - p[b], uy = p[c + 1] - p[b + 1], uz = p[c + 2] - p[b + 2], vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
    }
    for (let i = 0; i < n.length; i += 3) { const d = 1 / (Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1); n[i] *= d; n[i + 1] *= d; n[i + 2] *= d; }
    geo.attributes.normal.needsUpdate = true;
  };
  const tecido = (geo, op) => {
    const { nu, nv, f } = geo.base, cu = nu / 2, cv = nv / 2, W = cu + 1, H = cv + 1, N = W * H, fecha = op.fecha;
    const id = (i, j) => j * W + (fecha ? (i + cu) % cu : i), v = new T.Vector3();
    const P = new Float32Array(N * 3), Q = new Float32Array(N * 3), A = new Float32Array(N * 3), D = new Float32Array(N * 3), R = geo.attributes.position.array.slice();
    const alvo = t => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { f(i / cu, j / cv, v, t); v.toArray(A, (j * W + i) * 3); } };
    let vez = 0; alvo(0); P.set(A); Q.set(A); D.set(A);
    const preso = [...Array(H)].map((_, j) => op.preso(j / cv)), puxa = [...Array(H)].map((_, j) => op.puxa(j / cv));
    const lig = [], liga = (a, b, k) => { a *= 3; b *= 3; lig.push([a, b, Math.hypot(A[a] - A[b], A[a + 1] - A[b + 1], A[a + 2] - A[b + 2]), k]); };
    const mu = fecha ? cu : W;
    for (let j = 0; j < H; j++) for (let i = 0; i < mu; i++) {
      const tem = k => fecha || i + k <= cu;
      if (tem(1)) liga(id(i, j), id(i + 1, j), 1);
      if (j < cv) liga(id(i, j), id(i, j + 1), 1);
      if (j < cv && tem(1)) { liga(id(i, j), id(i + 1, j + 1), .5); liga(id(i + 1, j), id(i, j + 1), .5); }
      if (tem(2)) liga(id(i, j), id(i + 2, j), op.dobra); if (j < cv - 1) liga(id(i, j), id(i, j + 2), op.dobra);
    }
    const nl = lig.length, LP = new Int32Array(lig.map(l => l[0])), LQ = new Int32Array(lig.map(l => l[1])), LL = new Float32Array(lig.map(l => l[2])), solto = k => preso[k / 3 / W | 0] ? 0 : 1;
    const WP = new Float32Array(lig.map(l => { const p = solto(l[0]), q = solto(l[1]); return p + q ? p * l[3] / (p + q) : 0; })), WQ = new Float32Array(lig.map(l => { const p = solto(l[0]), q = solto(l[1]); return p + q ? q * l[3] / (p + q) : 0; }));
    const a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3(), vel = new T.Vector3();
    const M = new Float32Array((nu + 1) * H * 3);
    return {
      P, N,
      // Troca de referencial: o fantasma andou, o pano ainda não
      arrasta(g, dy) {
        const c = Math.cos(-g), s = Math.sin(-g);
        for (const X of [P, Q]) for (let k = 0; k < N * 3; k += 3) { const x = X[k], z = X[k + 2]; X[k] = x * c + z * s; X[k + 1] -= dy; X[k + 2] = z * c - x * s; }
      },
      passo(t, vento) {
        if (vez++ % 3 === 0) alvo(t);
        for (let j = 0; j < H; j++) for (let i = 0; i < mu; i++) {
          const k = (j * W + i) * 3;
          if (preso[j]) { for (let c = 0; c < 3; c++) Q[k + c] = P[k + c] = A[k + c]; continue; }
          const e = id(fecha ? i - 1 : Math.max(0, i - 1), j) * 3, d = id(fecha ? i + 1 : Math.min(cu, i + 1), j) * 3, c = k - W * 3, o = j < cv ? k + W * 3 : k;
          a.set(P[d] - P[e], P[d + 1] - P[e + 1], P[d + 2] - P[e + 2]); b.set(P[o] - P[c], P[o + 1] - P[c + 1], P[o + 2] - P[c + 2]);
          n.crossVectors(a, b).normalize(); vel.set(P[k] - Q[k], P[k + 1] - Q[k + 1], P[k + 2] - Q[k + 2]);
          const ar = (n.dot(vento) - n.dot(vel) / DT) * op.ar * DT * DT, g = puxa[j];
          for (let c = 0; c < 3; c++) { const x = P[k + c], m = (c ? c > 1 ? vel.z : vel.y : vel.x) * .985 + (c ? c > 1 ? n.z : n.y : n.x) * ar - (c === 1 ? GRAV * op.peso * DT * DT : 0); Q[k + c] = x; P[k + c] = x + (m > .16 ? .16 : m < -.16 ? -.16 : m) + (A[k + c] - x) * g; }
        }
        for (let r = 0; r < op.voltas; r++) {
          for (let l = 0; l < nl; l++) {
            const wp = WP[l], wq = WQ[l]; if (wp + wq === 0) continue;
            const p = LP[l], q = LQ[l], x = P[q] - P[p], y = P[q + 1] - P[p + 1], z = P[q + 2] - P[p + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, e = (d - LL[l]) / d;
            P[p] += x * e * wp; P[p + 1] += y * e * wp; P[p + 2] += z * e * wp; P[q] -= x * e * wq; P[q + 1] -= y * e * wq; P[q + 2] -= z * e * wq;
          }
          if (op.fora && r % 2 === 0) for (let j = 0; j < H; j++) if (!preso[j]) for (let k = j * W * 3; k < (j + 1) * W * 3; k += 3) {
            const y = P[k + 1], x = P[k], z = P[k + 2] / FZ, d = Math.sqrt(x * x + z * z) || 1e-6; if (d > 2.4) continue;
            const a = setor(x, z), h = faixa(y);
            const R = Math.max(y < -1.6 ? 0 : raioEm(y), h >= 0 && h < NY ? op.tab[a * NY + h] : 0) + op.fora;
            if (d < R) { P[k] = x / d * R; P[k + 2] = z / d * R * FZ; Q[k] += (P[k] - Q[k]) * .25; Q[k + 1] += (y - Q[k + 1]) * .25; Q[k + 2] += (P[k + 2] - Q[k + 2]) * .25; }
          }
        }
        if (fecha) for (let j = 0; j < H; j++) for (let c = 0; c < 3; c++) { P[(j * W + cu) * 3 + c] = P[j * W * 3 + c]; Q[(j * W + cu) * 3 + c] = Q[j * W * 3 + c]; }
      },
      desenha() {
        const o = geo.attributes.position.array, S = (nu + 1) * 3, dif = k => P[k] - D[k];
        const col = i => fecha ? (i + cu) % cu : Math.max(0, Math.min(cu, i)), lin = j => Math.max(0, Math.min(cv, j));
        for (let j = 0; j < H; j++) for (let i = 0; i <= nu; i++) for (let c = 0; c < 3; c++) {
          const q = i >> 1, g = x => dif((j * W + col(x)) * 3 + c);
          M[j * S + i * 3 + c] = i & 1 ? (9 * (g(q) + g(q + 1)) - g(q - 1) - g(q + 2)) / 16 : g(q);
        }
        for (let j = 0; j <= nv; j++) for (let k = 0; k < S; k++) {
          const q = j >> 1, g = x => M[lin(x) * S + k];
          o[j * S + k] = R[j * S + k] + (j & 1 ? (9 * (g(q) + g(q + 1)) - g(q - 1) - g(q + 2)) / 16 : g(q));
        }
        geo.attributes.position.needsUpdate = true; normais(geo);
      }
    };
  };

  // Fita do ombro: corda com o pingente pesado na ponta
  const corda = (pts, base, raio, geo, pin, capa, gomos) => {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p).add(base))), n = 10, A = c.getSpacedPoints(n - 1);
    A.push(A[n - 1].clone().add(new T.Vector3(0, -.5, 0)));
    const P = A.map(p => p.clone()), Q = A.map(p => p.clone()), L = A.slice(1).map((p, i) => p.distanceTo(A[i])), L2 = A.slice(2).map((p, i) => p.distanceTo(A[i])), S = L.reduce((a, l) => [...a, a[a.length - 1] + l], [0]), v = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    const une = (i, j, l, k) => { v.subVectors(P[j], P[i]); const d = v.length() || 1e-6, wi = i < 2 ? 0 : i === n ? .25 : 1, wj = j < 2 ? 0 : j === n ? .25 : 1; if (!(wi + wj)) return; v.multiplyScalar((d - l) / d * k / (wi + wj)); P[i].addScaledVector(v, wi); P[j].addScaledVector(v, -wj); };
    return {
      arrasta(g, dy) { for (const X of [P, Q]) for (const p of X) { p.applyAxisAngle(Y, -g); p.y -= dy; } },
      passo(vento) {
        for (let i = 0; i <= n; i++) {
          if (i < 2) { P[i].copy(A[i]); Q[i].copy(A[i]); continue; }
          v.subVectors(P[i], Q[i]).multiplyScalar(.985).clampLength(0, .16); Q[i].copy(P[i]); P[i].add(v).addScaledVector(vento, .25 * DT * DT); P[i].y -= GRAV * DT * DT;
          if (i < 7) P[i].lerp(A[i], .05 * (1 - i / 7));
        }
        for (let r = 0; r < 12; r++) {
          for (let i = 0; i < n; i++) une(i, i + 1, L[i], 1);
          for (let i = 0; i < n - 2; i++) une(i, i + 2, L2[i], .25);
          // A fita não dobra sobre si mesma nem dá a volta no pingente
          for (let i = 0; i <= n - 3; i++) for (let j = i + 3; j <= n; j++) { const m = Math.min(.8, .72 * (S[j] - S[i])); if (P[i].distanceTo(P[j]) < m) une(i, j, m, .5); }
          // O pingente é pesado: a fita não o levanta até o rosto
          for (let i = 3; i <= n; i++) { const m = A[0].y + .3 - .055 * i; if (P[i].y > m) P[i].y = m; }
          if (r % 4 === 3) for (let i = 3; i <= n; i++) {
            const p = P[i], d = Math.hypot(p.x, p.z) || 1e-6; let m = 0;
            for (let k = 0; k < capa.N * 3; k += 3) { if (Math.abs(capa.P[k + 1] - p.y) > .22) continue; const x = capa.P[k], z = capa.P[k + 2], q = Math.hypot(x, z); if ((x * p.x + z * p.z) / (q * d) > .985 && q > m) m = q; }
            m += i >= n - 1 ? .24 : .15; if (m > .3 && d < m) { const e = Math.min(m / d, 1.03); p.x *= e; p.z *= e; }
          }
        }
      },
      desenha() {
        const g = tubo(P.slice(0, n).map(p => [p.x - base.x, p.y - base.y, p.z - base.z]), raio, .5, gomos);
        geo.attributes.position.array.set(g.attributes.position.array); geo.attributes.normal.array.set(g.attributes.normal.array);
        geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; geo.computeBoundingSphere();
        pin.position.subVectors(P[n - 1], base); v.subVectors(P[n], P[n - 1]);
        const lim = x => Math.tanh(x / .4) * .4; pin.rotation.z = lim(Math.atan2(v.x, Math.max(.05, -v.y))); pin.rotation.x = -lim(Math.atan2(v.z, Math.max(.05, -v.y)));
      }
    };
  };

  // Demais expressões, traçadas sobre os desenhos (rostos.js)
  const rostoNovo = (R, lado) => {
    const c = document.createElement('canvas'); c.width = c.height = lado;
    const x = c.getContext('2d'); x.scale(lado / 250, lado / 250); x.translate(17, -5); x.scale(.2, .2); x.lineJoin = x.lineCap = 'round';
    const pinta = (d, cor) => { x.fillStyle = cor; x.fill(new Path2D(d)); };
    for (const o of R.olhos) {
      pinta(o.fora, '#04140f'); pinta(o.dentro, '#1f2b29');
      x.save(); x.clip(new Path2D(o.dentro)); x.shadowColor = C.neon; x.shadowBlur = R.halo || 40; x.fillStyle = C.neon;
      for (const l of o.luz) { const p = Array.isArray(l) ? new Path2D() : new Path2D(l); if (Array.isArray(l)) l[4] ? p.roundRect(l[0] - l[2], l[1] - l[3], l[2] * 2, l[3] * 2, l[2]) : p.ellipse(l[0], l[1], l[2], l[3], 0, 0, 7); x.fill(p); }
      x.restore();
    }
    for (const d of R.tracos) pinta(d, '#04140f');
    if (R.boca) { pinta(R.boca, '#176851'); if (R.bocaLinha) { x.lineWidth = R.bocaLinha; x.strokeStyle = '#04140f'; x.stroke(new Path2D(R.boca)); } }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return t;
  };
  // Sobrancelha em relevo: o traçado vira uma peça com espessura, curvada sobre o rosto
  const px = x => (360 + x / 5 - 468) * .006, py = y => .93 - (200 + y / 5 - 330) / 150;
  const relevo = (x, y) => { const R = raioCorpo(y), k = Math.min(1, Math.abs(x) / R); return R * (.65 * Math.sqrt(1 - k * k) + .35 * (1 - k * k / 2)) * FZ + .03; };
  // Fica colada no rosto. Só de frente ela passa por cima da borda do capuz, como no desenho; ao girar, o capuz volta a cobrir
  const tintaSobr = new T.MeshBasicMaterial({ color: new T.Color('#04140f').convertSRGBToLinear() });
  tintaSobr.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      float deFrente = smoothstep(.72, .97, normalize((modelViewMatrix * vec4(0., 0., 1., 0.)).xyz).z);
      vec4 perto = projectionMatrix * vec4(mvPosition.xyz * (1. - .5 * deFrente / length(mvPosition.xyz)), 1.);
      gl_Position.z = perto.z / perto.w * gl_Position.w;`);
  };
  // Divide os triângulos grandes, para a peça dobrar macio sobre a curva
  const refina = (g, lim) => {
    const o = (g.index ? g.toNonIndexed() : g).attributes.position.array, sai = [], fila = [];
    for (let i = 0; i < o.length; i += 9) fila.push([[o[i], o[i + 1], o[i + 2]], [o[i + 3], o[i + 4], o[i + 5]], [o[i + 6], o[i + 7], o[i + 8]]]);
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    while (fila.length) {
      const [a, b, c] = fila.pop(), x = d2(a, b), y = d2(b, c), z = d2(c, a), m = Math.max(x, y, z);
      if (m <= lim * lim) { sai.push(...a, ...b, ...c); continue; }
      const [p, q, w] = m === x ? [a, b, c] : m === y ? [b, c, a] : [c, a, b], h = p.map((v, i) => (v + q[i]) / 2);
      fila.push([p, h, w], [h, q, w]);
    }
    const n = new T.BufferGeometry(); n.setAttribute('position', new T.BufferAttribute(new Float32Array(sai), 3)); return n;
  };
  const sobrancelha = (d, mat) => {
    const f = new T.Shape(), n = d.match(/[MCLZ]|-?[\d.]+/g); let i = 0, c = '';
    while (i < n.length) {
      if (/[A-Z]/.test(n[i])) c = n[i++]; if (c === 'Z') break;
      const v = n.slice(i, i += c === 'C' ? 6 : 2).map((q, j) => j % 2 ? py(+q) : px(+q));
      f[{ M: 'moveTo', L: 'lineTo', C: 'bezierCurveTo' }[c]](...v);
    }
    const g = refina(new T.ExtrudeGeometry(f, { depth: .004, bevelEnabled: true, bevelSize: .004, bevelThickness: .006, bevelSegments: 2, curveSegments: 10 }), .05), a = g.attributes.position;
    for (let j = 0; j < a.count; j++) a.setZ(j, a.getZ(j) + relevo(a.getX(j), a.getY(j)));
    g.computeVertexNormals();
    return new T.Mesh(g, mat);
  };

  // Texturas prontas, divididas entre os fantasmas da página. pisca = [topo, meio, base] dos olhos na textura
  const prontos = {}, ROSTOS = window.ROSTOS || {};
  const texturaRosto = (nome, leve) => prontos[nome] || (prontos[nome] = ROSTOS[nome] ? rostoNovo(ROSTOS[nome], leve ? 1024 : 2048) : rosto());
  const faixaOlhos = nome => { const R = ROSTOS[nome]; return R ? R.pisca.map(y => 1 - (y * .2 - 5) / 250) : [.76, .648, .544]; };

  // "SR" pendurado: S em gancho encostado no R
  const pingente = () => {
    const r = new T.Shape([[0, 0], [.12, .02], [.16, .3], [.24, .3], [.42, -.02], [.58, .04], [.38, .34], [.52, .5], [.46, .82], [.08, .74], [-.18, .56], [-.12, .46], [.06, .5]].map(p => new T.Vector2(...p)));
    r.holes.push(new T.Path([[.17, .42], [.32, .45], [.36, .66], [.17, .62]].map(p => new T.Vector2(...p))));
    const g = new T.Group();
    g.add(chapa(r, .1, toon(C.metal, T.FrontSide, { metal: 1 })));
    g.add(peca(tubo([[-.14, .5, .05], [-.02, .3, .05], [.02, .1, .05], [-.08, -.06, .05], [-.24, .02, .05]], k => .055 * (1.1 - k * .8)), toon(C.metal, T.FrontSide, { metal: 1 })));
    return g;
  };

  // leve: malhas com um quarto dos pontos, para celular. O balanço é o mesmo, com muito menos conta
  window.criaFantasma = ({ leve = false, rosto: inicio = 'sorriso' } = {}) => {
    const CU = leve ? 42 : 84, CV = leve ? 20 : 34, MU = leve ? 48 : 96, MV = leve ? 14 : 26;
    const G = new T.Group(), viva = [];
    const pano = (geo, fora, dentro, linha = LINHA) => {
      const a = new T.Mesh(geo, toon(fora, T.FrontSide, { grad: 1 })), b = new T.Mesh(geo, toon(dentro, T.BackSide, { rim: 0, grad: .6 }));
      a.castShadow = a.receiveShadow = b.receiveShadow = true; G.add(a, b, new T.Mesh(geo, linha));
    };

    const corpo = malha(CU, CV, (u, v, p, t) => {
      const a = PI + u * PI * 2, y = 1.86 - (v < .25 ? v * v / .25 * .55 + v * .25 : .2 + (v - .25) / .75 * 2.91), w = T.MathUtils.smoothstep(-y, .05, 1.25);
      const s = Math.sin(a), k = Math.cos(a * 5 + .6), r = raioCorpo(y) * (1 + w * (.12 * k + .02 * Math.sin(t * 2.2 + a * 3)));
      p.set(r * s, y + w * (.34 * Math.abs(s) ** 3 + .17 * k + .03 * Math.sin(t * 2 + a * 2)), r * Math.cos(a) * FZ);
    });
    viva.push(corpo);
    pano(corpo, C.pano, C.sombra);

    { const l = beirada(corpo, [...Array(CU + 1)].map((_, i) => CV * (CU + 1) + i)); viva.push(l.geometry); G.add(l); }

    // Rosto colado na curvatura do corpo
    const cara = new T.PlaneGeometry(1.667, 1.667, 40, 40), cp = cara.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i) * .9, y = cp.getY(i) + .93, R = raioCorpo(Math.min(1.8, y));
      cp.setXYZ(i, x, y, Math.sqrt(Math.max(.0, R * R - x * x)) * FZ + .025);
    }
    // Piscar: a faixa dos olhos se achata até virar um risco; a troca de rosto acontece com eles fechados
    const uPisca = { value: 0 }, uFaixa = { value: new T.Vector3() }, tintaCara = new T.MeshBasicMaterial({ map: texturaRosto(inicio, leve), transparent: true, alphaTest: .04 });
    tintaCara.onBeforeCompile = s => {
      s.uniforms.uPisca = uPisca; s.uniforms.uFaixa = uFaixa;
      s.fragmentShader = 'uniform float uPisca;\nuniform vec3 uFaixa;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        vec2 q = vUv; float some = 1., fecha = 0.;
        if (uPisca > 0. && q.y < uFaixa.x && q.y > uFaixa.z) { q.y = uFaixa.y + (q.y - uFaixa.y) / max(1. - uPisca, .09); fecha = uPisca * uPisca; some = step(q.y, uFaixa.x) * step(uFaixa.z, q.y); }
        vec4 texelColor = mapTexelToLinear(uPisca > 0. ? texture2D(map, q, -8.) : texture2D(map, q)); texelColor.a *= some; texelColor.rgb = mix(texelColor.rgb, vec3(.002, .007, .005), fecha);
        diffuseColor *= texelColor;`);
    };
    G.add(new T.Mesh(cara, tintaCara));

    const preto = new T.MeshBasicMaterial({ color: new T.Color('#04140f').convertSRGBToLinear() });
    const grossura = k => .085 * Math.max(0, Math.sin((k * .9 + .1) * PI)) ** .6 + .001;
    const noRosto = (x, y) => { const R = raioCorpo(y); return [x, y, Math.sqrt(Math.max(0, R * R - x * x)) * FZ + .05]; };
    // Cada expressão tem as próprias sobrancelhas, criadas na primeira vez que ela é usada
    const testas = {}, testa = nome => {
      if (testas[nome]) return testas[nome];
      const g = testas[nome] = new T.Group(); g.visible = false; G.add(g);
      if (ROSTOS[nome]) for (const d of ROSTOS[nome].sobr) g.add(sobrancelha(d, tintaSobr));
      else for (const s of [-1, 1]) g.add(new T.Mesh(tubo([noRosto(s * .56, 1.36), noRosto(s * .46, 1.48), noRosto(s * .28, 1.52), noRosto(s * .17, 1.487)], grossura, .7), preto));
      return g;
    };
    let atual = '', quer = inicio, desde = 0;
    const veste = nome => { if (atual) testa(atual).visible = false; atual = nome; testa(nome).visible = true; tintaCara.map = texturaRosto(nome, leve); uFaixa.value.set(...faixaOlhos(nome)); };
    veste(inicio);
    const pisca = () => {
      if (!desde) return;
      const k = performance.now() - desde; let f = k / 70;
      if (f >= 1) { if (atual !== quer) veste(quer); f = k < 110 ? 1 : 1 - (k - 110) / 130; if (f <= 0) { f = 0; desde = 0; } }
      uPisca.value = f; testa(atual).position.y = -.05 * f;
    };

    // Capuz aberto na frente, forro escuro e borda grossa
    const ponto = (lado, y, fora = 0) => { const a = abertura(y) * lado, r = raioCapuz(y) + fora; return [r * Math.sin(a), y, r * Math.cos(a) * FZ + .03]; };
    const capuz = malha(56, 40, (u, v, p) => {
      const y = 2.2 * (1 - v), ab = abertura(y), a = ab + u * (PI * 2 - ab * 2), r = raioCapuz(y) * (1 - .05 * Math.exp(-(((y - .62 - .25 * Math.cos(a)) / .1) ** 2)) * passo(0, .2, Math.min(u, 1 - u)) + .03 * Math.exp(-(((y - 1.25 + .2 * Math.cos(a)) / .16) ** 2)) * passo(0, .2, Math.min(u, 1 - u)));
      p.set(r * Math.sin(a), y, r * Math.cos(a) * FZ);
    });
    pano(capuz, C.teal, C.escuro);
    const ys = [2.24, 2, 1.8, 1.55, 1.3, 1.1, .92, .76, .6, .42, .26, .13];
    for (const s of [-1, 1]) {
      G.add(peca(tubo(ys.map(y => ponto(s, y)), k => (.06 + .05 * Math.sin(k * PI)) * passo(-.02, .12, k), 1, 80), toon(C.teal), LINHA_FINA));
      // Dobra do pano até a argola
      G.add(peca(tubo([[s * .98, .24, .36], [s * .92, .13, .62], [s * .76, .04, .76], [s * .58, .02, .79]], k => (.2 - .1 * k) * passo(-.03, .4, k) * Math.sqrt(Math.max(.02, 1 - Math.max(0, (k - .82) / .18) ** 2)), .6), toon(C.teal), LINHA_FINA));
      const anel = peca(new T.TorusGeometry(.2, .045, 12, 36), toon(C.metal, T.FrontSide, { metal: 1 })); anel.position.set(s * .36, 0, .93); anel.rotation.y = s * .25; G.add(anel);
      const conta = peca(new T.SphereGeometry(.045, 14, 10), toon(C.metal, T.FrontSide, { metal: 1 })); conta.position.set(s * .13, -.02, .98); G.add(conta);
    }
    const bico = new T.Mesh(new T.SphereGeometry(.036, 16, 12), toon(C.teal)); bico.position.set(0, 2.185, .015); G.add(bico);
    const elo = peca(new T.CylinderGeometry(.032, .032, .18, 20), toon(C.metal, T.FrontSide, { metal: 1 })); elo.rotation.z = PI / 2; elo.position.set(0, -.02, .98); G.add(elo);

    // Capa com pontas compridas, balançando
    const capa = malha(MU, MV, (u, v, p, t) => {
      const ab = .52 + v * .7, a = ab + u * (PI * 2 - ab * 2), s = Math.sin(a), ponta = Math.max(0, 1 - Math.min(u, 1 - u) / .13) ** 1.5;
      const onda = Math.sin(a * 6 + t * 2.4 - v * 3) * .1 * v + Math.sin(a * 2 - t * 1.6) * .07 * v + (Math.sqrt(Math.sin(a * 5.5 + .5 + Math.sin(t * 1.3) * .08) ** 2 + .06) - .65) * .17 * passo(.12, .8, v) * (1 - ponta);
      const r = 1.06 + v ** .7 * (1.2 + .7 * s * s) + onda + ponta * v * v * .15;
      p.set(r * s * (1 + v * .12), .2 - v ** 1.35 * (2.3 - 1.55 * s * s + ponta * v * 1.15) + onda * .8, r * Math.cos(a) * FZ - v * .15);
    });
    viva.push(capa);
    pano(capa, C.teal, C.escuro, LINHA_FINA);

    { const c = [...Array(MV + 1)].map((_, j) => j * (MU + 1)), b = [...Array(MU + 1)].map((_, i) => MV * (MU + 1) + i), d = c.map(k => k + MU).reverse(); const l = beirada(capa, [...c, ...b.slice(1), ...d.slice(1)]); viva.push(l.geometry); G.add(l); }

    // Fita do ombro com o pingente
    const cauda = new T.Group(); cauda.position.set(-1.15, .2, .25);
    const fio = [[0, 0, 0], [-.5, .32, .3], [-1.02, .22, .62], [-1.4, -.2, .86], [-1.4, -.72, .95]], grosso = k => (.2 * (1 - k) ** .7 + .012) * passo(-.02, .14, k), GOMOS = leve ? 20 : 50, fita = tubo(fio, grosso, .5, GOMOS);
    cauda.add(peca(fita, toon(C.teal)));
    const pin = pingente(); pin.position.set(-1.6, -.86, .93); pin.rotation.y = -.3; cauda.add(pin);
    pin.children.forEach(m => { m.position.set(-.3, -.8, 0); });
    G.add(cauda);

    const tab = new Float32Array(NA * NY), mantas = [tecido(corpo, { fecha: true, preso: v => v < .77, puxa: v => .1 - .07 * passo(.77, 1, v), dobra: .3, ar: 1.2, peso: .4, voltas: 3 }),
      tecido(capa, { preso: v => v < .1, puxa: v => .02 * (1 - v) + .01, dobra: .5, ar: 2, peso: .5, fora: .15, tab, voltas: 5 })];
    const laco = corda(fio, cauda.position, grosso, fita, pin, mantas[1], GOMOS), vento = new T.Vector3(), v0 = new T.Vector3(), eixo = new T.Vector3(0, 1, 0);
    let antes = null, giro = 0, alto = 0, sobra = 0;
    const simula = t => {
      vento.copy(eu.sopro).add(v0.set(Math.sin(t * .9) * .5 + Math.sin(t * 2.3) * .3, Math.sin(t * 1.7) * .2, Math.sin(t * 1.3) * .4)).multiplyScalar(eu.vento).applyAxisAngle(eixo, -giro);
      mantas[0].passo(t, vento); silhueta(mantas[0].P, mantas[0].N, tab, leve ? 2 : 1); mantas[1].passo(t, vento); laco.passo(vento);
    };
    const move = (g, y) => { for (const m of [...mantas, laco]) m.arrasta(g, y); giro += g; alto += y; };
    // Giro e altura somados aos dos grupos de fora, na escala do fantasma
    const pose = () => { let g = 0, y = 0, e = 1; for (let o = G; o; o = o.parent) { g += o.rotation.y; y = y * o.scale.y + o.position.y; e *= o.scale.y; } return [g, y / e]; };
    let custo = 0;
    const fisica = t => {
      const [rumo, altura] = pose();
      if (antes === null) { giro = rumo; alto = altura; for (let i = 0; i < (leve ? 24 : 45); i++) simula(t - (24 - i) * DT); antes = t; }
      sobra = Math.min(sobra + Math.max(0, t - antes), DT * 4); antes = t;
      let n = Math.min(leve ? 2 : 4, Math.floor(sobra / DT)); sobra -= n * DT;
      // Aparelho lento: um passo por quadro, para não travar a página
      if (custo > 8) n = Math.min(n, 1);
      const g = rumo - giro, y = Math.max(-.2, Math.min(.2, altura - alto)), ini = performance.now(); if (n) alto = altura - y;
      const acomp = Math.max(-.06 * n, Math.min(.06 * n, g)); giro += g - acomp;
      for (let i = 1; i <= n; i++) { move(acomp / n, y / n); simula(t - (n - i) * DT); }
      if (n) custo += (performance.now() - ini - custo) * .1;
      if (n || !fisica.ok) { for (const m of mantas) m.desenha(); laco.desenha(); for (const g of viva) if (!g.base) g.anima(t); fisica.ok = 1; }
    };
    const eu = {
      group: G, capa, cauda, pin, vento: 1, sopro: new T.Vector3(1.1, .25, -.9),
      tick: t => { pisca(); fisica(t); },
      // Troca de expressão piscando; com calmo, troca direto
      calmo: false, pisca: uPisca,
      get rosto() { return quer; },
      humor: nome => { if (nome === quer) return; quer = nome; if (eu.calmo) veste(nome); else desde = performance.now(); },
      // Deixa a expressão pronta antes de ser usada, para não engasgar na hora
      prepara: (nome, r) => { testa(nome); r.initTexture(texturaRosto(nome, leve)); }
    };
    return eu;
  };
  window.toonMat = toon; window.pecaToon = peca; window.tuboToon = tubo; window.chapaToon = chapa;
})();
