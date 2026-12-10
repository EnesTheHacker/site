#!/usr/bin/env bash
# Builds Üç Aylar Defteri as a signed APK, without Gradle.
# Needs a JDK (17 or later), python3, zip, Android build-tools 35 and the API 35 platform:
#   ANDROID_JAR=.../platforms/android-35/android.jar
#   BUILD_TOOLS=.../build-tools/35.0.1
#   KEYSTORE=/somewhere/safe/ucaylar.jks KS_PASS=...   (the keystore is created on first use;
#   keep it outside this public repository and sign every later version with the same one)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="${OUT:-$here/build}"
: "${ANDROID_JAR:?set ANDROID_JAR}" "${BUILD_TOOLS:?set BUILD_TOOLS}" "${KEYSTORE:?set KEYSTORE}" "${KS_PASS:?set KS_PASS}"
version_code="${VERSION_CODE:-1}"
version_name="${VERSION_NAME:-1.0}"
rm -rf "$out"
mkdir -p "$out/assets" "$out/gen" "$out/classes"

# 1. The page, with its fonts inlined so the app works offline
python3 "$here/make_assets.py" "$here/../index.html" "$here/fonts" "$out/assets"

# 2. Resources and manifest
"$BUILD_TOOLS/aapt2" compile --dir "$here/res" -o "$out/res.zip"
"$BUILD_TOOLS/aapt2" link -o "$out/base.apk" -I "$ANDROID_JAR" --manifest "$here/AndroidManifest.xml" \
  -A "$out/assets" --java "$out/gen" --min-sdk-version 24 --target-sdk-version 35 \
  --version-code "$version_code" --version-name "$version_name" "$out/res.zip"

# 3. Code
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$ANDROID_JAR" \
  -d "$out/classes" $(find "$here/src" "$out/gen" -name '*.java')
"$BUILD_TOOLS/d8" --release --min-api 24 --lib "$ANDROID_JAR" --output "$out" $(find "$out/classes" -name '*.class')

# 4. Package, align, sign
cp "$out/base.apk" "$out/unsigned.apk"
(cd "$out" && zip -q -j unsigned.apk classes.dex)
"$BUILD_TOOLS/zipalign" -f -p 4 "$out/unsigned.apk" "$out/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -alias ucaylar -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Uc Aylar Defteri" -storepass "$KS_PASS" -keypass "$KS_PASS"
fi
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KS_PASS --out "$out/ucaylar.apk" "$out/aligned.apk"
"$BUILD_TOOLS/apksigner" verify "$out/ucaylar.apk"
echo "APK: $out/ucaylar.apk"
