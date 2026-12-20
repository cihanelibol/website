# Gri Akvaryum Oracle dağıtımı

19 Aralık 2026 tarihinde Frankfurt AD-2'de ayrı bir E2.1.Micro kuruldu.
Test konteyneri `gri-stage` yalnızca 127.0.0.1:3000 üzerinde çalışır.
Caddy test yapılandırması yalnızca 127.0.0.1:8080 dinler.
Test ortamı yerel Neon bağlantısını kullanır. Veri yazan testler çalıştırmayın.
Oturum anahtarı test için üretilmiştir. Canlıda kullanmayın.

## Derleme

Proje kökünde Linux amd64 Docker ile çalıştırın.

```sh
docker build --platform linux/amd64 -f deploy/oci/Dockerfile -t griakvaryum:oci .
docker save -o .vercel/gri-oci.tar griakvaryum:oci
```

Sunucuya SSH ile aktarın. Sunucuda `sudo docker load -i gri-oci.tar`
çalıştırıp imaj kimliğini yerel kopyayla karşılaştırın.
Dockerfile.dockerignore yalnızca uygulama kaynaklarını ve statik dosyaları alır.
Sunucunun RAM kapasitesi sınırlı olduğu için derlemeyi sunucuda yapmayın.

## Canlı geçiş

1. Vercel'deki 12 üretim değişkenini doğrulayın. Maskelenmiş değerleri kullanmayın.
   Neon hedefi, Google OAuth bilgileri, yönetici listesi ve katalog kimliği
   canlıyla eşleşmeli. SESSION_SECRET değişirse mevcut oturumlar, sipariş
   bağlantıları ve kurtarma kodları etkilenebilir. MFA durumunu yeniden kontrol edin.
   Ödeme ve posta anahtarlarını sağlayıcılarından doğrulayın.
2. Yeni CRON_SECRET için en az 32 rastgele bayt kullanın. APP_ORIGIN değerini
   https://griakvaryum.com ve TRUST_CADDY değerini 1 yapın. VERCEL değişkenlerini
   taşımayın. /etc/griakvaryum/production.env dosyasını root:root 0600 olarak
   saklayın. Docker env dosyasında değerleri tırnak içine almayın.
3. Test konteynerini durdurun. Üretimi aynı imajla ve ayrı adla başlatın.

   ```sh
   sudo docker stop gri-stage
   sudo docker run -d --name gri-live --restart unless-stopped --memory=620m \
     --memory-swap=1200m --cpus=1 --cap-drop ALL --security-opt no-new-privileges \
     -p 127.0.0.1:3000:3000 --env-file /etc/griakvaryum/production.env griakvaryum:oci
   curl -fsS -H 'Host: griakvaryum.com' http://127.0.0.1:8080/urunler -o /dev/null
   ```

4. Caddyfile dosyasını doğrulayın. Sunucunun güvenlik duvarında TCP 80 ve 443
   için kalıcı izin verin. 3000 portunu dışarı açmayın. SSH kaynak IP kısıtını koruyun.
   Caddy üretim dosyasını etkinleştirin. Natro'da kök A kaydını Oracle IP'sine,
   www CNAME kaydını griakvaryum.com adresine yönlendirin. Önce Oracle IP'sini
   yeniden doğrulayın. MX ve TXT kayıtlarını koruyun.
5. Her iki alan adının TLS sertifikasını, yönlendirmeleri, giriş, katalog, sepet,
   ödeme dönüşü ve e-posta yapılandırmasını doğrulayın. Vercel görevlerini devreden
   çıkarınca jobs.sh dosyasını /etc/griakvaryum/jobs.sh ve cron dosyasını
   /etc/cron.d/griakvaryum olarak kurun. İki zamanlayıcıyı birlikte çalıştırmayın.
   İlk çalıştırmanın sonucunu kontrol edin.

## Geri dönüş

Geçiş öncesi Vercel dağıtımının çalıştığını doğrulayın. Oracle görevlerini durdurun.
Natro'da eski kayıtları geri alın. 19 Aralık'taki kök A kaydı 216.198.79.1,
www CNAME kaydı 918b032296f28619.vercel-dns-017.com idi. DNS yayılımı boyunca
iki ortamı erişilebilir tutun. Vercel görevlerini yeniden doğrulayın.
