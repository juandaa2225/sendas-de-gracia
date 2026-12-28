// Comportamiento compartido. Sin JavaScript, el contenido y los enlaces siguen funcionando.
document.documentElement.classList.add("js");
const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const raizAssets = new URL(".", document.currentScript.src);

/* ---------- Próximo culto: domingo, 10:30 a. m. a 12:30 p. m., hora de Colombia (UTC-5 todo el año) ---------- */

const MINUTO = 60000;
const DIA = 1440 * MINUTO;
const DESFASE = 300 * MINUTO;

const proximoCulto = (ahora = Date.now()) => {
  const local = new Date(ahora - DESFASE);
  const medianoche = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const inicio = medianoche + ((7 - local.getUTCDay()) % 7) * DIA + 630 * MINUTO + DESFASE;
  return ahora >= inicio + 120 * MINUTO ? inicio + 7 * DIA : inicio;
};

const fechaDelCulto = () =>
  new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Bogota" })
    .format(proximoCulto())
    .replace(",", "");

const cuantoFalta = () => {
  const minutos = Math.ceil((proximoCulto() - Date.now()) / MINUTO);
  if (minutos <= 0) return "Estamos reunidos en este momento";
  const contar = (n, uno, varios) => n > 0 && `${n} ${n === 1 ? uno : varios}`;
  const dias = Math.floor(minutos / 1440);
  const horas = contar(Math.floor((minutos % 1440) / 60), "hora", "horas");
  const partes = (dias ? [contar(dias, "día", "días"), horas] : [horas, contar(minutos % 60, "minuto", "minutos")]).filter(Boolean);
  return `${partes[0].startsWith("1 ") ? "Falta" : "Faltan"} ${partes.join(" y ")}`;
};

const pintarCulto = () => {
  const fecha = fechaDelCulto();
  document.querySelectorAll("[data-fecha]").forEach((nodo) => (nodo.textContent = fecha[0].toUpperCase() + fecha.slice(1)));
  document.querySelectorAll("[data-faltan]").forEach((nodo) => (nodo.textContent = cuantoFalta()));
};
pintarCulto();
setInterval(pintarCulto, 30000);

/* ---------- Menú ---------- */

const encabezado = document.querySelector(".site-header");
const botonMenu = document.querySelector(".nav-toggle");

const alternarMenu = (abrir) => {
  encabezado.classList.toggle("menu-open", abrir);
  document.body.classList.toggle("menu-lock", abrir);
  botonMenu.setAttribute("aria-expanded", String(abrir));
  botonMenu.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
};

botonMenu.addEventListener("click", () => alternarMenu(!encabezado.classList.contains("menu-open")));
document.querySelectorAll(".site-nav a").forEach((enlace) => enlace.addEventListener("click", () => alternarMenu(false)));
document.addEventListener("keydown", (evento) => {
  if (evento.key !== "Escape" || !encabezado.classList.contains("menu-open")) return;
  alternarMenu(false);
  botonMenu.focus();
});
window.matchMedia("(min-width: 1081px)").addEventListener("change", () => alternarMenu(false));
// Con el menú abierto, Tab da la vuelta dentro del encabezado y el foco no sale hacia la página que queda detrás.
encabezado.addEventListener("keydown", (evento) => {
  if (evento.key !== "Tab" || !encabezado.classList.contains("menu-open")) return;
  const enfocables = [...encabezado.querySelectorAll("a, button")].filter((nodo) => nodo.checkVisibility({ visibilityProperty: true }));
  const [borde, destino] = evento.shiftKey ? [enfocables[0], enfocables.at(-1)] : [enfocables.at(-1), enfocables[0]];
  if (document.activeElement !== borde) return;
  evento.preventDefault();
  destino.focus();
});
encabezado.addEventListener("focusout", (evento) => {
  if (encabezado.classList.contains("menu-open") && evento.relatedTarget && !encabezado.contains(evento.relatedTarget)) botonMenu.focus();
});

/* ---------- Aparición al entrar en pantalla ---------- */

const vigia = new IntersectionObserver(
  (entradas) =>
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      entrada.target.classList.add("is-visible");
      vigia.unobserve(entrada.target);
    }),
  { rootMargin: "0px 0px -8% 0px" },
);
const revelar = (raiz = document) => raiz.querySelectorAll("[data-revela]:not(.is-visible)").forEach((nodo) => vigia.observe(nodo));
revelar();

/* ---------- Efectos ligados al scroll nativo ---------- */

