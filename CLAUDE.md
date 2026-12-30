# Kıpır Oyun (kipiroyun.com)

## Amaç

- Telefonda tek dokunuşla, üye olmadan oynanan ve her gün geri dönülen oyunlar.
- İlk amaç reklam değil: site, SEO ve geri gelen oyuncu.
- 31 Mart 2027 kontrolü: günde 200 düzenli oyuncu yoksa oyun türü veya tanıtım değişir.

## Teknoloji

- Next.js 16 (App Router) + TypeScript, statik çıktı (`output: "export"`).
- `cacheComponents` ve `partialPrefetching` açılmaz.
- Site arayüzü: Tailwind CSS 4.
- 2 boyutlu oyunlar: **Phaser 4** + TypeScript. 3 boyutlu oyunlar: **Three.js** + TypeScript. Bir oyun ikisini birden yüklemez.
- Kayıt: `localStorage` (her erişim `try/catch` içinde). Sunucu yok.
- GitHub deposu: `Metinkeles1/kipiroyun` (eski adı `oynabi`). Eski adla yeni depo açılmaz; açılırsa eski adresin yönlendirmesi bozulur.
- Yayın: Cloudflare, `out/` klasörü, `kipiroyun` worker'ı. `www` ve eski `workers.dev` adresini `redirect/` klasöründeki `oynabi` worker'ı yönlendirir.
- `main` dalına gönderilen her commit `kipiroyun` worker'ında kendiliğinden derlenir ve canlıya çıkar. `oynabi` worker'ı GitHub'a bağlanmaz; bağlanırsa yönlendirme bozulur.
- Analiz: Cloudflare Web Analytics. Kodu Cloudflare sayfaya kendisi ekler; projeye ayrıca eklenmez.

## Next.js ve Phaser kuralları

- Next.js kodu yazmadan önce `node_modules/next/dist/docs/` içindeki ilgili rehberi oku.
- Phaser 3 kodu yazma. Emin değilsen `node_modules/phaser` içindeki tiplere bak.
- İçe aktarma: `import * as Phaser from "phaser"`.
- Oyun bileşeni `"use client"` olur. `next/dynamic` + `ssr: false` çağrısı da client bileşeninde durur.
- `useEffect` temizliğinde `game.destroy(true)` çağır.
- Phaser yalnızca oyun sayfasında yüklenir (denemede sıkıştırılmış yaklaşık 400 KB).

## Klasör düzeni

```
src/games/<slug>/rules.ts     saf oyun kuralları (Phaser ve React yok)
src/games/<slug>/scene.ts     Phaser sahnesi
src/games/<slug>/meta.ts      ad, açıklama, kategori, kapak
src/app/oyunlar/<slug>/       SEO metni ve oyun yükleyici
src/games/stage3d/            3 boyutlu oyunların ortak kodu
src/games/stage3d/people/     bütün 3 boyutlu oyunların ortak karakteri
src/games/input.ts            iki motorun ortak dokunma ve tuş kodu
src/components/GameShell.tsx  başlık, seri, paylaş, nasıl oynanır
scripts/                      kural testleri
```

Ana sayfa ve site haritası `meta.ts` bilgilerinden oluşur.

## Oyun sırası

