# Gri Akvaryum yönetim raporları

## Günlük kullanım

- Genel bakış bugünün gerçek siparişlerini ve açık işleri gösterir. Ödeme kontrolü ve EasyTrade aktarım kontrolü bekleyen kayıtları hazırlamadan önce doğrulayın. Testleri Siparişler içindeki Test filtresinden açabilirsiniz.
- Siparişler ve Genel bakış 45 saniyede bir yenilenir. Sesli uyarı yalnızca açıldığı ekranda çalışır. Kapalı sekmeye bildirim gönderilmez. Yeni etiketi aynı tarayıcıda açılan son 500 kaydı dikkate alır.
- Ürün analizinde başlığa dokunarak sıralayın. Bir ürünün adını açarak dönüşüm oranına, tahmini stok süresine ve fiyat karşılaştırmasına ulaşın.
- Rakip analizinde ürün adı veya barkodla arayın. İnternette rakip bul bağlantısı arama sonuçlarını açar. Eşleşen teklifin HTTPS adresini, barkodunu, KDV dahil fiyatını ve stok durumunu kaydedin. Güncelleme için aynı ürün adresini kullanın. Elle girilen tekliflerde barkodu yönetici doğrular.
- Fiyat hesabında yalnızca son 72 saatte kontrol edilen, aynı barkodlu, stokta bulunan ve son kontrolü başarılı teklifler kullanılır. Teklifler kargosuz karşılaştırılır. Kargo biliniyorsa toplam fiyat geçmişte ayrıca görünür. Otomatik fiyat güncellemesi yoktur.

## Ölçüm sınırları

Tarih aralıkları İstanbul saatine göre bugünü içerir. Gelir siparişin oluşturulduğu güne yazılır. Sipariş toplamı kargoyu içerir, ürün geliri kalem fiyatı ve adetten hesaplanır. Test, iptal ve ödenmemiş işlemler gelirden çıkarılır. Teslimat şehri standart adresin sonundaki il ve posta kodundan çıkarılır.

İzinli ziyaret sayaçları GA4 geçmişini içe aktarmaz. Gün değiştiğinde veya 30 dakikalık aradan sonra yeni sekme oturumu sayılır. Yönlendiren site bilinmiyorsa kaynak doğrudan görünür. Vercel şehir başlığı yoksa şehir bilinmiyor olarak gösterilir. Kendi sunucusunda çalışan kurulumda bu başlık güvenilir kabul edilmez. Konum, ziyaretçinin fiziksel konumundan farklı olabilir.

Ürün kartı en az %25 göründüğünde bir gösterim sayılır. Tıklama, karttan detay bağlantısına geçiştir. Dönüşüm paydası aynı ürünü görüntüleyen izinli ziyaretlerdir. Ödeme dönüşümü yalnızca aynı sekmede eşleşen ödeme onayına ulaşınca sayılır. Bu oranlar tahminidir. İzin vermeyenler, sayfaya dönmeyenler, engellenen ölçüm istekleri ve yeni sekmeler sayıları etkiler. Satışlarda belirleyici kayıt sipariş veritabanıdır.

## İşletim

Mevcut json_store kullanılır. Günlük toplamlar retail-YYYY-MM-DD.json, rakipler market.json, son 31 katalog kaydı stock-history.json anahtarlarıyla tutulur. Günlük sayaçlar için otomatik silme yoktur. Yeni ölçüm uç noktası APP_ORIGIN ile aynı kaynaktan ve analitik izni başlığıyla gelen istekleri kabul eder.

Günlük iş için vercel.json içinde 03.30 UTC tanımı bulunur. POST /api/internal/market mevcut CRON_SECRET değerini Bearer olarak bekler. Farklı zamanlayıcı kullanılan ortamlarda aynı çağrı ayrıca planlanmalıdır. Görev sonucundaki products, checked ve verified alanlarını kontrol edin. Her çalışmada en eski kontrolden başlayarak en fazla sekiz teklif denenir. Yeni bir otomatik kaynak eklerken lib/market.ts içindeki onaylı alan adlarını ve barkod eşleşmesini gözden geçirin.

Otomatik kayıtta yönlendirme izlenmez. Sayfada aynı barkod için tek TRY teklifi ve açık stok bilgisi içeren Product JSON-LD bulunması gerekir. Kontrol başarısızsa önceki veri geçmişte kalır. Ön araştırma fiyatları karşılaştırmaya dahil edilmez.

## Teleskop Pet kataloğu

Rakip analizinde Bizim ürünlerimiz ve Teleskop Pet sekmeleri ayrı ayrı sayfalanır. Barkod eşleşmesi için ürünün her iki katalogda da tek birer kayda karşılık gelmesi gerekir. Eşleşmeyen ürünler de görünür. Stoksuz ve fiyatı olmayan ürünler karşılaştırmaya katılmaz. Tarihe tıklayarak son 10 fiyat ve stok değişimini görebilirsiniz.

Kataloğu tara düğmesi açık sekmede gruplar halinde çalışır. Tarama durursa son kaydedilen gruptan sürer. Teleskop Pet’in açık kategori sayfalarındaki KDV dahil satış fiyatı ve stok durumu okunur. Kategorilerde görünmeyen bağlantılar site haritasından tek tek kontrol edilir. Her çağrı en fazla 12 mağaza sayfası işler. Sonuçlar ve sıra teleskop.json anahtarında saklanır. 31 gün boyunca görülmeyen kayıtlar temizlenir.

Oracle sunucusunda scripts/teleskop.sh dosyası /etc/griakvaryum/teleskop.sh olarak yalnızca root tarafından okunacak şekilde, scripts/teleskop-cron dosyası /etc/cron.d/gri-teleskop olarak 0644 izinle kurulur. Görev beş dakikada bir POST /api/internal/market?source=teleskop çağrısı yapar. Tamamlanan tarama İstanbul takvim gününde bir daha başlamaz. Mevcut ödeme ve bildirim görevlerinden bağımsızdır.
