# Kavuşma Kulesi 💖

İki kişilik, telefon ve bilgisayardan web tarayıcısı üzerinden oynanan romantik işbirliği bulmaca oyunu.

## Özellikler
- **5 Farklı Tema, 20 Özgün Bölüm:** Sıcak Ev & Gün Batımı, Saat Kulesi & Makaralar, Yağmurlu Sera & Gece, Yıldızlı Rüya Katları, Bulutların Üstünde Şafak.
- **12+ İşbirliği Mekaniği:** Basınç düğmeleri, kapı kolları, sarkıtılan ipler, çift kalp mührü, ağırlık makaraları, kapaktan sandık düşürme, zamanlı saat anahtarları, hava akımı fanları, raylı fenerle karanlığı aydınlatma, kırılgan camlar ve fırtına perdesi, kalp atışı blokları, yıldız portalları, ters yerçekimi kristalleri, yankı gölgesi ve ışık ipi.
- **3 Oynanış Modu:**
  1. İki ayrı telefondan **Oda Kodu / Link** ile online
  2. Aynı cihazda karakter değiştirerek sırayla
  3. Aynı bilgisayarda (`WASD + E` ve `Ok Tuşları + Enter`)
- **Karakter Özelleştirme, İfade Balonları & Kavuşma Albümü:** İsim, saç/kıyafet rengi ve aksesuar seçimi, kalp/selam/bekle işaretleri ve 20. bölüm sonunda indirilebilir **Kavuşma Sertifikası**.

## Aynı Wi-Fi Üzerinden İki Telefonla Oynamak
```bash
npm install
npm run build
npm start
```
Terminalde yazan `http://<YEREL-IP>:3000` adresini her iki telefondan açın. Biriniz **Oda Kur** deyip kodu veya linki paylaşsın, diğeriniz katılsın!

## Uzaktan (Mobil Veri ile) Oynamak İçin Ücretsiz Yayınlama
Proje içindeki `render.yaml` dosyası ile [Render](https://render.com) veya Railway üzerine tek adımda deploy edip kalıcı bir web linki alabilirsiniz.

## Geliştirme & Testler
```bash
npm test      # 20 bölüm bütünlük + tüm mekanik testleri
npm run build # TypeScript kontrolü ve üretim derlemesi
```