| Sıra | Oyun | Slug | Hedef tarih |
| --- | --- | --- | --- |
| 1 | Renk Sıralama | renk-siralama | 31 Aralık 2026 |
| 2 | Engelden Kaç | engelden-kac | 14 Ocak 2027 |
| 3 | Mangala | mangala | 14 Ocak 2027 |
| 4 | Blok Yerleştirme | blok-yerlestirme | 15 Şubat 2027 |
| 5 | Dokuz Taş | dokuz-tas | 15 Şubat 2027 |
| 6 | Sayı Birleştirme | sayi-birlestirme | 15 Şubat 2027 |
| 7 | Günün Kelimesi | gunun-kelimesi | 15 Şubat 2027 |
| 8 | Tırtıl Kaçışı | tirtil-kacisi | 26 Aralık 2026 |
| 9 | Çöp Adam Krallığı | cop-adam-kralligi | 26 Aralık 2026 |
| 10 | Tuvalet Canavarları | tuvalet-canavarlari | 26 Aralık 2026 |
| 11 | Zombi Yolu | zombi-yolu | 26 Aralık 2026 |
| 12 | Ritim Tuşları | ritim-tuslari | 26 Aralık 2026 |
| 13 | Meyve Dilimle | meyve-dilimle | 26 Aralık 2026 |
| 14 | Çarpım Yolu | carpim-yolu | 26 Aralık 2026 |
| 15 | Hafıza Kartları | hafiza-kartlari | 26 Aralık 2026 |
| 16 | Boyama | boyama | 26 Aralık 2026 |
| 17 | Dörtlü | dortlu | 26 Aralık 2026 |
| 18 | Kediyi Yakala | kediyi-yakala | 26 Aralık 2026 |
| 19 | Bayrak Bilmece | bayrak-bilmece | 26 Aralık 2026 |
| 20 | Kahramanını Yap | kahramanini-yap | 27 Aralık 2026 |
| 21 | Kahraman Boyama | kahraman-boyama | 27 Aralık 2026 |
| 22 | Gölge Bul | golge-bul | 27 Aralık 2026 |
| 23 | Mahalle Koşusu | mahalle-kosusu | 27 Aralık 2026 |
| 24 | Türkiye Haritası | turkiye-haritasi | 28 Aralık 2026 |
| 25 | Saat Kaç? | saat-okuma | 28 Aralık 2026 |
| 26 | Slime Atölyesi | slime-atolyesi | 28 Aralık 2026 |
| 27 | Penaltı (3 boyutlu) | penalti | 29 Aralık 2026 |
| 28 | Kar Rallisi (3 boyutlu) | kar-rallisi | 29 Aralık 2026 |
| 29 | Obur Delik (3 boyutlu) | obur-delik | 30 Aralık 2026 |
| 30 | Kule (3 boyutlu) | kule | 30 Aralık 2026 |
| 31 | Türkiye Turu (3 boyutlu) | turkiye-turu | 31 Aralık 2026 |

## İlk oyun: Renk Sıralama

- Tüp kapasitesi 4, boş tüp sayısı 2.
- Renk sayısı: Pazartesi–Salı 5, Çarşamba–Perşembe 6, Cuma–Cumartesi 7, Pazar 8.
- Aynı gün herkese aynı bölüm. Bölüm Türkiye saatiyle 00:00'da değişir.
- Yalnızca çözülebilen bölüm yayınlanır; test iki yıllık bölümü kontrol eder.
- Geri al, baştan başla, günlük seri, sonucu paylaş.
- Her renge ayrı sembol (renk körleri için).
- Bilye tüpe düşünce hafifçe zıplar. Bölüm bitince kutlama olur.

## Skor oyunları ve garaj

- Engelden Kaç, Sayı Birleştirme, Blok Yerleştirme, Tuvalet Canavarları, Zombi Yolu, Ritim Tuşları, Meyve Dilimle, Çarpım Yolu, Bayrak Bilmece, Türkiye Haritası, Saat Kaç?, Mahalle Koşusu, Penaltı, Kar Rallisi, Obur Delik, Kule ve Türkiye Turu'nda bölüm yoktur: oyun sonsuzdur, rekor tutulur.
- `meta.ts` içinde `levels: 0` ve `milestones` bulunur. Aşılan her skor hedefi 3 yıldız verir. Ortak kod: `src/lib/score.ts`.
- Tepe Yolu ve Günün Pisti ortak garajı kullanır: `src/lib/vehicles.ts`. Araçlar yıldızla açılır, hızları aynıdır.
- Vuruş, kazanç ve bitiş anlarında `kit.ts` içindeki `burst`, `floatText` ve `confetti` kullanılır.