const iluminados = [...document.querySelectorAll(".iluminado")].map((titulo) => {
  const palabras = titulo.textContent.trim().split(/\s+/);
  titulo.replaceChildren(
    ...palabras.flatMap((palabra, i) => {
      const span = document.createElement("span");
      span.textContent = palabra;
      return i ? [" ", span] : [span];
    }),
  );
  return { titulo, spans: [...titulo.querySelectorAll("span")] };
});
const tira = document.querySelector(".tira");
// Distintivos: el alto de cada capa define dónde se detiene (ver .capas en styles.css).
const altoDeCapas = new ResizeObserver((capas) => {
  capas.forEach(({ target }) => target.style.setProperty("--alto", `${target.offsetHeight}px`));
});
document.querySelectorAll(".capas li").forEach((capa) => altoDeCapas.observe(capa));

const indice = document.querySelector(".doctrina-indice");
const articulos = [...document.querySelectorAll(".doctrina article")];
const acotar = (n) => Math.min(1, Math.max(0, n));

const seguirScroll = () => {
  const alto = window.innerHeight;
  encabezado.classList.toggle("is-solid", window.scrollY > 120);

  if (!sinMovimiento) {
    iluminados.forEach(({ titulo, spans }) => {
      const caja = titulo.getBoundingClientRect();
      const avance = (alto * 0.92 - caja.top) / (alto * 0.42 + caja.height * 0.4);
      spans.forEach((span, i) => span.style.setProperty("--luz", 0.16 + 0.84 * acotar(avance * (spans.length + 3) - i)));
    });
    if (tira && window.innerWidth > 820) {
      const caja = tira.getBoundingClientRect();
      const lista = tira.firstElementChild;
      const avance = acotar((alto - caja.top) / (alto + caja.height));
      lista.style.transform = `translate3d(${-avance * Math.max(0, lista.scrollWidth - tira.clientWidth)}px, 0, 0)`;
    }
  }

  if (indice) {
    const caja = indice.parentElement.getBoundingClientRect();
    indice.style.setProperty("--avance", acotar((alto * 0.5 - caja.top) / caja.height));
    const actual = articulos.findLast((articulo) => articulo.getBoundingClientRect().top < alto * 0.42) || articulos[0];
    const enlace = indice.querySelector(`[href="#${actual.id}"]`);
    if (!enlace.hasAttribute("aria-current")) {
      indice.querySelector("[aria-current]")?.removeAttribute("aria-current");
      enlace.setAttribute("aria-current", "true");
      if (window.innerWidth <= 820) indice.scrollTo({ left: enlace.offsetLeft - 20, behavior: sinMovimiento ? "auto" : "smooth" });
    }
  }
};

let cuadroScroll = 0;
const pedirCuadro = () => {
  cuadroScroll ||= requestAnimationFrame(() => {
    cuadroScroll = 0;
    seguirScroll();
  });
};
window.addEventListener("scroll", pedirCuadro, { passive: true });
window.addEventListener("resize", () => {
  if (tira) tira.firstElementChild.style.transform = "";
  pedirCuadro();
});
seguirScroll();

/* ---------- Predicaciones ---------- */

const crear = (etiqueta, clase, texto) => {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto) nodo.textContent = texto;
  return nodo;
};

const datoDe = (mensaje) => {
  const fecha =
    mensaje.published &&
    new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" }).format(new Date(mensaje.published));
  return [mensaje.preacher, fecha].filter(Boolean).join(", ");
};

