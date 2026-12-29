#!/usr/bin/env python3
"""Configure le projet Android Capacitor généré pour Tirelire :
1. Injecte capacitor-bridge.js avant la DERNIÈRE balise </body> de www/index.html
2. Copie les classes natives Java (biométrie + 3 widgets Android + MainActivity)
3. Copie les ressources XML des widgets (layouts, drawables, widget-info)
4. Ajoute les permissions Android (notifications, biométrie, vibrations, boot, alarme, réseau)
5. Enregistre les 3 AppWidgetProviders et les raccourcis d'icône (shortcuts.xml)
6. Synchronise versionName / versionCode depuis APP_VERSION (index.html)
7. Ajoute androidx.biometric:biometric:1.1.0 et la signature Release optionnelle dans build.gradle
"""
import os
import re
import shutil
import pathlib
import xml.etree.ElementTree as ET

APP_ROOT = pathlib.Path(__file__).resolve().parent.parent
REPO_ROOT = APP_ROOT.parent
NATIVE_DIR = APP_ROOT / "native"
WWW_INDEX = APP_ROOT / "www" / "index.html"
JAVA_DIR = APP_ROOT / "android" / "app" / "src" / "main" / "java" / "com" / "valdeze" / "tirelire"
MANIFEST = APP_ROOT / "android" / "app" / "src" / "main" / "AndroidManifest.xml"
RES_DIR = APP_ROOT / "android" / "app" / "src" / "main" / "res"
GRADLE = APP_ROOT / "android" / "app" / "build.gradle"

ANDROID_NS = "http://schemas.android.com/apk/res/android"
ET.register_namespace("android", ANDROID_NS)


def inject_bridge():
    if not WWW_INDEX.exists():
        raise FileNotFoundError(f"Introuvable: {WWW_INDEX}")
    html = WWW_INDEX.read_text(encoding="utf-8")
    tag = '<script src="capacitor-bridge.js"></script>'
    if tag not in html:
        pos = html.lower().rfind("</body>")
        if pos != -1:
            html = html[:pos] + f"{tag}\n" + html[pos:]
        else:
            html += f"\n{tag}\n"
        WWW_INDEX.write_text(html, encoding="utf-8")
        print("Pont capacitor-bridge.js injecté juste avant la balise </body> finale.")


def copy_native_sources():
    if not NATIVE_DIR.exists():
        print("Dossier native/ introuvable, étape ignorée.")
        return

    JAVA_DIR.mkdir(parents=True, exist_ok=True)
    for jf in sorted(NATIVE_DIR.glob("*.java")):
        shutil.copy2(jf, JAVA_DIR / jf.name)
    print("Classes Java natives copiées (biométrie + widgets + MainActivity).")

    native_res = NATIVE_DIR / "res"
    if native_res.exists():
        for src in native_res.rglob("*"):
            if src.is_file():
                rel = src.relative_to(native_res)
                dst = RES_DIR / rel
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(src, dst)
        print("Ressources XML des widgets copiées dans res/.")


def read_app_version():
    idx = REPO_ROOT / "index.html"
    if idx.exists():
        m = re.search(r"const\s+APP_VERSION\s*=\s*['\"]([^'\"]+)['\"]", idx.read_text(encoding="utf-8"))
        if m:
            return m.group(1)
    return "4.5"


