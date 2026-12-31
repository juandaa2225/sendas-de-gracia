#!/usr/bin/env bash
# Prepara el video del logo para la portada a partir del original horizontal (1920x1080, con audio).
# Uso: scripts/preparar-video-logo.sh original.mp4 [segundo en que empieza el tramo automático]
# Después de reemplazar el video, sube el número de VERSION_VIDEO en assets/senda.js.
set -euo pipefail
original=$1
inicio=${2:-7.1}
salida="$(cd "$(dirname "$0")/.." && pwd)/assets/video"
mkdir -p "$salida"

# El video se repite: el logo se queda un momento, se desvanece en el marfil del sitio y vuelve a empezar.
pausa=2
marfil=0xF7F3EA
dura() { ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 "$1"; }
ciclo() { # $1: duración del trozo de video
  echo "tpad=stop_mode=clone:stop_duration=$pausa,fade=t=in:d=0.5:color=$marfil,fade=t=out:st=$(awk "BEGIN {print $1 + $pausa - 0.7}"):d=0.7:color=$marfil"
}

ff() { ffmpeg -nostdin -v error -y "$@"; }
h264=(-c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart -map_metadata -1
  -x264-params "aq-mode=3:aq-strength=1.3:colorprim=bt709:transfer=bt709:colormatrix=bt709")
# Se cambia el grano original, que pesa mucho, por uno muy fino que evita bloques en los degradados.
limpio="hqdn3d=2:2:5:5"
grano="noise=alls=3:allf=t"
ancho="$limpio,scale=1440:810,$grano"
alto="crop=864:1080:528:0,$limpio,scale=720:900,$grano" # 4:5 para celular; el logo final cabe completo

total=$(dura "$original")
ciclo_tramo=$(ciclo "$(awk "BEGIN {print $total - $inicio}")")
ciclo_completo=$(ciclo "$total")

# En iPhone la página no puede bajar el volumen: se deja en -20 LUFS dentro del archivo.
lufs=$(ffmpeg -nostdin -hide_banner -i "$original" -vn -af ebur128 -f null - 2>&1 | awk '/I:/ {v=$2} END {print v}')
audio=(-af "volume=$(awk "BEGIN {print -20 - ($lufs)}")dB,afade=t=in:d=0.08" -c:a aac -b:a 128k)

ff -ss "$inicio" -i "$original" -an -vf "$ciclo_tramo,$ancho" "${h264[@]}" -crf 30 "$salida/logo-tramo-ancho.mp4" &
ff -ss "$inicio" -i "$original" -an -vf "$ciclo_tramo,$alto" "${h264[@]}" -crf 29 "$salida/logo-tramo-alto.mp4" &
ff -i "$original" -vf "$ciclo_completo,$ancho" "${h264[@]}" -crf 26 "${audio[@]}" "$salida/logo-completo-ancho.mp4" &
ff -i "$original" -vf "$ciclo_completo,$alto" "${h264[@]}" -crf 26 "${audio[@]}" "$salida/logo-completo-alto.mp4" &
wait
for forma in ancho alto; do
  ff -sseof -0.2 -i "$original" -frames:v 1 -vf "${!forma%,$grano}" -c:v libwebp -quality 82 "$salida/logo-fin-$forma.webp"
done
ls -l "$salida"
