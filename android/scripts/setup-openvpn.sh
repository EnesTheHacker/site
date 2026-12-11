#!/usr/bin/env bash
# OpenVPN motorunu hazırlar: ics-openvpn'i (OpenVPN for Android'in çekirdeği,
# GPLv2) sabit bir sürümde android/ics-openvpn klasörüne indirir ve Tünel'in
# kullanacağı kütüphane hâline getirir. Derlemeden önce bir kez çalıştır:
#
#   android/scripts/setup-openvpn.sh
#
# Klasör zaten varsa sadece sürümü kontrol edip yamaları yeniden uygular.
set -euo pipefail

TAG=v0.7.69
COMMIT=f669267e2547fddca04d0bc699739137085eb633
# Sadece OpenVPN 2 motoru derlenir; OpenVPN 3 (openvpn3, asio) gerekmez.
SUBMODULES=(openvpn openssl lz4 fmt mbedtls)

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="$ROOT/ics-openvpn"

if [ ! -d "$DEST/.git" ]; then
  git clone --depth 1 --branch "$TAG" https://github.com/schwabe/ics-openvpn "$DEST"
fi

cd "$DEST"
if [ "$(git rev-parse HEAD)" != "$COMMIT" ]; then
  echo "ics-openvpn beklenen sürümde değil ($TAG / $COMMIT). Klasörü silip yeniden çalıştır: rm -rf '$DEST'" >&2
  exit 1
fi

paths=()
for m in "${SUBMODULES[@]}"; do paths+=("main/src/main/cpp/$m"); done
git submodule update --init --depth 1 --jobs 4 -- "${paths[@]}"

# 1) Uygulama modülü yerine kütüphane modülü olarak derle (bizim derleme dosyamız).
cp "$ROOT/openvpn-lib.gradle.kts" main/build.gradle.kts

# 2) Arayüzsüz ("skeleton") derlemede OpenVPN 3'ü atla. ics-openvpn bunu derleme
#    klasörünün adından anlamaya çalışıyor, ama yeni Android Gradle eklentisinde
#    klasör adı değişti; yerine açık bir CMake ayarı (ICS_SKELETON) kullanıyoruz.
cmake=main/src/main/cpp/CMakeLists.txt
git checkout -- "$cmake"
before='if (NOT ${CMAKE_LIBRARY_OUTPUT_DIRECTORY} MATCHES "build/intermediates/cmake/.*skeleton.*/")'
count=$(grep -cF "$before" "$cmake" || true)
if [ "$count" != "2" ]; then
  echo "CMakeLists.txt beklenen biçimde değil ($count eşleşme), yama uygulanamadı." >&2
  exit 1
fi
python3 - "$cmake" "$before" <<'EOF'
import sys
path, before = sys.argv[1], sys.argv[2]
text = open(path).read().replace(before, 'if (NOT ICS_SKELETON)')
open(path, 'w').write(text)
EOF

echo "OpenVPN motoru hazır: $DEST ($TAG)"
