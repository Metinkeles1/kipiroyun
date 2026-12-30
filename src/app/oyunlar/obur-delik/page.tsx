import { GamePage, gameMetadata } from "@/components/GamePage";
import { oburDelik as game } from "@/games/obur-delik/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Obur’unu seç, “Yutmaya başla!” düğmesine bas.",
        "Parmağını tahtada basılı tutup istediğin yöne kaydır. Obur o yöne gider, bırakınca durur.",
        "Deliğe sığan her şey içine düşer ve puan kazandırır. Sığmayan şeyin altından geçersin.",
        "Deliğin çevresindeki sarı halka dolunca büyürsün ve ek süre kazanırsın.",
        "Mahalleyi bitirince yeni mahalle gelir. Süre bitince oyun biter.",
      ]}
      tips={[
        "Önce yiyecekleri ve çiçekleri topla. Yol ortasındaki sıralı sebzeler seni hızla büyütür.",
        "Pazar yerinde ve mobilyacıda çok eşya bir arada durur; biraz büyüyünce oraya git.",
        "Büyüdükçe küçük şeylerle oyalanma, arabaların ve evlerin puanı daha yüksektir.",
        "Her şeyin tam üstünden geçmen gerekmez: Obur, kenarına değen ve içine sığan şeyi kendine çeker.",
        "Süren azaldıysa sarı halkaya bak: dolmasına az kaldıysa en yakındaki şeyleri yut, ek süre gelir.",
      ]}
      questions={[
        ["Oyunun sonu var mı?", "Mahallelerin sonu yok. Her yeni mahallede evlerin yeri değişir; gündüz, gün batımı ve gece sırayla gelir. İlerledikçe verilen ek süre azalır."],
        ["Evi neden yutamıyorum?", "Delik henüz küçüktür. Önce yiyecekleri, sonra eşyaları ve arabaları yutarak büyü. Küçük evler altıncı boydan, hepsi yedinci boydan sonra sığar."],
        ["Yeni Obur renkleri nasıl açılır?", "Sitedeki bütün oyunlardan topladığın yıldızlarla açılır. Gerçek para gerekmez, hepsi aynı hızda büyür."],
        ["Klavyeyle oynanır mı?", "Evet. Ok tuşlarıyla ya da W, A, S ve D tuşlarıyla gezersin."],
      ]}
    />
  );
}
