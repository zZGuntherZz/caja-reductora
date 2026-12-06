(function () {
  const GEO = window.REDUCTOR_GEO;
  const DECK = window.REDUCTOR_DECK;
  const { GROUPS, SLIDES, ROUTE_STEPS, LOADS } = DECK;

  const $ = (id) => document.getElementById(id);
  const pad2 = (i) => String(i + 1).padStart(2, "0");
  const fmt = (v, d = 2) => new Intl.NumberFormat("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

  const LOAD_COLORS = {
    main: "#ffc06a",
    aux: "#f1a284",
    equipment: "#b6bbfa",
    wheel: "#79ddc8",
    gravity: "#c2d1dc"
  };

  function b64ToF32(str) {
    const bin = atob(str);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Float32Array(bytes.buffer);
  }

  function makeBtn(label, attrs = {}, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    for (const [k, v] of Object.entries(attrs)) b.setAttribute(k, v);
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }

  function makeChip(label, swatch, pressed, onClick) {
    const b = makeBtn(label, { class: "view-chip", "aria-pressed": String(pressed) }, onClick);
    if (swatch) {
      const i = document.createElement("i");
      i.style.setProperty("--swatch", swatch);
      i.setAttribute("aria-hidden", "true");
      b.prepend(i);
    }
    return b;
  }

  function makeContext(html) {
    const s = document.createElement("span");
    s.className = "context";
    s.innerHTML = html;
    return s;
  }

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return null;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    return { ctx, w: rect.width, h: rect.height };
  }

  function strokeLine(ctx, pts, color, lw = 1, dash = []) {
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // ==================== SHAFT MECHANICS MODELS ====================
  // Shaft 1 (Pinion): L_total = 212 mm (x in [-153.5, +58.5] relative to gear center; we parameterize s in [0, 212] mm)
  // Exact MDSolids statics from EJE PIÑON.md: span L = 98 mm (sA = 91.5, sB = 189.5), gear load 60 mm (sG0 = 123.5..183.5 -> 32 mm from A, 6 mm from B)
  // RA = 3559.61 N, RB = 6130.44 N, Ftot = 9690.05 N -> M(A) = 0, M(B) = 0, Mf_max = 153.14 N·m exact at s = 145.54 mm, Mt = 347.60 N·m
  function evalShaft1(sMm) {
    const sA = 91.5, sB = 189.5, sG0 = 123.5, sG1 = 183.5;
    const RA = 3559.61, RB = 6130.44, Ftot = RA + RB;
    const q = Ftot / (sG1 - sG0); // N/mm
    let V = 0, M = 0;
    if (sMm >= sA) {
      V += RA;
      M += RA * (sMm - sA) / 1000;
    }
    if (sMm > sG0) {
      const len = Math.min(sMm, sG1) - sG0;
      const f = q * len;
      V -= f;
      M -= f * ((sMm - (sG0 + len / 2)) / 1000);
    }
    if (sMm >= sB) {
      V += RB;
      M += RB * (sMm - sB) / 1000;
    }
    if (Math.abs(M) < 1e-3) M = 0;
    if (Math.abs(V) < 1e-2) V = 0;
    const T = sMm <= 153.5 ? 347.597 : (sMm < 183.5 ? 347.597 * (183.5 - sMm) / 30 : 0);
    let d = 50, zone = "Rodamiento SKF 6210", keyway = false;
    if (sMm < 73.5) { d = 45; zone = "Polea · chavetero 14×9"; keyway = (sMm >= 4 && sMm <= 70); }
    else if (sMm < 91.5) { d = 48; zone = "Asiento retén DIN 3760"; }
    else if (sMm < 121) { d = 50; zone = "Rodamiento A · SKF 6210"; }
    else if (sMm <= 186) { d = 57; zone = "Asiento piñón Z₁ = 18"; }
    else { d = 50; zone = "Rodamiento B · SKF 6210"; }
    return { s: sMm, V: V / 1000, M, T, d, zone, keyway, yLocal: (sMm - 153.5) / 1000 };
  }

  // Shaft 2 (Corona): L_total = 210 mm; Bearing A at s = 15 mm (d=80), Gear at s = 65 mm (d=95, l1=70: 30..100), Bearing B at s = 115 mm (d=80), Output end s = 136..210 (d=75)
  // Fy = 10881.04 N -> Ma_YZ = 272.03 N·m, Fx = 3523.68 N -> Ma_XY = 88.10 N·m, Ma = 285.94 N·m, Mt = 2783.35 N·m
  function evalShaft2(sMm) {
    const sA = 15, sF = 65, sB = 115;
    const Fy = 10881.041, Fx = 3523.677;
    const RyA = Fy / 2, RxA = Fx / 2;
    let Vy = 0, My = 0, Vx = 0, Mx = 0;
    if (sMm >= sA && sMm <= sB) {
      if (sMm < sF) {
        Vy = RyA; Vx = RxA;
        My = RyA * (sMm - sA) / 1000;
        Mx = RxA * (sMm - sA) / 1000;
      } else {
        Vy = -RyA; Vx = -RxA;
        My = RyA * (sB - sMm) / 1000;
        Mx = RxA * (sB - sMm) / 1000;
      }
    }
    const Mres = Math.hypot(My, Mx);
    const Vres = Math.hypot(Vy, Vx) / 1000;
    const T = sMm >= 65 ? 2783.352 : (sMm > 35 ? 2783.352 * (sMm - 35) / 30 : 0);
    let d = 80, zone = "Rodamiento SKF 6216", keyway = false, keySpec = "";
    if (sMm < 30) { d = 80; zone = "Rodamiento A · SKF 6216 (ciego)"; }
    else if (sMm <= 100) { d = 95; zone = "Asiento corona · chaveta 25×14"; keyway = (sMm >= 40 && sMm <= 90); keySpec = "25×14"; }
    else if (sMm <= 136) { d = 80; zone = "Rodamiento B · SKF 6216 (hombro crítico)"; }
    else { d = 75; zone = "Salida acople · chaveta 20×12"; keyway = (sMm >= 140 && sMm <= 206); keySpec = "20×12"; }
    // Map s in [0, 210] to STL local y in [-0.069, +0.149] (STL X_local in [-40.4, 177.6], gear center at 28.6 -> s=65)
    return { s: sMm, Vy: Vy / 1000, My, Mx, Mres, Vres, T, d, zone, keyway, keySpec, yLocal: (sMm - 65) / 1000 };
  }

  // ==================== 3D VIEWER (THREE.JS) ====================
  function createStressMaterial() {
    const pal = GEO.palette;
    const data = new Uint8Array(pal.length * 4);
    pal.forEach((hex, i) => {
      const n = parseInt(hex.slice(1), 16);
      data[i * 4] = (n >> 16) & 255;
      data[i * 4 + 1] = (n >> 8) & 255;
      data[i * 4 + 2] = n & 255;
      data[i * 4 + 3] = 255;
    });
    const tex = new THREE.DataTexture(data, pal.length, 1, THREE.RGBAFormat);
    if ("encoding" in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      uniforms: {
        palette: { value: tex },
        width: { value: pal.length },
        limit: { value: GEO.stressLimit },
        omitted: { value: new THREE.Color(GEO.omitted) }
      },
      vertexShader: `
        attribute float stress;
        varying float vStress;
        varying vec3 vNormalView;
        void main() {
          vStress = stress;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D palette;
        uniform float width;
        uniform float limit;
        uniform vec3 omitted;
        varying float vStress;
        varying vec3 vNormalView;
        void main() {
          float pos = clamp(vStress / limit, 0.0, 1.0);
          float x = (pos * (width - 1.0) + 0.5) / width;
          vec3 col = vStress < 0.0 ? omitted : texture2D(palette, vec2(x, 0.5)).rgb;
          float shade = 0.78 + 0.22 * abs(dot(normalize(vNormalView), normalize(vec3(0.35, 0.45, 0.82))));
          gl_FragColor = vec4(col * shade, 1.0);
          #include <encodings_fragment>
        }`
    });
  }

  class ReducerViewer {
    constructor(el, overlay, onSelectPart, onStressPick, onSelectLoad, onContextLost) {
      this.el = el;
      this.overlay = overlay;
      this.onSelectPart = onSelectPart;
      this.onStressPick = onStressPick;
      this.onSelectLoad = onSelectLoad;

      this.pins = [];
      this.markers = new THREE.Group();
      this.scene = new THREE.Scene();
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 40);
      this.camera.up.set(0, 0, 1);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      this.renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.physicallyCorrectLights = true;
      if ("outputEncoding" in this.renderer && THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;
      this.renderer.domElement.setAttribute("aria-label", "Vista 3D interactiva de la caja reductora");
      el.replaceChildren(this.renderer.domElement);

      // Exact 3-point technical studio lighting calibrated for Three.js r147 physicallyCorrectLights
      this.scene.add(new THREE.HemisphereLight("#d8ecff", "#324357", 1.15));
      const key = new THREE.DirectionalLight("#fff0da", 1.75);
      key.position.set(3, -4, 7);
      this.scene.add(key);
      const rim = new THREE.DirectionalLight("#77b9f7", 0.90);
      rim.position.set(-3.5, 4, 3);
      this.scene.add(rim);

      // Reference GridHelper floor
      this.bed = new THREE.GridHelper(2.2, 22, "#426072", "#2b3e50");
      this.bed.rotation.x = Math.PI / 2;
      this.bed.position.z = -0.354;
      this.bed.material.transparent = true;
      this.bed.material.opacity = 0.3;
      this.scene.add(this.bed, this.markers);

      this.root = new THREE.Group();
      this.bearings = new THREE.Group();
      this.scene.add(this.root, this.bearings);

      this.stressMat = createStressMaterial();
      this.parts = [];
      this.upperCover = null;
      this.buildParts();
      this.buildBearings();
      this.buildCutPlane();

      this.theta = 0;
      this.playing = false;
      this.explode = 0;
      this.stressMode = false;
      this.rafId = null;
      this.lastTime = 0;

      this.bindOrbit(onContextLost);
      this.resizeObserver = new ResizeObserver(() => this.render());
      this.resizeObserver.observe(el);
    }

    makeTechMat(color) {
      return new THREE.MeshStandardMaterial({
        color,
        roughness: 0.66,
        metalness: 0.18,
        side: THREE.DoubleSide
      });
    }

    buildParts() {
      GEO.parts.forEach((p, idx) => {
        const pts = b64ToF32(p.pts);
        const stress = b64ToF32(p.stress);
        const geom = new THREE.BufferGeometry();
        geom.setAttribute("position", new THREE.BufferAttribute(pts, 3));
        geom.setAttribute("stress", new THREE.BufferAttribute(stress, 1));
        geom.computeVertexNormals();
        geom.computeBoundingSphere();

        const baseMat = this.makeTechMat(p.color);
        const mesh = new THREE.Mesh(geom, baseMat);
        mesh.userData.partIdx = idx;
        mesh.userData.partId = p.id;

        const edgeMat = new THREE.LineBasicMaterial({ color: "#c9ddf0", transparent: true, opacity: 0.26 });
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom, 28), edgeMat);
        mesh.add(edges);

        const group = new THREE.Group();
        group.position.set(p.pos[0], p.pos[1], p.pos[2]);
        if (p.phase) group.rotation.y = p.phase;
        group.add(mesh);
        this.root.add(group);

        this.parts.push({ meta: p, group, mesh, baseMat, edgeMat, edges });

        // Build clean mirrored upper housing shell from lower Carcasa (excluding bottom feet z < -0.255)
        if (p.id === "carcasa") {
          const upperPts = [];
          for (let i = 0; i < pts.length; i += 9) {
            const z0 = pts[i + 2], z1 = pts[i + 5], z2 = pts[i + 8];
            if (z0 > -0.275 && z1 > -0.275 && z2 > -0.275) {
              // Mirror Z across 0 and flip winding so normals face outward
              upperPts.push(
                pts[i], pts[i + 1], -z0,
                pts[i + 6], pts[i + 7], -z2,
                pts[i + 3], pts[i + 4], -z1
              );
            }
          }
          const ug = new THREE.BufferGeometry();
          ug.setAttribute("position", new THREE.BufferAttribute(new Float32Array(upperPts), 3));
          ug.computeVertexNormals();
          const uMat = new THREE.MeshStandardMaterial({
            color: "#6b87a0",
            roughness: 0.55,
            metalness: 0.22,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
            side: THREE.DoubleSide
          });
          const uMesh = new THREE.Mesh(ug, uMat);
          const uEdge = new THREE.LineSegments(
            new THREE.EdgesGeometry(ug, 28),
            new THREE.LineBasicMaterial({ color: "#b6d0e6", transparent: true, opacity: 0.28 })
          );
          uMesh.add(uEdge);
          this.upperCover = uMesh;
          this.root.add(uMesh);
        }
      });
    }

    buildBearings() {
      // SKF 6210 (ID 50, OD 90, B 20) at X=+0.16625, Y=-0.044 & +0.045
      // SKF 6216 (ID 80, OD 140, B 26) at X=-0.16625, Y=-0.052 & +0.052
      const specs = [
        { x: GEO.pinonX, y: -0.044, rIn: 0.025, rOut: 0.045, w: 0.018, name: "SKF 6210" },
        { x: GEO.pinonX, y: 0.045, rIn: 0.025, rOut: 0.045, w: 0.018, name: "SKF 6210" },
        { x: GEO.coronaX, y: -0.052, rIn: 0.040, rOut: 0.070, w: 0.026, name: "SKF 6216" },
        { x: GEO.coronaX, y: 0.052, rIn: 0.040, rOut: 0.070, w: 0.026, name: "SKF 6216" }
      ];
      const ringMat = new THREE.MeshStandardMaterial({ color: "#9eb4c7", roughness: 0.35, metalness: 0.65, side: THREE.DoubleSide });
      const cageMat = new THREE.MeshStandardMaterial({ color: "#c99a56", roughness: 0.45, metalness: 0.55 });
      specs.forEach((s) => {
        const g = new THREE.Group();
        const outer = new THREE.Mesh(new THREE.CylinderGeometry(s.rOut, s.rOut, s.w, 28, 1, true), ringMat);
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(s.rIn, s.rIn, s.w, 24, 1, true), ringMat);
        const mid = new THREE.Mesh(new THREE.TorusGeometry((s.rIn + s.rOut) / 2, (s.rOut - s.rIn) * 0.32, 10, 24), cageMat);
        mid.rotation.x = Math.PI / 2;
        g.add(outer, inner, mid);
        g.position.set(s.x, s.y, 0);
        g.userData.shaft = s.x > 0 ? 1 : 2;
        this.bearings.add(g);
      });
    }

    buildCutPlane() {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ color: "#ffc06a", side: THREE.DoubleSide, transparent: true, opacity: 0.3, depthWrite: false })
      );
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(plane.geometry),
        new THREE.LineBasicMaterial({ color: "#ffc06a", transparent: true, opacity: 0.95, depthTest: false })
      );
      plane.add(border);
      plane.renderOrder = 6;
      border.renderOrder = 8;
      plane.visible = false;
      this.scene.add(plane);
      this.cut = plane;
    }

    clearMarkers() {
      this.markers.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      this.markers.clear();
      this.overlay.replaceChildren();
      this.pins = [];
    }

    addPin(text, pos, color = "#ffc06a", onClick = null, selected = false) {
      const el = document.createElement(onClick ? "button" : "span");
      if (onClick) {
        el.type = "button";
        el.className = "pin" + (selected ? " selected" : "");
        el.addEventListener("click", onClick);
      } else {
        el.className = "pin static";
      }
      el.textContent = text;
      el.style.color = color;
      el.style.setProperty("--pin-color", color);
      const leader = document.createElement("span");
      leader.className = "pin-leader";
      leader.style.background = color;
      leader.hidden = true;
      this.overlay.append(leader, el);
      this.pins.push({ el, leader, pos: pos.clone() });
    }

    addArrow(label, origin, dir, len, color, onClick = null, selected = false) {
      const d = dir.clone().normalize();
      const headLen = Math.min(0.045, len * 0.3);
      const shaftLen = Math.max(0.01, len - headLen);
      const grp = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, shaftLen, 10), mat);
      shaft.position.y = shaftLen / 2;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.014, headLen, 14), mat);
      head.position.y = shaftLen + headLen / 2;
      grp.add(shaft, head);
      grp.position.copy(origin);
      grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      this.markers.add(grp);
      const tipPos = origin.clone().addScaledVector(d, len + 0.025);
      this.addPin(label, tipPos, color, onClick, selected);
    }

    setExplode(t) {
      this.explode = t;
      this.parts.forEach(({ meta, group }) => {
        group.position.set(
          meta.pos[0] + meta.explode[0] * t,
          meta.pos[1] + meta.explode[1] * t,
          meta.pos[2] + meta.explode[2] * t
        );
      });
      if (this.upperCover) {
        this.upperCover.position.set(0, 0, 0.14 * t);
      }
      this.render();
    }

    setSpinning(on) {
      this.playing = on;
      if (on && !this.rafId) {
        this.lastTime = performance.now();
        const tick = (now) => {
          if (!this.playing) { this.rafId = null; return; }
          const dt = Math.min(0.05, (now - this.lastTime) / 1000);
          this.lastTime = now;
          this.theta += dt * 1.45;
          this.parts.forEach(({ meta, group }) => {
            if (meta.spin) group.rotation.y = (meta.phase || 0) + this.theta * meta.spin;
          });
          this.render();
          this.rafId = requestAnimationFrame(tick);
        };
        this.rafId = requestAnimationFrame(tick);
      } else if (!on && this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    setCut(shaftNum, yLocal) {
      if (yLocal === null || !shaftNum) {
        this.cut.visible = false;
        this.render();
        return;
      }
      this.cut.visible = true;
      const x = shaftNum === 1 ? GEO.pinonX : GEO.coronaX;
      const sz = shaftNum === 1 ? 0.11 : 0.15;
      this.cut.rotation.set(Math.PI / 2, 0, 0);
      this.cut.position.set(x, yLocal, 0);
      this.cut.scale.set(sz, sz, 1);
      this.render();
    }

    show(slide, mode, state) {
      this.activeSlide = slide;
      this.mode = mode;
      this.state = state;
      this.stressMode = ["stress", "pinon-stress", "corona-stress"].includes(mode);

      const explodeVal = mode === "explode" ? 0.85 : (mode === "covers" ? state.explode : 0);
      this.setExplode(explodeVal);

      // Determine visible, highlighted, ghosted parts
      const showUpper = ["assembly", "housing-full"].includes(mode) && !(slide.parts && state.isolate);
      if (this.upperCover) this.upperCover.visible = showUpper;

      let visIds = null;
      let focusIds = null;
      let showBearings = false;
      let bearingShaft = 0;

      if (mode === "assembly" || mode === "open" || mode === "explode" || mode === "top") {
        showBearings = true;
      } else if (mode === "internal") {
        visIds = ["pinon", "corona", "eje_pinon", "eje_salida", "chaveta"];
        showBearings = true;
      } else if (mode === "gears" || mode === "forces") {
        visIds = ["pinon", "corona", "eje_pinon", "eje_salida", "chaveta"];
        focusIds = ["pinon", "corona"];
      } else if (mode === "pinon-stress" || mode === "pinon-solid") {
        visIds = ["pinon"];
      } else if (mode === "corona-stress" || mode === "corona-solid") {
        visIds = ["corona"];
      } else if (mode === "shaft1" || mode === "shaft1-cut") {
        visIds = ["eje_pinon"];
        showBearings = true; bearingShaft = 1;
      } else if (mode === "shaft1-asm") {
        visIds = ["eje_pinon", "pinon", "tapa_pinon_pasante", "tapa_pinon_ciega"];
        focusIds = ["eje_pinon"];
        showBearings = true; bearingShaft = 1;
      } else if (mode === "shaft2" || mode === "shaft2-cut") {
        visIds = ["eje_salida", "chaveta"];
        showBearings = true; bearingShaft = 2;
      } else if (mode === "shaft2-key") {
        visIds = ["eje_salida", "chaveta"];
        focusIds = ["chaveta"];
      } else if (mode === "shaft2-asm") {
        visIds = ["eje_salida", "corona", "chaveta", "tapa_salida_ciega", "tapa_salida_pasante"];
        focusIds = ["eje_salida", "chaveta"];
        showBearings = true; bearingShaft = 2;
      } else if (mode === "housing" || mode === "housing-full") {
        visIds = ["carcasa"];
      } else if (mode === "covers") {
        focusIds = ["tapa_pinon_pasante", "tapa_pinon_ciega", "tapa_salida_ciega", "tapa_salida_pasante"];
        showBearings = true;
      } else if (mode === "route") {
        const step = state.routeStep;
        showBearings = step !== 3;
        bearingShaft = step === 0 ? 1 : (step === 1 ? 2 : 0);
        focusIds = [
          ["eje_pinon", "pinon"],
          ["corona", "eje_salida", "chaveta"],
          ["carcasa"],
          ["tapa_pinon_pasante", "tapa_pinon_ciega", "tapa_salida_ciega", "tapa_salida_pasante"]
        ][step];
      } else if (mode === "stress") {
        if (state.partIdx >= 0) visIds = [GEO.parts[state.partIdx].id];
      }

      if (this.stressMode) {
        this.stressMat.uniforms.limit.value = mode === "corona-stress" ? 500 : GEO.stressLimit;
      }

      if (slide.parts && mode === "assembly" && state.partIdx >= 0) {
        focusIds = [GEO.parts[state.partIdx].id];
        if (state.isolate) {
          visIds = focusIds;
          showBearings = false;
        }
      }

      this.bearings.visible = showBearings && !this.stressMode;
      this.bearings.children.forEach((b) => {
        b.visible = !bearingShaft || b.userData.shaft === bearingShaft;
      });

      this.parts.forEach(({ meta, mesh, baseMat, edgeMat }) => {
        const isVis = !visIds || visIds.includes(meta.id);
        mesh.visible = isVis;
        if (!isVis) return;

        if (this.stressMode) {
          mesh.material = this.stressMat;
          edgeMat.opacity = 0.22;
          edgeMat.color.set("#161f2b");
        } else {
          mesh.material = baseMat;
          const isGhost = focusIds && !focusIds.includes(meta.id);
          baseMat.color.set(isGhost ? "#496076" : meta.color);
          baseMat.transparent = !!isGhost;
          baseMat.opacity = isGhost ? 0.18 : 1.0;
          baseMat.depthWrite = !isGhost;
          edgeMat.color.set("#c9ddf0");
          edgeMat.opacity = isGhost ? 0.10 : 0.26;
        }
      });

      this.bed.visible = !["pinon-stress", "pinon-solid", "shaft1", "shaft1-cut", "shaft2", "shaft2-cut", "shaft2-key"].includes(mode);
      this.cut.visible = false;
      this.rebuildAnnotations(slide, mode, state);
      this.resetCamera();
      this.setSpinning(!!slide.animateGears && state.playing && !this.stressMode && mode !== "explode");
    }

    rebuildAnnotations(slide, mode, state) {
      this.clearMarkers();
      const px = GEO.pinonX, cx = GEO.coronaX;
      const pitchX = px - 0.045; // Exact pitch contact point X = +0.12125

      if (slide.id === "inicio" && mode !== "internal") {
        this.addPin("Piñón Z₁ = 18 · Ø90", new THREE.Vector3(px, 0, 0.062), "#ffc06a");
        this.addPin("Corona Z₂ = 115 · Ø575", new THREE.Vector3(cx, 0, 0.295), "#699dff");
        this.addPin("Carcasa partida", new THREE.Vector3(0.02, 0.09, -0.22), "#9ec0dc");
      } else if (mode === "gears") {
        this.addPin("dp₁ = 90 mm (Z₁=18)", new THREE.Vector3(px, 0, 0.058), "#ffc06a");
        this.addPin("dp₂ = 575 mm (Z₂=115)", new THREE.Vector3(cx, 0, 0.30), "#699dff");
        this.addPin("a = 332,5 mm", new THREE.Vector3(0, 0, -0.05), "#77ddc9");
        // Center distance dashed line
        const lGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(cx, 0.042, 0), new THREE.Vector3(px, 0.042, 0)
        ]);
        this.markers.add(new THREE.Line(lGeo, new THREE.LineBasicMaterial({ color: "#77ddc9" })));
      } else if (mode === "forces") {
        const sel = state.loadId;
        this.addArrow("Ft = 9,681 kN", new THREE.Vector3(pitchX, 0, 0.01), new THREE.Vector3(0, 0, -1), 0.19, LOAD_COLORS.main, () => this.onSelectLoad("Ft"), sel === "Ft");
        this.addArrow("Fr = 3,524 kN", new THREE.Vector3(pitchX, 0, 0), new THREE.Vector3(-1, 0, 0), 0.14, LOAD_COLORS.aux, () => this.onSelectLoad("Fr"), sel === "Fr");
        this.addArrow("Pc = 1,20 kN", new THREE.Vector3(cx, 0, -0.03), new THREE.Vector3(0, 0, -1), 0.13, LOAD_COLORS.gravity, () => this.onSelectLoad("Pc"), sel === "Pc");
        this.addPin("Mt₁ = 435,6 N·m", new THREE.Vector3(px, -0.14, 0.035), LOAD_COLORS.equipment, () => this.onSelectLoad("Mt1"), sel === "Mt1");
        this.addPin("Mt₂ = 2.783 N·m", new THREE.Vector3(cx, 0.14, 0.055), LOAD_COLORS.wheel, () => this.onSelectLoad("Mt2"), sel === "Mt2");
      } else if (mode === "shaft1" || mode === "shaft1-cut") {
        this.addArrow("RA = 3,56 kN", new THREE.Vector3(px, -0.062, -0.075), new THREE.Vector3(0, 0, 1), 0.052, "#77ddc9");
        this.addArrow("RB = 6,13 kN", new THREE.Vector3(px, 0.036, -0.075), new THREE.Vector3(0, 0, 1), 0.052, "#77ddc9");
        this.addArrow("Ft = 9,68 kN", new THREE.Vector3(px, 0, 0.095), new THREE.Vector3(0, 0, -1), 0.062, "#ffc06a");
        this.addPin("d₃ = 45 (polea)", new THREE.Vector3(px, -0.115, 0.03), "#aab9c7");
        this.addPin("d₁ = 57 (piñón)", new THREE.Vector3(px, 0.0, -0.042), "#ffc06a");
      } else if (mode === "shaft2" || mode === "shaft2-cut") {
        this.addArrow("Fy = 10,88 kN", new THREE.Vector3(cx, 0, 0.125), new THREE.Vector3(0, 0, -1), 0.072, "#ffc06a");
        this.addArrow("Fx = 3,52 kN", new THREE.Vector3(cx + 0.105, 0, 0), new THREE.Vector3(-1, 0, 0), 0.055, "#f1a284");
        this.addArrow("RA", new THREE.Vector3(cx, -0.050, -0.095), new THREE.Vector3(0, 0, 1), 0.052, "#77ddc9");
        this.addArrow("RB", new THREE.Vector3(cx, 0.050, -0.095), new THREE.Vector3(0, 0, 1), 0.052, "#77ddc9");
        this.addPin("d_chav = 75 (salida)", new THREE.Vector3(cx, 0.11, 0.05), "#a0b8e8");
      } else if (mode === "shaft2-key") {
        this.addPin("Chaveta DIN 6885-1A · 25×14×50", new THREE.Vector3(cx, 0.0, 0.062), "#f4978e");
        this.addPin("Asiento corona Ø95 mm", new THREE.Vector3(cx, 0.0, -0.055), "#a0b8e8");
      } else if (mode === "housing" || mode === "housing-full") {
        this.addPin("SKF 6210 · Ø91 mm", new THREE.Vector3(px, 0.05, 0.025), "#59d9b7");
        this.addPin("SKF 6216 · Ø141 mm", new THREE.Vector3(cx, 0.06, 0.03), "#699dff");
        this.addPin("a = 332,5 mm", new THREE.Vector3(0, 0.06, 0.015), "#ffc06a");
        this.addPin("Cavidad 72 mm", new THREE.Vector3(0, 0, -0.18), "#aab9c7");
      } else if (mode === "covers") {
        const e = state.explode;
        this.addPin("Porta-retén pasante Ø118", new THREE.Vector3(px + 0.06 * e, -0.065 - 0.17 * e, 0.06), "#b9aee6");
        this.addPin("Porta-retén ciega Ø118", new THREE.Vector3(px + 0.06 * e, 0.065 + 0.14 * e, 0.06), "#9bb7d4");
        this.addPin("Tapa salida pasante Ø172", new THREE.Vector3(cx - 0.05 * e, 0.08 + 0.17 * e, 0.08), "#b9aee6");
        this.addPin("Tapa salida ciega Ø172", new THREE.Vector3(cx - 0.05 * e, -0.08 - 0.14 * e, 0.08), "#9bb7d4");
      }
    }

    resetCamera() {
      this.zoom = 1;
      this.azimuth = -0.88;
      this.altitude = 0.50;
      this.target = new THREE.Vector3(-0.04, 0, -0.03);
      this.fitSize = new THREE.Vector3(0.86, 0.44, 0.68);

      const m = this.mode;
      if (m === "top") {
        this.azimuth = -Math.PI / 2;
        this.altitude = Math.PI / 2 - 0.005;
        this.fitSize.set(0.86, 0.45, 0.66);
      } else if (m === "pinon-stress" || m === "pinon-solid") {
        this.target.set(GEO.pinonX, 0, 0);
        this.fitSize.set(0.13, 0.11, 0.13);
        this.azimuth = -0.75; this.altitude = 0.48;
      } else if (m === "corona-stress" || m === "corona-solid") {
        this.target.set(GEO.coronaX, 0, 0);
        this.fitSize.set(0.62, 0.16, 0.62);
        this.azimuth = -0.78; this.altitude = 0.46;
      } else if (m === "gears" || m === "forces" || m === "internal") {
        this.target.set(-0.08, 0, 0);
        this.fitSize.set(0.74, 0.32, 0.62);
        this.azimuth = -0.92; this.altitude = 0.42;
      } else if (m === "shaft1" || m === "shaft1-cut") {
        this.target.set(GEO.pinonX, -0.045, 0);
        this.fitSize.set(0.11, 0.24, 0.11);
        this.azimuth = -0.58; this.altitude = 0.38;
      } else if (m === "shaft1-asm") {
        this.target.set(GEO.pinonX, -0.035, 0);
        this.fitSize.set(0.16, 0.25, 0.16);
        this.azimuth = -0.68; this.altitude = 0.42;
      } else if (m === "shaft2" || m === "shaft2-cut") {
        this.target.set(GEO.coronaX, 0.04, 0);
        this.fitSize.set(0.15, 0.26, 0.15);
        this.azimuth = -0.62; this.altitude = 0.40;
      } else if (m === "shaft2-key") {
        this.target.set(GEO.coronaX, 0.01, 0.025);
        this.fitSize.set(0.13, 0.18, 0.12);
        this.azimuth = -0.52; this.altitude = 0.56;
      } else if (m === "shaft2-asm") {
        this.target.set(GEO.coronaX, 0.02, 0);
        this.fitSize.set(0.62, 0.30, 0.62);
        this.azimuth = -0.75; this.altitude = 0.44;
      } else if (m === "housing" || m === "housing-full") {
        this.target.set(-0.05, 0, -0.14);
        this.fitSize.set(0.86, 0.32, 0.48);
        this.azimuth = -0.82; this.altitude = 0.52;
      } else if (m === "covers" || m === "explode") {
        this.target.set(-0.04, 0, -0.03);
        this.fitSize.set(0.96, 0.58, 0.72);
        this.azimuth = -0.72; this.altitude = 0.44;
      }
      this.render();
    }

    orbit(dAz, dAlt) {
      this.azimuth += dAz;
      this.altitude = Math.max(-1.42, Math.min(1.566, this.altitude + dAlt));
      this.render();
    }

    changeZoom(factor) {
      this.zoom = Math.min(4.5, Math.max(0.55, this.zoom * factor));
      this.render();
    }

    render() {
      if (!this.target || this.renderer.getContext().isContextLost()) return;
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (!w || !h) return;
      if (w !== this.width || h !== this.height) {
        this.renderer.setSize(w, h, false);
        this.width = w; this.height = h;
      }
      const dir = new THREE.Vector3(
        Math.cos(this.azimuth) * Math.cos(this.altitude),
        Math.sin(this.azimuth) * Math.cos(this.altitude),
        Math.sin(this.altitude)
      );
      this.camera.position.copy(this.target).addScaledVector(dir, 8);
      this.camera.lookAt(this.target);

      const half = this.fitSize.clone().multiplyScalar(0.5);
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 0, 1), dir).normalize();
      const up = new THREE.Vector3().crossVectors(dir, right).normalize();
      const proj = (v) => Math.abs(v.x) * half.x + Math.abs(v.y) * half.y + Math.abs(v.z) * half.z;
      const aspect = w / h;
      const orthoH = Math.max(proj(up), proj(right) / aspect) * 1.15 / this.zoom;
      this.camera.left = -orthoH * aspect;
      this.camera.right = orthoH * aspect;
      this.camera.top = orthoH;
      this.camera.bottom = -orthoH;
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene, this.camera);

      // Project HTML pins with collision avoidance + leader lines (identical to reference)
      const placed = [];
      for (const { el, leader, pos } of this.pins) {
        const p = pos.clone().project(this.camera);
        el.hidden = Math.abs(p.x) > 1.03 || Math.abs(p.y) > 1.08;
        leader.hidden = true;
        if (el.hidden) continue;
        const px = (p.x * 0.5 + 0.5) * w;
        const py = (0.5 - p.y * 0.5) * h;
        const hw = el.offsetWidth / 2 + 3;
        const hh = el.offsetHeight / 2 + 3;
        const bx = Math.max(hw, Math.min(w - hw, px));
        const by = Math.max(hh, Math.min(h - 44 - hh, py));
        let fx = bx, fy = by;
        for (const [ox, oy] of [[0, 0], [0, -26], [38, 0], [-38, 0], [0, -52], [38, -26], [-38, -26], [38, 22], [-38, 22], [0, -78]]) {
          const cx = bx + ox, cy = by + oy;
          if (cx >= hw && cx <= w - hw && cy >= hh && cy <= h - 40 - hh &&
              !placed.some(([ax, ay, ahw, ahh]) => Math.abs(cx - ax) < hw + ahw && Math.abs(cy - ay) < hh + ahh)) {
            fx = cx; fy = cy; break;
          }
        }
        placed.push([fx, fy, hw, hh]);
        el.style.left = fx + "px";
        el.style.top = fy + "px";
        const dist = Math.hypot(fx - px, fy - py);
        if (dist > 10) {
          leader.hidden = false;
          leader.style.left = px + "px";
          leader.style.top = py + "px";
          leader.style.width = dist + "px";
          leader.style.transform = `rotate(${Math.atan2(fy - py, fx - px)}rad)`;
        }
      }
    }

    bindOrbit(onLost) {
      const dom = this.renderer.domElement;
      let drag = null;
      dom.addEventListener("pointerdown", (e) => {
        if (e.button === 0) {
          drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dist: 0 };
          dom.setPointerCapture(e.pointerId);
        }
      });
      dom.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!dx && !dy) return;
        drag.x = e.clientX; drag.y = e.clientY;
        drag.dist += Math.hypot(dx, dy);
        this.orbit(-dx * 0.008, dy * 0.008);
      });
      dom.addEventListener("pointerup", (e) => {
        if (drag && drag.id === e.pointerId && drag.dist < 5 && (this.activeSlide?.parts || this.stressMode)) {
          const r = dom.getBoundingClientRect();
          const ndc = new THREE.Vector2(2 * (e.clientX - r.left) / r.width - 1, 1 - 2 * (e.clientY - r.top) / r.height);
          const ray = new THREE.Raycaster();
          ray.setFromCamera(ndc, this.camera);
          const hits = ray.intersectObjects(this.parts.map(p => p.mesh).filter(m => m.visible), false);
          if (hits.length) {
            const hit = hits[0];
            const idx = hit.object.userData.partIdx;
            if (this.stressMode) {
              const sAttr = hit.object.geometry.getAttribute("stress");
              const fi = hit.faceIndex * 3;
              const val = (sAttr.array[fi] + sAttr.array[fi + 1] + sAttr.array[fi + 2]) / 3;
              this.onStressPick(idx, val);
            } else {
              this.onSelectPart(idx);
            }
          }
        }
        drag = null;
      });
      dom.addEventListener("pointercancel", () => { drag = null; });
      dom.addEventListener("wheel", (e) => {
        e.preventDefault();
        this.changeZoom(Math.exp(-e.deltaY * 0.0013));
      }, { passive: false });
      dom.addEventListener("webglcontextlost", onLost);
    }
  }

  // ==================== READING BOARDS & 2D INTERACTIVE SIMULATIONS ====================
  function renderReadingBoard(board, type, state) {
    let cleanup = null;

    if (type === "chain") {
      board.className = "reading-board brake-board";
      board.innerHTML = `
        <svg class="brake-chain-svg" viewBox="0 0 760 220" role="img" aria-label="Esquema de la cadena cinemática desde el motor eléctrico hasta el eje de salida">
          <line class="shaft" x1="120" y1="78" x2="215" y2="78"/>
          <line class="shaft" x1="255" y1="138" x2="365" y2="138"/>
          <line class="shaft" x1="480" y1="138" x2="625" y2="138"/>
          <rect class="part" x="26" y="42" width="110" height="72" rx="8"/>
          <text class="pl" x="81" y="72">Motor</text>
          <text class="ps" x="81" y="92">40 hp · 1.475 rpm</text>

          <rect class="part" x="200" y="56" width="22" height="44" rx="4"/>
          <rect class="part" x="234" y="102" width="28" height="72" rx="4"/>
          <path class="belt" d="M211 56 L248 102 M211 100 L248 174"/>
          <text class="ps teal" x="232" y="38">Correas i = 2,4</text>
          <text class="ps" x="232" y="196">η = 0,94</text>

          <rect class="gear-accent" x="358" y="108" width="26" height="60" rx="3"/>
          <text class="pl amber" x="371" y="92">Piñón Z₁=18</text>
          <text class="ps" x="371" y="190">Ø90 mm</text>

          <line class="belt" x1="384" y1="138" x2="438" y2="138"/>

          <rect class="gear-blue" x="438" y="54" width="38" height="142" rx="4"/>
          <text class="pl" x="457" y="40">Corona Z₂=115</text>
          <text class="ps" x="457" y="212">Ø575 mm · i = 6,389</text>

          <rect class="part" x="620" y="102" width="118" height="72" rx="8"/>
          <text class="pl" x="679" y="132">Salida útil</text>
          <text class="pv amber" x="679" y="156">96,2 rpm</text>
        </svg>
        <ol class="brake-chain">
          <li><b>40 <small>hp</small></b><span>Motor trifásico a 1.475 rpm</span></li>
          <li class="op">× 0,94</li>
          <li><b>37,6 <small>hp</small></b><span>Entrada reductor · 614,58 rpm</span></li>
          <li class="op">÷ 6,389</li>
          <li class="gov"><b>2.783 <small>N·m</small></b><span>Par en corona · 96,20 rpm</span></li>
          <li class="op">→</li>
          <li><b>30 <small>hp</small></b><span>Potencia útil cinta transportadora</span></li>
        </ol>
        <p class="brake-note">La reducción total de <b>15,33 : 1</b> se reparte en correas (2,4) y caja reductora de una etapa recta (6,389), manteniendo el desvío de velocidad en <b>−0,83 %</b>.</p>`;
      return null;
    }

    if (type === "gear-ratio") {
      board.className = "reading-board";
      let z1 = 18;
      board.innerHTML = `
        <div class="diagram-caption"><b>Simulador de engrane · α = 20°</b><span>Módulo m = 5 mm · n_ent = 614,58 rpm</span></div>
        <div class="reading-plot"><canvas aria-label="Simulación de círculos primitivos e interferencia"></canvas></div>
        <div class="chord-control">
          <label for="z1-slider">Dientes piñón Z₁ <output id="z1-out">18</output></label>
          <input id="z1-slider" type="range" min="12" max="26" step="1" value="18">
          <button type="button" class="button quiet" id="z1-reset">Diseño Z₁ = 18</button>
        </div>
        <div class="chord-values" aria-live="polite">
          <div><span>Corona Z₂ (impar)</span><b id="z2-val"></b></div>
          <div><span>Velocidad salida</span><b id="nsal-val"></b></div>
          <div><span>Distancia centros a</span><b id="cdist-val"></b></div>
        </div>
        <output class="chord-evaluation" id="z1-eval"></output>`;
      const canvas = board.querySelector("canvas");
      function draw() {
        const z2raw = z1 * 6.3359;
        let z2 = Math.round(z2raw);
        if ((z1 % 2 === 0 && z2 % 2 === 0) || (z1 % 2 === 1 && z2 % 2 === 1)) {
          z2 = z2 < z2raw ? z2 + 1 : z2 - 1;
        }
        const iReal = z2 / z1;
        const nSal = 614.583 / iReal;
        const err = ((nSal - 97) / 97) * 100;
        const aMm = ((z1 + z2) * 5) / 2;
        const ok = z1 >= 17 && Math.abs(err) <= 1.0;

        $("z1-out").textContent = z1;
        $("z2-val").textContent = z2 + " dientes";
        $("nsal-val").textContent = fmt(nSal, 2) + " rpm";
        $("cdist-val").textContent = fmt(aMm, 1) + " mm";
        const ev = $("z1-eval");
        ev.className = "chord-evaluation" + (z1 < 17 ? " fail" : "");
        ev.textContent = z1 < 17
          ? `✗ Interferencia (socavación): Z₁ = ${z1} < 17 dientes mínimos para α = 20° (i = ${fmt(iReal, 3)})`
          : `✓ Sin interferencia · i = ${fmt(iReal, 3)} · Error = ${fmt(err, 2)} % · Par/impar (${z1}/${z2})`;

        const s = setupCanvas(canvas);
        if (!s) return;
        const { ctx, w, h } = s;
        const dp1 = z1 * 5, dp2 = z2 * 5;
        const scale = Math.min((w - 50) / (dp1 + dp2 + 30), (h - 36) / (dp2 + 25));
        const r1 = (dp1 / 2) * scale, r2 = (dp2 / 2) * scale;
        const cy = h * 0.52;
        const cx2 = w * 0.5 - (r1 + r2) * 0.5 + r2;
        const cx1 = cx2 + r1 + r2;
        const px = cx2 + r2;

        // Corona circle
        ctx.fillStyle = "rgba(105,157,255,0.14)";
        ctx.strokeStyle = "#699dff";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx2, cy, r2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Pinion circle
        ctx.fillStyle = z1 < 17 ? "rgba(255,143,126,0.22)" : "rgba(255,192,106,0.20)";
        ctx.strokeStyle = z1 < 17 ? "#ff8f7e" : "#ffc06a";
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(cx1, cy, r1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Base circles (cos 20°)
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "#526a80"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx2, cy, r2 * Math.cos(Math.PI / 9), 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx1, cy, r1 * Math.cos(Math.PI / 9), 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Line of action (α = 20° from vertical tangent)
        const ang = (20 * Math.PI) / 180;
        const L = Math.min(h * 0.36, r1 * 1.9);
        strokeLine(ctx, [[px - Math.sin(ang) * L, cy - Math.cos(ang) * L], [px + Math.sin(ang) * L, cy + Math.cos(ang) * L]], "#77ddc9", 1.8, [6, 4]);

        // Centers & pitch point
        strokeLine(ctx, [[cx2, cy], [cx1, cy]], "#9fb5c8", 1, [3, 3]);
        for (const [x, y, c] of [[cx2, cy, "#699dff"], [cx1, cy, "#ffc06a"], [px, cy, "#77ddc9"]]) {
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.font = "600 12px Segoe UI, sans-serif";
        ctx.fillStyle = "#dbe5ed"; ctx.textAlign = "center";
        ctx.fillText(`Corona Z₂ = ${z2} (Ø${dp2})`, cx2, cy - 10);
        ctx.fillStyle = z1 < 17 ? "#ff8f7e" : "#ffc06a";
        ctx.fillText(`Piñón Z₁ = ${z1}`, cx1, cy - r1 - 16);
        ctx.fillStyle = "#77ddc9";
        ctx.fillText("α = 20°", px + 18, cy + L + 16);
      }
      $("z1-slider").addEventListener("input", (e) => { z1 = Number(e.target.value); draw(); });
      $("z1-reset").addEventListener("click", () => { z1 = 18; $("z1-slider").value = "18"; draw(); });
      const ro = new ResizeObserver(draw);
      ro.observe(board.querySelector(".reading-plot"));
      draw();
      return () => ro.disconnect();
    }

    if (type === "tooth") {
      board.className = "reading-board";
      board.innerHTML = `
        <div class="diagram-caption"><b>Perfil normalizado del diente · m = 5 mm</b><span>α = 20° · Paso circular p = 15,71 mm · Espesor aro tR = 13,5 mm</span></div>
        <div class="reading-plot"><canvas aria-label="Geometría normalizada del diente módulo 5 mm"></canvas></div>
        <div class="chord-values">
          <div><span>Cabeza a = 1·m</span><b>5,00 mm</b></div>
          <div><span>Raíz b = 1,25·m</span><b>6,25 mm</b></div>
          <div><span>Profundidad ht / aro tR</span><b>11,25 / 13,5 mm</b></div>
        </div>
        <p class="brake-note">Con relación de apoyo <b>mB = tR / ht = 1,20</b> se asegura soporte completo bajo la raíz y el factor de espesor de aro queda en <b>KB = 1,00</b>.</p>`;
      const canvas = board.querySelector("canvas");
      function draw() {
        const s = setupCanvas(canvas);
        if (!s) return;
        const { ctx, w, h } = s;
        const sc = Math.min(w / 46, h / 32);
        const cx = w * 0.48, yPitch = h * 0.40;
        const yTip = yPitch - 5 * sc;
        const yRoot = yPitch + 6.25 * sc;
        const yRim = yRoot + 13.5 * sc * 0.52;

        // Draw 2.5 teeth profile
        ctx.fillStyle = "#223446";
        ctx.strokeStyle = "#ffc06a";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const p = 15.708 * sc;
        const startX = cx - p * 1.25;
        ctx.moveTo(startX, yRim);
        ctx.lineTo(startX, yRoot);
        for (let t = -1; t <= 1; t++) {
          const tx = cx + t * p;
          ctx.lineTo(tx - p * 0.34, yRoot);
          ctx.lineTo(tx - p * 0.25, yPitch);
          ctx.lineTo(tx - p * 0.16, yTip);
          ctx.lineTo(tx + p * 0.16, yTip);
          ctx.lineTo(tx + p * 0.25, yPitch);
          ctx.lineTo(tx + p * 0.34, yRoot);
        }
        ctx.lineTo(cx + p * 1.25, yRoot);
        ctx.lineTo(cx + p * 1.25, yRim);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Reference circles
        strokeLine(ctx, [[22, yTip], [w - 22, yTip]], "#6a8399", 1, [4, 4]);
        strokeLine(ctx, [[22, yPitch], [w - 22, yPitch]], "#77ddc9", 1.5, [6, 4]);
        strokeLine(ctx, [[22, yRoot], [w - 22, yRoot]], "#6a8399", 1, [4, 4]);
        strokeLine(ctx, [[22, yRim], [w - 22, yRim]], "#a0b8e8", 1.2, [2, 3]);

        // Dimension callouts
        ctx.font = "600 12px Bahnschrift, Consolas, monospace";
        ctx.fillStyle = "#77ddc9"; ctx.textAlign = "left";
        ctx.fillText("Círculo primitivo", 24, yPitch - 5);
        ctx.fillStyle = "#ffc06a"; ctx.textAlign = "right";
        ctx.fillText("a = 5,00 mm", w - 24, (yTip + yPitch) / 2 + 4);
        ctx.fillText("b = 6,25 mm", w - 24, (yPitch + yRoot) / 2 + 4);
        ctx.fillStyle = "#a0b8e8";
        ctx.fillText("tR ≥ 13,5 mm (mB = 1,2)", w - 24, (yRoot + yRim) / 2 + 4);

        // Pitch arrow
        const ya = yTip - 18;
        strokeLine(ctx, [[cx - p, ya], [cx, ya]], "#e6eef5", 1.5);
        ctx.fillStyle = "#e6eef5"; ctx.textAlign = "center";
        ctx.fillText("Paso p = π·m = 15,71 mm", cx - p / 2, ya - 6);
      }
      const ro = new ResizeObserver(draw);
      ro.observe(board.querySelector(".reading-plot"));
      draw();
      return () => ro.disconnect();
    }

    if (type === "agma-pinon") {
      board.className = "reading-board brake-board";
      let qv = 7;
      board.innerHTML = `
        <div class="diagram-caption"><b>Factores de corrección ANSI/AGMA · Piñón (Z₁ = 18)</b><span>v_t = 2,896 m/s · b = 60 mm</span></div>
        <div class="chord-control">
          <label for="qv-slider">Calidad de dentado Qv <output id="qv-out">7</output></label>
          <input id="qv-slider" type="range" min="4" max="11" step="1" value="7">
          <button type="button" class="button quiet" id="qv-reset">Informe Qv = 7</button>
        </div>
        <div class="brake-bars" id="agma-bars"></div>
        <output class="chord-evaluation" id="qv-eval"></output>`;
      const B7 = 0.25 * Math.pow(12 - 7, 2 / 3);
      const A7 = 50 + 56 * (1 - B7);
      const Kv7 = Math.pow((A7 + Math.sqrt(200 * 2.896)) / A7, B7);
      function update() {
        const B = 0.25 * Math.pow(12 - qv, 2 / 3);
        const A = 50 + 56 * (1 - B);
        const Kv = Math.pow((A + Math.sqrt(200 * 2.896)) / A, B);
        $("qv-out").textContent = `Qv = ${qv}`;
        const items = [
          ["Factor dinámico Kv (Qv = " + qv + ")", Kv, "governs"],
          ["Sobrecarga Ko (cinta / impacto ligero)", 1.250, ""],
          ["Distribución de carga Km (cerrado)", 1.222, ""],
          ["Tamaño Ks · Aro KB · Temp. Kt · Conf. Kr", 1.000, "safe"]
        ];
        $("agma-bars").innerHTML = items.map(([lbl, val, cls]) => {
          const pct = Math.min(100, (val / 1.8) * 100);
          return `<div class="brake-bar ${cls}"><div><span>${lbl}</span><b>${fmt(val, 3)}</b></div><span class="brake-track"><i style="width:${pct.toFixed(1)}%"></i></span></div>`;
        }).join("");
        const sigC = 9701.677 * Math.sqrt(Kv / Kv7);
        const ev = $("qv-eval");
        ev.className = "chord-evaluation" + (sigC > 9746.756 ? " fail" : "");
        ev.textContent = `B = ${fmt(B, 3)} · A = ${fmt(A, 2)} · Kv = ${fmt(Kv, 3)} → σc estimada = ${fmt(sigC, 1)} kgf/cm² (${sigC <= 9746.8 ? "Verifica ≤ 9.746,8" : "Supera 9.746,8 kgf/cm²"})`;
      }
      $("qv-slider").addEventListener("input", (e) => { qv = Number(e.target.value); update(); });
      $("qv-reset").addEventListener("click", () => { qv = 7; $("qv-slider").value = "7"; update(); });
      update();
      return null;
    }

    if (type === "pitting-pinon") {
      board.className = "reading-board brake-board";
      let qv = 7;
      function draw() {
        const B = 0.25 * Math.pow(12 - qv, 2 / 3);
        const A = 50 + 56 * (1 - B);
        const Kv = Math.pow((A + Math.sqrt(200 * 2.896)) / A, B);
        const B7 = 0.25 * Math.pow(12 - 7, 2 / 3);
        const A7 = 50 + 56 * (1 - B7);
        const Kv7 = Math.pow((A7 + Math.sqrt(200 * 2.896)) / A7, B7);
        const sigC = 9701.677 * Math.sqrt(Kv / Kv7);
        const perm = 9746.756;
        const maxAxis = 11000;
        const refPct = (perm / maxAxis) * 100;
        const pctC = (sigC / maxAxis) * 100;
        const pct7 = (9701.677 / maxAxis) * 100;
        const ratio = (sigC / perm) * 100;
        const margin = ((perm - sigC) / perm) * 100;

        board.innerHTML = `
          <div class="chord-control">
            <label>Comparar calidad de fabricación:</label>
            <div class="segmented">
              <button type="button" id="pit-q7" aria-pressed="${qv === 7}">Qv = 7 (Informe)</button>
              <button type="button" id="pit-q8" aria-pressed="${qv === 8}">Qv = 8 (Recomendado)</button>
            </div>
          </div>
          <div class="brake-bars with-ref" style="--ref:${refPct.toFixed(2)}%">
            <p class="brake-ref-label align-right"><span>Admisible σc,perm · 9.746,8 kgf/cm²</span></p>
            <div class="brake-bar ${qv === 7 ? "governs" : "safe"}">
              <div><span>Contacto piñón · Qv = ${qv} <em class="brake-pct">${fmt(ratio, 1)} %</em></span><b>${fmt(sigC, 1)} kgf/cm²</b></div>
              <span class="brake-track"><i style="width:${pctC.toFixed(2)}%"></i></span>
            </div>
            <div class="brake-bar">
              <div><span>Referencia informe · Qv = 7 <em class="brake-pct">99,5 %</em></span><b>9.701,7 kgf/cm²</b></div>
              <span class="brake-track"><i style="width:${pct7.toFixed(2)}%"></i></span>
            </div>
            <div class="brake-axis">
              <span style="left:0%">0</span>
              <span style="left:27.3%">3.000</span>
              <span style="left:54.5%">6.000</span>
              <span style="left:81.8%">9.000</span>
              <span style="left:100%">11.000</span>
              <small>kgf/cm² · contacto AGMA</small>
            </div>
            <ul class="brake-checks">
              <li class="${margin < 1 ? "warn" : ""}"><i>✓</i><span>Verificación σc &lt; σc,perm (Qv = ${qv})</span><b>${fmt(sigC * 0.0980665, 1)} MPa</b><em>+${fmt(margin, 2)} %</em></li>
              <li><i>✓</i><span>Kv calculado (vt = 2,896 m/s)</span><b>Kv = ${fmt(Kv, 3)}</b><em>${qv === 8 ? "−3,9 % carga" : "base"}</em></li>
            </ul>
          </div>`;
        $("pit-q7").addEventListener("click", () => { qv = 7; draw(); });
        $("pit-q8").addEventListener("click", () => { qv = 8; draw(); });
      }
      draw();
      return null;
    }

    if (type === "pinon-verify") {
      board.className = "reading-board brake-board";
      board.innerHTML = `
        <div class="brake-panel">
          <div class="brake-section">
            <h3>Verificaciones del piñón <small>AISI 4340 Inducción Grado 2</small></h3>
            <p class="brake-legend"><span>Criterio</span><span>Valor / Límite</span><span>Estado</span></p>
            <ul class="brake-checks">
              <li><i>✓</i><span>Flexión AGMA (Ec. 14-15)</span><b>188,1 / 284,4 MPa</b><em>66,1 %</em></li>
              <li class="warn"><i>✓</i><span>Picado AGMA Qv = 7 (Ec. 14-16)</span><b>951,4 / 955,8 MPa</b><em>99,5 %</em></li>
              <li><i>✓</i><span>Relación fluencia / contacto</span><b>1.590 / 951,4 MPa</b><em>ns = 1,67</em></li>
              <li><i>✓</i><span>Autodesk Inventor 2027 (Rectos)</span><b>σH 1.344 · σF 379</b><em>Verifica</em></li>
            </ul>
          </div>
          <div class="brake-section">
            <h3>Comparación de resistencia por grado de acero</h3>
            <div class="brake-ranges">
              <div class="brake-range-marks">
                <span class="req" style="--req:66.1%"><small>σc = 951 MPa</small></span>
              </div>
              <div class="brake-range">
                <p><b>Grado 1 T&amp;R</b><small>HB 280 · Sc 822 MPa</small></p>
                <span class="brake-range-track"><i style="--a:0%;--w:57.1%">822 MPa</i></span>
              </div>
              <div class="brake-range adopted">
                <p><b>Inducción G2</b><small>Adoptado · Sc 1.344 MPa</small></p>
                <span class="brake-range-track"><i style="--a:0%;--w:93.4%">1.344 MPa</i></span>
              </div>
              <div class="brake-axis brake-range-axis">
                <span style="left:0%">0</span>
                <span style="left:34.7%">500</span>
                <span style="left:69.4%">1.000</span>
                <span style="left:100%">1.440</span>
                <small>MPa (Sc límite)</small>
              </div>
            </div>
          </div>
        </div>`;
      return null;
    }

    if (type === "corona-factors") {
      board.className = "reading-board brake-board";
      const rows = [
        ["Geométrico de flexión J (mayor = mejor)", "0,33", "0,43", 33, 43, "safe"],
        ["Factor de forma de Lewis Ky", "0,309", "0,451", 30.9, 45.1, "safe"],
        ["Factor de tamaño Ks", "1,00", "1,12", 55, 62, ""],
        ["Distribución de carga Km", "1,222", "1,279", 68, 71, "governs"],
        ["Condición superficial Cf", "1,00", "1,20", 55, 67, ""]
      ];
      board.innerHTML = `
        <div class="brake-bars">
          ${rows.map(([lbl, v1, v2, p1, p2, cls]) => `
            <div class="brake-bar ${cls}">
              <div><span>${lbl}</span><b>Z₁: ${v1} · Z₂: ${v2}</b></div>
              <span class="brake-track"><i style="width:${p2}%"></i><i class="alt" style="width:${p1}%"></i></span>
            </div>`).join("")}
          <p class="brake-alt"><i></i><span>Tramo claro: <b>Piñón (Z₁ = 18)</b> · Tramo completo: <b>Corona (Z₂ = 115)</b></span></p>
        </div>`;
      return null;
    }

    if (type === "pitting-corona") {
      board.className = "reading-board brake-board";
      const maxMpa = 1050;
      const refCor = (685.237 / maxMpa) * 100;
      board.innerHTML = `
        <div class="brake-bars with-ref" style="--ref:${refCor.toFixed(1)}%">
          <p class="brake-ref-label"><span>Admisible corona G1 · 685,2 MPa</span></p>
          <div class="brake-bar safe">
            <div><span>Corona Z₂ = 115 · dp = 575 mm <em class="brake-pct">65,1 %</em></span><b>446,3 MPa</b></div>
            <span class="brake-track"><i style="width:${(446.327 / maxMpa * 100).toFixed(1)}%"></i></span>
          </div>
          <div class="brake-bar governs">
            <div><span>Piñón Z₁ = 18 · dp = 90 mm (ref.) <em class="brake-pct">99,5 % de G2</em></span><b>951,4 MPa</b></div>
            <span class="brake-track"><i style="width:${(951.409 / maxMpa * 100).toFixed(1)}%"></i></span>
          </div>
          <div class="brake-axis">
            <span style="left:0%">0</span>
            <span style="left:28.6%">300</span>
            <span style="left:57.1%">600</span>
            <span style="left:85.7%">900</span>
            <span style="left:100%">1.050</span>
            <small>MPa · esfuerzo de contacto σc</small>
          </div>
          <p class="context">A igual fuerza tangencial (<b>9,681 kN</b>), multiplicar el diámetro primitivo de 90 a 575 mm reduce la tensión hertziana en un <b>53 %</b>, validando acero Grado 1 (HB 280) para la corona.</p>
        </div>`;
      return null;
    }

    if (type === "corona-verify") {
      board.className = "reading-board brake-board";
      board.innerHTML = `
        <div class="brake-panel">
          <div class="brake-section">
            <h3>Verificaciones de la corona <small>AISI 4340 T&amp;R · HB 280</small></h3>
            <p class="brake-legend"><span>Criterio</span><span>Valor</span><span>Resultado</span></p>
            <ul class="brake-checks">
              <li><i>✓</i><span>Flexión AGMA (σf &lt; σf,perm)</span><b>1.724,8 / 2.018,1</b><em>Corona SAFE</em></li>
              <li><i>✓</i><span>Picado AGMA (σc &lt; σc,perm)</span><b>446,3 / 685,2 MPa</b><em>Corona SAFE</em></li>
              <li><i>✓</i><span>Método 1 · ns con SF = 1,2 (banda 1,3–1,6)</span><b>ns₁ = 1,535</b><em>Óptimo</em></li>
              <li><i>✓</i><span>Método 1 sin SF / Método 2 (2·σc,perm)</span><b>1,842 / 3,071</b><em>Verifica</em></li>
              <li class="warn"><i>!</i><span>Autodesk Inventor 2027 (observación)</span><b>Corona OK</b><em>Revisar Kf Z₁</em></li>
            </ul>
          </div>
          <div class="brake-section">
            <h3>Banda de seguridad objetivo (Método 1)</h3>
            <div class="brake-ranges">
              <div class="brake-range-marks">
                <span class="req" style="--req:37.1%"><small>mín 1,3</small></span>
                <span class="set" style="--set:43.9%"><small>ns₁ = 1,535</small></span>
              </div>
              <div class="brake-range adopted">
                <p><b>AISI 4340 HB 280</b><small>Adoptado (Grado 1)</small></p>
                <span class="brake-range-track"><i style="--a:0%;--w:52.6%">1,535 – 1,842</i></span>
              </div>
              <div class="brake-range">
                <p><b>AISI 4340 HB 486</b><small>Sobredimensionado</small></p>
                <span class="brake-range-track"><i style="--a:0%;--w:87.7%">ns₂ = 3,071</i></span>
              </div>
              <div class="brake-axis brake-range-axis">
                <span style="left:0%">0</span>
                <span style="left:28.6%">1,0</span>
                <span style="left:57.1%">2,0</span>
                <span style="left:85.7%">3,0</span>
                <span style="left:100%">3,5</span>
                <small>Coeficiente de seguridad ns</small>
              </div>
            </div>
          </div>
        </div>`;
      return null;
    }

    if (type === "marin-pinon") {
      board.className = "reading-board";
      board.innerHTML = `
        <div class="diagram-caption"><b>Envolvente ASME-Elíptica y factores de Marin</b><span>AISI 4340 QT 315°C · σ's = 689,5 MPa → σs = 173,3 MPa</span></div>
        <div class="reading-plot"><canvas aria-label="Curva ASME-Elíptica para el árbol de entrada"></canvas></div>
        <div class="chord-values">
          <div><span>Límite corregido σs</span><b>173,3 MPa</b></div>
          <div><span>Mínimo fatiga d₁</span><b>33,08 mm</b></div>
          <div><span>Adoptado preliminar</span><b>40,0 mm</b></div>
        </div>
        <p class="brake-note">Factores aplicados: <b>ka = 0,626</b> × <b>kb = 0,836</b> × <b>kc = 0,59</b> × <b>kd = 1</b> × <b>ke = 0,814</b> × <b>kf = 1</b> = <b>0,251</b> (reducción del 75 % respecto a probeta).</p>`;
      const canvas = board.querySelector("canvas");
      function draw() {
        const s = setupCanvas(canvas);
        if (!s) return;
        const { ctx, w, h } = s;
        const padL = 54, padR = 24, padT = 20, padB = 34;
        const gw = w - padL - padR, gh = h - padT - padB;
        const sx = (v) => padL + (v / 1750) * gw; // σm (Sy = 1590 MPa)
        const sy = (v) => padT + gh - (v / 220) * gh; // σa (Se = 173.3 MPa)

        // Grid
        ctx.font = "11px Segoe UI, sans-serif";
        ctx.fillStyle = "#8da0b2";
        for (const v of [0, 50, 100, 150, 200]) {
          strokeLine(ctx, [[padL, sy(v)], [w - padR, sy(v)]], "#253443", 1);
          ctx.textAlign = "right"; ctx.fillText(v, padL - 7, sy(v) + 4);
        }
        for (const v of [0, 400, 800, 1200, 1590]) {
          strokeLine(ctx, [[sx(v), padT], [sx(v), h - padB]], "#253443", 1);
          ctx.textAlign = "center"; ctx.fillText(v, sx(v), h - padB + 15);
        }

        // ASME-Elliptic curve (n = 1)
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const t = (i / 80) * (Math.PI / 2);
          const xm = 1590 * Math.cos(t), ya = 173.3 * Math.sin(t);
          if (i === 0) ctx.moveTo(sx(xm), sy(ya)); else ctx.lineTo(sx(xm), sy(ya));
        }
        ctx.strokeStyle = "#ffc06a"; ctx.lineWidth = 2.4; ctx.stroke();

        // Design ellipse (n = 1.8)
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const t = (i / 80) * (Math.PI / 2);
          const xm = (1590 / 1.8) * Math.cos(t), ya = (173.3 / 1.8) * Math.sin(t);
          if (i === 0) ctx.moveTo(sx(xm), sy(ya)); else ctx.lineTo(sx(xm), sy(ya));
        }
        ctx.setLineDash([5, 4]); ctx.strokeStyle = "#77ddc9"; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.setLineDash([]);

        // Operating points for d = 33.08, d = 40, d = 50
        const pts = [
          { d: 33.08, c: "#ff8f7e", lbl: "d = 33,1 (n=1,8)", dy: -10 },
          { d: 40.0, c: "#ffc06a", lbl: "d = 40 mm", dy: 4 },
          { d: 50.0, c: "#77ddc9", lbl: "d = 50 mm (final)", dy: 4 }
        ];
        pts.forEach(({ d, c, lbl, dy }) => {
          const sa = (32 * 2.14 * 153.14) / (Math.PI * Math.pow(d / 1000, 3)) / 1e6;
          const sm = (Math.sqrt(3) * 16 * 3.0 * 347.597) / (Math.PI * Math.pow(d / 1000, 3)) / 1e6;
          ctx.fillStyle = c;
          ctx.beginPath(); ctx.arc(sx(sm), sy(sa), 5, 0, Math.PI * 2); ctx.fill();
          ctx.textAlign = "left"; ctx.fillText(lbl, sx(sm) + 8, sy(sa) + dy);
        });

        ctx.fillStyle = "#c8d6e3"; ctx.textAlign = "center";
        ctx.fillText("Esfuerzo medio σ'm (MPa) · Sy = 1.590 MPa", padL + gw / 2, h - 4);
        ctx.textAlign = "left";
        ctx.fillText("σ'a (MPa)", 6, 13);
      }
      const ro = new ResizeObserver(draw);
      ro.observe(board.querySelector(".reading-plot"));
      draw();
      return () => ro.disconnect();
    }

    if (type === "torsion-pinon" || type === "torsion-corona") {
      const isPinon = type === "torsion-pinon";
      const Mt = isPinon ? 347.597 : 2783.352;
      const G = 79.3e9;
      const thetaAdmRad = 0.009;
      const dMin = isPinon ? 30 : 48;
      const dMax = isPinon ? 64 : 100;
      const dFail = isPinon ? 40 : 50;
      const dReq = isPinon ? 47.0 : 79.39;
      const dFinal = isPinon ? 50 : 80;
      let dCur = dFinal;

      board.className = "reading-board";
      board.innerHTML = `
        <div class="diagram-caption"><b>Rigidez torsional θ(d) = 32·Mt / (π·d⁴·G)</b><span>Límite Ivanov: θ_adm = 0,009 rad/m (0,516 °/m)</span></div>
        <div class="reading-plot"><canvas aria-label="Curva de deformación angular específica en función del diámetro"></canvas></div>
        <div class="chord-control">
          <label for="d-slider">Diámetro d <output id="d-out">${dCur} mm</output></label>
          <input id="d-slider" type="range" min="${dMin}" max="${dMax}" step="1" value="${dCur}">
          <button type="button" class="button quiet" id="d-fail">Ver falla Ø${dFail}</button>
          <button type="button" class="button quiet" id="d-ok">Adoptado Ø${dFinal}</button>
        </div>
        <div class="chord-values" aria-live="polite">
          <div><span>Giro específico θ</span><b id="th-rad"></b></div>
          <div><span>En grados/metro</span><b id="th-deg"></b></div>
          <div><span>Diámetro mínimo</span><b>${fmt(dReq, 2)} mm</b></div>
        </div>
        <output class="chord-evaluation" id="d-eval"></output>`;
      const canvas = board.querySelector("canvas");
      function thetaOf(dMm) {
        const dM = dMm / 1000;
        return (32 * Mt) / (Math.PI * Math.pow(dM, 4) * G);
      }
      function draw() {
        const th = thetaOf(dCur);
        const deg = th * (180 / Math.PI);
        const ok = th <= thetaAdmRad;
        $("d-out").textContent = dCur + " mm";
        $("th-rad").textContent = fmt(th, 4) + " rad/m";
        $("th-deg").textContent = fmt(deg, 3) + " °/m";
        const ev = $("d-eval");
        ev.className = "chord-evaluation" + (ok ? "" : " fail");
        ev.textContent = ok
          ? `✓ Verifica por rigidez torsional (θ = ${fmt(deg, 3)} °/m ≤ 0,516 °/m · margen ${fmt((1 - th / thetaAdmRad) * 100, 1)} %)`
          : `✗ NO VERIFICA por torsión: θ = ${fmt(deg, 3)} °/m supera ${fmt(th / thetaAdmRad, 2)}× el límite admisible`;

        const s = setupCanvas(canvas);
        if (!s) return;
        const { ctx, w, h } = s;
        const padL = 50, padR = 20, padT = 16, padB = 30;
        const yMax = isPinon ? 0.032 : 0.040;
        const sx = (d) => padL + ((d - dMin) / (dMax - dMin)) * (w - padL - padR);
        const sy = (v) => padT + (1 - v / yMax) * (h - padT - padB);

        // Safe zone shading below thetaAdmRad
        ctx.fillStyle = "rgba(119,221,201,0.08)";
        ctx.fillRect(padL, sy(thetaAdmRad), w - padL - padR, sy(0) - sy(thetaAdmRad));

        // Grid & axes
        ctx.font = "11px Segoe UI, sans-serif";
        ctx.fillStyle = "#95a8ba";
        for (const v of [0, 0.009, 0.02, 0.03]) {
          if (v > yMax) continue;
          const isLim = v === 0.009;
          strokeLine(ctx, [[padL, sy(v)], [w - padR, sy(v)]], isLim ? "#ffc06a" : "#263645", isLim ? 1.6 : 1, isLim ? [5, 4] : []);
          ctx.textAlign = "right";
          ctx.fillStyle = isLim ? "#ffc06a" : "#95a8ba";
          ctx.fillText(fmt(v, 3), padL - 6, sy(v) + 4);
        }

        // Curve clipped cleanly to plot box (no artificial flat plateau)
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL, padT, w - padL - padR, h - padT - padB);
        ctx.clip();
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const d = dMin + (i / 100) * (dMax - dMin);
          const v = thetaOf(d);
          if (i === 0) ctx.moveTo(sx(d), sy(v)); else ctx.lineTo(sx(d), sy(v));
        }
        ctx.strokeStyle = "#77ddc9"; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.restore();

        // Current point
        const cx = sx(dCur), cy = Math.max(padT + 4, sy(th));
        strokeLine(ctx, [[cx, padT], [cx, h - padB]], ok ? "#77ddc9" : "#ff8f7e", 1.2, [3, 3]);
        ctx.fillStyle = ok ? "#77ddc9" : "#ff8f7e";
        ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill();

        // Labels
        ctx.fillStyle = "#aab9c7"; ctx.textAlign = "left";
        ctx.fillText(`Ø${dMin} mm`, padL, h - 8);
        ctx.textAlign = "right";
        ctx.fillText(`Ø${dMax} mm`, w - padR, h - 8);
        ctx.textAlign = "center";
        ctx.fillText("Diámetro del árbol d (mm) · θ ∝ 1/d⁴", (padL + w - padR) / 2, h - 8);
      }
      $("d-slider").addEventListener("input", (e) => { dCur = Number(e.target.value); draw(); });
      $("d-fail").addEventListener("click", () => { dCur = dFail; $("d-slider").value = String(dFail); draw(); });
      $("d-ok").addEventListener("click", () => { dCur = dFinal; $("d-slider").value = String(dFinal); draw(); });
      const ro = new ResizeObserver(draw);
      ro.observe(board.querySelector(".reading-plot"));
      draw();
      return () => ro.disconnect();
    }

    if (type === "corona-shaft-fatigue") {
      board.className = "reading-board brake-board";
      board.innerHTML = `
        <div class="brake-panel">
          <div class="brake-section">
            <h3>Iteración ASME Elíptica · AISI 4140 QT 315 °C <small>Sut = 1.550 MPa</small></h3>
            <p class="brake-legend"><span>Etapa</span><span>Se (MPa) · kb</span><span>Diámetro / n</span></p>
            <ul class="brake-checks">
              <li><i>1</i><span>Estimación inicial (kt = 2,14 · kts = 3,0)</span><b>314,9 MPa · 0,850</b><em>d₁ = 46,31 mm</em></li>
              <li><i>2</i><span>Corrección muesca (r/d = 0,02 · q = 0,95)</span><b>305,4 MPa · 0,824</b><em>D = 45,81 mm</em></li>
              <li><i>✓</i><span>Diámetro comercial Ø50 mm (fatiga OK)</span><b>302,9 MPa · 0,818</b><em>n = 2,329</em></li>
              <li class="fail"><i>✗</i><span>Chequeo rigidez torsional con Ø50 mm</span><b>θ = 3,28 °/m</b><em>Exige Ø80 mm</em></li>
            </ul>
          </div>
          <div class="brake-section">
            <h3>Evolución del diámetro del árbol de salida</h3>
            <div class="brake-ranges">
              <div class="brake-range-marks">
                <span class="req" style="--req:79.4%"><small>Torsión 79,4 mm</small></span>
              </div>
              <div class="brake-range">
                <p><b>Fatiga ASME</b><small>Iteración 2</small></p>
                <span class="brake-range-track"><i style="--a:0%;--w:45.8%">45,8 mm</i></span>
              </div>
              <div class="brake-range">
                <p><b>Comercial fatiga</b><small>n = 2,329</small></p>
                <span class="brake-range-track"><i style="--a:0%;--w:50%">50 mm</i></span>
              </div>
              <div class="brake-range adopted">
                <p><b>Final rodamiento</b><small>SKF 6216 / torsión</small></p>
                <span class="brake-range-track"><i style="--a:0%;--w:80%">80 mm (95 cubo)</i></span>
              </div>
              <div class="brake-axis brake-range-axis">
                <span style="left:0%">0</span>
                <span style="left:25%">25</span>
                <span style="left:50%">50</span>
                <span style="left:75%">75</span>
                <span style="left:100%">100</span>
                <small>mm</small>
              </div>
            </div>
          </div>
        </div>`;
      return null;
    }

    return cleanup;
  }

  // ==================== SHAFT SECTION & BOTTOM DIAGRAM CANVAS ====================
  function drawShaftSection(canvas, shaftNum, st) {
    const s = setupCanvas(canvas);
    if (!s) return;
    const { ctx, w, h } = s;
    const cx = w / 2, cy = h * 0.48;
    const maxD = shaftNum === 1 ? 62 : 102;
    const scale = Math.min((w - 28) / maxD, (h - 28) / maxD);
    const r = (st.d / 2) * scale;

    // Crosshairs
    strokeLine(ctx, [[10, cy], [w - 10, cy]], "#3a5064", 1, [3, 4]);
    strokeLine(ctx, [[cx, 12], [cx, h - 18]], "#3a5064", 1, [3, 4]);

    // Circular shaft cross-section (with machined keyway notch if active!)
    ctx.save();
    ctx.beginPath();
    if (st.keyway) {
      const kw = (shaftNum === 1 ? 14 : (st.d === 95 ? 25 : 20)) * scale;
      const kd = (shaftNum === 1 ? 5.5 : (st.d === 95 ? 7.5 : 7.0)) * scale;
      const halfAngle = Math.asin(Math.min(0.95, (kw / 2) / r));
      ctx.arc(cx, cy, r, -Math.PI / 2 + halfAngle, 1.5 * Math.PI - halfAngle, false);
      ctx.lineTo(cx - kw / 2, cy - r + kd);
      ctx.lineTo(cx + kw / 2, cy - r + kd);
      ctx.closePath();
    } else {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = "#567996";
    ctx.fill();
    ctx.strokeStyle = "#d5e4f0";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Draw key in slot if keyway active
    if (st.keyway) {
      const kw = (shaftNum === 1 ? 14 : (st.d === 95 ? 25 : 20)) * scale;
      const kh = (shaftNum === 1 ? 9 : (st.d === 95 ? 14 : 12)) * scale;
      const kd = (shaftNum === 1 ? 5.5 : (st.d === 95 ? 7.5 : 7.0)) * scale;
      ctx.fillStyle = "rgba(255,192,106,0.45)";
      ctx.strokeStyle = "#ffc06a";
      ctx.lineWidth = 1.2;
      ctx.fillRect(cx - kw / 2, cy - r + kd - kh, kw, kh);
      ctx.strokeRect(cx - kw / 2, cy - r + kd - kh, kw, kh);
    }
    ctx.restore();

    ctx.fillStyle = "#d9e4ee";
    ctx.font = "600 11px Bahnschrift, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`Ø ${st.d} mm`, cx, h - 6);
  }

  // ==================== APP CONTROLLER ====================
  let slideIdx = 0;
  let activeSlide = null;
  let activeMode = null;
  let viewer = null;
  let webglFailed = false;
  let boardCleanup = null;

  const state = {
    playing: true,
    explode: 0.65,
    loadId: "Ft",
    routeStep: 0,
    partIdx: -1,
    isolate: false,
    chartVar: "moment",
    cutStation: null
  };

  let chartBounds = null;

  function findSlideByHash(hash) {
    return SLIDES.findIndex((s) => "#" + s.id === hash);
  }

  function initViewer() {
    if (viewer || webglFailed) return;
    try {
      viewer = new ReducerViewer(
        $("render"),
        $("model-labels"),
        (partIdx) => {
          state.partIdx = state.partIdx === partIdx ? -1 : partIdx;
          if (state.partIdx < 0) state.isolate = false;
          renderToolbar();
          viewer.show(activeSlide, activeMode, state);
        },
        (partIdx, val) => {
          const p = GEO.parts[partIdx];
          const el = $("stress-point");
          if (el) el.textContent = `${p.name} · ~${fmt(val, 1)} MPa en el punto elegido (${p.unitNote})`;
        },
        (loadId) => selectLoad(loadId),
        () => {
          webglFailed = true;
          $("render").hidden = true;
          $("model-labels").hidden = true;
          $("camera-tools").hidden = true;
          $("model-hint").hidden = true;
          $("fallback-note").hidden = false;
        }
      );
      $("viewport").classList.add("is-rendered");
    } catch (e) {
      console.warn("WebGL no disponible:", e);
      webglFailed = true;
      $("fallback-note").hidden = false;
    }
  }

  function selectLoad(loadId) {
    state.loadId = loadId;
    const item = LOADS.find((l) => l.id === loadId) || LOADS[0];
    const sel = $("load-select");
    if (sel) sel.value = item.id;
    const info = $("load-info");
    if (info) info.innerHTML = `<strong style="color:${LOAD_COLORS[item.group]}">${item.value} ${item.unit}</strong> · ${item.name}`;
    const card = $("load-card");
    if (card) {
      card.innerHTML = `
        <p class="load-card-title"><b style="color:${LOAD_COLORS[item.group]}">${item.id}</b> ${item.name}</p>
        <dl>
          <div><dt>Dónde actúa</dt><dd>${item.where}</dd></div>
          <div><dt>Cómo se obtuvo</dt><dd>${item.how}</dd></div>
        </dl>
        <div class="load-card-values">
          <div><strong>${item.value} <small>${item.unit}</small></strong><span>Sistema Internacional</span></div>
          <div><strong>${item.kgf}</strong><span>Memoria técnica</span></div>
        </div>`;
    }
    if (viewer && activeMode === "forces") viewer.rebuildAnnotations(activeSlide, activeMode, state);
    if (viewer) viewer.render();
  }

  function renderTrailAndIndex() {
    const trail = $("slide-trail");
    const indexList = $("index-list");
    trail.replaceChildren();
    indexList.replaceChildren();

    let curGroup = null, curOl = null;
    SLIDES.forEach((s, idx) => {
      const grp = GROUPS.find((g) => g.start === s.id);
      if (grp) {
        curGroup = document.createElement("div");
        curGroup.className = "trail-group";
        const nm = document.createElement("span");
        nm.className = "trail-group-name";
        nm.textContent = grp.name;
        curGroup.append(nm);
        trail.append(curGroup);

        const sec = document.createElement("section");
        const h3 = document.createElement("h3");
        h3.textContent = grp.name;
        curOl = document.createElement("ol");
        sec.append(h3, curOl);
        indexList.append(sec);
      }

      const attrs = idx === slideIdx ? { "aria-current": "step" } : {};
      const btn = makeBtn(s.short, { ...attrs, class: "trail-step" + (idx < slideIdx ? " past" : ""), title: `${pad2(idx)} · ${s.title}`, "aria-label": s.title }, () => goTo(idx));
      const lbl = document.createElement("span");
      lbl.className = "trail-label";
      lbl.textContent = s.short;
      btn.replaceChildren(lbl);
      curGroup.append(btn);
      if (idx === slideIdx) curGroup.classList.add("active");

      const li = document.createElement("li");
      const ib = makeBtn(s.title, attrs, () => { $("index-dialog").close(); goTo(idx, true); });
      const sp = document.createElement("span");
      sp.textContent = pad2(idx);
      ib.prepend(sp);
      li.append(ib);
      curOl.append(li);
    });

    $("count").textContent = `${pad2(slideIdx)} / ${pad2(SLIDES.length - 1)}`;
    $("anterior").disabled = slideIdx <= 0;
    $("siguiente").disabled = slideIdx >= SLIDES.length - 1;
  }

  function renderCopy() {
    const copy = $("copy");
    copy.classList.toggle("cover", activeSlide.id === "inicio");
    copy.dataset.slide = activeSlide.id;
    copy.dataset.speaker = activeSlide.speaker ? String(activeSlide.speaker) : "";

    const h1Html = activeSlide.coverTitle || activeSlide.title;
    const spBadge = activeSlide.speaker ? `<span class="speaker-tag">Disertante ${activeSlide.speaker}</span>` : "";
    const cleanLabel = activeSlide.speaker ? activeSlide.label.replace(/^DISERTANTE\s+\d+\s*·\s*/i, "") : activeSlide.label;
    const detBtn = activeSlide.detail ? `<button type="button" class="button quiet" id="detalle">${activeSlide.detailLabel || "Cómo se calculó"}</button>` : "";

    copy.innerHTML = `
      <p class="eyebrow">${cleanLabel}${spBadge}</p>
      <h1 id="slide-title" tabindex="-1">${h1Html}</h1>
      <p class="intro">${activeSlide.summary}</p>
      ${activeSlide.body}
      <div class="copy-footer">
        ${detBtn}
        <p class="source">${activeSlide.source}</p>
      </div>`;

    if (activeSlide.route) {
      const box = $("route-buttons");
      ROUTE_STEPS.forEach(([title], idx) => {
        box.append(makeBtn(title, { class: "route-step", "aria-pressed": String(idx === state.routeStep) }, () => {
          state.routeStep = idx;
          updateVisual();
        }));
      });
    }

    if (activeSlide.detail) {
      $("detalle").addEventListener("click", () => {
        $("detail-title").textContent = activeSlide.title;
        $("detail-content").innerHTML = activeSlide.detail;
        $("detail-source").textContent = activeSlide.source;
        $("detail-dialog").showModal();
      });
    }
  }

  function renderNotes() {
    if ($("notes-panel").hidden) return;
    const n = activeSlide.notes;
    const who = activeSlide.speaker ? `Disertante ${activeSlide.speaker} · ` : "";
    $("notes-topic").textContent = `${pad2(slideIdx)} · ${who}${activeSlide.title}`;
    const body = $("notes-body");
    body.replaceChildren(...[
      ["Frase de arranque", n.arranque],
      ["Qué señalar", n.senalar],
      ["Posible pregunta", n.pregunta]
    ].map(([dtText, ddText]) => {
      const div = document.createElement("div");
      const dt = document.createElement("dt"); dt.textContent = dtText;
      const dd = document.createElement("dd"); dd.textContent = ddText;
      div.append(dt, dd);
      return div;
    }));
    const det = document.createElement("details");
    const sum = document.createElement("summary"); sum.textContent = "Ver una respuesta posible";
    const p = document.createElement("p"); p.textContent = n.respuesta;
    det.append(sum, p);
    body.lastElementChild.lastElementChild.append(det);
  }

  function toggleNotes(show) {
    $("notes-panel").hidden = !show;
    $("notes-toggle").setAttribute("aria-expanded", String(show));
    renderNotes();
    if (!show) $("notes-toggle").focus({ preventScroll: true });
  }

  function renderToolbar() {
    const bar = $("visual-toolbar");
    bar.replaceChildren();
    const isReading = !!(activeSlide.panel || activeSlide.reading || activeMode === "tooth");
    bar.hidden = isReading;
    if (isReading) return;

    if (["stress", "pinon-stress", "corona-stress"].includes(activeMode)) {
      if (activeMode === "stress") {
        const sel = document.createElement("select");
        sel.id = "stress-part";
        sel.setAttribute("aria-label", "Filtrar pieza en mapa de esfuerzos");
        sel.add(new Option("Reductor completo", "-1"));
        GEO.parts.forEach((p, idx) => sel.add(new Option(p.name, String(idx))));
        sel.value = String(state.partIdx);
        sel.addEventListener("change", () => {
          state.partIdx = Number(sel.value);
          if (viewer) viewer.show(activeSlide, activeMode, state);
        });
        bar.append(sel);
      }
      const leg = document.createElement("div");
      leg.className = "vm-legend";
      const lim = activeMode === "corona-stress" ? 500 : GEO.stressLimit;
      const ticks = lim === 500 ? [0, 165, 330, 500] : [0, 320, 640, 960];
      leg.innerHTML = `<b>Esfuerzo (MPa)</b><div class="vm-scale">
        <div class="vm-gradient" style="background:linear-gradient(to right, ${GEO.palette.join(",")})"></div>
        <div class="vm-ticks">${ticks.map((t) => `<span>${t}</span>`).join("")}</div>
      </div>`;
      const out = document.createElement("output");
      out.id = "stress-point";
      out.setAttribute("aria-live", "polite");
      out.textContent = activeMode === "pinon-stress"
        ? "Piñón Z₁ = 18 · Pico contacto 951,4 MPa · Raíz flexión 188,1 MPa (clic para consultar)"
        : activeMode === "corona-stress"
          ? "Corona Z₂ = 115 · Pico contacto 446,3 MPa · Raíz flexión 169,2 MPa (clic para consultar)"
          : "Hacé clic sobre cualquier pieza del modelo 3D para leer su tensión y verificación";
      bar.append(leg, out);
      return;
    }

    if (activeSlide.parts && activeMode === "assembly") {
      const sel = document.createElement("select");
      sel.id = "stress-part";
      sel.setAttribute("aria-label", "Elegir pieza del conjunto");
      sel.add(new Option("Todas las piezas (10 STL)", "-1"));
      GEO.parts.forEach((p, idx) => sel.add(new Option(p.name, String(idx))));
      sel.value = String(state.partIdx);
      sel.addEventListener("change", () => {
        state.partIdx = Number(sel.value);
        if (state.partIdx < 0) state.isolate = false;
        renderToolbar();
        if (viewer) viewer.show(activeSlide, activeMode, state);
      });
      bar.append(sel);
      if (state.partIdx >= 0) {
        const p = GEO.parts[state.partIdx];
        bar.append(
          makeChip(state.isolate ? "Mostrar conjunto" : "Aislar pieza", p.color, state.isolate, () => {
            state.isolate = !state.isolate;
            renderToolbar();
            if (viewer) viewer.show(activeSlide, activeMode, state);
          }),
          makeContext(`<b>${p.name}</b> · ${p.unitNote}`)
        );
      } else {
        bar.append(makeContext("Hacé clic sobre cualquier pieza en 3D o elegila del listado para inspeccionarla."));
      }
      return;
    }

    if (activeSlide.loads && activeMode === "forces") {
      const sel = document.createElement("select");
      sel.id = "load-select";
      sel.className = "view-chip";
      sel.setAttribute("aria-label", "Elegir vector de carga");
      LOADS.forEach((l) => sel.add(new Option(`${l.id} · ${l.name}`, l.id)));
      sel.addEventListener("change", () => selectLoad(sel.value));
      const info = makeContext("");
      info.className = "context load-info";
      info.id = "load-info";
      bar.append(sel, info);
      selectLoad(state.loadId);
      return;
    }

    if (activeSlide.explodeSlider && activeMode === "covers") {
      const lab = document.createElement("label");
      lab.className = "slider";
      const inp = document.createElement("input");
      inp.type = "range"; inp.min = "0"; inp.max = "100"; inp.value = String(Math.round(state.explode * 100));
      inp.setAttribute("aria-label", "Porcentaje de explosión axial");
      const out = document.createElement("output");
      out.textContent = Math.round(state.explode * 100) + " %";
      inp.addEventListener("input", () => {
        state.explode = Number(inp.value) / 100;
        out.textContent = inp.value + " %";
        if (viewer) {
          viewer.setExplode(state.explode);
          viewer.rebuildAnnotations(activeSlide, activeMode, state);
          viewer.render();
        }
      });
      lab.append("Explosión axial ", inp, out);
      bar.append(lab, makeContext("Tapas porta-retén <b>Ø118 mm</b> · Tapas salida <b>Ø172 mm</b>"));
      return;
    }

    if (activeSlide.animateGears && activeMode !== "explode") {
      const toggle = makeChip(state.playing ? "Pausar giro" : "Animar engrane", "#ffc06a", state.playing, () => {
        state.playing = !state.playing;
        if (viewer) viewer.setSpinning(state.playing);
        renderToolbar();
      });
      bar.append(toggle, makeContext("<b>i = 115 / 18 = 6,389</b> · 10 archivos STL reales de PIEZAS/"));
      return;
    }

    if (activeSlide.route) {
      bar.append(makeContext(`<b>${ROUTE_STEPS[state.routeStep][0]}</b> · Arrastrá para orbitar el ensamble`));
      return;
    }

    if (activeSlide.shaftDiagram || activeSlide.shaftCut) {
      const s = activeSlide.shaftDiagram || activeSlide.shaftCut;
      bar.append(makeContext(s === 1
        ? "<b>Eje piñón (L = 212 mm)</b> · Recorré el diagrama inferior para mover el plano de corte 3D."
        : "<b>Eje de salida (L = 210 mm)</b> · Recorré el diagrama inferior para mover el corte y ver la sección."));
      return;
    }

    bar.append(makeContext("<b>Geometría CAD real</b> · Modelos STL de la carpeta PIEZAS/"));
  }

  function updateCutPanel() {
    const cutNum = activeSlide.shaftCut;
    if (!cutNum) return;
    const critS = cutNum === 1 ? 121 : 102;
    const s = state.cutStation ?? critS;
    const st = cutNum === 1 ? evalShaft1(s) : evalShaft2(s);
    const isCrit = Math.abs(s - critS) < 3;

    $("cut-position").textContent = `x = ${fmt(s, 0)} mm`;
    $("cut-val-1").textContent = `Ø ${st.d} mm`;
    $("cut-val-2").textContent = `${fmt(cutNum === 1 ? st.M : st.Mres, 2)} N·m`;
    $("cut-val-3").textContent = `${fmt(st.T, 1)} N·m`;
    $("cut-calculation").hidden = false;
    $("cut-inputs").textContent = st.zone;
    $("cut-equivalent").textContent = cutNum === 1
      ? (isCrit ? "Hombro SKF 6210 · n = 8,863" : (st.keyway ? "Chaveta 14×9×70 · 38,7 MPa" : "Tramo verificado ASME"))
      : (isCrit ? "Hombro SKF 6216 · n = 12,782" : (st.keyway ? `Chaveta ${st.keySpec} · ${st.d === 95 ? "167,4" : "181,9"} MPa` : "n = 21,405 en cubo Ø95"));
    $("cut-reset").setAttribute("aria-pressed", String(isCrit));
    drawShaftSection($("section-canvas"), cutNum, st);
  }

  function renderChartRegion() {
    const shaftNum = activeSlide.shaftDiagram || activeSlide.shaftCut;
    const reg = $("chart-region");
    reg.hidden = !shaftNum;
    if (!shaftNum) { chartBounds = null; return; }

    const opts = shaftNum === 1
      ? [["shear", "Cortante V"], ["moment", "Flexión M"], ["torque", "Torsor T"]]
      : [["moment", "Flector M"], ["my", "Plano Y–Z"], ["mx", "Plano X–Y"], ["torque", "Torsor T"]];

    if (!opts.some(([k]) => k === state.chartVar)) state.chartVar = "moment";
    $("chart-options").replaceChildren(...opts.map(([k, lbl]) =>
      makeBtn(lbl, { "aria-pressed": String(state.chartVar === k) }, () => {
        state.chartVar = k;
        renderChartRegion();
      })
    ));

    const titles = {
      shear: "Cortante V (kN)",
      moment: shaftNum === 1 ? "Flector M (N·m)" : "Flector Ma (N·m)",
      my: "Plano Y–Z (N·m)",
      mx: "Plano X–Y (N·m)",
      torque: "Torsor T (N·m)"
    };
    $("chart-title").textContent = `${titles[state.chartVar]} · ${shaftNum === 1 ? "Eje entrada" : "Eje salida"}`;
    drawShaftChart();
  }

  function drawShaftChart() {
    const shaftNum = activeSlide.shaftDiagram || activeSlide.shaftCut;
    if (!shaftNum) return;
    const canvas = $("chart");
    const s = setupCanvas(canvas);
    if (!s) return;
    const { ctx, w, h } = s;

    const L = shaftNum === 1 ? 212 : 210;
    const evalFn = shaftNum === 1 ? evalShaft1 : evalShaft2;
    const getVal = (st) => {
      if (state.chartVar === "shear") return st.V;
      if (state.chartVar === "torque") return st.T;
      if (state.chartVar === "my") return st.My;
      if (state.chartVar === "mx") return st.Mx;
      return shaftNum === 1 ? st.M : st.Mres;
    };
    const unit = state.chartVar === "shear" ? "kN" : "N·m";

    const xs = new Set();
    for (let x = 0; x <= L; x += 1) xs.add(x);
    (shaftNum === 1 ? [91.5, 123.5, 145.54, 153.5, 183.5, 189.5] : [15, 35, 65, 115]).forEach((x) => xs.add(x));
    const pts = [...xs].sort((a, b) => a - b).map((x) => [x, getVal(evalFn(x))]);
    const vals = pts.map((p) => p[1]);
    const vmax = Math.max(Math.max(...vals), -Math.min(...vals), 1);
    const hasNeg = Math.min(...vals) < -0.01;
    const yMin = hasNeg ? -vmax * 1.15 : 0;
    const yMax = vmax * 1.15;

    const padL = 52, padR = 18, padT = 10, padB = 24;
    const sx = (x) => padL + (x / L) * (w - padL - padR);
    const sy = (v) => padT + ((yMax - v) / (yMax - yMin)) * (h - padT - padB);
    chartBounds = { left: padL, right: w - padR, x0: 0, x1: L };

    // Grid lines
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textBaseline = "middle"; ctx.textAlign = "right";
    const ticks = hasNeg ? [-vmax, 0, vmax] : [0, vmax / 2, vmax];
    ticks.forEach((v) => {
      strokeLine(ctx, [[padL, sy(v)], [w - padR, sy(v)]], Math.abs(v) < 0.01 ? "#617486" : "#2b3b4a", 1);
      ctx.fillStyle = "#aab9c7";
      ctx.fillText(fmt(v, vmax < 20 ? 1 : 0), padL - 8, sy(v));
    });

    // Support markers
    const marks = shaftNum === 1
      ? [[91.5, "A"], [153.5, "Piñón"], [189.5, "B"]]
      : [[15, "A"], [65, "Corona"], [115, "B"]];
    ctx.textAlign = "left";
    marks.forEach(([mx, lbl]) => {
      strokeLine(ctx, [[sx(mx), padT], [sx(mx), h - padB]], "#5b6e80", 1, [3, 4]);
      ctx.fillStyle = "#aab9c7";
      ctx.fillText(lbl, sx(mx) + 4, padT + 7);
    });

    // Curve
    ctx.strokeStyle = shaftNum === 1 ? "#59d9b7" : "#a0b8e8";
    ctx.lineWidth = 2.1;
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach(([x, v], idx) => (idx ? ctx.lineTo(sx(x), sy(v)) : ctx.moveTo(sx(x), sy(v))));
    ctx.stroke();

    // Axis captions
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#aab9c7";
    ctx.textAlign = "left"; ctx.fillText("0 mm", padL, h - 5);
    ctx.textAlign = "right"; ctx.fillText(`${L} mm`, w - padR, h - 5);
    ctx.textAlign = "center"; ctx.fillText("Posición axial x (mm)", (padL + w - padR) / 2, h - 5);

    const curS = state.cutStation;
    if (curS === null) {
      $("chart-point").textContent = `|máx.| ${fmt(vmax, vmax < 20 ? 2 : 1)} ${unit}`;
      if (viewer) viewer.setCut(null, null);
    } else {
      const st = evalFn(curS);
      const val = getVal(st);
      const cx = sx(curS), cy = sy(val);
      strokeLine(ctx, [[cx, padT], [cx, h - padB]], "#ffc06a", 1.2);
      ctx.fillStyle = "#f7e6c8";
      ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
      $("chart-point").textContent = `x = ${fmt(curS, 0)} mm · ${fmt(val, 2)} ${unit}`;
      if (viewer) viewer.setCut(shaftNum, st.yLocal);
    }
    updateCutPanel();
  }

  function updateVisual() {
    if (boardCleanup) { boardCleanup(); boardCleanup = null; }
    const board = $("reading-board");
    const isReading = !!(activeSlide.panel || activeSlide.reading || activeMode === "tooth");

    $("scene-frame").hidden = isReading;
    board.hidden = !isReading;
    $("scene-frame").classList.toggle("with-cut", !!activeSlide.shaftCut && !isReading);
    $("cut-panel").hidden = !activeSlide.shaftCut || isReading;

    // Header title and segmented view buttons
    $("visual-title").textContent = activeSlide.visual;
    const opts = $("view-options");
    opts.hidden = !activeSlide.views || !activeSlide.views.length;
    opts.replaceChildren(...(activeSlide.views || []).map(([m, label]) =>
      makeBtn(label, { "aria-pressed": String(m === activeMode) }, () => {
        activeMode = m;
        updateVisual();
      })
    ));

    if (activeSlide.route) {
      $("route-caption").textContent = ROUTE_STEPS[state.routeStep][1];
      Array.from($("route-buttons").children).forEach((b, i) => b.setAttribute("aria-pressed", String(i === state.routeStep)));
    }

    renderToolbar();

    if (isReading) {
      if (viewer) viewer.setSpinning(false);
      boardCleanup = renderReadingBoard(board, activeMode === "tooth" ? "tooth" : (activeSlide.panel || activeSlide.reading), state);
    } else {
      initViewer();
      if (viewer) viewer.show(activeSlide, activeMode, state);
    }

    renderChartRegion();
  }

  function goTo(idx, focusTitle = false) {
    if (idx < 0 || idx >= SLIDES.length) return;
    slideIdx = idx;
    activeSlide = SLIDES[slideIdx];
    activeMode = activeSlide.mode;
    state.partIdx = -1;
    state.isolate = false;
    state.routeStep = 0;
    state.chartVar = "moment";
    state.cutStation = activeSlide.shaftCut ? (activeSlide.shaftCut === 1 ? 121 : 102) : null;

    const hash = "#" + activeSlide.id;
    if (location.hash !== hash) history.replaceState(null, "", hash);

    renderCopy();
    updateVisual();
    renderTrailAndIndex();
    renderNotes();

    if (focusTitle) $("slide-title").focus({ preventScroll: true });
    if (window.innerWidth <= 690) window.scrollTo(0, 0);
  }

  // ==================== EVENT LISTENERS ====================
  function onChartPointer(e) {
    if (!chartBounds) return;
    const rect = $("chart").getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (e.clientX - rect.left - chartBounds.left) / (chartBounds.right - chartBounds.left)));
    state.cutStation = Math.round(chartBounds.x0 + (chartBounds.x1 - chartBounds.x0) * t);
    drawShaftChart();
  }
  $("chart").addEventListener("pointermove", onChartPointer);
  $("chart").addEventListener("pointerdown", onChartPointer);
  $("chart").addEventListener("pointerleave", () => {
    if (!activeSlide?.shaftCut) { state.cutStation = null; drawShaftChart(); }
  });
  $("chart").addEventListener("keydown", (e) => {
    if (!chartBounds || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const step = (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 10 : 2);
    const cur = state.cutStation ?? Math.round((chartBounds.x0 + chartBounds.x1) / 2);
    state.cutStation = Math.max(chartBounds.x0, Math.min(chartBounds.x1, cur + step));
    drawShaftChart();
  });
  $("cut-reset").addEventListener("click", () => {
    if (!activeSlide?.shaftCut) return;
    state.cutStation = activeSlide.shaftCut === 1 ? 121 : 102;
    drawShaftChart();
  });

  new ResizeObserver(() => drawShaftChart()).observe($("chart-region"));
  new ResizeObserver(() => updateCutPanel()).observe($("section-canvas"));

  async function toggleFullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen();
  }

  $("anterior").addEventListener("click", () => goTo(slideIdx - 1));
  $("siguiente").addEventListener("click", () => goTo(slideIdx + 1));
  $("inicio").addEventListener("click", () => goTo(0));
  $("notes-toggle").addEventListener("click", () => toggleNotes($("notes-panel").hidden));
  $("notes-close").addEventListener("click", () => toggleNotes(false));
  $("indice").addEventListener("click", () => $("index-dialog").showModal());
  $("fullscreen").addEventListener("click", () => toggleFullscreen().catch(console.warn));
  document.addEventListener("fullscreenchange", () => {
    const fs = !!document.fullscreenElement;
    $("fullscreen").setAttribute("aria-pressed", String(fs));
    $("fullscreen").lastElementChild.textContent = fs ? "Salir de pantalla completa" : "Pantalla completa";
  });

  const camActions = {
    "orbit-left": (v) => v.orbit(0.25, 0),
    "orbit-right": (v) => v.orbit(-0.25, 0),
    "zoom-in": (v) => v.changeZoom(1.18),
    "zoom-out": (v) => v.changeZoom(1 / 1.18),
    "reset": (v) => v.resetCamera()
  };
  for (const [id, fn] of Object.entries(camActions)) {
    $(id).addEventListener("click", () => { if (viewer) fn(viewer); });
  }

  [$("index-dialog"), $("detail-dialog")].forEach((dlg) => {
    dlg.addEventListener("click", (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest("input, select, textarea, dialog[open]")) return;
    if ($("index-dialog").open || $("detail-dialog").open) return;
    if (["ArrowRight", "PageDown", "ArrowLeft", "PageUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      if (e.key === "Home") goTo(0);
      else if (e.key === "End") goTo(SLIDES.length - 1);
      else goTo(slideIdx + (["ArrowRight", "PageDown"].includes(e.key) ? 1 : -1));
    } else if (e.key.toLowerCase() === "f") {
      toggleFullscreen().catch(console.warn);
    } else if (e.key.toLowerCase() === "n") {
      toggleNotes($("notes-panel").hidden);
    } else if (e.key === "Escape" && !$("notes-panel").hidden) {
      toggleNotes(false);
    }
  });

  window.addEventListener("hashchange", () => {
    const i = findSlideByHash(location.hash);
    if (i !== -1 && i !== slideIdx) goTo(i);
  });

  // Boot!
  const initialIdx = Math.max(0, findSlideByHash(location.hash));
  goTo(initialIdx);
})();
