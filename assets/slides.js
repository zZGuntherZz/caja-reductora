(function () {
  const M = (inner) => `<math xmlns="http://www.w3.org/1998/Math/MathML">${inner}</math>`;
  const frac = (a, b) => `<mfrac><mrow>${a}</mrow><mrow>${b}</mrow></mfrac>`;
  const sup = (a, b) => `<msup><mrow>${a}</mrow><mrow>${b}</mrow></msup>`;
  const sub = (a, b) => `<msub><mrow>${a}</mrow><mrow>${b}</mrow></msub>`;
  const sqrt = (a) => `<msqrt><mrow>${a}</mrow></msqrt>`;
  const mi = (t) => `<mi>${t}</mi>`;
  const mn = (t) => `<mn>${t}</mn>`;
  const mo = (t) => `<mo>${t}</mo>`;
  const mtxt = (t) => `<mtext>${t.replace(/^ /, "\u00A0").replace(/ $/, "\u00A0")}</mtext>`;

  const eqBlock = (items) =>
    `<dl class="equations">${items.map(([label, expr, out]) =>
      `<div><dt>${label}</dt><dd>${expr}${out ? `<output>${out}</output>` : ""}</dd></div>`
    ).join("")}</dl>`;

  const metrics = (items) =>
    `<div class="metrics">${items.map(([val, unit, desc]) =>
      `<div class="metric"><div><strong>${val}</strong>${unit ? `<span>${unit}</span>` : ""}</div><small>${desc}</small></div>`
    ).join("")}</div>`;

  const techList = (items) =>
    `<ul class="technical-list">${items.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join("")}</ul>`;

  const tableHtml = (headers, rows) =>
    `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${
      rows.map(r => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join("")}</tr>`).join("")
    }</tbody></table></div>`;

  const GROUPS = [
    { start: "inicio", name: "Inicio" },
    { start: "cadena-cinematica", name: "Disertante 1" },
    { start: "agma-factores-pinon", name: "Disertante 2" },
    { start: "agma-factores-corona", name: "Disertante 3" },
    { start: "cargas-eje-pinon", name: "Disertante 4" },
    { start: "cargas-eje-corona", name: "Disertante 5" },
    { start: "carcasa-geometria", name: "Disertante 6" },
    { start: "cierre", name: "Cierre" }
  ];

  const ROUTE_STEPS = [
    ["1 · Árbol de entrada", "La polea acciona el eje piñón (AISI 4340 QT, 614,58 rpm) con un par de 347,6 N·m. El piñón recto de 18 dientes aplica la fuerza tangencial Ft = 9,681 kN."],
    ["2 · Engrane y eje de salida", "La corona de 115 dientes multiplica el par por i = 6,389 hasta 2.783,4 N·m a 96,20 rpm y lo transfiere al eje de salida (AISI 4140) mediante la chaveta DIN 6885-1A."],
    ["3 · Rodamientos y carcasa", "Los rodamientos SKF 6210 (Ø50) y SKF 6216 (Ø80) descargan las reacciones radiales sobre la carcasa partida, garantizando la distancia entre centros a = 332,5 mm."],
    ["4 · Tapas y sellado", "Las cuatro tapas (dos porta-retén de Ø118 mm en entrada y dos de Ø172 mm en salida) fijan axialmente los rodamientos y alojan el retén DIN 3760 48×72×8."]
  ];

  const LOADS = [
    { id: "Ft", name: "Fuerza tangencial común", group: "main", value: "9,681", unit: "kN", kgf: "987,21 kgf",
      where: "Punto primitivo de engrane (r₁ = 45 mm, r₂ = 287,5 mm), dirección vertical tangente.",
      how: "Acción del piñón y reacción igual y opuesta sobre la corona: Ft = Mt / (dp / 2)." },
    { id: "Fr", name: "Fuerza radial de separación", group: "aux", value: "3,524", unit: "kN", kgf: "359,31 kgf",
      where: "Línea de centros entre ejes, separando el piñón y la corona (ángulo de presión α = 20°).",
      how: "Proyección radial de la fuerza normal en el diente: Fr = Ft · tan(20°) = 3.523,7 N." },
    { id: "Pc", name: "Peso propio de la corona", group: "gravity", value: "1,200", unit: "kN", kgf: "122,31 kg",
      where: "Centro de gravedad de la corona (dp = 575 mm, b = 60 mm, acero ρ = 7.850 kg/m³).",
      how: "En el sentido de giro más desfavorable se suma a Ft: Fy = 9.681,2 + 1.199,8 = 10.881 N." },
    { id: "Mt1", name: "Par torsor en piñón", group: "equipment", value: "435,6", unit: "N·m", kgf: "44,42 kgf·m",
      where: "Tramo desde polea de entrada hasta el piñón (en cálculo de eje: 347,6 N·m / 35,45 kgf·m).",
      how: "Mt = P_red / ω_entrada = 28,038 kW / 64,359 rad/s (37,6 hp a 614,58 rpm)." },
    { id: "Mt2", name: "Par torsor en corona", group: "wheel", value: "2.783,4", unit: "N·m", kgf: "283,82 kgf·m",
      where: "Desde la corona hacia el acople Gummi tipo A (Ø85 mm) en la salida del reductor.",
      how: "Mt₂ = Ft · (dp₂ / 2) = 9.681,2 N × 0,2875 m = 2.783,35 N·m (multiplicación ×6,389)." }
  ];

  const SLIDES = [
    // ==================== 01 · PORTADA ====================
    {
      id: "inicio",
      short: "Inicio",
      speaker: null,
      label: "ELEMENTOS DE MÁQUINAS · TPI N°2 · AÑO 2026",
      title: "Caja reductora de engranajes rectos",
      coverTitle: 'Diseño de <span class="title-accent">caja reductora</span>',
      summary: "Cálculo, verificación ANSI/AGMA y ASME, y modelado CAD 3D de un reductor de engranajes rectos de una etapa para 37,6 hp y relación 6,389.",
      body: metrics([
        ["37,6", "hp", "Potencia efectiva a la entrada del reductor"],
        ["6,389", "i", "Relación real Z₂/Z₁ = 115 / 18 dientes"]
      ]) + `<p class="callout"><b>6 Disertantes · 26 diapositivas · 10 modelos STL reales</b> — Cinemática, Piñón y Corona AGMA, Árboles ASME, Carcasa y Ensamble.</p>`,
      source: "Informes técnicos · Electromecánica · 2026",
      visual: "Conjunto 3D del reductor · 10 piezas CAD",
      mode: "assembly",
      views: [["assembly", "Conjunto"], ["open", "Carcasa abierta"], ["internal", "Tren interno"]],
      animateGears: true,
      detailLabel: "Distribución por disertante",
      detail: `<p>La exposición se organiza en <b>26 diapositivas</b>: portada inicial, 6 bloques equitativos de 4 diapositivas por disertante y cierre integral.</p>` +
        tableHtml(["Bloque", "Diapositivas", "Alcance técnico"], [
          ["Inicio", "01", "Presentación del conjunto 3D y parámetros generales"],
          ["Disertante 1", "02 – 05", "Cadena cinemática, Z₁/Z₂, módulo m = 5 mm y fuerzas de engrane"],
          ["Disertante 2", "06 – 09", "Factores AGMA, flexión, picado y material del piñón (Z₁ = 18)"],
          ["Disertante 3", "10 – 13", "Factores AGMA, flexión, picado y seguridad de la corona (Z₂ = 115)"],
          ["Disertante 4", "14 – 17", "Árbol de entrada (eje piñón): DCL, fatiga, rigidez, SKF 6210 y chaveta"],
          ["Disertante 5", "18 – 21", "Árbol de salida (eje corona): cargas biaxiales, torsión, SKF 6216 y chavetas"],
          ["Disertante 6", "22 – 25", "Carcasa partida, 4 tapas, secuencia de montaje y mapa global de tensiones"],
          ["Cierre", "26", "Síntesis final y validación integral del diseño"]
        ]),
      notes: {
        arranque: "Presentamos el cálculo integral y el ensamble 3D de nuestra caja reductora de engranajes rectos, dividida en seis bloques técnicos.",
        senalar: "Alterná entre Conjunto, Carcasa abierta y Tren interno para mostrar los 10 modelos STL reales engranando a la relación 18:115.",
        pregunta: "¿Por qué se eligió una sola etapa de engranajes rectos?",
        respuesta: "Porque la reducción previa por correas (i = 2,4) dejó una relación de 6,336 para la caja, alcanzable en una etapa recta con Z₁ = 18 y Z₂ = 115 sin interferencia."
      }
    },

    // ==================== DISERTANTE 1 (02–05) ====================
    {
      id: "cadena-cinematica",
      short: "Cadena",
      speaker: 1,
      label: "DISERTANTE 1 · CINEMÁTICA Y REQUERIMIENTOS",
      title: "Cadena cinemática de la transmisión",
      summary: "El motor trifásico de 40 hp a 1.475 rpm acciona una etapa de correas (i = 2,4; η = 0,94) antes de ingresar a la caja reductora.",
      body: eqBlock([
        ["Potencia efectiva al reductor · η = 0,94", M(`${sub(mi("P"), mtxt("red"))}${mo("=")}${mn("0,94")}${mo("⋅")}${mn("40")}${mtxt(" hp")}${mo("=")}${mn("37,6")}${mtxt(" hp")}${mo("=")}${mn("28,038")}${mtxt(" kW")}`)],
        ["Régimen de entrada al reductor · i_correa = 2,4", M(`${sub(mi("n"), mtxt("ent"))}${mo("=")}${frac(mn("1475"), mn("2,4"))}${mo("=")}${mn("614,583")}${mtxt(" rpm")}`)]
      ]) + metrics([
        ["30", "hp", "Potencia requerida a la salida útil"],
        ["97", "rpm", "Velocidad objetivo de salida"]
      ]),
      source: "ENGRANAJE PIÑON.md y ENGRANAJE CORONA.md · pág. 1",
      visual: "Flujo de potencia y velocidades · Motor a salida",
      mode: "chain",
      panel: "chain",
      views: [],
      detail: `<p>La transmisión parte del integrador de cadena cinemática con un motor eléctrico trifásico de <b>40 hp (29,828 kW)</b> a <b>1.475 rpm</b>.</p>
        <div class="formula">P_red = P_motor · η_correa = 40 hp × 0,94 = 37,6 hp (28,038 kW)</div>
        <p>La transmisión primaria por correas reduce la velocidad en un factor <b>i_correa = 2,4</b>, entregando <b>614,583 rpm</b> en el eje de entrada del reductor. La caja debe llevar ese giro hasta aproximadamente <b>97 rpm</b> entregando al menos <b>30 hp</b> útiles a la máquina impulsada (cinta transportadora con impactos ligeros).</p>`,
      notes: {
        arranque: "Arrancamos por los datos de partida heredados de la cadena cinemática: potencia del motor, rendimiento de correas y velocidades.",
        senalar: "Seguí el esquema de izquierda a derecha: de 40 hp y 1.475 rpm bajamos a 37,6 hp y 614,58 rpm en la entrada del reductor, para salir a 96,20 rpm.",
        pregunta: "¿Por qué el reductor se calcula con 37,6 hp si la salida requiere 30 hp?",
        respuesta: "Porque el motor seleccionado comercialmente es de 40 hp y, tras descontar el 6 % de pérdidas en correas, el tren de engranajes puede recibir hasta 37,6 hp; dimensionar con esa potencia garantiza margen frente a la carga."
      }
    },
    {
      id: "relacion-dientes",
      short: "Dientes",
      speaker: 1,
      label: "DISERTANTE 1 · RELACIÓN DE TRANSMISIÓN",
      title: "Selección de Z₁ = 18 y Z₂ = 115",
      summary: "Con ángulo de presión α = 20°, adoptamos Z₁ = 18 para evitar interferencia y Z₂ = 115 (impar) para desgaste uniforme, con solo −0,83 % de desvío.",
      body: eqBlock([
        ["Relación teórica y cálculo de Z₂", M(`${sub(mi("i"), mtxt("teór"))}${mo("=")}${frac(mn("614,583"), mn("97"))}${mo("=")}${mn("6,336")}${mo("⇒")}${sub(mi("Z"), mn("2"))}${mo("=")}${mn("114,05")}`)],
        ["Relación real y velocidad de salida adoptada", M(`${sub(mi("i"), mtxt("real"))}${mo("=")}${frac(mn("115"), mn("18"))}${mo("=")}${mn("6,389")}${mo("⇒")}${sub(mi("n"), mtxt("sal"))}${mo("=")}${mn("96,196")}${mtxt(" rpm")}`)]
      ]) + `<p class="callout">Elegir <b>18 dientes (par)</b> y <b>115 dientes (impar)</b> hace que cada diente del piñón engrane con todos los dientes de la corona (MCD = 1), evitando desgaste localizado.</p>`,
      source: "ENGRANAJE PIÑON.md págs. 1–2 · ENGRANAJE CORONA.md págs. 3–4",
      visual: "Simulador de engrane · Z₁, Z₂ e interferencia",
      mode: "gear-ratio",
      reading: "gear-ratio",
      views: [],
      detail: `<p>Según la tabla 8-4 de Norton (pág. 587) para dientes completos con ángulo de presión <b>α = 20°</b>, el número mínimo recomendado en el piñón para evitar interferencia (socavación) es <b>17 a 18 dientes</b>. Adoptamos <b>Z₁ = 18</b>.</p>
        <div class="formula">Z₂ = i_teór · Z₁ = 6,336 × 18 = 114,046 → adoptamos Z₂ = 115</div>
        <div class="formula">Error = (n_sal,real − n_sal) / n_sal = (96,196 − 97) / 97 = −0,829 % (&lt; 1 %, verifica)</div>
        <p>Si hubiésemos elegido Z₂ = 114, tanto 18 como 114 son divisibles por 6, repitiendo siempre los mismos pares de dientes en contacto. Con 18 y 115 son coprimos.</p>`,
      notes: {
        arranque: "Definimos el par de dientes equilibrando tres criterios: evitar socavación en el piñón, repartir el desgaste y mantener el error de velocidad debajo del 1 %.",
        senalar: "Mové el deslizador de Z₁ por debajo de 18 para mostrar la alerta de interferencia, y volvé a Z₁ = 18 para ver el error de −0,83 %.",
        pregunta: "¿Qué ventaja tiene Z₂ = 115 frente a Z₂ = 114?",
        respuesta: "18 y 115 son coprimos (diente cazador), por lo que cada diente del piñón contacta rotativamente con los 115 dientes de la corona en lugar de repetir siempre los mismos seis."
      }
    },
    {
      id: "geometria-modulo",
      short: "Módulo",
      speaker: 1,
      label: "DISERTANTE 1 · GEOMETRÍA DEL DENTADO",
      title: "Módulo m = 5 mm y dimensiones",
      summary: "A partir del módulo comercial m = 5 mm y ancho b = 60 mm (12·m) quedan fijados los diámetros primitivos y la distancia entre centros exacta de 332,5 mm.",
      body: eqBlock([
        ["Diámetros primitivos · dp = Z · m", M(`${sub(mi("d"), mtxt("p1"))}${mo("=")}${mn("90")}${mtxt(" mm")}${mo(", ")} ${sub(mi("d"), mtxt("p2"))}${mo("=")}${mn("575")}${mtxt(" mm")}`)],
        ["Distancia entre ejes y paso circular", M(`${mi("a")}${mo("=")}${frac(`${mn("90")}${mo("+")}${mn("575")}`, mn("2"))}${mo("=")}${mn("332,5")}${mtxt(" mm")}${mo(" · ")}${mi("p")}${mo("=")}${mi("π")}${mi("m")}${mo("=")}${mn("15,71")}${mtxt(" mm")}`)]
      ]) + metrics([
        ["60", "mm", "Ancho de cara b = 12·m (8m < b < 12,5m)"],
        ["11,25", "mm", "Altura total ht = a (5) + b (6,25) mm"]
      ]),
      source: "ENGRANAJE PIÑON.md págs. 3, 8, 12 · ENGRANAJE CORONA.md págs. 4, 12, 18",
      visual: "Par de engrane 3D · Piñón Ø90 y Corona Ø575",
      mode: "gears",
      views: [["gears", "Par de engrane"], ["tooth", "Perfil del diente"], ["open", "En carcasa"]],
      animateGears: true,
      detail: `<p>De la tabla 13-2 de Shigley (9na ed., pág. 670) y primera iteración en Inventor se adopta <b>m = 5 mm</b> (paso diametral <b>P = 0,2 mm⁻¹</b>, paso circular <b>p = π·m = 15,708 mm</b>).</p>` +
        tableHtml(["Parámetro geométrico", "Fórmula", "Valor adoptado"], [
          ["Diámetro primitivo piñón (dp₁)", "Z₁ · m", "90,00 mm"],
          ["Diámetro primitivo corona (dp₂)", "Z₂ · m", "575,00 mm"],
          ["Distancia entre centros (a)", "(dp₁ + dp₂) / 2", "332,50 mm"],
          ["Ancho de cara (b)", "12 · m (Faires: 8m a 12,5m)", "60,00 mm (2,362 in)"],
          ["Cabeza (a_d) / Raíz (b_d)", "1·m / 1,25·m", "5,00 mm / 6,25 mm"],
          ["Profundidad total (ht)", "a_d + b_d", "11,25 mm"],
          ["Espesor mínimo de aro (tR)", "mB · ht (mB = 1,2 → KB = 1)", "13,50 mm"]
        ]),
      notes: {
        arranque: "Con los números de dientes definidos, el módulo m = 5 mm determina el tamaño real del tren de engranajes y la geometría de la carcasa.",
        senalar: "Mostrá los pines 3D con dp₁ = 90 mm, dp₂ = 575 mm y a = 332,5 mm; luego pasá a la pestaña Perfil del diente para detallar cabeza, raíz y espesor de aro.",
        pregunta: "¿Por qué se adoptó un ancho de 60 mm si la corona verificaba con 40 mm?",
        respuesta: "Faires recomienda entre 8·m (40 mm) y 12,5·m (62,5 mm). Aunque la corona verificaba con 40 mm, el piñón está mucho más solicitado por contacto y requirió llevar el ancho a 60 mm."
      }
    },
    {
      id: "dinamica-cargas",
      short: "Dinámica",
      speaker: 1,
      label: "DISERTANTE 1 · DINÁMICA Y FUERZAS DE ENGRANE",
      title: "Velocidad tangencial, torques y cargas",
      summary: "Por ley de engrane ambos engranajes comparten velocidad tangencial (2,896 m/s) y fuerza tangencial (9,681 kN), mientras el torque se multiplica por 6,389.",
      body: `<div class="load-card" id="load-card"></div>` +
        `<p class="callout">Seleccioná cualquier vector en el modelo 3D o en la barra inferior para inspeccionar su origen y magnitud.</p>`,
      source: "ENGRANAJE PIÑON.md págs. 4–5 · EJE CORONA.md págs. 1–2",
      visual: "Vectores de fuerza y par en el punto de engrane",
      mode: "forces",
      views: [["forces", "Vectores 3D"], ["gears", "Par aislado"]],
      loads: true,
      detail: `<p>La ley de engrane exige igualdad de velocidades tangenciales en el círculo primitivo:</p>
        <div class="formula">v_t = (dp₁ / 2) · ω₁ = (dp₂ / 2) · ω₂ = 2,896 m/s (570,11 ft/min)</div>
        <p>Las fuerzas de contacto cumplen acción y reacción entre piñón y corona:</p>` +
        tableHtml(["Magnitud", "Expresión", "Valor"], [
          ["Par en piñón (cálculo engranaje)", "P_red / ω₁", "44,424 kgf·m (435,65 N·m)"],
          ["Par en corona (salida)", "P_red / ω₂", "283,823 kgf·m (2.783,35 N·m)"],
          ["Fuerza tangencial común Ft", "Mt / (dp / 2)", "987,21 kgf (9,681 kN)"],
          ["Fuerza radial Fr", "Ft · tan(20°)", "359,31 kgf (3,524 kN)"],
          ["Peso de la corona Pc", "ρ · (π·dp₂²/4 · b) · g", "122,31 kg (1,200 kN)"]
        ]),
      notes: {
        arranque: "Cerramos el bloque de cinemática pasando de potencia y revoluciones a las fuerzas que luego usarán los cálculos AGMA y los árboles.",
        senalar: "Hacé clic en Ft, Fr y Mt₂ en la vista 3D o en el desplegable para mostrar la acción vertical de 9,681 kN y la separación radial de 3,524 kN.",
        pregunta: "¿Por qué la fuerza tangencial es igual en el piñón y en la corona si sus torques son tan distintos?",
        respuesta: "Por tercera ley de Newton: el diente del piñón empuja al de la corona con 9,681 kN y recibe la misma reacción. El torque en la corona es 6,389 veces mayor porque su brazo de palanca (287,5 mm) es 6,389 veces mayor que el del piñón (45 mm)."
      }
    },

    // ==================== DISERTANTE 2 (06–09) ====================
    {
      id: "agma-factores-pinon",
      short: "Fact. AGMA",
      speaker: 2,
      label: "DISERTANTE 2 · PIÑÓN RECTO (Z₁ = 18)",
      title: "Factores ANSI/AGMA del piñón",
      summary: "Aplicamos la norma ANSI/AGMA 2001-C95 para calidad comercial Qv = 7, confiabilidad 99 % y vida infinita (10¹⁰ ciclos) sobre una cinta transportadora.",
      body: eqBlock([
        ["Factor dinámico Kv · v_t = 2,896 m/s, Qv = 7", M(`${sub(mi("K"), mi("v"))}${mo("=")}${sup(`<mo>(</mo>${frac(`${mi("A")}${mo("+")}${sqrt(`${mn("200")}${sub(mi("v"), mi("t"))}`)}`, mi("A"))}<mo>)</mo>`, mi("B"))}${mo("=")}${mn("1,259")}`)],
        ["Distribución de carga Km (unidad cerrada)", M(`${sub(mi("K"), mi("m"))}${mo("=")}${mn("1")}${mo("+")}${mn("1")}${mo("(")}${mn("0,059")}${mo("⋅")}${mn("1")}${mo("+")}${mn("0,164")}${mo("⋅")}${mn("1")}${mo(")")}${mo("=")}${mn("1,222")}`)]
      ]) + techList([
        ["Geometría del diente (Z₁ = 18)", "Lewis Ky = 0,309 · AGMA J = 0,33 · Picado ZI = 0,139."],
        ["Servicio y confiabilidad", "Ko = 1,25 (impacto ligero), Kt = 1 (<120 °C), Kr = 1 (99 %), Ks = 1, KB = 1."]
      ]),
      source: "ENGRANAJE PIÑON.md · págs. 5–16 (Shigley 9na ed.)",
      visual: "Simulador interactivo de calidad Qv y factores AGMA",
      mode: "agma-pinon",
      reading: "agma-pinon",
      views: [],
      detail: `<p>Los coeficientes de corrección se determinaron siguiendo Shigley 9na ed. (cap. 14) y ANSI/AGMA 2001-C95:</p>` +
        tableHtml(["Factor", "Símbolo", "Valor Piñón", "Criterio / Tabla Shigley"], [
          ["Sobrecarga", "Ko", "1,25", "Motor eléctrico + cinta transportadora (impacto ligero)"],
          ["Dinámico (Qv = 7)", "Kv", "1,259", "B = 0,731; A = 65,064; vt = 2,896 m/s"],
          ["Tamaño", "Ks", "1,00", "Para m ≤ 5 mm AGMA permite adoptar Ks = 1"],
          ["Distribución carga", "Km", "1,222", "Piñón centrado (Cpm = 1), caja cerrada (Cma = 0,164), Cpf = 0,059"],
          ["Espesor de aro", "KB", "1,00", "Relación mB = tR / ht = 13,5 / 11,25 = 1,2"],
          ["Geométrico flexión", "J (Kj)", "0,33", "Fig. 14-6 · Z₁ = 18, Z₂ = 115, α = 20°"],
          ["Geométrico picado", "ZI (I)", "0,139", "Ec. 14-23 · cos(20°)sin(20°)/(2·1) · mG/(mG+1)"],
          ["Ciclos (10¹⁰)", "YN / ZN", "0,900 / 0,853", "Fig. 14-14 y 14-15 · vida infinita en piñón"]
        ]),
      notes: {
        arranque: "Pasamos al dimensionamiento del piñón según ANSI/AGMA, reuniendo los factores que corrigen la carga nominal por dinámica, montaje y geometría.",
        senalar: "Deslizá el control de calidad Qv de 7 a 8 o a 5 para mostrar en vivo cómo el acabado del dentado modifica el factor dinámico Kv.",
        pregunta: "¿Por qué el piñón tiene Cpm = 1 y la corona Cpm = 1,1 en el cálculo del piñón?",
        respuesta: "Porque el piñón se ubica centrado entre sus dos rodamientos (S₁/S < 0,175 → Cpm = 1), reduciendo el desalineamiento por deflexión del árbol."
      }
    },
    {
      id: "flexion-pinon",
      short: "Flexión Z₁",
      speaker: 2,
      label: "DISERTANTE 2 · FLEXIÓN EN RAÍZ DEL DIENTE",
      title: "Verificación a flexión del piñón",
      summary: "El esfuerzo flector en la raíz del diente resulta 1.918,0 kgf/cm² (188,1 MPa), holgadamente debajo del admisible de 2.899,8 kgf/cm² (284,4 MPa).",
      body: eqBlock([
        ["Esfuerzo flector AGMA · Ec. 14-15", M(`${sub(mi("σ"), mtxt("f1"))}${mo("=")}${sub(mi("F"), mi("t"))}${mi("K")}${sub("", mi("o"))}${sub(mi("K"), mi("v"))}${sub(mi("K"), mi("s"))}${frac(mn("1"), `${mi("b")}${mo("⋅")}${mi("m")}`)}${frac(`${sub(mi("K"), mi("m"))}${sub(mi("K"), mi("B"))}`, mi("J"))}${mo("=")}${mn("1.918,0")}${mtxt(" kgf/cm²")}`)],
        ["Tensión admisible a flexión · St = 55.000 psi, SF = 1,2", M(`${sub(mi("σ"), mtxt("f,perm"))}${mo("=")}${frac(`${sub(mi("S"), mi("t"))}${mo("⋅")}${sub(mi("Y"), mi("N"))}`, `${sub(mi("S"), mi("F"))}${sub(mi("K"), mi("t"))}${sub(mi("K"), mi("r"))}`)}${mo("=")}${mn("2.899,8")}${mtxt(" kgf/cm²")}`)]
      ]) + metrics([
        ["188,1", "MPa", "Esfuerzo de flexión aplicado σf₁"],
        ["66,1", "%", "Utilización frente al admisible (284,4 MPa)"]
      ]),
      source: "ENGRANAJE PIÑON.md · págs. 13 y 19–21",
      visual: "Modelo 3D STL del piñón · Mapa de esfuerzos",
      mode: "pinon-stress",
      views: [["pinon-stress", "Mapa de esfuerzos"], ["pinon-solid", "Sólido CAD"], ["gears", "En engrane"]],
      parts: true,
      detail: `<p>Con <b>Ft = 987,21 kgf</b>, <b>b = 60 mm</b>, <b>m = 5 mm</b> (P = 200 m⁻¹), <b>Ko = 1,25</b>, <b>Kv = 1,259</b>, <b>Ks = 1</b>, <b>Km = 1,222</b>, <b>KB = 1</b> y <b>J = 0,33</b>:</p>
        <div class="formula">σf_piñón = 987,21 × 1,25 × 1,259 × 1 × (200 / 0,06) × (1,222 / 0,33) = 1.918,015 kgf/cm² = 188,09 MPa</div>
        <p>Para acero aleado <b>AISI 4340 endurecido por inducción Grado 2</b> (Tabla 14-3 Shigley), <b>St = 55.000 psi (379,21 MPa)</b>. Con <b>YN = 0,90</b> (10¹⁰ ciclos) y <b>SF = 1,2</b>:</p>
        <div class="formula">σf_perm = (55.000 psi × 0,90) / (1,2 × 1 × 1) = 41.250 psi = 2.899,849 kgf/cm² = 284,38 MPa</div>
        <p>Como <b>1.918,0 &lt; 2.899,8 kgf/cm²</b>, el piñón verifica a flexión con un margen real de <b>1,81×</b> (incluyendo SF = 1,2).</p>`,
      notes: {
        arranque: "Evaluamos primero la falla por fatiga en la raíz del diente del piñón mediante la ecuación fundamental de flexión AGMA.",
        senalar: "Girando el piñón STL en mapa de esfuerzos, mostrá la concentración en los filetes de raíz y destacá que la flexión apenas consume el 66 % de la capacidad admisible.",
        pregunta: "¿Qué parámetro es el que más influye en reducir σf si no verificara?",
        respuesta: "Aumentar el módulo m o el ancho de cara b, porque ambos están en el denominador de la ecuación AGMA de flexión."
      }
    },
    {
      id: "picado-pinon",
      short: "Picado Z₁",
      speaker: 2,
      label: "DISERTANTE 2 · CONTACTO HERTZIANO (PICADO)",
      title: "El picado gobierna el piñón",
      summary: "La tensión de contacto en el piñón alcanza 9.701,7 kgf/cm² (951,4 MPa) frente a 9.746,8 kgf/cm² (955,8 MPa) admisibles: verifica, pero muy al límite con Qv = 7.",
      body: eqBlock([
        ["Esfuerzo de contacto AGMA · Cp = 2.300 √psi", M(`${sub(mi("σ"), mtxt("c1"))}${mo("=")}${sub(mi("C"), mi("p"))}${sqrt(`${sub(mi("F"), mi("t"))}${sub(mi("K"), mi("o"))}${sub(mi("K"), mi("v"))}${sub(mi("K"), mi("s"))}${frac(`${sub(mi("K"), mi("m"))}${sub(mi("C"), mi("f"))}`, `${sub(mi("d"), mtxt("p1"))}${mi("b")}${sub(mi("Z"), mi("I"))}`)}`)}${mo("=")}${mn("9.701,7")}${mtxt(" kgf/cm²")}`)],
        ["Permisible al picado · Sc = 195.000 psi, ZN = 0,853", M(`${sub(mi("σ"), mtxt("c,perm"))}${mo("=")}${frac(`${sub(mi("S"), mi("c"))}${sub(mi("Z"), mi("N"))}${sub(mi("C"), mi("H"))}`, `${sub(mi("S"), mi("F"))}${sub(mi("K"), mi("t"))}${sub(mi("K"), mi("r"))}`)}${mo("=")}${mn("9.746,8")}${mtxt(" kgf/cm²")}`)]
      ]) + `<p class="callout"><b>Conclusión clave del informe:</b> con Qv = 7 el margen es de apenas 0,46 %. Elevar la precisión de tallado a <b>Qv = 8</b> reduce Kv de 1,259 a 1,210 y amplía el margen de seguridad.</p>`,
      source: "ENGRANAJE PIÑON.md · págs. 14–18 y 22–24",
      visual: "Comparativa de picado · Qv = 7 (al límite) vs Qv = 8",
      mode: "pitting-pinon",
      reading: "pitting-pinon",
      views: [],
      detail: `<p>En engranajes de acero (<b>Cp = 2.300 √psi</b>, Tabla 14-8), con <b>dp₁ = 90 mm</b>, <b>b = 60 mm</b>, <b>ZI = 0,139</b>, <b>Cf = 1</b>, <b>Ko = 1,25</b>, <b>Kv = 1,259</b> y <b>Km = 1,222</b>:</p>
        <div class="formula">σc_piñón = 9.701,677 kgf/cm² = 951,409 MPa</div>
        <p>Para AISI 4340 endurecido por inducción Grado 2 (Tabla 14-6), <b>Sc = 195.000 psi (1.344,48 MPa)</b>. Con <b>ZN = 0,853</b> (10¹⁰ ciclos), <b>CH = 1</b> y <b>SF = 1,2</b>:</p>
        <div class="formula">σc_perm = 9.746,756 kgf/cm² = 955,83 MPa → Verifica (9.701,7 &lt; 9.746,8)</div>
        <p>Si se rectifica/fresa a calidad <b>Qv = 8</b>, B = 0,630, A = 70,72 y <b>Kv = 1,210</b>, bajando σc a <b>9.511 kgf/cm² (932,7 MPa)</b>.</p>`,
      notes: {
        arranque: "A diferencia de la flexión, la fatiga superficial por picado (contacto hertziano) es el criterio que gobierna el dimensionamiento del piñón.",
        senalar: "Mostrá en el panel cómo la barra de Qv = 7 queda pegada a la línea punteada admisible (99,5 %), y usá el botón Qv = 8 para demostrar la mejora inmediata con mejor terminación.",
        pregunta: "¿Por qué ZN es menor en el piñón (0,853) que en la corona (0,89 / 1,00)?",
        respuesta: "Porque el piñón gira 6,389 veces más rápido y acumula 10¹⁰ ciclos de contacto en la vida de diseño, penalizando más su resistencia superficial."
      }
    },
    {
      id: "material-pinon",
      short: "Mat. Piñón",
      speaker: 2,
      label: "DISERTANTE 2 · MATERIAL Y VALIDACIÓN CAD",
      title: "AISI 4340 Grado 2 y verificación Inventor",
      summary: "Seleccionamos AISI 4340 endurecido por inducción Grado 2 (σy = 1.590 MPa) y validamos el diseño completo en el Generador de Engranajes de Autodesk Inventor 2027.",
      body: metrics([
        ["1.590", "MPa", "Límite de fluencia σy (AISI 4340 induc. G2)"],
        ["1,671", "ns", "Relación σy / σc,piñón (1.590 / 951,4 MPa)"]
      ]) + techList([
        ["Parámetros ingresados en Inventor", "σH,lím = 1.344,5 MPa (195 ksi) · σF,lím = 379,2 MPa (55 ksi)."],
        ["Constantes elásticas", "E = 200.000 MPa · Coeficiente de Poisson μ = 0,30 (Tabla A-5)."]
      ]),
      source: "ENGRANAJE PIÑON.md · págs. 24–27",
      visual: "Matriz de verificaciones del piñón · AGMA e Inventor",
      mode: "pinon-verify",
      panel: "pinon-verify",
      views: [],
      detail: `<p>El criterio de selección del material busca una tensión de fluencia próxima al doble de la tensión de contacto para asegurar integridad superficial:</p>
        <div class="formula">ns_piñón = σ_fluencia / σc_piñón = 1.590 MPa / 951,409 MPa = 1,671</div>
        <p>En el Generador de Engranajes Rectos de <b>Autodesk Inventor 2027</b> se cargaron <b>σH,lím = 195.000 psi = 1.344,478 MPa</b>, <b>σF,lím = 55.000 psi = 379,212 MPa</b>, <b>E = 200 GPa</b> y <b>μ = 0,3</b>, obteniendo verificación satisfactoria en software.</p>`,
      notes: {
        arranque: "Cerramos el bloque del piñón consolidando la elección metalúrgica y la validación cruzada en Autodesk Inventor.",
        senalar: "Recorré los 4 tildes verdes del tablero y explicá el gráfico de rangos: la flexión tiene amplio margen, mientras el picado fija el requisito del endurecimiento por inducción Grado 2.",
        pregunta: "¿Por qué el piñón requiere endurecimiento por inducción Grado 2 y no un temple común Grado 1?",
        respuesta: "Porque el contacto de 951 MPa supera la capacidad del acero Grado 1 (HB 280 da ~820 MPa límite), haciendo indispensable el endurecimiento superficial Grado 2 (Sc = 1.344 MPa)."
      }
    },

    // ==================== DISERTANTE 3 (10–13) ====================
    {
      id: "agma-factores-corona",
      short: "Fact. Z₂",
      speaker: 3,
      label: "DISERTANTE 3 · CORONA RECTA (Z₂ = 115)",
      title: "Factores AGMA y ciclos de la corona",
      summary: "Con 115 dientes el diente de la corona es más robusto en la raíz (J = 0,43 frente a 0,33) y acumula menos ciclos de carga, permitiendo un tratamiento menos severo.",
      body: eqBlock([
        ["Factor de tamaño Ks · Ec. (a) Shigley pág. 730", M(`${sub(mi("K"), mtxt("s2"))}${mo("=")}${mn("0,8433")}${sup(`<mo>(</mo>${mi("b")}${mo("⋅")}${mi("m")}${mo("⋅")}${sqrt(sub(mi("K"), mi("y")))}<mo>)</mo>`, mn("0,0535"))}${mo("=")}${mn("1,12")}`)],
        ["Distribución de carga Km (Cma = 0,286; Ce = 0,8)", M(`${sub(mi("K"), mtxt("m2"))}${mo("=")}${mn("1")}${mo("+")}${mn("1")}${mo("(")}${mn("0,05")}${mo("⋅")}${mn("1")}${mo("+")}${mn("0,286")}${mo("⋅")}${mn("0,8")}${mo(")")}${mo("=")}${mn("1,279")}`)]
      ]) + techList([
        ["Factor de forma y geométrico", "Lewis Ky = 0,451 (interpolado entre Z = 100 y 150) · J = 0,43."],
        ["Condición superficial y vida", "Cf = 1,2 (conservador) · 10⁷ ciclos de cálculo → YN = 1,018 y ZN = 1,00."]
      ]),
      source: "ENGRANAJE CORONA.md · págs. 6–19",
      visual: "Comparativa de factores AGMA · Piñón vs Corona",
      mode: "corona-factors",
      panel: "corona-factors",
      views: [],
      detail: `<p>En el informe de la corona se aplicaron criterios propios de su mayor tamaño (<b>dp₂ = 575 mm</b>) y menor régimen de ciclos:</p>` +
        tableHtml(["Factor AGMA", "Piñón (Z₁ = 18)", "Corona (Z₂ = 115)", "Efecto físico"], [
          ["Lewis Ky", "0,309", "0,451", "Base del diente más ancha en Z₂ = 115"],
          ["Geométrico J", "0,33", "0,43", "Reduce el esfuerzo de flexión un 23 %"],
          ["Tamaño Ks", "1,00", "1,12", "Penaliza el mayor volumen de la corona"],
          ["Distribución Km", "1,222", "1,279", "Cma = 0,286 (engranaje abierto) y Ce = 0,8 (ajuste en ensamble)"],
          ["Superficie Cf", "1,00", "1,20", "Criterio conservador por acabado superficial"],
          ["Ciclos YN / ZN", "0,900 / 0,853", "1,018 / 1,00", "Menor frecuencia de contacto (÷6,389)"]
        ]),
      notes: {
        arranque: "Comenzamos el análisis de la corona de 115 dientes contrastando sus coeficientes AGMA respecto de los del piñón.",
        senalar: "Compará las barras pareadas: aunque Ks, Km y Cf penalizan a la corona, su factor geométrico J = 0,43 y su gran diámetro primitivo reducen drásticamente las tensiones.",
        pregunta: "¿Por qué en la corona se tomó Ks = 1,12 mientras en el piñón Ks = 1?",
        respuesta: "En el piñón se aplicó la simplificación AGMA para módulos pequeños (m ≤ 5 → Ks = 1), mientras en la corona de 575 mm se evaluó la ecuación exponencial completa que da 1,12."
      }
    },
    {
      id: "flexion-corona",
      short: "Flexión Z₂",
      speaker: 3,
      label: "DISERTANTE 3 · FLEXIÓN EN LA CORONA",
      title: "Verificación a flexión de la corona",
      summary: "Con acero AISI 4340 templado y revenido (HB 280), el esfuerzo flector de 1.724,8 kgf/cm² queda por debajo del admisible de 2.018,1 kgf/cm².",
      body: eqBlock([
        ["Esfuerzo flector aplicado · Ec. 14-15 (en MPa)", M(`${sub(mi("σ"), mtxt("f2"))}${mo("=")}${mn("9.681")}${mo("⋅")}${frac(`${mn("1,25")}${mo("⋅")}${mn("1,259")}${mo("⋅")}${mn("1,12")}${mo("⋅")}${mn("1,279")}`, `${mn("60")}${mo("⋅")}${mn("5")}${mo("⋅")}${mn("0,43")}`)}${mo("=")}${mn("169,2")}${mtxt(" MPa")}`)],
        ["Resistencia permisible · St = 34.444 psi (237,5 MPa)", M(`${sub(mi("σ"), mtxt("f,perm2"))}${mo("=")}${frac(`${mn("34.444")}${mtxt(" psi")}${mo("⋅")}${mn("1")}`, `${mn("1,2")}${mo("⋅")}${mn("1")}${mo("⋅")}${mn("1")}`)}${mo("=")}${mn("197,9")}${mtxt(" MPa")}`)]
      ]) + metrics([
        ["169,2", "MPa", "Esfuerzo de flexión aplicado (24.533 psi)"],
        ["197,9", "MPa", "Admisible AGMA con SF = 1,2 · Corona SAFE"]
      ]),
      source: "ENGRANAJE CORONA.md · págs. 20–22",
      visual: "Modelo 3D STL de la corona · Mapa de esfuerzos",
      mode: "corona-stress",
      views: [["corona-stress", "Mapa de esfuerzos"], ["corona-solid", "Sólido CAD"], ["gears", "En engrane"]],
      parts: true,
      detail: `<p>Para la corona en <b>AISI 4340 templado y revenido con HB = 280</b> (Figura 14-2 Shigley, pág. 718):</p>
        <div class="formula">St = 77,3 · HB + 12.800 = 77,3 × 280 + 12.800 = 34.444 psi</div>
        <p>Como el giro ocurre en un único sentido (sin inversión alterna de carga), no se aplica el factor reductor 0,7. Con <b>SF = 1,2</b>, <b>YN = 1</b>, <b>Kt = Kr = 1</b>:</p>
        <div class="formula">σf_perm,corona = 28.703,9 psi = 2.018,083 kgf/cm² &gt; 1.724,829 kgf/cm² → Corona SAFE</div>
        <p>El margen neto respecto al límite admisible (sin contar el 1,2 ya incluido) es de <b>1,17×</b> (factor global <b>1,40×</b>).</p>`,
      notes: {
        arranque: "Evaluamos la resistencia a flexión de la corona usando un acero AISI 4340 templado y revenido de 280 HB, mucho más económico de mecanizar que el endurecido por inducción.",
        senalar: "En la corona STL 3D, señalá cómo el cuerpo de 575 mm trabaja a tensiones bajas y los esfuerzos se concentran solo en el aro dentado y el chavetero del cubo.",
        pregunta: "¿Por qué no se multiplicó la resistencia admisible por 0,7?",
        respuesta: "El factor 0,7 de AGMA corresponde a engranajes locos o con inversión de giro cuyos dientes flexionan en ambos sentidos; nuestra cinta transportadora gira en un solo sentido."
      }
    },
    {
      id: "picado-corona",
      short: "Picado Z₂",
      speaker: 3,
      label: "DISERTANTE 3 · CONTACTO SUPERFICIAL EN CORONA",
      title: "Resistencia al picado de la corona",
      summary: "El diámetro primitivo de 575 mm reduce la tensión de contacto a menos de la mitad que en el piñón: 446,3 MPa frente a 685,2 MPa admisibles.",
      body: eqBlock([
        ["Esfuerzo de picado · Ec. 14-16 (Cp = 191 √MPa)", M(`${sub(mi("σ"), mtxt("c2"))}${mo("=")}${mn("191")}${sqrt(`${mn("9.681")}${mo("⋅")}${frac(`${mn("1,25")}${mo("⋅")}${mn("1,259")}${mo("⋅")}${mn("1,12")}${mo("⋅")}${mn("1,279")}${mo("⋅")}${mn("1,2")}`, `${mn("575")}${mo("⋅")}${mn("60")}${mo("⋅")}${mn("0,139")}`)}`)}${mo("=")}${mn("446,3")}${mtxt(" MPa")}`)],
        ["Permisible al picado · Grado 1 (Sc = 119.260 psi)", M(`${sub(mi("σ"), mtxt("c,perm2"))}${mo("=")}${frac(`${mn("119.260")}${mtxt(" psi")}${mo("⋅")}${mn("1")}`, `${mn("1,2")}${mo("⋅")}${mn("1")}${mo("⋅")}${mn("1")}`)}${mo("=")}${mn("685,2")}${mtxt(" MPa")}`)]
      ]) + metrics([
        ["4.551", "kgf/cm²", "Esfuerzo de contacto aplicado (64.734 psi)"],
        ["6.987", "kgf/cm²", "Admisible al picado (99.385 psi) · 65,1 % uso"]
      ]),
      source: "ENGRANAJE CORONA.md · págs. 22–24",
      visual: "Esfuerzo de contacto vs límite admisible · Piñón vs Corona",
      mode: "pitting-corona",
      panel: "pitting-corona",
      views: [],
      detail: `<p>De la Figura 14-5 de Shigley (pág. 721) para acero completamente endurecido <b>Grado 1</b> con <b>HB = 280</b>:</p>
        <div class="formula">Sc = 322 · HB + 29.100 = 322 × 280 + 29.100 = 119.260 psi (822,27 MPa)</div>
        <div class="formula">σc_perm,corona = (119.260 × 1 × 1) / (1,2 × 1 × 1) = 99.385 psi = 6.987,476 kgf/cm² = 685,237 MPa</div>
        <p>Frente al esfuerzo aplicado <b>σc_corona = 4.551,273 kgf/cm² = 446,327 MPa</b>, la corona cumple con holgura (<b>65,1 %</b> de utilización), por lo que no requiere endurecimiento superficial Grado 2.</p>`,
      notes: {
        arranque: "Al pasar al contacto superficial, el gran diámetro de la corona (575 mm) produce una caída notable respecto del piñón.",
        senalar: "Mostrá en las barras comparativas cómo el contacto baja de 951 MPa en el piñón a 446 MPa en la corona, dejando un 35 % de reserva sobre el admisible Grado 1.",
        pregunta: "¿Por qué la corona tiene mucha menor tensión de contacto si la fuerza tangencial Ft es la misma?",
        respuesta: "Porque el diámetro primitivo dp está en el denominador dentro de la raíz cuadrada de la ecuación de Hertz/AGMA: al crecer dp de 90 a 575 mm (×6,39), el radio de curvatura del flanco aumenta y reduce drásticamente la presión de contacto."
      }
    },
    {
      id: "seguridad-corona",
      short: "Seguridad Z₂",
      speaker: 3,
      label: "COEFICIENTES Y VALIDACIÓN FINAL",
      title: "Seguridad de la corona",
      summary: "Contrastamos dos criterios de seguridad para definir el material definitivo (AISI 4340 T&R HB 280) y validamos los límites ANSI/AGMA en Inventor 2027.",
      body: metrics([
        ["1,535", "ns₁", "Margen con SF = 1,2 (1,842 sin SF)"],
        ["3,071", "ns₂", "Criterio doble tensión permisible (1.370 MPa)"]
      ]) + techList([
        ["Límites ANSI/AGMA 2003-B97 (HB 280)", "σH,lím = 2,35·HB + 162,89 = 820,89 MPa · σF,lím = 0,30·HB + 14,48 = 98,48 MPa."],
        ["Observación en simulación Inventor", "Verifica la corona; el software señala alerta sobre el coeficiente Kf de corrosión en el piñón."]
      ]),
      source: "ENGRANAJE CORONA.md · págs. 25–31",
      visual: "Métodos de seguridad y validación final de la corona",
      mode: "corona-verify",
      panel: "corona-verify",
      views: [],
      detail: `<p>El informe compara dos criterios de selección de material para la corona:</p>
        <div class="formula">Método 1 (real sin SF = 1,2): ns = (685,237 × 1,2) / 446,327 = 1,842 · con SF: ns₁ = 1,535 (rango objetivo 1,3 – 1,6)</div>
        <div class="formula">Método 2 (2 × σc_perm): σ_fluencia,req = 1.370,5 MPa → ns₂ = 1.370,5 / 446,3 = 3,071</div>
        <p>El Método 1 confirma que un <b>AISI 4340 templado y revenido a HB 280</b> alcanza un coeficiente óptimo sin sobredimensionar ni encarecer innecesariamente el tratamiento térmico de una pieza de 122 kg.</p>`,
      notes: {
        arranque: "Cerramos el diseño de la corona evaluando dos métodos de factor de seguridad y los parámetros cargados en Autodesk Inventor.",
        senalar: "Mostrá en el panel de rangos cómo el criterio 1 cae justo dentro de la banda objetivo de 1,3 a 1,6 (ns = 1,535) y explicá la nota final sobre el piñón.",
        pregunta: "¿Por qué se descartó llevar la corona a HB 486 (1.590 MPa) como en la aproximación inicial?",
        respuesta: "Porque con HB 486 el factor de seguridad saltaría a más de 3, encareciendo el mecanizado y tratamiento de un disco de 575 mm y 122 kg; con HB 280 verifica sobradamente en ambos modos de falla."
      }
    },

    // ==================== DISERTANTE 4 (14–17) ====================
    {
      id: "cargas-eje-pinon",
      short: "Cargas E1",
      speaker: 4,
      label: "DISERTANTE 4 · ÁRBOL DE ENTRADA (EJE PIÑÓN)",
      title: "Cargas, reacciones y diagramas V–M–T",
      summary: "Modelamos el eje de entrada (L = 215 mm, apoyo a apoyo 98 mm) con la carga distribuida del piñón (161,5 kN/m), obteniendo Mf,máx = 153,14 N·m y Mt = 347,60 N·m.",
      body: metrics([
        ["153,14", "N·m", "Momento flector máximo Mf₁ (MDSolids)"],
        ["347,60", "N·m", "Momento torsor Mt₁ (35,445 kgf·m)"]
      ]) + eqBlock([
        ["Carga distribuida total (engrane + peso propio)", M(`${sub(mi("Q"), mtxt("tot"))}${mo("=")}${frac(mn("9.681"), mn("0,06"))}${mo("+")}${mn("150,9")}${mo("=")}${mn("161,50")}${mtxt(" kN/m")}`)],
        ["Reacciones en apoyos A y B (rodamientos)", M(`${sub(mi("R"), mi("A"))}${mo("=")}${mn("3.559,6")}${mtxt(" N")}${mo(" · ")}${sub(mi("R"), mi("B"))}${mo("=")}${mn("6.130,4")}${mtxt(" N")}`)]
      ]),
      source: "EJE PIÑON.md · págs. 1 y 5–6",
      visual: "Árbol de entrada STL · Diagramas interactivos",
      mode: "shaft1",
      views: [["shaft1", "Eje aislado"], ["shaft1-asm", "En conjunto"]],
      shaftDiagram: 1,
      detail: `<p>El árbol de entrada (<b>L_eje = 215 mm</b>, distancia entre apoyos <b>L = 98 mm</b>) recibe la fuerza tangencial del piñón distribuida sobre su ancho de cara de <b>60 mm</b> más su peso propio (barra Ø50 mm, <b>15,38 kgf/m</b>):</p>
        <div class="formula">Q_total = Q_eng + Q_eje = 16.453,12 + 15,38 = 16.468,5 kgf/m = 161.500,8 N/m</div>
        <p>De la corrida estática en <b>MDSolids</b> se obtienen las reacciones en rodamientos <b>RA = 3.559,61 N (362,98 kgf)</b>, <b>RB = 6.130,44 N (625,13 kgf)</b> y el momento flector máximo <b>Mf₁ = 153,14 N·m (1.355,4 lbf·in)</b> junto al torsor constante <b>Mt₁ = 347,597 N·m (3.076,5 lbf·in)</b>.</p>`,
      notes: {
        arranque: "Iniciamos el diseño del árbol de entrada trasladando las cargas del piñón a su modelo estático entre rodamientos.",
        senalar: "Recorré con el mouse el diagrama inferior (Cortante, Flexión y Torsión): el plano ámbar se desplaza en vivo sobre el STL real del eje piñón mostrando el pico de 153,14 N·m.",
        pregunta: "¿Por qué la reacción RB (6.130 N) es mayor que RA (3.560 N)?",
        respuesta: "Porque el piñón y el tramo de carga están desplazados más cerca del rodamiento B, por lo que el equilibrio de momentos concentra el 63 % de la carga radial en ese apoyo."
      }
    },
    {
      id: "fatiga-eje-pinon",
      short: "Fatiga E1",
      speaker: 4,
      label: "DISERTANTE 4 · FATIGA Y CRITERIO ASME",
      title: "Factores de Marin y diámetro mínimo",
      summary: "Con acero AISI 4340 QT 315 °C (σR = 1.720 MPa, σf = 1.590 MPa) y factores de Marin, la ecuación ASME Elíptica arroja un mínimo por fatiga de 33,08 mm.",
      body: eqBlock([
        ["Límite de fatiga corregido (D_sup = 40 mm → 50 mm)", M(`${sub(mi("σ"), mi("s"))}${mo("=")}${mn("0,626")}${mo("⋅")}${mn("0,836")}${mo("⋅")}${mn("0,59")}${mo("⋅")}${mn("1")}${mo("⋅")}${mn("0,814")}${mo("⋅")}${mn("7.031")}${mo("=")}${mn("1.767")}${mtxt(" kgf/cm²")}`)],
        ["Diámetro ASME Elíptica · n = 1,8, Ktf = 2,14, Ktt = 3,0", M(`${sub(mi("d"), mn("1"))}${mo("=")}${sup(`<mo>[</mo>${frac(`${mn("16")}${mi("n")}`, mi("π"))}${sqrt(`${mn("4")}${sup(`<mo>(</mo>${frac(`${sub(mi("K"), mtxt("tf"))}${sub(mi("M"), mi("a"))}`, sub(mi("σ"), mi("s")))}<mo>)</mo>`, mn("2"))}${mo("+")}${mn("3")}${sup(`<mo>(</mo>${frac(`${sub(mi("K"), mtxt("tt"))}${sub(mi("T"), mi("m"))}`, sub(mi("σ"), mi("f")))}<mo>)</mo>`, mn("2"))}`)}<mo>]</mo>`, frac(mn("1"), mn("3")))}${mo("=")}${mn("33,08")}${mtxt(" mm")}`)]
      ]) + `<p class="callout">A partir de <b>d₁ = 33,082 mm</b> se adopta inicialmente <b>D_real1 = 40 mm</b> para someterlo a las verificaciones de rigidez torsional, flecha y velocidad crítica.</p>`,
      source: "EJE PIÑON.md · págs. 2–7 y 10",
      visual: "Diagrama ASME-Elíptica y cascada de factores Marin",
      mode: "marin-pinon",
      reading: "marin-pinon",
      views: [],
      detail: `<p>Propiedades del <b>AISI 4340 QT 315 °C</b>: <b>σR = 1.720 MPa</b>, <b>σf = 1.590 MPa</b>, <b>HB = 486</b> y límite de probeta <b>σ's = 100.000 psi = 7.030,7 kgf/cm² (689,5 MPa)</b>.</p>` +
        tableHtml(["Factor de Marin", "Fórmula / Referencia Shigley", "Valor"], [
          ["Superficie ka", "4,51 · (1720)^(-0,265) (mecanizado)", "0,626"],
          ["Tamaño kb", "1,24 · D^(-0,107) (D = 40 → 50 mm)", "0,836 → 0,816"],
          ["Carga kc", "Combinada / torsión dominante", "0,590"],
          ["Temperatura kd", "Temperatura ambiente (Tabla 6-4)", "1,000"],
          ["Confiabilidad ke", "99 % (Tabla 6-5)", "0,814"],
          ["Varios kf", "Sin condiciones adversas", "1,000"],
          ["Límite corregido σs", "Producto de factores × σ's", "1.767,0 → 1.725,3 kgf/cm²"]
        ]),
      notes: {
        arranque: "Calculamos el diámetro mínimo necesario para vida infinita a fatiga combinada usando la ecuación de Marin y el criterio ASME Elíptico.",
        senalar: "En el gráfico interactivo señalá cómo los factores de Marin reducen el límite de probeta de 689 MPa a 173 MPa reales, y cómo el punto de diseño cae dentro de la elipse con d = 40 mm.",
        pregunta: "¿Por qué el diámetro de 40 mm no fue el definitivo aunque cumplía ASME?",
        respuesta: "Porque ASME evalúa resistencia a la rotura y fatiga, pero todavía falta verificar la rigidez angular (torsión), que veremos en la siguiente diapositiva y terminará gobernando el diámetro."
      }
    },
    {
      id: "rigidez-eje-pinon",
      short: "Rigidez E1",
      speaker: 4,
      label: "DISERTANTE 4 · RIGIDEZ Y VELOCIDAD CRÍTICA",
      title: "La torsión obliga a subir a Ø50 mm",
      summary: "Con D = 40 mm la deformación angular (0,017 rad/m) casi duplica el admisible de Ivanov (0,009 rad/m). Despejar torsión exige d = 47 mm, adoptando D_final = 50 mm.",
      body: eqBlock([
        ["Falla torsional con D = 40 mm · G = 79,3 GPa", M(`${sub(mi("θ"), mtxt("real"))}${mo("=")}${frac(sub(mi("M"), mtxt("t1")), `${frac(`${mi("π")}${sup(mi("D"), mn("4"))}`, mn("32"))}${mo("⋅")}${mi("G")}`)}${mo("=")}${mn("0,017")}${mtxt(" rad/m")}${mo(">")}${mn("0,009")}`)],
        ["Diámetro mínimo por rigidez torsional", M(`${sub(mi("d"), mtxt("tors"))}${mo("=")}${sup(`<mo>(</mo>${frac(`${mn("32")}${sub(mi("M"), mtxt("t1"))}`, `${mi("π")}${sub(mi("θ"), mtxt("adm"))}${mi("G")}`)}<mo>)</mo>`, frac(mn("1"), mn("4")))}${mo("=")}${mn("47,0")}${mtxt(" mm")}${mo("⇒")}${mn("50")}${mtxt(" mm")}`)]
      ]) + metrics([
        ["0,00012", "mm", "Flecha máxima (admisible 0,029 mm · OK)"],
        ["86.948", "rpm", "Velocidad crítica (≫ 614,6 rpm · OK)"]
      ]),
      source: "EJE PIÑON.md · págs. 7–10 (Tabla Ivanov 7-1)",
      visual: "Simulador torsional en vivo · Deformación θ(d)",
      mode: "torsion-pinon",
      reading: "torsion-pinon",
      views: [],
      detail: `<p>Según la tabla 7-1 de Ivanov para árboles de cajas reductoras, el giro específico admisible es <b>θ_adm = 0,009 rad/m (0,516 °/m)</b>. Con <b>D = 40 mm</b> y <b>G = 79,3 GPa</b>:</p>
        <div class="formula">θ_real(40 mm) = 0,017 rad/m &gt; 0,009 rad/m → NO VERIFICA</div>
        <div class="formula">d_torsión = [ 32 · Mt / (π · θ_adm · G) ]^(1/4) = 0,047 m = 47 mm → se adopta D1_final = 50 mm</div>
        <p>Con ese diámetro se obtienen <b>I_d = 24,352 cm⁴</b>, <b>E·I_d = 48,703 kN·m²</b>, flecha por MDSolids <b>f_máx = 0,00012 mm &lt; f_adm = 0,0003·L = 0,029 mm</b> y velocidad crítica <b>ω_crít = 86.948,4 rpm ≫ 614,58 rpm</b>.</p>`,
      notes: {
        arranque: "Esta es la verificación decisiva del árbol de entrada: el criterio de resistencia daba 33 mm, pero la rigidez torsional exige 47 mm.",
        senalar: "Mové el deslizador de diámetro a 40 mm para ver la alerta roja (0,017 rad/m), luego llevalo a 47 mm y 50 mm para mostrar la zona verde de verificación.",
        pregunta: "¿Por qué es tan exigente la limitación de giro torsional en un eje de engranajes?",
        respuesta: "Porque una torsión excesiva produce vibraciones torsionales y desalineamiento angular bajo carga variable, degradando el contacto de los dientes y los rodamientos."
      }
    },
    {
      id: "hombro-eje-pinon",
      short: "Hombro E1",
      speaker: 4,
      label: "DISERTANTE 4 · RODAMIENTO, HOMBRO Y CHAVETA",
      title: "SKF 6210, hombro Ø57 y chaveta",
      summary: "El rodamiento SKF 6210 (d₂ = 50 mm) fija un resalte mínimo de d₁ = 57 mm (r = 1 mm), alcanzando n = 8,863 en el hombro; completamos con chaveta 14×9×70 y retén DIN 3760.",
      body: metrics([
        ["8,863", "n₁", "Factor ASME final en hombro (≫ 1,8)"],
        ["38,72", "MPa", "Aplastamiento chaveta (adm. 600 MPa)"]
      ]) + techList([
        ["Tramos finales (L = 212 mm)", "d₁ = 57 mm (l₁ = 65 mm) · d₂ = 50 mm (l₂A = 26, l₂B = 121 mm) · d₃ = 45 mm."],
        ["Concentración y sellado", "r = 1 mm, q = 0,93, kff = 2,283, kft = 1,949 · Retén DIN 3760 48×72×8."]
      ]),
      source: "EJE PIÑON.md · págs. 10–17",
      visual: "Árbol de entrada STL · Corte transversal interactivo",
      mode: "shaft1-cut",
      views: [["shaft1-cut", "Corte en árbol"], ["shaft1-asm", "Con piñón"]],
      shaftCut: 1,
      detail: `<p>Para <b>d₂ = 50 mm</b> y <b>n = 614,58 rpm</b> se seleccionó el rodamiento rígido de bolas <b>SKF 6210</b> (resalte mínimo 57 mm, radio de acuerdo ≤ 1,1 mm → adoptamos <b>r = 1 mm</b>):</p>
        <div class="formula">D/d = 57/50 = 1,14 · r/d₁ = 0,018 → ktf = 2,38, ktt = 2,02 · q = 0,93 → kff = 2,283, kft = 1,949</div>
        <div class="formula">n₁ = 1 / 0,113 = 8,863 &gt; 1,8 (Verifica ampliamente por ASME Elíptica)</div>
        <p><b>Chaveta en d₃ = 45 mm (lado polea):</b> DIN con Sut = 600 MPa (τ_adm = 346,41 MPa). Área mínima <b>44,60 mm²</b> → adoptada <b>b = 14 mm, h = 9 mm, l = 70 mm (A = 980 mm²)</b>. Aplastamiento <b>38,719 MPa &lt; 600 MPa</b>. En zona Ø48 mm se monta retén <b>DIN 3760 48×72×8</b>.</p>`,
      notes: {
        arranque: "Cerramos el árbol de entrada verificando el escalonamiento real impuesto por el rodamiento SKF 6210, la chaveta de la polea y el retén.",
        senalar: "Recorré el diagrama inferior para ver cómo cambia la sección transversal real en el panel derecho (Ø45 con chavetero → Ø48 retén → Ø50 SKF 6210 → Ø57 piñón) y hacé clic en Corte crítico.",
        pregunta: "¿Por qué el radio de acuerdo del hombro se fijó en 1 mm y no más grande para bajar ktf?",
        respuesta: "Porque el catálogo SKF 6210 establece un radio máximo de acuerdo de 1,1 mm para que la pista interior del rodamiento apoye plana contra el hombro del eje."
      }
    },

    // ==================== DISERTANTE 5 (18–21) ====================
    {
      id: "cargas-eje-corona",
      short: "Cargas E2",
      speaker: 5,
      label: "DISERTANTE 5 · ÁRBOL DE SALIDA (EJE CORONA)",
      title: "Cargas biaxiales en el árbol de salida",
      summary: "En el peor sentido de giro, el peso de la corona (1,20 kN) se suma a Ft (9,68 kN) en el plano vertical, mientras Fr (3,52 kN) actúa en el plano horizontal.",
      body: eqBlock([
        ["Fuerzas ortogonales y resultante P", M(`${sub(mi("F"), mi("y"))}${mo("=")}${mn("10.881")}${mtxt(" N")}${mo(" · ")}${sub(mi("F"), mi("x"))}${mo("=")}${mn("3.524")}${mtxt(" N")}${mo(" ⇒ ")}${mi("P")}${mo("=")}${mn("11.437")}${mtxt(" N")}`)],
        ["Momento alternante resultante y torsor", M(`${sub(mi("M"), mi("a"))}${mo("=")}${sqrt(`${sup(mn("272,03"), mn("2"))}${mo("+")}${sup(mn("88,10"), mn("2"))}`)}${mo("=")}${mn("285,94")}${mtxt(" N·m")}${mo(" · ")}${sub(mi("M"), mi("t"))}${mo("=")}${mn("2.783,4")}${mtxt(" N·m")}`)]
      ]) + metrics([
        ["122,3", "kg", "Masa de la corona (sin aligeramiento)"],
        ["2.783", "N·m", "Torque transmitido a 96,20 rpm"]
      ]),
      source: "EJE CORONA.md · págs. 1–6",
      visual: "Árbol de salida STL · Diagramas biaxiales interactivos",
      mode: "shaft2",
      views: [["shaft2", "Eje aislado"], ["shaft2-asm", "En conjunto"]],
      shaftDiagram: 2,
      detail: `<p>El árbol de salida (<b>L_total = 210 mm</b>, apoyos en <b>15 mm</b> y <b>115 mm</b>, fuerza de corona en <b>65 mm</b>) se analiza en dos planos perpendiculares en MDSolids:</p>
        <div class="formula">Plano Y–Z (vertical): Fy = Ft + P_corona = 9.681,2 + 1.199,8 = 10.881,0 N → Ma,YZ = 272,03 N·m</div>
        <div class="formula">Plano X–Y (horizontal): Fx = Fr = Ft · tan(20°) = 3.523,7 N → Ma,XY = 88,10 N·m</div>
        <div class="formula">Resultante vectorial: Ma = √(272,03² + 88,10²) = 285,94 N·m · Mt = 2.783,352 N·m</div>`,
      notes: {
        arranque: "Pasamos al árbol de salida, donde el torque es casi ocho veces mayor que en la entrada (2.783 N·m) y el peso de la corona de 122 kg cobra relevancia.",
        senalar: "Alterná en el diagrama inferior entre Plano Y-Z, Plano X-Y, Resultante y Torsor mientras movés el plano de corte sobre el STL del eje de salida.",
        pregunta: "¿Por qué se sumó el peso de la corona a la fuerza tangencial en vez de restarlo?",
        respuesta: "Para analizar la condición más desfavorable según el sentido de giro del par, garantizando seguridad independientemente de si Ft apunta hacia arriba o hacia abajo."
      }
    },
    {
      id: "fatiga-eje-corona",
      short: "Fatiga E2",
      speaker: 5,
      label: "DISERTANTE 5 · FATIGA EN ACERO AISI 4140",
      title: "Iteración ASME y límite de fatiga",
      summary: "En AISI 4140 QT 315 °C (Sut = 1.550 MPa, Sy = 1.430 MPa), iteramos Marin y concentración de tensiones hasta converger en un mínimo a fatiga de Ø50 mm (n = 2,329).",
      body: eqBlock([
        ["Límite de fatiga iterado (S'e = 700 MPa)", M(`${sub(mi("S"), mtxt("e"))}${mo("=")}${mn("314,9")}${mo("→")}${mn("305,4")}${mo("→")}${mn("302,9")}${mtxt(" MPa")}`)],
        ["Convergencia de diámetro ASME Elíptica", M(`${mn("46,31")}${mo("→")}${mn("45,81")}${mo("→")}${sub(mi("D"), mtxt("com"))}${mo("=")}${mn("50")}${mtxt(" mm")}${mo(" (")}${mi("n")}${mo("=")}${mn("2,329")}${mo(")")}`)]
      ]) + techList([
        ["Factores de Marin (AISI 4140)", "ka = 0,644 · kb = 0,85 → 0,824 → 0,818 · kc = 1 · kd = 1,01 · ke = 0,814."],
        ["Cuñero fresado (r/d = 0,02)", "kt = 2,14, kts = 3,0, q = 0,95 → kf₁ = 2,083 y kfs₁ = 2,90."]
      ]),
      source: "EJE CORONA.md · págs. 6–16",
      visual: "Convergencia iterativa ASME · Árbol de salida",
      mode: "corona-shaft-fatigue",
      panel: "corona-shaft-fatigue",
      views: [],
      detail: `<p>Para <b>AISI 4140 QT 315 °C</b> (Tabla A-21 Shigley): <b>Sut = 1.550 MPa</b>, <b>Sy = 1.430 MPa</b>, <b>S'e = 700 MPa</b> (Ec. 6-8 para Sut &gt; 1.400 MPa).</p>` +
        tableHtml(["Iteración", "kb", "Se (MPa)", "kf / kfs", "Diámetro / n_seg"], [
          ["1 · Preliminar", "0,850", "314,92", "2,14 / 3,00", "d₁ = 46,311 mm (n = 1,8)"],
          ["2 · Con muesca (r/d=0,02)", "0,824", "305,44", "2,083 / 2,90", "D = 45,805 mm (n = 1,8)"],
          ["3 · Comercial Ø50 mm", "0,818", "302,94", "2,083 / 2,90", "D_com = 50 mm → n = 2,329"]
        ]) +
        `<p>Con <b>D = 50 mm</b> verifica fatiga y flexión dentro del rango ASME (1,5–2,5), pero aún resta comprobar la deformación angular por torsión.</p>`,
      notes: {
        arranque: "Para el árbol de salida mostramos el proceso iterativo completo de Marin y ASME en acero AISI 4140.",
        senalar: "Mostrá los tres pasos de la iteración en el panel derecho: al actualizar kb y la sensibilidad a la muesca q = 0,95, el mínimo a fatiga converge en 45,8 mm y Ø50 mm cumple con n = 2,33.",
        pregunta: "¿Por qué se usó S'e = 700 MPa en vez de 0,5 · Sut?",
        respuesta: "Según la ecuación 6-8 de Shigley, cuando Sut supera 1.400 MPa en aceros el límite de fatiga de probeta se estabiliza y se acota en 700 MPa."
      }
    },
    {
      id: "torsion-eje-corona",
      short: "Torsión E2",
      speaker: 5,
      label: "DISERTANTE 5 · GOBIERNO POR RIGIDEZ TORSIONAL",
      title: "De Ø50 a Ø80 mm por rigidez torsional",
      summary: "El torque de 2.783,4 N·m hace que la torsión gobierne por amplio margen: exige d_mín = 79,39 mm → D = 80 mm, definiendo el acople Gummi Ø85 mm y el SKF 6216.",
      body: eqBlock([
        ["Diámetro mínimo por torsión · θ_adm = 0,009 rad/m", M(`${sub(mi("d"), mtxt("mín"))}${mo("=")}${sup(`<mo>(</mo>${frac(`${mn("32")}${mo("⋅")}${mn("2.783,35")}`, `${mi("π")}${mo("⋅")}${mn("0,009")}${mo("⋅")}${mn("79,3")}${mo("⋅")}${sup(mn("10"), mn("9"))}`)}<mo>)</mo>`, frac(mn("1"), mn("4")))}${mo("=")}${mn("79,39")}${mtxt(" mm")}`)],
        ["Giro real con D = 80 mm (tramo 120 mm MDSolids)", M(`${sub(mi("θ"), mn("1"))}${mo("=")}${mn("0,500")}${mtxt(" °/m")}${mo("<")}${mn("0,516")}${mtxt(" °/m")}${mo(" · ")}${mtxt("margen 3 %")}`)]
      ]) + metrics([
        ["0,00128", "mm", "Flecha máxima (admisible 0,030 mm · OK)"],
        ["2.770,6", "rad/s", "Velocidad crítica (26.457 rpm ≫ 96,2 rpm)"]
      ]),
      source: "EJE CORONA.md · págs. 16–22",
      visual: "Simulador torsional del eje de salida · Ø50 vs Ø80 mm",
      mode: "torsion-corona",
      reading: "torsion-corona",
      views: [],
      detail: `<p>Con <b>Mt = 2.783,352 N·m</b>, <b>G = 79,3 GPa</b> y <b>θ_adm = 0,009 rad/m = 0,516 °/m</b> (Ivanov tabla 7-1):</p>
        <div class="formula">d_min = 79,39 mm → redondeo comercial D = 80 mm → θ₁ = 0,500 °/m (MDSolids: 0,001047 rad en 120 mm)</div>
        <p>Para la verificación a flecha se considera el acople elástico <b>Gummi tipo A (Ø85 mm, 26 kg → P₁ = 254,8 N)</b> y la resultante de engrane <b>P₂ = 11.437,4 N</b>, con <b>I_d = 256,24 cm⁴</b> y <b>E = 207 GPa</b>:</p>
        <div class="formula">f_máx = 0,001278 mm ≪ f_adm = 0,0003 × 100 mm = 0,030 mm · ω_crít = 2.770,57 rad/s (Verifica)</div>`,
      notes: {
        arranque: "Aquí se observa el salto más fuerte de todo el cálculo estructural: la rigidez torsional obliga a pasar el eje de salida de 50 mm a 80 mm.",
        senalar: "Usá el deslizador para mostrar cómo a 50 mm el giro específico se dispara a 3,28 °/m (6 veces el límite) y recién al llegar a 80 mm cruza por debajo de la línea de 0,516 °/m.",
        pregunta: "¿Por qué al pasar de 50 a 80 mm el diámetro sube un 60 % pero la deformación baja más de 6 veces?",
        respuesta: "Porque el momento polar de inercia J varía con la cuarta potencia del diámetro (d⁴): (80/50)⁴ = 6,55 veces más rígido a torsión."
      }
    },
    {
      id: "hombro-eje-corona",
      short: "Hombro E2",
      speaker: 5,
      label: "SKF 6216, HOMBRO Y DOS CHAVETAS",
      title: "SKF 6216, hombro Ø95 y chavetas DIN",
      summary: "El rodamiento SKF 6216 (d₂ = 80 mm) exige un resalte de d₁ = 95 mm (r = 1,9 mm), llevando n a 12,782 en el hombro y 21,405 en el cubo; verificamos ambas chavetas DIN 6885-1A.",
      body: metrics([
        ["12,782", "n_hombro", "Coef. ASME en apoyo Ø80 (21,41 en Ø95)"],
        ["167,4", "MPa", "Aplastamiento chaveta corona (181,9 salida)"]
      ]) + techList([
        ["Dimensiones finales (L = 210 mm)", "d₁ = 95 mm (l₁ = 70) · d₂ = 80 mm (30 + 36) · d_chav = 75 mm (l₃ = 74 mm)."],
        ["Chavetas DIN 6885-1A (Sut = 600 MPa)", "Corona: 25×14×50 (A = 1.250 mm²) · Salida: 20×12×68 (A = 1.360 mm²)."]
      ]),
      source: "EJE CORONA.md · págs. 22–29",
      visual: "Árbol de salida + chaveta STL · Corte transversal",
      mode: "shaft2-cut",
      views: [["shaft2-cut", "Corte en árbol"], ["shaft2-key", "Detalle chaveta"]],
      shaftCut: 2,
      detail: `<p>Rodamiento <b>SKF 6216</b> (<b>d₂ = 80 mm</b>, resalte mínimo 91 mm → adoptado <b>d₁ = 95 mm</b>, radio de acuerdo <b>r = 1,9 mm &lt; 2 mm</b>):</p>
        <div class="formula">D/d = 95/80 = 1,188 · r/d₂ = 0,024 · q = 0,95 → ktf = 2,45 (kff = 2,378), ktt = 2,00 (kft = 1,95)</div>
        <div class="formula">En d₂ = 80 mm: n = 12,782 · En d₁ = 95 mm: n = 21,405 (≫ 1,8)</div>` +
        tableHtml(["Chaveta DIN 6885-1A", "Diámetro eje", "b × h × l (mm)", "A_mín / A_real", "S_aplastamiento"], [
          ["Salida reductor (acople)", "d = 75 mm", "20 × 12 × 68", "214,3 / 1.360 mm²", "181,92 MPa (< 600)"],
          ["Montaje corona (STL)", "d₁ = 95 mm", "25 × 14 × 50", "169,2 / 1.250 mm²", "167,42 MPa (< 600)"]
        ]),
      notes: {
        arranque: "Finalizamos el diseño del eje de salida verificando la concentración en el hombro del rodamiento SKF 6216 y el cálculo de las dos chavetas DIN 6885-1A.",
        senalar: "Recorré la estación del eje para ver el chavetero dibujado en la sección transversal (zona corona Ø95 y salida Ø75), y cambiá a Detalle chaveta para inspeccionar el STL real de la chaveta de 25×14×50 mm.",
        pregunta: "¿Por qué la chaveta de la corona (50 mm) es más corta que la de la salida (68 mm) si transmiten el mismo torque?",
        respuesta: "Porque el cubo de la corona se monta sobre Ø95 mm y tiene mayor ancho de chaveta (b = 25 mm, h = 14 mm), lo que reduce la fuerza tangencial en la superficie y permite verificar con 50 mm."
      }
    },

    // ==================== DISERTANTE 6 (22–25) ====================
    {
      id: "carcasa-geometria",
      short: "Carcasa",
      speaker: 6,
      label: "DISERTANTE 6 · CARCASA Y ALOJAMIENTOS",
      title: "Carcasa partida y distancia entre centros",
      summary: "La carcasa de plano horizontal partido posiciona ambos árboles a exactamente a = 332,5 mm, aloja los rodamientos SKF 6210 y 6216 y contiene el baño de aceite.",
      body: metrics([
        ["332,5", "mm", "Distancia entre ejes medida en CAD (exacta)"],
        ["72,0", "mm", "Cavidad interior (60 mm engranaje + holgura)"]
      ]) + techList([
        ["Alojamientos SKF 6210 y SKF 6216", "Entrada Ø91 mm (brida Ø118) · Salida Ø141 mm (brida Ø172)."],
        ["Envolvente general de Carcasa.stl", "815,8 × 210,0 × 354,0 mm · Plano partido horizontal sobre ejes."]
      ]),
      source: "PIEZAS/Carcasa.stl · Geometría CAD verificada",
      visual: "Modelo 3D STL de la carcasa · Alojamientos y cotas",
      mode: "housing",
      views: [["housing", "Semicarcasa STL"], ["housing-full", "Con tapa sup."], ["open", "Con tren interno"]],
      detail: `<p>Del análisis directo de la malla CAD <code>PIEZAS/Carcasa.stl</code> se verificó la coherencia dimensional exacta con los cálculos analíticos de los cuatro informes:</p>` +
        tableHtml(["Cota verificada en STL", "Valor CAD", "Requisito de cálculo"], [
          ["Distancia entre centros de ejes", "332,50 mm", "(90 + 575) / 2 = 332,50 mm"],
          ["Alojamiento rodamiento entrada", "Ø90,8–91,0 mm × 18,4 mm", "SKF 6210 (OD 90 mm, B 20 mm)"],
          ["Alojamiento rodamiento salida", "Ø140,8–141,0 mm × 31,4 mm", "SKF 6216 (OD 140 mm, B 26 mm)"],
          ["Ancho libre interno de cavidad", "72,0 mm", "Ancho de engranajes b = 60 mm + 6 mm/lado"],
          ["Círculos de bulones de tapas", "R = 53 mm (E1) / R = 78 mm (E2)", "Fijación de 4 tapas con bulones M8"]
        ]),
      notes: {
        arranque: "Iniciamos el último bloque mostrando cómo la carcasa materializa en el CAD exactamente todas las cotas calculadas para engranajes y rodamientos.",
        senalar: "Rotá la semicarcasa STL mostrando los pines de los dos alojamientos (Ø91 y Ø141 mm) y los 332,5 mm entre centros, luego activá Con tren interno para ver el calce exacto.",
        pregunta: "¿Por qué la carcasa está partida horizontalmente en el plano de los ejes?",
        respuesta: "Porque el plano partido sobre la línea de centros permite montar y desmontar ambos subconjuntos eje–engranaje–rodamientos verticalmente sin desarmar toda la caja."
      }
    },
    {
      id: "tapas-sellado",
      short: "Tapas",
      speaker: 6,
      label: "DISERTANTE 6 · TAPAS Y ESTANQUEIDAD",
      title: "Tapas porta-retén, cierres y sellado",
      summary: "Cuatro tapas abulonadas retienen axialmente las pistas exteriores de los rodamientos: dos ciegas en los extremos cerrados y dos pasantes para entrada y salida.",
      body: techList([
        ["Tapas porta-retén Eje 1 (Ø118 × 14 mm)", "Pasante para eje Ø48 + retén DIN 3760 48×72×8 · Ciega en extremo opuesto."],
        ["Tapas eje de salida Eje 2 (Ø172 × 16,9 mm)", "Pasante hacia acople elástico Gummi Ø85 · Ciega sobre SKF 6216."],
        ["Centrado piloto en carcasa", "Resaltes Ø91 mm (E1) y Ø141 mm (E2) fijan axialmente las pistas exteriores."]
      ]) + `<p class="callout">Usá el <b>deslizador de explosión axial</b> inferior para separar las cuatro tapas STL y ver sus centradores.</p>`,
      source: "PIEZAS/Tapa*.stl · EJE PIÑON.md pág. 17",
      visual: "Vista 3D explosiva · 4 tapas reales STL",
      mode: "covers",
      views: [["covers", "Explosión tapas"], ["assembly", "Cerradas"]],
      explodeSlider: true,
      detail: `<p>Cada tapa cuenta con un resalte cilíndrico de centrado que ingresa en el alojamiento de la carcasa para fijar axialmente la pista exterior del rodamiento y comprimir la junta:</p>` +
        tableHtml(["Archivo STL", "Diámetro brida", "Piloto de centrado", "Función"], [
          ["Tapa porta reten pasante.stl", "Ø118 mm", "Ø91 mm (4 mm)", "Entrada eje piñón + retén DIN 3760 48×72×8"],
          ["Tapa porta reten ciega.stl", "Ø118 mm", "Ø91 mm (4 mm)", "Cierre ciego entrada (lado opuesto a polea)"],
          ["Tapa pasante del eje de salida.stl", "Ø172 mm", "Ø141 mm (6,9 mm)", "Salida eje corona hacia acople Gummi"],
          ["Tapa ciega del eje de salida.stl", "Ø172 mm", "Ø141 mm (6,9 mm)", "Cierre ciego salida (lado opuesto a acople)"]
        ]),
      notes: {
        arranque: "Analizamos los cuatro cierres laterales modelados en STL, responsables de fijar axialmente los rodamientos y sellar el lubricante.",
        senalar: "Deslizá el control de explosión de 0 % a 100 % para mostrar los resaltes piloto que centran cada tapa en los alojamientos de Ø91 y Ø141 mm.",
        pregunta: "¿Por qué las tapas pasantes requieren retén de labio DIN 3760?",
        respuesta: "Porque el eje atraviesa la carcasa girando a 614 rpm (entrada) o 96 rpm (salida), y el retén evita tanto la fuga de aceite lubricante como el ingreso de polvo abrasivo."
      }
    },
    {
      id: "montaje-ensamble",
      short: "Montaje",
      speaker: 6,
      label: "DISERTANTE 6 · SECUENCIA Y CAMINO DE CARGAS",
      title: "Recorrido de esfuerzos y montaje",
      summary: "Seguí paso a paso cómo fluye la potencia mecánica desde el eje de entrada hasta la salida y cómo se arma físicamente la caja reductora.",
      body: `<div class="route-buttons" id="route-buttons"></div><p class="route-caption" id="route-caption"></p>`,
      source: "Ensamble integral · 10 piezas CAD STL",
      visual: "Recorrido 3D interactivo · 4 etapas de ensamble",
      mode: "route",
      views: [["route", "Paso a paso"], ["explode", "Vista explotada"]],
      route: true,
      detail: `<p>La arquitectura de ejes paralelos con entrada en el lado <b>−Y</b> (polea) y salida en el lado <b>+Y</b> (acople Gummi) configura una disposición en <b>Z</b> que equilibra el espacio externo y facilita el montaje:</p>
        <p>1. Calado del piñón (Ø57 mm) y rodamientos SKF 6210 (Ø50 mm) sobre el árbol de entrada.<br>
        2. Montaje de la chaveta DIN 6885-1A (25×14×50), corona (Ø95 mm) y SKF 6216 (Ø80 mm) sobre el árbol de salida.<br>
        3. Posicionamiento simultáneo de ambos subconjuntos en la semicarcasa inferior.<br>
        4. Cierre de carcasa superior y abulonado de las cuatro tapas con retén DIN 3760.</p>`,
      notes: {
        arranque: "Integramos todo lo expuesto por los disertantes anteriores recorriendo el flujo de potencia y la secuencia real de armado.",
        senalar: "Hacé clic en los cuatro botones numerados para encender progresivamente cada subconjunto en el modelo 3D y resaltar cómo viajan los esfuerzos hasta la carcasa.",
        pregunta: "¿En qué orden deben montarse el eje de salida y la corona dentro de la carcasa?",
        respuesta: "Se prearma el subconjunto completo (eje de salida + chaveta + corona + rodamientos SKF 6216) fuera de la caja y se baja completo sobre los semialojamientos de la carcasa partida."
      }
    },
    {
      id: "verificacion-global",
      short: "Resumen",
      speaker: 6,
      label: "DISERTANTE 6 · VERIFICACIÓN INTEGRAL",
      title: "Mapa de solicitaciones y síntesis",
      summary: "Consolidamos todas las verificaciones del reductor: engranajes (AGMA), árboles (ASME + Ivanov) y chavetas (DIN). Hacé clic sobre cualquier pieza en 3D para consultar su estado.",
      body: tableHtml(["Componente", "Criterio rector", "Aplicado / Límite", "Estado"], [
        ["Piñón Z₁=18", "Picado AGMA", "951,4 / 955,8 MPa", "OK (Qv 8 rec.)"],
        ["Corona Z₂=115", "Picado / Flexión", "446,3 / 685,2 MPa", "OK (ns 1,54)"],
        ["Eje entrada", "Torsión / ASME", "Ø50 mm · n = 8,86", "OK"],
        ["Eje salida", "Torsión / ASME", "Ø80 mm · n = 12,78", "OK"],
        ["Chavetas (×3)", "Aplast. DIN", "38,7 – 181,9 / 600", "OK"]
      ]),
      source: "Síntesis de los 4 informes · AGMA / ASME / DIN",
      visual: "Mapa 3D de solicitaciones · Paleta Turbo (MPa)",
      mode: "stress",
      views: [["stress", "Mapa MPa"], ["assembly", "Piezas"], ["top", "Planta"]],
      parts: true,
      detail: `<p>El mapa 3D representa la distribución analítica de tensiones principales/equivalentes (<b>0 a 960 MPa</b>) superpuesta directamente sobre las 10 mallas STL del proyecto: el pico global se localiza en el flanco de contacto del <b>piñón (951,4 MPa)</b>, mientras los árboles trabajan debajo de <b>215 MPa</b> gracias a que la rigidez torsional obligó a sobredimensionar sus diámetros respecto a fatiga.</p>
        <p><b>Recomendación constructiva consolidada:</b> especificar calidad de tallado <b>Qv = 8</b> en el piñón para incrementar el margen al picado y asegurar una película lubricante adecuada frente a la observación de <b>Kf</b> reportada en Inventor.</p>`,
      notes: {
        arranque: "Reunimos en un único cuadro y mapa 3D los criterios rectores de todos los elementos mecánicos diseñados.",
        senalar: "Hacé clic directamente sobre el piñón, la corona y los dos ejes en el mapa Turbo para leer en la barra inferior sus tensiones y márgenes, y señalá el recuadro de Qv = 8.",
        pregunta: "¿Cuál es el punto más exigido de toda la caja reductora?",
        respuesta: "El flanco activo del piñón a fatiga por contacto superficial (951,4 MPa frente a 955,8 MPa admisibles con Qv = 7), razón por la cual exige AISI 4340 endurecido por inducción Grado 2 y recomienda tallado Qv = 8."
      }
    },

    // ==================== 26 · CIERRE ====================
    {
      id: "cierre",
      short: "Cierre",
      speaker: null,
      label: "CONCLUSIONES · TRABAJO PRÁCTICO INTEGRADOR N°2",
      title: "Diseño integral verificado",
      summary: "La caja reductora cumple todos los criterios cinemáticos, resistentes y de rigidez, con coherencia exacta entre el cálculo analítico y los 10 modelos CAD.",
      body: metrics([
        ["96,20", "rpm", "Salida real (−0,83 % vs 97 rpm objetivo)"],
        ["2.783", "N·m", "Par útil transmitido a 37,6 hp entrada"]
      ]) + techList([
        ["Engranajes rectos m = 5 mm, b = 60 mm", "Z₁ = 18 (AISI 4340 Ind. G2) y Z₂ = 115 (AISI 4340 HB 280), a = 332,5 mm."],
        ["Árboles por rigidez torsional + mejora Qv = 8", "Entrada Ø50/57 (SKF 6210, n = 8,86) · Salida Ø80/95 (SKF 6216, n = 12,78)."]
      ]),
      source: "Elementos de Máquinas · Especialidad Electromecánica · 2026",
      visual: "Reductor completo en funcionamiento · i = 6,389",
      mode: "open",
      views: [["open", "Carcasa abierta"], ["assembly", "Conjunto"], ["explode", "Explosión"]],
      animateGears: true,
      conclusion: true,
      detailLabel: "Resumen de especificaciones finales",
      detail: tableHtml(["Parámetro final", "Valor adoptado"], [
        ["Potencia motor / entrada reductor / salida", "40 hp / 37,6 hp (28,04 kW) / 30 hp útil"],
        ["Velocidad entrada / salida", "614,583 rpm / 96,196 rpm (i = 6,389)"],
        ["Engranajes rectos (α = 20°)", "m = 5 mm · b = 60 mm · Z₁ = 18 (Ø90) · Z₂ = 115 (Ø575)"],
        ["Distancia entre ejes", "a = 332,50 mm (exacta en carcasa CAD)"],
        ["Árbol entrada (AISI 4340 QT)", "Ø45 / Ø50 (SKF 6210) / Ø57 mm · L = 212 mm · Retén 48×72×8"],
        ["Árbol salida (AISI 4140 QT)", "Ø75 / Ø80 (SKF 6216) / Ø95 mm · L = 210 mm · Acople Gummi Ø85"],
        ["Chavetas DIN 6885-1A", "14×9×70 (polea) · 25×14×50 (corona) · 20×12×68 (salida)"]
      ]),
      notes: {
        arranque: "Para cerrar, recapitulamos la coherencia total del diseño: desde los 37,6 hp de entrada hasta los 10 sólidos CAD verificados.",
        senalar: "Dejá corriendo el engrane animado en vista Carcasa abierta o pasá a Explosión para responder preguntas del jurado sobre cualquier componente.",
        pregunta: "¿Qué verificación habría que rehacer si la potencia útil aumentara de 30 a 40 hp reales en el eje?",
        respuesta: "En primer lugar el picado del piñón (pasando obligatoriamente a Qv = 8–9 o aumentando el ancho b / módulo m) y la rigidez torsional del eje de salida, que trabaja a solo 3 % del límite de 0,516 °/m."
      }
    }
  ];

  window.REDUCTOR_DECK = { GROUPS, SLIDES, ROUTE_STEPS, LOADS };
})();
