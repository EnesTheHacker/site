#!/usr/bin/env bash
# Uygulamadaki "Açık kaynak lisansları" sayfasının metnini üretir:
# app/src/main/assets/lisanslar.txt. Motorun (android/core) kütüphaneleri değişince çalıştırılır.
set -euo pipefail
cd "$(dirname "$0")/../core"
out=../app/src/main/assets/lisanslar.txt

{
  echo "Tünel'in bağlantı motoru ve ekranı aşağıdaki açık kaynak projelerle yapıldı. Hepsine teşekkürler."
  echo
  echo "Android ekranı: AndroidX, Jetpack Compose, Kotlin ve kotlinx.coroutines (Apache License 2.0, metni en altta)."

  # Motora gerçekten giren modüller; sonda Go'nun kendisi ve gomobile.
  GOOS=android GOARCH=arm64 CGO_ENABLED=1 go list -deps \
    -f '{{with .Module}}{{if not .Main}}{{.Path}} {{.Version}} {{.Dir}}{{end}}{{end}}' . | sort -u |
  while read -r path version dir; do
    printf '\n\n%s %s\n\n' "$path" "$version"
    cat "$dir"/LICENSE*
  done
  printf '\n\nGo %s, golang.org/x/mobile\n\n' "$(go env GOVERSION | sed 's/^go//')"
  cat "$(go env GOROOT)/LICENSE"
  printf '\n\nApache License 2.0\n\n'
  cat ../scripts/apache-2.0.txt
} > "$out"
ls -l "$out"
