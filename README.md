# Sendas de Gracia

Sitio web estático para la iglesia Sendas de Gracia. El repo busca mantenerse sencillo: páginas claras, contenido en español y una estructura sin ruido. GitHub Pages publica `main`, `feature/**` y `hotfix/**`, y refresca diariamente el feed de predicaciones desde YouTube.

## Página publicada

[Ver la página final](https://juandaa2225.github.io/sendas-de-gracia/)

## Estructura

- `index.html`: portada principal.
- `nosotros/`, `predicaciones/`, `ministerios/`, `recursos/`, `visitanos/`: páginas públicas principales.
- `recursos/blog/`: reservado para artículos futuros; no está en el menú ni en buscadores.
- `recursos/declaracion-doctrinal/`: declaración doctrinal con índice y citas.
- `styles.css`: estilos compartidos por todas las páginas.
- `assets/site.js`: menú, revelados, próximo culto, predicaciones con buscador y plan de visita.
- `assets/senda.css` y `assets/senda.js`: portada animada y recorrido "Tu domingo", solo para el inicio.
- `assets/data/sermons.json`: archivo de predicaciones. Sus títulos y pasajes se pueden corregir a mano; la actualización solo agrega mensajes nuevos.
- `assets/fonts/`: tipografías servidas desde el propio sitio.
- `assets/images/web/`: fotos en WebP y dos tamaños; las páginas solo usan estas.
- `assets/video/`: video del logo para el inicio, generado con `scripts/preparar-video-logo.sh`.
- `assets/icons/` y `assets/images/`: recursos visuales usados por el sitio.
- `scripts/update-youtube-feed.mjs`: actualiza el JSON de predicaciones.
- `docs/`: guía de diseño y notas de setup para agentes.

## Guía de diseño

La dirección visual vive en [docs/design-guide.md](docs/design-guide.md). Úsala como fuente de verdad para paleta, tono, estructura, tipografías y criterios visuales.

## Desarrollo local

Levanta un servidor local desde la raíz del repo:

```bash
python3 -m http.server 8000
```

Luego visita `http://localhost:8000`.

Para refrescar predicaciones localmente:

```bash
node scripts/update-youtube-feed.mjs
```

## Deploy

El deploy está configurado con GitHub Actions en `.github/workflows/deploy-pages.yml`. El workflow actualiza el feed de YouTube antes de subir el artefacto y corre también una vez al día. Las predicaciones que ya salieron del feed (YouTube solo entrega las 15 más recientes) se conservan en una caché del workflow.

GitHub apaga los workflows programados después de 60 días sin actividad en el repo. El propio workflow se renueva en cada corrida diaria; si aun así aparece desactivado, actívalo en Actions → Deploy static content to Pages → Enable workflow.

Al cambiar CSS o JS, sube el valor de `?v=` en los HTML para que los navegadores no usen la versión anterior.