- Zombi Yolu, Tepe Yolu'nun araba fiziğini (`advance` ve `Tuning`) kullanır. Altın ve geliştirmeler `zombi-yolu:progress` kaydında kalır; denge `test-zombie.mts` ile ölçülür. Ezilen her zombi arabayı yavaşlatır; kepçe ve turbo bunu azaltır ama bitirmez.
- Ritim Tuşları ezgileri `songs.ts` içinde nota yazısıyla durur. Yalnızca anonim veya telif süresi dolmuş ezgi eklenir.
- Yeni oyunların tuval çizim yardımcıları `src/games/draw.ts`, can sırası ve ekran efektleri `kit.ts` içindedir.
- Oyun nasıl oynandığını tahtada kendisi gösterir: `SessionBoard` bileşeninin `hint` özelliği hareketli eli (`TouchHint.tsx`) ve kısa bir yazıyı açar. Yeni oyunda kaydırma, sürükleme veya dokunma ilk bakışta belli değilse eklenir. Sürüklenebilir görünen şey dokunmayla da sürüklemeyle de çalışır.
- Oyun sonunda büyük ve resimli “Yeniden oyna” ile “Ana sayfa” düğmeleri bulunur (`EndButtons.tsx`); her sayfanın sağ üstünde ana sayfa düğmesi vardır.
- Oyundan önce açılan ekran (şarkı listesi, garaj) `SessionBoard` bileşeninin `overlay` özelliğiyle verilir.

## Eğitici oyunlar ve kategoriler

- Oyunun ana türü `category`, göründüğü diğer kategoriler `tags` alanındadır. Kategori sayfası `gamesIn` ile ikisini de listeler.
- Yanlış cevap doğrusunu gösterir. Çarpım Yolu'nda bilinmeyen soru birkaç soru sonra yeniden sorulur.
- Çarpım Yolu ve Matematik Yarışı aynı düzeyi (`Level`: işlemler, tablo, en büyük sayı) kullanır. Bağlantı `writeLevel` ile yazılır: `?islem=toplama,carpma&sayi=100&tablo=7`. Eski `?tablo=7` bağlantıları çarpma olarak açılmaya devam eder.
- Can ve soru akışı ortak olan bilgi oyunları (Bayrak Bilmece, Türkiye Haritası, Saat Kaç?) `src/games/quiz.ts` içindeki `QuizSession` sınıfını, `QuizBoard.tsx` tahtasını kullanır. Bunlarda ve Çarpım Yolu'nda oyun bitince "Yanlışlarım" listesi çıkar; `practice` yalnızca o soruları sorar, can götürmez, rekora yazılmaz.
- Bu üç oyunun ortak sahnesi `src/games/QuizScene.ts`: renkli cevaplar, tepkiler ve hızlı cevap çubuğu (ek puan verir, süre bitince ceza yoktur). Oyun yalnızca sorusunu çizer.
- Çarpım Yolu'nda vites (`gear`, 1–10) art arda bilince yükselir, yanlışta iki düşer. Her 8 doğruda yol yeni yere varır: `places.ts`.
- `/calisma-kagidi` yazdırılabilir kâğıt hazırlar. Sorular yarışların destelerinden (`mathDeck`, `clockDeck`) gelir, ayrıca soru üretici yazılmaz.
- Türkiye Haritası: il bilgileri `provinces.ts`, sınırlar `shapes.ts` içindedir. `shapes.ts` elle değiştirilmez, `build-turkey-map.mts` üretir. Kapak `build-map-cover.mts`, test `test-map.mts`. `/turkiye-haritasi` ders sayfasıdır; `public/indir` içindeki A4 PDF’leri `build-map-pdf.mts` üretir (Chrome gerekir).
- Saat Kaç?: okunuşlar ve sık yanlışlar `time.ts`, saatin çizimi `dial.ts` içindedir. Kapak `build-clock-cover.mts`, test `test-clock.mts`. Kısa kırmızı kol saat, uzun mavi kol dakikadır; her yerde aynı kalır.
- İki kişilik yarışlar (`/iki-kisilik-carpim-oyunu`, `/iki-kisilik-bayrak-oyunu`, `/iki-kisilik-golge-oyunu`, `/iki-kisilik-harita-oyunu`, `/iki-kisilik-saat-oyunu`) aynı ekranda iki kişi veya akıllı tahtada iki, üç, dört takım içindir (`?takim=4`; telefonda hep iki takım). Üç ve dört takımın ölçüleri `globals.css` içinde `data-crowd` altındadır. Ortak kurallar, ekran ve liste `src/games/race/` (`rules.ts`, `RaceBoard.tsx`, `info.ts`), sayfa düzeni `RacePage.tsx`, kartlar `RaceCard.tsx`, görseller `build-race-cover.mts`, test `test-duel.mts`. Oyun yalnızca sorularını (`race.ts`) ve çizimini (`*Race.tsx`) verir. Eski tahtalarda hafif kalsın diye Phaser değil, normal sayfa ögeleri kullanır. Takım adı ve sonuç kaydedilmez.
- Boyama resimleri `pictures.ts` içinde SVG yoludur. Yeni resim eklenince bölüm sayısı `meta.ts` içinde de artırılır.
- Kediyi Yakala'da yalnızca `solve` ile yakalanabilen bahçe yayınlanır.

