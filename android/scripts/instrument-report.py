"""`am instrument -r` çıktısını okunur hâle getirir; bir test bile geçmediyse 1 ile çıkar."""
import sys
import time

names = {"0": "geçti", "-1": "HATA", "-2": "OLMADI", "-3": "atlandı", "-4": "atlandı (koşul yok)"}
status, key, started, results, tail = {}, None, 0.0, [], []
for raw in sys.stdin:
    line = raw.rstrip("\r\n")
    tail = (tail + [line])[-30:]
    if line.startswith("INSTRUMENTATION_STATUS: "):
        key, _, value = line[len("INSTRUMENTATION_STATUS: "):].partition("=")
        status[key] = value
    elif line.startswith("INSTRUMENTATION_STATUS_CODE: "):
        code = line.split(": ")[1]
        if code == "1":
            started = time.time()
        else:
            result = names.get(code, code)
            results.append(result)
            print(f"{result:>8}  {status.get('test')}  ({time.time() - started:.0f} sn)", flush=True)
            if result in ("HATA", "OLMADI"):
                stack = [l for l in status.get("stack", "").splitlines() if not l.startswith("\tat ") or "enesthehacker" in l]
                print("          " + "\n          ".join(stack[:80]), flush=True)
        status, key = {}, None
    elif key and not line.startswith("INSTRUMENTATION_"):
        status[key] += "\n" + line  # çok satırlı değer (yığın dökümü)

expected = "INSTRUMENTATION_CODE: -1"
if not results or expected not in tail:
    print("Deneme yarıda kaldı:\n" + "\n".join(tail))
    sys.exit(1)
sys.exit(any(r in ("HATA", "OLMADI") for r in results))
