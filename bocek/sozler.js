/* Diva ile Çirkin — sözler.
   Balonlarda yazan bütün laflar burada. Bir listeye satır ekleyip silebilirsin;
   oyun her seferinde listeden rastgele birini seçer, aynı lafı üst üste söylemez. */
window.SOZ = {
  diva: {
    merhaba: [
      'Ben divayım. Sen de benim bakıcımsın, anlaştık mı?',
      'Selam tatlım. Önce çay, sonra konuşuruz.',
      'Geldin mi? Ben de tam kendime hayran kalmıştım.',
      'Beni özledin, biliyorum. Herkes özler.'
    ],
    bos: [
      'Ben divayım, sen sadece izle.',
      'Bugün çok güzelim. Dün de güzeldim. Yarın da güzel olacağım.',
      'Bana hamamböceği deme. Banyo sultanı de.',
      'Filtre kullanmıyorum, bu doğal ışıltı.',
      'Divalar terlemez, ışıldar.',
      'Antenlerimi fönletmem lazım.',
      'Telefonum beş dakikadır çalmadı. Hayranlarım iyi mi acaba?',
      'Kirpiklerim takma değil. Takma olsa da sana ne?',
      'Çaya sadece ince belli bardakta evet derim.',
      'Altı bacağım var, altısı da manikürlü.',
      'Ben böcek değilim, ben bir yaşam tarzıyım.',
      'Bir diva asla koşmaz. Terlik gelirse o başka.',
      'Ofiste herkes bana bakıyor. Doğal olarak.',
      'Bugün kendime üç kere iltifat ettim. Üçü de doğruydu.',
      'Ben divayım. Bunu her gün hatırlatmam gerekmiyor, değil mi?'
    ],
    ac: [
      'Açım ama gözüme bir şey kestiremiyorum. Makaron var mı?',
      'Midem guruldadı. Divalarda gurultu olmaz, o bir melodiydi.',
      'Bana bir çay koy. İnce belli bardakta, lütfen.',
      'Açlıktan kirpiklerim düştü sandım.'
    ],
    kirli: [
      'Iyy, üstümde leke mi var? Kimse fotoğraf çekmesin!',
      'Köpük banyosu lazım. Bu bir acil durum!',
      'Bu hâlimle dışarı çıkamam. Ben divayım!'
    ],
    yorgun: [
      'Güzellik uykum geldi...',
      'Göz altlarım mosmor. Işığı kapat da uyuyayım.',
      'Divalar yorulmaz. Sadece uzun uzun dinlenir.'
    ],
    sikkin: [
      'Sıkıldım. Bir diva asla sıkılmamalı.',
      'Biraz eğlence lazım. Oyun odasına gidelim mi?',
      'Kimse bana bakmıyorsa ben neden buradayım?'
    ],
    dokun: [
      'Dokunma! Ojelerim yeni.',
      'İmza günü salı. Sıraya gir.',
      'Kabuğuma dokunma, parlatıcı sürdüm.',
      'Diva uzaktan sevilir.',
      'Müzede tablolara dokunuyor musun? Bana da dokunma.',
      'Gıdıklanmam. Divalar gıdıklanmaz. ...Hihi.'
    ],
    // sevdiği yiyecekler: her birinin kendi lafı var
    ye: {
      cay: 'Ohh, ince belli bardakta demli çay. Buna layığım.',
      makaron: 'Pembe makaron! Tam benim rengim.',
      kebap: 'Ben divayım ama kebaba hayır demem. Acısız olsun, rujum bozulmasın.',
      baklava: 'Baklava! Divalar tatlıya hayır demez. Sadece bir dilim... Peki, iki.',
      cilek: 'Çilek. Kalorisi düşük, divalığı yüksek.',
      smoothie: 'Detoks smoothie! Cildim ışıl ışıl olacak.',
      latte: 'Yulaf sütlü latte. Divaların resmî içeceği.'
    },
    // yemedikleri
    yemez: {
      kirinti: 'Kırıntı mı? Ben divayım, kırıntı yemem!',
      simit: 'Bayat simit mi? Divalar bunu yemez!',
      pizza: 'Çöpten mi çıktı bu? Iyy! Divalar bunu yemez!',
      lahmacun: 'Soğanlı mı? Nefesim kokar. Divalar bunu yemez!',
      kokorec: 'Kokoreç mi? Midem bulandı. Ben divayım!',
      muz: 'Muz kabuğu mu? Ben maymun muyum? Divayım ben!',
      ayran: 'Ayran mı? Köpüğü bıyık yapıyor! Divaların bıyığı olmaz.'
    },
    yemezGenel: [
      'Divalar bunu yemez!',
      'Ben divayım, bunu yemem!',
      'Bunu Çirkin\'e ver, o yer.',
      'Bu tabağı benden uzak tut.'
    ],
    // çok acıkınca sevmediğini gizlice yer
    gizliYe: [
      'Kimse görmüyor, değil mi? Bir ısırık... sadece bir ısırık.',
      'Bunu yediğimi kimse bilmeyecek. Anlaştık mı?',
      'Açlıktan divalığım bir dakikalığına tatile çıktı.'
    ],
    doydum: [
      'Doydum. Divalar abartmaz.',
      'Bir lokma daha yersem kabuğum çatlar.',
      'Hayır, teşekkürler. Diyetteyim. Hep diyetteyim.'
    ],
    sabun: [
      'Köpük köpük olayım!',
      'Antenlerime dikkat, fönlü onlar.',
      'Lavanta kokulu mu bu? Ben sadece lavanta kullanırım.',
      'Mmm, spa günü!'
    ],
    dus: [
      'Işıl ışılım! Zaten hep öyleydim.',
      'Tertemizim. Şimdi bir selfie.',
      'Su ılıktı, kabuğum parlıyor. Mükemmel.'
    ],
    dusSabunsuz: ['Sabunsuz mu? Önce köpük, sonra su. Kural bu.'],
    parfum: [
      'Parfümsüz diva olmaz.',
      'Şimdi çiçek gibi kokuyorum. Pahalı bir çiçek.',
      'Bir fıs daha. Divalar iz bırakır.'
    ],
    uyu: [
      'Güzellik uykusu vakti. Rahatsız etme!',
      'Maskemi taktım. İyi geceler, hayranlarım.'
    ],
    uykuda: [
      'Flaşlar... bir de bu taraftan...',
      'Hayır... imza veremem... çok yoruldum...',
      'Mmm... makaron...',
      'Divalar horlamaz... zzz...'
    ],
    uyanSinirli: [
      'Güzellik uykumu böldün!',
      'Göz altlarım morarırsa senin suçun!',
      'Kim uyandırdı beni? Ben divayım, alarmla kalkmam!'
    ],
    uyan: [
      'Günaydın! Yine çok güzelim.',
      'Uyandım. Işıltım tamamen şarj oldu.'
    ],
    yorgunOyun: [
      'Bu yorgunlukla oynarsam makyajım akar.',
      'Önce uyumam lazım. Divalar yorgun görünmez.'
    ],
    oyunIyi: [
      'Gördün mü? Divalar kazanır.',
      'Doğal yetenek. Hem güzel hem başarılı.',
      'Kazandım. Alkışlarınızı alayım.'
    ],
    oyunKotu: [
      'Bu oyun hileli. Divalar kaybetmez, mola verir.',
      'Tırnaklarım yeni, o yüzden. Yoksa kazanırdım.',
      'Telefonum titredi, dikkatim dağıldı.'
    ],
    // seviye atlayınca
    seviye: [
      'Seviye atladım. Doğal olarak.',
      'Bir seviye daha! Hayranlarım bunu duymalı.',
      'Yükseldim. Divalar hep yükselir.',
      'Yeni seviye, yeni ben. Aslında hep aynı mükemmel ben.'
    ],
    // günlük hediyeyi alınca
    hediye: [
      'Hediye mi? Divalar hediyeye bayılır.',
      'Teşekkürler tatlım. Yarın da bekliyorum.',
      'Altınlarımı say, eksik olmasın.'
    ],
    paraYok: [
      'Altın yok mu? Divalar fakir olmaz, sadece geçici olarak nakitsiz olur.',
      'Bütçe yetmiyor. Oyun oynayıp altın kazanalım.'
    ],
    giy: {
      fiyonk: 'Fiyonkum! Onsuz kendimi eksik hissediyorum.',
      tac: 'Taç mı? Sonunda hakkımı verdiniz.',
      cicek: 'Başımda çiçek. Bahar geldi.',
      gunes: 'Güneş gözlüğü: paparazzilerden korunmak için.',
      kalp: 'Kalp gözlük! Çok tatlıyım ya.',
      inci: 'İnciler... Klasik ve zarif. Tıpkı benim gibi.',
      papyon: 'Papyon mu? Cesur ama şık.',
      fular: 'Fular... Paris havası.'
    },
    giyGenel: ['Yakıştı mı? Tabii ki yakıştı.', 'Bu benim stilim.'],
    giymez: {
      kasket: 'Kasket mi? Divalar kasket takmaz!',
      zincir: 'Altın zincir mi? Divalar bağırmaz, fısıldar.',
      inek: 'Bu gözlükle selfie mi çekilir? Asla!',
      parti: 'Parti şapkası mı? Ben partiye ışıltımla giderim.'
    },
    cikar: ['Çıkardım. Bensiz o da bir hiç.', 'Sade de güzelim.'],
    // Çirkin ortadayken Diva kenardan bakınca
    bakis: {
      genel: ['Bana bakmayı keser misin?', 'Yine mi sen?', 'Hıh. Geçerken bir baktım, yanlış anlama.', 'Bugün de mi aynı kabuk?'],
      kirli: ['Buradan bile kokun geliyor!', 'Bir banyo yap, lütfen. Herkes için.'],
      cop: ['Iyy, yine çöp mü yiyorsun?', 'Bunu yerken beni düşünme, lütfen.'],
      uyku: ['Horlaması duvarları titretiyor.', 'Uyurken bile ağzı açık. Iyy.']
    }
  },

  cirkin: {
    merhaba: [
      'Ben geldim! Diva beni sordu mu?',
      'Selam! Bugün yakışıklılığım yerinde mi?',
      'Hoş geldin! Kırıntın var mı?'
    ],
    bos: [
      'Diva bugün bana baktı. Kesin benden hoşlanıyor.',
      'Aynaya baktım, ayna da bana baktı. Karşılıklı hoşlanıyoruz.',
      'Diva beni engelledi. Engellemek için önce düşünmek lazım. Demek ki beni düşünüyor!',
      'Dişlerimden biri tatile çıktı. Dönünce daha yakışıklı olacağım.',
      'Bana çirkin diyorlar. Ben buna özgün tasarım diyorum.',
      'Diva mesajımı görüldü bıraktı. Heyecandan yazamıyor, kesin benden hoşlanıyor.',
      'Gözlerim biraz şaşı ama ikisi de Diva\'ya bakıyor.',
      'Otobüste yanıma oturmadı, karşıma oturdu. Beni daha iyi görmek için tabii.',
      'Kırıntı gördüm sandım, kendi benimmiş.',
      'Diva\'ya şiir yazdım: Sen çaysın, ben kırıntı. Birlikte kahvaltı.',
      'Kesin benden hoşlanıyor. Kim mi? Herkes.',
      'Banyo mu? Geçen ay yapmıştım ya.',
      'Annem terlik atınca ıskalıyor. Demek ki beni çok seviyor.'
    ],
    ac: [
      'Karnım zil çalıyor. Çöp kutusunu açsana.',
      'Açlıktan Diva\'nın makaronuna göz diktim. Ona söyleme.',
      'Bir bayat simit olsa hayatım değişir.'
    ],
    kirli: [
      'Kokum mu var? Bu benim doğal parfümüm.',
      'Sinekler etrafımda dönüyor. Popülerim!',
      'Yıkanırsam Diva beni tanımaz. ...Tamam, yıkanalım.'
    ],
    yorgun: [
      'Gözlerim kapanıyor... Rüyamda Diva\'yı görmeye gidiyorum.',
      'Esnemekten çenem çıktı.'
    ],
    sikkin: [
      'Sıkıldım. Terlik kaçmaca oynayalım mı?',
      'Hadi bir oyun! Sonra Diva\'ya anlatırım, etkilenir.',
      'Canım sıkıldı. Diva\'yı görmeye gidelim mi?'
    ],
    dokun: [
      'Hihi, gıdıklanıyorum!',
      'Diva mı dokundu? ...Ha, sen miydin.',
      'Kas yaptım, dokun bak. ...O kas değil, kırıntı.',
      'Dikkat, kabuğum hassas. Biraz da yapışkan.',
      'Bir daha dokun! Diva kıskansın.'
    ],
    ye: {
      kirinti: 'Kırıntı! Benim aşkım. Diva\'dan sonra tabii.',
      simit: 'Bayat ama samimi. Tıpkı benim gibi.',
      pizza: 'Çöpten çıkma pizza en iyisidir. Sosu demlenmiş.',
      lahmacun: 'Lahmacun! Bol soğanlı, bol aşklı.',
      kokorec: 'Kokoreç! Gece üçte bile yerim.',
      muz: 'Muz kabuğu! Bedava. En sevdiğim fiyat.',
      cay: 'Çay! Yanında bir simit olsa tam olurdu.',
      makaron: 'Renkli köfte mi bu? Tek lokmada bitti.',
      kebap: 'Kebap! Bol soğanlı. Nefesimi Diva\'ya üflerim, aşktan bayılır.',
      baklava: 'Baklava! Kırk kat yufka, kırk kat aşk. Hepsi Diva\'ya.',
      ayran: 'Ayran! Köpüğü bıyık yaptı. Diva görse bayılır.',
      cilek: 'Çilek! Diva\'nın ruju gibi. Hihi.',
      latte: 'Köpüklü çay mı bu? Bıyığım oldu.'
    },
    yemez: {
      smoothie: 'Bu yeşil şey ne? Çimin suyunu mu sıkmışlar? İçmem!'
    },
    yemezGenel: ['Bunu ben bile yemem!'],
    gizliYe: ['Neyse, yerim.'],
    doydum: [
      'Doydum ama tatlıya yer var. Hep var.',
      'Göbeğim patlayacak. Diva göbekli böcekleri sever mi?'
    ],
    sabun: [
      'Gıdıklanıyorum!',
      'Bu sabun yenir mi?',
      'Köpükten sakalım oldu. Yakıştı mı?',
      'Hapşu! Köpük burnuma kaçtı.'
    ],
    dus: [
      'Temizlendim! Şimdi görse kesin bayılır.',
      'Pırıl pırılım! Diva bu hâlimi görmeli.',
      'Su soğuk! Soğuk! ...Ama temizim.'
    ],
    dusSabunsuz: ['Sabunsuz su da olur... Olmaz mı? Peki, önce köpük.'],
    parfum: [
      'Bu kokuyla kesin bana yapışır.',
      'Parfüm mü? Ben doğal kokarım ama... peki.',
      'Diva bu kokuyu duyunca bayılacak. Kokudan değil, aşktan.'
    ],
    uyu: [
      'İyi geceler. Rüyamda Diva var, geç kalmayayım.',
      'Horlarsam dürt beni. Dürtme aslında, uyandırma.'
    ],
    uykuda: [
      'Horrr... Diva... evet... ben de...',
      'Hrrr... çöp kutusu... açık mı...',
      'Zzz... kesin... benden... hoşlanıyor...',
      'HORRRR... PFFF...'
    ],
    uyanSinirli: [
      'Rüyamda Diva bana gülümsüyordu! Niye uyandırdın?',
      'Ne? Terlik mi geliyor?!'
    ],
    uyan: [
      'Günaydın! Yakışıklılığım şarj oldu.',
      'Uyandım! Diva beni rüyasında görmüştür, kesin.'
    ],
    yorgunOyun: [
      'Gözlerim kapanıyor. Önce biraz uyku.',
      'Şu an terlikten kaçamam, terlik beni yakalar.'
    ],
    oyunIyi: [
      'Gördün mü? Diva da izliyordu, kesin.',
      'Terlikler bana dokunamaz. Sadece Diva dokunabilir.',
      'Şampiyon benim! Diva\'ya söyleyin.'
    ],
    oyunKotu: [
      'Terlik bana âşık, peşimi bırakmıyor.',
      'Kaybetmedim, terliğe şans verdim.',
      'Aklım Diva\'daydı, oyuna bakamadım.'
    ],
    seviye: [
      'Seviye atladım! Diva bunu duyunca kesin bayılır.',
      'Bir üst seviye! Artık Diva\'ya daha yakınım.',
      'Güçlendim! Kaslarım yok ama olsun.',
      'Yeni seviye! Diva\'nın gözünde de yükseldim, kesin.'
    ],
    hediye: [
      'Hediye! Kesin Diva gönderdi!',
      'Bu altınla Diva\'ya çiçek alırım!',
      'Hediye mi? Benim doğum günüm değil ama kabul.'
    ],
    paraYok: [
      'Cebimde sadece toz var.',
      'Altın yok. Oyun oynayıp kazanalım mı?'
    ],
    giy: {
      tac: 'Taç! Kralım ben. Diva da kraliçem olur, kesin.',
      kasket: 'Kasketle mahallenin en yakışıklısıyım.',
      zincir: 'Altın zincir! Diva bunu görünce bayılır.',
      papyon: 'Papyonlu ben: centilmen böcek.',
      gunes: 'Güneş gözlüğü. Yakışıklılığım göz alıyor, önlem lazım.',
      fiyonk: 'Fiyonk mu? Diva\'yla kombin olduk!',
      inci: 'İnci kolye... Diva\'nınki gibi. Ruh ikiziyiz.',
      inek: 'Entelektüel göründüm mü? Diva zeki böcekleri sever.',
      parti: 'Parti şapkası! Parti benimle başlar.',
      cicek: 'Başımda çiçek. Diva koklasın diye.',
      kalp: 'Kalp gözlük! Gördüğüm her şey Diva.',
      fular: 'Fular taktım. Artık sanatçıyım.'
    },
    giyGenel: ['Yakıştı mı? Bence çok.'],
    cikar: ['Çıkardım. Çıplak yakışıklılık.'],
    // Diva kenardan bakınca Çirkin'in cevabı
    cevap: {
      genel: ['Gördün mü? Beni görmeye geldi. Kesin benden hoşlanıyor!', 'Bana baktı! Bu ay üçüncü kez. Kesin benden hoşlanıyor.', 'Benimle konuştu! Resmen konuştu!'],
      kirli: ['Kokumu fark etmiş. Demek ki beni düşünüyor!', 'Benim için endişeleniyor. Kesin benden hoşlanıyor.'],
      cop: ['Ne yediğimle ilgileniyor. Bu ilgi değil de ne?', 'Beni düşünme dedi. Demek ki düşünüyor!']
    },
    // Diva ortadayken Çirkin kenardan bakınca: [Çirkin, Diva, Çirkin giderken]
    bakis: [
      ['Selam Diva! Bugün de çok güzelsin.', 'Biliyorum. Şimdi git.', '"Biliyorum" dedi. Sohbet ettik resmen. Kesin benden hoşlanıyor!'],
      ['Diva, sana kırıntı getirdim. İkiye böldüm, yarısı senin.', 'Kırıntı mı? Ben divayım!', 'Kendini anlattı bana! Kesin benden hoşlanıyor.'],
      ['Bu akşam boş musun?', 'Değilim. Hiçbir akşam. Sonsuza kadar.', '"Sonsuza kadar" dedi! Evlilik gibi bir şey bu.'],
      ['Seninle bir selfie çekebilir miyiz? Ben arkada dururum.', 'Kameramın lensi çatlar.', 'Yakışıklılığım kameraya fazla geliyormuş. Anlıyorum.'],
      ['Diva, saçların bugün çok parlak.', 'Saçım yok, antenim var.', 'Antenlerinden bahsetti! Bana özel bilgi verdi!'],
      ['Rüyamda seni gördüm.', 'Kâbus demek.', 'Rüyamı merak etti! Kesin benden hoşlanıyor.']
    ],
    uyurkenBakis: [
      'Şşş... Diva uyuyor. Rüyasında kesin ben varım.',
      'Uyurken bile çok güzel... Kesin rüyasında beni görüyor.'
    ]
  },

  // Buluşma: her hamle için [Çirkin, Diva, Çirkin'in yorumu]
  bulusma: {
    iltifat: [
      ['Diva, gözlerin çay bardağı gibi parlıyor.', 'Biliyorum. Ben divayım.', 'Bana cevap verdi! Kesin benden hoşlanıyor.'],
      ['Antenlerin çok güzel. Fönlü mü?', 'Doğal. Fön bile bana özenir.', 'Benimle saç bakımı konuştu. Kesin benden hoşlanıyor!'],
      ['Bu otobüsün en güzel yolcusu sensin.', 'Evet, haklısın.', '"Evet" dedi! Duydunuz mu? EVET dedi!'],
      ['Kirpiklerin o kadar uzun ki rüzgârı bana kadar geliyor.', 'Kirpiklerimi rahat bırak.', 'Kirpiklerinden bahsettik. Sonraki adım nişan.'],
      ['Sen gülünce güneş doğuyor.', 'Ben gülmem. Gülümserim. Sana değil.', 'Gülümsüyormuş! Az kalsın bana da gülümseyecekti.']
    ],
    cicek: [
      ['Sana bir çiçek aldım. Çöpten değil, yemin ederim!', 'Ben sadece orkide kabul ederim. ...Ama bunu vazoya koyarım.', 'Vazoya koyacakmış! Evine koyacak yani! Kesin benden hoşlanıyor.'],
      ['Bu gül senin için.', 'Gül mü? Klişe. ...Ama kokusu güzel.', '"Güzel" dedi! Bana dedi sayılır.'],
      ['Çiçek gibi bir divaya çiçek.', 'Hmm. Rengi kabuğuma uyuyor.', 'Uyumdan bahsetti! Biz çok uyumluyuz zaten.']
    ],
    cay: [
      ['İki çay! Biri ince belli, Diva için.', 'İnce belli bardağı hatırlamışsın. Hmm.', '"Hmm" dedi! Bu divaca "seni seviyorum" demek!'],
      ['Çayını demli mi seversin, açık mı?', 'Tavşan kanı. Bilmen gerekirdi.', 'Bilmem gerekiyormuş! Beni geleceğinde görüyor!'],
      ['Çaylar benden!', 'Peki. Ama yanıma oturma.', 'Karşısına oturayım diye. Yüzümü görsün istiyor.']
    ],
    sarki: [
      ['♪ Divam benim, kabuğu parlak, antenleri havada ♪', 'Kulaklarım kanıyor. Kulağım yok ama yine de kanıyor.', 'Şarkım ona dokundu! Olmayan kulaklarına kadar!'],
      ['♪ Sen benim çay bardağımsın, ben de senin şekerin ♪', 'Ben çayı şekersiz içerim.', 'Şekersiz! Yani tatlıyı ben getireceğim! Kesin benden hoşlanıyor.'],
      ['♪ Kırıntı kırıntı, aşkımız sonsuz kırıntı ♪', 'Bu şarkıyı bir daha söylersen otobüsten inerim.', '"Bir daha" dedi! Bis istiyor!']
    ],
    mesaj: [
      ['Mesaj attım: "Naber güzellik?"', 'Görüldü.', 'Görüldü attı! Heyecandan yazamıyor. Kesin benden hoşlanıyor.'],
      ['Ona kalp gönderdim.', 'Yazıyor... yazıyor... vazgeçti.', 'Duygularını tutamadı! Yazamadı bile!'],
      ['Gece "günaydın", sabah "iyi geceler" yazdım.', 'Saatin mi bozuk?', 'Saatimi merak etti! Benimle ilgileniyor!']
    ],
    goz: [
      ['*göz kırpar*', 'Gözüne bir şey mi kaçtı?', 'Gözümle ilgilendi! Kesin benden hoşlanıyor.'],
      ['*iki gözünü birden kırpar*', 'O göz kırpmak değil, göz kapamak.', 'Beni dikkatle izliyor. Her hareketimi!']
    ]
  },
  // Çirkin kirliyken: [Diva, Çirkin]
  kirliBulusma: [
    ['Önce bir banyo yap. Kokun buraya kadar geliyor!', 'Kokumu fark etti! Beni içine çekiyor resmen.'],
    ['Yanında sinek uçuyor. Sinek!', 'Sinekler bile benimle takılıyor. Diva da takılır.']
  ],
  // Diva'nın keyfi yokken: [Diva, Çirkin]
  sikkinBulusma: [
    ['Bugünlük bu kadar. Beni sıktın.', 'Beni bugün için ayırdı! Yarın da görüşeceğiz demek.'],
    ['Şu an konuşamam, keyfim yok.', 'Keyfi yokmuş. Ben yanındayken gelir, kesin.']
  ],
  zincir: 'O zincirle bir daha yanıma gelme.',
  // Diva'nın ilgisi bu eşikleri geçince: [kim, söz]
  esik: {
    10: [['diva', 'Adın neydi? Çirkin, değil mi?'], ['cirkin', 'ADIMI BİLİYOR! Kesin benden hoşlanıyor!']],
    25: [['diva', 'Bugün biraz daha az kokuyorsun.'], ['cirkin', 'Bu bir iltifattı! Duydunuz mu?']],
    50: [['diva', 'Tamam, bir çay içebiliriz. Ama sadece çay!'], ['cirkin', 'Bayılıyorum... Kesin benden hoşlanıyor...']],
    75: [['diva', 'Çantamı aradan kaldırdım. Yanlış anlama, ağırdı.'], ['cirkin', 'Yanına oturmama izin verdi! Düğün salonuna bakmaya başlayalım.']],
    100: [['diva', 'Tamam... Belki biraz hoşlanıyorum. Ama kimseye söyleme! Ben divayım.'], ['cirkin', 'BİLİYORDUM! Baştan beri söylüyorum: kesin benden hoşlanıyor!']]
  },
  // Çay Doldur oyununda
  cayOyunu: {
    diva: {
      mukemmel: ['İşte tavşan kanı çay!', 'Mükemmel. Neredeyse benim kadar.'],
      iyi: ['Fena değil. İçilir.', 'Biraz daha özen, lütfen.'],
      kotu: ['Bu çay mı, su mu?', 'Böyle çayı ben içmem.'],
      tasti: ['Taşırdın! Ben divayım, ıslak tabak istemem!', 'Masa göl oldu!']
    },
    cirkin: {
      mukemmel: ['Çaycı olsam Diva her gün gelirdi.', 'Tam kıvamında! Diva görse âşık olur.'],
      iyi: ['İçilir! Ben her şeyi içerim zaten.'],
      kotu: ['Az olmuş ama samimi.'],
      tasti: ['Taşırdım ama Diva görmedi, değil mi?', 'Tabaktan da içerim, sorun yok.']
    }
  },
  // Eşini Bul oyununda
  esle: {
    diva: {
      basla: ['Aynı iki kartı bul. Kolay, tıpkı benim gibi.', 'Eşleri bul. Ben zaten eşsizim.'],
      eslesti: ['Tabii ki buldum.', 'Göz zevkim kusursuz.', 'Bu da tamam. Sıradaki.'],
      yanlis: ['Kartlar karıştı, ben değil.', 'Hmm, o değildi.', 'Dikkatimi telefonum dağıttı.'],
      bitti: ['Hepsini buldum. Beklenen oldu.', 'Bitti. Divalar hiçbir şeyi unutmaz.']
    },
    cirkin: {
      basla: ['Eşini bul! Benim eşim belli: Diva.', 'Her kartın bir eşi var. Benimki Diva.'],
      eslesti: ['Eşini buldu! Ben de Diva\'yı bulacağım.', 'Bir çift daha! Biz de çift olacağız.', 'Buldum! Hafızam fil gibi.'],
      yanlis: ['Eşi değilmiş. Diva\'nın eşi de ben değilmişim... Şaka şaka, benim.', 'Iskaladım.', 'Bu kart beni sevmiyor. Diva seviyor ama.'],
      bitti: ['Hepsi eşini buldu! Sıra bende.', 'Bitti! Bu hafızayla Diva\'nın doğum gününü hiç unutmam.']
    }
  },
  // Terlik Yağmuru'nda terlik ya da ilaç çarpınca
  terlik: {
    diva: ['Ayy! Ojem!', 'Terlik mi? Bana mı? Ben divayım!', 'Kabuğumu çizdin!'],
    cirkin: ['Ah! Annem gibi atıyor!', 'Iskaladı... Yok, ıskalamadı.', 'Kafamda terlik izi kaldı. Moda olur.']
  }
};