## Kıpır Ekibi (kendi kahramanlarımız)

- On özgün kahraman `src/games/heroes.ts` içindedir; Kahraman Boyama, Gölge Bul ve kapaklar aynı çizimi kullanır. Başka oyunun karakteri çizilmez.
- Yeni kahraman eklenince `kahraman-boyama/meta.ts` bölüm sayısı ve `golge-bul/rules.ts` içindeki `SPOTS` de güncellenir.
- Boyama parçasının üstü başka parçayla tamamen örtülmez; dokunulamayan parça bölümü bitirilemez yapar.
- Boyama tahtası ortaktır: `boyama/PaintBoard.tsx`. Kahramanını Yap parçaları `kahramanini-yap/parts.ts` içindedir. Hepsinin testi `test-heroes.mts`.
- Gölge Bul skor oyunudur; Kahramanını Yap 20 bölümdür, "Kendin yap" düğmesi serbest oyunu açar.

## Mahalle Koşusu

- Üç şeritli sonsuz koşu; Kıpır Ekibi arkadan görünür, Terlik Nine kovalar. Tren, ray, polis gibi benzer oyunların tanınan ögeleri eklenmez.
- `rules.ts` yol ve engeller, `session.ts` koşu, `view.ts` üç boyutlu görünüm, `art.ts` mahalle çizimleri, `runners.ts` kahramanların arkadan çizimi ve açılma yıldızları.
- Kahramanlar yalnızca görünüşte farklıdır, hızları aynıdır. Yeni kahramanın arkadan çizimi `runners.ts` içine eklenir.
- Engel dizilişi veya hız değişince `test-street.mts` çalıştırılır; dikkatli bot hiç çarpmamalıdır.

## 3 boyutlu oyunlar

