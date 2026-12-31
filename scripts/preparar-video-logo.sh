#!/usr/bin/env bash
# Prepara el video del logo para la portada a partir del original horizontal (1920x1080, con audio).
# Uso: scripts/preparar-video-logo.sh original.mp4 [inicio] [plano]
#   inicio: segundo en que empieza el tramo que corre en silencio (7.1)
#   plano:  segundo en que el 3D termina de volverse el logo plano (13.2)
# Después de reemplazar el video, sube el número de VERSION_VIDEO en assets/senda.js.
set -euo pipefail
original=$1
inicio=${2:-7.1}
plano=${3:-13.2}
salida="$(cd "$(dirname "$0")/.." && pwd)/assets/video"
mkdir -p "$salida"

calc() { awk "BEGIN {print $1}"; }
ff() { ffmpeg -nostdin -v error -y "$@"; }
# La transferencia sRGB hace que Safari muestre el marfil del video igual al de la página.
h264=(-c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart -color_trc iec61966-2-1 -map_metadata -1
  -x264-params "aq-mode=3:aq-strength=1.3:colorprim=bt709:transfer=iec61966-2-1:colormatrix=bt709")

ancho="setsar=1,scale=1440:810"
alto="crop=864:1080:528:0,scale=720:900" # 4:5 para celular; el logo final cabe completo
# Entibia la luz para que los blancos del video sean del tono de la página.
tono="colorchannelmixer=rr=1.012:gg=1:bb=0.985"
# Se cambia el grano original, que pesa mucho, por uno muy fino que evita bloques en los degradados.
grano="noise=c0s=3:c0f=t"
# Lleva el fondo claro del logo plano al marfil exacto del sitio (#F7F3EA), sin viñeta ni recuadro.
marfil="lutrgb=r='min(val*247/234,247)':g='min(val*243/231,243)':b='min(val*234/223,234)'"
rgb="scale=in_color_matrix=bt709:in_range=tv,format=gbrp"
yuv="scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"

filtro() { # $1: forma, $2: segundo del logo plano, $3: duración. El logo se queda 1 s más, se desvanece y vuelve a empezar.
  local fin medida=${1##*=}
  fin=$(calc "$3 + 1 - 0.7")
  echo "[0:v]hqdn3d=2:2:5:5,$1,split[a][b];[a]$grano,$rgb,$tono[escena];[b]$rgb,$marfil,format=gbrap,fade=t=in:st=$2:d=0.7:alpha=1[logo];color=0xF7F3EA:s=${medida/:/x}:r=30,format=gbrp[fondo];[escena][logo]overlay=format=gbrp:shortest=1,tpad=stop_mode=clone:stop_duration=1,format=gbrap,fade=t=in:d=0.5:alpha=1,fade=t=out:st=$fin:d=0.7:alpha=1[video];[fondo][video]overlay=format=gbrp:shortest=1,$yuv,setsar=1[v]"
}

total=$(ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 "$original")
tramo=$(calc "$total - $inicio")
plano_tramo=$(calc "$plano - $inicio")

# En iPhone la página no puede bajar el volumen: se deja en -20 LUFS dentro del archivo.
lufs=$(ffmpeg -nostdin -hide_banner -i "$original" -vn -af ebur128 -f null - 2>&1 | awk '/I:/ {v=$2} END {print v}')
audio=(-map 0:a -af "volume=$(calc "-20 - ($lufs)")dB,afade=t=in:d=0.08" -c:a aac -b:a 128k)

ff -ss "$inicio" -i "$original" -filter_complex "$(filtro "$ancho" "$plano_tramo" "$tramo")" -map "[v]" "${h264[@]}" -crf 30 "$salida/logo-tramo-ancho.mp4" &
ff -ss "$inicio" -i "$original" -filter_complex "$(filtro "$alto" "$plano_tramo" "$tramo")" -map "[v]" "${h264[@]}" -crf 29 "$salida/logo-tramo-alto.mp4" &
ff -i "$original" -filter_complex "$(filtro "$ancho" "$plano" "$total")" -map "[v]" "${audio[@]}" "${h264[@]}" -crf 27 "$salida/logo-completo-ancho.mp4" &
ff -i "$original" -filter_complex "$(filtro "$alto" "$plano" "$total")" -map "[v]" "${audio[@]}" "${h264[@]}" -crf 26 "$salida/logo-completo-alto.mp4" &
for forma in ancho alto; do
  ff -sseof -0.2 -i "$original" -frames:v 1 -vf "${!forma},$rgb,$marfil" -c:v libwebp -quality 86 "$salida/logo-fin-$forma.webp" &
done
for tarea in $(jobs -p); do wait "$tarea"; done
ls -l "$salida"
