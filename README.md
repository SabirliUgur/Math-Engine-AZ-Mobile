# 📱 Math-Engine-AZ-Mobile (`Mobile v1.7.3` — Standalone Android Application)

> [!IMPORTANT]
> **Müstəqil Android Tətbiqi (`Math-Engine-AZ-Mobile`):** Layihə `v3.6.0` veb mərhələsindən tam müstəqil **Android tətbiqinə (`Mobile v1.7.3`)** keçid edib və [SabirliUgur/Math-Engine-AZ-Mobile](https://github.com/SabirliUgur/Math-Engine-AZ-Mobile) repozitoriyasında saxlanılır. Bütün riyazi mühərriklər (MathCore, VisualMathEditor, StepSolver, VisualCharts, FormulaHub, GuideBot 3.0) 100% oflayn şəkildə **Capacitor** ilə paketlənir.

Müasir mobil klaviatura (ağıllı mötərizələr, uzun basış menyuları, yuva naviqasiyası), Windows Calculator üslublu çoxfunksiyalı **Qrafik (`Graphing`)** mərkəzi (`Funksiyalar`, `Koordinatlar Metodu`, `Müstəvi Vektorları`), dinamik parametr slayderləri, **Düsturlar Mərkəzi (`FormulaHub`)**, **GuideBot** (sağ kənar slide-over drawer, üfüqi swipe-to-close, 3-nöqtəli mini-ayarlar menyusu, modul `|-5| = 5`, mərtəbə ayrılışı, funksiya/tənlik klassifikatoru, `sın30` normalizatoru), **Bərkidilən Tarixçə & Konspekt İxracı**, səlis səhifə keçidləri və 100% oflayn riyazi hesablamalı ikidilli (`Azərbaycan / English`) **Android Riyazi Mühərriki**.

[![Platforma](https://img.shields.io/badge/Platforma-Android%20(Capacitor)-3DDC84?style=for-the-badge&logo=android&logoColor=white)](capacitor.config.json)
[![Versiya](https://img.shields.io/badge/Versiya-Mobile%20v1.7.3-6366f1?style=for-the-badge)](CHANGELOG.md)
[![Lisenziya](https://img.shields.io/badge/Lisenziya-MIT-green?style=for-the-badge)](LICENSE)

---

## ✨ Mobile v1.7.3 Yenilikləri
- **Çoxhədlilərin Vuruqlara Ayrılması (`MathCore`, `StepSolver`)**: Kvadrat üçhədli $ax^2 + bx + c$, müxtəsər vurma düsturları $a^2 - b^2$, $a^3 \pm b^3$ və ortaq vuruğun mötərizə xaricinə çıxarılması addım-addım həll ilə təqdim olunur.
- **Elmi Vahid Çeviricisi (`MathCore.convertUnit`)**: 8 elmi kateqoriya (Bucaq, Uzunluq, Sahə, Həcm, Kütlə, Sürət, Enerji, Təzyiq) və dəqiq çevirmələr.
- **Müəllim/Şagird Dual PNG Vərəqi (`VisualCharts`)**: Tarixçədə seçilmiş 2–8 misaldan şagird üçün sual və müəllim üçün addımlı cavab vərəqi ixracı.
- **Limit Qrafiki Marker Düzəlişi**: $(a, L)$ boş dairə markerinin sinxron yenilənməsi.
- **GuideBot Yenilənməsi**: İnterfeys turu silindi, xam sintaksis təmizləndi, `"Notice"` $\rightarrow$ `"Nəticə"` əvəz olundu, Vahid Çeviricisi və Vuruqlara Ayırma ilə əlaqələndirildi.
- **Yeni Mobil Shell & Kəşf Nöqtələri**: Yan menyuda `Vahid Çeviricisi`, `Cəbr` bölməsində `Vuruqlara Ayırma` alt-tabı, `Tarixçə` bölməsində `Dual Vərəq Paylaş` düyməsi və toxunduqda sönən `Discovery Dots`.

---

## ✨ Mobile v1.7.1 Yenilikləri
- **Sağ Kənar Slide-Over Drawer & Üfüqi Swipe (`style.css`, `js/guide-bot.js`)**: GuideBot alt vərəqdən sağdan sola açılan tam hündürlüklü üfüqi drawer-ə çevrildi (`translateX(100%)` ↔ `0`); sağ kənar çubuğundan sola çəkdikdə açılır, drawer üzərində sağa sürüşdürdükdə (`dx > 50px`) və ya sol arxa fona toxunduqda sağa bağlanır.
- **İşlək `⋮` Mini-Ayarlar Menyu**: 44×44px toxunma sahəsi verildi, `pointerdown`/`touchstart`/`click` hadisələrinin udulması aradan qaldırıldı (`top: 54px; z-index: 1030`).
- **Mütləq Qiymət (`|x|`, `|-5| = 5`)**: `MathCore` və `GuideBot`-da `|...|` modulu dəstəklənir, Sokratik qayda izah olunur və `"Kalkulyatora Göndər"` təqdim edilir.
- **Səliqəli Kök & Kəsr Formatı**: `StepSolver` və `GuideBot`-da `((sqrt(3)) / (2))` əvəzinə səliqəli `√3 / 2` göstərilir.
- **İnterfeys Turu & Kateqoriya Bloklanması**: Addım 3/4 (Qrafik) ardıcıl işləyir; `"Pythagorean identity"` yalnız Triqonometriya qaytarır, `D = b² - 4ac` üst indeksi və ingilis status banneri yeniləndi (`versionCode 9`).

---

## ✨ Mobile v1.7.0 Yenilikləri
- **Parametrlər Təmizlənməsi (`index.html`, `style.css`, `app.js`)**: Köhnə masaüstü qısayolları çıxarıldı, `Düymə Vibrasiyası` tək toggle switch oldu və **GuideBot 3.0** standart olaraq bütün tətbiqdə aktiv edildi (`Təkmilləşmiş Xüsusiyyətlər` boş vəziyyət mesajı ilə).
- **GuideBot 3.0 (`js/guide-bot.js`)**: 50 mesajlıq qalıcı söhbət keçmişi, `⋮` mini-ayarlar menyusu (`Kənar Çubuq` ↔ `Üzən Dairə` keçidi), mərtəbə ayrılışı (`555`, `276.7 + 35.86`), `sın30` AZ klaviatura normalizatoru, funksiya (`y = kx`) vs. tənlik (`a + b = 7`, `2x + 5 = 13`) klassifikatoru və ölçü vahidi (`sm`/`cm`/`m`) təmizlənməsi (`versionCode 8`).

---

## ✨ Mobile v1.6.0 Yenilikləri
- **Sürüşdürülən Kənar-Yapışan FAB & Yüksəldilmiş Bottom-Sheet (`js/guide-bot.js`, `style.css`)**: GuideBot düyməsi artıq `=` düyməsini örtmür (default sağ orta kənar), sol/sağ ekran kənarlarına yapışır (`localStorage`-da saxlanır), açıldıqda `z-index: 990` bulanıq arxa fon + aşağı sürüşdürülən Bottom Sheet (`z-index: 1000`) açılır.
- **Ağıllı `sin30` / `SIN(30)` / `sin30°` Parseri, `v1.6.0` Tur & Kontekstli Çiplər**: Riyazi hesab dərəcə (`°`) dəstəyi ilə formula axtarışından öndə tutulur, **"Kalkulyatorda Aç"** + **"Əlaqəli düsturlar"** çipi və 3 kliklənən davam çipi təqdim olunur (`versionCode 7`).

---

## ✨ Mobile v1.5.0 Yenilikləri
- **GuideBot 2.0 (`js/guide-bot.js`)**: Söhbət interfeysi, ikidilli (`AZ`/`EN`) NLP normalizasiya, birbaşa misal (`7,2/5?`) və tənlik (`x^2 - 5x + 6 = 0`) həlli, mətn məsələlərindən (`üçbucaq`, `konus`, `kvadrat tənlik`, `əbob/əkob`, `statistika`) avtomatik modul doldurma və `FormulaHub` körpüsü.
- **Bucaq Rejimi Diaqnostikası & Sokratik `"İzah et (?)"` Düymələri**: `DEG`/`RAD` uyğunsuzluğu üçün 1 toxunuşlu keçid, addım kartlarında və xətalarda izah düymələri (`versionCode 6`).

---

## ✨ Mobile v1.4.0 Yenilikləri
- **Ağıllı Düstur Mərkəzi (`Düsturlar` / `js/formula-hub.js`)**: `Cəbr`, `Triqonometriya`, `Həndəsə` və `Analiz` kateqoriyalarında axtarışlı oflayn düsturlar kataloqu, `VisualMathEditor`-a boş `□` parametr yuvalı AST şablon ötürməsi və uyğun modullara birbaşa keçid.
- **Ağıllı Tarixçə & Konspekt PNG İxracı**: Hesablamaları ulduzla yuxarı bərkitmə (`pinned`), xüsusi ad/qeyd vermə (`label`) və `Konspekt Seç` rejimi ilə 2–6 misalı `2x` HiDPI `math-engine-worksheet.png` konspekti kimi paylaşma.
- **Avtomatik GitHub Actions Release Pipeline**: `v*` teqlərində avtomatik test, `cap:sync`, `app-release.apk` və Google Play `.aab` (`app-release.aab`) yığımı və buraxılışa əlavə edilməsi (`versionCode 5`).

---

## ✨ Mobile v1.3.0 Yenilikləri
- **Oflayn PNG İxracı & Doğma Paylaşım**: `Qrafik` və `Həll Addımları` bölmələrindən bir toxunuşla `2x` HiDPI PNG şəkil ixracı (`Directory.Cache`) və `@capacitor/share` ilə Android Paylaşım pəncərəsi.
- **WebView Performans Kilidi & Dinamik Status Bar**: `overscroll-behavior-y: none`, `touch-action: manipulation`, `text-size-adjust: 100%` və Açıq/Tünd temaya uyğun `@capacitor/status-bar` sinxronizasiyası.
- **Sıfır-Brauzer Doğma OTA Yeniləyici (`ApkUpdaterPlugin.java`)**: `HttpURLConnection` ilə canlı `%`/MB proqresli arxa plan `.apk` yükləməsi, avtomatik `REQUEST_INSTALL_PACKAGES` icazə bərpası və `FileProvider` quraşdırıcısı (`versionCode 4`).

---

## ✨ Mobile v1.2.0 Yenilikləri
- **Yığılı Kart Desti (`Həll Addımları`)**: Addım kartları `《` / `》` düymələri, `1 / N` sayğacı, üfüqi sürüşdürmə (swipe), `Haptics.selectionChanged()` və böyüdülmüş (`1.15rem`–`1.35rem`) riyazi tipoqrafiya ilə interaktiv kart destində göstərilir.
- **Redaktə Olunan `ⁿ√□` Kök Dərəcəsi**: Elmi rejimdə `√` uzun basış menyusu (`√`, `∛`, `ⁿ√□`), iki yuvalı `nthroot` AST redaktoru və mənfi ədədlərin tək dərəcəli həqiqi kökləri ($\sqrt[3]{-8} = -2$).
- **İnteraktiv Qrafik Mərkəzi (POI + Slayderlər)**: Köklər, Y-kəsişmələr, lokal ekstremumlar və kəsişmə nöqtələri üçün `24px` snap-to-point, `60fps` `requestAnimationFrame` parametr slayderləri və `XY` / `X` / `Y` zoom kilidi.
- **Tətbiqdaxili OTA `.apk` Quraşdırıcısı**: Canlı faiz/MB proqresli axın yükləməsi, `Directory.Cache` saxlanması və `FileProvider` vasitəsilə birbaşa Android Paket Quraşdırıcısının açılması (`versionCode 3`).

---

## ✨ Mobile v1.1.0 Yenilikləri
- **Tam Hündürlüklü Kalkulyator & Şərti `Həll Addımları`**: `Həll Addımları` kartı açılışda, yazarkən və `C` basıldıqda gizli saxlanılır, yalnız `=` basıldıqda açılır; kalkulyator kartı `100dvh` boyunca tam ekran hündürlüyünə yayılır.
- **Aşağı Kontrastlı İkidilli Ekran Placeholder-i**: Boş displeydə `0` əvəzinə AZ (`"Bir riyazi misal daxil edin..."`) və EN (`"Enter a math expression..."`) placeholder göstərilir.
- **Doğma Android Haptics / Vibrasiya**: `AndroidManifest.xml`-ə `VIBRATE` icazəsi və Capacitor `Haptics` + `navigator.vibrate` dəstəyi əlavə edildi.
- **Slide-to-Select Popover & Displey Swipe**: `( )` və `□/□` popoverlərində sürüşdürərək seçim və displey üzərində üfüqi swipe ilə kursor naviqasiyası (`18px`).

---

## ✨ Mobile v1.0.0 Yenilikləri
- **Yenilənmiş Mobil Klaviatura (`Bəsit` & `Elmi`)**:
  - Displey başlığından `←`, `→`, `□/□`, `□ □/□` düymələri çıxarılaraq yalnız `DEG/RAD` və Kopyala saxlanıldı.
  - `AC` → **`C`**, `DEL` → vektor **`⌫`** (pentagon-cross SVG) ikonu ilə əvəzləndi; `Ans` yalnız `Elmi` rejimdə saxlanıldı.
  - **Ağıllı Mötərizə `( )` & Uzun Basış (~350ms)**: Qısa toxunuş kontekstə uyğun `(` və ya `)` əlavə edir; basılı saxladıqda `(` / `)` seçimi açılır.
  - **Kəsr Düyməsi (`□/□`)**: Qısa toxunuş sadə kəsr `□/□` yaradır; basılı saxladıqda `□/□` və `□ □/□` seçimi açılır.
  - **Bölünmüş `[ ← | → ]` xanası** və `Bəsit` rejimdə 5–6-cı sətirləri şaquli əhatə edən **`=`** düyməsi.
- **Müstəqil `Qrafik` (`Graphing`) Bölməsi (Windows Calculator Üslubu)**:
  - `Koordinatlar Metodu` və `Müstəvi Vektorları` `Həndəsə`-dən, `Qrafik` isə `Analiz`-dən çıxarılaraq yeni **`Qrafik`** bölməsində birləşdirildi.
  - **Çoxfunksiyalı `Funksiyalar` Mühərriki**: `"+ İfadə daxil edin"` ilə $f_1(x), f_2(x), \dots$ sətirləri, rəng nişanları, görünüş (göz) və silmə düymələri, `y = k*x` kimi ifadələr üçün **avtomatik parametr slayderləri**, həmçinin **Qrafik seçənəkləri** (`X/Y min-max`, `Radyan/Dərəcə`, `Xətt qalınlığı`).
- **`Labs` Bölməsi & Mobil Cilalama**:
  - İnteraktiv Bələdçi (`GuideBot`) üzən düyməsi ilkin olaraq gizlədildi və `Parametrlər` → **`Təkmilləşmiş Xüsusiyyətlər (Labs)`** altına keçirildi.
  - Səhifə/alt-vərəq keçid animasiyaları, Android `env(safe-area-inset-top/bottom)` dəstəyi, mobil alt naviqasiya zolağı və `Parametrlər → Sistem Məlumatı` içərisində **GitHub Releases `.apk` Yeniləmə Yoxlayıcısı**.

---

## 🛠️ Android APK Yığımı (Capacitor Build Guide)

### İlkin Quraşdırma və Sinxronizasiya:
```bash
# 1. Asılılıqları quraşdırın
npm install

# 2. Təmiz veb paketini (www/) yaradın və Android layihəsinə sinxronizasiya edin
npm run build:www
npx cap add android   # (əgər android/ qovluğu hələ yaradılmayıbsa)
npx cap sync android
```

### Android Studio və ya CLI ilə `.apk` Yaratmaq:
1. **Android Studio ilə**:
   ```bash
   npx cap open android
   ```
   Android Studio açıldıqdan sonra **Build → Build Bundle(s) / APK(s) → Build APK(s)** seçin (və ya **Generate Signed Bundle / APK** ilə release APK yaradın).
2. **Gradle CLI ilə (Debug APK)**:
   ```bash
   npm run cap:sync
   cd android
   ./gradlew assembleDebug
   ```
   Hazır `.apk` faylı `android/app/build/outputs/apk/debug/app-debug.apk` ünvanında yaradılacaq.

---

## 📦 Repozitoriya və APK Buraxılışları
- **Mobil Repozitoriya:** [https://github.com/SabirliUgur/Math-Engine-AZ-Mobile](https://github.com/SabirliUgur/Math-Engine-AZ-Mobile)
- **APK Releases:** [https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases](https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases)

## 🌐 Arxivlənmiş Veb Demo (`v3.6.0`)
> Veb versiya ([SabirliUgur/Math-Engine-AZ](https://github.com/SabirliUgur/Math-Engine-AZ)) `v3.6.0` mərhələsində arxivləşdirilib:  
> 👉 **[https://sabirliugur.github.io/Math-Engine-AZ/](https://sabirliugur.github.io/Math-Engine-AZ/)**

---

## ✨ v3.6.0 Yenilikləri
- **Statistik Paylanma Sütun Qrafiki (`Statistika`)**: Verilənlər sütunları və qırıq xətli `Orta` / `Mean` ($\bar{x}$) göstərici xətti.
- **Oflayn İnteraktiv Bələdçi (`js/guide-bot.js`)**: Kontekstə uyğun çiplər, ikidilli (`AZ`/`EN`) formula axtarışı, **"Bölməyə keç / Open Module"** naviqasiyası və 4 addımlı **İnterfeys turu**.

---

## ✨ v3.5.0 Yenilikləri
- **Funksiya Limiti (`Analiz` → `Limit`)**: Sol/sağ/ikitərəfli limitlər ($x \to a$, $x \to \pm\infty$), aradan qaldırıla bilən və sıçrayışlı kəsilmələrin aşkarlanması və qrafikdə $(a, L)$ markerinin göstərilməsi.
- **İnteraktiv Qrafik 2.0 (`Analiz` → `Qrafik`)**: İkiqat funksiya ($f(x)$ və $g(x)$), köklərin ($y=0$) və kəsişmə nöqtələrinin ($f=g$) avtomatik aşkarlanması, həmçinin canlı kursor crosshair koordinatları.

---

## ✨ v3.4.0 Yenilikləri
- **Kompleks Ədədlər (`Cəbr`)**: $z_1+z_2$, $z_1-z_2$, $z_1\cdot z_2$, $z_1/z_2$, modullar, qoşmalar, arqumentlər və **Kompleks Arqan Müstəvisi** vektor diaqramı.
- **Bərabərsizliklər (`Cəbr`)**: Kvadrat və xətti bərabərsizliklərin interval həlli + parabola və $x$-oxu interval qrafiki.
- **Həndəsi Silsilə (`Cəbr`)**: $b_n$, $S_n$, sonsuz azalan cəm $S$ ($|q|<1$) və ilk $\min(n,12)$ həddin diskret qrafiki.

---

## ✨ v3.3.0 Yenilikləri
- **3D Fəza Fiqurları (`Həndəsə`)**: **Kub**, **Düzbucaqlı Paralelepiped**, **Silindr** ($S_{ot}$ daxil), **Konus** ($S_{ot}$ daxil), **Düzgün Dördbucaqlı Piramida**, **Kəsik Konus** ($R > r$) və **Kürə** üçün tam hesablamalar + qırıq xətli gizli tərəfli izometrik/wireframe 2D SVG diaqramları.

---

## ✨ v3.2.0 Yenilikləri
- **Düzgün Çoxbucaqlılar (`Həndəsə`)**: Daxili/xarici bucaqlar, diaqonalların sayı, perimetr, sahə və canlı 2D SVG çertyoju.
- **Koordinatlar Metodu (`Həndəsə`)**: İki nöqtə arası məsafə $|AB|$, orta nöqtə $M$, bucaq əmsalı $k$, düz xətt tənliyi və koordinat müstəvisi çertyoju.
- **Müstəvi Vektorları (`Həndəsə`)**: $\vec{u}+\vec{v}$, $\vec{u}-\vec{v}$, modullar, skalyar hasil $\vec{u}\cdot\vec{v}$, bucaq $\theta$ (`DEG`/`RAD`) və ox uclu vektor diaqramı.
- **Tam `AZ`/`EN` Tarixçə və Kombinatorika Lokalizasiyası**: `GCD`/`LCM`, `"Prime factorization:"`, `Permutation`/`Arrangement`/`Combination` tərcümələri.

---

## ✨ v3.1.0 Yenilikləri
- **Ədədlər Nəzəriyyəsi və Kombinatorika (`Statistika` → `Ədədlər və Kombinatorika`)**:
  - **ƏBOB və ƏKOB (`GCD & LCM`)**: İstənilən sayda (2+) müsbət tam ədəd üçün ƏBOB, ƏKOB və sadə vuruqlara ayırma ($24 = 2^3 \times 3$).
  - **Kombinatorika**: Permutasiya ($P_n = n!$), Aranjeman ($A_n^k = \frac{n!}{(n-k)!}$) və Kombinezon ($C_n^k = \frac{n!}{k!(n-k)!}$) hesablayıcısı.
- **Çoxvuruqlu Həll Addımları (`js/step-solver.js`)**: Mürəkkəb ifadələrdə (`√5 × 3 2/3`, `2 * (1/3) + 4`) bütün vuruqları sol tərəfdə qoruyan aralıq addım kartları.

---

## 🚀 v3.0.0 Yenilikləri və Təkmilləşdirmələr

### 1. 📐 Strukturlaşdırılmış Vizual Riyazi Redaktor (Photomath Tipli WYSIWYG Slot AST)
- **Yuva Əsaslı (Slot-based) İnteraktiv Redaktor (`js/math-editor.js`)**:
  - Düz mətn sətri əvəzinə hər elementi ayrı redaktə edilə bilən yuvalı arxitektura.
  - **Vertikal Yığılmış Kəsrlər (`□/□`)**: Sürət və məxrəc xanaları olan həqiqi şaquli kəsr.
  - **Qarışıq Kəsrlər (`□ □/□`)**: Kəsrin solunda mərkəzləşdirilmiş tam ədəd yuvası (məs: $5\frac{1}{2}$). İstifadəçidən mötərizə və ya süni toplama simvolu tələb etmir.
  - **Qüvvət Üstü İndeks (`x²`, `xⁿ`)**: Əsasın sağ yuxarısında superscript yuvası (`base^{exp}`).
  - **Kökaltı İfadə (`√`)**: Genişlənən üst xətli və daxili radicand yuvalı radikal simvolu.
- **İkitərəfli Yuva Naviqasiyası (`←` və `→`)**:
  - Displey panelində kursorun sola və sağa hərəkətini təmin edən `←` və `→` düymələri.
  - Fiziki klaviatura `ArrowLeft` və `ArrowRight` düymələrinə bağlandı.
  - Hal-hazırda aktiv olan yuva kəskin neon-bənövşəyi vurğu haşiyəsi ilə işıqlandırılır.
- **Dəqiq Cəbri Serializasiya**:
  - $5\frac{1}{2}$ daxil edildikdə avtomatik olaraq `((5) + ((1)/(2)))` şəklində serializasiya olunur və `MathCore.evaluate` ilə tam riyazi dəqiqliklə hesablanır ($5 \times 5\frac{1}{2} = 27.5$).

### 2. ⚡ Atomik Funksiya Token Silinməsi (`DEL` & `Backspace`)
- **Bütöv Funksiya Silinməsi**:
  - İstifadəçi çoxhərfli funksiya adından sonra `DEL` və ya fiziki `Backspace` basdıqda token simvolbəsimvol deyil, **tam bir vahid kimi** silinir.
  - Əhatə olunan funksiyalar: `sqrt(`, `cbrt(`, `sin(`, `cos(`, `tan(`, `cot(`, `asin(`, `acos(`, `atan(`, `ln(`, `log10(`, `log(`, `abs(`, `exp(`.
  - Ekranda heç vaxt `sqr` və ya `si` kimi yarımçıq fraqmentlər qalmır.
- **Boş Yuvaların Təmiz Ləğvi**:
  - Boş kəsr, qüvvət və ya kökaltı yuvasında `DEL` basıldıqda sintaktik xəta yaratmadan bütün boş struktur ləğv edilir.

### 3. 🔍 İnteraktiv Genişlənən Həll Addımları 2.0 (Photomath Akkordeon)
- **Əsas Addım Kartları**: Nömrələnmiş mərhələ kartları və içərisində həqiqi yığılmış kəsrlər.
- **"Ətraflı addımları göstər" (Show detailed steps)**:
  - Hər bir əsas kart daxilində chevron ikonu ilə interaktiv akkordeon düyməsi.
  - Toxunduqda detallı aralıq arifmetik addımları nümayiş etdirir (məs: $5\frac{1}{2} \rightarrow \frac{5 \times 2 + 1}{2} \rightarrow \frac{10 + 1}{2} \rightarrow \frac{11}{2}$).
- **Alternativ Formlar Altlığı**:
  - Yığılmış kəsr, qarışıq kəsr və onluq ekvivalentləri. Qeyri-funksional `#visual-badge` düyməsi ləğv edildi.

### 4. 📊 Canlı 2D Həndəsə Çertyojları və Statistika Qrafikləri (`js/visual-charts.js`)
- **2D Həndəsə Çertyojları (`Həndəsə`)**:
  - Fiqur seçildikdə (Dairə, Kvadrat, Düzbucaqlı, Üçbucaq, Düzbucaqlı Üçbucaq, Trapesiya, Kub, Silindr, Kürə, Konus) və ölçülər daxil edildikdə sağ paneldə real-vaxt rejimində dinamik, tərəf, hündürlük və bucaqları göstərən SVG çertyoj çəkilir.
  - Pifaqor teoremi üzrə katetlər verildikdə hipotenuz avtomatik hesablanaraq çertyojda qeyd olunur.
- **Statistik Paylanma Qrafiki (`Statistika`)**:
  - Verilənlər daxil edildikdə sağ paneldə avtomatik Sütunlu Paylanma Qrafiki qurulur.
  - Yaşıl kəsik-kəsik xətt ilə **Ədədi Orta ($x̄$)** xətti və nümunə ölçüsü ($n$) qrafikdə vizuallaşdırılır.

### 5. 🎨 Yan Panel və Başlıq Təmizliyi & Parametrlər Bölməsi
- **Başlıq Təmizlənməsi**: Kalkulyator kartının yuxarısındakı dekorativ `F(X) • ENGINE` etiketi silindi.
- **İzolyasiya Edilmiş Parametrlər Paneli**:
  - 5 riyazi bölmə yuxarı blokda qruplaşdırıldı, xüsusi ayırıcı xətt (`sidebar-nav-divider`) ilə **`Parametrlər`** ən aşağıya — `Tarixçə` blokunun üzərinə keçirildi.
- **100% İkidilli Tamlıq (`AZ` / `EN`)**:
  - Bütün interfeys mətnləri, o cümlədən `"Hələ hesablama yoxdur"` (`"No calculations yet"`), həndəsə və statistika başlıqları tam lokallaşdırıldı.
- **Sistem Məlumatı Sağ Kartı**:
  - Tətbiq versiyası (`v3.0.0`), PWA oflayn keş vəziyyəti, klaviatura qısayolları cədvəli və "Ayarları sıfırla / Reset Defaults" funksiyası.

### 6. ⌨️ Tam Klaviatura Dəstəyi və PWA Keş
- Masaüstü klaviatura dəstəyi: `0-9`, `+`, `-`, `*`, `/`, `^`, `(`, `)`, `.`, `Enter`, `Escape`, `Backspace` / `Delete`, `ArrowLeft` / `ArrowRight`.
- `sw.js` Service Worker keş adı `'math-engine-az-v3.0.0'` olaraq yeniləndi.

---

## 🧮 Tətbiqin Əsas Modulları

| Bölmə | Əsas Funksiyalar |
|---|---|
| **🔢 Standart və Elmi Kalkulyator** | Strukturlaşdırılmış vizual riyazi redaktor (yığılmış kəsrlər, qarışıq kəsrlər, qüvvət, kökaltı), əsas əməllər, `sin`, `cos`, `tan`, `cot`, `asin`, `acos`, `atan`, `ln`, `log`, `√`, `x²`, `xⁿ`, `n!`, `π`, `e`, `DEG`/`RAD`, tam klaviatura və yuva naviqasiyası dəstəyi. |
| **📐 Həndəsə (Ağıllı Hesablama & 2D Çertyoj)** | Dairə, Kvadrat, Düzbucaqlı, Üçbucaq (3 fərqli üsul, o cümlədən Heron və Pifaqor), Trapesiya, Kub, Silindr, Kürə, Konus. Canlı 2D SVG çertyoj və düstur izahatı. |
| **✖️ Cəbr və Tənliklər** | Kvadrat tənliklərin həlli (diskriminant, həqiqi və kompleks köklər), 2 və 3 məchullu xətti tənliklər sistemi (Kramer qaydası), 5 növ faiz hesablama, ədədi və həndəsi silsilələr. |
| **📈 Riyazi Analiz** | Analitik simvolik törəmə (`d/dx`), Simpson qaydası ilə müəyyən inteqral, HTML5 Canvas ilə funksiyanın interaktiv qrafiki. |
| **🎲 Statistika və Matrislər** | Canlı statistik sütunlu paylanma qrafiki, ədədi orta ($x̄$), median, moda, dispersiya, standart kənarlaşma, Permutasiya $P(n, r)$, Kombinasiya $C(n, r)$, 2×2 və 3×3 matrislərin toplanması, çıxılması, vurulması və determinantı. |
| **⚙️ Parametrlər və Sistem Məlumatı** | Tema seçimi (Aydınlıq, Qaranlıq, Avtomatik), İnterfeys Dili (Azərbaycan, English), Düymə vibrasiyası (Haptic), PWA oflayn keş vəziyyəti, klaviatura qısayolları və ilkin ayarlara sıfırlama. |

---

## 📲 PWA Quraşdırma Bələdçisi

### Masaüstü Kompüterdə (Windows, macOS, Linux):
1. **Google Chrome** və ya **Microsoft Edge** ilə [saytı açın](https://sabirliugur.github.io/Math-Engine-AZ/).
2. Ünvan sətrinin sağ tərəfindəki **"Quraşdır" (Install App)** nişanına klikləyin.
3. Tətbiq masaüstünüzə əlavə olunacaq və internet olmadan da tam sürətlə açılacaq.

### Mobil Telefonda (Android & iOS):
- **Android (Chrome)**: Menyudan (üç nöqtə) **"Əsas ekrana əlavə et" (Install / Add to Home screen)** seçin.
- **iOS / iPhone (Safari)**: **Paylaş (Share)** düyməsinə klikləyin və **"Ana ekrana əlavə et" (Add to Home Screen)** seçin.

---

## 📁 Layihə Strukturu

```
Math-Engine-AZ-Mobile/
├── index.html             # Əsas HTML5 strukturu və mobil bölmələr (Mobile v1.0.0)
├── style.css              # Dual tema, mobil klaviatura, keçidlər və safe-area CSS
├── app.js                 # UI kontrolleri, Qrafik mərkəzi, Labs və Release yoxlayıcısı
├── capacitor.config.json  # Capacitor Android konfiqurasiyası (com.sabirliugur.mathengineaz)
├── package.json           # NPM skriptləri və Capacitor asılılıqları (v1.0.0)
├── scripts/
│   └── build-www.js       # Təmiz www/ runtime paketləmə skripti
├── js/
│   ├── math-core.js       # MathCore: Şantinq-Yard parseri, parametr detektoru və dəqiqlik mühərriki
│   ├── math-editor.js     # VisualMathEditor: Slot AST vizual redaktor və smart mötərizə
│   ├── step-solver.js     # StepSolver: Genişlənən akkordeon həll addımları
│   ├── visual-charts.js   # VisualCharts: 2D/3D Həndəsə SVG və Statistika qrafikləri
│   ├── guide-bot.js       # GuideBot: Oflayn Bələdçi (Labs vasitəsilə aktivləşdirilir)
│   └── i18n.js            # İkidilli tərcümə mühərriki (Azərbaycan & English)
├── sw.js                  # Service Worker (veb fallback üçün, Mobile v1.0.0)
├── manifest.json          # PWA manifesti
├── icon-192.png           # 192x192 tətbiq nişanı
├── icon-512.png           # 512x512 tətbiq nişanı
├── CHANGELOG.md           # Dəyişikliklər tarixi
├── LICENSE                # MIT Lisenziyası
└── README.md              # Layihə sənədləşməsi
```

---

## 📄 Lisenziya

Bu layihə [MIT Lisenziyası](LICENSE) altında açıq mənbəlidir.
Sərbəst şəkildə istifadə edə, təkmilləşdirə və paylaya bilərsiniz.

---

🇦🇿 **Math-Engine-AZ** — Elm və təhsil üçün yaradılmış milli riyazi mühərrik.
