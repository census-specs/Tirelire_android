#!/usr/bin/env bash
# Génère l'ensemble complet des icônes Android pour Tirelire :
# - Icônes adaptatives Android 8+ (foreground + background + monochrome Android 13+)
# - Icônes classiques & rondes (mdpi → xxxhdpi)
# - Petite icône de notification (silhouette blanche transparente)
# - Écrans de démarrage (splash portrait & paysage #0E2A1C)
set -euo pipefail

RES="android/app/src/main/res"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Choix du moteur de rendu SVG → PNG
render_svg() {
  local in_svg="$1" out_png="$2" w="$3" h="$4"
  if command -v rsvg-convert >/dev/null 2>&1; then
    rsvg-convert -w "$w" -h "$h" "$in_svg" -o "$out_png"
  elif command -v magick >/dev/null 2>&1; then
    magick -background none -density 384 "$in_svg" -resize "${w}x${h}" "$out_png"
  elif command -v convert >/dev/null 2>&1; then
    convert -background none -density 384 "$in_svg" -resize "${w}x${h}" "$out_png"
  else
    echo "Erreur: installez librsvg2-bin (rsvg-convert) ou imagemagick (convert)." >&2
    exit 1
  fi
}

# 1. Sources SVG haute précision
cat > "$TMP/legacy.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
  <rect width="108" height="108" fill="#123B27"/>
  <g transform="translate(54 55.5) scale(3.0) translate(-12 -12.5)" fill="none" stroke="#BDE9CD" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.5 12.5A8.5 8.5 0 0 0 12 4H8a5 5 0 0 0-5 5v3.5A5 5 0 0 0 8 17.5h1v2a1.5 1.5 0 0 0 1.5 1.5h1A1.5 1.5 0 0 0 13 19.5v-2h3v2A1.5 1.5 0 0 0 17.5 21h1A1.5 1.5 0 0 0 20 19.5V16a8.4 8.4 0 0 0 .5-3.5Z"/>
    <circle cx="16" cy="11" r="1.15" fill="#BDE9CD" stroke="none"/>
  </g>
</svg>
SVG

cat > "$TMP/round.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
  <circle cx="54" cy="54" r="54" fill="#123B27"/>
  <g transform="translate(54 55.5) scale(3.0) translate(-12 -12.5)" fill="none" stroke="#BDE9CD" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.5 12.5A8.5 8.5 0 0 0 12 4H8a5 5 0 0 0-5 5v3.5A5 5 0 0 0 8 17.5h1v2a1.5 1.5 0 0 0 1.5 1.5h1A1.5 1.5 0 0 0 13 19.5v-2h3v2A1.5 1.5 0 0 0 17.5 21h1A1.5 1.5 0 0 0 20 19.5V16a8.4 8.4 0 0 0 .5-3.5Z"/>
    <circle cx="16" cy="11" r="1.15" fill="#BDE9CD" stroke="none"/>
  </g>
</svg>
SVG

# Zone sûre adaptative : 66/108 -> échelle 2.35 centrée dans 108x108
cat > "$TMP/foreground.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
  <g transform="translate(54 55) scale(2.35) translate(-12 -12.5)" fill="none" stroke="#BDE9CD" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.5 12.5A8.5 8.5 0 0 0 12 4H8a5 5 0 0 0-5 5v3.5A5 5 0 0 0 8 17.5h1v2a1.5 1.5 0 0 0 1.5 1.5h1A1.5 1.5 0 0 0 13 19.5v-2h3v2A1.5 1.5 0 0 0 17.5 21h1A1.5 1.5 0 0 0 20 19.5V16a8.4 8.4 0 0 0 .5-3.5Z"/>
    <circle cx="16" cy="11" r="1.2" fill="#BDE9CD" stroke="none"/>
  </g>
</svg>
SVG

cat > "$TMP/monochrome.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
  <g transform="translate(54 55) scale(2.35) translate(-12 -12.5)" fill="none" stroke="#FFFFFF" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.5 12.5A8.5 8.5 0 0 0 12 4H8a5 5 0 0 0-5 5v3.5A5 5 0 0 0 8 17.5h1v2a1.5 1.5 0 0 0 1.5 1.5h1A1.5 1.5 0 0 0 13 19.5v-2h3v2A1.5 1.5 0 0 0 17.5 21h1A1.5 1.5 0 0 0 20 19.5V16a8.4 8.4 0 0 0 .5-3.5Z"/>
    <circle cx="16" cy="11" r="1.2" fill="#FFFFFF" stroke="none"/>
  </g>
</svg>
SVG

# Petite icône de notification nette (contour blanc épais, fond transparent)
cat > "$TMP/notif_outline.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <g fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.5 12.5A8.5 8.5 0 0 0 12 4H8a5 5 0 0 0-5 5v3.5A5 5 0 0 0 8 17.5h1v2a1.5 1.5 0 0 0 1.5 1.5h1A1.5 1.5 0 0 0 13 19.5v-2h3v2A1.5 1.5 0 0 0 17.5 21h1A1.5 1.5 0 0 0 20 19.5V16a8.4 8.4 0 0 0 .5-3.5Z"/>
    <circle cx="16" cy="11" r="1.25" fill="#FFFFFF" stroke="none"/>
  </g>
