# Ne Zaman Çıkayım? — devam notu

Kullanıcı Konya'da her gün Büsan / Kenitra Cd. tarafından Meram'a (Pervane Sk.) gidiyor. Bazen sahada oluyor, bu yüzden çıkış yeri değişiyor.
İstek şu: "19.00'da varmak için 18.20'de çık" diyen, **gerçek ve ücretsiz** trafik verisine dayanan bir telefon uygulaması.

- Kodun yeri: `C:\Users\HASAN\Desktop\mss uygulamalar\Rota\web\` (**Meram bilgisayarı**).
- Biçim: tek dosya PWA (`index.html`). iPhone'da Safari → Ana ekrana ekle şeklinde kullanılacak.
- Dil: Türkçe. Kullanıcı teknik değil, adımları basit ve tek tek yaz.

## Dosyalar
| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Uygulamanın tamamı (HTML + CSS + JS) |
| `sw.js` | Çevrimdışı önbellek. **Her değişiklikte `CACHE` adını artır** (şu an `rota-v8`) |
| `manifest.webmanifest`, `icon-*.png` | Ana ekran simgesi |
| `veri/rotalar.json` | Arşivlenen sabit rotalar (koordinatlar) |
| `veri/topla.mjs` | Toplayıcı: rotaların canlı süresini ölçer, `veri/olcumler/YYYY-MM.csv` dosyasına ekler, `veri/ozet.json` dosyasını üretir |
| `.github/workflows/topla.yml` | GitHub Actions: `topla.mjs` dosyasını 15 dk'da bir çalıştırıp commit eder |

Yerelde test etmek için: `.claude/launch.json` içindeki **"rota"** yapılandırması (port 8766, `python -m http.server`).

## Veri kaynakları ve öncelik
Süre şu sırayla alınıyor (`tripSec()`):
1. **Kullanıcının kendi yolculukları**: "Yola çıktım / Vardım" kayıtları. Aynı çıkış yeri, hafta içi/sonu eşleşmesi, ±10 dk, en az 2 kayıt olunca ortanca süre kullanılır (`ownDur`). Kayıtlar 1 yıl saklanır (localStorage `rota_yolculuk`).
2. **Kendi 1 yıllık arşivimiz**: `veri/ozet.json`. Rota başlangıcı ve bitişi ~400 m içinde eşleşmeli, haftanın günü × 15 dk dilimi için en az 3 ölçüm olmalı (`arsivDur`). İçerik: ortanca, adet, %90.
3. **Mapbox Directions** (`driving-traffic` + `depart_at`): Mapbox'ın ~son 90 günlük "tipik hafta" verisi ve canlı trafik. Directions belgelerinde süre resmî olarak yazmıyor; 90 gün bilgisi bir Mapbox blog yazısından geliyor.

Kişisel düzeltme oranı (`personal`): aynı varış yerine yapılan yolculuklarda gerçek süre / tahmin oranının ortancası. ±2 saatlik pencere, oran 0.7–1.6 arasına sınırlanır.

Mapbox token: hesabın varsayılan `pk.` token'ı, `index.html` ve `topla.yml` içinde. URL kısıtı yok. Kotası ücretsiz, ayda 100 bin istek; toplayıcı ayda ~11 bin harcıyor.

## Özellikler (çalışıyor, tarayıcıda test edildi)
- Varış saati (sadece BUGÜN; Yarın/Cuma kullanıcı isteğiyle kaldırıldı), güvenlik payı (0/5/10/15), geç kalma toleransı (Hiç/3/5/10).
- Hesap tekrarlı yapılır: çıkış saati yakınsayana kadar. Sonuç 5 dk'ya aşağı yuvarlanır ve "en geç" saati de gösterilir.
- Çıkış saati geçtiyse "HEMEN" yazar ve canlı trafikle varış saatini verir. Bugün için "Şu an çıkarsan" kartı var.
- **💡 Akıllı öneriler**: geç çık / erken çık, zirve saati, süre oynaksa 10 dk pay önerisi, canlı trafik ağırsa çıkışı öne al, arşiv bilgisi, kendi verin.
- Grafik: varıştan 2 saat öncesinden 20 dk sonrasına kadar, 5 dk adımlarla.
- **Nereden/Nereye** seçimi üstteki karta dokunarak yapılır. Seçenekler: 📍 Bulunduğum yer (GPS, varsayılan), adres arama (Mapbox Search Box), son kullanılanlar.
- ⇅ Çevir, .ics ile takvime hatırlatma.
- Saatlere Türkçe ek eklenir (`ek()`): 17.15'te, 19.00'da.

## Otomatik yolculuk kaydı (iPhone Kısayollar)
- `?basla` (isteğe bağlı ISO zaman: `?basla=2026-12-07T17:00:00+03:00`) → yolculuk başlar (GPS ile; kayıtlı bir yere 600 m'den yakınsa o yer kullanılır, `yakinYer`).
- `?vardim` → açık yolculuk biter, sorusuz kaydedilir. URL sonra temizlenir, yeşil bilgi kutusu (`#toast`) gösterilir.
- Uygulama açıldığında açık yolculuk varsa ve varış yerine 300 m'den yakınsan otomatik "Vardım" (`varisKontrol`).
- `manifest` `display: browser` ve `apple-mobile-web-app-capable` kaldırıldı: ana ekran simgesi **Safari'de** açılır. Kısayollar da Safari'yi açtığı için kayıtlar aynı yerde (iOS'ta Safari ile ana ekran uygulamasının depolaması ayrı).
- Kısayollar: Otomasyon → Ayrılma (Kenitra Cd., Büsan) → URL Aç `https://msalihselvi.github.io/rota/?basla`; Varış (Pervane Sk.) → `.../?vardim`.

## YAPILACAKLAR (sıradaki adım)
1. **Kullanıcı GitHub'da depo açıyor**: `msalihselvi/rota`, Public, README ile. Settings → Pages → Branch: main → Save.
2. Depo açılınca, **Meram bilgisayarında** (GitHub girişi Windows Credential Manager'da kayıtlı; gh CLI giriş yapmamış):
   ```
   cd "C:\Users\HASAN\Desktop\mss uygulamalar\Rota\web"
   git remote add origin https://github.com/msalihselvi/rota.git
   git fetch origin
   git merge origin/main --allow-unrelated-histories   # README çakışırsa bu dosyayı koru
   git push -u origin main
   ```
   Yerel repo hazır. Repo içi kimlik: "Ne Zaman Cikayim" <rota@users.noreply.github.com>.
3. Actions sekmesinde "Trafik verisi topla" iş akışını **Run workflow** ile bir kez elle çalıştır ve commit attığını doğrula.
4. Adresi kullanıcıya ver: https://msalihselvi.github.io/rota/ → iPhone Safari → Paylaş → Ana Ekrana Ekle. Konum izni iste; GPS yalnızca https üzerinde çalışır.
5. Cuma ve Yarın seçenekleri kaldırıldı (kullanıcı sadece bugün için kullanıyor).
6. Bilinmeyen konu: konsolda ara sıra Mapbox'tan **422** hatası görüldü (eski sayfa yüklemesinden). Directions'ta geçmiş `depart_at` değerleri sorunsuz; arama ya da reverse geocode kaynaklı olabilir. Henüz incelenmedi.

## Kullanıcı tercihleri
- **Sadece gerçek veri** göster. Varsayımsal senaryoyu gerçekmiş gibi sunma (kullanıcı bunu açıkça söyledi).
- **Ücretsiz** kaynaklar kullan. TomTom gibi ücretli seçenekler reddedildi.
- Çıkış yeri sık değiştiği için varsayılan GPS'tir.
