---
name: backlog-triage
description: >-
  İstifadəçinin adi dildə yazdığı funksiya istəklərini və ya düzəliş tapşırıqlarını təhlil edib
  uyğun domen ([MATH], [GUIDE], [GRAPH], [SHELL]) və model seçimi ilə yalnız BACKLOG.md faylına
  əlavə edir. Başqa heç bir kod və ya konfiqurasiya faylına toxunmur.
---

# Backlog Triage

Bu skill istifadəçinin adi dildə yazdığı istəkləri strukturlaşdırılmış tapşırıqlara çevirib **yalnız** `BACKLOG.md` faylına yazmaq üçündür.

## Sərt Məhdudiyyətlər

1. **Yalnız `BACKLOG.md` faylını redaktə et.** Başqa heç bir fayla (`js/*`, `index.html`, `style.css`, `app.js`, `scripts/*`, `package.json` və s.) toxunma.
2. **Kod yazma, test icra etmə, `npm run bump` və ya `git commit` etmə.** Yalnız tapşırıqları qeydə al.
3. **Mövcud sətirləri qoru:** `BACKLOG.md` daxilindəki əvvəlki `- [x]` və ya `- [ ]` sətirlərini silmə və dəyişdirmə; yeni tapşırıqları faylın sonuna əlavə et.

## Domen Teqləri (`DOMEN`)

Hər istəyi təsir etdiyi modul üzrə aşağıdakı 4 domendən birinə təyin et:

| Domen | Əhatə dairəsi | Fayllar |
| --- | --- | --- |
| `MATH` | Riyazi hesablama, tənlik/bərabərsizlik həlli, addım-addım izah, riyazi redaktor, düstur kitabxanası | `js/math-core.js`, `js/step-solver.js`, `js/math-editor.js`, `js/formula-hub.js` |
| `GUIDE` | GuideBot, lokal NLP sual-cavab, öyrədici izahlar və ipucları | `js/guide-bot.js` |
| `GRAPH` | Funksiya qrafikləri, koordinat sistemi, vizualizasiya | `js/visual-charts.js` |
| `SHELL` | Ümumi UI/UX, sol menyu/çəkməcə, tema, düymələr, tərcümə açarları və tətbiq qabığı | `index.html`, `style.css`, `app.js`, `js/i18n.js` |

## Model Seçimi (`model: ...`)

- `pro`: Mürəkkəb riyazi alqoritmlər, simvolik çevirmələr, çoxaddımlı tənlik/bərabərsizlik məntiqi və ya dərin analiz tələb edən tapşırıqlar üçün.
- `flash`: Standart UI/UX dəyişiklikləri, sadə bələdçi cavabları, qrafik tənzimləmələri, lokalizasiya və kiçik düzəlişlər üçün.

## Çıxış Formatı

`BACKLOG.md` faylına hər tapşırığı dəqiq bu formatda əlavə et:

```markdown
- [ ] [DOMEN | model: MODEL] Qısa, aydın və icra edilə bilən təsvir
```

### Nümunələr

```markdown
- [ ] [MATH | model: pro] Kvadrat bərabərsizliklər üçün intervallar üsulu ilə addım-addım həll əlavə et
- [ ] [GUIDE | model: flash] Loqarifmik funksiyalar üçün GuideBot ipucu nümunələri əlavə et
- [ ] [GRAPH | model: flash] Qrafik üzərində kəsişmə nöqtələrinin koordinatlarını göstər
- [ ] [SHELL | model: flash] Sol menyuda düsturlar bölməsinin ikonunu yenilə
```

## İcra Addımları

1. İstifadəçinin mesajındakı istəkləri oxu; əgər bir mesajda birdən çox müstəqil istək varsa, onları ayrı-ayrı tapşırıqlara böl.
2. Hər tapşırıq üçün uyğun `DOMEN` (`MATH`, `GUIDE`, `GRAPH`, `SHELL`) və `model` (`pro` və ya `flash`) seç.
3. `BACKLOG.md` faylını oxu və yeni sətirləri faylın sonuna əlavə et.
4. Sonda istifadəçiyə `BACKLOG.md` faylına əlavə edilən sətirləri qısa şəkildə göstər.