def write_shortcuts_and_strings():
    xml_dir = RES_DIR / "xml"
    xml_dir.mkdir(parents=True, exist_ok=True)
    shortcuts_xml = """<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
    <shortcut
        android:shortcutId="quick_add"
        android:enabled="true"
        android:icon="@mipmap/ic_launcher_round"
        android:shortcutShortLabel="@string/shortcut_add_short"
        android:shortcutLongLabel="@string/shortcut_add_long">
        <intent
            android:action="android.intent.action.VIEW"
            android:targetPackage="com.valdeze.tirelire"
            android:targetClass="com.valdeze.tirelire.MainActivity"
            android:data="com.valdeze.tirelire://open?action=add" />
    </shortcut>
    <shortcut
        android:shortcutId="open_cash"
        android:enabled="true"
        android:icon="@mipmap/ic_launcher_round"
        android:shortcutShortLabel="@string/shortcut_cash_short"
        android:shortcutLongLabel="@string/shortcut_cash_long">
        <intent
            android:action="android.intent.action.VIEW"
            android:targetPackage="com.valdeze.tirelire"
            android:targetClass="com.valdeze.tirelire.MainActivity"
            android:data="com.valdeze.tirelire://open?action=cash" />
    </shortcut>
    <shortcut
        android:shortcutId="open_challenge"
        android:enabled="true"
        android:icon="@mipmap/ic_launcher_round"
        android:shortcutShortLabel="@string/shortcut_challenge_short"
        android:shortcutLongLabel="@string/shortcut_challenge_long">
        <intent
            android:action="android.intent.action.VIEW"
            android:targetPackage="com.valdeze.tirelire"
            android:targetClass="com.valdeze.tirelire.MainActivity"
            android:data="com.valdeze.tirelire://open?action=challenge" />
    </shortcut>
</shortcuts>
"""
    (xml_dir / "shortcuts.xml").write_text(shortcuts_xml, encoding="utf-8")

    # Chaîne brute (r""") obligatoire pour préserver les échappements \' d'Android AAPT2
    strings_path = RES_DIR / "values" / "tirelire_strings.xml"
    strings_path.parent.mkdir(parents=True, exist_ok=True)
    strings_xml = r"""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="shortcut_add_short">Ajouter</string>
    <string name="shortcut_add_long">Ajouter de l\'argent</string>
    <string name="shortcut_cash_short">Caisse</string>
    <string name="shortcut_cash_long">Ma caisse</string>
    <string name="shortcut_challenge_short">Défi</string>
    <string name="shortcut_challenge_long">Défi du moment</string>

    <string name="widget_compact_label">Tirelire · Résumé &amp; Caisse</string>
    <string name="widget_compact_desc">Total épargné, caisse disponible et accès rapide</string>
    <string name="widget_dashboard_label">Tirelire · Tableau de bord</string>
    <string name="widget_dashboard_desc">Total, caisse, épargne du mois, objectifs et raccourcis</string>
    <string name="widget_project_label">Tirelire · Projet &amp; Défi</string>
    <string name="widget_project_desc">Avancement du projet prioritaire et défi du moment</string>

    <string name="widget_label_total">Total épargné</string>
    <string name="widget_label_dashboard">Tableau de bord</string>
    <string name="widget_tile_cash">Caisse</string>
    <string name="widget_tile_month">Ce mois</string>
    <string name="widget_tile_goals">Objectifs</string>
    <string name="widget_btn_add">+ Ajouter</string>
    <string name="widget_btn_cash">Caisse</string>
    <string name="widget_btn_challenge">Défi</string>
</resources>
"""
    strings_path.write_text(strings_xml, encoding="utf-8")
    print("Raccourcis d'icône et libellés français des widgets créés.")


