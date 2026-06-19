# AlphaNumeric — Yeni Özellikler & Cila Tasarımı

**Tarih:** 2026-06-19
**Proje:** Bir Kelime Bir İşlem (AlphaNumeric) — React Native / Expo, çevrimdışı, backend yok
**Durum:** Tasarım onaylandı, implementasyon planına geçiliyor

## 1. Amaç ve Kapsam

Mevcut oyuna dört yönde geliştirme:

1. **Conundrum (anagram turu)** — yeni oyun türü; hem bağımsız mod hem otomatik final turu.
2. **Başarımlar & istatistik** — rozet sistemi ve ömür-boyu istatistik ekranı.
3. **Performans** — büyük EN sözlüğünün tembel yüklenmesi ve arama indeksi.
4. **Erişilebilirlik & animasyon** — ekran okuyucu desteği, reduce-motion, hafif animasyonlar.

**Kapsam dışı (bu sürümde):** Ses efektleri (sonraya ertelendi), gerçek-zamanlı çok-oyunculu/backend, mağaza yayın hazırlığı, otomatik testler (kullanıcı seçmedi — yine de yeni saf mantık modülleri test edilebilir tutulacak).

**Tasarım ilkesi:** Mevcut felsefeye sadakat — bağımlılığı az, tamamen çevrimdışı, deterministik (seed) altyapıyı koru.

## 2. Mevcut Mimari (özet)

