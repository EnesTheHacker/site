#!/usr/bin/env bash
# Go ile yazılmış bağlantı motorunu (android/core) Android kütüphanesine çevirir:
# android/app/libs/core.aar. Uygulamayı derlemeden önce bir kez çalıştırılır.
#
#   android/scripts/build-core.sh [hedefler]
#
# Hedefler boşsa telefonlar için derler. Emülatör için: android/amd64
# Gerekenler: Go 1.21+ (gereken sürümü kendisi indirir), Android SDK ve NDK.
set -euo pipefail
cd "$(dirname "$0")/../core"

targets=${1:-android/arm64,android/arm}
ndk=30.0.14904198
mobile=v0.0.0-20261210021432-8278c22f72ca

export ANDROID_HOME=${ANDROID_HOME:-/opt/android-sdk}
export ANDROID_NDK_HOME=${ANDROID_NDK_HOME:-$ANDROID_HOME/ndk/$ndk}
if [ ! -d "$ANDROID_NDK_HOME" ]; then
  echo "NDK bulunamadı: $ANDROID_NDK_HOME (sdkmanager \"ndk;$ndk\")" >&2
  exit 1
fi

bin=$(go env GOPATH)/bin
export PATH=$bin:$PATH
go install golang.org/x/mobile/cmd/gomobile@$mobile golang.org/x/mobile/cmd/gobind@$mobile

../scripts/patch-quic.sh

mkdir -p ../app/libs
# -s -w: hata ayıklama tablolarını atar (APK küçülür); çökme dökümleri yine okunur.
gomobile bind -target="$targets" -androidapi 24 -javapkg io.github.enesthehacker.tunel \
  -trimpath -ldflags="-s -w" -o ../app/libs/core.aar .
rm -f ../app/libs/core-sources.jar
ls -l ../app/libs/core.aar