def patch_manifest():
    if not MANIFEST.exists():
        raise FileNotFoundError(f"Introuvable: {MANIFEST}")

    tree = ET.parse(MANIFEST)
    root = tree.getroot()
    name_attr = f"{{{ANDROID_NS}}}name"
    label_attr = f"{{{ANDROID_NS}}}label"
    exported_attr = f"{{{ANDROID_NS}}}exported"
    resource_attr = f"{{{ANDROID_NS}}}resource"

    permissions = [
        "android.permission.INTERNET",
        "android.permission.POST_NOTIFICATIONS",
        "android.permission.USE_BIOMETRIC",
        "android.permission.USE_FINGERPRINT",
        "android.permission.VIBRATE",
        "android.permission.RECEIVE_BOOT_COMPLETED",
        "android.permission.WAKE_LOCK",
        "android.permission.SCHEDULE_EXACT_ALARM",
    ]
    existing_perms = {el.attrib.get(name_attr) for el in root.findall("uses-permission")}
    for perm in permissions:
        if perm not in existing_perms:
            root.append(ET.Element("uses-permission", {name_attr: perm}))

    app_el = root.find("application")
    if app_el is not None:
        app_el.set(f"{{{ANDROID_NS}}}allowBackup", "true")
        app_el.set(f"{{{ANDROID_NS}}}usesCleartextTraffic", "false")
        app_el.set(f"{{{ANDROID_NS}}}icon", "@mipmap/ic_launcher")
        app_el.set(f"{{{ANDROID_NS}}}roundIcon", "@mipmap/ic_launcher_round")

        notif_metas = {
            "com.google.firebase.messaging.default_notification_icon": "@drawable/ic_stat_tirelire",
            "com.google.firebase.messaging.default_notification_color": "@color/ic_launcher_background",
        }
        existing_meta = {m.attrib.get(name_attr): m for m in app_el.findall("meta-data")}
        for meta_name, val in notif_metas.items():
            if meta_name in existing_meta:
                existing_meta[meta_name].set(resource_attr, val)
            else:
                ET.SubElement(app_el, "meta-data", {name_attr: meta_name, resource_attr: val})

        # MainActivity : raccourcis + deep-link (com.valdeze.tirelire://open?action=...)
        for act in app_el.findall("activity"):
            if act.attrib.get(name_attr, "").endswith("MainActivity"):
                act.set(exported_attr, "true")
                act.set(f"{{{ANDROID_NS}}}launchMode", "singleTask")

                if not any(m.attrib.get(name_attr) == "android.app.shortcuts" for m in act.findall("meta-data")):
                    ET.SubElement(act, "meta-data", {name_attr: "android.app.shortcuts", resource_attr: "@xml/shortcuts"})

                has_scheme = any(
                    data.attrib.get(f"{{{ANDROID_NS}}}scheme") == "com.valdeze.tirelire"
                    for flt in act.findall("intent-filter")
                    for data in flt.findall("data")
                )
                if not has_scheme:
                    flt = ET.SubElement(act, "intent-filter")
                    ET.SubElement(flt, "action", {name_attr: "android.intent.action.VIEW"})
                    ET.SubElement(flt, "category", {name_attr: "android.intent.category.DEFAULT"})
                    ET.SubElement(flt, "category", {name_attr: "android.intent.category.BROWSABLE"})
                    ET.SubElement(
                        flt,
                        "data",
                        {
                            f"{{{ANDROID_NS}}}scheme": "com.valdeze.tirelire",
                            f"{{{ANDROID_NS}}}host": "open",
                        },
                    )

        # Enregistrer les 3 AppWidgetProviders
        widgets = [
            (".TirelireCompactWidget", "@string/widget_compact_label", "@xml/tirelire_widget_compact_info"),
            (".TirelireDashboardWidget", "@string/widget_dashboard_label", "@xml/tirelire_widget_dashboard_info"),
            (".TirelireProjectWidget", "@string/widget_project_label", "@xml/tirelire_widget_project_info"),
        ]
        existing_receivers = {r.attrib.get(name_attr) for r in app_el.findall("receiver")}
        for cls_name, label, meta_xml in widgets:
            if cls_name not in existing_receivers:
                rec = ET.SubElement(app_el, "receiver", {
                    name_attr: cls_name,
                    label_attr: label,
                    exported_attr: "true",
                })
                flt = ET.SubElement(rec, "intent-filter")
                ET.SubElement(flt, "action", {name_attr: "android.appwidget.action.APPWIDGET_UPDATE"})
                ET.SubElement(rec, "meta-data", {
                    name_attr: "android.appwidget.provider",
                    resource_attr: meta_xml,
                })

    ET.indent(tree, space="    ")
    tree.write(MANIFEST, encoding="utf-8", xml_declaration=True)
    print("AndroidManifest.xml configuré (permissions biométrie/notifications, 3 widgets, raccourcis).")


def patch_gradle():
    if not GRADLE.exists():
        print("build.gradle introuvable, étape ignorée.")
        return

    version_name = read_app_version()
    parts = [int(x) for x in re.findall(r"\d+", version_name)]
    while len(parts) < 3:
        parts.append(0)
    run_number = int(os.environ.get("GITHUB_RUN_NUMBER", "0") or "0")
    version_code = max(1, parts[0] * 10000 + parts[1] * 100 + parts[2] + run_number)

    text = GRADLE.read_text(encoding="utf-8")
    text = re.sub(r"versionCode\s+\d+", f"versionCode {version_code}", text, count=1)
    text = re.sub(r'versionName\s+"[^"]*"', f'versionName "{version_name}"', text, count=1)

    # Ajouter la dépendance AndroidX BiometricPrompt
    bio_dep = 'implementation "androidx.biometric:biometric:1.1.0"'
    if "androidx.biometric:biometric" not in text:
        text = re.sub(
            r"(dependencies\s*\{)",
            r"\1\n    " + bio_dep,
            text,
            count=1,
        )

    # Signature Release optionnelle si un keystore est fourni via les secrets GitHub
    if "signingConfigs" not in text and os.environ.get("ANDROID_KEYSTORE_PATH"):
        signing_block = """
    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }
"""
        text = re.sub(r"(android\s*\{)", r"\1\n" + signing_block, text, count=1)
        text = re.sub(
            r"(buildTypes\s*\{\s*release\s*\{)",
            r"\1\n            signingConfig signingConfigs.release",
            text,
            count=1,
        )

    GRADLE.write_text(text, encoding="utf-8")
    print(f"build.gradle mis à jour : versionName={version_name}, versionCode={version_code}, androidx.biometric ajouté.")


def main():
    inject_bridge()
    copy_native_sources()
    write_shortcuts_and_strings()
    patch_manifest()
    patch_gradle()


if __name__ == "__main__":
    main()
