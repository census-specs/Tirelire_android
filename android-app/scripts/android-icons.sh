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

# 5. Aperçus graphiques des widgets Android (pour le sélecteur sur Android < 12)
cat > "$TMP/preview_compact.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 190" width="320" height="190">
  <defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0C2418"/><stop offset="0.55" stop-color="#123B27"/><stop offset="1" stop-color="#216140"/></linearGradient></defs>
  <rect x="4" y="4" width="312" height="182" rx="28" fill="url(#g1)" stroke="#BDE9CD" stroke-opacity="0.28" stroke-width="2"/>
  <rect x="20" y="20" width="34" height="34" rx="11" fill="#BDE9CD" fill-opacity="0.18"/>
  <text x="64" y="42" fill="#E8F5ED" font-family="sans-serif" font-size="16" font-weight="700">Tirelire</text>
  <rect x="242" y="24" width="58" height="24" rx="12" fill="#BDE9CD" fill-opacity="0.22"/>
  <text x="271" y="40" text-anchor="middle" fill="#E5FAED" font-family="sans-serif" font-size="13" font-weight="700">68%</text>
  <text x="20" y="76" fill="#9ECDB1" font-family="sans-serif" font-size="11" font-weight="700">TOTAL ÉPARGNÉ</text>
  <text x="20" y="106" fill="#FFFFFF" font-family="sans-serif" font-size="28" font-weight="800">245 000 FCFA</text>
  <text x="20" y="126" fill="#BDE9CD" font-family="sans-serif" font-size="12">Caisse : 35 000 FCFA</text>
  <rect x="20" y="136" width="280" height="7" rx="3.5" fill="#FFFFFF" fill-opacity="0.2"/>
  <rect x="20" y="136" width="190" height="7" rx="3.5" fill="#BDE9CD"/>
  <rect x="20" y="152" width="136" height="26" rx="13" fill="#2E7D52"/>
  <text x="88" y="169" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="12" font-weight="700">+ Ajouter</text>
  <rect x="164" y="152" width="136" height="26" rx="13" fill="#FFFFFF" fill-opacity="0.16"/>
  <text x="232" y="169" text-anchor="middle" fill="#E8F5ED" font-family="sans-serif" font-size="12" font-weight="700">Caisse</text>
</svg>
SVG

cat > "$TMP/preview_dashboard.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 210" width="380" height="210">
  <defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0C2418"/><stop offset="0.55" stop-color="#123B27"/><stop offset="1" stop-color="#216140"/></linearGradient></defs>
  <rect x="4" y="4" width="372" height="202" rx="28" fill="url(#g2)" stroke="#BDE9CD" stroke-opacity="0.28" stroke-width="2"/>
  <rect x="20" y="18" width="34" height="34" rx="11" fill="#BDE9CD" fill-opacity="0.18"/>
  <text x="64" y="34" fill="#FFFFFF" font-family="sans-serif" font-size="15" font-weight="700">Tirelire</text>
  <text x="64" y="49" fill="#9ECDB1" font-family="sans-serif" font-size="10">Tableau de bord</text>
  <rect x="298" y="22" width="62" height="26" rx="13" fill="#BDE9CD" fill-opacity="0.22"/>
  <text x="329" y="39" text-anchor="middle" fill="#E8FAF0" font-family="sans-serif" font-size="13" font-weight="700">68%</text>
  <text x="20" y="84" fill="#FFFFFF" font-family="sans-serif" font-size="28" font-weight="800">245 000 FCFA</text>
  <text x="360" y="82" text-anchor="end" fill="#BDE9CD" font-family="sans-serif" font-size="11">4 projets en cours</text>
  <rect x="20" y="96" width="340" height="7" rx="3.5" fill="#FFFFFF" fill-opacity="0.2"/>
  <rect x="20" y="96" width="232" height="7" rx="3.5" fill="#BDE9CD"/>
  <rect x="20" y="114" width="112" height="44" rx="13" fill="#FFFFFF" fill-opacity="0.14"/>
  <text x="30" y="131" fill="#9ECDB1" font-family="sans-serif" font-size="10">Caisse</text>
  <text x="30" y="149" fill="#FFFFFF" font-family="sans-serif" font-size="13" font-weight="700">35 000 F</text>
  <rect x="139" y="114" width="112" height="44" rx="13" fill="#FFFFFF" fill-opacity="0.14"/>
  <text x="149" y="131" fill="#9ECDB1" font-family="sans-serif" font-size="10">Ce mois</text>
  <text x="149" y="149" fill="#FFFFFF" font-family="sans-serif" font-size="13" font-weight="700">25 000 F</text>
  <rect x="258" y="114" width="102" height="44" rx="13" fill="#FFFFFF" fill-opacity="0.14"/>
  <text x="268" y="131" fill="#9ECDB1" font-family="sans-serif" font-size="10">Objectifs</text>
  <text x="268" y="149" fill="#FFFFFF" font-family="sans-serif" font-size="13" font-weight="700">2/4</text>
  <rect x="20" y="168" width="118" height="28" rx="14" fill="#2E7D52"/>
  <text x="79" y="186" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="12" font-weight="700">+ Ajouter</text>
  <rect x="146" y="168" width="106" height="28" rx="14" fill="#FFFFFF" fill-opacity="0.16"/>
  <text x="199" y="186" text-anchor="middle" fill="#E8F5ED" font-family="sans-serif" font-size="12" font-weight="700">Caisse</text>
  <rect x="260" y="168" width="100" height="28" rx="14" fill="#FFFFFF" fill-opacity="0.16"/>
  <text x="310" y="186" text-anchor="middle" fill="#E8F5ED" font-family="sans-serif" font-size="12" font-weight="700">Défi</text>
</svg>
SVG

cat > "$TMP/preview_project.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 116" width="360" height="116">
  <defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#102F20"/><stop offset="1" stop-color="#1D5437"/></linearGradient></defs>
  <rect x="4" y="4" width="352" height="108" rx="26" fill="url(#g3)" stroke="#BDE9CD" stroke-opacity="0.28" stroke-width="2"/>
  <rect x="20" y="18" width="34" height="34" rx="11" fill="#BDE9CD" fill-opacity="0.18"/>
  <text x="64" y="34" fill="#FFFFFF" font-family="sans-serif" font-size="15" font-weight="700">Nouvelle Télé</text>
  <text x="64" y="50" fill="#9ECDB1" font-family="sans-serif" font-size="11">Reste 18 000 FCFA</text>
  <circle cx="322" cy="35" r="18" fill="#2E7D52"/>
  <text x="322" y="42" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="22" font-weight="700">+</text>
  <rect x="20" y="68" width="276" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.2"/>
  <rect x="20" y="68" width="204" height="8" rx="4" fill="#BDE9CD"/>
  <text x="340" y="76" text-anchor="end" fill="#BDE9CD" font-family="sans-serif" font-size="13" font-weight="700">74%</text>
  <text x="20" y="96" fill="#FFFFFF" font-family="sans-serif" font-size="12" font-weight="700">52 000 FCFA</text>
  <text x="340" y="96" text-anchor="end" fill="#BDE9CD" font-family="sans-serif" font-size="11">Défi · Sem. 12</text>
</svg>
SVG

render_svg "$TMP/preview_compact.svg" "$RES/drawable/widget_preview_compact.png" 320 190
render_svg "$TMP/preview_dashboard.svg" "$RES/drawable/widget_preview_dashboard.png" 380 210
render_svg "$TMP/preview_project.svg" "$RES/drawable/widget_preview_project.png" 360 116

echo "Icônes adaptatives, icône de notification, écrans de démarrage et aperçus widgets générés avec succès."