// La miniatura se cambia por el reproductor solo al tocarla: así YouTube no pesa en la carga.
const crearVideo = (mensaje, grande) => {
  const enlace = crear("a", "video");
  enlace.href = `https://www.youtube.com/watch?v=${encodeURIComponent(mensaje.videoId)}`;
  enlace.setAttribute("aria-label", `Reproducir: ${mensaje.title}`);
  const imagen = crear("img");
  const miniatura = (nombre) => `https://i.ytimg.com/vi/${encodeURIComponent(mensaje.videoId)}/${nombre}.jpg`;
  imagen.alt = "";
  imagen.loading = "lazy";
  imagen.width = 480;
  imagen.height = 270;
  imagen.src = miniatura(grande ? "maxresdefault" : "hqdefault");
  imagen.addEventListener("error", () => (grande ? (imagen.src = miniatura("hqdefault")) : imagen.remove()), { once: true });
  enlace.append(imagen, crear("span", "video-play"));
  if (mensaje.duration) enlace.append(crear("span", "video-tiempo", mensaje.duration));
  enlace.addEventListener("click", (evento) => {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey) return;
    evento.preventDefault();
    const marco = crear("iframe");
    marco.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(mensaje.videoId)}?autoplay=1&rel=0`;
    marco.title = mensaje.title;
    marco.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    marco.allowFullscreen = true;
    const caja = crear("div", "video");
    caja.append(marco);
    enlace.replaceWith(caja);
    marco.focus();
  });
  return enlace;
};

const crearMensaje = (mensaje) => {
  const articulo = crear("article");
  articulo.append(crearVideo(mensaje), crear("h3", "", mensaje.title));
  if (mensaje.passage) articulo.append(crear("p", "", mensaje.passage));
  articulo.append(crear("p", "mensaje-dato", datoDe(mensaje)));
  return articulo;
};

const pintarEstreno = (caja, mensaje) => {
  const texto = crear("div");
  texto.append(crear("p", "mensaje-dato", datoDe(mensaje)), crear("h3", "", mensaje.title));
  if (mensaje.passage) texto.append(crear("p", "", mensaje.passage));
  caja.replaceChildren(crearVideo(mensaje, true), texto);
};

const iniciarBuscador = (form, lista, mensajes) => {
  const total = document.querySelector(".buscador-total");
  const mas = document.querySelector(".mas button");
  const normal = (texto) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const llenar = (select, valores) => valores.forEach((valor) => select.add(new Option(valor, valor)));
  const distintos = (campo) => [...new Set(mensajes.map((m) => m[campo]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  llenar(form.elements.libro, distintos("book"));
  llenar(form.elements.predicador, distintos("preacher"));
  const tanda = window.innerWidth < 600 ? 6 : 12;
  let visibles = tanda;

  const pintar = () => {
    const { texto, libro, predicador } = form.elements;
    const palabras = normal(texto.value).split(/\s+/).filter(Boolean);
    const hallados = mensajes.filter((m) => {
      const contenido = normal(`${m.title} ${m.passage} ${m.preacher} ${m.description}`);
      return (!libro.value || m.book === libro.value) && (!predicador.value || m.preacher === predicador.value) && palabras.every((p) => contenido.includes(p));
    });
    lista.replaceChildren(...hallados.slice(0, visibles).map(crearMensaje));
    mas.hidden = hallados.length <= visibles;
    total.textContent = hallados.length
      ? `${hallados.length} ${hallados.length === 1 ? "mensaje" : "mensajes"}`
      : "No encontramos mensajes con esa búsqueda. Prueba con otra palabra o quita un filtro.";
  };
  form.addEventListener("submit", (evento) => evento.preventDefault());
  form.addEventListener("input", () => {
    visibles = tanda;
    pintar();
  });
  mas.addEventListener("click", () => {
    const antes = visibles;
    visibles += tanda;
    pintar();
    lista.children[antes]?.querySelector("a").focus({ preventScroll: true });
  });
  form.hidden = false;
  pintar();
};

const estreno = document.querySelector(".estreno");
if (estreno) {
  fetch(new URL("data/sermons.json", raizAssets), { cache: "no-cache" })
    .then((respuesta) => (respuesta.ok ? respuesta.json() : Promise.reject(new Error(respuesta.status))))
    .then(({ videos }) => {
      pintarEstreno(estreno, videos[0]);
      const lista = document.querySelector(".mensajes");
      const form = document.querySelector(".buscador");
      if (form) iniciarBuscador(form, lista, videos.slice(1));
      else lista.replaceChildren(...videos.slice(1, 4).map(crearMensaje));
    })
    // Si algo falla queda visible el enlace al canal que ya está en la página.
    .catch((error) => console.warn("No se pudieron cargar las predicaciones", error));
}

/* ---------- Planear la visita ---------- */

const horas = document.querySelector(".horas");
if (horas) {
  const invitacion = document.querySelector(".invitacion");
  const calendario = invitacion.querySelector("[data-calendario]");
  const whatsapp = invitacion.querySelector("[data-whatsapp]");
  let archivo = "";

  const actualizar = () => {
    const elegida = horas.querySelector(":checked");
    const [h, m] = elegida.value.split(":").map(Number);
    const culto = proximoCulto();
    const llegada = culto + (h * 60 + m - 630) * MINUTO;
    const hora = elegida.value.replace(/^0/, "");
    invitacion.querySelector("[data-llegada]").textContent = `Llegas a las ${hora} a. m.`;
    whatsapp.href = `https://wa.me/573502152394?text=${encodeURIComponent(
      `Hola, quiero visitar Sendas de Gracia el ${fechaDelCulto()}. Pienso llegar a las ${hora} a. m.`,
    )}`;
    const sello = (t) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Sendas de Gracia//Visita//ES",
      "BEGIN:VEVENT",
      `UID:visita-${culto}@sendasdegracia`,
      `DTSTAMP:${sello(Date.now())}`,
      `DTSTART:${sello(llegada)}`,
      `DTEND:${sello(culto + 120 * MINUTO)}`,
      "SUMMARY:Visita a Sendas de Gracia",
      "LOCATION:Cl. 30 Sur #43a - 62\\, Envigado\\, Antioquia",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    URL.revokeObjectURL(archivo);
    archivo = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    calendario.href = archivo;
  };
  calendario.hidden = false;
  horas.addEventListener("change", actualizar);
  actualizar();
}