</svg>
SVG

# 2. Icônes launcher (classique, ronde, adaptative, monochrome)
declare -A LEGACY_SIZES=( [mdpi]=48 [hdpi]=72 [xhdpi]=96 [xxhdpi]=144 [xxxhdpi]=192 )
declare -A FG_SIZES=( [mdpi]=108 [hdpi]=162 [xhdpi]=216 [xxhdpi]=324 [xxxhdpi]=432 )
declare -A NOTIF_SIZES=( [mdpi]=24 [hdpi]=36 [xhdpi]=48 [xxhdpi]=72 [xxxhdpi]=96 )

for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  mkdir -p "$RES/mipmap-$d" "$RES/drawable-$d"
  s=${LEGACY_SIZES[$d]}
  f=${FG_SIZES[$d]}
  n=${NOTIF_SIZES[$d]}

  render_svg "$TMP/legacy.svg" "$RES/mipmap-$d/ic_launcher.png" "$s" "$s"
  render_svg "$TMP/round.svg" "$RES/mipmap-$d/ic_launcher_round.png" "$s" "$s"
  render_svg "$TMP/foreground.svg" "$RES/mipmap-$d/ic_launcher_foreground.png" "$f" "$f"
  render_svg "$TMP/monochrome.svg" "$RES/mipmap-$d/ic_launcher_monochrome.png" "$f" "$f"
  render_svg "$TMP/notif_outline.svg" "$RES/drawable-$d/ic_stat_tirelire.png" "$n" "$n"
done

mkdir -p "$RES/drawable" "$RES/mipmap-anydpi-v26" "$RES/values"
render_svg "$TMP/notif_outline.svg" "$RES/drawable/ic_stat_tirelire.png" 96 96

# 3. Ressources XML adaptatives (Android 8+ & Android 13+ monochrome)
cat > "$RES/values/ic_launcher_background.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#123B27</color>
    <color name="tirelire_splash_bg">#0E2A1C</color>
</resources>
XML

cat > "$RES/mipmap-anydpi-v26/ic_launcher.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
XML

cat > "$RES/mipmap-anydpi-v26/ic_launcher_round.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
XML

# 4. Écrans de démarrage (splash) #0E2A1C avec logo centré
make_splash() {
  local out_png="$1" w="$2" h="$3"
  local min_dim=$(( w < h ? w : h ))
  local icon_size=$(( min_dim * 22 / 100 ))
  local x=$(( (w - icon_size) / 2 ))
  local y=$(( (h - icon_size) / 2 ))
  local cx=$(( w / 2 ))
  local cy=$(( h / 2 ))
  local r=$(( icon_size * 72 / 100 ))
  local svg="$TMP/splash_${w}x${h}.svg"
  local scale
  scale=$(awk -v sz="$icon_size" 'BEGIN { printf "%.4f", sz / 24.0 }')
  cat > "$svg" <<SVG
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 $w $h" width="$w" height="$h">
  <rect width="$w" height="$h" fill="#0E2A1C"/>
  <circle cx="$cx" cy="$cy" r="$r" fill="#123B27" stroke="#BDE9CD" stroke-opacity="0.18" stroke-width="$(( min_dim / 260 + 1 ))"/>
  <g transform="translate($cx $cy) scale($scale) translate(-12 -12.5)" fill="none" stroke="#BDE9CD" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.5 12.5A8.5 8.5 0 0 0 12 4H8a5 5 0 0 0-5 5v3.5A5 5 0 0 0 8 17.5h1v2a1.5 1.5 0 0 0 1.5 1.5h1A1.5 1.5 0 0 0 13 19.5v-2h3v2A1.5 1.5 0 0 0 17.5 21h1A1.5 1.5 0 0 0 20 19.5V16a8.4 8.4 0 0 0 .5-3.5Z"/>
    <circle cx="16" cy="11" r="1.15" fill="#BDE9CD" stroke="none"/>
  </g>
</svg>
SVG
  render_svg "$svg" "$out_png" "$w" "$h"
}

make_splash "$RES/drawable/splash.png" 480 800
for spec in "port-mdpi:320:480" "port-hdpi:480:800" "port-xhdpi:720:1280" "port-xxhdpi:960:1600" "port-xxxhdpi:1280:1920" \
            "land-mdpi:480:320" "land-hdpi:800:480" "land-xhdpi:1280:720" "land-xxhdpi:1600:960" "land-xxxhdpi:1920:1280"; do
  IFS=: read -r dir w h <<< "$spec"
  mkdir -p "$RES/drawable-$dir"
  make_splash "$RES/drawable-$dir/splash.png" "$w" "$h"
done

echo "Icônes adaptatives, icône de notification et écrans de démarrage générés avec succès."
