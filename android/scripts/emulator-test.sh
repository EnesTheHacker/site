#!/usr/bin/env bash
# Uygulamayı gerçek Android'de (emülatör) uçtan uca dener. Cloudflare'in yerinde bu
# bilgisayarda çalışan fakewarp durur; gerçek WARP'a bağlanılmaz.
#
#   android/scripts/emulator-test.sh <görüntü> <tunel.apk> <e2e.apk> <fakewarp>
#   örnek görüntü: "system-images;android-34;default;x86_64"
#
# Linux, KVM ve sudo ister; .github/workflows/android.yml çalıştırır.
# Ekran görüntüleri ve günlükler emulator-out/ klasörüne düşer.
set -euo pipefail
image=$1 app_apk=$2 e2e_apk=$3 fakewarp=$4
here=$(cd "$(dirname "$0")" && pwd)
app=io.github.enesthehacker.tunel
e2e=$app.e2e
out=$PWD/emulator-out
mkdir -p "$out"
export ANDROID_AVD_HOME=${ANDROID_AVD_HOME:-$HOME/.android/avd}
mkdir -p "$ANDROID_AVD_HOME"
tools=$ANDROID_HOME/cmdline-tools/latest/bin
adb=$ANDROID_HOME/platform-tools/adb

echo "::group::Emülatör kuruluyor"
yes | "$tools/sdkmanager" --licenses > /dev/null || true
"$tools/sdkmanager" --install emulator platform-tools "$image" > "$out/sdkmanager.txt" 2>&1 || { tail -20 "$out/sdkmanager.txt"; exit 1; }
echo no | "$tools/avdmanager" create avd -n tunel -k "$image" -d pixel_5 --force
echo "::endgroup::"

echo "::group::Sahte Cloudflare"
sudo "$fakewarp" -user "$(id -un)" -ca "$out/ca.pem" > "$out/fakewarp.txt" 2>&1 &
trap 'sudo pkill -x fakewarp; "$adb" emu kill > /dev/null 2>&1 || true' EXIT
for _ in $(seq 100); do grep -q hazır "$out/fakewarp.txt" && break; sleep 0.1; done
cat "$out/fakewarp.txt"
curl -sf --max-time 5 http://127.0.0.1:8089/durum
echo "::endgroup::"

echo "::group::Emülatör açılıyor"
"$ANDROID_HOME/emulator/emulator" -avd tunel -no-window -no-audio -no-boot-anim -no-snapshot \
  -gpu swiftshader_indirect -memory 3072 -cores "$(nproc)" > "$out/emulator.txt" 2>&1 &

# Telefon kapanırken verilen komut hiç dönmeyebilir: hepsinin bir süresi var. Kapanmakta
# olan sistem "açıldı" sayılmasın diye kapatmadan önce debug.tunel.eski işareti konur;
# açılışta silinmiş olur.
boot() {
  timeout 120 "$adb" wait-for-device
  local up=
  for _ in $(seq 240); do
    up=$(timeout 10 "$adb" shell 'echo $(getprop sys.boot_completed)$(getprop debug.tunel.eski)' 2> /dev/null | tr -d '\r' || true)
    [ "$up" = 1 ] && break
    sleep 2
  done
  [ "$up" = 1 ] || { echo "::error::Telefon açılmadı"; exit 1; }
  for _ in $(seq 10); do timeout 20 "$adb" root > /dev/null 2>&1 && break; sleep 2; done
  sleep 2; timeout 60 "$adb" wait-for-device
  # Kullanıcının kilidi açılana kadar uygulamalar kurulamaz ve açılamaz.
  for _ in $(seq 60); do timeout 10 "$adb" shell pm path android > /dev/null 2>&1 && break; sleep 1; done
  timeout 60 "$adb" shell "settings put global hide_error_dialogs 1; svc power stayon true; settings put system screen_off_timeout 1800000; wm dismiss-keyguard"
}
boot
"$adb" shell getprop ro.build.fingerprint
echo "::endgroup::"

