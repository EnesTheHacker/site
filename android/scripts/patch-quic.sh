#!/usr/bin/env bash
# QUIC kütüphanesinin (quic-go) iki sayısını büyütülmüş bir kopyasını core/build içine
# koyar; core/go.work sayesinde motor hem denenirken hem derlenirken bu kopyayı kullanır.
#
# Neden: quic-go okunmayı bekleyen en çok 32 (akış) ve 128 (bağlantı) paket saklar,
# sığmayanı atar. Telefon bir an meşgul olunca paketler kayboluyor, indirme hızı
# çöküyordu. Bunun bir ayarı yok. Ağda görünen davranış değişmez.
set -euo pipefail
cd "$(dirname "$0")/../core"
rm -rf build/quic-go go.work go.work.sum
go mod download github.com/quic-go/quic-go
mkdir -p build
cp -r "$(go list -m -f '{{.Dir}}' github.com/quic-go/quic-go)" build/quic-go
chmod -R u+w build/quic-go

grow() { # dosya, sabitin adı, eski değer, yeni değer
  local f=build/quic-go/$1
  if [ "$(grep -cE "^[[:space:]a-z]*$2 *= $3\$" "$f")" != 1 ]; then
    echo "quic-go değişmiş: $1 içinde $2 = $3 bulunamadı" >&2
    exit 1
  fi
  sed -E "s/^([[:space:]a-z]*$2 *= )$3\$/\1$4/" "$f" > "$f.new"
  mv "$f.new" "$f"
}
grow datagram_queue.go maxDatagramRcvQueueLen 128 1024
grow http3/state_tracking_stream.go streamDatagramQueueLen 32 1024

go work init .
go work edit -replace github.com/quic-go/quic-go=./build/quic-go
