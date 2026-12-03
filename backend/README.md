# Kampüs Etkinlikleri API

Node + Express ile yazılmış REST API. Veriler MongoDB'de (Mongoose) tutuluyor. Sprint 10 ile kullanıcı kaydı, giriş ve JWT eklendi: etkinlikleri herkes görebilir ama yalnızca giriş yapan kullanıcı oluşturabilir, yalnızca sahibi değiştirip silebilir.

## Çalıştırma

```bash
cd backend
npm install
cp .env.example .env    # sonra MONGODB_URI ve JWT_SECRET'ı kendi değerlerinle değiştir
npm run seed            # veritabanını 6 örnek etkinlikle doldurur
npm run dev
```

Sunucu `http://localhost:3000` adresinde açılır. Önce veritabanına bağlanır, bağlanamazsa hata yazıp kapanır.

`npm run seed` her çalıştığında kullanıcıları ve etkinlikleri temizler, bir seed kullanıcısı (`seed@kampus.local`, parolası rastgele ve hash'li) oluşturup 6 etkinliği ona bağlar; kaç kez çalışırsa çalışsın 6 etkinlik olur.

## Ortam değişkenleri

| Değişken | Açıklama | Örnek |
| --- | --- | --- |
| `PORT` | Sunucunun dinlediği port | `3000` |
| `MONGODB_URI` | MongoDB bağlantı adresi, sonunda veritabanı adı | `mongodb://127.0.0.1:27017/kampus` |
| `JWT_SECRET` | Token'ları imzalayan gizli anahtar (uzun ve rastgele). Yoksa sunucu açılmaz | `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` ile üretilebilir |
| `JWT_EXPIRES_IN` | Token'ın geçerlilik süresi | `1h` |

Atlas kullanırken adres `mongodb+srv://...mongodb.net/kampus` biçimindedir. Gerçek adres (şifreyle birlikte) ve `JWT_SECRET` sadece `.env` dosyasına yazılır; `.env` GitHub'a gönderilmez. Kodda bu değerler için yedek değer yoktur.

## Klasörler

| Dosya | İşi |
| --- | --- |
| `src/server.js` | `.env`'i okur, veritabanına bağlanır, portu dinler |
| `src/app.js` | Express uygulaması, middleware'ler, route'lar, 404 ve hata yakalayıcı |
| `src/config/database.js` | MongoDB bağlantısı (`connectDatabase`) |
| `src/models/event-model.js` | Etkinlik schema'sı ve `Event` modeli (`owner` dahil) |
| `src/models/user-model.js` | Kullanıcı schema'sı; `passwordHash` yanıtlarda gizlenir |
| `src/middleware/auth.js` | `Authorization: Bearer <token>` başlığını doğrular, `req.user` ayarlar |
| `src/controllers/auth-controller.js` | Kayıt, giriş, `/auth/me` |
| `src/routes/auth-routes.js` | `/auth` rotaları |
| `src/controllers/event-controller.js` | Etkinlik istekleri, sahiplik kontrolü |
| `src/routes/event-routes.js` | Adres → controller eşlemesi |
| `src/data/seed-events.js` | Örnek 6 etkinlik |
| `src/seed.js` | `npm run seed` scripti |

## Schema kuralları

| Alan | Kural |
| --- | --- |
| `title` | zorunlu, trim, 3–100 karakter |
| `category` | zorunlu, sadece `Seminer`, `Atölye`, `Söyleşi`, `Yarışma` |
| `date` | zorunlu, metin (örn. `2026-12-20`) |
| `capacity` | sayı, 0'dan küçük olamaz, varsayılan 0 |
| `time`, `location` | trim, varsayılan boş |
| `description` | trim, en fazla 500 karakter |
| `owner` | zorunlu, kullanıcının `_id`'si; token'dan gelir, sonradan değiştirilemez |

`timestamps: true` sayesinde her kayıtta `createdAt` ve `updatedAt` otomatik oluşur.

## REST sözleşmesi

| Method | Endpoint | Amaç | Başarılı | Hata | Durum |
| --- | --- | --- | --- | --- | --- |
| GET | `/health` | Sunucu ayakta mı | 200 | — | Sprint 7 |
| POST | `/auth/register` | Kayıt (`name`, `email`, `password` en az 6) | 201 | 400, 409 | Sprint 10 |
| POST | `/auth/login` | Giriş, `{ token, user }` döner | 200 | 401 | Sprint 10 |
| GET | `/auth/me` | Token sahibini döndürür (token gerekli) | 200 | 401 | Sprint 10 |
| GET | `/events` | Listeyi getir (`?category=` ile filtre, tarihe göre sıralı) | 200 | — | Sprint 8 |
| GET | `/events/:id` | Tek etkinlik (`:id` MongoDB `_id`'si) | 200 | 404 | Sprint 8 |
| POST | `/events` | Yeni etkinlik (token gerekli) (owner token'dan) | 201 | 400, 401 | Sprint 10 |
| PATCH | `/events/:id` | Güncelle (token gerekli) (sadece sahibi) | 200 | 400, 401, 403, 404 | Sprint 9 + 10 |
| DELETE | `/events/:id` | Sil (token gerekli) (sadece sahibi) | 204 | 401, 403, 404 | Sprint 9 + 10 |

- Geçersiz biçimdeki id (`/events/yok`) de, biçimi doğru ama olmayan id de 404 döner.
- Schema kurallarına uymayan POST 400 döner, sunucu çökmez.
- Beklenmeyen bir hata olursa hata yakalayıcı 500 döner.
- "(token gerekli)" yazan istekler `Authorization: Bearer <token>` başlığı ister. Token yoksa, `Bearer` öneki yoksa, bozuksa ya da süresi dolmuşsa 401 döner.
- 401 "seni tanımıyorum" (token yok/geçersiz), 403 "seni tanıyorum ama bu senin değil" (başkasının etkinliği) demektir. Önce etkinliğin var olup olmadığına bakılır (404), sonra sahibine (403).
- PATCH'te `_id`, `owner`, `createdAt`, `updatedAt` değiştirilemez; gönderilirse yok sayılır.
- Girişte kayıtsız e-posta ve yanlış parola aynı mesajla 401 alır.

Bütün hatalar aynı biçimde döner:

```json
{ "error": { "message": "Event not found" } }
```

## Postman

İstekler `requests/kampus-api.json` dosyasında (Collection v2.1). Postman'de Import ile açılabilir.

Koleksiyon sırayla çalıştırılınca kendi değişkenlerini doldurur: kayıt istekleri her seferinde yeni e-posta üretir, `POST login A` ve `POST login B` token'ları `tokenA` / `tokenB` değişkenlerine kaydeder, korumalı istekler bunları Bearer token olarak kullanır. `GET events` ilk kaydın `_id`'sini `eventId`'ye, `POST event (A)` oluşan etkinliği `myEventId`'ye yazar. Senaryo: A ve B kaydolur, A etkinlik oluşturur, B'nin değiştirme/silme denemesi 403, A'nınki 200 / 204 alır.

```bash
npx newman run requests/kampus-api.json
```