echo "::group::Kurulum"
# Motor (Go) kullanıcı sertifikalarını bu klasörden okur.
certs=/data/misc/keychain/certs-added
"$adb" shell mkdir -p $certs
"$adb" push "$out/ca.pem" $certs/tunel-deneme.0
"$adb" shell "chmod 755 $certs; chmod 644 $certs/*; restorecon -R /data/misc/keychain; ls -lZ $certs"
"$adb" install "$app_apk"
"$adb" install -g "$e2e_apk"
echo "::endgroup::"

"$adb" logcat -c || true
"$adb" logcat -v time > "$out/logcat.txt" 2>&1 &

failed=0
instrument() { # sınıf
  timeout 1500 "$adb" shell am instrument -w -r -e class "$e2e.$1" $e2e/androidx.test.runner.AndroidJUnitRunner |
    tee "$out/$1.txt" | python3 -I "$here/instrument-report.py" || failed=1
}
instrument TunnelTest

# "Her zaman açık VPN": telefon yeniden açılınca kimse dokunmadan bağlanmalı.
echo "Telefon yeniden başlatılıyor"
timeout 60 "$adb" shell "svc wifi enable; svc data enable; appops set $app ACTIVATE_VPN allow; settings put secure always_on_vpn_app $app; settings put secure always_on_vpn_lockdown 0"
sleep 4; timeout 60 "$adb" shell "sync; setprop debug.tunel.eski 1" # Android ayarları dosyaya iki saniye kadar sonra yazıyor
timeout 60 "$adb" reboot || true
sleep 5
boot
"$adb" logcat -v time >> "$out/logcat.txt" 2>&1 &
instrument AfterBootTest
pull() { timeout 60 "$adb" pull "/sdcard/Android/data/$e2e/files/ekran" "$out/" > /dev/null || true; }
pull
instrument DeepSleepTest # bundan sonra Android 7.0'da adb cevap vermeyebilir
[ $failed = 0 ] || pull
# Görüntüler günlüğe de yazılır: çıktı dosyaları indirilemeyen yerden de bakılabilsin.
echo "::group::Ekran görüntüleri (base64)"
for f in "$out"/ekran/*.jpg; do base64 -w 2000 "$f" | sed "s/^/EKRAN $(basename "$f") /"; done
echo "::endgroup::"
echo "Ölçümler:"; grep -hoE "(hız|bellek|uykuda).*" "$out/logcat.txt" | sort -u || true

# Uygulama hiçbir anda çökmemiş ve donmamış olmalı (deneme kendi öldürdüyse sayılmaz).
if grep -E "Process: $app(,|$)|>>> $app <<<|ANR in $app( |$)" "$out/logcat.txt"; then
  echo "::error::Uygulama çöktü ya da dondu"
  grep -E -A40 "FATAL EXCEPTION|>>> $app <<<" "$out/logcat.txt" | head -120
  failed=1
fi
if [ $failed = 1 ]; then
  echo "::group::Denemenin günlüğü"; grep -E "TunelDeneme|GoLog" "$out/logcat.txt" | tail -400; echo "::endgroup::"
  # Olmayan her deneme sürerken Android'in yazdıkları.
  awk '
    /TunelDeneme.*=== / { name = $NF; n = 0 }
    /\/(ActivityManager|ActivityTaskManager|WindowManager|NotificationService|ConnectivityService|NetworkMonitor[^ ]*|Vpn|VpnManagerService|InputDispatcher|SystemUI[^ ]*|lowmemorykiller|Zygote) *\(/ { line[n++] = substr($0, 1, 300) }
    /TunelDeneme.* olmadı: / {
      print "::group::Android, " name
      for (i = (n > 250 ? n - 250 : 0); i < n; i++) print line[i]
      print "::endgroup::"
    }' "$out/logcat.txt"
  echo "::group::Sahte Cloudflare'in günlüğü"; tail -60 "$out/fakewarp.txt"; echo "::endgroup::"
  # Tünelden internete giden ve oradan dönen paket sayıları: dönen yoksa sorun bu bilgisayardadır.
  echo "::group::İnternete çıkış"; sudo iptables -nvxL FORWARD | head -12 || true; sudo iptables -t nat -nvxL POSTROUTING || true; echo "::endgroup::"
fi
exit $failed
