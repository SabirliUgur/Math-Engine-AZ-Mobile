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

    const CATEGORIES = [
        { id: 'all', az: 'Hamısı', en: 'All' },
        { id: 'algebra', az: 'Cəbr', en: 'Algebra' },
        { id: 'trigonometry', az: 'Triqonometriya', en: 'Trigonometry' },
        { id: 'geometry', az: 'Həndəsə', en: 'Geometry' },
        { id: 'calculus', az: 'Analiz', en: 'Calculus' }
    ];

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
        if (explicitLang === 'az' || explicitLang === 'en') return explicitLang;
        if (typeof window !== 'undefined' && window.I18n && typeof window.I18n.getLanguage === 'function') {
            return window.I18n.getLanguage();
        }
        return 'az';
    }

    function getFormulas(category = 'all', query = '', lang = null) {
        const activeLang = getLang(lang);
        const cat = category || 'all';
        const q = String(query || '').trim().toLowerCase();

        return FORMULAS.filter(item => {
            if (cat !== 'all' && item.category !== cat) return false;
            if (!q) return true;
            const loc = item[activeLang] || item.az;
            const haystack = [
                loc.title,
                loc.badge,
                loc.desc,
                item.az.title,
                item.en.title,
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
        const isEn = lang === 'en';
        const items = getFormulas(state.category, state.query, lang);

        if (items.length === 0) {
            const rawQ = String(state.query || '').trim();
            const qSuffix = rawQ ? ` <span class="formula-empty-query">(${escapeHtml(rawQ)})</span>` : '';
            const emptyMsg = escapeHtml(isEn ? 'No formulas match your search.' : 'Axtarışa uyğun düstur tapılmadı.');
            gridEl.innerHTML = `<div class="formula-empty-state">${emptyMsg}${qSuffix}</div>`;
            return;
        }

        const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, isEn ? c.en : c.az]));
        const editorLabel = (typeof window !== 'undefined' && window.I18n && typeof window.I18n.t === 'function')
            ? window.I18n.t('formulaInsertToCalculator', isEn ? 'Insert to Calculator' : 'Kalkulyatora Ötür')
            : (isEn ? 'Insert to Calculator' : 'Kalkulyatora Ötür');
        const moduleLabel = isEn ? 'Open Module' : 'Modula Keç';

        const svgInputIcon = '<svg class="app-svg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>';
        const svgModuleIcon = '<svg class="app-svg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>';

        gridEl.innerHTML = items.map(item => {
            const loc = item[lang] || item.az;
            const btnText = item.actionType === 'editor' ? editorLabel : moduleLabel;
            const btnIconSvg = item.actionType === 'editor' ? svgInputIcon : svgModuleIcon;
            const btnClass = item.actionType === 'editor' ? 'formula-action-btn is-editor' : 'formula-action-btn is-module';

            return `
                <article class="formula-card" data-formula-id="${escapeHtml(item.id)}" data-category="${escapeHtml(item.category)}">
                    <div class="formula-card-top">
                        <span class="formula-cat-pill">${escapeHtml(catMap[item.category] || item.category)}</span>
                        <span class="formula-badge-pill">${escapeHtml(loc.badge)}</span>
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
        const isEn = lang === 'en';
        chipsEl.innerHTML = CATEGORIES.map(cat => `
            <button type="button" class="formula-cat-chip${state.category === cat.id ? ' active' : ''}" data-formula-cat="${escapeHtml(cat.id)}">
                ${escapeHtml(isEn ? cat.en : cat.az)}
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
        CATEGORIES,
        FORMULAS,
        getFormulas,
        applyFormula,
        escapeHtml,
        init,
        render
    };
}));
