/**
 * FormulaHub (Mobile v1.4.0) — 100% Offline Bilingual Smart Formula Hub
 * Organized into 4 curriculum categories: Algebra, Trigonometry, Geometry, Calculus.
 * Supports crisp visual math typography, real-time bilingual search/filtering,
 * structured AST template injection into VisualMathEditor, and direct module navigation.
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.FormulaHub = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const LANGS = ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'];

    const CATEGORIES = [
        { id: 'all', az: 'Hamısı', en: 'All', tr: 'Tümü', ru: 'Все', de: 'Alle', fr: 'Tout', it: 'Tutto', pl: 'Wszystkie', es: 'Todo' },
        { id: 'algebra', az: 'Cəbr', en: 'Algebra', tr: 'Cebir', ru: 'Алгебра', de: 'Algebra', fr: 'Algèbre', it: 'Algebra', pl: 'Algebra', es: 'Álgebra' },
        { id: 'trigonometry', az: 'Triqonometriya', en: 'Trigonometry', tr: 'Trigonometri', ru: 'Тригонометрия', de: 'Trigonometrie', fr: 'Trigonométrie', it: 'Trigonometria', pl: 'Trygonometria', es: 'Trigonometría' },
        { id: 'geometry', az: 'Həndəsə', en: 'Geometry', tr: 'Geometri', ru: 'Геометрия', de: 'Geometrie', fr: 'Géométrie', it: 'Geometria', pl: 'Geometria', es: 'Geometría' },
        { id: 'calculus', az: 'Analiz', en: 'Calculus', tr: 'Analiz', ru: 'Анализ', de: 'Analysis', fr: 'Analyse', it: 'Analisi', pl: 'Analiza', es: 'Análisis' }
    ];

    // Nine-language hub UI strings (filters, empty state and action buttons).
    const UI_TEXT = {
        az: { empty: "Axtarışa uyğun düstur tapılmadı.", insert: "Kalkulyatora Ötür", module: "Modula Keç" },
        en: { empty: "No formulas match your search.", insert: "Insert to Calculator", module: "Open Module" },
        tr: { empty: "Aramanıza uygun formül bulunamadı.", insert: "Hesaplayıcıya Ekle", module: "Modüle Git" },
        ru: { empty: "По вашему запросу формулы не найдены.", insert: "Вставить в калькулятор", module: "Открыть модуль" },
        de: { empty: "Keine passenden Formeln gefunden.", insert: "In Rechner einfügen", module: "Modul öffnen" },
        fr: { empty: "Aucune formule ne correspond à votre recherche.", insert: "Insérer dans la calculatrice", module: "Ouvrir le module" },
        it: { empty: "Nessuna formula corrisponde alla ricerca.", insert: "Inserisci nel calcolatore", module: "Apri il modulo" },
        pl: { empty: "Nie znaleziono formuł pasujących do wyszukiwania.", insert: "Wstaw do kalkulatora", module: "Otwórz moduł" },
        es: { empty: "No se encontraron fórmulas que coincidan con la búsqueda.", insert: "Insertar en la calculadora", module: "Abrir módulo" }
    };

    function uiText(lang, key) {
        const l = LANGS.indexOf(lang) !== -1 ? lang : 'en';
        return (UI_TEXT[l] && UI_TEXT[l][key]) || UI_TEXT.en[key] || UI_TEXT.az[key];
    }

    function frac(numHtml, denHtml) {
        return `<span class="fh-frac"><span class="fh-frac-num">${numHtml}</span><span class="fh-frac-bar"></span><span class="fh-frac-den">${denHtml}</span></span>`;
    }

    function sqrtHtml(radHtml) {
        return `<span class="fh-sqrt"><span class="fh-rad-sym">√</span><span class="fh-radicand">${radHtml}</span></span>`;
    }

    const FORMULAS = [
        // ==================== 1. CƏBR / ALGEBRA ====================
        {
            id: 'quadratic_formula',
            category: 'algebra',
            actionType: 'editor',
            keywords: ['kvadrat', 'kök', 'tənlik', 'diskriminant', 'quadratic', 'roots', 'equation', 'ax2'],
            az: {
                title: 'Kvadrat tənliyin kökləri',
                badge: 'ax² + bx + c = 0',
                desc: 'a ≠ 0 olduqda kvadrat tənliyin (+ kökü) redaktora hazır şəkildə ötürülür.'
            },
            en: {
                title: 'Quadratic Formula',
                badge: 'ax² + bx + c = 0',
                desc: 'Inserts the positive root branch with editable a, b, c parameter boxes into the Calculator.'
            },
            tr: { title: "Kare Denklem Formülü", badge: null, desc: "Hesaplayıcıya, düzenlenebilir a, b, c parametre kutularıyla birlikte pozitif kök dalını ekler." },
            ru: { title: "Формула корней квадратного уравнения", badge: null, desc: "Вставляет ветвь положительного корня с редактируемыми полями параметров a, b, c в Калькулятор." },
            de: { title: "Quadratische Formel", badge: null, desc: "Fügt den positiven Wurzelzweig mit editierbaren a-, b-, c-Parameterfeldern in den Rechner ein." },
            fr: { title: "Formule quadratique", badge: null, desc: "Insère la branche de la racine positive avec des champs de paramètres a, b, c modifiables dans la Calculatrice." },
            it: { title: "Formula quadratica", badge: null, desc: "Inserisce il ramo della radice positiva con campi parametro a, b, c modificabili nel Calcolatore." },
            pl: { title: "Wzór kwadratowy", badge: null, desc: "Wstawia gałąź dodatniego pierwiastka z edytowalnymi polami parametrów a, b, c do Kalkulatora." },
            es: { title: "Fórmula cuadrática", badge: null, desc: "Inserta la rama de la raíz positiva con campos editables de los parámetros a, b, c en la Calculadora." },
            formulaHtml: `<span class="fh-var">x</span> = ${frac(`−<span class="fh-var">b</span> ± ${sqrtHtml(`<span class="fh-var">b</span><sup>2</sup> − 4<span class="fh-var">ac</span>`)}`, `2<span class="fh-var">a</span>`)}`,
            template: [
                {
                    kind: 'frac',
                    num: ['-', { kind: 'box', hint: 'b' }, ' + ', {
                        kind: 'sqrt',
                        rad: [{ kind: 'box', hint: 'b' }, { kind: 'pow', exp: ['2'] }, ' - 4*', { kind: 'box', hint: 'a' }, '*', { kind: 'box', hint: 'c' }]
                    }],
                    den: ['2*', { kind: 'box', hint: 'a' }]
                }
            ]
        },
        {
            id: 'discriminant',
            category: 'algebra',
            actionType: 'editor',
            keywords: ['diskriminant', 'kvadrat', 'kök sayı', 'discriminant', 'b2-4ac', 'b²-4ac', 'b² - 4ac', 'D = b² - 4ac'],
            az: {
                title: 'Diskriminant düsturu (D = b² − 4ac)',
                badge: 'D = b² − 4ac',
                desc: 'D > 0 (2 kök), D = 0 (1 kök), D < 0 (həqiqi kök yoxdur).'
            },
            en: {
                title: 'Discriminant Formula (D = b² − 4ac)',
                badge: 'D = b² − 4ac',
                desc: 'Determines root count: D > 0 (2 real), D = 0 (1 real), D < 0 (complex).'
            },
            tr: { title: "Diskriminant Formülü (D = b² − 4ac)", badge: null, desc: "Kök sayısını belirler: D > 0 (2 gerçek), D = 0 (1 gerçek), D < 0 (karmaşık)." },
            ru: { title: "Дискриминант (D = b² − 4ac)", badge: null, desc: "Определяет число корней: D > 0 (2 действительных), D = 0 (1 действительный), D < 0 (комплексные)." },
            de: { title: "Diskriminantenformel (D = b² − 4ac)", badge: null, desc: "Bestimmt die Anzahl der Wurzeln: D > 0 (2 reelle), D = 0 (1 reelle), D < 0 (komplexe)." },
            fr: { title: "Formule du discriminant (D = b² − 4ac)", badge: null, desc: "Détermine le nombre de racines : D > 0 (2 réelles), D = 0 (1 réelle), D < 0 (complexes)." },
            it: { title: "Formula del discriminante (D = b² − 4ac)", badge: null, desc: "Determina il numero di radici: D > 0 (2 reali), D = 0 (1 reale), D < 0 (complesse)." },
            pl: { title: "Wzór na wyróżnik (D = b² − 4ac)", badge: null, desc: "Określa liczbę pierwiastków: D > 0 (2 rzeczywiste), D = 0 (1 rzeczywisty), D < 0 (zespole)." },
            es: { title: "Fórmula del discriminante (D = b² − 4ac)", badge: null, desc: "Determina el número de raíces: D > 0 (2 reales), D = 0 (1 real), D < 0 (complejas)." },
            formulaHtml: `<span class="fh-var">D</span> = <span class="fh-var">b</span><sup>2</sup> − 4<span class="fh-var">ac</span>`,
            template: [
                { kind: 'box', hint: 'b' }, { kind: 'pow', exp: ['2'] }, ' - 4*', { kind: 'box', hint: 'a' }, '*', { kind: 'box', hint: 'c' }
            ]
        },
        {
            id: 'vieta_formulas',
            category: 'algebra',
            actionType: 'module',
            target: { tab: 'algebra', subtab: 'quadratic' },
            keywords: ['viyet', 'vieta', 'cəm', 'hasil', 'kök', 'sum', 'product', 'quadratic'],
            az: {
                title: 'Viyet teoremi',
                badge: 'x₁ + x₂  ·  x₁·x₂',
                desc: 'Kvadrat tənliyin köklərinin cəmi və hasili üçün Cəbr modulunu açır.'
            },
            en: {
                title: "Vieta's Formulas",
                badge: 'x₁ + x₂  ·  x₁·x₂',
                desc: 'Opens the Algebra Quadratic solver to compute roots and Vieta sum/product.'
            },
            tr: { title: "Viyet Formülleri", badge: null, desc: "Kökleri ve Vieta toplam/çarpımını hesaplamak için Cebir modülündeki kare denklem çözücüyü açar." },
            ru: { title: "Формулы Виета", badge: null, desc: "Открывает решатель квадратных уравнений в модуле «Алгебра» для вычисления корней и суммы/произведения по Виету." },
            de: { title: "Vieta-Formeln", badge: null, desc: "Öffnet den quadratischen Gleichungslöser im Modul Algebra zur Berechnung der Wurzeln sowie der Vieta-Summe und des Vieta-Produkts." },
            fr: { title: "Formules de Viète", badge: null, desc: "Ouvre le solveur d'équations quadratiques du module Algèbre pour calculer les racines et la somme/le produit de Viète." },
            it: { title: "Formule di Vieta", badge: null, desc: "Apri il risolutore delle equazioni quadratiche nel modulo Algebra per calcolare le radici e la somma/prodotto di Vieta." },
            pl: { title: "Wzory Viète'a", badge: null, desc: "Otwiera solver równań kwadratowych w module Algebra, aby obliczyć pierwiastki oraz sumę i iloczyn według Viète'a." },
            es: { title: "Fórmulas de Vieta", badge: null, desc: "Abre el solucionador de ecuaciones cuadráticas del módulo Álgebra para calcular las raíces y la suma/producto de Vieta." },
            formulaHtml: `<span class="fh-var">x</span><sub>1</sub> + <span class="fh-var">x</span><sub>2</sub> = −${frac(`<span class="fh-var">b</span>`, `<span class="fh-var">a</span>`)}, &nbsp; <span class="fh-var">x</span><sub>1</sub>·<span class="fh-var">x</span><sub>2</sub> = ${frac(`<span class="fh-var">c</span>`, `<span class="fh-var">a</span>`)}`
        },
        {
            id: 'diff_squares',
            category: 'algebra',
            actionType: 'editor',
            keywords: ['kvadratlar fərqi', 'müxtəsər', 'difference of squares', 'a2-b2'],
            az: {
                title: 'Kvadratlar fərqi',
                badge: 'a² − b²',
                desc: 'Müxtəsər vurma düsturu: a və b ədədləri üçün a² − b² şablonunu ötürür.'
            },
            en: {
                title: 'Difference of Squares',
                badge: 'a² − b²',
                desc: 'Algebraic factoring identity with editable a and b parameter boxes.'
            },
            tr: { title: "Kareler Farkı", badge: null, desc: "Düzenlenebilir a ve b parametre kutuları içeren cebirsel çarpanlara ayırma özdeşliği." },
            ru: { title: "Разность квадратов", badge: null, desc: "Алгебраическое тождество разложения на множители с редактируемыми полями параметров a и b." },
            de: { title: "Differenz der Quadrate", badge: null, desc: "Algebraische Faktorzerlegungsidentität mit editierbaren a- und b-Parameterfeldern." },
            fr: { title: "Différence de carrés", badge: null, desc: "Identité algébrique de factorisation avec des champs de paramètres a et b modifiables." },
            it: { title: "Differenza di quadrati", badge: null, desc: "Identità algebrica di fattorizzazione con campi parametro a e b modificabili." },
            pl: { title: "Różnica kwadratów", badge: null, desc: "Tożsamość algebraicznego rozkładu na czynniki z edytowalnymi polami parametrów a i b." },
            es: { title: "Diferencia de cuadrados", badge: null, desc: "Identidad algebraica de factorización con campos editables de los parámetros a y b." },
            formulaHtml: `<span class="fh-var">a</span><sup>2</sup> − <span class="fh-var">b</span><sup>2</sup> = (<span class="fh-var">a</span> − <span class="fh-var">b</span>)(<span class="fh-var">a</span> + <span class="fh-var">b</span>)`,
            template: [
                { kind: 'box', hint: 'a' }, { kind: 'pow', exp: ['2'] }, ' - ', { kind: 'box', hint: 'b' }, { kind: 'pow', exp: ['2'] }
            ]
        },
        {
            id: 'diff_cubes',
            category: 'algebra',
            actionType: 'editor',
            keywords: ['kublar fərqi', 'kublar cəmi', 'müxtəsər', 'cubes', 'a3-b3'],
            az: {
                title: 'Kublar fərqi və cəmi',
                badge: 'a³ ± b³',
                desc: 'a³ − b³ ifadəsini birbaşa redaktora ötürür.'
            },
            en: {
                title: 'Difference & Sum of Cubes',
                badge: 'a³ ± b³',
                desc: 'Inserts a³ − b³ AST template with editable a and b coefficient slots.'
            },
            tr: { title: "Küpler Farkı ve Toplamı", badge: null, desc: "Düzenlenebilir a ve b katsayı yuvalarıyla a³ − b³ AST şablonunu ekler." },
            ru: { title: "Разность и сумма кубов", badge: null, desc: "Вставляет шаблон a³ − b³ в виде AST с редактируемыми полями коэффициентов a и b." },
            de: { title: "Differenz und Summe der Kuben", badge: null, desc: "Fügt eine a³ − b³-AST-Vorlage mit editierbaren a- und b-Koeffizientenfeldern ein." },
            fr: { title: "Différence et somme de cubes", badge: null, desc: "Insère un modèle AST de a³ − b³ avec des emplacements de coefficients a et b modifiables." },
            it: { title: "Differenza e somma di cubi", badge: null, desc: "Inserisce un modello AST di a³ − b³ con slot dei coefficienti a e b modificabili." },
            pl: { title: "Różnica i suma sześcianów", badge: null, desc: "Wstawia szablon AST a³ − b³ z edytowalnymi polami współczynników a i b." },
            es: { title: "Diferencia y suma de cubos", badge: null, desc: "Inserta una plantilla AST de a³ − b³ con espacios editables para los coeficientes a y b." },
            formulaHtml: `<span class="fh-var">a</span><sup>3</sup> − <span class="fh-var">b</span><sup>3</sup> = (<span class="fh-var">a</span> − <span class="fh-var">b</span>)(<span class="fh-var">a</span><sup>2</sup> + <span class="fh-var">ab</span> + <span class="fh-var">b</span><sup>2</sup>)`,
            template: [
                { kind: 'box', hint: 'a' }, { kind: 'pow', exp: ['3'] }, ' - ', { kind: 'box', hint: 'b' }, { kind: 'pow', exp: ['3'] }
            ]
        },
        {
            id: 'arithmetic_series_sum',
            category: 'algebra',
            actionType: 'editor',
            keywords: ['ədədi silsilə', 'silsilə', 'cəm', 'arithmetic', 'series', 'progression', 'sn'],
            az: {
                title: 'Ədədi silsilənin cəmi (Sₙ)',
                badge: 'Sₙ (Ədədi)',
                desc: 'İlk n həddin cəmi üçün a₁, d, n yuvalı şablonu redaktora ötürür.'
            },
            en: {
                title: 'Arithmetic Series Sum (Sₙ)',
                badge: 'Sₙ (Arithmetic)',
                desc: 'Inserts Sₙ formula template with editable a₁, d, and n parameter slots.'
            },
            tr: { title: "Aritmetik Dizinin Toplamı (Sₙ)", badge: null, desc: "Düzenlenebilir a₁, d ve n parametre yuvalarıyla Sₙ formül şablonunu ekler." },
            ru: { title: "Сумма арифметической прогрессии (Sₙ)", badge: null, desc: "Вставляет шаблон формулы Sₙ с редактируемыми полями параметров a₁, d и n." },
            de: { title: "Summe der arithmetischen Folge (Sₙ)", badge: null, desc: "Fügt eine Sₙ-Formelvorlage mit editierbaren a₁-, d- und n-Parameterfeldern ein." },
            fr: { title: "Somme d'une suite arithmétique (Sₙ)", badge: null, desc: "Insère un modèle de formule Sₙ avec des emplacements de paramètres a₁, d et n modifiables." },
            it: { title: "Somma di una progressione aritmetica (Sₙ)", badge: null, desc: "Inserisce un modello della formula Sₙ con slot parametro a₁, d e n modificabili." },
            pl: { title: "Suma ciągu arytmetycznego (Sₙ)", badge: null, desc: "Wstawia szablon wzoru Sₙ z edytowalnymi polami parametrów a₁, d i n." },
            es: { title: "Suma de una progresión aritmética (Sₙ)", badge: null, desc: "Inserta una plantilla de la fórmula Sₙ con espacios editables para los parámetros a₁, d y n." },
            formulaHtml: `<span class="fh-var">S</span><sub>n</sub> = ${frac(`2<span class="fh-var">a</span><sub>1</sub> + <span class="fh-var">d</span>(<span class="fh-var">n</span> − 1)`, `2`)} · <span class="fh-var">n</span>`,
            template: [
                {
                    kind: 'frac',
                    num: ['2*', { kind: 'box', hint: 'a₁' }, ' + ', { kind: 'box', hint: 'd' }, '*(', { kind: 'box', hint: 'n' }, ' - 1)'],
                    den: ['2']
                },
                '*',
                { kind: 'box', hint: 'n' }
            ]
        },
        {
            id: 'geometric_series_sum',
            category: 'algebra',
            actionType: 'editor',
            keywords: ['həndəsi silsilə', 'silsilə', 'cəm', 'geometric', 'series', 'gp', 'sn'],
            az: {
                title: 'Həndəsi silsilənin cəmi (Sₙ)',
                badge: 'Sₙ (Həndəsi)',
                desc: 'q ≠ 1 olduqda ilk n həddin cəmi şablonunu (b₁, q, n) redaktora ötürür.'
            },
            en: {
                title: 'Geometric Series Sum (Sₙ)',
                badge: 'Sₙ (Geometric)',
                desc: 'Inserts geometric partial sum Sₙ template (b₁, q, n) into Calculator.'
            },
            tr: { title: "Geometrik Dizinin Toplamı (Sₙ)", badge: null, desc: "Hesaplayıcıya geometrik kısmi toplam Sₙ şablonunu (b₁, q, n) ekler." },
            ru: { title: "Сумма геометрической прогрессии (Sₙ)", badge: null, desc: "Вставляет шаблон геометрической частичной суммы Sₙ (b₁, q, n) в Калькулятор." },
            de: { title: "Summe der geometrischen Folge (Sₙ)", badge: null, desc: "Fügt die Vorlage für die geometrische Partialsumme Sₙ (b₁, q, n) in den Rechner ein." },
            fr: { title: "Somme d'une suite géométrique (Sₙ)", badge: null, desc: "Insère le modèle de somme partielle géométrique Sₙ (b₁, q, n) dans la Calculatrice." },
            it: { title: "Somma di una progressione geometrica (Sₙ)", badge: null, desc: "Inserisce nel Calcolatore il modello della somma parziale geometrica Sₙ (b₁, q, n)." },
            pl: { title: "Suma ciągu geometrycznego (Sₙ)", badge: null, desc: "Wstawia do Kalkulatora szablon częściowej sumy geometrycznej Sₙ (b₁, q, n)." },
            es: { title: "Suma de una progresión geométrica (Sₙ)", badge: null, desc: "Inserta en la Calculadora la plantilla de la suma parcial geométrica Sₙ (b₁, q, n)." },
            formulaHtml: `<span class="fh-var">S</span><sub>n</sub> = <span class="fh-var">b</span><sub>1</sub> · ${frac(`<span class="fh-var">q</span><sup>n</sup> − 1`, `<span class="fh-var">q</span> − 1`)}`,
            template: [
                { kind: 'box', hint: 'b₁' },
                '*',
                {
                    kind: 'frac',
                    num: [{ kind: 'box', hint: 'q' }, { kind: 'pow', exp: [{ kind: 'box', hint: 'n' }] }, ' - 1'],
                    den: [{ kind: 'box', hint: 'q' }, ' - 1']
                }
            ]
        },

        // ==================== 2. TRİQONOMETRİYA / TRIGONOMETRY ====================
        {
            id: 'trig_pythagorean',
            category: 'trigonometry',
            actionType: 'editor',
            keywords: ['triqonometriya', 'eynilik', 'sin', 'cos', 'pifaqor', 'pythagorean', 'identity'],
            az: {
                title: 'Əsas triqonometrik eynilik',
                badge: 'sin²α + cos²α = 1',
                desc: 'İstənilən bucaq üçün sin²(α) + cos²(α) ifadəsini sınaq yuvaları ilə ötürür.'
            },
            en: {
                title: 'Pythagorean Identity',
                badge: 'sin²α + cos²α = 1',
                desc: 'Inserts sin(α)² + cos(α)² template with editable angle slots.'
            },
            tr: { title: "Pisagor Özdeşliği", badge: null, desc: "Düzenlenebilir açı yuvalarıyla sin(α)² + cos(α)² şablonunu ekler." },
            ru: { title: "Основное тригонометрическое тождество", badge: null, desc: "Вставляет шаблон sin(α)² + cos(α)² с редактируемыми полями угла." },
            de: { title: "Pythagoräische Identität", badge: null, desc: "Fügt eine sin(α)² + cos(α)²-Vorlage mit editierbaren Winkelfeldern ein." },
            fr: { title: "Identité de Pythagore", badge: null, desc: "Insère un modèle sin(α)² + cos(α)² avec des emplacements d'angle modifiables." },
            it: { title: "Identità pitagorica", badge: null, desc: "Inserisce un modello sin(α)² + cos(α)² con slot dell'angolo modificabili." },
            pl: { title: "Tożsamość pitagorejska", badge: null, desc: "Wstawia szablon sin(α)² + cos(α)² z edytowalnymi polami kąta." },
            es: { title: "Identidad pitagórica", badge: null, desc: "Inserta una plantilla sin(α)² + cos(α)² con espacios editables para el ángulo." },
            formulaHtml: `sin<sup>2</sup><span class="fh-var">α</span> + cos<sup>2</sup><span class="fh-var">α</span> = 1`,
            template: [
                'sin(', { kind: 'box', hint: 'α' }, ')', { kind: 'pow', exp: ['2'] },
                ' + cos(', { kind: 'box', hint: 'α' }, ')', { kind: 'pow', exp: ['2'] }
            ]
        },
        {
            id: 'trig_double_angle',
            category: 'trigonometry',
            actionType: 'editor',
            keywords: ['ikiqat bucaq', 'sin2a', 'cos2a', 'double angle', 'trigonometry'],
            az: {
                title: 'İkiqat bucaq düsturları',
                badge: 'sin(2α) · cos(2α)',
                desc: 'sin(2α) = 2·sin(α)·cos(α) ifadəsini redaktora ötürür.'
            },
            en: {
                title: 'Double-Angle Formulas',
                badge: 'sin(2α) · cos(2α)',
                desc: 'Inserts 2·sin(α)·cos(α) with editable angle slots into the Calculator.'
            },
            tr: { title: "Çift Açı Formülleri", badge: null, desc: "Hesaplayıcıya düzenlenebilir açı yuvalarıyla 2·sin(α)·cos(α) ifadesini ekler." },
            ru: { title: "Формулы двойного угла", badge: null, desc: "Вставляет 2·sin(α)·cos(α) с редактируемыми полями угла в Калькулятор." },
            de: { title: "Doppelwinkelformeln", badge: null, desc: "Fügt 2·sin(α)·cos(α) mit editierbaren Winkelfeldern in den Rechner ein." },
            fr: { title: "Formules de l'angle double", badge: null, desc: "Insère 2·sin(α)·cos(α) avec des emplacements d'angle modifiables dans la Calculatrice." },
            it: { title: "Formule dell'angolo doppio", badge: null, desc: "Inserisce 2·sin(α)·cos(α) con slot dell'angolo modificabili nel Calcolatore." },
            pl: { title: "Wzory na kąt podwójny", badge: null, desc: "Wstawia do Kalkulatora 2·sin(α)·cos(α) z edytowalnymi polami kąta." },
            es: { title: "Fórmulas del ángulo doble", badge: null, desc: "Inserta 2·sin(α)·cos(α) con espacios editables para el ángulo en la Calculadora." },
            formulaHtml: `sin(2<span class="fh-var">α</span>) = 2sin<span class="fh-var">α</span>·cos<span class="fh-var">α</span>, &nbsp; cos(2<span class="fh-var">α</span>) = cos<sup>2</sup><span class="fh-var">α</span> − sin<sup>2</sup><span class="fh-var">α</span>`,
            template: [
                '2*sin(', { kind: 'box', hint: 'α' }, ')*cos(', { kind: 'box', hint: 'α' }, ')'
            ]
        },
        {
            id: 'law_of_cosines',
            category: 'trigonometry',
            actionType: 'editor',
            keywords: ['kosinuslar', 'üçbucaq', 'teorem', 'cosines', 'law of cosines'],
            az: {
                title: 'Kosinuslar teoremi',
                badge: 'c = √(a² + b² − 2ab cos γ)',
                desc: 'İki tərəf və aralarındakı bucaqla üçüncü tərəfi hesablama şablonu.'
            },
            en: {
                title: 'Law of Cosines',
                badge: 'c = √(a² + b² − 2ab cos γ)',
                desc: 'Computes side c from sides a, b and included angle γ in the Calculator.'
            },
            tr: { title: "Kosinüs Teoremi", badge: null, desc: "Hesaplayıcıda a ve b kenarları ile aralarındaki γ açısından c kenarını hesaplar." },
            ru: { title: "Теорема косинусов", badge: null, desc: "Вычисляет сторону c по сторонам a, b и включенному углу γ в Калькуляторе." },
            de: { title: "Kosinussatz", badge: null, desc: "Berechnet die Seite c aus den Seiten a, b und dem eingeschlossenen Winkel γ im Rechner." },
            fr: { title: "Théorème du cosinus", badge: null, desc: "Calcule le côté c à partir des côtés a, b et de l'angle inclus γ dans la Calculatrice." },
            it: { title: "Teorema del coseno", badge: null, desc: "Calcola il lato c dai lati a, b e dall'angolo compreso γ nel Calcolatore." },
            pl: { title: "Twierdzenie cosinusów", badge: null, desc: "Oblicza bok c z boków a, b i kąta między nimi γ w Kalkulatorze." },
            es: { title: "Ley del coseno", badge: null, desc: "Calcula el lado c a partir de los lados a, b y el ángulo comprendido γ en la Calculadora." },
            formulaHtml: `<span class="fh-var">c</span> = ${sqrtHtml(`<span class="fh-var">a</span><sup>2</sup> + <span class="fh-var">b</span><sup>2</sup> − 2<span class="fh-var">ab</span>·cos<span class="fh-var">γ</span>`)}`,
            template: [
                {
                    kind: 'sqrt',
                    rad: [
                        { kind: 'box', hint: 'a' }, { kind: 'pow', exp: ['2'] },
                        ' + ',
                        { kind: 'box', hint: 'b' }, { kind: 'pow', exp: ['2'] },
                        ' - 2*', { kind: 'box', hint: 'a' }, '*', { kind: 'box', hint: 'b' },
                        '*cos(', { kind: 'box', hint: 'γ' }, ')'
                    ]
                }
            ]
        },
        {
            id: 'law_of_sines',
            category: 'trigonometry',
            actionType: 'editor',
            keywords: ['sinuslar', 'üçbucaq', 'nisbət', 'sines', 'law of sines'],
            az: {
                title: 'Sinuslar teoremi',
                badge: 'a / sin α = b / sin β',
                desc: 'b = (a·sin β) / sin α tərəf tapma kəsr şablonunu redaktora ötürür.'
            },
            en: {
                title: 'Law of Sines',
                badge: 'a / sin α = b / sin β',
                desc: 'Inserts b = (a · sin β) / sin α stacked fraction template into Calculator.'
            },
            tr: { title: "Sinüsler Teoremi", badge: null, desc: "Hesaplayıcıya b = (a · sin β) / sin α kesir şablonunu ekler." },
            ru: { title: "Теорема синусов", badge: null, desc: "Вставляет в Калькулятор шаблон дроби b = (a · sin β) / sin α." },
            de: { title: "Sinusssatz", badge: null, desc: "Fügt die Bruchvorlage b = (a · sin β) / sin α in den Rechner ein." },
            fr: { title: "Théorème des sinus", badge: null, desc: "Insère le modèle de fraction b = (a · sin β) / sin α dans la Calculatrice." },
            it: { title: "Teorema dei seni", badge: null, desc: "Inserisce nella Calcolatrice il modello di frazione b = (a · sin β) / sin α." },
            pl: { title: "Twierdzenie o sinusach", badge: null, desc: "Wstawia do Kalkulatora szablon ułamka b = (a · sin β) / sin α." },
            es: { title: "Teorema de los senos", badge: null, desc: "Inserta la plantilla de fracción b = (a · sin β) / sin α en la Calculadora." },
            formulaHtml: `${frac(`<span class="fh-var">a</span>`, `sin <span class="fh-var">α</span>`)} = ${frac(`<span class="fh-var">b</span>`, `sin <span class="fh-var">β</span>`)} = ${frac(`<span class="fh-var">c</span>`, `sin <span class="fh-var">γ</span>`)}`,
            template: [
                {
                    kind: 'frac',
                    num: [{ kind: 'box', hint: 'a' }, '*sin(', { kind: 'box', hint: 'β' }, ')'],
                    den: ['sin(', { kind: 'box', hint: 'α' }, ')']
                }
            ]
        },

        // ==================== 3. HƏNDƏSƏ / GEOMETRY ====================
        {
            id: 'heron_area',
            category: 'geometry',
            actionType: 'module',
            target: { tab: 'geometry', shape: 'triangle', mode: 'heron' },
            keywords: ['heron', 'üçbucaq', 'sahə', 'yarımperimetr', 'triangle', 'area'],
            az: {
                title: 'Heron sahə düsturu',
                badge: 'Üçbucaq (3 tərəf)',
                desc: 'Həndəsə modulunda Üçbucaq → Heron hesablamasını birbaşa açır.'
            },
            en: {
                title: "Heron's Area Formula",
                badge: 'Triangle (3 sides)',
                desc: 'Opens Geometry → Triangle (Heron mode) to compute area and 2D diagram.'
            },
            tr: { title: "Heron Alan Formülü", badge: null, desc: "Alanı ve 2B çizimi hesaplamak için Geometri → Üçgen (Heron modu) bölümünü açar." },
            ru: { title: "Формула Герона", badge: null, desc: "Открывает Геометрию → Треугольник (режим Герона) для вычисления площади и 2D-схемы." },
            de: { title: "Heronsche Flächenformel", badge: null, desc: "Öffnet Geometrie → Dreieck (Heron-Modus), um Fläche und 2D-Zeichnung zu berechnen." },
            fr: { title: "Formule de Héron pour l'aire", badge: null, desc: "Ouvre Géométrie → Triangle (mode Héron) pour calculer l'aire et le schéma 2D." },
            it: { title: "Formula di Erone per l'area", badge: null, desc: "Apre Geometria → Triangolo (modalità Erone) per calcolare l'area e il disegno 2D." },
            pl: { title: "Wzór Herona na pole trójkąta", badge: null, desc: "Otwiera Geometrię → Trójkąt (tryb Herona), aby obliczyć pole i rysunek 2D." },
            es: { title: "Fórmula de Herón para el área", badge: null, desc: "Abre Geometría → Triángulo (modo Herón) para calcular el área y el diagrama 2D." },
            formulaHtml: `<span class="fh-var">S</span> = ${sqrtHtml(`<span class="fh-var">p</span>(<span class="fh-var">p</span>−<span class="fh-var">a</span>)(<span class="fh-var">p</span>−<span class="fh-var">b</span>)(<span class="fh-var">p</span>−<span class="fh-var">c</span>)`)}, &nbsp; <span class="fh-var">p</span> = ${frac(`<span class="fh-var">a</span>+<span class="fh-var">b</span>+<span class="fh-var">c</span>`, `2`)}`
        },
        {
            id: 'circle_area_circ',
            category: 'geometry',
            actionType: 'module',
            target: { tab: 'geometry', shape: 'circle', mode: 'r' },
            keywords: ['dairə', 'çevrə', 'sahə', 'radius', 'circle', 'circumference', 'area'],
            az: {
                title: 'Dairənin sahəsi və çevrəsi',
                badge: 'Dairə (S, C)',
                desc: 'Həndəsə modulunda Dairə bölməsini və 2D çertyoju açır.'
            },
            en: {
                title: 'Circle Area & Circumference',
                badge: 'Circle (S, C)',
                desc: 'Opens Geometry → Circle to calculate area, circumference, and 2D diagram.'
            },
            tr: { title: "Dairenin Alanı ve Çevresi", badge: null, desc: "Alanı, çevreyi ve 2B çizimi hesaplamak için Geometri → Daire bölümünü açar." },
            ru: { title: "Площадь и длина окружности", badge: null, desc: "Открывает Геометрию → Окружность для вычисления площади, длины окружности и 2D-схемы." },
            de: { title: "Kreisfläche und -umfang", badge: null, desc: "Öffnet Geometrie → Kreis, um Fläche, Umfang und 2D-Zeichnung zu berechnen." },
            fr: { title: "Aire et circonférence du cercle", badge: null, desc: "Ouvre Géométrie → Cercle pour calculer l'aire, la circonférence et le schéma 2D." },
            it: { title: "Area e circonferenza del cerchio", badge: null, desc: "Apre Geometria → Cerchio per calcolare area, circonferenza e disegno 2D." },
            pl: { title: "Pole i obwód koła", badge: null, desc: "Otwiera Geometrię → Koło, aby obliczyć pole, obwód i rysunek 2D." },
            es: { title: "Área y circunferencia del círculo", badge: null, desc: "Abre Geometría → Círculo para calcular el área, la circunferencia y el diagrama 2D." },
            formulaHtml: `<span class="fh-var">S</span> = π<span class="fh-var">r</span><sup>2</sup>, &nbsp; <span class="fh-var">C</span> = 2π<span class="fh-var">r</span>`
        },
        {
            id: 'cylinder_volume_area',
            category: 'geometry',
            actionType: 'module',
            target: { tab: 'geometry', shape: 'cylinder', mode: 'rh' },
            keywords: ['silindr', 'həcm', 'səth', 'fəza', 'cylinder', 'volume', 'surface'],
            az: {
                title: 'Silindrin həcmi və səth sahəsi',
                badge: 'Silindr (V, S)',
                desc: 'Həndəsə modulunda Silindr (r, h) hesablayıcısını açır.'
            },
            en: {
                title: 'Cylinder Volume & Surface Area',
                badge: 'Cylinder (V, S)',
                desc: 'Opens Geometry → Cylinder (radius & height) solver and 3D wireframe.'
            },
            tr: { title: "Silindirin Hacmi ve Yüzey Alanı", badge: null, desc: "Geometri → Silindir (r, h) hesaplayıcısını ve 3B tel kafes görünümünü açar." },
            ru: { title: "Объём и площадь поверхности цилиндра", badge: null, desc: "Открывает Геометрию → Цилиндр (радиус и высота) и 3D-каркасное представление." },
            de: { title: "Zylindervolumen und -oberfläche", badge: null, desc: "Öffnet Geometrie → Zylinder (Radius & Höhe) und die 3D-Drahtmodellansicht." },
            fr: { title: "Volume et aire de surface du cylindre", badge: null, desc: "Ouvre Géométrie → Cylindre (rayon et hauteur) et le modèle filaire 3D." },
            it: { title: "Volume e area superficiale del cilindro", badge: null, desc: "Apre Geometria → Cilindro (raggio e altezza) e la vista a filo 3D." },
            pl: { title: "Objętość i pole powierzchni walca", badge: null, desc: "Otwiera Geometrię → Walec (promień i wysokość) oraz widok szkieletowy 3D." },
            es: { title: "Volumen y área de superficie del cilindro", badge: null, desc: "Abre Geometría → Cilindro (radio y altura) y la vista de alambre 3D." },
            formulaHtml: `<span class="fh-var">V</span> = π<span class="fh-var">r</span><sup>2</sup><span class="fh-var">h</span>, &nbsp; <span class="fh-var">S</span><sub>tam</sub> = 2π<span class="fh-var">r</span>(<span class="fh-var">r</span> + <span class="fh-var">h</span>)`
        },
        {
            id: 'cone_volume_area',
            category: 'geometry',
            actionType: 'module',
            target: { tab: 'geometry', shape: 'cone', mode: 'rh' },
            keywords: ['konus', 'həcm', 'səth', 'doğuran', 'cone', 'volume', 'surface'],
            az: {
                title: 'Konusun həcmi və səth sahəsi',
                badge: 'Konus (V, S)',
                desc: 'Həndəsə modulunda Konus (r, h) hesablayıcısını birbaşa açır.'
            },
            en: {
                title: 'Cone Volume & Surface Area',
                badge: 'Cone (V, S)',
                desc: 'Opens Geometry → Cone (radius & height) solver directly.'
            },
            tr: { title: "Koninin Hacmi ve Yüzey Alanı", badge: null, desc: "Geometri → Koni (r, h) hesaplayıcısını doğrudan açar." },
            ru: { title: "Объём и площадь поверхности конуса", badge: null, desc: "Сразу открывает Геометрию → Конус (радиус и высота)." },
            de: { title: "Kegelvolumen und -oberfläche", badge: null, desc: "Öffnet direkt Geometrie → Kegel (Radius & Höhe)." },
            fr: { title: "Volume et aire de surface du cône", badge: null, desc: "Ouvre directement Géométrie → Cône (rayon et hauteur)." },
            it: { title: "Volume e area superficiale del cono", badge: null, desc: "Apre direttamente Geometria → Cono (raggio e altezza)." },
            pl: { title: "Objętość i pole powierzchni stożka", badge: null, desc: "Bezpośrednio otwiera Geometrię → Stożek (promień i wysokość)." },
            es: { title: "Volumen y área de superficie del cono", badge: null, desc: "Abre directamente Geometría → Cono (radio y altura)." },
            formulaHtml: `<span class="fh-var">V</span> = ${frac(`1`, `3`)}π<span class="fh-var">r</span><sup>2</sup><span class="fh-var">h</span>, &nbsp; <span class="fh-var">S</span><sub>tam</sub> = π<span class="fh-var">r</span>(<span class="fh-var">r</span> + <span class="fh-var">l</span>)`
        },
        {
            id: 'sphere_volume_area',
            category: 'geometry',
            actionType: 'module',
            target: { tab: 'geometry', shape: 'sphere', mode: 'r' },
            keywords: ['kürə', 'həcm', 'səth', 'sfera', 'sphere', 'volume', 'surface'],
            az: {
                title: 'Kürənin həcmi və səth sahəsi',
                badge: 'Kürə (V, S)',
                desc: 'Həndəsə modulunda Kürə (r) hesablayıcısını açır.'
            },
            en: {
                title: 'Sphere Volume & Surface Area',
                badge: 'Sphere (V, S)',
                desc: 'Opens Geometry → Sphere (radius) calculator and wireframe view.'
            },
            tr: { title: "Kürenin Hacmi ve Yüzey Alanı", badge: null, desc: "Geometri → Küre (r) hesaplayıcısını ve tel kafes görünümünü açar." },
            ru: { title: "Объём и площадь поверхности шара", badge: null, desc: "Открывает Геометрию → Шар (радиус) и каркасное представление." },
            de: { title: "Kugelvolumen und -oberfläche", badge: null, desc: "Öffnet Geometrie → Kugel (Radius) und die Drahtmodellansicht." },
            fr: { title: "Volume et aire de surface de la sphère", badge: null, desc: "Ouvre Géométrie → Sphère (rayon) et la vue filaire." },
            it: { title: "Volume e area superficiale della sfera", badge: null, desc: "Apre Geometria → Sfera (raggio) e la vista a filo." },
            pl: { title: "Objętość i pole powierzchni kuli", badge: null, desc: "Otwiera Geometrię → Kula (promień) oraz widok szkieletowy." },
            es: { title: "Volumen y área de superficie de la esfera", badge: null, desc: "Abre Geometría → Esfera (radio) y la vista de alambre." },
            formulaHtml: `<span class="fh-var">V</span> = ${frac(`4`, `3`)}π<span class="fh-var">r</span><sup>3</sup>, &nbsp; <span class="fh-var">S</span> = 4π<span class="fh-var">r</span><sup>2</sup>`
        },

        // ==================== 4. ANALİZ / CALCULUS ====================
        {
            id: 'power_derivative',
            category: 'calculus',
            actionType: 'editor',
            keywords: ['törəmə', 'qüvvət', 'diferensial', 'derivative', 'power rule', 'dx'],
            az: {
                title: 'Qüvvət funksiyasının törəməsi',
                badge: '(a·xⁿ)′ = a·n·xⁿ⁻¹',
                desc: 'Əmsal, üst və nöqtə (a, n, x) yuvaları ilə törəmə qiymətini hesablayır.'
            },
            en: {
                title: 'Power Derivative Rule',
                badge: '(a·xⁿ)′ = a·n·xⁿ⁻¹',
                desc: 'Inserts a·n·x^(n−1) derivative evaluator template with editable slots.'
            },
            tr: { title: "Kuvvet Türevi Kuralı", badge: null, desc: "Düzenlenebilir yuvaları olan a·n·x^(n−1) türev hesaplama şablonunu ekler." },
            ru: { title: "Правило дифференцирования степенной функции", badge: null, desc: "Вставляет шаблон вычисления производной a·n·x^(n−1) с редактируемыми полями." },
            de: { title: "Potenzregel der Ableitung", badge: null, desc: "Fügt eine Vorlage zur Berechnung der Ableitung a·n·x^(n−1) mit bearbeitbaren Feldern ein." },
            fr: { title: "Règle de dérivation d'une puissance", badge: null, desc: "Insère un modèle de calcul de la dérivée a·n·x^(n−1) avec des champs modifiables." },
            it: { title: "Regola di derivazione della potenza", badge: null, desc: "Inserisce un modello di calcolo della derivata a·n·x^(n−1) con campi modificabili." },
            pl: { title: "Reguła różniczkowania funkcji potęgowej", badge: null, desc: "Wstawia szablon obliczania pochodnej a·n·x^(n−1) z edytowalnymi polami." },
            es: { title: "Regla de derivación de una potencia", badge: null, desc: "Inserta una plantilla de cálculo de la derivada a·n·x^(n−1) con campos editables." },
            formulaHtml: `(<span class="fh-var">a</span>·<span class="fh-var">x</span><sup>n</sup>)′ = <span class="fh-var">a</span>·<span class="fh-var">n</span>·<span class="fh-var">x</span><sup>n−1</sup>`,
            template: [
                { kind: 'box', hint: 'a' }, '*', { kind: 'box', hint: 'n' }, '*', { kind: 'box', hint: 'x' },
                { kind: 'pow', exp: [{ kind: 'box', hint: 'n' }, ' - 1'] }
            ]
        },
        {
            id: 'limit_sinx_x',
            category: 'calculus',
            actionType: 'editor',
            keywords: ['limit', 'görkəmli', 'sinx/x', 'triqonometrik limit', 'fundamental limit'],
            az: {
                title: 'Birinci görkəmli limit (sin x / x)',
                badge: 'lim (x→0) = 1',
                desc: 'sin(x)/x kəsr şablonunu redaktora ötürür (RAD rejimində x→0 sınayın).'
            },
            en: {
                title: 'First Fundamental Limit (sin x / x)',
                badge: 'lim (x→0) = 1',
                desc: 'Inserts sin(x)/x fraction template (test near 0 in RAD or graph it).'
            },
            tr: { title: "Birinci Temel Limit (sin x / x)", badge: null, desc: "sin(x)/x kesir şablonunu ekler (RAD modunda 0'a yakın değerleri deneyin veya grafik çizin)." },
            ru: { title: "Первый замечательный предел (sin x / x)", badge: null, desc: "Вставляет шаблон дроби sin(x)/x (проверьте около 0 в режиме RAD или постройте график)." },
            de: { title: "Erster fundamentaler Grenzwert (sin x / x)", badge: null, desc: "Fügt die Bruchvorlage sin(x)/x ein (im RAD-Modus nahe 0 testen oder grafisch darstellen)." },
            fr: { title: "Première limite fondamentale (sin x / x)", badge: null, desc: "Insère le modèle de fraction sin(x)/x (testez près de 0 en mode RAD ou tracez la courbe)." },
            it: { title: "Primo limite fondamentale (sin x / x)", badge: null, desc: "Inserisce il modello di frazione sin(x)/x (prova vicino a 0 in modalità RAD o disegna il grafico)." },
            pl: { title: "Pierwsza granica podstawowa (sin x / x)", badge: null, desc: "Wstawia szablon ułamka sin(x)/x (sprawdź w pobliżu 0 w trybie RAD lub narysuj wykres)." },
            es: { title: "Primer límite fundamental (sin x / x)", badge: null, desc: "Inserta la plantilla de fracción sin(x)/x (prueba cerca de 0 en modo RAD o grafícala)." },
            formulaHtml: `lim<sub>x→0</sub> ${frac(`sin <span class="fh-var">x</span>`, `<span class="fh-var">x</span>`)} = 1`,
            template: [
                {
                    kind: 'frac',
                    num: ['sin(', { kind: 'box', hint: 'x' }, ')'],
                    den: [{ kind: 'box', hint: 'x' }]
                }
            ]
        },
        {
            id: 'limit_euler',
            category: 'calculus',
            actionType: 'editor',
            keywords: ['limit', 'euler', 'görkəmli', 'e', 'sonsuzluq', 'exponential limit'],
            az: {
                title: 'İkinci görkəmli limit ((1 + 1/x)ˣ)',
                badge: 'lim (x→∞) = e',
                desc: '(1 + 1/x)^x şablonunu ötürür (böyük x ədədləri ilə e ≈ 2.71828 alın).'
            },
            en: {
                title: 'Euler Exponential Limit',
                badge: 'lim (x→∞) = e',
                desc: 'Inserts (1 + 1/x)^x template (evaluate at large x to approach e ≈ 2.71828).'
            },
            tr: { title: "Euler Üstel Limiti", badge: null, desc: "(1 + 1/x)^x şablonunu ekler (e ≈ 2.71828 değerine yaklaşmak için büyük x değerlerinde hesaplayın)." },
            ru: { title: "Экспоненциальный предел Эйлера", badge: null, desc: "Вставляет шаблон (1 + 1/x)^x (вычислите при больших x, чтобы приблизиться к e ≈ 2.71828)." },
            de: { title: "Eulerscher Exponentialgrenzwert", badge: null, desc: "Fügt die Vorlage (1 + 1/x)^x ein (bei großem x auswerten, um e ≈ 2.71828 anzunähern)." },
            fr: { title: "Limite exponentielle d'Euler", badge: null, desc: "Insère le modèle (1 + 1/x)^x (évaluez pour de grandes valeurs de x afin d'approcher e ≈ 2.71828)." },
            it: { title: "Limite esponenziale di Eulero", badge: null, desc: "Inserisce il modello (1 + 1/x)^x (calcola per x grandi per avvicinarsi a e ≈ 2.71828)." },
            pl: { title: "Granica wykładnicza Eulera", badge: null, desc: "Wstawia szablon (1 + 1/x)^x (oblicz dla dużych x, aby zbliżyć się do e ≈ 2.71828)." },
            es: { title: "Límite exponencial de Euler", badge: null, desc: "Inserta la plantilla (1 + 1/x)^x (evalúa con x grandes para acercarte a e ≈ 2.71828)." },
            formulaHtml: `lim<sub>x→∞</sub> (1 + ${frac(`1`, `<span class="fh-var">x</span>`)})<sup>x</sup> = <span class="fh-var">e</span>`,
            template: [
                '(1 + ',
                { kind: 'frac', num: ['1'], den: [{ kind: 'box', hint: 'x' }] },
                ')',
                { kind: 'pow', exp: [{ kind: 'box', hint: 'x' }] }
            ]
        },
        {
            id: 'definite_integral_area',
            category: 'calculus',
            actionType: 'editor',
            keywords: ['inteqral', 'müəyyən', 'sahə', 'nyuton-leybnis', 'integral', 'definite', 'area'],
            az: {
                title: 'Müəyyən inteqral sahə qaydası',
                badge: '∫[a,b] c·xⁿ dx',
                desc: 'Nyuton–Leybnis qaydası ilə c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1) şablonunu ötürür.'
            },
            en: {
                title: 'Definite Integral Area Rule',
                badge: '∫[a,b] c·xⁿ dx',
                desc: 'Inserts c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1) definite integral template into Calculator.'
            },
            tr: { title: "Belirli İntegral Alan Kuralı", badge: null, desc: "Hesaplayıcıya c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1) belirli integral şablonunu ekler." },
            ru: { title: "Правило вычисления площади через определённый интеграл", badge: null, desc: "Вставляет в Калькулятор шаблон определённого интеграла c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1)." },
            de: { title: "Flächenregel des bestimmten Integrals", badge: null, desc: "Fügt die Vorlage für das bestimmte Integral c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1) in den Rechner ein." },
            fr: { title: "Règle de l'aire par intégrale définie", badge: null, desc: "Insère le modèle d'intégrale définie c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1) dans la Calculatrice." },
            it: { title: "Regola dell'area con integrale definito", badge: null, desc: "Inserisce nella Calcolatrice il modello di integrale definito c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1)." },
            pl: { title: "Reguła pola przy użyciu całki oznaczonej", badge: null, desc: "Wstawia do Kalkulatora szablon całki oznaczonej c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1)." },
            es: { title: "Regla del área mediante integral definida", badge: null, desc: "Inserta la plantilla de integral definida c·(bⁿ⁺¹ − aⁿ⁺¹)/(n+1) en la Calculadora." },
            formulaHtml: `∫<sub>a</sub><sup>b</sup> <span class="fh-var">c</span>·<span class="fh-var">x</span><sup>n</sup> dx = <span class="fh-var">c</span> · ${frac(`<span class="fh-var">b</span><sup>n+1</sup> − <span class="fh-var">a</span><sup>n+1</sup>`, `<span class="fh-var">n</span> + 1`)}`,
            template: [
                { kind: 'box', hint: 'c' },
                '*',
                {
                    kind: 'frac',
                    num: [
                        { kind: 'box', hint: 'b' }, { kind: 'pow', exp: [{ kind: 'box', hint: 'n' }, ' + 1'] },
                        ' - ',
                        { kind: 'box', hint: 'a' }, { kind: 'pow', exp: [{ kind: 'box', hint: 'n' }, ' + 1'] }
                    ],
                    den: [{ kind: 'box', hint: 'n' }, ' + 1']
                }
            ]
        }
    ];

    let state = {
        category: 'all',
        query: '',
        container: null
    };

    function getLang(explicitLang) {
        if (LANGS.indexOf(explicitLang) !== -1) return explicitLang;
        if (typeof window !== 'undefined' && window.I18n && typeof window.I18n.getLanguage === 'function') {
            const l = window.I18n.getLanguage();
            if (LANGS.indexOf(l) !== -1) return l;
        }
        return 'en';
    }

    function getFormulas(category = 'all', query = '', lang = null) {
        const activeLang = getLang(lang);
        const cat = category || 'all';
        const q = String(query || '').trim().toLowerCase();

        return FORMULAS.filter(item => {
            if (cat !== 'all' && item.category !== cat) return false;
            if (!q) return true;
            const loc = item[activeLang] || item.en || item.az;
            const haystack = [
                loc.title,
                loc.badge || item.en.badge,
                loc.desc,
                ...LANGS.map(l => item[l] ? [item[l].title, item[l].desc].join(' ') : ''),
                ...(item.keywords || [])
            ].join(' ').toLowerCase();
            return haystack.includes(q);
        });
    }

    function applyFormula(formulaId) {
        const formula = FORMULAS.find(f => f.id === formulaId);
        if (!formula) return false;

        if (typeof window !== 'undefined' && typeof window.triggerHaptic === 'function') {
            window.triggerHaptic();
        }

        if (formula.actionType === 'editor' && Array.isArray(formula.template)) {
            if (typeof window !== 'undefined' && typeof window.activateTab === 'function') {
                window.activateTab('calculator');
            }
            if (typeof window !== 'undefined' && window.calcState) {
                window.calcState.justCalculated = false;
                window.calcState.stepsRevealed = false;
            }
            if (typeof window !== 'undefined' && window.VisualMathEditor && typeof window.VisualMathEditor.loadTemplate === 'function') {
                window.VisualMathEditor.loadTemplate(formula.template);
            }
            return true;
        }

        if (formula.actionType === 'module' && formula.target) {
            if (typeof window !== 'undefined' && typeof window.navigateToModule === 'function') {
                window.navigateToModule(formula.target.tab, formula.target.subtab);
            }
            if (formula.target.tab === 'geometry' && formula.target.shape && typeof document !== 'undefined') {
                const shapeSel = document.getElementById('shapeSelect');
                if (shapeSel) {
                    shapeSel.value = formula.target.shape;
                    if (typeof window.onShapeSelect === 'function') {
                        window.onShapeSelect(false);
                    }
                    if (formula.target.mode) {
                        const modeSel = document.getElementById('inputModeSelect');
                        if (modeSel) {
                            modeSel.value = formula.target.mode;
                            if (typeof window.onInputModeChange === 'function') {
                                window.onInputModeChange();
                            }
                        }
                    }
                }
            }
            return true;
        }

        return false;
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function renderGrid(gridEl) {
        if (!gridEl) return;
        const lang = getLang();
        const items = getFormulas(state.category, state.query, lang);

        if (items.length === 0) {
            const rawQ = String(state.query || '').trim();
            const qSuffix = rawQ ? ` <span class="formula-empty-query">(${escapeHtml(rawQ)})</span>` : '';
            const emptyMsg = escapeHtml(uiText(lang, 'empty'));
            gridEl.innerHTML = `<div class="formula-empty-state">${emptyMsg}${qSuffix}</div>`;
            return;
        }

        const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c[lang] || c.en || c.az]));
        const editorLabel = (typeof window !== 'undefined' && window.I18n && typeof window.I18n.t === 'function')
            ? window.I18n.t('formulaInsertToCalculator', uiText(lang, 'insert'))
            : uiText(lang, 'insert');
        const moduleLabel = uiText(lang, 'module');

        const svgInputIcon = '<svg class="app-svg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>';
        const svgModuleIcon = '<svg class="app-svg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>';

        gridEl.innerHTML = items.map(item => {
            const loc = item[lang] || item.en || item.az;
            const btnText = item.actionType === 'editor' ? editorLabel : moduleLabel;
            const btnIconSvg = item.actionType === 'editor' ? svgInputIcon : svgModuleIcon;
            const btnClass = item.actionType === 'editor' ? 'formula-action-btn is-editor' : 'formula-action-btn is-module';

            return `
                <article class="formula-card" data-formula-id="${escapeHtml(item.id)}" data-category="${escapeHtml(item.category)}">
                    <div class="formula-card-top">
                        <span class="formula-cat-pill">${escapeHtml(catMap[item.category] || item.category)}</span>
                        <span class="formula-badge-pill">${escapeHtml(loc.badge || item.en.badge)}</span>
                    </div>
                    <h3 class="formula-card-title">${escapeHtml(loc.title)}</h3>
                    <div class="formula-math-box">${item.formulaHtml}</div>
                    <p class="formula-card-desc">${escapeHtml(loc.desc)}</p>
                    <button type="button" class="${escapeHtml(btnClass)}" data-apply-formula="${escapeHtml(item.id)}">
                        ${btnIconSvg}
                        <span>${escapeHtml(btnText)}</span>
                    </button>
                </article>
            `;
        }).join('');
    }

    function renderChips(chipsEl) {
        if (!chipsEl) return;
        const lang = getLang();
        chipsEl.innerHTML = CATEGORIES.map(cat => `
            <button type="button" class="formula-cat-chip${state.category === cat.id ? ' active' : ''}" data-formula-cat="${escapeHtml(cat.id)}">
                ${escapeHtml(cat[lang] || cat.en || cat.az)}
            </button>
        `).join('');
    }

    function render() {
        const chipsEl = typeof document !== 'undefined' ? document.getElementById('formulaCategoryChips') : null;
        const gridEl = typeof document !== 'undefined' ? document.getElementById('formulaCardsGrid') : null;
        if (chipsEl) renderChips(chipsEl);
        if (gridEl) renderGrid(gridEl);
    }

    function init() {
        if (typeof document === 'undefined') return;
        const searchInput = document.getElementById('formulaSearchInput');
        const chipsEl = document.getElementById('formulaCategoryChips');
        const gridEl = document.getElementById('formulaCardsGrid');

        if (searchInput && !searchInput.dataset.fhBound) {
            searchInput.dataset.fhBound = '1';
            searchInput.addEventListener('input', () => {
                state.query = searchInput.value || '';
                renderGrid(gridEl);
            });
        }

        if (chipsEl && !chipsEl.dataset.fhBound) {
            chipsEl.dataset.fhBound = '1';
            chipsEl.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-formula-cat]');
                if (!btn) return;
                state.category = btn.dataset.formulaCat || 'all';
                if (typeof window.triggerHaptic === 'function') window.triggerHaptic();
                render();
            });
        }

        if (gridEl && !gridEl.dataset.fhBound) {
            gridEl.dataset.fhBound = '1';
            gridEl.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-apply-formula]');
                if (!btn) return;
                applyFormula(btn.dataset.applyFormula);
            });
        }

        render();
    }

    return {
        LANGS,
        CATEGORIES,
        FORMULAS,
        UI_TEXT,
        getFormulas,
        applyFormula,
        escapeHtml,
        init,
        render
    };
}));