- Her oyun yine kendi `src/games/<slug>/` klasöründe durur ve `rules.ts`, `session.ts`, `scene.ts`, `meta.ts` düzenini kullanır. Kurallar Three.js kullanmaz, Node ile test edilir.
- Ana türü `category: "3d"`, diğer türleri `tags` alanındadır (araba oyunu ise `araba`). Sayfa: `/kategori/3d`.
- Sahne `stage3d/Stage.ts` içindeki `Stage` sınıfından türer: ışık, gölge, hava (`MOODS`), kamera, boyut, giriş, titreme ve temizlik oradadır. Yavaş telefonda çözünürlüğü düşürür, sonra `simplify` ile süsleri, en son gölgeyi kapatır. Parmakla gezdirilen oyunun yönlendirmesi `listenSteer`dir.
- `models.ts` basit şekiller, `toon.ts` ön plandakilerin çizgi film boyası (`toon`) ve dış çizgisi (`ink`), `sky.ts` gökyüzü, `grade.ts` film rengi (ek ekran geçişi değildir), `Beam.ts` ışık hüzmesi ve parıltı, `Floodlight.ts` projektör, `Powder.ts` savrulan kar ve toz, `contact.ts` ayak altı koyuluğu, `effects.ts` parçacık, konfeti, iz ve halka, `hud.ts` puan, can ve uçan sözlerdir. İkinci bir oyunun da istediği parça oyunun klasöründen buraya taşınır, kopyalanmaz.
- Yıldızla açılan görünüşler `src/lib/picks.ts` ve `components/Picker.tsx` ile seçilir. Oyundan önceki ekranın sınıfı `board-overlay stage-menu`dür.
- Hazır modeller `stage3d/props/` içindedir ve bütün 3 boyutlu oyunlar ortak kullanır: şehir, araba, yiyecek, mobilya. Oyun aynı şeyi yeniden çizmeden önce `catalog.ts` listesine bakar.
  - `loadModels("sehir", "yemek", "ev")` yalnızca istenen dosyaları `public/modeller` klasöründen indirir. Renk noktalardadır, doku yoktur; boya `propPaint`, çok sayıda modeli az komutla çizen sınıf `PropField`dır. Ağaç, çam ve çiçek `plants.ts` içinde kodla çizilir.
  - `catalog.ts` ve `public/modeller` elle değiştirilmez, `build-models.mts` üretir. Yeni model betikteki `SETS` listesine eklenir; kaynak paketler KayKit'tir (CC0). Başka paketin lisansı ayrıca bakılır.
- Yeni kapak betikleri `scripts/cover.mts` içindeki `saveCover` ile kaydeder.
- Göz öndeki oyuncuda kalsın diye dış çizgi yalnızca öndekilere verilir, kalabalık `tint` ile soldurulur. Telefonu yoran ekran efektleri (bloom vb.) kullanılmaz; sınır karede 300 bin üçgen ve 150 çizim komutudur.
- Görünüş değişince oyun oynanırken ekran görüntüsü alınır, kusurlar bulunup düzeltilir, önce ile sonra gösterilir.
- İnsan karakteri her oyunda `stage3d/people/Person.ts` içindeki `Person`dur, oyun kendi insanını yazmaz:
  - Görünüş `Look` bilgisidir (ten, saç, forma, eldiven). `dressed` hazır kişi verir, gövdeyi `body.ts` çizer.
  - `play` hazır hareketi yineler (`idle`, `jog`, `sit`, `sitTalk`, `dance`), `show` bir pozda durur, `act` elle yazılan hareketi bir kez oynatır, `set` oyunun hesapladığı duruşu verir.
  - Bir şeyi elle tutmak için `grab` (dirsekler bükülür, avuçlar iki yanına değer), duruşun tutma yeri için `holding` kullanılır.
  - Ortak pozlar `people/poses.ts`, yalnızca bir oyuna ait olanlar oyunun kendi `poses.ts` dosyasındadır. İkinci oyun da isteyince ortak dosyaya taşınır.
  - Seyirci ve kalabalık `people/crowd.ts` içindeki `Crowd` ile çizilir.
  - `people/moves.ts` elle değiştirilmez, `build-moves.mts` üretir. Yeni hazır hareket betikteki `MOVES` listesine eklenir.
- Penaltı: `stadium.ts` saha ve tribün, `looks.ts` toplar ve formalar, `aim.ts` parmaktan nişan (halka parmak nereye giderse oradadır), `poses.ts` kaleci ve vuruş pozları. Kurtarılan topta eldivenler `session.reach` ile topla buluşur; sahne ayrıca karar vermez. Kaleci, baraj veya top uçuşu değişince `test-penalty.mts` çalıştırılır; her atışın gol olan bir yolu olmalıdır. Kapak `build-penalty-cover.mts`. Gerçek takım adı, arması ve forması kullanılmaz.
- Oyuncusu gezen oyunda gölge `lightAt` ile taşınır, çok parçalı model `merged` ile boyasına göre birleştirilir, süre ve hız `hud.time` ile `hud.note` kullanır.

