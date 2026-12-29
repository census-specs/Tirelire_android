#!/usr/bin/env python3
"""Configure le projet Android Capacitor généré pour Tirelire :
1. Injecte capacitor-bridge.js dans www/index.html
2. Ajoute les permissions Android (notifications, vibrations, boot, alarme, réseau)
3. Ajoute les raccourcis d'icône Android (shortcuts.xml) + deep-link intent-filter
4. Synchronise versionName / versionCode depuis APP_VERSION (index.html)
5. Active la signature Release si les secrets ANDROID_KEYSTORE_* sont fournis
"""
import os
import re
import pathlib
import xml.etree.ElementTree as ET

APP_ROOT = pathlib.Path(__file__).resolve().parent.parent
REPO_ROOT = APP_ROOT.parent
WWW_INDEX = APP_ROOT / "www" / "index.html"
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


def read_app_version():
    idx = REPO_ROOT / "index.html"
    if idx.exists():
        m = re.search(r"const\s+APP_VERSION\s*=\s*['\"]([^'\"]+)['\"]", idx.read_text(encoding="utf-8"))
        if m:
            return m.group(1)
    return "4.5"


def write_shortcuts():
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

    # Ajouter les libellés français des raccourcis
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
</resources>
"""
    strings_path.write_text(strings_xml, encoding="utf-8")
    print("Raccourcis d'icône Android (shortcuts.xml) créés.")


def patch_manifest():
    if not MANIFEST.exists():
        raise FileNotFoundError(f"Introuvable: {MANIFEST}")

    tree = ET.parse(MANIFEST)
    root = tree.getroot()
    name_attr = f"{{{ANDROID_NS}}}name"

    permissions = [
        "android.permission.INTERNET",
        "android.permission.POST_NOTIFICATIONS",
        "android.permission.VIBRATE",
        "android.permission.RECEIVE_BOOT_COMPLETED",
        "android.permission.WAKE_LOCK",
        "android.permission.SCHEDULE_EXACT_ALARM",
    ]
    existing_perms = {
        el.attrib.get(name_attr)
        for el in root.findall("uses-permission")
    }
    for perm in permissions:
        if perm not in existing_perms:
            el = ET.Element("uses-permission", {name_attr: perm})
            root.append(el)

    app_el = root.find("application")
    if app_el is not None:
        app_el.set(f"{{{ANDROID_NS}}}allowBackup", "true")
        app_el.set(f"{{{ANDROID_NS}}}usesCleartextTraffic", "false")
        app_el.set(f"{{{ANDROID_NS}}}icon", "@mipmap/ic_launcher")
        app_el.set(f"{{{ANDROID_NS}}}roundIcon", "@mipmap/ic_launcher_round")

        # Métadonnées pour l'icône et la couleur par défaut des notifications
        notif_metas = {
            "com.google.firebase.messaging.default_notification_icon": f"{{{ANDROID_NS}}}resource",
            "com.google.firebase.messaging.default_notification_color": f"{{{ANDROID_NS}}}resource",
        }
        existing_meta = {m.attrib.get(name_attr): m for m in app_el.findall("meta-data")}
        for meta_name, attr_key in notif_metas.items():
            val = "@drawable/ic_stat_tirelire" if "icon" in meta_name else "@color/ic_launcher_background"
            if meta_name in existing_meta:
                existing_meta[meta_name].set(attr_key, val)
            else:
                ET.SubElement(app_el, "meta-data", {name_attr: meta_name, attr_key: val})

        # Configurer MainActivity : raccourcis + deep-link + mode de lancement
        for act in app_el.findall("activity"):
            if act.attrib.get(name_attr, "").endswith("MainActivity"):
                act.set(f"{{{ANDROID_NS}}}exported", "true")
                act.set(f"{{{ANDROID_NS}}}launchMode", "singleTask")

                has_shortcuts_meta = any(
                    m.attrib.get(name_attr) == "android.app.shortcuts"
                    for m in act.findall("meta-data")
                )
                if not has_shortcuts_meta:
                    ET.SubElement(
                        act,
                        "meta-data",
                        {
                            name_attr: "android.app.shortcuts",
                            f"{{{ANDROID_NS}}}resource": "@xml/shortcuts",
                        },
                    )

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

    ET.indent(tree, space="    ")
    tree.write(MANIFEST, encoding="utf-8", xml_declaration=True)
    print("AndroidManifest.xml configuré (permissions, notifications, icônes, raccourcis).")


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
    print(f"build.gradle mis à jour : versionName={version_name}, versionCode={version_code}")


def main():
    inject_bridge()
    write_shortcuts()
    patch_manifest()
    patch_gradle()


if __name__ == "__main__":
    main()
