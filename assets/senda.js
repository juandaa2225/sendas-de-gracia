// Portada y recorrido del domingo. Sin JavaScript, todo el contenido sigue visible.
{
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const limitar = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

  /* Encabezado: transparente sobre la portada, sólido al avanzar. */
  const encabezado = document.querySelector(".site-header");
  const portada = document.querySelector(".portada");
  const alternarEncabezado = () =>
    encabezado.classList.toggle("is-solid", window.scrollY > 160);

  /* Próximo culto: domingo, 10:30 a. m. a 12:30 p. m., hora de Colombia (UTC-5 todo el año). */
  const MIN = 60000;
  const DIA = 1440 * MIN;
  const DESFASE = 300 * MIN;

  const proximoCulto = (ahora) => {
    const local = new Date(ahora - DESFASE);
    const medianoche = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
    let inicio = medianoche + ((7 - local.getUTCDay()) % 7) * DIA + 630 * MIN + DESFASE;
    if (ahora >= inicio + 120 * MIN) inicio += 7 * DIA;
    return inicio;
  };

  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  const pintarReunion = () => {
    const ahora = Date.now();
    const inicio = proximoCulto(ahora);
    const fecha = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Bogota" })
      .format(inicio)
      .replace(",", "");
    const minutos = Math.ceil((inicio - ahora) / MIN);
    const dias = Math.floor(minutos / 1440);
    const horas = Math.floor((minutos % 1440) / 60);
    let faltan = "Estamos reunidos en este momento";
    if (minutos > 0) {
      const partes = dias
        ? [plural(dias, "día", "días"), horas && plural(horas, "hora", "horas")]
        : [horas && plural(horas, "hora", "horas"), minutos % 60 && plural(minutos % 60, "minuto", "minutos")];
      faltan = `Faltan ${partes.filter(Boolean).join(" y ")}`.replace(/^Faltan (1 \S+)$/, "Falta $1");
    }
    document.querySelector("[data-fecha]").textContent = fecha[0].toUpperCase() + fecha.slice(1);
    document.querySelector("[data-faltan]").textContent = faltan;
  };
  pintarReunion();
  setInterval(pintarReunion, 30000);

  /* Portada: lámpara que sigue el cursor y destellos que recorren las hojas del emblema. */
  const luz = portada.querySelector(".portada-luz");
  const foto = portada.querySelector(".portada-foto");
  const emblema = portada.querySelector(".portada-emblema");
  const lienzo = portada.querySelector(".portada-chispas");
  const ctx = lienzo.getContext("2d");
  const hojas = [...emblema.querySelectorAll(".hoja")].map((hoja) => {
    const largo = hoja.getTotalLength();
    return Array.from({ length: 241 }, (_, i) => hoja.getPointAtLength((largo * i) / 240));
  });
  const meta = { x: 0, y: 0 };
  const pos = { x: 0, y: 0 };
  let conCursor = false;
  let caja = null;
  let motas = [];
  let cuadro = 0;

  const medirPortada = () => {
    const { width, height } = portada.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.width = width * dpr;
    lienzo.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const alto = emblema.clientHeight;
    const escala = alto / 169.832;
    const eje = parseFloat(getComputedStyle(emblema).left);
    caja = { width, height, escala, x: eje - 0.497 * emblema.clientWidth, y: emblema.getBoundingClientRect().top - portada.getBoundingClientRect().top, eje };
    motas = Array.from({ length: width < 820 ? 16 : 38 }, () => ({
      x: eje + (Math.random() - 0.5) * alto * 1.2,
      y: Math.random() * height,
      r: 0.5 + Math.random() * 1.3,
      v: 5 + Math.random() * 11,
      f: Math.random() * 6.28,
    }));
  };

  const dibujar = (t) => {
    cuadro = requestAnimationFrame(dibujar);
    const s = t / 1000;
    if (!conCursor) {
      meta.x = caja.eje + Math.sin(s * 0.32) * caja.width * 0.17;
      meta.y = caja.height * (0.42 + Math.sin(s * 0.23) * 0.1);
    }
    pos.x += (meta.x - pos.x) * 0.06;
    pos.y += (meta.y - pos.y) * 0.06;
    luz.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;

    ctx.clearRect(0, 0, caja.width, caja.height);
    ctx.fillStyle = ctx.strokeStyle = "#f3dfae";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (const m of motas) {
      const y = (((m.y - s * m.v) % caja.height) + caja.height) % caja.height;
      ctx.globalAlpha = (0.16 + 0.34 * (0.5 + 0.5 * Math.sin(s * 0.9 + m.f))) * Math.sin((Math.PI * y) / caja.height);
      ctx.beginPath();
      ctx.arc(m.x + Math.sin(s * 0.4 + m.f) * 14, y, m.r, 0, 6.283);
      ctx.fill();
    }
    if (s > 2.4) {
      hojas.forEach((puntos, i) => {
        const cabeza = (s * 26 + i * 60) % 240;
        let previo = null;
        for (let k = 0; k < 30; k++) {
          const u = (cabeza - k + 240) % 240;
          const a = puntos[Math.floor(u)];
          const b = puntos[Math.floor(u) + 1];
          const x = caja.x + (a.x + (b.x - a.x) * (u % 1)) * caja.escala;
          const y = caja.y + (a.y + (b.y - a.y) * (u % 1)) * caja.escala;
          if (previo) {
            ctx.globalAlpha = 0.9 * (1 - k / 30) ** 1.6;
            ctx.beginPath();
            ctx.moveTo(previo.x, previo.y);
            ctx.lineTo(x, y);
            ctx.stroke();
          }
          previo = { x, y };
        }
      });
    }
    ctx.globalAlpha = 1;
  };

  medirPortada();
  if (!quieto) {
    portada.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      conCursor = true;
      const r = portada.getBoundingClientRect();
      meta.x = e.clientX - r.left;
      meta.y = e.clientY - r.top;
    });
    portada.addEventListener("pointerleave", () => (conCursor = false));
    pos.x = caja.eje;
    pos.y = caja.height * 0.4;
    // Solo anima mientras la portada está en pantalla; el navegador ya pausa las pestañas ocultas.
    const vigiaPortada = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(cuadro);
      if (e.isIntersecting) cuadro = requestAnimationFrame(dibujar);
    });
    vigiaPortada.observe(portada);
  }

  /* Tu domingo: la senda dorada se recorre con el scroll y cada parada cambia la escena. */
  const domingo = document.querySelector(".domingo");
  const senda = domingo.querySelector(".domingo-senda");
  const [huella, trazo] = senda.querySelectorAll("path");
  const [halo, punta] = senda.querySelectorAll("circle");
  const paradas = [...domingo.querySelectorAll(".domingo-paradas li")];
  const escenas = [...domingo.querySelectorAll(".domingo-escena figure")];
  let largo = 0;
  let puntos = [];
  let activa = -1;

  const trazarSenda = () => {
    const base = domingo.getBoundingClientRect();
    const movil = window.innerWidth <= 820;
    const eje = caja.eje;
    const carril = movil ? 30 : eje + 4;
    const vaiven = movil ? 9 : 34;
    const fin = paradas.at(-1).getBoundingClientRect();
    const alto = fin.top - base.top + fin.height * (movil ? 0.6 : 0.74);
    const inicio = paradas[0].getBoundingClientRect().top - base.top - (movil ? window.innerHeight * 0.4 : 0);
    let d = `M${eje} 0`;
    d += movil
      ? ` C${eje} 90 ${carril} 40 ${carril} 170 L${carril} ${inicio}`
      : ` C${eje} ${inicio * 0.3} ${eje + 130} ${inicio * 0.4} ${eje + 90} ${inicio * 0.62} S${carril} ${inicio * 0.86} ${carril} ${inicio}`;
    let y = inicio;
    const paso = (alto - inicio) / 8;
    for (let i = 0; i < 8; i++) {
      const lado = i % 2 ? -vaiven : vaiven;
      d += ` C${carril + lado} ${y + paso * 0.35} ${carril + lado} ${y + paso * 0.65} ${carril} ${y + paso}`;
      y += paso;
    }
    huella.setAttribute("d", d);
    trazo.setAttribute("d", d);
    largo = trazo.getTotalLength();
    trazo.style.strokeDasharray = largo;
    // La senda siempre baja: una tabla por altura permite que la luz acompañe la lectura.
    puntos = Array.from({ length: 401 }, (_, i) => {
      const l = (largo * i) / 400;
      const p = trazo.getPointAtLength(l);
      return { l, x: p.x, y: p.y };
    });
  };

  const avanzar = () => {
    const alto = window.innerHeight;
    const arriba = domingo.getBoundingClientRect().top;
    const movil = window.innerWidth <= 820;
    const mira = alto * (movil ? 0.72 : 0.6);
    const y = quieto ? Infinity : mira - arriba;
    const i = puntos.findIndex((p) => p.y >= y);
    const p = puntos[i < 0 ? puntos.length - 1 : i];
    trazo.style.strokeDashoffset = largo - p.l;
    for (const c of [halo, punta]) {
      c.setAttribute("cx", p.x);
      c.setAttribute("cy", p.y);
    }

    let nueva = 0;
    paradas.forEach((li, n) => {
      if (li.getBoundingClientRect().top < alto * (movil ? 0.74 : 0.55)) nueva = n;
    });
    if (nueva !== activa) {
      activa = nueva;
      domingo.dataset.hora = nueva;
      escenas.forEach((f, n) => f.classList.toggle("is-vista", n <= nueva));
    }

    if (!quieto) {
      const salida = limitar(window.scrollY / portada.offsetHeight);
      foto.style.transform = `translate3d(0, ${salida * -7}%, 0)`;
    }
    alternarEncabezado();
  };

  let pendiente = 0;
  const alDesplazar = () => {
    if (!pendiente) pendiente = requestAnimationFrame(() => ((pendiente = 0), avanzar()));
  };
  const medir = () => {
    medirPortada();
    trazarSenda();
    avanzar();
  };
  let ancho = window.innerWidth;
  medir();
  window.addEventListener("scroll", alDesplazar, { passive: true });
  window.addEventListener("resize", () => {
    // En móvil la barra del navegador cambia el alto; solo se vuelve a medir si cambia el ancho.
    if (window.innerWidth === ancho && ancho <= 820) return;
    ancho = window.innerWidth;
    medir();
  });
  document.fonts?.ready.then(medir);
}