## Kar Rallisi

- Süreye karşı sonsuz ralli. `rules.ts` yolu tohumdan kurar: yol hep ileri gider (`d` ileri uzaklık, `u` yolun ortasından yana uzaklık). `session.ts` sürüş, süre ve puan; `world.ts` çevre, `snow.ts` kar, yol ve buz boyaları, `lake.ts` aynalı göl, `weather.ts` yağan kar, `car.ts` araba.
- Dünya parçaları yeniden yaratılmaz, arkadakiler öne taşınır. Göl yansıması sahneyi ikinci kez çizdiği için aynı anda tek göl görünür.
- Yol, sürüş veya süre değişince `test-rally.mts` çalıştırılır. Kapak `build-rally-cover.mts`. Araba boyaları yalnızca görünüştür; gerçek marka ve ralli adı kullanılmaz.

## Obur Delik

- Süreye karşı yutma oyunu: gözlü delik (Obur) yuttukça dokuz boy büyür, mahallenin %92'si bitince yeni mahalle gelir. Benzer oyunların adı, rakip delikleri ve görünüşü eklenmez.
- `rules.ts` mahalleyi tohumdan kurar: 3 x 3 ada, ortada park; adaların türü `yards` içindedir. `session.ts` yutma, büyüme ve süre; `town.ts` zemin, sahil ve çatı renkleri; `mouth.ts` Obur ve zemine açılan delik; `looks.ts` renkler.
- Delik gerçekten oyulmaz: zemin boyası deliğin olduğu yeri çizmez (`cutGround`). Yeni zemin parçası bu boyayı kullanmazsa delik kapanır. Deliğin önünü kapatan bina noktalanıp saydamlaşır.
- Ada, boy, puan veya süre değişince `test-hole.mts` çalıştırılır; her boyda bir sonraki boya yetecek kadar sığan şey olmalıdır. Kapak `build-hole-cover.mts`.

## Kule

- Vinçte sallanan eşyalı odayı üst üste dizme oyunu; düşen her oda ve her yıkılma bir can götürür. Benzer oyunların adı, sakinleri ve görünüşü eklenmez.
- `rules.ts` ölçüler ve puan, `session.ts` salınım, düşme, denge ve can; `rooms.ts` odaların planı, `hook.ts` vinç, `street.ts` sokak, bulut ve balonlar, `looks.ts` vinç renkleri.
- Denge `rules.ts` içindeki `balance` ile hesaplanır: bir katın üstündeki en çok 8 katın ağırlık ortası o katın kenarını aşınca üstü yıkılır, %60’ta kule eğilir ve hangi yana koyulacağını söyler, vinç yavaşlar. Tam isabet kuleyi yıkmaz.
- Oda önü açık bir kutudur, eşyası ortak model kitaplığından gelir ve hepsi tek şekilde birleşir. Yeni oda `ROOMS` listesine ve `PLANS` planına eklenir.
- Hız, denge, tam isabet payı veya puan değişince `test-tower.mts` çalıştırılır. Kapak `build-tower-cover.mts`.

## Türkiye Turu

