// Çok eski tarayıcıda (ya da güncellenmemiş Android WebView'de) boş ekran yerine uyarı göster.
// Bu dosya bilerek eski JavaScript ile yazıldı: oyunun asıl dosyaları açılamasa da bu çalışsın.
(function () {
  var ok = window.ResizeObserver && window.Promise && ''.padStart && window.CSS && CSS.supports && CSS.supports('inset', '0');
  if (!ok) {
    var p = document.querySelector('.nojs.eski');
    if (p) p.hidden = false;
  }
})();
