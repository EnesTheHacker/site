/* Gazla! — karakterler, arabalar ve laflar. Lafları buradan değiştirebilirsin. */
(() => {
  'use strict';
  const Y = window.Y;

  Y.CHARS = {
    boyes: {
      id: 'boyes', name: 'Boyes', upper: 'BOYES', color: '#2bb8ff', color2: '#0a4f8a',
      car: 'mazda', face: 'img/face-boyes.webp', bust: 'img/boyes.webp', photo: 'img/mazda.webp',
      plate: '81 EU 323', city: 'Düzce', carName: 'Mazda 323', carColor: 'Beyaz',
      title: 'Beyaz Mazda', acc: "Boyes'i",
    },
    hasan: {
      id: 'hasan', name: 'Hasan Gardaş', upper: 'HASAN GARDAŞ', color: '#ff3b4b', color2: '#7a0c18',
      car: 'alfa', face: 'img/face-hasan.webp', bust: 'img/hasan.webp', photo: 'img/alfa.webp',
      plate: '06 BIP 063', city: 'Ankara', carName: 'Alfa Romeo 156', carColor: 'Siyah',
      title: 'Kara Alfa', acc: "Hasan Gardaş'ı",
    },
  };
  Y.other = (id) => (id === 'boyes' ? 'hasan' : 'boyes');

  // Car handling. vmax: top speed, accel: pull, steer: how fast it changes lanes,
  // grip: how well it holds a curve, nitro: how fast the nitro fills.
  Y.CARS = {
    mazda: {
      vmax: 0.955, accel: 1.1, steer: 1.1, grip: 1.16, nitro: 1.14,
      stats: { hiz: 3, ivme: 4, yol: 5, nitro: 4 },
      skin: { type: 'mazda', color: '#f2f3f1', plate: '81 EU 323', frames: true, glassTop: '#43505e', glassBot: '#141a22' },
      engine: { base: 46, mul: 1.18, wave: 'sawtooth', cut: 1500, sub: 0.5 },
      horn: [523, 659],
    },
    alfa: {
      vmax: 1.0, accel: 1.0, steer: 0.95, grip: 0.94, nitro: 1.0,
      stats: { hiz: 5, ivme: 4, yol: 3, nitro: 3 },
      skin: { type: 'alfa', color: '#17181b', plate: '06 BIP 063', frames: true, glassTop: '#2d3742', glassBot: '#090c10' },
      engine: { base: 38, mul: 1.0, wave: 'sawtooth', cut: 1100, sub: 0.5 },
      horn: [370, 466],
    },
  };

  Y.DIFF = {
    kolay: { label: 'Kolay', base: 0.93, reaction: 0.34, mistake: 0.07, up: 0.03, down: 0.1, start: 0.2, nitro: 0.5 },
    normal: { label: 'Normal', base: 1.12, reaction: 0.22, mistake: 0.03, up: 0.10, down: 0.05, start: 0.45, nitro: 1.0 },
    zor: { label: 'Zor', base: 1.20, reaction: 0.13, mistake: 0.008, up: 0.12, down: 0.03, start: 0.8, nitro: 1 },
  };

  // Lines shown in speech bubbles before the race.
  Y.TAUNTS = {
    boyes: [
      '323 değil bu, roket!',
      'Beyaz Mazda\'yı aynada göreceksin gardaş.',
      'Yol tutuşa bak, ray üstünde gidiyor.',
      'Düzce\'den Ankara\'ya tek depo!',
      'Fındık kokusunu takip et, beni bulursun.',
      'Mazda\'yı küçümseyen pişman olur.',
    ],
    hasan: [
      'İtalyan ruhu bu, yetişemezsin.',
      'Alfa\'nın stop lambalarını iyi ezberle.',
      'Ankara\'da beklerim, çayı demleyeyim mi?',
      'Kara şimşek geliyor, kenara çek!',
      'Arıza yapmazsa kimse tutamaz.',
      'Mazda mı o, çamaşır makinesi mi?',
    ],
  };

  // Lines for the results screen.
  Y.WIN_LINES = {
    boyes: [
      'Mazda\'yı hafife alma demiştim gardaş!',
      'Beyaz Mazda Ankara\'ya ilk girdi.',
      '323 plakanın hakkını verdi.',
      'Alfa\'nın tozunu bile göremedi.',
    ],
    hasan: [
      'Kara Alfa yine affetmedi.',
      'Alfa bugün arıza yapmadı, sen yetişemedin.',
      'İtalyan motoru konuştu, Mazda dinledi.',
      'Çaylar Hasan Gardaş\'tan!',
    ],
    close: ['Foto finiş! Kıl payı.', 'Burun farkı! Rövanş şart.', 'Bu kadar yakını görülmedi.'],
  };

  Y.MAKAS = ['MAKAS!', 'MAKAS!', 'TEMİZ MAKAS!', 'SÜPER MAKAS!', 'MAKAS USTASI!', 'MAKAS KRALI!'];
})();
