#!/usr/bin/env bash
# Builds BladeKing.apk.  Ubuntu: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
# Use your own key:  KEYSTORE=my.keystore KSPASS=secret ./build-apk.sh
set -euo pipefail
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
OUT=$(mktemp -d)
KEYSTORE=${KEYSTORE:-bladeking.keystore}
KSPASS=${KSPASS:-bladeking}
[ -f "$KEYSTORE" ] || keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KSPASS" -keypass "$KSPASS" -alias key -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Blade King"
mkdir -p "$OUT/assets" "$OUT/classes"
cp index.html style.css knives.js game.js "$OUT/assets/"
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$OUT/assets" -I "$JAR" -F "$OUT/unsigned.apk"
javac -nowarn --release 8 -cp "$JAR" -d "$OUT/classes" android/src/com/omar/bladeking/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$OUT/classes.dex" "$OUT/classes"
(cd "$OUT" && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass "pass:$KSPASS" --out BladeKing.apk "$OUT/aligned.apk"
apksigner verify BladeKing.apk && echo "OK: BladeKing.apk"
rm -rf "$OUT" BladeKing.apk.idsig
