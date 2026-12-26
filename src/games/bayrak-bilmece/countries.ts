export type Country = { code: string; name: string; capital: string; tier: 0 | 1 | 2 };

const list = (tier: Country["tier"], rows: string): Country[] =>
  rows.trim().split("\n").map((row) => {
    const [code, name, capital] = row.trim().split("|");
    return { code, name, capital, tier };
  });

/** Bayraklar public/bayraklar klasöründedir (flag-icons, MIT). Birbirine çok benzeyen bayraklar birlikte alınmaz. */
export const countries: Country[] = [
  ...list(0, `
    tr|Türkiye|Ankara
    az|Azerbaycan|Bakü
    de|Almanya|Berlin
    fr|Fransa|Paris
    it|İtalya|Roma
    gb|Birleşik Krallık|Londra
    us|Amerika Birleşik Devletleri|Washington
    jp|Japonya|Tokyo
    br|Brezilya|Brasilia
    ca|Kanada|Ottava
    es|İspanya|Madrid
    cn|Çin|Pekin
    gr|Yunanistan|Atina
    ch|İsviçre|Bern
    ar|Arjantin|Buenos Aires`),
  ...list(1, `
    nl|Hollanda|Amsterdam
    be|Belçika|Brüksel
    pt|Portekiz|Lizbon
    se|İsveç|Stokholm
    no|Norveç|Oslo
    dk|Danimarka|Kopenhag
    fi|Finlandiya|Helsinki
    pl|Polonya|Varşova
    ua|Ukrayna|Kiev
    ru|Rusya|Moskova
    bg|Bulgaristan|Sofya
    kr|Güney Kore|Seul
    in|Hindistan|Yeni Delhi
    au|Avustralya|Kanberra
    eg|Mısır|Kahire
    kz|Kazakistan|Astana
    ge|Gürcistan|Tiflis
    pk|Pakistan|İslamabad`),
  ...list(2, `
    at|Avusturya|Viyana
    hu|Macaristan|Budapeşte
    cz|Çekya|Prag
    ro|Romanya|Bükreş
    al|Arnavutluk|Tiran
    ba|Bosna Hersek|Saraybosna
    ie|İrlanda|Dublin
    is|İzlanda|Reykjavik
    uz|Özbekistan|Taşkent
    kg|Kırgızistan|Bişkek
    ma|Fas|Rabat
    tn|Tunus|Tunus
    za|Güney Afrika|Pretoria
    ke|Kenya|Nairobi
    ng|Nijerya|Abuja
    vn|Vietnam|Hanoi
    th|Tayland|Bangkok
    cu|Küba|Havana
    cl|Şili|Santiago
    jm|Jamaika|Kingston`),
];
