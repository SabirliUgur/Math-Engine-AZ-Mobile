---
trigger: always_on
description: Math-Engine-AZ-Mobile layihəsi üçün daimi mühəndislik və təhlükəsizlik qaydaları
---

# Math-Engine-AZ-Mobile — Daimi Mühəndislik Qaydaları

1. **Offline və Sıfır-API Prinsipi:** Heç bir xarici AI API və ya şəbəkə sorğusu əlavə etmə (GitHub Releases versiya yoxlayıcısı istisna olmaqla). Bütün riyazi, NLP və qrafik məntiqi 100% lokal işləməlidir.
2. **İkidilli (`AZ` / `EN`) Tamlıq:** Əlavə edilən və ya dəyişdirilən HƏR bir UI mətni, placeholder, xəta mesajı və bələdçi cavabı eyni anda `js/i18n.js` faylında həm `az`, həm də `en` açarları ilə yazılmalıdır. Sərt kodlanmış (hardcoded) mətn qadağandır.
   - **9-Dilli Mətn Daşması Qorunması:** `DE`, `RU` kimi uzun sözlü dillərdə (`Автоматически`, `Dezimalgenauigkeit`, `Точность десятичных`) düymə və parametr sətirlərinin kəsilməməsi/üst-üstə düşməməsi üçün `clamp()` şrift, `overflow-wrap: break-word` və stackable sətir tərtibatından (`.settings-row-stackable`) istifadə et.
3. **Mobil UX və Jest İzolyasiyası:**
   - Aşağı naviqasiya paneli (bottom navigation bar) əlavə etmək qəti qadağandır; naviqasiya yalnız sol sürüşdürmə menyusu (`☰`) ilə işləyir.
   - `Parametrlər` menyu düyməsi sol çəkməcənin ən aşağısında (tarixçə siyahısından sonra, `env(safe-area-inset-bottom)` nəzərə alınaraq) sabitlənməlidir.
   - Kalkulyator ekranı xarici kart çərçivəsi olmadan birbaşa səhifə fonu üzərində yerləşməlidir.
   - Bütün interaktiv düymələr minimum `44px × 44px` toxunma sahəsinə və `touch-action: manipulation` xüsusiyyətinə malik olmalıdır.
   - Çəkməcə (drawer) və ya popover içindəki düymə və menyularda `pointerdown`, `touchstart` və `click` hadisələrinə mütləq `e.stopPropagation()` tətbiq et.
4. **Riyazi Formatlaşdırma Standartı:** Ekranda (`Həll Addımları` və `GuideBot`) heç vaxt `sqrt(...)`, `nthRoot(...)` və ya xam LaTeX göstərmə; bütün ifadələri `formatHumanMath()` vasitəsilə `√x`, `ⁿ√x` və təmiz kəsr formatına sal.
5. **Təhlükəsizlik və Reliz Sərhədi:**
   - Hər kod dəyişikliyindən sonra `npm test` və `npm run cap:sync` əmrlərini icra et.
   - Lokal `git commit` et, lakin istifadəçinin açıq təsdiqi olmadan HEÇ VAXT `git push` və ya `git tag` əmrlərini icra etmə.