- Türkiye haritasında arabayla üç hatıralık listeyi toplama oyunu (Rize’den çay, Gaziantep’ten baklava). Süre biter, her hatıra yeni süre verir. İlk kez uğranan il pasaporta damga vurur (`turkiye-turu:passport`), pasaport silinmez.
- Oyunun anlamı seçimdir: sırayı ve yolu oyuncu bulur. Hedefe götüren ok eklenmez; yardım küçük haritadaki iğneler, il tabelaları ve yalnızca ilk listede tabeladaki renkli noktalardır. Üçüncü listeden sonra bir kart bilmecedir (`riddles`).
- Araba yolların üstünde gider, serbest sürüş yoktur: parmağın yönü sıradaki meydanda sapılacak yolu seçer (`choice`), geriye çekince yolda döner, bırakınca sıradaki meydanda durur. Koyun sürüsünü korna kaçırır, 12 simit turbo verir.
- `map.ts` dünyayı Türkiye Haritası’nın `shapes.ts` ve `provinces.ts` bilgisinden kurar: kuzey `-z`, yollar, çıkışlar (`exits`), iller arası uzaklık (`trip`, `hop`), köprüler, tarlalar. Yollar gerçek kara yolu değildir. `rules.ts` liste, süre ve puan, `session.ts` sürüş, `land.ts` kara ve deniz, `landmarks.ts` 81 ilin çizimi, `Signs.ts` tabelalar, `Dash.ts` kartlar, küçük harita ve korna.
- `landmarks.ts` ve `souvenirs.ts` plaka sırasındadır, `provinces.ts` içindeki bilgiyle aynı şeyi anlatır; biri değişince öbürleri de değişir.
- Kamera hep kuzeye bakar, ekran harita gibi okunur. İl adının üstünü kapatacak yere ev konmaz.
- Harita, sürüş, süre veya puan değişince `test-tour.mts` çalıştırılır; her il ulaşılır olmalı, her yola parmakla sapılabilmelidir. Kapak `build-tour-cover.mts`.

## Hazır (açık kaynak) içerik

- Yalnızca lisansı açık (MIT, CC0 vb.), izleme kodu olmayan ve ticari oyun kopyası olmayan içerik alınır. Görsel, ses ve yazı tipinin lisansı ayrıca bakılır.
- Lisans metni `public/lisanslar.txt` dosyasına eklenir. Şu an: flag-icons, phaser-catch-the-cat, three.js, Quaternius Universal Animation Library (CC0), KayKit City Builder, Restaurant ve Furniture Bits (CC0) ve Natural Earth (il sınırları, kamu malı).

## Slime Atölyesi

- 30 sipariş ve serbest oyun. `slime.ts` tanecik fiziği (`firm` 0 sıvı, 1 hamur), `gloss.ts` slime'ın ışığı ve rengi, `room.ts` oda ile cam kap, `shelf.ts` malzemeler, `orders.ts` siparişler, `session.ts` oyun.
- Malzeme düğmeden tutulup kabın üstüne sürüklenir; kısa dokunuş ve klavye kendiliğinden döker.
- Sipariş, o bölümde kilitli olan malzemeyi istemez; günün siparişi yalnızca baştan açık malzemeleri ister.
- Fizik, renk veya sipariş değişince `test-slime.mts` çalıştırılır; bot 30 siparişin hepsini yapabilmelidir. Kapak `build-slime-cover.mts`.

## Çöp Adam Krallığı

- 60 bölüm, 6 dünya. Her 5. bölüm dayanma, her 10. bölüm patron savaşıdır. Kan yoktur; yenilen asker yıldız saçarak kaybolur.
- Kurallar saniyede 30 adım ilerler; sahne iki adımın arasını `lastX`, `lastY` ve `session.lead` ile doldurur.
- Alan iki boyutludur (x ve y). Yakın dövüşçü aynı hizaya gelmeden vuramaz. Komutan kaleyi tek başına yıkamaz; test bunu denetler.
- `levels.ts` bölüm zorluğu ve geliştirmeler, `rules.ts` savaş, `art.ts` çizimler (Canvas 2D), `Dock.tsx` düğmeler.
- Geliştirmeler yalnızca bu oyunun bölüm yıldızlarıyla alınır. Günün savaşında geliştirme yoktur.
- Özgünlük: ad, çizimler, dünyalar ve metinler bize aittir. Büyücü, dev, heykel ve altın madeni gibi benzer oyunların tanınan ögeleri eklenmez; bizde Fişekçi, Zırhlı Ayı, Kral Ayı, kale ve kristal vardır.
- Denge değişince `test-battle.mts` ve `test-levels.mts` çalıştırılır; oynayan botlar `scripts/battle-bot.mts` içindedir.

