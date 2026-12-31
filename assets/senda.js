// Portada y recorrido del domingo. Se carga después de site.js, del que usa `sinMovimiento` y `acotar`.
{
  const portada = document.querySelector(".portada");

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
  if (!sinMovimiento) {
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
  // Las fotos se piden antes de llegar: si no, la escena cambia y la imagen aparece tarde.
  new IntersectionObserver(
    (entradas, vigia) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      escenas.forEach((f) => (f.querySelector("img").loading = "eager"));
      vigia.disconnect();
    },
    { rootMargin: "60% 0px" },
  ).observe(domingo);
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
    const y = sinMovimiento ? Infinity : mira - arriba;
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

    if (!sinMovimiento) {
      const salida = acotar(window.scrollY / portada.offsetHeight);
      foto.style.transform = `translate3d(0, ${salida * -7}%, 0)`;
    }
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

/* ---------- Video del logo: el final corre solo, en silencio y una vez; el completo, con sonido, solo si lo piden ---------- */

const VERSION_VIDEO = 8;
const sello = document.querySelector(".sello");
if (sello) {
  const video = sello.querySelector("video");
  const pausa = sello.querySelector("[data-pausa]");
  const sonido = sello.querySelector("[data-sonido]");
  const forma = window.matchMedia("(max-width: 820px)").matches ? "alto" : "ancho";
  const archivo = (nombre) => new URL(`video/logo-${nombre}?v=${VERSION_VIDEO}`, raizAssets).href;
  const solo = !sinMovimiento && !navigator.connection?.saveData;
  let conSonido = false;
  let pausadoAlSalir = false;

  // Si el video no se puede reproducir, queda la imagen del logo que está debajo.
  const mostrarImagen = () => {
    video.hidden = true;
    rotular();
  };
  const reproducir = () => video.play().catch((error) => error.name !== "AbortError" && mostrarImagen());
  const rotular = () => {
    pausa.hidden = video.hidden || video.ended;
    pausa.textContent = video.paused ? "Continuar" : "Pausar";
    sonido.textContent = !conSonido || video.ended ? "Ver con sonido" : video.muted ? "Activar sonido" : "Silenciar";
  };
  ["play", "pause", "ended", "volumechange"].forEach((evento) => video.addEventListener(evento, rotular));
  video.addEventListener("error", mostrarImagen);

  pausa.addEventListener("click", () => {
    pausadoAlSalir = false;
    if (video.paused) reproducir();
    else video.pause();
  });
  sonido.addEventListener("click", () => {
    if (conSonido && !video.ended) {
      video.muted = !video.muted;
      return;
    }
    if (!conSonido) {
      conSonido = true;
      video.src = archivo(`completo-${forma}.mp4`);
    }
    video.hidden = false;
    video.muted = false;
    video.currentTime = 0;
    reproducir();
  });
  sello.querySelector(".sello-controles").hidden = false;

  // El tramo se descarga cuando la persona ya va llegando.
  const cargarTramo = () => {
    if (video.src) return;
    video.poster = archivo(`inicio-${forma}.webp`);
    video.preload = "auto";
    video.src = archivo(`tramo-${forma}.mp4`);
    video.hidden = false;
  };
  if (solo) {
    const cerca = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        cerca.disconnect();
        cargarTramo();
      },
      { rootMargin: "120% 0px" },
    );
    cerca.observe(sello);
  }

  let visto = false;
  const alSalir = () => {
    if (video.paused || video.ended) return;
    pausadoAlSalir = true;
    video.pause();
  };
  new IntersectionObserver(
    ([entrada]) => {
      const centrado = entrada.intersectionRatio >= 0.55;
      if (entrada.intersectionRatio < 0.2) alSalir();
      else if (centrado && solo && !visto && !conSonido) {
        visto = true;
        cargarTramo();
        reproducir();
      } else if (centrado && pausadoAlSalir) {
        pausadoAlSalir = false;
        reproducir();
      }
    },
    { threshold: [0, 0.2, 0.55] },
  ).observe(sello);
  document.addEventListener("visibilitychange", () => document.hidden && alSalir());
}
