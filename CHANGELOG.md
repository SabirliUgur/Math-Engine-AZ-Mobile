# Dəyişikliklər Tarixçəsi (Changelog)

Bütün önəmli dəyişikliklər və yeniliklər bu sənəddə qeyd olunur.
Format [Keep a Changelog](https://keepachangelog.com/az/1.0.0/) standartına və [Semantik Versiyalaşdırma](https://semver.org/lang/az/) qaydalarına uyğundur.

> **Qeyd (Mobile Transition):** `v3.6.0`-dan sonra veb-only yeniləmələr dayandırılıb və layihə müstəqil **Android Tətbiqinə (`Mobile v1.0.0`)** keçid edib.

---

## [Mobile v1.9.8] - 2026-12-13 — "Uniform Cursor Arrows & i18n Cleanup"

### ⌨️ Klaviatura (`index.html`, `style.css`)
- **`←` / `→` düymələri**: mətn simvolları (U+2190 / U+2192) eyni ölçülü inline SVG oxlarla əvəz edildi. Bəzi Android şriftlərində (məsələn, Galaxy S24) iki simvol fərqli ölçüdə çəkildiyindən düymələr vizual olaraq qeyri-bərabər görünürdü.

### 🧹 Təmizlik (`app.js`, `js/i18n.js`, `js/ui-strings.js`)
- İstifadə olunmayan `geoSelectPrompt` (9 dil) və `u161` (9 dil) tərcümə açarları silindi; fiqur seçilməyəndə diaqram qutusu boş qalır.

### 🔧 Versiya
- `versionCode 36`, `versionName 1.9.8`.

---

## [Mobile v1.9.7] - 2026-12-13 — "Cleaner Panels, Shorter Geometry Labels & Stable Calculator Height"

### 🎨 Parametrlər və Düsturlar (`style.css`)
- Parametrlər və Düsturlar bölmələrindəki xarici arxa lövhə (kart çərçivəsi: fon, haşiyə, kölgə, boşluq) silindi; daxili kartlar saxlanıldı.

### 📐 Həndəsə (`js/i18n.js`, `js/visual-charts.js`, `app.js`, `index.html`)
- **Başlıq**: "2D Həndəsi Çertyoj" yazısı "Vizual görünüş" ilə əvəzləndi (az, en, tr, ru, de, fr, it, pl, es — 9 dildə sinxron).
- **Düymələr**: fəza fiqurlarında "2D Çertyoj" və "3D Görünüş" düymələri sadəcə "2D" və "3D" oldu (9 dildə).
- **İlkin fiqur**: Həndəsə bölməsi açılanda ilk fiqurdan (Dairə) başlayır; "— Fiqur seçin —" boş seçimi ləğv edildi.

### 🧮 Kalkulyator (`app.js`, `style.css`)
- **Enter-dən sonra sürüşmə düzəldildi**: "Həll Addımları" kartı açılanda `is-calc-full` sinfi çıxır, sol sütunun minimum hündürlüyü başlıq zolağını nəzərə almadığından panel ~63px böyüyür, ekran və düymələr aşağı itələnirdi. Yeni `initCalcFillHeight()` istifadə oluna bilən hündürlüyü ölçüb `--calc-fill-h` dəyişəninə yazır və panel hər iki rejimdə eyni hündürlükdə qalır.

### 🔧 Versiya
- `versionCode 35`, `versionName 1.9.7`.

---

## [Mobile v1.7.4] - 2026-11-30 — "Polynomial Factoring, Scientific Unit Converter, Dual Worksheets & Discovery Dots"

### 🧮 Çoxhədlilərin Vuruqlara Ayrılması & Elmi Vahid Çeviricisi (`js/math-core.js`, `js/step-solver.js`)
- **Çoxhədlilərin Vuruqlara Ayrılması**: Kvadrat üçhədli $ax^2 + bx + c$, müxtəsər vurma düsturları $a^2 - b^2$, $a^3 \pm b^3$ və ortaq vuruğun mötərizə xaricinə çıxarılması dəstəkləndi; `StepSolver.solveFactorization` ilə addım-addım həll təmin edildi.
- **Elmi Vahid Çeviricisi (`MathCore.convertUnit`)**: 8 elmi kateqoriya (Bucaq: `DEG`, `RAD`, `GRAD`, `DMS`; Uzunluq, Sahə, Həcm, Kütlə, Sürət, Enerji, Təzyiq) və dəqiq çevirmə əmsalları əlavə edildi.

### 📊 Müəllim/Şagird Dual PNG Vərəqi & Limit Markeri (`js/visual-charts.js`)
- **Dual İş Vərəqi İxracı**: Tarixçədə seçilmiş 2–8 misaldan 2 ayrı yüksək keyfiyyətli PNG vərəqi (şagird üçün boş sual vərəqi və müəllim üçün addım-addım həlli olan cavab açarı) yaradan ixrac funksiyası tətbiq edildi.
- **Limit Qrafiki Sinxronizasiyası**: `Analiz -> Limit` bölməsində $(a, L)$ açıq dairə (hole marker) qrafik pəncərəsi yeniləndikdə sinxron qalması təmin edildi.

### 🤖 GuideBot Bələdçi Yenilikləri (`js/guide-bot.js`)
- **İnterfeys Turunun Silinməsi**: `TOUR_STEPS` ləğv edildi, `AKTİV İFADƏ` balonundakı xam sintaksis təmizləndi.
- **Lokalizasiya & İnteqrasiya**: Azərbaycan dilində `"Notice"` başlığı `"Nəticə"` ilə əvəz edildi; Bələdçi Vahid Çeviricisi və Vuruqlara Ayırma sorğularına bağlandı.

### 📱 Mobil Qabıq, Menyu və Kəşf Nöqtələri (`index.html`, `style.css`, `app.js`, `js/i18n.js`)
- **Yeni Bölmələr və Keçidlər**: Yan menyuya `Vahid Çeviricisi` bölməsi, `Cəbr` bölməsinə `Vuruqlara Ayırma` alt-tabı, `Tarixçə` panelinə `Dual Vərəq Paylaş` düyməsi əlavə edildi.
- **Kəşf Nöqtələri (`Discovery Dots`)**: Yeni bölmələrin üzərində istifadəçi toxunduqda sönən rəngli indikatorlar tətbiq olundu (`localStorage` ilə saxlanılır).
- **İkidilli Bütövlük**: Hər bir yeni element üçün `az` və `en` dillərində 58 yeni açar `js/i18n.js`-ə əlavə edildi (`versionCode 12`).

---

## [Mobile v1.7.1] - 2026-11-29 — "GuideBot Right-to-Left Slide-Over Drawer, 3-Dot Settings Fix, Absolute Value Parser & Tour Polish"

### 📱 Sağdan Sola Sürüşən Drawer & 3 Nöqtəli (`⋮`) Mini-Ayarlar (`style.css`, `js/guide-bot.js`)
- **Sağ Kənar Slide-Over Drawer**: GuideBot alt vərəq (bottom sheet) dizaynından çıxarılaraq sağ kənara bərkidilmiş tam hündürlüklü (`top: 0; right: 0; bottom: 0; width: min(92vw, 420px); height: 100dvh; border-radius: 20px 0 0 20px;`) üfüqi slide-over drawer panelinə çevrildi (`translateX(100%)` ↔ `translateX(0)`).
- **Üfüqi Sürüşdürmə (Swipe) İdarəetməsi**: Sağ kənardakı tutacaqdan sola sürüşdürmə paneli açır; panel daxilində soldan sağa üfüqi sürüşdürmə (`dx > 50px`) və ya sol tərəfdəki arxa fona toxunma drawer-i sağa bağlayır.
- **`⋮` Mini-Ayarlar Menyu Düzəlişi**: `⋮` düyməsinə 44×44px toxunma sahəsi verildi, `pointerdown`, `touchstart` və `click` hadisələrində `stopPropagation()` çağırılaraq toxunmanın udulmasının qarşısı alındı; menyu drawer daxilində görünən şəkildə (`top: 54px; z-index: 1030`) bərkidildi.

### 🧮 Modul (`|x|`), Səliqəli Format & İnterfeys Turu (`js/guide-bot.js`, `js/math-core.js`, `js/step-solver.js`, `js/formula-hub.js`, `app.js`, `js/i18n.js`)
- **Şaquli Xətli Mütləq Qiymət (`|x|`, `|-5|`)**: Həm GuideBot normalizatorunda, həm də `MathCore.tokenize` mühərrikində `|...|` ifadələri `abs(...)` çevrilərək hesablanır (`|-5| = 5`), mütləq qiymət qaydası Sokratik izah edilir və `"Kalkulyatora Göndər / Open in Calculator"` təklif olunur.
- **Səliqəli Köklər və İkiqat Mötərizələrin Təmizlənməsi**: `js/step-solver.js` və `js/guide-bot.js` formatlayıcısında xam `sqrt(x)` əvəzinə `√x` (mürəkkəb kökaltı üçün `√(x)`) göstərilir, `((sqrt(3)) / (2))` kimi serializasiya mötərizələri təmizlənərək `√3 / 2` kimi təmiz göstərilir.
- **İnterfeys Turu 3/4 Addımı Düzəlişi**: Addım 2/4-dən "Növbəti" basıldıqda addım 3/4-ün ötürülməsinin qarşısı alındı — hədəf Qrafik bölməsinə keçid və toolbar/panel vurğulaması ardıcıl icra olunur.
- **Düstur Filtrləməsi, Diskriminant Üst İndeksi & İngilis Dili Statusu**:
  - `"Pythagorean identity"` axtarışı yalnız Triqonometriya eyniliklərini qaytarır (`Difference of Squares` bloklandı) və `"Əlaqəli düsturlar"` mövzunun kateqoriyasına uyğun sərt filtrlənir.
  - `js/formula-hub.js`-də `D = b² - 4ac` düzgün `²` üst indeksi ilə göstərilir.
  - `Check for Updates` status banneri ingilis dilində düzgün tərcümə olundu: `"You are using the latest version (Mobile v1.7.1)."` (`versionCode 9`).

---

## [Mobile v1.7.0] - 2026-11-29 — "GuideBot 3.0 (Persistent Chat, Edge-Handle/Circle Switcher, Place-Value Breakdown, Function/Equation Classifier) & Settings Cleanup"

### ⚙️ Parametrlər Təmizlənməsi (`index.html`, `style.css`, `app.js`, `js/i18n.js`)
- **Qısayolların Silinməsi & Tək Vibrasiya Keçidi**: `Sistem Məlumatı` kartından köhnə masaüstü `Qısayol Düymələri` bloku silindi; `Düymə Vibrasiyası` 2-düyməli seqment əvəzinə `math_engine_az_haptic` ilə bağlı tək səliqəli **switch** (`#hapticToggle`) oldu.
- **GuideBot Həmişə Aktivdir**: `İnteraktiv Bələdçi` keçidi `Təkmilləşmiş Xüsusiyyətlər` kartından çıxarılaraq tətbiq boyunca standart aktiv edildi; kart daxilində lokalizə olunmuş `"Hələlik yeni bir şey yoxdur"` / `"Nothing new here yet"` boş vəziyyət mesajı göstərilir.

### 🤖 GuideBot 3.0 — Qalıcı Söhbət, `⋮` Mini-Ayarlar & Kənar Çubuq (`js/guide-bot.js`)
- **Qalıcı Söhbət Keçmişi**: İstifadəçi və bot mesajları `localStorage`-da (`math_engine_az_guide_history`, son 50 mesaj) yadda saxlanır.
- **Başlıqda `⋮` Mini-Ayarlar & Kənar Çubuq / Üzən Dairə Keçidi**: Başlıqdakı zibil qutusu ikonu `⋮` (`more_vert`) menyusu ilə əvəz olundu. Menyu içində `Kənar Çubuq / Edge Handle` (standart — sağ kənardan sola sürüşdürmə ilə açılan çubuq) ↔ `Üzən Dairə / Floating Circle` keçidi (`math_engine_az_guide_style`) və `Söhbət Keçmişini Təmizlə` düyməsi yerləşir.
- **Mərtəbə Ayrılışı, `sın30`, Funksiya vs. Tənlik & Marşrut Düzəlişləri**:
  - Tam (`555 = 500 + 50 + 5`) və onluq toplama/çıxma (`276.7 + 35.86 = 200 + (70 + 30) + (6 + 5) + (0.7 + 0.86) = 312.56`) üçün mərtəbə ayrılışı.
  - Azərbaycan klaviaturası (`sın30`, `cosın`, `arcsın`, `loq`) normalizasiyası və insan oxuya bilən riyazi format (`⁵√24`).
  - `y = kx`, `y = x³` (Qrafikdə çək) vs. ikidəyişənli `a + b = 7`, `2x + 3y = 12` vs. birdəyişənli `2x + 5 = 13` klassifikatoru.
  - Ölçü vahidlərinin (`sm`, `cm`, `mm`, `m`) təmizlənməsi (`"2 sm tərəfli kvadrat perimetri"` -> `a = 2`), `"Trapesiya"` üçün Həndəsə `shapeSelect` sinxronizasiyası, kateqoriyaya görə sərt `"Əlaqəli düsturlar"` filtri və `"Ağıllı düstur mərkəzi"` naviqasiyası (`versionCode 8`).

---

## [Mobile v1.6.0] - 2026-11-29 — "GuideBot 2.1: Draggable Edge-Snapping FAB, Elevated Bottom-Sheet UI, Smart Trig/Degree Parser & Contextual Follow-Up Chips"

### 🧲 Sürüşdürülən Kənar-Yapışan FAB & Yüksəldilmiş Bottom-Sheet (`style.css` & `js/guide-bot.js`)
- **`=` Düyməsi Üst-Üstə Düşmə Həlli**: GuideBot üzən düyməsi (`#guideBotTrigger`) default olaraq sağ orta kənara (`side: 'right'`, `topPercent: 52`) yerləşdirildi ki, kalkulyator klaviaturasının `=` düyməsini örtməsin.
- **Toxunuş / Sürüşdürmə (`Pointer Drag` + `Edge-Snap`)**: `6px`-dən az hərəkət klik kimi paneli açır; `>= 6px` sürüşdürdükdə düymə barmağı izləyir və buraxıldıqda təhlükəsiz sahə daxilində ən yaxın sol və ya sağ ekran kənarına (`cubic-bezier`) yapışaraq mövqeyini `localStorage`-da yadda saxlayır.
- **Yüksəldilmiş Bottom-Sheet & Qaranlıq Arxa Fon İzolyasiyası**: Açıq GuideBot arxasında tam ekran `#guideBotBackdrop` (`z-index: 990`, `rgba(0,0,0,0.6)`, `backdrop-filter: blur(4px)`) göstərilir; panel (`z-index: 1000`, `1.5px` vurğu haşiyəli, üst dartma tutacaqlı `.guide-sheet-handle`) aşağı sürüşdürərək bağlana bilir.
- **Qısaldılmış Mobil Placeholder**: AZ `"Sual və ya misal yazın (məs: sin30°)..."` / EN `"Ask a question or math (e.g. sin30°)..."`.

### 🧭 Yenilənmiş `v1.6.0` İnterfeys Turu & Ağıllı Triqonometriya/Dərəcə Parseri
- **Aktual `v1.6.0` Tur Addımları**: Köhnə veb panel istinadları silindi; tur Visual Math Editor + Slide-to-Select, şərti `Həll Addımları` kart dəstəsi (gizlidirsə nümunə ifadəni avtomatik hesablayır) + PNG paylaşımı, `Qrafik` mərkəzi və `Düsturlar` + `GuideBot 2.1` hissələrini vurğulayır.
- **Prioritetləşdirilmiş Riyazi Normalizator**: `sin30`, `SIN(30)`, `sin30°`, `sqrt25`, `cos 60°` ifadələri avtomatik normallaşdırılır, dərəcə (`°`) simvolu olduqda aktiv rejimdən asılı olmayaraq `DEG` kimi hesablanır (`sin(30°) = 0.5`) və düstur axtarışından öndə tutulur.
- **Birbaşa Fəaliyyət Düymələri & Kontekstli Davam Çipləri**: Hər cavabda **"Kalkulyatorda Aç / Open in Calculator"**, kompakt **"Əlaqəli düsturlar / Related Formulas"** çipi və mövzuya uyğun 3 kliklənən davam sual çipi göstərilir (`versionCode 7`).

---

## [Mobile v1.5.0] - 2026-11-29 — "GuideBot 2.0: Offline Natural-Language Math Assistant, Word-Problem Auto-Filler & Socratic Diagnostics"

### 🤖 GuideBot 2.0 — Söhbət & İntent Mühərriki (`js/guide-bot.js`)
- **Tam Oflayn İkidilli Köməkçi (`AZ` & `EN`)**: Bələdçi pəncərəsi aşağı mətn daxiletmə qutusu (`inputmode="text"`) + Göndər düyməsi və kontekstə uyğun çiplərlə interaktiv söhbət köməkçisinə çevrildi.
- **Birbaşa Riyazi Hesab və Tənliklər**: `"7,2/5?"` (`7.2/5 = 1.44`, kəsrlə `36/25`), `"sqrt(144) + 3^2"` və ya `"x^2 - 5x + 6 = 0"` kimi sorğuları tanıyır, həll edir və **"Kalkulyatorda aç"** / **"Cəbr modulunda aç"** düymələri yaradır.
- **Mətn Məsələsi Analizatoru & Modul Doldurucu**: `"tərəfləri 3, 4, 5 olan üçbucaq"`, `"radiusu 4, hündürlüyü 9 olan konus"`, `"a=1, b=-5, c=6 kvadrat tənlik"`, `"24, 36 və 60 əbob əkob"`, `"orta qiymət: 10, 20, 30, 40"` sorğularında parametrləri avtomatik çıxararaq **"Modulda Doldur və Həll Et"** ilə uyğun modulu doldurur və hesablayır.
- **`FormulaHub` Körpüsü**: `"triqonometrik düsturlar"` / `"trigonometric formulas"`, `"konusun həcmi"`, `"viyet"` kimi sorğulara kompakt düstur kartları və **"Redaktora Ötür / Insert to Editor"** düyməsi göstərir.

### 💡 Kontekstli Bucaq Diaqnostikası & Sokratik `"İzah et (?)"` Rejimi
- **DEG / RAD Uyğunsuzluq Aşkarlanması**: `RAD` rejimində `sin(90)` və ya `DEG` rejimində `sin(pi/2)` daxil edildikdə tək toxunuşlu **"DEG rejiminə keç / Switch to DEG"** (`RAD`) düyməsi göstərilir.
- **Sokratik İzah (`İzah et (?) / Explain (?)`)**: `GuideBot` aktiv olduqda `Həll Addımları` kartlarında, kalkulyator xəta zolağında və mənfi diskriminant (`D < 0`) xətalarında addımın niyə tətbiq olunduğunu və ya xətanın səbəbini izah edən düymə görünür (`versionCode 6`).

---

## [Mobile v1.4.0] - 2026-11-28 — "Smart Formula Hub, Pinned History & Worksheet Export, and GitHub Actions APK/AAB CI"

### 📚 Ağıllı Düstur Mərkəzi (`js/formula-hub.js` & Yan Menyu)
- **Yeni `Düsturlar` Bölməsi**: Sürüşən yan menyuda (`☰`) alt zolaq əlavə etmədən yeni **`Düsturlar` (`Formulas`)** vərəqi yaradıldı.
- **4 Kurikulum Kateqoriyası (100% Oflayn, AZ/EN)**: `Cəbr`, `Triqonometriya`, `Həndəsə` və `Analiz` üzrə 19 əsas düstur yığılı kəsrlər, köklər və real vaxt axtarış filtri ilə göstərilir.
- **Redaktora AST Şablon Ötürməsi**: Düstur kartlarındakı **"Redaktora Ötür / Insert to Editor"** düyməsi `VisualMathEditor` daxilinə boş redaktə olunan parametr yuvaları (`□` əmsal qutuları) ilə hazır AST şablonu yükləyir; həndəsə/cəbr modul düsturları isə birbaşa uyğun alt-vərəqə və fiqura yönləndirir.

### 📌 Ağıllı Tarixçə: Bərkitmə, Xüsusi Etiket & Çoxmisallı Konspekt PNG İxracı
- **`MathCore.HistoryStore` Yeniləməsi**: Hər tarixçə elementi `pinned: boolean` və `label: string` sahələri ilə `localStorage`-də saxlanılır; bərkidilmiş elementlər siyahının yuxarısında sabit qalır.
- **Bərkitmə & Qeyd Modalı**: Hər tarixçə sətrində ulduz/pin və qeyd (`✎`) düymələri əlavə edildi (məs. `"DİM Sınaq №4 — Sual 18"`).
- **Konspekt PNG İxracı (`math-engine-worksheet.png`)**: `Konspekt Seç` rejimi ilə 2–6 misal seçib `2x` HiDPI brendli konspekt şəklini `@capacitor/share` ilə paylaşmaq mümkündür.

### 🤖 Avtomatik GitHub Actions Release Pipeline (`.apk` & Play Store `.aab`)
- `.github/workflows/android-release.yml` əlavə edildi: `v*` teqləri itələndikdə **Node 20**, **Java 17 (Temurin)**, **Android SDK** qurulur, `npm test` və `npm run cap:sync` icra olunur, `KEYSTORE_BASE64` ilə imzalanaraq həm **`app-release.apk`**, həm də Google Play Store üçün **`app-release.aab`** avtomatik GitHub Release-ə yüklənir (`versionCode 5`).

---

## [Mobile v1.3.0] - 2026-11-28 — "Native Android Experience Pack: Offline PNG Share, WebView Performance Lock & Zero-Browser OTA"

### 📤 Oflayn PNG İxracı & Doğma Paylaşım (`@capacitor/share` + `@capacitor/filesystem`)
- **Qrafik Mərkəzi Paylaşımı**: `Qrafik` alətlər zolağına (normal və tam ekran) **Paylaş** düyməsi əlavə edildi; aktiv `<canvas>` funksiya adları və POI koordinatları ilə yüksək kontrastlı PNG-yə çevrilib `Directory.Cache` (`math-engine-graph.png`) üzərindən Android Share Sheet ilə paylaşılır.
- **`Həll Addımları` Paylaşımı**: `Həll Addımları` başlığına **Paylaş** düyməsi əlavə edildi; `2x` HiDPI offscreen `<canvas>` üzərində Açıq/Tünd temaya uyğun brendli PNG kart (`math-engine-solution.png`) yaradılıb paylaşılır.

### ⚡ WebView Performans Kilidi & Dinamik Status Bar Kontrastı
- **Doğma Android WebView Erqonomikası**: `overscroll-behavior-y: none`, düymələrdə `touch-action: manipulation` və `-webkit-text-size-adjust: 100%` tətbiq edildi.
- **Status Bar Sinxronizasiyası**: `@capacitor/status-bar` ilə tema dəyişdikdə status bar ikonları (`DARK`/`LIGHT`) və fon rəngi dinamik yenilənir.

### 📦 Sıfır-Brauzer Doğma Android OTA Yeniləyici (`ApkUpdaterPlugin.java`)
- **`ApkUpdaterPlugin.downloadAndInstall`**: Arxa plan `ExecutorService` axınında GitHub yönləndirmələrini (`301`/`302`) izləyərək `.apk`-nı `cache/math-engine-update.apk`-ya yükləyir, `downloadProgress` hadisələri ilə canlı `%` və MB göstərir, `canRequestPackageInstalls()` icazəsini yoxlayıb qayıdışda avtomatik `FileProvider` + `Intent.ACTION_VIEW` quraşdırıcısını açır (`versionCode 4`).

---

## [Mobile v1.2.0] - 2026-11-28 — "Card-Deck Solution Steps, Editable N-th Root, Graph POI/Sliders & In-App OTA Installer"

### 🃏 Yığılı Kart Desti (`Həll Addımları`) & Böyüdülmüş Tipoqrafiya
- **Kart Desti Karuseli (Stacked Card-Deck)**: `Həll Addımları` və `Alternativ Formlar` şaquli siyahı əvəzinə bir dəfəyə bir kartı ön planda göstərən, növbəti kartın kənarını arxada gizli göstərən interaktiv kart desti ilə əvəz olundu.
- **Naviqasiya və Jestlər**: `《` / `》` düymələri, `1 / N` sayğac nişanı, üfüqi sürüşdürmə (swipe) dəstəyi və `Haptics.selectionChanged()` toxunma reaksiyası əlavə edildi; riyazi düsturlar və kəsrlər `1.15rem`–`1.35rem` ölçüsünə böyüdüldü.

### √ Redaktə Olunan Kök Dərəcəsi (`ⁿ√□`)
- **Elmi Klaviatura Popoveri**: `√` düyməsinə uzun basdıqda (`Slide-to-Select`) `√`, `∛` və `ⁿ√□` seçimləri açılır.
- **İki Yuvalı `nthroot` AST Düyünü**: `VisualMathEditor` daxilində sol yuxarı **kök dərəcəsi ($n$)** və **kökaltı ifadə ($\square$)** yuvaları, `← | →` naviqasiyası və atomik silmə dəstəkləndi.
- **Mühərrik və Addım Həlli**: `MathCore.nthRoot(x, n)` funksiyası mənfi ədədlərin tək dərəcəli həqiqi köklərini ($\sqrt[3]{-8} = -2$) dəqiq hesablayır və `StepSolver` addım-addım izahat verir.

### 📈 İnteraktiv Qrafik Mərkəzi: POI, Snap-to-Point & 60fps Slayderlər
- **POI Aşkarlanması və Snap-to-Point**: `VisualCharts.detectGraphPOIs` funksiyaların köklərini, Y-kəsişmələrini, lokal ekstremumlarını (Maksimum/Minimum) və kəsişmə nöqtələrini tapır; `24px` yaxınlıqda kursor avtomatik yapışır və AZ/EN tooltip + haptic tick verir.
- **60fps Parametr Slayderləri & Zoom Kilidi**: Çoxlu sərbəst parametrlər (`a`, `b`, `c`, `k`, `m`) üçün `requestAnimationFrame` əsaslı 60fps slayderlər və `XY` / `X` / `Y` ox kilidi əlavə edildi.

### 📦 Tətbiqdaxili OTA `.apk` Yükləyici və Android Quraşdırıcı
- **Canlı Yayım Yükləmə Modalı**: `fetch` + `ReadableStream` (`getReader()`) ilə canlı faiz (`0%–100%`) və meqabayt proqresi göstərilir.
- **Doğma Android Paket Quraşdırıcısı**: `REQUEST_INSTALL_PACKAGES` icazəsi, `@capacitor/filesystem` (`Directory.Cache`) və `ApkInstallerPlugin.java` (`FileProvider` + `Intent.ACTION_VIEW`) ilə birbaşa tətbiq içindən quraşdırma təmin edildi (`versionCode 3`).

---

## [Mobile v1.1.0] - 2026-11-28 — "Full-Height Calculator, Conditional Steps, Bilingual Placeholder & Native Android Haptics"

### 📱 Mobil UX, Düzüm və Jest Təkmilləşdirmələri (`Mobile v1.1.0`)
- **Tam Hündürlüklü Kalkulyator və Şərti `Həll Addımları`**: `Həll Addımları` kartı açılışda, ifadə yazarkən və `C` basıldıqda gizli saxlanılır, yalnız `=` basılaraq düzgün ifadə hesablandıqda görünür; kalkulyator kartı `100dvh` boyunca ekranın aşağı kənarına qədər yayılır.
- **Aşağı Kontrastlı İkidilli Ekran Placeholder-i**: Boş displeydə `0` əvəzinə AZ (`"Bir riyazi misal daxil edin..."`) və EN (`"Enter a math expression..."`) placeholder göstərilir.
- **Doğma Android Vibrasiya / Haptic Dəstəyi**: `AndroidManifest.xml`-ə `android.permission.VIBRATE` icazəsi əlavə edildi; `triggerHaptic()` Capacitor `Haptics` plagini və `navigator.vibrate(18)` dəstəyi ilə yeniləndi.
- **Slide-to-Select Popover və Displey Swipe**: `( )` və `□/□` popoverlərində sürüşdürərək seçim və kalkulyator displeyində üfüqi sürüşdürmə ilə yuva kursoru naviqasiyası (`18px` addımla) əlavə edildi.
- **Başlıq Təmizliyi**: Yuxarı başlıq zolağından versiya nişanı çıxarıldı, `Parametrlər → Sistem Məlumatı` `Mobile v1.1.0` (`versionCode 2`) olaraq yeniləndi.

---

## [Mobile v1.0.0] - 2026-11-27 — "Standalone Android Application (Capacitor), Mobile Keypad & Graphing Hub"

### 📱 Platforma Keçidi & Versiya Sıfırlanması (`Mobile v1.0.0`)
- **Capacitor Android Tətbiqi (`com.sabirliugur.mathengineaz`)**:
  - `package.json`, `capacitor.config.json` (`appId: "com.sabirliugur.mathengineaz"`, `appName: "Math Engine AZ"`, `webDir: "www"`) və təmiz `scripts/build-www.js` yığım skripti əlavə edildi.
  - Veb-only yeniləmələr dayandırıldı, tətbiq versiyası **`Mobile v1.0.0`** olaraq sıfırlandı.
  - `Parametrlər → Sistem Məlumatı` daxilinə onlayn olduqda GitHub Releases üzərindən yeni `.apk` versiyalarını yoxlayan yüngül **Android Yeniləmə Yoxlayıcısı** əlavə edildi.

### ⌨️ Yenilənmiş Mobil Klaviatura və Ekran Təmizliyi (`Bəsit` & `Elmi`)
- **Ekran Başlığı Təmizlənməsi**: Kalkulyator displeyinin yuxarı zolağından `←`, `→`, `□/□` və `□ □/□` düymələri çıxarıldı; yalnız `DEG/RAD` və Kopyala saxlanıldı.
- **Standartlaşdırılmış `C` və Vektor `⌫`**: `AC` → **`C`**, `DEL` → kəskin SVG backspace (`⌫`) ikonu ilə əvəzləndi.
- **Ağıllı Mötərizə `( )` və Uzun Basış Popoverləri (~350ms)**:
  - `( )` düyməsinə qısa toxunuş ifadənin strukturuna görə avtomatik `(` və ya `)` əlavə edir (bağlayıcı mötərizə daxil edə bilməmə xətası aradan qaldırıldı).
  - `( )` düyməsini basılı saxladıqda açıq `(` və ya `)` seçimi üçün üzən popover açılır.
  - `□/□` düyməsinə qısa toxunuş sadə kəsr əlavə edir; basılı saxladıqda `□/□` (Sadə kəsr) və `□ □/□` (Qarışıq kəsr) seçimi açılır.
- **6-Sətirli `Bəsit` Düzülüşü & `Elmi` Uyğunlaşdırması**:
  - `Ans` `Bəsit` rejimdən çıxarıldı (yalnız `Elmi` rejimdə qaldı).
  - `Bəsit` 4-sütunlu tor: `[C, ⌫, (), ÷]`, `[%, ←|→, □/□, ×]`, `[7, 8, 9, −]`, `[4, 5, 6, +]`, `[1, 2, 3, = (2 sətir hündürlük)]`, `[., 0, ±]`.
  - `Elmi` rejimdə `sin, cos, tan, cot, ln, log, √, x², xⁿ, π, e, Ans` saxlanılmaqla `C`, `⌫`, smart `( )`, `□/□` və bölünmüş `← | →` xanası tətbiq edildi.

### 📈 Müstəqil `Qrafik` (`Graphing`) Bölməsi (Windows Calculator Üslubu)
- **Naviqasiya Yenidən Təşkili**:
  - `Analiz` və `Statistika` arasında yeni əsas **`Qrafik`** (`Graphing`) bölməsi yaradıldı.
  - `Koordinatlar Metodu` və `Müstəvi Vektorları` `Həndəsə`-dən, `Qrafik` isə `Analiz`-dən çıxarılaraq `Qrafik` bölməsinin 3 alt-vərəqinə (`Funksiyalar`, `Koordinatlar Metodu`, `Müstəvi Vektorları`) köçürüldü.
- **Çoxfunksiyalı Qrafik Mühərriki (`Funksiyalar`)**:
  - `"+ İfadə daxil edin"` düyməsi ilə dinamik $f_1(x), f_2(x), f_3(x), \dots$ sətirləri (rəng nişanı, görünüşü gizlət/göstər və silmə düymələri ilə).
  - Mobil klaviaturada (`inputmode="text"`) `x, y, k` dəyişənlərini rahat yazmaq imkanı.
  - `y = k*x` kimi ifadələrdə sərbəst parametrləri avtomatik aşkarlayıb canlı `k = 1` **parametr slayderi** yaratma.
  - **`Qrafik seçənəkləri / Graph Options`** paneli: `X min/max`, `Y min/max`, `Avtomatik Y`, `Radyan/Dərəcə` və `Xətt qalınlığı`.

### 🧪 `Labs` Bölməsi, Keçid Animasiyaları & Mobil Safe-Area
- **İnteraktiv Bələdçi `Labs`-a Köçürüldü**: Üzən Bələdçi düyməsi ilkin olaraq gizlədildi; `Parametrlər` bölməsində **`Təkmilləşmiş Xüsusiyyətlər (Labs)`** kartı və **`İnteraktiv Bələdçi`** açarı (ilkin dəyər: `Deaktiv`) əlavə edildi.
- **Səlis Keçidlər & Android Safe-Area**: Bölmə/alt-vərəq keçidləri üçün `fade + translateY` animasiyaları, `viewport-fit=cover`, `env(safe-area-inset-top/bottom)` və mobil alt naviqasiya zolağı əlavə edildi.

---

## [3.6.0] - 2026-11-25 — "Statistical Distribution Bar Chart & Offline Interactive Guide Assistant"

### 📊 Statistika Qrafiki & Oflayn İnteraktiv Bələdçi
- **Statistik Paylanma Sütun Qrafiki (`VisualCharts.renderStatistics`)**:
  - Hər bir $x_i$ verilənlər nöqtəsi üçün şaquli sütunlar və ədədi etiketlər, üzərində qırıq xətli **Ədədi Orta ($\bar{x}$)** göstəricisi (`Orta: ...` / `Mean: ...`).
  - Aydınlıq və Qaranlıq temalara tam uyğunlaşan SVG palitrası.
- **Oflayn İnteraktiv Bələdçi (`js/guide-bot.js`)**:
  - Sağ aşağı küncdə üzən kompas (`?` / `explore`) düyməsi və kontekstə uyğun sürətli kömək çipləri (`Calculator`, `Geometry`, `Algebra`, `Calculus`, `Statistics`, `Settings`).
  - Bütün `v3.0–v3.5` mövzularını əhatə edən ikidilli (`AZ`/`EN`) oflayn formula/mövzu axtarışı və **"Bölməyə keç / Open Module"** birbaşa naviqasiyası.
  - 4 addımlı interaktiv **"İnterfeys turu / Quick Tour"** (Kəsr/yuva redaktoru, Addım-addım həll, 2D/3D qrafiklər, Oflayn PWA & Parametrlər).
- **PWA Keş**: `./js/guide-bot.js` `PRECACHE_ASSETS` siyahısına əlavə edildi və `CACHE_NAME` `'math-engine-az-v3.6.0'` olaraq yeniləndi.

---

## [3.5.0] - 2026-11-25 — "Mathematical Analysis 2.0: Function Limits & Interactive Dual-Function Graphing"

### 📈 Riyazi Analiz 2.0 (`Analiz`)
- **Funksiya Limiti Hesablayıcısı (`Limit` / `MathCore.computeLimit`)**:
  - $\lim_{x \to a} f(x)$, sol limit ($x \to a^-$) və sağ limit ($x \to a^+$) üçün kiçilən $\delta = 10^{-3}, 10^{-5}, 10^{-7}, 10^{-9}$ ardıcıllığı və Richardson ekstrapolyasiyası ilə yüksək dəqiqlikli hesablama.
  - Ədədlər (`0`, `2`), ifadələr (`pi/2`) və sonsuzluq açar sözləri (`inf`, `+inf`, `-inf`, `∞`, `-∞`) dəstəyi.
  - Aradan qaldırıla bilən kəsilmə ($\frac{x^2-4}{x-2}$ at $x \to 2$), sıçrayışlı kəsilmə (`Mövcud deyil / Does not exist`) və sonsuzluğa ($+\infty / -\infty$) dağılma aşkarlanması.
  - Sağ paneldə $f(x)$ qrafikinin avtomatik çəkilməsi və $(a, L)$ limit nöqtəsinin açıq/vurğulanmış dairə ilə işarələnməsi.
- **İnteraktiv Qrafik 2.0 (`Qrafik` / `Graph`)**:
  - Eyni koordinat müstəvisində əsas $f(x)$ (indigo) və istəyə bağlı ikinci $g(x)$ (zümrüd) funksiyalarının **ikiqat qrafiki**.
  - Görünən diapazonda $f(x) = 0$ köklərinin və $f(x) = g(x)$ kəsişmə nöqtələrinin (`MathCore.findRoots`, `MathCore.findIntersections`) avtomatik tapılması və vurğulanması.
  - Kursor/barmaq hərəkətində **canlı kəsişmə xətləri (crosshair)** və $(x, f(x), g(x))$ koordinat göstərici nişanı.
- **PWA Keş**: `sw.js` keş adı `'math-engine-az-v3.5.0'` olaraq yeniləndi.

---

## [3.4.0] - 2026-11-25 — "Algebra Expansion: Complex Numbers, Inequalities, Geometric Progression & Interval Graphs"

### ✖️ Cəbr Modulları və Vizual Qrafiklər (`Cəbr`)
- **Kompleks Ədədlər (`Complex Numbers` / `MathCore.complexOps`)**:
  - $z_1 = a + bi$ və $z_2 = c + di$ (`√3` kimi ifadə dəstəyi ilə) üçün cəm, fərq, hasil, nisbət ($z_2 = 0$ qorunması ilə), modullar $|z_1|, |z_2|$, qoşmalar $\bar{z}_1, \bar{z}_2$ və arqumentlər $\arg(z_1), \arg(z_2)$.
  - Sağ paneldə **Kompleks Arqan Müstəvisi** ($\text{Re}$ / $\text{Im}$) vektor diaqramı.
- **Kvadrat və Xətti Bərabərsizliklər (`Inequalities` / `MathCore.solveInequality`)**:
  - $ax^2 + bx + c \ [>, <, \ge, \le] \ 0$ (eləcə də $a = 0$ xətti halı) üçün diskriminant $D$, köklər və dəqiq **interval həlli** ($\emptyset$, $\mathbb{R}$, birləşmə intervalları).
  - Sağ paneldə parabola/xətt qrafiki və $x$-oxu üzərində işıqlandırılmış həll intervalları.
- **Həndəsi Silsilə (`Geometric Progression` / `MathCore.geometricProgression`)**:
  - $b_n = b_1 q^{n-1}$, $S_n = \frac{b_1(q^n-1)}{q-1}$ ($q=1 \rightarrow nb_1$) və $|q| < 1$ olduqda sonsuz azalan cəm $S = \frac{b_1}{1-q}$.
  - Sağ paneldə ilk $\min(n, 12)$ həddin diskret sütun/nöqtə qrafiki.
- **PWA Keş**: `sw.js` keş adı `'math-engine-az-v3.4.0'` olaraq yeniləndi.

---

## [3.3.0] - 2026-11-25 — "3D Solid Geometry: Polyhedra & Solids of Revolution"

### 🧊 3D Fəza Fiqurları və İzometrik Wireframe Diaqramları (`Həndəsə`)
- **Kub (`Cube`)**: Həcm $V=a^3$, tam səthi $S_{tam}=6a^2$, üz diaqonalı $d_1=a\sqrt{2}$, fəza diaqonalı $d_2=a\sqrt{3}$ və qırıq xətli arxa tərəfli izometrik SVG.
- **Düzbucaqlı Paralelepiped (`Rectangular Prism`)**: Həcm $V=abc$, yan səthi $S_{yan}=2(a+b)c$, tam səthi $S_{tam}=2(ab+bc+ac)$, fəza diaqonalı $d=\sqrt{a^2+b^2+c^2}$ və izometrik SVG.
- **Silindr (`Cylinder`) & Konus (`Cone`)**: Oturacağın sahəsi ($S_{ot}=\pi r^2$) əlavə edildi; yan/tam səthi, həcm və çəpər hündürlük hesablamaları.
- **Düzgün Dördbucaqlı Piramida (`Square Pyramid`)**: Apofem $l=\sqrt{h^2+(a/2)^2}$, oturacaq sahəsi $a^2$, yan səthi $2al$, tam səthi $a^2+2al$, həcm $V=\frac{1}{3}a^2h$ və wireframe SVG.
- **Kəsik Konus (`Conical Frustum`)**: $R > r$ yoxlaması, doğuran $l=\sqrt{h^2+(R-r)^2}$, yan səthi $\pi(R+r)l$, tam səthi $\pi(R^2+r^2+(R+r)l)$, həcm $V=\frac{1}{3}\pi h(R^2+Rr+r^2)$ və wireframe SVG.
- **PWA Keş**: `sw.js` keş adı `'math-engine-az-v3.3.0'` olaraq yeniləndi.

---

## [3.2.0] - 2026-11-25 — "2D Geometry Expansion, Coordinate Method, Plane Vectors & i18n Fixes"

### 📐 2D Həndəsə Genişləndirməsi, Koordinatlar Metodu və Müstəvi Vektorları
- **Düzgün Çoxbucaqlılar (`Regular Polygons`)**:
  - Tərəf sayı `n ≥ 3` və tərəf uzunluğu `a` üzrə daxili bucaqların cəmi $(n-2)\cdot 180^\circ$, bir daxili/xarici bucaq, diaqonalların sayı $\frac{n(n-3)}{2}$, perimetr $P = n \cdot a$ və sahə $S = \frac{n \cdot a^2}{4\tan(\pi/n)}$ hesablamaları.
  - Sağ paneldə `n`-bucaqlının tərəf və bucaq etiketli canlı 2D SVG çertyoju.
- **Koordinatlar Metodu (`Coordinate Method`)**:
  - $A(x_1, y_1)$ və $B(x_2, y_2)$ nöqtələri arasında məsafə $|AB|$, orta nöqtə $M$, bucaq əmsalı $k$ (şaquli xətt $x_1 = x_2$ dəstəyi ilə) və düz xətt tənliyi ($y = kx + b$ və ya $x = x_1$).
  - Sağ paneldə oxlar, $A$, $B$ nöqtələri, $AB$ parçası və orta nöqtə $M$-in canlı 2D SVG qrafiki.
- **Müstəvi Vektorları (`2D Plane Vectors`)**:
  - $\vec{u}(x_1, y_1)$ və $\vec{v}(x_2, y_2)$ vektorlarının cəmi $\vec{u}+\vec{v}$, fərqi $\vec{u}-\vec{v}$, modulları $|\vec{u}|$, $|\vec{v}|$, skalyar hasili $\vec{u}\cdot\vec{v}$ və aralarındakı bucaq $\theta$ (həm `DEG`, həm `RAD`).
  - Sağ paneldə $(0,0)$ başlanğıcından ox ucları və $\theta$ bucaq qövsü ilə canlı 2D SVG diaqramı.

### 🌐 v3.1.0 İngilis Dili (`EN`) Lokalizasiya Düzəlişləri
- Tarixçə (`HistoryStore`) və nəticə bloklarında `ƏBOB`/`ƏKOB` → `GCD`/`LCM`, `"Sadə vuruqlara ayırma:"` → `"Prime factorization:"`, `Permutasiya`/`Aranjeman`/`Kombinezon` → `Permutation`/`Arrangement`/`Combination` tərcümələri tam bərpa edildi.
- `sw.js` keş adı `'math-engine-az-v3.2.0'` olaraq yeniləndi.

---

## [3.1.0] - 2026-11-25 — "Number Theory, Combinatorics & Multi-Factor Step Solver"

### 🔢 Ədədlər Nəzəriyyəsi və Kombinatorika (`Statistika` bölməsi)
- **Yeni Alt-Vərəq (`Ədədlər və Kombinatorika` / `Number Theory & Combinatorics`)**:
  - **ƏBOB və ƏKOB (`GCD & LCM`)**: Vergüllə ayrılmış 2 və ya daha çox müsbət tam ədəd üçün dəqiq **ƏBOB (`GCD`)**, **ƏKOB (`LCM`)** və hər bir ədəd üçün **Sadə Vuruqlara Ayırma (`Prime Factorization`)** (məs: `24 = 2³ × 3`).
  - **Kombinatorika (`Permutasiya, Aranjeman, Kombinezon`)**: `0 ≤ k ≤ n` tam ədəd yoxlaması ilə:
    - Permutasiya: $P_n = n!$
    - Aranjeman: $A_n^k = \frac{n!}{(n-k)!}$
    - Kombinezon: $C_n^k = \frac{n!}{k!(n-k)!}$
  - Bütün hesablamalar `MathCore.HistoryStore`-a ikidilli (`AZ`/`EN`) etiketlərlə qeyd olunur.

### 🧩 Çoxvuruqlu İfadələrdə Tam Kontekstli Həll Addımları (`js/step-solver.js`)
- **Tam Sol Tərəf Konteksti**: `√5 × 3 2/3` və ya `2 * (1/3) + 4` kimi mürəkkəb çoxvuruqlu ifadələrdə aralıq addım kartları əvvəlki vuruqları itirmədən tam ifadəni sol tərəfdə qoruyur (məs: `√5 × (11/3) = 8.1989159175`).

### 🌐 Tam İkidilli Dəstək və PWA Keş
- Bütün yeni başlıqlar, düymələr, formullar və xəta mesajları `AZ` və `EN` dillərində 100% lokallaşdırıldı.
- `sw.js` keş adı `'math-engine-az-v3.1.0'` olaraq yeniləndi.

---

## [3.0.1] - 2026-11-25 — "100% Bilingual AZ/EN Localization & Label Cleanup"

### 🌐 Tam İkidilli Lokalizasiya və Etiket Təmizliyi (`AZ` / `EN`)
- **Tarixçə və Yan Panel**:
  - Boş tarixçə mətni (`"Hələ hesablama yoxdur"` / `"No calculations yet"`) və tarixçədəki bölmə bəcləri/nəticə etiketləri (`Kalkulyator`/`Calculator`, `Həndəsə`/`Geometry`, `Sahə`/`Area`, `Perimetr`/`Perimeter`, `Həcm`/`Volume`, `Səthi`/`Surface Area`) dil seçiminə uyğun olaraq dinamik tərcümə edilir.
- **Həndəsə Bölməsi**:
  - Bütün fiqur adları, hesablama üsulları, simvol paneli, nəticə etiketləri, səhv bildirişləri və 2D SVG çertyoj başlıqları tam lokallaşdırıldı (məs: `Sphere: V = (4/3)πr³` və ya `Kürə: V = (4/3)πr³`).
- **Cəbr, Analiz və Statistika**:
  - Bütün alt-vərəqlər, xana yer tutucuları (placeholder), düymələr, nəticələr və xətalar tam tərcümə edildi.
  - `Analiz` (`Calculus`) bölməsində sağ kart başlığı düzgün olaraq `"Funksiya Qrafiki"` / `"Function Graph"` göstərəcək şəkildə düzəldildi.
- **Parametrlər Sağ Kartı və Qısayollar**:
  - `Parametrlər` bölməsində sağ kart başlığı `"Sistem Məlumatı"` / `"System Information"` olaraq sabitləndi; qarışıq `AZ / EN` klaviatura qısayol mətnləri tək dildə təmiz göstərilir.
- **Həll Addımlarında Raw LaTeX Təmizliyi (`js/step-solver.js`)**:
  - Akkordeon alt-addımlarındakı `\text{...}`, `\quad`, `\frac{...}`, `\%` kimi render olunmayan xam LaTeX ifadələri oxunaqlı Unicode və HTML formatına (`PEMDAS: P → E → MD → AS`, `<sup>`, kəsr komponentləri) çevrildi.
- **PWA Keş Yenilənməsi**: `sw.js` keş adı `'math-engine-az-v3.0.1'` olaraq yeniləndi.

---

## [3.0.0] - 2026-11-24 — "Structured Math Editor, Interactive Step-by-Step Solver, 2D Geometry & Statistical Charts"

### 📐 Strukturlaşdırılmış Vizual Riyazi Redaktor (Structured WYSIWYG Math Editor)
- **Photomath Tipli Yuva (Slot-based) AST Mühərriki (`js/math-editor.js`)**:
  - Düz mətn sətri əvəzinə tam vizual, yuvalı riyazi redaktor tətbiq edildi.
  - **Vertikal Yığılmış Kəsrlər (`□/□`)**: Sürət və məxrəc xanaları olan həqiqi şaquli kəsr strukturu.
  - **Qarışıq Kəsrlər (`□ □/□`)**: Kəsrin solunda mərkəzləşdirilmiş tam ədəd yuvası (məs: $5\frac{1}{2}$). İstifadəçidən mötərizə və ya süni toplama simvolu tələb etmir.
  - **Qüvvət Üstü İndeks (`x²`, `xⁿ`)**: Əsasın sağ yuxarısında superscript üsulu ilə yerləşən redaktə edilə bilən qüvvət yuvası (`base^{exp}`).
  - **Kökaltı İfadə (`√`)**: Genişlənən üst xətli və daxili radicand yuvalı radikal simvolu.
- **İkitərəfli Yuva Naviqasiyası (`←` və `→`)**:
  - Displey panelində kursorun sola və sağa hərəkətini təmin edən `←` və `→` düymələri əlavə edildi.
  - Fiziki klaviatura `ArrowLeft` və `ArrowRight` düymələrinə bağlandı.
  - Hal-hazırda aktiv olan yuva kəskin neon-bənövşəyi vurğu haşiyəsi və parlaq kursor indikatoru ilə vurğulanır.
- **Təmiz Riyazi Serializasiya və Precedence Qorunması**:
  - Vizual ağac `MathCore.evaluate(...)` üçün avtomatik olaraq dəqiq cəbri sintaksisə çevrilir: $5\frac{1}{2}$ daxil edildikdə `((5) + ((1)/(2)))` şəklində serializasiya olunur.
  - Qat-qat əməliyyatlarda vurma/bölmə sırası qorunur: `5 * 5 1/2 === 27.5` və `5 * 5 1/2 / 2 === 13.75`.

### ⚡ Atomik Funksiya Token Silinməsi (Atomic Function Token Deletion)
- **Bütöv Funksiya Silinməsi (`DEL` və `Backspace`)**:
  - İstifadəçi çoxhərfli funksiya adından sonra `DEL` və ya fiziki `Backspace` basdıqda token simvolbəsimvol deyil, **tam bir vahid kimi** silinir.
  - Əhatə olunan funksiyalar: `sqrt(`, `cbrt(`, `sin(`, `cos(`, `tan(`, `cot(`, `asin(`, `acos(`, `atan(`, `ln(`, `log10(`, `log(`, `abs(`, `exp(`.
  - Ekranda heç vaxt `sqr`, `si` və ya `l` kimi yarımçıq və sintaksisi pozan fraqmentlər qalmır.
- **Boş Yuvaların Təmiz Ləğvi**:
  - Boş kəsr, qüvvət və ya kökaltı yuvasında `DEL` basıldıqda sintaktik xəta yaratmadan bütün boş blok ləğv edilir və kursor əsas səviyyəyə qayıdır.

### 🔍 İnteraktiv Genişlənən Həll Addımları 2.0 (Photomath Akkordeon)
- **Əsas Addım Kartları**: Photomath təcrübəsinə uyğun aydın nömrələnmiş mərhələ kartları (məs: *1. Qarışıq kəsri düzgün olmayan kəsrə çevirin*, *2. İfadəni sadələşdirin*, *3. Yekun nəticə*).
- **Açılan/Qapanan Aralıq İzahlar ("Ətraflı addımları göstər")**:
  - Hər bir əsas kart daxilində chevron ikonu ilə interaktiv akkordeon düyməsi.
  - Toxunduqda detallı aralıq arifmetik addımları nümayiş etdirir (məs: $5\frac{1}{2} \rightarrow \frac{5 \times 2 + 1}{2} \rightarrow \frac{10 + 1}{2} \rightarrow \frac{11}{2}$).
- **Alternativ Formlar Altlığı və Təmizləmə**:
  - Kartın aşağısında yığılmış kəsr, qarışıq kəsr və onluq ekvivalentləri.
  - Qeyri-funksional `#visual-badge` ("Enter a function or select an operation") düyməsi ləğv edildi.

### 🎨 Yan Panel və Başlıq Təmizliyi & Parametrlər Bölməsi
- **Başlıq Təmizlənməsi**: Kalkulyator kartının yuxarısındakı dekorativ `F(X) • ENGINE` etiketi silindi.
- **İzolyasiya Edilmiş Parametrlər Paneli**:
  - Sol yan paneldə 5 riyazi bölmə (`Kalkulyator`, `Həndəsə`, `Cəbr`, `Analiz`, `Statistika`) yuxarı blokda qruplaşdırıldı.
  - Xüsusi ayırıcı xətt (`sidebar-nav-divider`) ilə **`Parametrlər`** ən aşağıya — `Tarixçə` blokunun dərhal üzərinə keçirildi.
- **100% İkidilli Tamlıq (`AZ` / `EN`)**:
  - Bütün interfeys mətnləri, o cümlədən `"Hələ hesablama yoxdur"` (`"No calculations yet"`), həndəsə və statistika başlıqları, həll addımları və xəta bildirişləri tam lokallaşdırıldı.
- **Sistem Məlumatı Sağ Kartı (Settings Info)**:
  - Tətbiq versiyası (`v3.0.0`), PWA oflayn keş vəziyyəti, klaviatura qısayolları bələdçisi və "Ayarları sıfırla / Reset Defaults" funksiyası əlavə edildi.

### 📊 Canlı 2D Həndəsə Çertyojları və Statistika Paylanma Qrafikləri (`js/visual-charts.js`)
- **2D Həndəsə Çertyojları (`Həndəsə`)**:
  - Fiqur seçildikdə (Dairə, Kvadrat, Düzbucaqlı, Üçbucaq, Düzbucaqlı Üçbucaq, Trapesiya, Kub, Silindr, Kürə, Konus) və ölçülər daxil edildikdə sağ paneldə real-vaxt rejimində dinamik, tərəf, hündürlük və bucaqları göstərən SVG çertyoj çəkilir.
  - Pifaqor teoremi üzrə katetlər verildikdə hipotenuz avtomatik hesablanaraq çertyojda qeyd olunur.
- **Statistik Paylanma Qrafiki (`Statistika`)**:
  - Verilənlər daxil edildikdə sağ paneldə avtomatik Sütunlu Paylanma Qrafiki qurulur.
  - Yaşıl kəsik-kəsik xətt ilə **Ədədi Orta ($x̄$)** xətti və nümunə ölçüsü ($n$) qrafikdə vizuallaşdırılır.

### ⌨️ Tam Klaviatura Dəstəyi və PWA Keş Yenilənməsi
- Masaüstü klaviatura dəstəyi: `0-9`, `+`, `-`, `*`, `/`, `^`, `(`, `)`, `.`, `Enter` (`=`), `Escape` (`AC`), `Backspace` / `Delete` (atomik DEL), `ArrowLeft` / `ArrowRight` (yuva naviqasiyası).
- `sw.js` daxilində Service Worker keş adı `'math-engine-az-v3.0.0'` olaraq yeniləndi və bütün yeni skriptlər (`math-editor.js`, `visual-charts.js`) keş siyahısına daxil edildi.

---

## [2.5.1] - 2026-11-24 — "Bilingual Error & Step Badge Localization, Cache Refresh"

### 🌐 Tərcümə və İki Dillilik Təkmilləşdirmələri (I18n Fixes)
- **Həll Addımları Bəcləri (Step Badges)**:
  - İngilis dili seçildikdə `ADDIM 1`, `ADDIM 2` əvəzinə tam lokallaşdırılmış **`STEP 1`**, **`STEP 2`** bəclərinin göstərilməsi təmin edildi.
  - Xəta baş verdikdə bəcin `XƏTA` əvəzinə **`ERROR`** göstərməsi təmin edildi.
- **Riyazi Xəta Bildirişləri (Localized Math Errors)**:
  - `MathCore.evaluate` daxilindəki bütün xəta mesajları dinamik dil yoxlayıcısına (`getActiveLang`) bağlandı.
  - İngilis dilində: `7 ÷ 0` üçün `"Division by zero is undefined"`, `5 ÷` üçün `"Missing operand or operator"`, `sqrt(-4)` üçün `"Cannot take square root of a negative number"` və s. dərhal nümayiş etdirilir.
  - Dil dəyişdirildikdə ekranda aktiv olan xəta və ya nəticə səhifəni yeniləmədən dərhal tərcümə olunur.
- **Keş Yenilənməsi (Service Worker & Assets)**:
  - Mobil və veb istifadəçilərinin köhnə skript keşlərində qalmaması üçün Service Worker keş adı `math-engine-az-v2.5.1` olaraq yeniləndi və `skipWaiting` ilə aktivləşdirildi.

---

## [2.5.0] - 2026-11-24 — "Settings Hub, Stacked Fractions, Step-by-Step Solver, Bilingual Support & Haptic Keypad"

### ⚙️ Parametrlər Paneli və Çoxdilli Dəstək (Settings & Bilingual)
- **Parametrlər Bölməsi (Settings Hub)**:
  - Sol yan paneldə 6-cı naviqasiya vərəqi kimi dişli çarx ikonu ilə **`Parametrlər`** bölməsi əlavə edildi.
  - **Görünüş (Tema)**: 3-seçimli seqment idarəetməsi — **`Aydınlıq`** (Light), **`Qaranlıq`** (Dark) və **`Avtomatik`** (Auto).
    - `Avtomatik` rejimdə sistemin/brauzerin rəng rejimi `matchMedia('(prefers-color-scheme: dark)')` ilə canlı izlənilir və cihaz rejimi dəyişdikdə interfeys dərhal yenilənir.
  - **İnterfeys Dili**: 2-seçimli seqment idarəetməsi — **`Azərbaycan`** (`az`) və **`English`** (`en`). Sıfır asılılıqlı `js/i18n.js` mühərriki vasitəsilə səhifə yenilənmədən bütün başlıqlar, düymələr, izahatlar və xəta mesajları dərhal tərcümə olunur.
  - **Düymə Vibrasiyası (Haptic Feedback)**: `Aktiv` və ya `Deaktiv` edilə bilən haptik toxunma əks-əlaqəsi. Kalkulyator düymələrinə kliklədikdə dəstəklənən mobil brauzerlərdə (Android Chrome, Samsung Internet) 15ms vibrasiya çağırılır; iOS Safari və kompüterlərdə təhlükəsiz şəkildə ötürülür.
  - İş masasının yuxarı sağındakı köhnə üzən tema düyməsi ləğv edildi, kartların yuxarı hizalanması tam düz və estetik hala gətirildi.

### 📐 Yığılmış Kəsrlər və Addım-Addım Həll Mühərriki (Stacked Fractions & Step Solver)
- **Kəsr Düyməsi (`[ a/b ]`)**:
  - Elmi rejim klaviaturasına xüsusi `[ a/b ]` kəsr şablonu düyməsi əlavə edildi. Kəsrli ifadələri daxil etməyə və ya nəticə alındıqdan sonra onluq ilə kəsr təqdimatı arasında keçid etməyə imkan verir.
  - Nəticələr üçün alternativ formlar kartı: Düzgün/qeyri-düzgün kəsr ($\frac{n}{d}$), qarışıq kəsr ($W\frac{r}{d}$) və onluq kəsr formatları.
- **Şərti Həll Addımları (Step-by-Step Solver) vs 2D Qrafik**:
  - `Kalkulyator` vərəqində sabit və sırf ədədi hesablamalarda (məs: `5/7 * 2`, `1/2 + 1/3`, `100 + 20%`, `(-3)^2`) statik qrafik əvəzinə sağ kartda **`Həll Addımları`** nümayiş etdirilir.
  - Həll addımları tam ədədin kəsrə çevrilməsi ($a = \frac{a}{1}$), sürət və məxrəclərin vurulması, ortaq məxrəc (ƏKOB), ƏBOB ilə ixtisar, faiz ardıcıllığı və PEMDAS qaydalarını aydın kartlarla göstərir.
  - İfadə daxilində dəyişən (`x`, məs: `2x + 1`, `sin(x)`) daxil edildikdə, sağ kart avtomatik olaraq 2D koordinat müstəvisinə (**`Vizual Model və Qrafik`**) keçir və funksiyanın qrafikini interaktiv çəkir.

### 🎛️ Bəsit Rejim Klaviaturası və İkon Standartlaşdırılması
- **Bəsit Rejimin 6-cı Sətri**:
  - 4 sütunlu tor üçün: `[ 0 ]` (1 sütun), `[ . ]` (1 sütun) və `[ = ]` (2 sütun enində vurğulanmış bənövşəyi düymə).
- **Vektor İkonlar**:
  - Bölmə başlıqlarındakı bütün emojilər ləğv edilərək yan paneldəki Material Symbols vektor ikonları ilə əvəzləndi.

### 🌐 PWA və Keş Yenilənməsi
- Service Worker keş adı `'math-engine-az-v2.5.0'` olaraq yeniləndi.
- `./js/i18n.js` və `./js/step-solver.js` ilkin keşə əlavə edildi.

---

## [2.0.0] - 2026-11-24 — "Modern Split-Workspace UI & Dual-Theme Overhaul"

### 🎨 Vizual və İnterfeys Yenilikləri (UI/UX Redesign)
- **İki Sütunlu Bölünmüş İş Masası (Split-Workspace Architecture)**:
  - Ekranın yuxarı hissəsindəki köhnə tam enli başlıq və abakus emojisi ləğv edildi; müasir iki sütunlu korporativ arxitekturaya keçildi.
  - **Sol Panel (Sidebar, ~280px)**:
    - Minimalist həndəsi SVG loqo və "Math Engine AZ" brend başlığı.
    - Şaquli naviqasiya vərəqləri (`Kalkulyator`, `Həndəsə`, `Cəbr`, `Analiz`, `Statistika`) və aktiv pill vurğusu (`#4F46E5`).
    - Sol panelə inteqrasiya edilmiş, müstəqil sürüşdürülə bilən (`overflow-y: auto`) **Tarixçə** bölməsi. Başlıqda kompakt **İxrac (.json)** və **Təmizlə** ikon düymələri. Tarixçə qeydinə kliklədikdə nəticə birbaşa aktiv kalkulyatora və ya fokuslanan xanaya (`Ans`) ötürülür.
    - Mobil ekranlar üçün intuitiv sürüşən menyu (drawer) və kölgəlik (backdrop).
  - **Sağ Əsas Sahə (Main Workspace)**:
    - Yuxarı sağ küncdə Dark / Light rejim keçid düyməsi.
    - İki paralel kart düzülüşü:
      - **Sol Kart**: İnteraktiv daxiletmə və kalkulyator / tənlik / həndəsə / statistika parametrləri.
      - **Sağ Kart (`Vizual Model və Qrafik`)**: Həndəsi koordinat toru (`coordinate grid pattern`) fonu, miqyaslama (zoom in, zoom out, reset) idarəediciləri və dinamik vizual vəziyyət göstəricisi.
- **Bəsit / Elmi Rejim Keçidi (Segmented Pill Toggle)**:
  - Kalkulyator kartının yuxarısında **Bəsit** və **Elmi** rejimləri arasında bir toxunuşla keçid edən pill düyməsi əlavə edildi.
  - `Bəsit` rejim seçildikdə mürəkkəb elmi funksiya cərgələri gizlədilir və 4 sütunlu böyüdülmüş bəsit klaviatura göstərilir; `Elmi` rejim seçildikdə tam 5 sütunlu qabaqcıl elmi klaviatura bərpa olunur.
- **Yüksək Kontrastlı İkiqat Tema (Light & Dark Themes)**:
  - Həm İşıqlı (Light), həm də Qaranlıq (Dark) rejimlərdə mükəmməl rəng kontrastı, dəqiq `#E2E8F0` / `#2D3748` haşiyələr və aydın oxunan düymə yazıları.
  - Toxunuş dinamikası: 5 sütunlu kalkulyatorda rəng iyerarxiyası (ədədlər, elmi funksiyalar, əməliyyatlar `#4F46E5`, təmizləmə `#EF4444`).
- **Analiz Qrafikinin İnteqrasiyası**:
  - `Analiz -> Qrafik` vərəqi seçildikdə, interaktiv `<canvas>` funksiya qrafiki birbaşa sağ vizual karta köçürülür və dinamik olaraq vizual müstəvidə canlandırılır.
- **Təhlükəsizlik və Dəqiqlik**:
  - Bütün riyazi mühərrik (`MathCore`), simvolik kök/faiz/bucaq hesablamaları və davamlı yaddaş toxunulmaz saxlanıldı. Sıfır `eval()` / `new Function()`.
- **PWA Service Worker Keş**:
  - Keş versiyası `'math-engine-az-v2.0.0'` səviyyəsinə yüksəldildi.

---

## [1.7.0] - 2026-11-23 — "Expression Geometry, Percentage Engine & Bug Fixes"

### 🚀 Təkmilləşdirmələr və Yeniliklər (Added & Improved)
- **Postfiks Faiz (`%`) Mühərriki**:
  - `%` simvolu binar qalıq operatorundan çıxarılaraq tam hüquqlu postfiks faiz operatoruna çevrildi.
  - Sərbəst və ya mötərizə/vurma/bölmə daxilində hesablamalar: `70% = 0.7`, `100 × (70%) = 70`, `100 × 70% = 70`, `200 ÷ 50% = 400`.
  - Standart kalkulyator əlavə/çıxma faizi: `A + B% = A + (A · B / 100)` (məs: `100 + 20% = 120`), `A - B% = A - (A · B / 100)` (məs: `100 - 20% = 80`).
  - Zəncirvari faiz hesablamaları (`100 + 20% + 10% = 132`) və mürəkkəb ifadələr tam dəqiqliklə icra olunur.
- **Mənfi Əsaslı Qüvvət İstifadəçi Təcrübəsi (UX)**:
  - Mənfi ədəd daxil edildikdə və ya `±` ilə işarə dəyişdirildikdə, dərhal `x²` və ya `xⁿ` basıldıqda mənfi əsas avtomatik mötərizəyə alınır: məsələn, `-3` ardınca `x²` basıldıqda ekranda `(-3)^2` formalaşır və düzgün olaraq `9` nəticəsini verir.
  - Riyazi cəbr qanunları və standart assosiativlik tam qorunur (`(-3)^2 === 9` və `-3^2 === -9`).
  - `±` işarə çeviricisi `X` və `(-X)` arasında səlis və təmiz keçid edir.
- **Həndəsədə Simvolik və İfadə Daxiletməsi (`√`, `π`, `/`, `^`)**:
  - `MathCore` parserinə unaykod radikal simvolu `√` inteqrasiya edildi (`√3` -> `sqrt(3)`, `√(3+1)` -> `sqrt(3+1)`, `2√3` -> `2*sqrt(3)`, `√3/2` -> `sqrt(3)/2`).
  - Həndəsə bölməsindəki bütün daxiletmə sahələri `type="text"` rejiminə keçirildi; istifadəçilər `√3`, `√3/2`, `2√5`, `π`, `3/4` və s. riyazi ifadələri birbaşa daxil edə bilərlər.
  - Həndəsə kartının daxilinə mobil cihazlar üçün bir toxunuşla simvol daxiletmə paneli (`√`, `π`, `/`, `^`, `(`, `)`) əlavə edildi.
  - Müsbət ədəd və riyazi ifadə yoxlanışı və aydın Azərbaycan dilində xəta bildirişləri tətbiq edildi.
- **Düzbucaqlı Üçbucaq: Katet və Hipotenuz Rejimi**:
  - Həndəsə -> Üçbucaq bölməsinə yeni hesablama üsulu əlavə edildi: **`"Düzbucaqlı: Katet və hipotenuz"`**.
  - Daxil edilən katet `a` və hipotenuz `c` üçün `c > a` həndəsi şərti yoxlanılır.
  - Məchul katet `b = √(c² − a²)`, perimetr `P = a + b + c`, sahə `S = (a · b) / 2` və iti bucaqlar `α = arcsin(a / c)`, `β = 90° − α` yüksək dəqiqliklə hesablanır.
- **Kalkulyator Ekranının Dinamik Şrifti və Mətn Daşmasının Qarşısının Alınması**:
  - Azərbaycan dilində uzun xəta mesajlarının mobil ekranlarda kəsilməsinin (`çatı...`) qarşısı alındı.
  - `.calc-result` sahəsinə mətnin uzunluğuna uyğun olaraq dinamik `text-medium`, `text-long` və `is-error` sinifləri tətbiq edildi; sözlər kəsilmədən səlis şəkildə növbəti sətrə keçir.
- **PWA Service Worker Keş Yenilənməsi**:
  - Keş versiyası `'math-engine-az-v1.7.0'` səviyyəsinə yüksəldildi, köhnə keşlər avtomatik təmizlənir.

---

## [1.5.0] - 2026-11-23 — "Core Precision & Offline Engine"

### 🚀 Əlavə edildi (Added)
- **MathCore Mühərriki (`js/math-core.js`)**:
  - Şantinq-Yard (Shunting-Yard / RPN) alqoritmi əsasında sıfır asılılıqlı (zero-dependency) təhlükəsiz riyazi parser.
  - Qeyri-aşkar vurma (implicit multiplication) dəstəyi: `2x`, `2(x+1)`, `2sin(x)`, `(x+1)(x-1)`, `2pi`, `5!2`.
  - Qüvvət əməliyyatının sağdan sola assosiativliyi (`2^3^2 = 512`) və unar mənfi operatorunun riyazi ardıcıllığı (`-2^2 = -4`, `(-2)^2 = 4`, `2^-3 = 0.125`).
  - Bucaq rejimləri: `DEG` və `RAD` rejimlərində bütün triqonometrik (`sin`, `cos`, `tan`, `cot`) və tərs triqonometrik (`asin`, `acos`, `atan`) funksiyalar.
  - Simvolik analitik törəmə mühərriki (`MathCore.derivative`) və sadələşdirici (AST Simplifier).
  - Simpson 1/3 qaydası ilə müəyyən inteqral hesablama (`MathCore.definiteIntegral`).
  - Qrafik çəkilməsi üçün təhlükəsiz funksiya nöqtə generatoru (`MathCore.sampleFunction`).
- **IEEE-754 Dəqiqlik Təmizləyicisi (`MathCore.cleanPrecision`)**:
  - Üzən nöqtəli ədədlərin xətalarının aradan qaldırılması (məsələn, `0.1 + 0.2 === 0.3`, `sin(pi) === 0`, `cos(90) === 0`).
  - Bütün modullara inteqrasiya: Kalkulyator, Həndəsə, Kvadrat və Xətti tənliklər, Faiz, Silsilə, Matrislər və Statistika.
- **Lokal Azərbaycan Xəta Mesajları**:
  - Sıfıra bölmə, mənfi ədədin kvadrat kökü, loqarifmin qeyri-müsbət arqumenti, `tan`/`cot` asimptot nöqtələri və mötərizə uyğunsuzluqları üçün aydın Azərbaycan dilində bildirişlər.
- **Davamlı Tarixçə & Ans Yaddaşı (`MathCore.HistoryStore`)**:
  - `localStorage` üzərində `math_engine_az_history_v1` açarı ilə 100 hesablamayadək davamlı yaddaş.
  - Tarixçədəki nəticəyə kliklədikdə aktiv sahəyə (`Ans`) avtomatik daxil edilməsi.
  - Tarixçəni JSON formatında ixrac etmə düyməsi (`📥 İxrac`).
- **Progressive Web App (PWA) & Oflayn Rejim**:
  - `manifest.json` konfiqurasiyası (`standalone` rejim, tema rəngi `#6366f1`).
  - Yüksək keyfiyyətli PWA nişanları (`icon-192.png`, `icon-512.png`).
  - Şəbəkə-Birinci Keşlə-Ehtiyat (Network-First with Cache Fallback) Service Worker (`sw.js`).
  - İnternet bağlantısı olmadan tam funksional işləmə imkanı.

### 🔒 Təhlükəsizlik və Kod Keyfiyyəti (Security & Quality)
- Layihədəki bütün `eval()` və `new Function()` çağırışları tamamilə ləğv edildi və arxitekturadan təmizləndi.
- Hesablama mühərriki qlobal `window.MathCore` və CommonJS (`module.exports`) modulu olaraq təcrid edildi.

---

## [1.0.0] - 2026-11-22 — "Initial Release"

### 🌟 İlkin Buraxılış
- Standart və Elmi Kalkulyator paneli.
- Müstəvi və fəza fiqurlarının ağıllı həndəsi hesablayıcısı (düsturların vizual əksi ilə).
- Cəbr modulu: Kvadrat tənliklər (diskriminant və köklər), 2 və 3 məchullu xətti tənliklər sistemi (Kramer), faiz və silsilə.
- Riyazi analiz: Törəmə, Simpson inteqralı və HTML5 Canvas funksiya qrafiki.
- Statistika və Matrislər: Ədədi orta, median, moda, dispersiya, standart kənarlaşma, permutasiya, kombinasiya və 2×2 / 3×3 matris əməliyyatları.
- Tünd (Dark Mode) və İşıqlı mövzu keçidi.
- İlkin interfeys və GitHub Pages inteqrasiyası.
