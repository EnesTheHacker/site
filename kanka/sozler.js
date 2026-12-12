/*
  Erdal'ın lafları. İstediğin gibi değiştir, ekle, çıkar.
  t: konuşma balonunda yazan
  s: sesli okunan hali (yazmazsan t okunur)
*/
window.SOZLER = {
  // Durmadan, sırayla söylediği laflar
  ana: [
    { t: 'Kanka loldeyim' },
    { t: 'Fazla içmem' },
    { t: '5k var, borcu kapatım kanka', s: 'beş ka var, borcu kapatım kanka' },
  ],

  // Her turda bir tanesi araya karışır
  ekstra: [
    { t: 'Bi maç daha atıp çıkıcam kanka' },
    { t: 'Kanka dur, derecelideyim' },
    { t: 'Son bira kanka, söz' },
    { t: 'Maaş yatınca kapatım kanka' },
    { t: 'Ben mi? Ben hiç içmem ki' },
    { t: 'Jungle yine gelmedi kanka', s: 'cangıl yine gelmedi kanka' },
  ],

  // Vurunca bağırdıkları
  tekme: [
    { t: 'KIÇIM KANKA!' },
    { t: 'UÇTUM KANKA!' },
    { t: 'Oha, bu ne tekme!' },
    { t: 'Ayy kuyruk sokumum!' },
    { t: 'Tamam kalkıyorum bilgisayardan!' },
    { t: 'Kanka maçtayım, tekme atma!' },
  ],
  saplak: [
    { t: 'ŞAPLAK MI ATTIN?!' },
    { t: 'Ayy yanağım!' },
    { t: 'Kanka yapma!' },
    { t: 'Tamam tamam, kapatıcam borcu!' },
    { t: 'Ne vuruyon kanka!' },
  ],
  yumruk: [
    { t: 'AYY!' },
    { t: 'Burnum kanka!' },
    { t: 'Yüzüme değil kanka!' },
    { t: 'Tamam ödicem!' },
    { t: 'AAAH!' },
  ],
  // Cevizlere vurunca (ince sesle bağırır)
  ceviz: [
    { t: 'CEVİZLERİM!' },
    { t: 'Kanka orası olmaz!' },
    { t: 'Belden aşağı vurmak yok!' },
    { t: 'Faul kanka, faul!' },
    { t: 'Sesim inceldi kanka' },
    { t: 'Hakem! Penaltı!' },
    { t: 'Bunu borçtan düş kanka!' },
    { t: 'Soyumu kuruttun kanka!' },
  ],
  karin: [
    { t: 'Midem kanka!' },
    { t: 'UFFF!' },
    { t: 'Karnıma değil kanka!' },
    { t: 'Nefesim kesildi!' },
  ],
  gozluk: [
    { t: 'GÖZLÜĞÜM KANKA!' },
    { t: 'Gözlüğümü kırdın kanka!' },
  ],
  iska: [
    { t: 'Iska geçtin kanka!' },
    { t: 'Değmedi bile kanka' },
    { t: 'Kanka loldeyim, rahatsız etme' },
  ],
  cevizIska: [
    { t: 'Iska! Cevizler sağlam kanka' },
    { t: 'Kıl payı kanka!' },
    { t: 'Kanka oraya yaklaşma!' },
  ],

  // Vurulunca bazen inatla ana laflarını tekrarlar
  inat: [
    { t: 'Kanka loldeyim dedim!' },
    { t: 'Fazla içmem diyorum!' },
    { t: '5k var dedim ya kanka!', s: 'beş ka var dedim ya kanka' },
  ],

  // Kombo 10, 20, 30... olunca
  kombo: [
    { t: 'Tamam tamam! IBAN at, gönderiyorum!', s: 'tamam tamam! iban at, gönderiyorum!' },
    { t: 'Kanka vallahi ödicem!' },
    { t: 'Pes kanka, pes!' },
    { t: 'Tamam, 5k yarın sende!', s: 'tamam, beş ka yarın sende!' },
  ],

  // Çok dayak yeyip sersemleyince
  sersem: [
    { t: 'Kanka başım dönüyo...' },
    { t: 'Fazla içmem dedim ama...' },
    { t: 'Yıldızları görüyorum kanka' },
  ],

  // Borç bitince ve yeni borç açılınca ({X}: tutar, örn. 10k)
  borcBitti: [
    { t: 'Tamam kanka, borç kapandı! Şimdi loldeyim.' },
  ],
  yeniBorc: [
    { t: 'Kanka... bi {X} daha lazım', s: 'kanka... bi {XS} daha lazım' },
    { t: 'Kanka bi {X} versene, kapatım', s: 'kanka bi {XS} versene, kapatım' },
  ],
};
