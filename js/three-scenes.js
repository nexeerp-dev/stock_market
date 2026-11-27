/* ==========================================================
   StockSprouts — Three.js scenes
   heroScene: a living 3D "candlestick city"
   barsScene: 3D bar growth (used by compounding lesson)
   ========================================================== */
(function () {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function makeRenderer(box) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.setSize(box.clientWidth, box.clientHeight);
    box.appendChild(r.domElement);
    return r;
  }
  function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }

  function heroScene(box) {
    if (!window.THREE || !box) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, box.clientWidth / box.clientHeight, 0.1, 200);
    camera.position.set(14, 11, 20);
    const renderer = makeRenderer(box);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(10, 20, 10); scene.add(dl);
    const pl = new THREE.PointLight(0x8b5cf6, 1.2, 60); pl.position.set(-8, 8, 6); scene.add(pl);

    const group = new THREE.Group(); scene.add(group);
    group.position.x = 6;

    // floor grid
    const grid = new THREE.GridHelper(40, 40, 0x8b5cf6, 0x8b5cf6);
    grid.material.opacity = 0.18; grid.material.transparent = true; group.add(grid);

    // candlestick city
    const upMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: .35, metalness: .15, emissive: 0x0a3d1d, emissiveIntensity: .4 });
    const dnMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: .35, metalness: .15, emissive: 0x3d0a0a, emissiveIntensity: .4 });
    const wickMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    const box1 = new THREE.BoxGeometry(0.62, 1, 0.62);
    const wickG = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
    const rows = 6, cols = 18, candles = [];
    let seed = 3;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let z = 0; z < rows; z++) {
      let level = 2 + rand() * 1.5;
      for (let x = 0; x < cols; x++) {
        const o = level, c = Math.max(0.4, level + (rand() - 0.45) * 1.6);
        level = c;
        const up = c >= o;
        const body = new THREE.Mesh(box1, up ? upMat : dnMat);
        const wick = new THREE.Mesh(wickG, wickMat);
        const px = (x - cols / 2) * 1.05, pz = (z - rows / 2) * 1.6;
        body.position.set(px, 0, pz); wick.position.set(px, 0, pz);
        group.add(body, wick);
        candles.push({ body, wick, o, c, hi: Math.max(o, c) + rand() * .7, lo: Math.max(0.05, Math.min(o, c) - rand() * .7), phase: rand() * 6.28, row: z, col: x });
      }
    }

    // glowing trend ribbon
    const pts = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push(new THREE.Vector3((t - .5) * 20, 3 + t * 6 + Math.sin(t * 12) * .8, 6)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.09, 8, false), new THREE.MeshBasicMaterial({ color: 0x5b5bf7 }));
    group.add(tube);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), new THREE.MeshBasicMaterial({ color: 0xa5b4fc }));
    group.add(head);

    // floating coins
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: .7, roughness: .25, emissive: 0x4a3000, emissiveIntensity: .5 });
    const coinG = new THREE.CylinderGeometry(0.45, 0.45, 0.1, 32);
    const coins = [];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(coinG, coinMat);
      m.position.set((rand() - .5) * 22, 4 + rand() * 7, (rand() - .5) * 10);
      m.rotation.x = Math.PI / 2; group.add(m); coins.push({ m, s: .4 + rand(), p: rand() * 6 });
    }

    let mx = 0, my = 0;
    window.addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    function setTheme() { grid.material.color.set(isDark() ? 0x8183ff : 0x5b5bf7); grid.material.opacity = isDark() ? .22 : .14; }
    setTheme(); document.addEventListener("themechange", setTheme);

    function resize() { const w = box.clientWidth, h = box.clientHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); group.position.x = w < 760 ? 0 : 6; }
    new ResizeObserver(resize).observe(box);

    let visible = true;
    new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(box);
    const clock = new THREE.Clock();
    let shift = 0;
    function frame() {
      requestAnimationFrame(frame);
      if (!visible) return;
      const t = clock.getElapsedTime();
      candles.forEach(k => {
        const wobble = reduce ? 0 : Math.sin(t * 1.2 + k.phase + k.col * .3) * .35;
        const top = Math.max(k.o, k.c) + wobble, bot = Math.min(k.o, k.c);
        const h = Math.max(.08, top - bot);
        k.body.scale.y = h; k.body.position.y = bot + h / 2;
        const wh = (k.hi + wobble) - k.lo; k.wick.scale.y = wh; k.wick.position.y = k.lo + wh / 2;
      });
      if (!reduce) {
        shift = (t * 0.08) % 1;
        const p = curve.getPointAt(shift); head.position.copy(p);
        coins.forEach(c => { c.m.rotation.z = t * c.s * 2; c.m.position.y += Math.sin(t * c.s + c.p) * 0.006; });
        group.rotation.y = Math.sin(t * .15) * .12 + mx * .3;
      }
      camera.position.y = 11 - my * 3;
      camera.lookAt(group.position.x * .4, 3, 0);
      renderer.render(scene, camera);
    }
    frame();
  }

  /* 3D bars: values array, updates via returned setter */
  function barsScene(box) {
    if (!window.THREE || !box) return null;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, box.clientWidth / box.clientHeight, 0.1, 400);
    const renderer = makeRenderer(box);
    scene.add(new THREE.AmbientLight(0xffffff, .7));
    const dl = new THREE.DirectionalLight(0xffffff, .8); dl.position.set(10, 30, 20); scene.add(dl);
    const g = new THREE.Group(); scene.add(g);
    const grid = new THREE.GridHelper(60, 30, 0x8b8bf7, 0x8b8bf7); grid.material.transparent = true; grid.material.opacity = .15; scene.add(grid);
    const geo = new THREE.BoxGeometry(0.8, 1, 0.8);
    const matP = new THREE.MeshStandardMaterial({ color: 0x5b5bf7, roughness: .4 });
    const matI = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: .4 });
    let bars = [], target = [];
    let ang = 0, dragging = false, lx = 0;
    box.addEventListener("pointerdown", e => { dragging = true; lx = e.clientX; });
    window.addEventListener("pointerup", () => dragging = false);
    window.addEventListener("pointermove", e => { if (dragging) { ang += (e.clientX - lx) * .01; lx = e.clientX; } });
    function set(principal, interest) { // arrays per year
      const n = principal.length;
      while (bars.length < n) {
        const a = new THREE.Mesh(geo, matP), b = new THREE.Mesh(geo, matI);
        g.add(a, b); bars.push({ a, b, ha: .01, hb: .01 });
      }
      while (bars.length > n) { const x = bars.pop(); g.remove(x.a, x.b); }
      const mx = Math.max(...principal.map((p, i) => p + interest[i])) || 1;
      const scale = 10 / mx;
      target = principal.map((p, i) => ({ a: Math.max(.01, p * scale), b: Math.max(.01, interest[i] * scale) }));
      bars.forEach((x, i) => { const px = (i - n / 2) * 1.05; x.a.position.x = px; x.b.position.x = px; });
      camera.position.set(0, 10, Math.max(22, n * 1.05));
    }
    function resize() { const w = box.clientWidth, h = box.clientHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }
    new ResizeObserver(resize).observe(box);
    let visible = true; new IntersectionObserver(e => visible = e[0].isIntersecting).observe(box);
    const clock = new THREE.Clock();
    (function frame() {
      requestAnimationFrame(frame); if (!visible) return;
      const t = clock.getElapsedTime();
      bars.forEach((x, i) => {
        const T = target[i] || { a: .01, b: .01 };
        x.ha += (T.a - x.ha) * .08; x.hb += (T.b - x.hb) * .08;
        x.a.scale.y = x.ha; x.a.position.y = x.ha / 2;
        x.b.scale.y = x.hb; x.b.position.y = x.ha + x.hb / 2;
      });
      if (!dragging && !reduce) ang += 0.002;
      g.rotation.y = Math.sin(ang) * .6; grid.rotation.y = g.rotation.y;
      camera.lookAt(0, 5, 0);
      renderer.render(scene, camera);
      void t;
    })();
    return { set };
  }

  /* 3D diversification: spheres orbiting = assets, their bob = volatility */
  function orbitScene(box) {
    if (!window.THREE || !box) return null;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, box.clientWidth / box.clientHeight, .1, 200);
    camera.position.set(0, 8, 16);
    const renderer = makeRenderer(box);
    scene.add(new THREE.AmbientLight(0xffffff, .6));
    const pl = new THREE.PointLight(0xffffff, 1.2, 80); pl.position.set(0, 10, 10); scene.add(pl);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), new THREE.MeshStandardMaterial({ color: 0x5b5bf7, flatShading: true, emissive: 0x1e1b6b, emissiveIntensity: .5 }));
    scene.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.5, .03, 8, 100), new THREE.MeshBasicMaterial({ color: 0x94a3b8 }));
    ring.rotation.x = Math.PI / 2; scene.add(ring);
    const palette = [0x22c55e, 0xf59e0b, 0x0ea5e9, 0xef4444, 0xa855f7, 0x14b8a6, 0xec4899, 0x84cc16, 0xf97316, 0x6366f1, 0x06b6d4, 0xeab308];
    let planets = [];
    function set(n) {
      planets.forEach(p => scene.remove(p.m)); planets = [];
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(Math.max(.25, 1.1 / Math.sqrt(n)), 20, 20), new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: .4 }));
        scene.add(m); planets.push({ m, a: i / n * Math.PI * 2, p: Math.random() * 6 });
      }
      core.userData.n = n;
    }
    function resize() { const w = box.clientWidth, h = box.clientHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }
    new ResizeObserver(resize).observe(box);
    let visible = true; new IntersectionObserver(e => visible = e[0].isIntersecting).observe(box);
    const clock = new THREE.Clock();
    (function frame() {
      requestAnimationFrame(frame); if (!visible) return;
      const t = clock.getElapsedTime(); const n = core.userData.n || 1;
      planets.forEach(p => {
        const a = p.a + t * .25;
        p.m.position.set(Math.cos(a) * 5.5, Math.sin(t * 2 + p.p) * 1.6, Math.sin(a) * 5.5);
      });
      // core wobble shrinks with diversification (average of independent wiggles)
      const wob = 1.6 / Math.sqrt(n);
      core.position.y = reduce ? 0 : Math.sin(t * 2.3) * wob * .6;
      core.rotation.y = t * .4; core.rotation.x = t * .2;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    })();
    return { set };
  }

  window.SS3D = { heroScene, barsScene, orbitScene };
})();