- `App.js` — basit `route` tabanlı yönlendirme + session yönetimi (`single` / `duel` / `challenge`). Yeni navigasyon kütüphanesi yok.
- `src/game/` — saf mantık: `numbers.js` (çözülebilir işlem üreteci), `letters.js` (harf çekimi), `dictionary.js` (dil-duyarlı sözlük), `challenge.js` (seed'li PRNG `mulberry32`, deterministik soru üretimi, kod encode/decode).
- `src/screens/` — Home, Numbers, Letters, Result, Scores, Challenge.
- `src/storage.js` — AsyncStorage: `@bkbi/history/v1` (son 50), `@bkbi/highscores/v1` (oyun+soru-sayısı kırılımı).
- `src/theme.js`, `src/i18n.js` (TR/EN), `src/haptics.js`, `src/components/ui.js` (Button/Header/Card/Pop), `Confetti.js`, `useCountdown.js`.
- Sözlük: TR 33.913, EN 202.565 kelime; ikisi de `dictionary.js`'te **eager import**.

## 3. Özellik Tasarımları

### 3.1 Conundrum (anagram turu)

**Yeni dosya: `src/game/conundrum.js`** (saf mantık)

- `nineLetterPool(lang)` — aktif dilin sözlüğünden tam 9 harfli kelimeler; dil başına **bir kez tembel** kurulur (`dictionary.js`'teki `getSet` deseni gibi `POOLS[lang]` memoizasyonu). Tek kelimeli, alfabetik filtreler dictionary'nin zaten temizlenmiş listesinden gelir.
- `generateConundrum(lang, rng = Math.random)` → `{ source, scrambled }`
  - Havuzdan `rng` ile bir kelime seç (seed uyumu için `rng` zorunlu parametre).
  - Harfleri `rng` ile karıştır; karışığın kaynağa eşit olmamasını garanti et (gerekirse yeniden karıştır).
- `checkConundrum(answer, scrambled, lang)` → `boolean`
  - Doğru sayılma kuralı (klasik Countdown): cevap, `scrambled`'ın **tüm 9 harfini kullanan geçerli bir kelime** olmalı. Yani: `answer` uzunluğu 9 **ve** `scrambled` ile birebir anagram (harf çoklukları eşit) **ve** `isValidWord(answer, lang)`. Kaynak kelimeyle aynı olmak zorunda değil.
- TR büyük/küçük harf: `dictionary.js`'teki `lower/upper` yardımcıları kullanılacak (İ/ı tuzağı).

**Ekran: `src/screens/ConundrumScreen.js`** (LettersScreen desenini izler)

- Üstte karışık 9 harf (sabit, kaynak çözüm gizli).
- Oyuncu harflere dokunarak cevabını dizer (LettersScreen'in word/rack mekaniği yeniden kullanılır).
- Yarışma modunda `useCountdown` (öneri: 30 sn); Rahat modda süre yok.
- Onayla → `checkConundrum`. Doğruysa konfeti + büyük puan; süre dolunca/bitince **kaynak kelime** açıklanır.
- Puan: sabit yüksek değer (öneri: **+18**), ipucu yok.
- `series` prop'u ile oturum/final akışına uyumlu (`onComplete(score)`).

**Akış entegrasyonu (`App.js` + `challenge.js`)**

- **Otomatik final turu:** Düello **ve** tek-tür oturumların (5/10) sonuna bir Conundrum eklenir.
  - `session.total` mantığı korunur; final adımı ayrı işaretlenir (örn. `session.finalConundrum = true`, oynanışta `index === total` özel durumu **veya** soru dizisine `type:'conundrum'` ekleme).
  - **Önerilen yaklaşım:** `buildQuestions`/`session` üretiminde soru dizisine sona bir `{ type:'conundrum' }` adımı eklemek; `App.js`'teki `route==='play'` dalında `currentGame==='conundrum'` → `ConundrumScreen` render. Bu sayede `challenge` (kod ile) akışı da deterministik olarak final turu içerir.
  - `maxForGame` final Conundrum puanını üst sınıra ekler.
- **Bağımsız mod:** HomeScreen'e **Conundrum kartı**; `onSelect('conundrum')` → tek soruluk Conundrum session.
- **Skor kırılımı:** `storage` highKey'e `conundrum-1` gibi yeni anahtar doğal olarak eklenir (kod değişikliği gerektirmez).

**i18n:** Yeni anahtarlar (`gConundrumTitle`, `gConundrumSub`, `conundrumLead`, `conundrumReveal`, `conundrumCorrect`, `duelConundrum`, vb.) TR+EN.

### 3.2 Başarımlar & İstatistik

**Sorun:** `history` 50 ile sınırlı → ömür-boyu istatistik için ayrı toplam sayaçlar gerekir.

**Storage genişlemesi (`src/storage.js`)**

- Yeni anahtar `@bkbi/stats/v1`:
  ```
  {
    gamesPlayed, totalScore,
    byGame: { numbers, letters, duel, conundrum },   // oyun sayıları
    longestWordLen, longestWord,                       // en uzun bulunan kelime
    conundrumsSolved,
    daysPlayed: [ "2026-06-19", ... ] (veya sayaç),
    firstPlayedAt, lastPlayedAt
  }
  ```
- Yeni anahtar `@bkbi/achievements/v1`: `{ [achievementId]: { unlockedAt } }`.
- `saveResult(entry)` **zenginleştirilir:** çağıran ekranlardan ek metrikler geçer
  (`longestWord`, `conundrumSolved`, `duelWon` vb.). `saveResult` içinde:
  1. history + highscores (mevcut davranış korunur),
  2. stats sayaçları güncellenir,
  3. başarımlar kontrol edilir → **yeni açılanların listesi** dönüş değerine eklenir
     (`{ isRecord, best, newAchievements: [...] }`).
- Geriye dönük uyumluluk: eksik anahtarlar varsayılan boş nesneyle başlatılır.

**Başarım tanımları (`src/game/achievements.js`)** — statik dizi, saf fonksiyonlar

- ~12 rozet, her biri `{ id, emoji, titleKey, descKey, check(stats, entry) }`.
- Örnekler: İlk zafer, 7+ harfli kelime, 9 harfli (mükemmel) kelime, Conundrum çöz, 10 Conundrum, Düello galibi, Rekor kır, 10/25/100 oyun, hedefe tam ulaş, hem TR hem EN oyna.
- `checkAchievements(stats, entry, unlocked)` → yeni açılan id listesi.

**Sonuç entegrasyonu (`ResultScreen.js`)**

- `saveResult` dönüşündeki `newAchievements` varsa, ResultScreen'de **rozet banner/toast** (`Pop` + emoji + başlık) gösterilir; `celebrate` zaten konfeti tetikliyor.

**Ekran: `ScoresScreen.js` → sekmeli "İstatistik · Skorlar · Başarımlar"**

- Üstte 3 sekme (basit state, yeni bağımlılık yok).
- **İstatistik:** sayaç kartları (oynanan oyun, toplam puan, en uzun kelime, çözülen Conundrum, oynanan gün).
- **Skorlar:** mevcut en yüksek skorlar + geçmiş (değişmez).
- **Başarımlar:** rozet ızgarası; açılanlar renkli, kilitliler soluk + açıklama.
- Menüden ekran adı güncellenir; yeni menü kartı **eklenmez**.

### 3.3 Performans

- **EN sözlüğü tembel yükleme (`dictionary.js`):**
  - Şu an `import EN from '../data/words_en.json'` açılışta 2MB parse ettiriyor.
  - TR varsayılan eager kalır; EN yalnızca dile geçildiğinde `require('../data/words_en.json')` ile yüklenir (Metro `require` JSON'u destekler). `LISTS` tembel getter'a dönüşür.
  - Açılış JS parse yükü düşer; TR kullanıcısı 2MB ödemez.
- **Arama indeksi:**
  - `bestWords` ve Conundrum havuzu için dil başına **uzunluğa göre gruplanmış indeks** (memoized): `byLen[lang][n] = [...]`. Tekrarlı tam tarama yerine ilgili uzunluk dilimleri taranır.
  - 9-harfli Conundrum havuzu bu indeksten `byLen[lang][9]` ile bedavaya gelir.
- Davranış birebir korunur (aynı kelimeler bulunur); yalnızca veri erişim biçimi değişir.

### 3.4 Erişilebilirlik & Animasyon

- **Ekran okuyucu:** taşlara/butonlara `accessibilityLabel` + `accessibilityRole="button"`; harflerin tek tek okunması için anlamlı etiketler. Sonuç banner'ına `accessibilityLiveRegion="polite"` (otomatik duyuru).
- **Reduce-motion:** `AccessibilityInfo.isReduceMotionEnabled()` + değişiklik dinleyicisi; açıksa Confetti ve `Pop`/geçiş animasyonları kısılır/atlanır. Tek noktadan (örn. `useReduceMotion` kancası) yönetilir.
- **Animasyon cilası:** taş yerleşimi ve ekran/banner geçişlerinde hafif `Animated`/`LayoutAnimation` (RN dahili, **yeni bağımlılık yok**). Mevcut `Pop` bileşeni temel alınır.
- Dokunma hedefleri gözden geçirilir (mevcut taşlar 58×64 — yeterli; küçük butonlar kontrol edilir).

## 4. Önemli Teknik Kararlar

| Karar | Seçim | Gerekçe |
|---|---|---|
| Conundrum doğrulama | Tüm 9 harfi kullanan herhangi geçerli kelime | Klasik Countdown kuralı, daha adil |
| Final turu kapsamı | Düello + tüm oturumlar | Kullanıcı tercihi |
| EN sözlük | Dile geçince lazy `require` | Açılış hızı; TR kullanıcısı 2MB ödemez |
| Stats depolama | Ayrı `@bkbi/stats/v1` toplam sayaç | history 50 sınırı ömür-boyu istatistiğe yetmez |
| Başarım ekranı | Scores'u sekmeli yap | Menü kalabalığı yok |
| Animasyon | RN dahili `Animated`/`LayoutAnimation` | Bağımlılığı az tutma ilkesi |
| Ses | Kapsam dışı | Kullanıcı erteledi |

## 5. Modül Sınırları (tek sorumluluk)

- `game/conundrum.js` — saf üretim/doğrulama; UI bilmez; rng enjekte edilir → test edilebilir, seed uyumlu.
- `game/achievements.js` — saf rozet tanımları + kontrol; storage/UI bilmez.
- `storage.js` — kalıcılık + sayaç/rozet güncelleme orkestrasyonu (tek yazma noktası).
- `screens/ConundrumScreen.js` — yalnızca Conundrum UI; mantığı `game/conundrum.js`'ten alır.
- `dictionary.js` — sözlük erişimi + indeks; tembel yükleme burada kapsüllenir.

## 6. Faz Sırası (implementasyon planına temel)

1. **Altyapı:** `storage.js` stats/achievements genişlemesi + `game/achievements.js`.
2. **Conundrum:** `game/conundrum.js` + `ConundrumScreen.js` + `App.js`/`challenge.js` akış entegrasyonu + i18n.
3. **İstatistik/Başarım ekranı:** `ScoresScreen.js` sekmeli yapı + `ResultScreen.js` rozet banner'ı.
4. **Performans:** `dictionary.js` lazy EN + uzunluk indeksi.
5. **Erişilebilirlik & animasyon:** etiketler, reduce-motion kancası, geçiş animasyonları.

## 7. Riskler / Açık Noktalar

- **EN lazy `require`:** Metro bundler statik `require` ile JSON'u yine de bundle'a katabilir; gerçek kazanç "parse erteleme" düzeyinde olabilir. Implementasyonda doğrulanacak; kazanç yetersizse en azından `Set`/indeks kurulumu tembel kalır.
- **Conundrum havuzu kalitesi:** 9 harfli kelimeler arasında nadir/zor kelimeler olabilir; gerekirse "yaygın kelime" filtresi (sıklık verisi yok) yerine havuzu olduğu gibi bırak + kaynak cevabı her zaman göster.
- **Geriye dönük veri:** mevcut kullanıcılarda stats anahtarı yok → ilk açılışta sıfırdan başlar (geçmiş history'den geriye doldurma yapılmaz; basitlik tercih edildi).