## Görsel stil (onay bekliyor)

- Ana sayfa doğrudan oyunlarla açılır. Günün oyunu listenin ilk ve büyük kartıdır; yıldız ve hafta bilgisi listenin altındadır. Büyük takvim kullanılmaz.
- Zemin `#D9E4E8`, kâğıt `#FFFFFF`, mürekkep `#182230`, kırmızı `#B92A24`, mavi `#17477E`.
- Yazı tipleri: Sofia Sans ve Sofia Sans Extra Condensed (`@fontsource` paketlerinden).
- Animasyon 150–250 ms. `prefers-reduced-motion` desteklenir. Ses varsayılan olarak kapalıdır.
- Koyu ve açık tema.

## SEO

- Her oyunun kendi sayfası vardır: `/oyunlar/<slug>`. Kategoriler: `/kategori/<ad>`.
- Her sayfada başlık, açıklama, canonical ve paylaşım görseli bulunur.
- `sitemap.ts`, `robots.ts` ve `VideoGame` yapılandırılmış verisi eklenir.
- Yapılandırılmış veri `src/lib/structured.ts` içindedir. Kategori metni ve arama başlığı `src/games/index.ts` içindedir.
- Arama sonucundaki yazısız kare görseller `public/arama/`, kategori paylaşım görselleri `public/paylasim/kategori-*.png` içindedir. Yeni oyun, kapak veya kategori eklenince `node scripts/build-search-images.mts` çalıştırılır.
- Öğretmen ve öğrencinin aradığı ders sayfaları (iki kişilik yarışlar, `/akilli-tahta-oyunlari`, `/calisma-kagidi`, `/carpim-tablosu`, `/ulke-bayraklari`, `/turkiye-haritasi`, `/sinif/<n>-sinif`, `/ogretmenler`) `src/lib/guides.ts` listesindedir; sınıf önerileri `src/lib/grades.ts` içindedir. Yeni ders sayfası kendi başına işe yaramalıdır, yalnızca arama kelimesi için sayfa açılmaz.
- `/veliler` gizlilik sayfasıdır. Analiz, reklam veya başka bir dış hizmet eklenince aynı işte güncellenir.
- Yeni sayfa yayınlanınca `npm run indexnow` Bing ve Yandex'e haber verir. Google için Search Console kullanılır.
- Nasıl oynanır, ipuçları ve sık sorulanlar canvas dışında, normal HTML metni olarak yazılır.

## Kalite hedefleri

- Mobil PageSpeed 90 üzeri, ana içerik 2,5 saniyeden kısa sürede görünür.
- Dokunma alanı en az 44 px.
- Her oyunun kuralları otomatik test edilir.

## Çalışma düzeni

- Her oturumda tek oyun veya tek konu.
- Büyük işte önce kısa plan sun, onaydan sonra yaz.
- Bitirmeden önce: `npm run build`, kural testi, telefon genişliğinde deneme.
- Yeni bağımlılık eklemeden önce sor.
- Arayüz metinleri ve açıklamalar Türkçe, kod adları İngilizce.

## Komutlar

```
npm run dev
npm run build
npm run deploy                   (derler ve Cloudflare'a yayınlar)
node scripts/test-puzzles.mts    (Node 22.18 veya üzeri)
```

## Yapılmayacaklar

- Başka bir oyunun adı, karakteri, görseli veya sesi kopyalanmaz.
- Kullanım hakkı belli olmayan görsel, ses veya yazı tipi kullanılmaz. Kenney (CC0) uygundur.
- Bahis ve para ödülü yok.

## Açık kararlar (tahmin yürütme, sor)

- Görsel stil onayı.
- Mangala ve Dokuz Taş: öneri, bilgisayara karşı ve aynı telefonda iki kişi. Çevrim içi rakip yok.
- İletişim e-postası.
