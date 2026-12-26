// Yayındaki site haritasını IndexNow ile Bing, Yandex ve diğer katılan arama motorlarına bildirir.
// Anahtar gizli değildir: public/ içindeki aynı adlı dosya, sitenin bize ait olduğunu gösterir.
const key = "8eb08b5bb88da0905e8f510ba25ab282";
const origin = "https://kipiroyun.com";

const sitemap = await (await fetch(`${origin}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (urlList.length === 0) throw new Error("Site haritası boş.");

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(origin).host, key, urlList }),
});
console.log(`IndexNow: ${urlList.length} adres gönderildi, yanıt ${response.status}.`);
if (!response.ok) process.exit(1);
