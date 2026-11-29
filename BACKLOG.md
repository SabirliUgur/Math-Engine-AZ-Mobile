# Math-Engine-AZ-Mobile — Növbəti Versiya Tapşırıqları

- [ ] [UI | file: js/guide-bot.js | model: flash] Bura ilk tapşırığı yaz
- [ ] [MATH | file: js/step-solver.js | model: pro] Bura ikinci tapşırığı yaz
- [x] [SHELL | model: flash] Yuxarı başlıqdakı "Math Engine AZ" adını və hündür header zolağını ləğv et; viewport-fit=cover və env(safe-area-inset-top) ilə kalkulyator ekranını telefonun kamera çıxıntısına qədər genişləndir, ☰ menyu düyməsini isə status barın altında sol yuxarı küncdə (44x44px) toxunula bilən üzən düymə kimi saxla
- [x] [SHELL | model: flash] Alt səhifələrdə (Parametrlər, Həndəsə, Cəbr, Analiz, Qrafik, Statistika, Düsturlar) sürüşdürmə zamanı üzən ☰ (#sidebarToggle) düyməsinin bölmə başlıqlarının üstünə minməsini aradan qaldır (başlıq axınına sal və ya bulanıq safe-area paneli ilə təcrid et)
- [x] [MATH | model: pro] StepSolver (Həll Addımları), PNG paylaşım kartı və "Kalkulyatora Göndər" funksiyasında kəsr surət və ya məxrəcində mürəkkəb əməliyyat (*, /, +, -) olduqda mötərizələri qoru; lazımsız xarici mötərizələri (((5) / (7 * 5))) təmizləyərək 5 / (7 * 5) formatında saxla
- [x] [GUIDE | model: flash] GuideBot (js/guide-bot.js) formatHumanMath funksiyasında ((5) / (7 * 5)) kimi ifadələrdə məxrəc mötərizələrini qoru; yanlış 5 / 7 * 5 əvəzinə düzgün 5 / (7 * 5) = 0.142857142857 (1/7) formatında göstər
