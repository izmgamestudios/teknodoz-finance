# Teknodoz Finans — Finansal Okuryazarlık MVP

Türkçe, genç yetişkinlere yönelik oyunlaştırılmış finansal okuryazarlık uygulaması.

## Çalıştırma

```bash
npm install
npm run dev     # geliştirme
npm test        # birim testleri
npm run build   # tip kontrolü + üretim derlemesi
```

## Kapsam (Sprint 1–2, tamamlandı)

| Alan | Detay |
|---|---|
| İçerik | 4 modül, 8 ders, 24 quiz sorusu (`src/data/lessons.ts`) |
| Gamification | XP, seviye (100 XP), günlük seri, 7 rozet (`src/lib/progress.tsx`) |
| Simülatörler | Bütçe 50/30/20 + acil fon, enflasyon & bileşik getiri, kredi kartı borç kapatma (`src/lib/finance.ts`) |
| Gelir-Gider | Günlük/haftalık/aylık tablo, kategori dağılımı, CSV dışa aktarım (`src/lib/ledger.ts`) |
| Yatırım takibi | Varlık ekleme, elle fiyat güncelleme, K/Z, sınıf dağılımı (`src/lib/portfolio.ts`) |
| Öneriler | Kural tabanlı içgörüler (tasarruf oranı, acil fon, yoğunlaşma, kripto payı) + risk profiline göre hedef dağılım karşılaştırması |
| Depolama | `localStorage` (veri sunucuya gitmez) + JSON yedekle/geri yükle |

## Sunucuya kurulum (Docker + nginx)

Sunucuda Docker ve `docker compose` olmalı. Sunucunun üzerindeysen repo klasöründe `./deploy/deploy.sh local` (Docker yoksa kurar). Uzaktan, SSH anahtarınla:

```bash
./deploy/deploy.sh root@80.253.240.243
```

Betik `git archive HEAD` ile kodu `/opt/teknodoz-finance`'e gönderir, `docker compose up -d --build` çalıştırır ve `/healthz` ile doğrular. Uygulama `http://80.253.240.243/` adresinde 80. portta yayınlanır.

> HTTPS için alan adı gerekir (IP'ye Let's Encrypt sertifikası verilmez). Alan adı bağlanınca Cloudflare proxy veya Caddy önüne konabilir. Veri tarayıcıda tutulduğu için düz HTTP'de ağ üzerinden finansal veri akmaz; yine de HTTPS önerilir.

## Yol haritası

| Sprint | Görev |
|---|---|
| 3 | Supabase Auth + `supabase/schema.sql`; localStorage → DB senkronu (misafir ilerlemesini girişte birleştir) |
| 4 | Haftalık liderlik tablosu, arkadaş daveti (referral XP), push/e-posta seri hatırlatıcısı |
| 5 | Cloudflare Pages deploy, PWA/offline, içerik CMS'i (dersleri DB'ye taşı) |
| 6 | Öğrenme analitiği: ders terk oranı, yanlış cevap ısı haritası → içerik iyileştirme |

> İçerik eğitim amaçlıdır, yatırım tavsiyesi değildir. Oran/faiz değerleri simülatörde kullanıcı girdisidir; güncel resmî verilerle karşılaştırılmalıdır.
