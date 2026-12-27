import { shapes } from "./shapes.ts";

export const REGIONS = ["Marmara", "Ege", "Akdeniz", "İç Anadolu", "Karadeniz", "Doğu Anadolu", "Güneydoğu Anadolu"] as const;
/** Bölgelerin haritadaki renkleri; yan yana gelenler birbirine benzemez. */
export const REGION_COLORS = ["#8fc7f5", "#ffd166", "#f79a8b", "#f3b36b", "#8ed6a0", "#c6a6ea", "#f5a6c9"] as const;
/** region: REGIONS sırası. tier: 0 en tanınan iller. known: ilin en bilinen yeri veya ürünü. */
export type Province = { plate: number; name: string; region: number; tier: 0 | 1 | 2; known: string; d: string; x: number; y: number; near: number[] };

const rows = `
Adana|2|0|Seyhan Nehri ve Taşköprü
Adıyaman|6|2|Nemrut Dağı’ndaki dev heykeller
Afyonkarahisar|1|1|kaplıcaları ve kaymağı
Ağrı|5|1|İshak Paşa Sarayı
Amasya|4|2|Yeşilırmak kıyısındaki evleri ve elması
Ankara|3|0|başkentimiz ve Anıtkabir
Antalya|2|0|plajları ve Aspendos Tiyatrosu
Artvin|4|2|Çoruh Nehri ve Karagöl
Aydın|1|1|inciri
Balıkesir|0|1|Kuş Cenneti
Bilecik|0|2|Osmanlı Beyliği’nin kurulduğu Söğüt
Bingöl|5|2|yüzen adaları
Bitlis|5|2|Nemrut Krater Gölü ve Ahlat
Bolu|4|2|Abant Gölü ve Yedigöller
Burdur|2|2|Salda Gölü
Bursa|0|0|Uludağ
Çanakkale|0|0|Şehitlik ve Truva
Çankırı|3|2|tuz mağarası
Çorum|4|1|leblebisi ve Hattuşa
Denizli|1|1|Pamukkale
Diyarbakır|6|0|surları ve karpuzu
Edirne|0|0|Selimiye Camii
Elazığ|5|1|Harput Kalesi
Erzincan|5|2|Girlevik Şelalesi
Erzurum|5|0|Palandöken
Eskişehir|3|1|Porsuk Çayı ve lületaşı
Gaziantep|6|0|baklavası ve Zeugma mozaikleri
Giresun|4|2|fındığı ve Giresun Adası
Gümüşhane|4|2|Karaca Mağarası
Hakkâri|5|1|Cilo Dağları
Hatay|2|0|künefesi ve mozaik müzesi
Isparta|2|2|gülleri
Mersin|2|1|Kızkalesi
İstanbul|0|0|Boğaz ve Ayasofya
İzmir|1|0|Saat Kulesi ve Efes
Kars|5|1|Ani Harabeleri
Kastamonu|4|1|Valla Kanyonu
Kayseri|3|0|Erciyes Dağı ve mantısı
Kırklareli|0|2|Dupnisa Mağarası
Kırşehir|3|2|Cacabey Medresesi
Kocaeli|0|1|Kartepe ve pişmaniyesi
Konya|3|0|Mevlana Müzesi
Kütahya|1|1|çinileri
Malatya|5|1|kayısısı
Manisa|1|1|mesir macunu
Kahramanmaraş|2|1|dondurması
Mardin|6|1|taş evleri
Muğla|1|0|Ölüdeniz ve Bodrum
Muş|5|2|lalesi ve Malazgirt
Nevşehir|3|2|peribacaları
Niğde|3|2|Gümüşler Manastırı
Ordu|4|1|Boztepe ve fındığı
Rize|4|1|çayı
Sakarya|0|1|Sapanca Gölü
Samsun|4|0|Atatürk’ün 19 Mayıs 1919’da çıktığı kent
Siirt|6|2|fıstığı ve battaniyesi
Sinop|4|1|en kuzey noktamız İnceburun
Sivas|3|0|Divriği Ulu Camii ve kangalı
Tekirdağ|0|1|köftesi
Tokat|4|2|Ballıca Mağarası
Trabzon|4|0|Sümela Manastırı ve Uzungöl
Tunceli|5|2|Munzur Vadisi
Şanlıurfa|6|0|Göbeklitepe ve Balıklıgöl
Uşak|1|2|halıları ve Ulubey Kanyonu
Van|5|0|Van Gölü ve Van kedisi
Yozgat|3|1|Çamlık Millî Parkı
Zonguldak|4|2|taş kömürü
Aksaray|3|2|Ihlara Vadisi
Bayburt|4|2|kalesi ve Baksı Müzesi
Karaman|3|2|Taşkale tahıl ambarları
Kırıkkale|3|2|Çeşnigir Köprüsü
Batman|6|2|Hasankeyf
Şırnak|6|2|Cudi Dağı
Bartın|4|2|Amasra
Ardahan|5|2|Damal bebeği
Iğdır|5|2|Tuzluca tuz mağarası
Yalova|0|2|kaplıcaları
Karabük|4|2|Safranbolu evleri
Kilis|6|2|Ravanda Kalesi
Osmaniye|2|2|yer fıstığı ve Karatepe
Düzce|4|2|Güzeldere Şelalesi`;

/** Plaka sırasıyla 81 il */
export const provinces: Province[] = rows
  .trim()
  .split("\n")
  .map((row, i) => {
    const [name, region, tier, known] = row.split("|");
    return { plate: i + 1, name, region: Number(region), tier: Number(tier) as Province["tier"], known, ...shapes[i] };
  });

export const provinceOf = (plate: number) => provinces[plate - 1];
export const inRegion = (region: number) => provinces.filter((province) => province.region === region);
