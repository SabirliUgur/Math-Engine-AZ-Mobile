/**
 * GuideBot 3.0 (Mobile v1.7.0) — 100% Offline Conversational Math Assistant,
 * Persistent Chat History, Edge-Handle / Floating Circle Switcher, Place-Value Breakdown,
 * Function vs. Equation Classifier, Azerbaijani Keyboard Normalizer & Socratic Diagnostics.
 * Zero external AI APIs or network calls. Deterministic AZ & EN support.
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define(['./math-core', './formula-hub', './math-editor', './step-solver', './i18n'], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory(
            require('./math-core'),
            require('./formula-hub'),
            require('./math-editor'),
            require('./step-solver'),
            require('./i18n')
        );
    } else {
        root.GuideBot = factory(
            root.MathCore,
            root.FormulaHub,
            root.VisualMathEditor,
            root.StepSolver,
            root.I18n
        );
    }
}(typeof self !== 'undefined' ? self : this, function (depMathCore, depFormulaHub, depVisualMathEditor, depStepSolver, depI18n) {
    'use strict';
    function getUiStrings() {
        if (typeof window !== 'undefined' && window.UIStrings) return window.UIStrings;
        if (typeof UIStrings !== 'undefined' && UIStrings) return UIStrings;
        if (typeof require === 'function') {
            try { return require('./ui-strings'); } catch (e) { return null; }
        }
        return null;
    }

    /** Nine-language lookup with the lang -> en -> az -> key fallback chain. */
    function ui(key, en, az, explicitLang) {
        const strings = getUiStrings();
        return strings && typeof strings.t === 'function'
            ? strings.t(key, en, explicitLang, az)
            : ((explicitLang || getActiveLang()) === 'az' ? az : en);
    }


    function getMathCore() {
        return depMathCore || (typeof window !== 'undefined' ? window.MathCore : null);
    }
    function getFormulaHub() {
        return depFormulaHub || (typeof window !== 'undefined' ? window.FormulaHub : null);
    }
    function getEditor() {
        return depVisualMathEditor || (typeof window !== 'undefined' ? window.VisualMathEditor : null);
    }
    function getStepSolver() {
        return depStepSolver || (typeof window !== 'undefined' ? window.StepSolver : null);
    }
    function getI18n() {
        return depI18n || (typeof window !== 'undefined' ? window.I18n : null);
    }

    const TOPICS = [
        {
            id: 'fractions',
            tab: 'calculator',
            keywords: ['kəsr', 'qarışıq', 'yuva', 'alt-alta', 'fraction', 'mixed', 'slot', 'navigation'],
            az: {
                title: 'Alt-alta və Qarışıq Kəsrlər',
                formula: '□/□  ·  □ □/□  ·  ← / →',
                desc: 'Elmi rejimdə □/□ düyməsi ilə şaquli kəsr, □ □/□ ilə qarışıq kəsr yaradın. Yuvalar arasında ← və → düymələri ilə keçid edin.'
            },
            en: {
                title: 'Stacked & Mixed Fractions',
                formula: '□/□  ·  □ □/□  ·  ← / →',
                desc: 'Use □/□ for stacked fractions and □ □/□ for mixed numbers. Navigate between slots using the ← and → keys.'
            }
        },
        {
            id: 'radicals',
            tab: 'calculator',
            keywords: ['kök', 'qüvvət', 'radikal', 'sqrt', 'nthroot', 'power', 'exponent', 'radical', 'x^n'],
            az: {
                title: 'Kökaltı İfadələr və ⁿ√□',
                formula: '√(x)  ·  ∛(x)  ·  ⁿ√(x)  ·  xⁿ',
                desc: '√ düyməsini basılı saxlayaraq √, ∛ və ⁿ√□ seçə, xⁿ ilə eksponent yuvası yarada bilərsiniz.'
            },
            en: {
                title: 'Radicals, N-th Root & Exponents',
                formula: '√(x)  ·  ∛(x)  ·  ⁿ√(x)  ·  xⁿ',
                desc: 'Hold √ to pick √, ∛, or ⁿ√□, and use xⁿ for exponent slots. DEL atomically removes prefixes.'
            }
        },
        {
            id: 'polygons',
            tab: 'geometry',
            shape: 'square',
            keywords: ['çoxbucaqlı', 'dairə', 'kvadrat', 'düzbucaqlı', 'sahə', 'perimetr', 'polygon', 'circle', 'square', 'rectangle', 'area', 'perimeter'],
            az: {
                title: 'Müstəvi Fiqurları (Kvadrat, Dairə, Çoxbucaqlı)',
                formula: 'P_kv = 4a  ·  S_kv = a²  ·  S_n = (n·a²) / (4·tan(π/n))',
                desc: 'Həndəsə bölməsində kvadrat, dairə, düzbucaqlı, trapesiya və n-bucaqlı seçin. Tərəf və radiusla sahə/perimetr hesablayın.'
            },
            en: {
                title: '2D Plane Shapes (Square, Circle, Polygons)',
                formula: 'P_sq = 4a  ·  S_sq = a²  ·  S_n = (n·a²) / (4·tan(π/n))',
                desc: 'Select Square, Circle, Rectangle, Trapezoid, or Regular Polygons in Geometry to compute area and perimeter with SVG diagrams.'
            }
        },
        {
            id: 'trapezoid',
            tab: 'geometry',
            shape: 'trapezoid',
            keywords: ['trapesiya', 'trapezoid', 'orta xətt', 'əsaslar', 'trapezium', 'midline'],
            az: {
                title: 'Trapesiya və Orta Xətt',
                formula: 'S = ((a + b) / 2) · h  ·  m = (a + b) / 2',
                desc: 'Həndəsə bölməsində Trapesiya seçərək üst əsas a, alt əsas b və hündürlük h ilə sahəni, orta xətti və 2D diaqramı görün.'
            },
            en: {
                title: 'Trapezoid & Midline',
                formula: 'S = ((a + b) / 2) · h  ·  m = (a + b) / 2',
                desc: 'Select Trapezoid in Geometry to compute area, midline, and render its 2D diagram from bases a, b and height h.'
            }
        },
        {
            id: 'solids',
            tab: 'geometry',
            keywords: ['konus', 'kub', 'silindr', 'piramida', 'kəsik', 'kürə', 'paralelepiped', 'həcm', 'cone', 'cube', 'cylinder', 'pyramid', 'frustum', 'sphere', 'volume'],
            az: {
                title: '3D Fəza Fiqurları (Konus, Silindr, Piramida)',
                formula: 'V_konus = (1/3)πr²h  ·  V_kəsik = (1/3)πh(R²+Rr+r²)',
                desc: 'Kub, paralelepiped, silindr, konus, piramida, kəsik konus və kürə üçün həcm, yan/tam səth sahəsi və wireframe SVG çertyoj.'
            },
            en: {
                title: '3D Solid Geometry (Cone, Cylinder, Pyramid)',
                formula: 'V_cone = (1/3)πr²h  ·  V_frustum = (1/3)πh(R²+Rr+r²)',
                desc: 'Compute volume, lateral/total surface area, and view wireframe 2D SVG diagrams for Cube, Cuboid, Cylinder, Cone, Pyramid, Frustum, and Sphere.'
            }
        },
        {
            id: 'triangles',
            tab: 'geometry',
            keywords: ['üçbucaq', 'pifaqor', 'heron', 'katet', 'hipotenuz', 'triangle', 'pythagoras', 'hypotenuse'],
            az: {
                title: 'Üçbucaq və Pifaqor Teoremi',
                formula: 'a² + b² = c²  ·  S = √(s(s−a)(s−b)(s−c))',
                desc: 'Həndəsə bölməsində Üçbucaq seçərək əsas/hündürlük, Heron və düzbucaqlı üçbucaq hesablamalarını aparın.'
            },
            en: {
                title: 'Triangles & Pythagorean Theorem',
                formula: 'a² + b² = c²  ·  S = √(s(s−a)(s−b)(s−c))',
                desc: 'Select Triangle in Geometry to solve base-height, Heron, and right triangle legs, hypotenuse, and angles.'
            }
        },
        {
            id: 'coordinate',
            tab: 'graphing',
            subtab: 'coordinate',
            keywords: ['koordinat', 'məsafə', 'orta nöqtə', 'bucaq əmsalı', 'düz xətt', 'coordinate', 'distance', 'midpoint', 'slope'],
            az: {
                title: 'Koordinatlar Metodu',
                formula: '|AB| = √((x₂−x₁)² + (y₂−y₁)²)  ·  y = kx + b',
                desc: 'Qrafik bölməsində iki A(x₁,y₁) və B(x₂,y₂) nöqtəsi arasındakı məsafəni, orta nöqtə M-i, bucaq əmsalı k-nı və düz xətt tənliyini hesablayır.'
            },
            en: {
                title: 'Coordinate Method',
                formula: '|AB| = √((x₂−x₁)² + (y₂−y₁)²)  ·  y = kx + b',
                desc: 'Finds the distance |AB|, midpoint M, slope k, and line equation between two points A(x₁,y₁) and B(x₂,y₂) inside Graphing.'
            }
        },
        {
            id: 'vectors',
            tab: 'graphing',
            subtab: 'vector',
            keywords: ['vektor', 'skalyar', 'hasil', 'bucaq', 'vector', 'dot', 'magnitude', 'angle'],
            az: {
                title: 'Müstəvi Vektorları',
                formula: 'u·v = x₁x₂ + y₁y₂  ·  cos(θ) = (u·v)/(|u|·|v|)',
                desc: 'Qrafik bölməsində u və v vektorlarının cəmini, fərqini, modullarını, skalyar hasilini və aralarındakı θ bucağını ox uclu SVG diaqramla göstərir.'
            },
            en: {
                title: '2D Plane Vectors',
                formula: 'u·v = x₁x₂ + y₁y₂  ·  cos(θ) = (u·v)/(|u|·|v|)',
                desc: 'Calculates vector sum, difference, magnitudes, dot product, and angle θ with an arrowed 2D vector diagram inside Graphing.'
            }
        },
        {
            id: 'quadratic',
            tab: 'algebra',
            subtab: 'quadratic',
            keywords: ['kvadrat tənlik', 'diskriminant', 'kök', 'tənlik', 'quadratic', 'discriminant', 'roots', 'vieta'],
            az: {
                title: 'Kvadrat Tənlik və Diskriminant',
                formula: 'D = b² − 4ac  ·  x = (−b ± √D) / (2a)',
                desc: 'ax² + bx + c = 0 tənliyinin diskriminantını, həqiqi/kompleks köklərini və Viyet teoremi cəm/hasilini hesablayır.'
            },
            en: {
                title: 'Quadratic Equation & Discriminant',
                formula: 'D = b² − 4ac  ·  x = (−b ± √D) / (2a)',
                desc: 'Solves ax² + bx + c = 0 with discriminant D, real/complex roots, and Vieta sum/product.'
            }
        },
        {
            id: 'complex',
            tab: 'algebra',
            subtab: 'complex',
            keywords: ['kompleks', 'arqan', 'qoşma', 'modul', 'xəyali', 'complex', 'argand', 'conjugate', 'modulus'],
            az: {
                title: 'Kompleks Ədədlər və Arqan Müstəvisi',
                formula: 'z = a + bi  ·  |z| = √(a² + b²)  ·  z̄ = a − bi',
                desc: 'z₁ və z₂ kompleks ədədləri üzərində +, −, ×, ÷ əməlləri, qoşma, modul, arqument və Arqan müstəvisi qrafiki.'
            },
            en: {
                title: 'Complex Numbers & Argand Plane',
                formula: 'z = a + bi  ·  |z| = √(a² + b²)  ·  z̄ = a − bi',
                desc: 'Performs +, −, ×, ÷ on z₁ and z₂ along with conjugates, moduli, arguments, and an interactive Argand diagram.'
            }
        },
        {
            id: 'inequality',
            tab: 'algebra',
            subtab: 'inequality',
            keywords: ['bərabərsizlik', 'interval', 'parabola', 'inequality', 'intervals'],
            az: {
                title: 'Kvadrat və Xətti Bərabərsizliklər',
                formula: 'ax² + bx + c > 0  ⇒  (−∞, x₁) ∪ (x₂, +∞)',
                desc: 'Kvadrat və xətti bərabərsizliklərin dəqiq interval həllini tapır və x-oxu üzərində işıqlandırılmış qrafiklə göstərir.'
            },
            en: {
                title: 'Quadratic & Linear Inequalities',
                formula: 'ax² + bx + c > 0  ⇒  (−∞, x₁) ∪ (x₂, +∞)',
                desc: 'Finds exact interval solutions for quadratic and linear inequalities and highlights them on the x-axis.'
            }
        },
        {
            id: 'gp',
            tab: 'algebra',
            subtab: 'gp',
            keywords: ['həndəsi silsilə', 'silsilə', 'sonsuz', 'vuruq', 'geometric progression', 'sequence', 'infinite sum'],
            az: {
                title: 'Həndəsi Silsilə',
                formula: 'bₙ = b₁·qⁿ⁻¹  ·  Sₙ = b₁(qⁿ−1)/(q−1)  ·  S = b₁/(1−q)',
                desc: 'n-ci həddi, ilk n həddin cəmini və |q| < 1 olduqda sonsuz azalan silsilənin cəmini diskret qrafiklə hesablayır.'
            },
            en: {
                title: 'Geometric Progression',
                formula: 'bₙ = b₁·qⁿ⁻¹  ·  Sₙ = b₁(qⁿ−1)/(q−1)  ·  S = b₁/(1−q)',
                desc: 'Computes the n-th term, partial sum Sₙ, infinite sum when |q| < 1, and plots discrete terms.'
            }
        },
        {
            id: 'derivative',
            tab: 'analysis',
            subtab: 'derivative',
            keywords: ['törəmə', 'diferensial', 'derivative', 'diff', 'dx'],
            az: {
                title: 'Simvolik Törəmə',
                formula: 'd/dx [f(x)] = f′(x)',
                desc: 'Polinom, triqonometrik, loqarifmik və mürəkkəb funksiyaların simvolik törəməsini AST mühərriki ilə tapır.'
            },
            en: {
                title: 'Symbolic Derivative',
                formula: 'd/dx [f(x)] = f′(x)',
                desc: 'Computes symbolic derivatives of polynomials, trigonometric, logarithmic, and composite functions via AST.'
            }
        },
        {
            id: 'integral',
            tab: 'analysis',
            subtab: 'integral',
            keywords: ['inteqral', 'simpson', 'müəyyən', 'integral', 'definite'],
            az: {
                title: 'Müəyyən İnteqral (Simpson Qaydası)',
                formula: '∫[a, b] f(x) dx  (n = 1000)',
                desc: 'Verilmiş [a, b] parçasında funksiyanın müəyyən inteqralını yüksək dəqiqlikli Simpson 1/3 qaydası ilə hesablayır.'
            },
            en: {
                title: 'Definite Integral (Simpson\'s Rule)',
                formula: '∫[a, b] f(x) dx  (n = 1000)',
                desc: 'Evaluates definite integrals over [a, b] using high-precision Simpson\'s 1/3 rule.'
            }
        },
        {
            id: 'limit',
            tab: 'analysis',
            subtab: 'limit',
            keywords: ['limit', 'kəsilmə', 'asimptot', 'sonsuzluq', 'inf', 'discontinuity', 'asymptote', 'infinity'],
            az: {
                title: 'Funksiya Limiti',
                formula: 'lim (x → a) f(x)  ·  x → a⁻ / x → a⁺ / ±∞',
                desc: 'Sol, sağ və ikitərəfli limitləri hesablayır, aradan qaldırıla bilən və sıçrayışlı kəsilmələri aşkarlayıb qrafikdə (a, L) nöqtəsini işarələyir.'
            },
            en: {
                title: 'Function Limits',
                formula: 'lim (x → a) f(x)  ·  x → a⁻ / x → a⁺ / ±∞',
                desc: 'Computes left, right, and two-sided limits, detects removable/jump discontinuities, and marks (a, L) on the plot.'
            }
        },
        {
            id: 'graph',
            tab: 'graphing',
            subtab: 'functions',
            keywords: ['qrafik', 'funksiyalar', 'ikiqat', 'kəsişmə', 'parametr', 'slayder', 'crosshair', 'graph', 'plot', 'functions', 'slider', 'intersection'],
            az: {
                title: 'Çoxfunksiyalı Qrafik Mühərriki',
                formula: 'f₁(x), f₂(x), ...  ·  y = k·x  ·  f = g',
                desc: 'Qrafik bölməsində f₁(x), f₂(x), ... funksiyalarını əlavə edin, k kimi parametrləri 60fps slayderlərlə tənzimləyin və POI nöqtələrinə yapışın.'
            },
            en: {
                title: 'Multi-Function Graphing Hub',
                formula: 'f₁(x), f₂(x), ...  ·  y = k·x  ·  f = g',
                desc: 'Plot dynamic curves f₁(x), f₂(x), ... with 60fps parameter sliders and 24px snap-to-point POIs.'
            }
        },
        {
            id: 'statistics',
            tab: 'statistics',
            subtab: 'stats',
            keywords: ['statistika', 'orta', 'median', 'moda', 'dispersiya', 'standart', 'qrafik', 'statistics', 'mean', 'variance', 'bar chart'],
            az: {
                title: 'Statistika və Paylanma Sütun Qrafiki',
                formula: 'x̄ = Σxᵢ / n  ·  σ = √(Σ(xᵢ − x̄)² / n)',
                desc: 'Ədədi orta, median, moda, dispersiya və standart kənarlaşmanı hesablayır; sağ paneldə orta xətli (Orta: x̄) sütun qrafiki çəkir.'
            },
            en: {
                title: 'Statistics & Mean Bar Chart',
                formula: 'x̄ = Σxᵢ / n  ·  σ = √(Σ(xᵢ − x̄)² / n)',
                desc: 'Computes mean, median, mode, variance, and std deviation, rendering a responsive bar chart with a dashed Mean indicator line.'
            }
        },
        {
            id: 'numbertheory',
            tab: 'statistics',
            subtab: 'numbertheory',
            keywords: ['əbob', 'əkob', 'sadə', 'vuruq', 'permutasiya', 'aranjeman', 'kombinezon', 'gcd', 'lcm', 'prime', 'permutation', 'combination'],
            az: {
                title: 'ƏBOB, ƏKOB və Kombinatorika',
                formula: 'Pₙ = n!  ·  Aₙᵏ = n!/(n−k)!  ·  Cₙᵏ = n!/(k!(n−k)!)',
                desc: 'Çoxlu tam ədədlər üçün ƏBOB/ƏKOB, sadə vuruqlara ayırma, eləcə də Pₙ, Aₙᵏ və Cₙᵏ hesablamaları.'
            },
            en: {
                title: 'GCD, LCM & Combinatorics',
                formula: 'Pₙ = n!  ·  Aₙᵏ = n!/(n−k)!  ·  Cₙᵏ = n!/(k!(n−k)!)',
                desc: 'Computes GCD, LCM, prime factorization, permutations Pₙ, arrangements Aₙᵏ, and combinations Cₙᵏ.'
            }
        },
        {
            id: 'matrix',
            tab: 'statistics',
            subtab: 'matrix',
            keywords: ['matris', 'determinant', 'matrix', 'det'],
            az: {
                title: 'Matris Əməliyyatları (2×2 & 3×3)',
                formula: 'A + B  ·  A − B  ·  A × B  ·  |A|',
                desc: '2×2 və 3×3 matrislər üzərində toplama, çıxma, vurma və determinant hesablamaları.'
            },
            en: {
                title: 'Matrix Operations (2×2 & 3×3)',
                formula: 'A + B  ·  A − B  ·  A × B  ·  |A|',
                desc: 'Addition, subtraction, multiplication, and determinant calculation for 2×2 and 3×3 matrices.'
            }
        },
        {
            id: 'factorization',
            tab: 'algebra',
            subtab: 'factorization',
            keywords: ['vuruq', 'vuruqlara ayırma', 'vuruqlara ayır', 'çoxhədli', 'müxtəsər vurma', 'ortaq vuruq', 'kvadrat üçhədli', 'qruplaşdırma', 'factor', 'factorize', 'factorization', 'polynomial', 'grouping'],
            az: {
                title: 'Çoxhədlilərin Vuruqlara Ayrılması',
                formula: 'a²−b² = (a−b)(a+b)  ·  a³±b³  ·  ax²+bx+c',
                desc: 'Cəbr bölməsində ortaq vuruğu çıxarma, kvadratlar fərqi, kublar cəmi/fərqi, kvadrat üçhədli və qruplaşdırma üsulları ilə addım-addım vuruqlara ayırın.'
            },
            en: {
                title: 'Polynomial Factorization',
                formula: 'a²−b² = (a−b)(a+b)  ·  a³±b³  ·  ax²+bx+c',
                desc: 'Factor polynomials step-by-step in Algebra using common factor extraction, algebraic identities (a²−b², a³±b³), quadratic trinomials, and grouping.'
            }
        },
        {
            id: 'unitconverter',
            tab: 'converter',
            keywords: ['vahid', 'çevirici', 'vahid çeviricisi', 'ölçü', 'dms', 'radian', 'grad', 'uzunluq', 'sahə', 'həcm', 'kütlə', 'sürət', 'enerji', 'təzyiq', 'unit', 'converter', 'convert', 'length', 'area', 'volume', 'mass', 'speed', 'energy', 'pressure'],
            az: {
                title: 'Elmi Vahid Çeviricisi',
                formula: '180° = π rad = 200 grad  ·  D° M′ S″  ·  SI Vahidlər',
                desc: 'Bucaq (DEG, RAD, GRAD, DMS), Uzunluq, Sahə, Həcm, Kütlə, Sürət, Enerji və Təzyiq vahidləri arasında addım-addım elmi çevirmələr aparın.'
            },
            en: {
                title: 'Scientific Unit Converter',
                formula: '180° = π rad = 200 grad  ·  D° M′ S″  ·  SI Units',
                desc: 'Convert seamlessly with step-by-step ratios across Angle (DEG, RAD, GRAD, DMS), Length, Area, Volume, Mass, Speed, Energy, and Pressure.'
            }
        }
    ];

    const CONTEXT_CHIPS = {
        calculator: ['fractions', 'radicals', 'unitconverter'],
        geometry: ['polygons', 'solids', 'triangles'],
        algebra: ['quadratic', 'factorization', 'complex', 'inequality'],
        analysis: ['limit', 'derivative', 'integral'],
        graphing: ['graph', 'coordinate', 'vectors'],
        statistics: ['statistics', 'numbertheory', 'matrix'],
        converter: ['unitconverter', 'fractions', 'radicals'],
        formulas: ['quadratic', 'factorization', 'limit'],
        settings: ['unitconverter', 'factorization', 'graph']
    };

    const SUPPORTED_LANGS = ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'];

    function getActiveLang(explicitLang) {
        if (typeof explicitLang === 'string' && explicitLang.trim()) {
            const base = explicitLang.trim().toLowerCase().split(/[-_]/)[0];
            if (SUPPORTED_LANGS.indexOf(base) !== -1) return base;
        }
        const i18n = getI18n();
        if (i18n && typeof i18n.getLanguage === 'function') {
            return i18n.getLanguage();
        }
        return 'az';
    }

    function tr(key, azText, enText, explicitLang = null) {
        const l = getActiveLang(explicitLang);
        const i18n = getI18n();
        if (i18n && i18n.TRANSLATIONS && i18n.TRANSLATIONS[l] && i18n.TRANSLATIONS[l][key]) {
            return i18n.TRANSLATIONS[l][key];
        }
        const strings = getUiStrings();
        if (strings && typeof strings.t === 'function') {
            return strings.t(key, enText, l, azText);
        }
        return l === 'az' ? azText : enText;
    }

    function getActiveTabId() {
        if (typeof document === 'undefined') return 'calculator';
        const btn = document.querySelector('.tab-btn.active');
        return (btn && btn.dataset && btn.dataset.tab) ? btn.dataset.tab : 'calculator';
    }

    function getCurrentAngleMode() {
        if (typeof window !== 'undefined' && window.calcState && window.calcState.angleMode) {
            return window.calcState.angleMode;
        }
        if (typeof document !== 'undefined') {
            const btn = document.getElementById('angleModeBtn');
            if (btn && (btn.textContent.trim() === 'RAD' || btn.textContent.trim() === 'DEG')) {
                return btn.textContent.trim();
            }
        }
        return 'DEG';
    }

    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /* =====================================================================
       A. SMART MATH & NATURAL-LANGUAGE NORMALIZER (v1.7.0)
       ===================================================================== */
    function normalizeDecimalCommas(str) {
        return String(str || '').replace(/(^|[^\d,])(\d+),(\d+)(?=[^\d,]|$)/g, '$1$2.$3');
    }

    function toSuperscript(numStr) {
        const map = {
            '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
            '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
            '-': '⁻', '+': '⁺', 'n': 'ⁿ', 'x': 'ˣ'
        };
        return String(numStr || '').split('').map(ch => map[ch] || ch).join('');
    }

    function fromSuperscript(supStr) {
        const map = {
            '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
            '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
            '⁻': '-', '⁺': '+', 'ⁿ': 'n', 'ˣ': 'x'
        };
        return String(supStr || '').split('').map(ch => map[ch] || ch).join('');
    }

    function replaceBalancedCall(input, fnRegex, formatter) {
        let str = String(input || '');
        let out = '';
        let cursor = 0;
        fnRegex.lastIndex = 0;
        let match;
        while ((match = fnRegex.exec(str)) !== null) {
            const matchStart = match.index;
            if (matchStart < cursor) continue;
            const openParenIdx = str.indexOf('(', matchStart);
            if (openParenIdx === -1) continue;
            let depth = 1;
            let i = openParenIdx + 1;
            while (i < str.length && depth > 0) {
                if (str[i] === '(') depth++;
                else if (str[i] === ')') depth--;
                i++;
            }
            if (depth !== 0) continue;
            out += str.slice(cursor, matchStart);
            const inner = str.slice(openParenIdx + 1, i - 1);
            out += formatter(inner, match);
            cursor = i;
            fnRegex.lastIndex = cursor;
        }
        out += str.slice(cursor);
        return out;
    }

    function splitTopLevelComma(str) {
        const parts = [];
        let depth = 0;
        let start = 0;
        for (let i = 0; i < str.length; i++) {
            if (str[i] === '(') depth++;
            else if (str[i] === ')') depth = Math.max(0, depth - 1);
            else if (str[i] === ',' && depth === 0) {
                parts.push(str.slice(start, i));
                start = i + 1;
            }
        }
        parts.push(str.slice(start));
        return parts;
    }

    function formatHumanMath(expr) {
        if (!expr) return '';
        let s = String(expr);

        function hasComplexMathOp(term) {
            if (!term) return false;
            const t = String(term).trim();
            return /[+*\/×÷^]/.test(t) || /(?!^)[-]/.test(t);
        }

        // Convert VisualMathEditor serialized mixed fractions ((W) + ((N)/(D))) -> W N/D
        s = s.replace(
            /\(\s*\(\s*([0-9]+(?:\.[0-9]+)?)\s*\)\s*\+\s*\(\s*\(\s*([0-9]+(?:\.[0-9]+)?)\s*\)\s*\/\s*\(\s*([0-9]+(?:\.[0-9]+)?)\s*\)\s*\)\s*\)/g,
            '$1 $2/$3'
        );

        // Replace internal nthRoot(x, n), sqrt(x), cbrt(x), abs(x) — supports nested parentheses
        s = replaceBalancedCall(s, /\bnth\s*root\s*\(/gi, (inner) => {
            const args = splitTopLevelComma(inner);
            if (args.length < 2) return `nthRoot(${inner})`;
            const cleanRad = formatHumanMath(args[0].trim());
            const cleanN = formatHumanMath(args.slice(1).join(',').trim());
            const radStr = /^[a-zA-Z0-9.π]+$/.test(cleanRad) ? cleanRad : `(${cleanRad})`;
            if (cleanN === '2') return `√${radStr}`;
            if (cleanN === '3') return `∛${radStr}`;
            return `${toSuperscript(cleanN)}√${radStr}`;
        });
        s = replaceBalancedCall(s, /\bsqrt\s*\(/gi, (inner) => {
            const clean = formatHumanMath(inner.trim());
            return /^[a-zA-Z0-9.π]+$/.test(clean) ? `√${clean}` : `√(${clean})`;
        });
        s = replaceBalancedCall(s, /\bcbrt\s*\(/gi, (inner) => {
            const clean = formatHumanMath(inner.trim());
            return /^[a-zA-Z0-9.π]+$/.test(clean) ? `∛${clean}` : `∛(${clean})`;
        });
        s = replaceBalancedCall(s, /\babs\s*\(/gi, (inner) => {
            const clean = formatHumanMath(inner.trim());
            return `|${clean}|`;
        });

        // Clean VisualMathEditor serialized exponent parentheses: ^(2) -> ², ^(n) -> ⁿ
        s = s.replace(/\^\(\s*(-?[0-9]+|[nx])\s*\)/g, (m, exp) => toSuperscript(exp));

        // Repeatedly strip serialized double & redundant fraction parentheses:
        // Preserves parentheses if numerator or denominator has complex operations (*, /, +, -)
        // e.g. "((√3) / (2))" -> "√3 / 2", "((5) / (7 * 5))" -> "5 / (7 * 5)"
        let prev;
        do {
            prev = s;
            // ((A) / (B)) -> A / B or A / (B) or (A) / B
            s = s.replace(/\(\s*\(\s*([^()]+?)\s*\)\s*\/\s*\(\s*([^()]+?)\s*\)\s*\)/g, (m, a, b) => {
                const cleanA = a.trim();
                const cleanB = b.trim();
                const partA = hasComplexMathOp(cleanA) ? `(${cleanA})` : cleanA;
                const partB = hasComplexMathOp(cleanB) ? `(${cleanB})` : cleanB;
                return `${partA} / ${partB}`;
            });
            // (A) / (B) -> A / B or A / (B) or (A) / B
            s = s.replace(/\(\s*([^()]+?)\s*\)\s*\/\s*\(\s*([^()]+?)\s*\)/g, (m, a, b) => {
                const cleanA = a.trim();
                const cleanB = b.trim();
                const partA = hasComplexMathOp(cleanA) ? `(${cleanA})` : cleanA;
                const partB = hasComplexMathOp(cleanB) ? `(${cleanB})` : cleanB;
                return `${partA} / ${partB}`;
            });
            // (A) / B -> A / B
            s = s.replace(/\(\s*([a-zA-Z0-9.√∛|π⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˣ]+)\s*\)\s*\/\s*([a-zA-Z0-9.√∛|π⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˣ]+)/g, '$1 / $2');
            // A / (B) -> A / B (only if B is simple without complex ops)
            s = s.replace(/([a-zA-Z0-9.√∛|π⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˣ]+)\s*\/\s*\(\s*([^()]+?)\s*\)/g, (m, a, b) => {
                const cleanB = b.trim();
                return hasComplexMathOp(cleanB) ? `${a} / (${cleanB})` : `${a} / ${cleanB}`;
            });
            // Strip redundant double parens around function args: sin((30)) -> sin(30)
            s = s.replace(/\b(asin|acos|atan|sin|cos|tan|cot|log10|log|ln|exp)\(\s*\(([^()]+)\)\s*\)/gi, '$1($2)');
            // Standalone numbers in parens: (5) -> 5
            s = s.replace(/(^|[^a-zA-Z0-9_])\(\s*([0-9.]+)\s*\)/g, '$1$2');
            // Double parens ((A)) -> (A)
            s = s.replace(/\(\s*\(([a-zA-Z0-9.√∛|π⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˣ]+)\)\s*\)/g, '($1)');
        } while (s !== prev);

        // Strip outer parentheses if the entire expression is wrapped in (...)
        if (s.startsWith('(') && s.endsWith(')')) {
            let depth = 0;
            let canStrip = true;
            for (let i = 0; i < s.length - 1; i++) {
                if (s[i] === '(') depth++;
                else if (s[i] === ')') depth--;
                if (depth === 0) {
                    canStrip = false;
                    break;
                }
            }
            if (canStrip) {
                s = s.slice(1, -1).trim();
            }
        }

        return s.trim();
    }

    /**
     * Format the expression specifically for the Active Expression ("AKTİV İFADƏ") banner
     * and user-facing chat bubbles so no raw operators/syntax (*, pi, log10, ^(n), ((...))) appear.
     */
    function formatContextBannerExpr(expr) {
        if (!expr) return '';
        let s = formatHumanMath(expr);
        s = s
            .replace(/(^|[^a-zA-Z_])pi(?![a-zA-Z_])/gi, '$1π')
            .replace(/\blog10\s*\(/gi, 'log₁₀(')
            .replace(/\blog2\s*\(/gi, 'log₂(')
            .replace(/\s*\*\s*/g, ' × ')
            .replace(/\^(-?[0-9]+|[nx])\b/g, (m, exp) => toSuperscript(exp))
            .replace(/\s+/g, ' ')
            .trim();
        return s;
    }

    /**
     * Normalize shorthand/uppercase & Azerbaijani-keyboard math queries:
     * - sın30 -> sin(30), cosın60° -> cos(60°), arcsın(0.5) -> asin(0.5), loq100 -> log(100)
     * - SIN(30) -> sin(30), SQRT25 -> sqrt(25), sin30 -> sin(30), cos 60° -> cos(60°)
     * - Strips conversational filler words ("hesabla", "neçə edir", "calculate", "what is")
     */
    function normalizeMathExpression(raw) {
        let s = normalizeDecimalCommas(String(raw || ''))
            .trim()
            .replace(/[?!.]+$/g, '')
            .replace(/\s*=\s*$/g, '')
            .replace(/[×·⋅]/g, '*')
            .replace(/÷/g, '/')
            .replace(/[−–]/g, '-')
            .replace(/π/g, 'pi')
            .replace(/log₁₀/g, 'log10')
            .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)√\s*(\([^()]+\)|[a-zA-Z0-9.]+)/g, (m, deg, rad) => `nthRoot(${rad}, ${fromSuperscript(deg)})`)
            .replace(/∛\s*(\([^()]+\)|[a-zA-Z0-9.]+)/g, 'cbrt($1)')
            .replace(/√\s*(\([^()]+\)|[a-zA-Z0-9.]+)/g, 'sqrt($1)')
            .replace(/([a-zA-Z0-9.)])([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g, (m, base, sup) => `${base}^${fromSuperscript(sup)}`)
            .replace(/²/g, '^2')
            .replace(/³/g, '^3')
            .trim();

        // Normalize 'x' / 'X' multiplication between numbers (e.g. 25x4, 25 x 4, 2(3+4)x5)
        let prevMulX;
        do {
            prevMulX = s;
            s = s.replace(/(\d(?:\.\d+)?|%|!)\s*[xX]\s*(?=\d)/g, '$1*');
        } while (s !== prevMulX);
        if (!/(?:^|[+\-*/^(])x\b|\bx(?:[+\-*/^)]|$)/i.test(s)) {
            do {
                prevMulX = s;
                s = s.replace(/(\))\s*[xX]\s*(?=\d)/g, '$1*');
            } while (s !== prevMulX);
        }

        // Support balanced vertical-bar absolute value expressions like |-5|, |3 - 8|
        let prevAbsStr;
        do {
            prevAbsStr = s;
            s = s.replace(/\|([^|]+)\|/g, 'abs($1)');
        } while (s !== prevAbsStr);

        // Normalize dotless 'ı' / uppercase 'İ' inside alphabetic math function tokens BEFORE word matching
        s = s
            .replace(/(^|[^a-zA-ZəöüçşğIıİ_])(?:arc|ark)\s*s[ıiİI]n/gi, '$1asin')
            .replace(/(^|[^a-zA-ZəöüçşğIıİ_])(?:arc|ark)\s*(?:cos|kos)[ıiİI]?n?/gi, '$1acos')
            .replace(/(^|[^a-zA-ZəöüçşğIıİ_])(?:arc|ark)\s*tan/gi, '$1atan')
            .replace(/(^|[^a-zA-ZəöüçşğIıİ_])cos[ıiİI]n(?:us)?/gi, '$1cos')
            .replace(/(^|[^a-zA-ZəöüçşğIıİ_])kos[ıiİI]n?(?:us)?/gi, '$1cos')
            .replace(/(^|[^a-zA-ZəöüçşğIıİ_])s[ıiİI]n(?:us)?/gi, '$1sin')
            .replace(/(^|[^a-zA-ZəöüçşğIıİ_])loq10(?![\d])/gi, '$1log10')
            .replace(/(^|[^a-zA-ZəöüçşğIıİ_])loq/gi, '$1log');

        // Strip polite filler command phrases surrounding a mathematical expression
        s = s
            .replace(/\b(neçə\s+edir|nə\s+qədərdir|hesabla|tapın|tap|calculate|evaluate|compute|solve|what\s+is)\b/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        // Lowercase uppercase constants & function names (including glued like SIN30, SQRT25)
        s = s.replace(/(^|[^a-zA-Z_])(pi)(?![a-zA-Z_])/gi, '$1pi');
        s = s.replace(
            /(^|[^a-zA-Z_])(asin|acos|atan|sqrt|cbrt|nthroot|log10|sin|cos|tan|cot|log|ln|abs|exp)(?=\s*[\d(πp-])/gi,
            (m, pre, fn) => pre + fn.toLowerCase()
        );
        // Also lowercase function name right before space + '('
        s = s.replace(
            /(^|[^a-zA-Z_])(asin|acos|atan|sqrt|cbrt|nthroot|log10|sin|cos|tan|cot|log|ln|abs|exp)\s*\(/gi,
            (m, pre, fn) => `${pre}${fn.toLowerCase()}(`
        );

        // Insert missing parentheses for shorthand function calls: sin30 -> sin(30), log100 -> log(100), log10 100 -> log10(100)
        s = s.replace(
            /(^|[^a-zA-Z_])(asin|acos|atan|sqrt|cbrt|sin|cos|tan|cot|log10(?=\s+)|log|ln|abs|exp)\s*(-?\d+(?:\.\d+)?°?|pi\b(?:\s*\/\s*\d+)?)/gi,
            (m, pre, fn, arg) => `${pre}${fn.toLowerCase()}(${arg.trim()})`
        );

        return s.trim();
    }

    function stemWord(word) {
        let w = String(word || '').toLowerCase().trim();
        if (!w) return '';
        w = w.replace(/['’]s$/g, '');
        const azSuffixes = [
            'ların', 'lərin', 'lar', 'lər',
            'dakı', 'dəki', 'dan', 'dən', 'da', 'də',
            'nın', 'nin', 'nun', 'nün',
            'yın', 'yin', 'yun', 'yün',
            'ımız', 'imiz', 'umuz', 'ümüz',
            'lıq', 'lik', 'luq', 'lük',
            'lı', 'li', 'lu', 'lü',
            'ın', 'in', 'un', 'ün',
            'sı', 'si', 'su', 'sü',
            'ları', 'ləri',
            'ı', 'i', 'u', 'ü'
        ];
        for (const suf of azSuffixes) {
            if (w.length > suf.length + 2 && w.endsWith(suf)) {
                w = w.slice(0, -suf.length);
                break;
            }
        }
        if (w.endsWith('ğ')) w = w.slice(0, -1) + 'q';
        if (w.length > 4 && w.endsWith('s') && !w.endsWith('ss')) {
            w = w.slice(0, -1);
        }
        return w;
    }

    function normalizeQuery(raw) {
        const cleaned = String(raw || '')
            .trim()
            .replace(/[?!.]+$/g, '')
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .trim();
        const exprReady = normalizeMathExpression(raw);
        const rawWords = normalizeDecimalCommas(cleaned)
            .toLowerCase()
            .split(/[\s,;:=()+\-*/^°]+/)
            .filter(Boolean);
        const stems = rawWords.map(stemWord).filter(Boolean);
        return {
            raw: String(raw || ''),
            cleaned,
            exprReady,
            words: rawWords,
            stems
        };
    }

    function extractNumbers(text) {
        const norm = normalizeDecimalCommas(String(text || '').replace(/−/g, '-'));
        const matches = norm.match(/-?\d+(?:\.\d+)?/g);
        return matches ? matches.map(Number).filter(n => !isNaN(n) && isFinite(n)) : [];
    }

    /* =====================================================================
       B. ANGLE MODE MISMATCH DIAGNOSTICS
       ===================================================================== */
    function diagnoseAngleMode(expr, activeAngleMode = 'DEG', rawQuery = '', lang = null) {
        const l = getActiveLang(lang);
        const q = String(rawQuery || expr || '').toLowerCase();
        const mode = String(activeAngleMode || 'DEG').toUpperCase();

        const embeddedTrig = q.match(/(sin|cos|tan|cot)\s*\(?\s*([^()?!]+?)\s*\)?(?=$|\s|\?|!)/i);
        const askingWhyWrong = /(niyə|nəyə görə|why|not\s+1|vermir|səhv|düzgün deyil)/.test(q) && Boolean(embeddedTrig);

        const targetExpr = expr || (embeddedTrig ? `${embeddedTrig[1].toLowerCase()}(${embeddedTrig[2].trim()})` : '');
        if (!targetExpr) return null;

        // If user explicitly marked degrees with '°', it's not an unintended mismatch error
        if (/°/.test(targetExpr)) return null;

        const trigMatches = targetExpr.match(/(sin|cos|tan|cot|asin|acos|atan)\s*\(\s*([^()]+)\s*\)/gi);
        if (!trigMatches && !askingWhyWrong) return null;

        const hasPi = /\bpi\b|π/i.test(targetExpr);
        if (mode === 'DEG' && hasPi && trigMatches) {
            return {
                kind: 'angle_mismatch',
                currentMode: 'DEG',
                suggestedMode: 'RAD',
                expr: targetExpr,
                buttonLabel: ui('u50', 'Switch to RAD', 'RAD rejiminə keç', (typeof lang !== 'undefined' ? lang : undefined)),
                reason: ui('u51', 'Your expression includes π inside a trigonometric function while DEG mode is active. Angles with π are typically in Radians.', 'İfadədə triqonometrik funksiya daxilində π var, lakin hazırda DEG (dərəcə) rejimi aktivdir. π ilə verilən bucaqlar adətən Radian (RAD) ölçüsündə olur.', (typeof lang !== 'undefined' ? lang : undefined))
            };
        }

        if ((mode === 'RAD' || askingWhyWrong) && trigMatches && !hasPi) {
            const commonDegAngles = new Set([0, 15, 30, 45, 60, 75, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360]);
            for (const call of trigMatches) {
                const m = call.match(/\(\s*([-+]?\d+(?:\.\d+)?)\s*\)/);
                if (!m) continue;
                const val = Math.abs(parseFloat(m[1]));
                if (commonDegAngles.has(val) || (Number.isInteger(val) && val >= 10)) {
                    const mc = getMathCore();
                    let radVal = '';
                    let degVal = '';
                    try {
                        if (mc && mc.evaluate) {
                            radVal = mc.evaluate(targetExpr, { angleMode: 'RAD', lang: l });
                            degVal = mc.evaluate(targetExpr, { angleMode: 'DEG', lang: l });
                        }
                    } catch {}
                    return {
                        kind: 'angle_mismatch',
                        currentMode: mode,
                        suggestedMode: 'DEG',
                        expr: targetExpr,
                        buttonLabel: ui('u52', 'Switch to DEG', 'DEG rejiminə keç', (typeof lang !== 'undefined' ? lang : undefined)),
                        reason: ui('dyn_rad_to_deg', `In RAD mode, ${targetExpr} treats ${m[1]} as radians${radVal !== '' ? ` (≈ ${radVal})` : ''}. Switch to DEG mode for ${m[1]}°${degVal !== '' ? ` (= ${degVal})` : ''}.`, `RAD rejimində ${targetExpr} ifadəsindəki ${m[1]} radian kimi hesablanır${radVal !== '' ? ` (≈ ${radVal})` : ''}. ${m[1]}° dərəcə üçün DEG rejiminə keçin${degVal !== '' ? ` (= ${degVal})` : ''}.`, l)
                    };
                }
            }
        }

        return null;
    }

    /* =====================================================================
       C. EQUATION / FUNCTION CLASSIFIER, PLACE-VALUE & WORD-PROBLEM SOLVER
       ===================================================================== */
    function stripUnitsForParsing(str) {
        return String(str || '')
            .replace(/(\d+(?:[.,]\d+)?)\s*(?:sm|cm|mm|dm|km|m)\b/gi, '$1')
            .replace(/\b(?:sm|cm|mm|dm|km)\b/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function parsePolynomialEquation(rawInput, lang = null) {
        const mc = getMathCore();
        if (!mc || typeof mc.evaluate !== 'function') return null;

        const norm = normalizeDecimalCommas(String(rawInput || ''))
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .replace(/²/g, '^2')
            .replace(/³/g, '^3')
            .replace(/[?!]+$/g, '')
            .trim();

        const eqParts = norm.split('=');
        if (eqParts.length !== 2) return null;
        const lhs = eqParts[0].trim();
        const rhs = eqParts[1].trim();
        if (!lhs || !rhs) return null;
        // Skip function definitions y = ... or f(x) = ... and multi-variable equations like a+b=7 or 2x+3y=12
        if (/^(?:y|f\s*\(\s*x\s*\))$/i.test(lhs)) return null;
        if (!/\bx\b|\d\s*x|x\s*\^/i.test(norm)) return null;
        if (/[a-zA-Z]/.test(norm.replace(/\b(sin|cos|tan|cot|asin|acos|atan|sqrt|cbrt|abs|log10|log|ln|pi)\b/gi, '').replace(/x/gi, ''))) return null;

        const diffExpr = `(${lhs}) - (${rhs})`;
        let f0, f1, fn1, f2;
        try {
            f0 = mc.evaluate(diffExpr, { x: 0, angleMode: 'RAD' });
            f1 = mc.evaluate(diffExpr, { x: 1, angleMode: 'RAD' });
            fn1 = mc.evaluate(diffExpr, { x: -1, angleMode: 'RAD' });
            f2 = mc.evaluate(diffExpr, { x: 2, angleMode: 'RAD' });
        } catch {
            return null;
        }
        if (![f0, f1, fn1, f2].every(v => typeof v === 'number' && isFinite(v))) return null;

        const c = mc.cleanPrecision(f0);
        const a = mc.cleanPrecision((f1 + fn1) / 2 - c);
        const b = mc.cleanPrecision((f1 - fn1) / 2);
        const check2 = mc.cleanPrecision(4 * a + 2 * b + c);
        if (Math.abs(f2 - check2) > 1e-6) return null;

        if (Math.abs(a) < 1e-12) {
            if (Math.abs(b) < 1e-12) {
                return {
                    isEquation: true,
                    degree: 0,
                    a: 0, b: 0, c,
                    solutions: [],
                    summary: Math.abs(c) < 1e-12
                        ? (ui('u53', 'Identity: holds for all real x', 'Eynilik: bütün həqiqi x-lər üçün doğrudur', (typeof lang !== 'undefined' ? lang : undefined)))
                        : (ui('u54', 'No solution (contradiction)', 'Həlli yoxdur (ziddiyyət)', (typeof lang !== 'undefined' ? lang : undefined)))
                };
            }
            const x = mc.cleanPrecision(-c / b);
            const rhsCombined = mc.cleanPrecision(-c);
            const bStr = b === 1 ? 'x' : (b === -1 ? '-x' : `${b}x`);
            return {
                isEquation: true,
                degree: 1,
                a: 0, b, c,
                solutions: [x],
                summary: `${lhs} = ${rhs}  ⇒  ${bStr} = ${rhsCombined}  ⇒  x = ${x}`
            };
        }

        const D = mc.cleanPrecision(b * b - 4 * a * c);
        if (D > 0) {
            const x1 = mc.cleanPrecision((-b + Math.sqrt(D)) / (2 * a));
            const x2 = mc.cleanPrecision((-b - Math.sqrt(D)) / (2 * a));
            return {
                isEquation: true,
                degree: 2,
                a, b, c, discriminant: D,
                solutions: [x1, x2],
                summary: `D = ${D}  ⇒  x₁ = ${x1}, x₂ = ${x2}`
            };
        }
        if (D === 0) {
            const x = mc.cleanPrecision(-b / (2 * a));
            return {
                isEquation: true,
                degree: 2,
                a, b, c, discriminant: 0,
                solutions: [x],
                summary: `D = 0  ⇒  x = ${x}`
            };
        }
        const re = mc.cleanPrecision(-b / (2 * a));
        const im = mc.cleanPrecision(Math.sqrt(-D) / (2 * a));
        return {
            isEquation: true,
            degree: 2,
            a, b, c, discriminant: D,
            solutions: [],
            summary: `D = ${D} < 0 (${ui('u55', 'complex', 'kompleks', (typeof lang !== 'undefined' ? lang : undefined))}): ${re} ± ${im}i`
        };
    }

    function classifyFunctionOrEquation(rawQuery, lang = null) {
        const l = getActiveLang(lang);
        let cleaned = normalizeDecimalCommas(String(rawQuery || ''))
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .replace(/[?!]+$/g, '')
            .trim();

        let prevBar;
        do {
            prevBar = cleaned;
            cleaned = cleaned.replace(/\|([^|]+)\|/g, 'abs($1)');
        } while (cleaned !== prevBar);

        // 1. Explicit Functions: "y = ..." or "f(x) = ..."
        const fnMatch = cleaned.match(/^(?:y|f\s*\(\s*x\s*\))\s*=\s*(.+)$/i);
        if (fnMatch) {
            const rhsRaw = fnMatch[1].trim();
            const rhsNorm = rhsRaw.replace(/²/g, '^2').replace(/³/g, '^3');
            let fnClass = 'general';
            let typeLabel = '';
            let propsDesc = '';

            if (/abs\s*\(\s*x\s*\)/i.test(rhsNorm) || /\|x\|/i.test(rhsRaw)) {
                fnClass = 'abs_value';
                typeLabel = ui('u56', 'Absolute Value Function', 'Modul Funksiyası', (typeof lang !== 'undefined' ? lang : undefined));
                propsDesc = ui('u57', `y = ${rhsRaw} is an absolute value function with a V-shaped graph and vertex at (0, 0).`, `y = ${rhsRaw} modul funksiyasıdır — qrafiki təpə nöqtəsi (0, 0)-da yerləşən V-şəkilli qrafikdir.`, (typeof lang !== 'undefined' ? lang : undefined));
            } else if (/^[-+]?\s*(?:[a-zA-Z]|\d+(?:\.\d+)?)\s*\*?\s*x$/i.test(rhsNorm)) {
                fnClass = 'linear_direct';
                typeLabel = ui('u58', 'Linear Function (Direct Proportionality)', 'Xətti Funksiya (Düz Mütənasiblik)', (typeof lang !== 'undefined' ? lang : undefined));
                propsDesc = ui('u59', `y = ${rhsRaw} is a direct proportion function whose graph is a straight line passing through the origin (0, 0) with constant slope.`, `y = ${rhsRaw} düz mütənasiblik funksiyasıdır — qrafiki koordinat başlanğıcından (0, 0) keçən düz xətdir.`, (typeof lang !== 'undefined' ? lang : undefined));
            } else if (/^[-+]?\s*(?:[a-zA-Z]|\d+(?:\.\d+)?)\s*\*?\s*x\s*[-+]\s*(?:[a-zA-Z]|\d+(?:\.\d+)?)$/i.test(rhsNorm) || /^[-+]?\s*x\s*[-+]\s*\d+/i.test(rhsNorm)) {
                fnClass = 'linear';
                typeLabel = ui('u60', 'Linear Function', 'Xətti Funksiya', (typeof lang !== 'undefined' ? lang : undefined));
                propsDesc = ui('u61', `y = ${rhsRaw} represents a first-degree linear function (y = kx + b); its graph is a straight line.`, `y = ${rhsRaw} xətti funksiyadır (y = kx + b); qrafiki düz xətdir.`, (typeof lang !== 'undefined' ? lang : undefined));
            } else if (/x\s*\^\s*2|x²/i.test(rhsRaw)) {
                fnClass = 'quadratic';
                typeLabel = ui('u62', 'Quadratic Function (Parabola)', 'Kvadratik Funksiya (Parabola)', (typeof lang !== 'undefined' ? lang : undefined));
                propsDesc = ui('u63', `y = ${rhsRaw} is a quadratic function whose graph is a parabola symmetric around its vertex.`, `y = ${rhsRaw} kvadratik funksiyadır — qrafiki təpə nöqtəsinə nəzərən simmetrik paraboladır.`, (typeof lang !== 'undefined' ? lang : undefined));
            } else if (/x\s*\^\s*3|x³/i.test(rhsRaw)) {
                fnClass = 'cubic';
                typeLabel = ui('u64', 'Cubic Function', 'Kubik Funksiya', (typeof lang !== 'undefined' ? lang : undefined));
                propsDesc = ui('u65', `y = ${rhsRaw} is a cubic function passing through (0, 0) with an S-shaped curve and inflection point at the origin.`, `y = ${rhsRaw} kubik funksiyadır — qrafiki (0, 0) nöqtəsində əyilmə nöqtəsinə malik kubik paraboladır.`, (typeof lang !== 'undefined' ? lang : undefined));
            } else if (/(?:k|\d+(?:\.\d+)?)\s*\/\s*x/i.test(rhsNorm)) {
                fnClass = 'hyperbola';
                typeLabel = ui('u66', 'Inverse Proportion (Hyperbola)', 'Tərs Mütənasiblik (Hiperbola)', (typeof lang !== 'undefined' ? lang : undefined));
                propsDesc = ui('u67', `y = ${rhsRaw} is an inverse variation function undefined at x = 0; its graph is a two-branch hyperbola.`, `y = ${rhsRaw} tərs mütənasiblik funksiyasıdır (x ≠ 0); qrafiki hiperboladır.`, (typeof lang !== 'undefined' ? lang : undefined));
            } else {
                typeLabel = ui('u68', 'Mathematical Function', 'Riyazi Funksiya', (typeof lang !== 'undefined' ? lang : undefined));
                propsDesc = ui('u69', `${cleaned} defines y as a function of x rather than a single equation with fixed roots.`, `${cleaned} sabit köklü tənlik deyil, x dəyişənindən asılı riyazi funksiyadır.`, (typeof lang !== 'undefined' ? lang : undefined));
            }

            const graphExpr = rhsNorm.replace(/\bk\b/gi, '2'); // seed symbolic k=2 if graphing parameter slider detects k
            return {
                kind: 'function',
                fnClass,
                title: typeLabel,
                summary: propsDesc,
                graphExpr: rhsNorm,
                plotFallback: graphExpr
            };
        }

        // 2. Two-Variable Linear Equation: e.g. "a + b = 7" or "2x + 3y = 12"
        const twoVarMatch = cleaned.match(/^([+-]?\s*\d*(?:\.\d+)?\s*\*?\s*[a-zA-Z])\s*([+-]\s*\d*(?:\.\d+)?\s*\*?\s*[a-zA-Z])\s*=\s*([+-]?\s*\d+(?:\.\d+)?)$/);
        if (twoVarMatch) {
            const parseTerm = (t) => {
                const compact = t.replace(/\*|\s+/g, '');
                const m = compact.match(/^([+-]?\d*(?:\.\d+)?)([a-zA-Z])$/);
                if (!m) return null;
                const coeff = (m[1] === '' || m[1] === '+') ? 1 : (m[1] === '-' ? -1 : parseFloat(m[1]));
                return { coeff, varName: m[2] };
            };
            const t1 = parseTerm(twoVarMatch[1]);
            const t2 = parseTerm(twoVarMatch[2]);
            const rhsVal = parseFloat(twoVarMatch[3].replace(/\s+/g, ''));
            if (t1 && t2 && t1.varName !== t2.varName && isFinite(rhsVal)) {
                const mc = getMathCore();
                const clean = mc && mc.cleanPrecision ? mc.cleanPrecision : (n => n);
                // Express first variable in terms of second: c1*v1 = rhsVal - c2*v2 => v1 = (rhsVal - c2*v2)/c1
                const v1 = t1.varName;
                const v2 = t2.varName;
                const c1 = t1.coeff;
                const c2 = t2.coeff;
                let isolatedExpr = '';
                if (c1 === 1) {
                    const signTerm = c2 > 0 ? `- ${c2 === 1 ? '' : c2}${v2}` : `+ ${Math.abs(c2) === 1 ? '' : Math.abs(c2)}${v2}`;
                    isolatedExpr = `${v1} = ${rhsVal} ${signTerm}`;
                } else {
                    const rhsSide = c2 >= 0 ? `${rhsVal} - ${c2 === 1 ? '' : c2}${v2}` : `${rhsVal} + ${Math.abs(c2) === 1 ? '' : Math.abs(c2)}${v2}`;
                    isolatedExpr = `${v1} = (${rhsSide}) / ${c1}`;
                }

                // Sample integer pairs (v1, v2)
                const pairs = [];
                for (let k = -4; k <= 12 && pairs.length < 4; k++) {
                    const v2Try = k;
                    const v1Try = (rhsVal - c2 * v2Try) / c1;
                    if (v2Try >= 0 && Number.isInteger(v1Try)) {
                        pairs.push(`(${v1}=${clean(v1Try)}, ${v2}=${v2Try})`);
                    }
                }
                if (pairs.length === 0) {
                    for (let k = 0; k <= 3; k++) {
                        const v1Try = clean((rhsVal - c2 * k) / c1);
                        pairs.push(`(${v1}=${v1Try}, ${v2}=${k})`);
                    }
                }

                return {
                    kind: 'two_var_equation',
                    variables: [v1, v2],
                    isolatedExpr,
                    pairs,
                    title: ui('u70', `Two-Variable Linear Equation (${v1}, ${v2})`, `İkidəyişənli Xətti Tənlik (${v1}, ${v2})`, (typeof lang !== 'undefined' ? lang : undefined)),
                    summary: ui('u71', `${cleaned} has 2 unknowns, so it has infinitely many solutions.\nIsolated form: ${isolatedExpr}\nSample solution pairs: ${pairs.join(', ')}`, `${cleaned} tənliyində 2 məchul olduğu üçün sonsuz sayda həlli var.\nDəyişəni ifadə edək: ${isolatedExpr}\nNümunə həll cütləri: ${pairs.join(', ')}`, (typeof lang !== 'undefined' ? lang : undefined))
                };
            }
        }

        return null;
    }

    function analyzePlaceValue(rawQuery, lang = null) {
        const l = getActiveLang(lang);
        const cleaned = normalizeDecimalCommas(String(rawQuery || ''))
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .replace(/[?!]+$/g, '')
            .trim();
        const mc = getMathCore();
        const clean = mc && mc.cleanPrecision ? mc.cleanPrecision : (n => Math.round(n * 1e10) / 1e10);

        // Case A: Standalone integer with >= 2 digits (e.g. "555", "4072")
        if (/^\d{2,10}$/.test(cleaned)) {
            const digits = cleaned.split('').map(Number);
            const len = digits.length;
            const expandedTerms = [];
            const factorTerms = [];
            for (let i = 0; i < len; i++) {
                const d = digits[i];
                const place = Math.pow(10, len - 1 - i);
                if (d !== 0) {
                    expandedTerms.push(String(d * place));
                    factorTerms.push(`${d}×${place}`);
                }
            }
            const expandedStr = expandedTerms.join(' + ') || '0';
            const factorStr = factorTerms.join(' + ') || '0×1';
            return {
                kind: 'integer',
                value: Number(cleaned),
                expandedStr,
                factorStr,
                title: ui('u72', `Place-Value Breakdown: ${cleaned}`, `Mərtəbə Vahidlərinə Ayrılış: ${cleaned}`, (typeof lang !== 'undefined' ? lang : undefined)),
                summary: `${cleaned} = ${expandedStr} (${factorStr})`
            };
        }

        // Case B: Addition/Subtraction of 2 positive numbers (integers or decimals), e.g. "276.7 + 35.86"
        const addSubMatch = cleaned.match(/^(\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)$/);
        if (addSubMatch) {
            const leftStr = addSubMatch[1];
            const op = addSubMatch[2];
            const rightStr = addSubMatch[3];
            const n1 = parseFloat(leftStr);
            const n2 = parseFloat(rightStr);
            const hasMultiDigitOrDecimal = leftStr.includes('.') || rightStr.includes('.') || n1 >= 10 || n2 >= 10;
            if (!hasMultiDigitOrDecimal || !isFinite(n1) || !isFinite(n2)) return null;

            const result = clean(op === '+' ? n1 + n2 : n1 - n2);
            if (op === '+') {
                const int1 = Math.floor(n1);
                const int2 = Math.floor(n2);
                const frac1 = clean(n1 - int1);
                const frac2 = clean(n2 - int2);

                const maxPow = Math.max(
                    int1 > 0 ? Math.floor(Math.log10(int1)) : 0,
                    int2 > 0 ? Math.floor(Math.log10(int2)) : 0
                );
                const groupedExprs = [];
                const groupSums = [];

                for (let p = maxPow; p >= 0; p--) {
                    const place = Math.pow(10, p);
                    const p1 = Math.floor((int1 % (place * 10)) / place) * place;
                    const p2 = Math.floor((int2 % (place * 10)) / place) * place;
                    if (p1 === 0 && p2 === 0) continue;
                    if (p1 > 0 && p2 > 0) {
                        groupedExprs.push(`(${p1} + ${p2})`);
                        groupSums.push(String(p1 + p2));
                    } else {
                        const nonzero = p1 || p2;
                        groupedExprs.push(String(nonzero));
                        groupSums.push(String(nonzero));
                    }
                }
                if (frac1 > 0 || frac2 > 0) {
                    const fSum = clean(frac1 + frac2);
                    if (frac1 > 0 && frac2 > 0) {
                        groupedExprs.push(`(${frac1} + ${frac2})`);
                        groupSums.push(String(fSum));
                    } else {
                        const nzF = frac1 || frac2;
                        groupedExprs.push(String(nzF));
                        groupSums.push(String(nzF));
                    }
                }

                const stepFormula = `${groupedExprs.join(' + ')} = ${groupSums.join(' + ')} = ${result}`;
                return {
                    kind: 'decimal_grouping',
                    result,
                    expr: `${leftStr} + ${rightStr}`,
                    stepFormula,
                    title: ui('u73', `Place-Value Grouping: ${leftStr} + ${rightStr}`, `Mərtəbə Qruplaşdırması: ${leftStr} + ${rightStr}`, (typeof lang !== 'undefined' ? lang : undefined)),
                    summary: stepFormula
                };
            }

            // Subtraction place summary
            const stepFormula = `${leftStr} − ${rightStr} = (${Math.floor(n1)} − ${Math.floor(n2)}) + (${clean(n1 - Math.floor(n1))} − ${clean(n2 - Math.floor(n2))}) = ${result}`;
            return {
                kind: 'decimal_grouping',
                result,
                expr: `${leftStr} - ${rightStr}`,
                stepFormula,
                title: ui('u74', `Place-Value Subtraction: ${leftStr} − ${rightStr}`, `Mərtəbə Çıxması: ${leftStr} − ${rightStr}`, (typeof lang !== 'undefined' ? lang : undefined)),
                summary: stepFormula
            };
        }

        return null;
    }

    function extractNamedParam(text, patterns) {
        for (const pat of patterns) {
            const m = text.match(pat);
            if (m && m[1] !== undefined) {
                const v = parseFloat(normalizeDecimalCommas(m[1]));
                if (!isNaN(v) && isFinite(v)) return v;
            }
        }
        return null;
    }

    function analyzeWordProblem(rawQuery, lang = null) {
        const l = getActiveLang(lang);
        const norm = normalizeQuery(rawQuery);
        const text = stripUnitsForParsing(normalizeDecimalCommas(norm.cleaned).toLowerCase());
        const nums = extractNumbers(text);
        const mc = getMathCore();
        const clean = mc && mc.cleanPrecision ? mc.cleanPrecision : (n => n);

        // 1. Quadratic Equation word problem: ONLY when algebraic equation keywords are explicitly present
        const isGeomQuery = /(tərəf|perimetr|sahə|həcm|radius|diametr|hündür|üçbucaq|konus|silindr|kürə|kub\b|trapesiya|düzbucaqlı|side|perimeter|area|volume|radius|height|triangle|cone|cylinder|sphere|cube|trapezoid|rectangle)/.test(text);
        const isExplicitQuad = /(kvadrat\s*tənli|diskriminant|quadratic|discriminant)/.test(text) || (/(kvadrat)/.test(text) && !isGeomQuery && (/tənli|equation|\ba\s*=/.test(text) || nums.length >= 3));
        if (isExplicitQuad && nums.length >= 3) {
            const aNamed = extractNamedParam(text, [/\ba\s*[:=]\s*(-?\d+(?:\.\d+)?)/i]);
            const bNamed = extractNamedParam(text, [/\bb\s*[:=]\s*(-?\d+(?:\.\d+)?)/i]);
            const cNamed = extractNamedParam(text, [/\bc\s*[:=]\s*(-?\d+(?:\.\d+)?)/i]);
            const a = aNamed !== null ? aNamed : nums[0];
            const b = bNamed !== null ? bNamed : nums[1];
            const c = cNamed !== null ? cNamed : nums[2];
            if (a !== 0) {
                const D = clean(b * b - 4 * a * c);
                let solText = `D = ${D}`;
                if (D > 0) {
                    const x1 = clean((-b + Math.sqrt(D)) / (2 * a));
                    const x2 = clean((-b - Math.sqrt(D)) / (2 * a));
                    solText = `D = ${D}  ⇒  x₁ = ${x1}, x₂ = ${x2}`;
                } else if (D === 0) {
                    solText = `D = 0  ⇒  x = ${clean(-b / (2 * a))}`;
                } else {
                    solText = `D = ${D} < 0 (${ui('u75', 'complex roots', 'kompleks köklər', (typeof lang !== 'undefined' ? lang : undefined))})`;
                }
                return {
                    category: 'algebra',
                    title: ui('u76', `Quadratic Equation: ${a}x² + ${b}x + ${c} = 0`, `Kvadrat Tənlik: ${a}x² + ${b}x + ${c} = 0`, (typeof lang !== 'undefined' ? lang : undefined)),
                    params: { a, b, c },
                    summary: solText,
                    target: {
                        tab: 'algebra',
                        subtab: 'quadratic',
                        inputs: { qa: a, qb: b, qc: c },
                        solverFn: 'solveQuadratic'
                    }
                };
            }
        }

        // 2. GCD & LCM (ƏBOB / ƏKOB)
        if (/(əbob|əkob|\bgcd\b|\blcm\b)/.test(text) && nums.length >= 2) {
            const ints = nums.map(n => Math.abs(Math.round(n))).filter(n => n > 0);
            if (ints.length >= 2 && mc && mc.gcdMulti && mc.lcmMulti) {
                const g = mc.gcdMulti(ints);
                const lm = mc.lcmMulti(ints);
                return {
                    category: 'numbertheory',
                    title: ui('u77', `GCD & LCM (${ints.join(', ')})`, `ƏBOB və ƏKOB (${ints.join(', ')})`, (typeof lang !== 'undefined' ? lang : undefined)),
                    params: { numbers: ints },
                    summary: ui('u78', `GCD = ${g}, LCM = ${lm}`, `ƏBOB = ${g}, ƏKOB = ${lm}`, (typeof lang !== 'undefined' ? lang : undefined)),
                    target: {
                        tab: 'statistics',
                        subtab: 'numbertheory',
                        inputs: { gcdLcmInput: ints.join(', ') },
                        solverFn: 'calcGcdLcm'
                    }
                };
            }
        }

        // 3. Statistics Dataset
        if (/(orta\s+qiymət|ədədi\s+orta|statistika|dispersiya|standart|\bmean\b|\baverage\b|\bmedian\b|\bstatistics\b|\bvariance\b)/.test(text) && nums.length >= 2) {
            const n = nums.length;
            const sum = clean(nums.reduce((s, v) => s + v, 0));
            const mean = clean(sum / n);
            const sorted = [...nums].sort((a, b) => a - b);
            const median = clean(n % 2 === 1 ? sorted[Math.floor(n / 2)] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2);
            return {
                category: 'statistics',
                title: ui('u79', `Statistics (${n} values)`, `Statistika (${n} ədəd)`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { data: nums, mean, median },
                summary: ui('u80', `Mean (x̄) = ${mean}, Median = ${median}`, `Ədədi orta (x̄) = ${mean}, Median = ${median}`, (typeof lang !== 'undefined' ? lang : undefined)),
                target: {
                    tab: 'statistics',
                    subtab: 'stats',
                    inputs: { statData: nums.join(', ') },
                    solverFn: 'calcStatistics'
                }
            };
        }

        // 4. Triangle (Heron, Right, Base-Height)
        if (/(üçbucaq|üçbucağ|triangle|heron)/.test(text) && nums.length >= 2) {
            const isRight = /(düzbucaqlı|katet|right|leg)/.test(text);
            const isBaseHeight = /(əsas|hündür|base|height)/.test(text) && nums.length === 2;
            if (isBaseHeight) {
                const base = extractNamedParam(text, [/(?:əsas\w*|base)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[0];
                const h = extractNamedParam(text, [/(?:hündür\w*|height)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[1];
                const area = clean(0.5 * base * h);
                return {
                    category: 'geometry',
                    title: ui('u81', `Triangle (base=${base}, h=${h})`, `Üçbucaq (əsas=${base}, h=${h})`, (typeof lang !== 'undefined' ? lang : undefined)),
                    params: { shape: 'triangle', mode: 'bh', base, h },
                    summary: `S = ${area}`,
                    target: {
                        tab: 'geometry',
                        shape: 'triangle',
                        mode: 'bh',
                        inputs: { geo_base: base, geo_h: h },
                        solverFn: 'calculateGeometry'
                    }
                };
            }
            if (isRight && nums.length === 2) {
                const [a, b] = nums;
                const c = clean(Math.sqrt(a * a + b * b));
                const area = clean(0.5 * a * b);
                return {
                    category: 'geometry',
                    title: ui('u82', `Right Triangle (a=${a}, b=${b})`, `Düzbucaqlı Üçbucaq (a=${a}, b=${b})`, (typeof lang !== 'undefined' ? lang : undefined)),
                    params: { shape: 'triangle', mode: 'right', a, b },
                    summary: `c = ${c}, S = ${area}`,
                    target: {
                        tab: 'geometry',
                        shape: 'triangle',
                        mode: 'right',
                        inputs: { geo_a: a, geo_b: b },
                        solverFn: 'calculateGeometry'
                    }
                };
            }
            if (nums.length >= 3) {
                const [a, b, c] = nums;
                if (a + b > c && a + c > b && b + c > a) {
                    const p = clean((a + b + c) / 2);
                    const area = clean(Math.sqrt(p * (p - a) * (p - b) * (p - c)));
                    const perim = clean(a + b + c);
                    return {
                        category: 'geometry',
                        title: ui('u83', `Triangle (sides ${a}, ${b}, ${c})`, `Üçbucaq (tərəfləri ${a}, ${b}, ${c})`, (typeof lang !== 'undefined' ? lang : undefined)),
                        params: { shape: 'triangle', mode: 'heron', a, b, c },
                        summary: `S = ${area}, P = ${perim}`,
                        target: {
                            tab: 'geometry',
                            shape: 'triangle',
                            mode: 'heron',
                            inputs: { geo_a: a, geo_b: b, geo_c: c },
                            solverFn: 'calculateGeometry'
                        }
                    };
                }
            }
        }

        // 5. Cone
        if (/(konus|cone)/.test(text) && nums.length >= 2) {
            const r = extractNamedParam(text, [/(?:radius\w*|r)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[0];
            const h = extractNamedParam(text, [/(?:hündür\w*|height|h)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[1];
            const res = mc && mc.solidCone ? mc.solidCone(r, h) : null;
            return {
                category: 'geometry',
                title: ui('u84', `Cone (r=${r}, h=${h})`, `Konus (r=${r}, h=${h})`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { shape: 'cone', mode: 'rh', r, h },
                summary: res ? `V = ${clean(res.volume)}, S = ${clean(res.totalArea)}` : `r = ${r}, h = ${h}`,
                target: {
                    tab: 'geometry',
                    shape: 'cone',
                    mode: 'rh',
                    inputs: { geo_r: r, geo_h: h },
                    solverFn: 'calculateGeometry'
                }
            };
        }

        // 6. Cylinder
        if (/(silindr|cylinder)/.test(text) && nums.length >= 2) {
            const r = extractNamedParam(text, [/(?:radius\w*|r)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[0];
            const h = extractNamedParam(text, [/(?:hündür\w*|height|h)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[1];
            const res = mc && mc.solidCylinder ? mc.solidCylinder(r, h) : null;
            return {
                category: 'geometry',
                title: ui('u85', `Cylinder (r=${r}, h=${h})`, `Silindr (r=${r}, h=${h})`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { shape: 'cylinder', mode: 'rh', r, h },
                summary: res ? `V = ${clean(res.volume)}, S = ${clean(res.totalArea)}` : `r = ${r}, h = ${h}`,
                target: {
                    tab: 'geometry',
                    shape: 'cylinder',
                    mode: 'rh',
                    inputs: { geo_r: r, geo_h: h },
                    solverFn: 'calculateGeometry'
                }
            };
        }

        // 7. Circle
        if (/(dairə|çevrə|circle)/.test(text) && nums.length >= 1) {
            const r = extractNamedParam(text, [/(?:radius\w*|r)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[0];
            return {
                category: 'geometry',
                title: ui('u86', `Circle (r=${r})`, `Dairə (r=${r})`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { shape: 'circle', mode: 'r', r },
                summary: `S = ${clean(Math.PI * r * r)}, C = ${clean(2 * Math.PI * r)}`,
                target: {
                    tab: 'geometry',
                    shape: 'circle',
                    mode: 'r',
                    inputs: { geo_r: r },
                    solverFn: 'calculateGeometry'
                }
            };
        }

        // 8. Sphere
        if (/(kürə|sfera|sphere)/.test(text) && nums.length >= 1) {
            const r = extractNamedParam(text, [/(?:radius\w*|r)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[0];
            return {
                category: 'geometry',
                title: ui('u87', `Sphere (r=${r})`, `Kürə (r=${r})`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { shape: 'sphere', mode: 'r', r },
                summary: `V = ${clean((4 / 3) * Math.PI * r * r * r)}, S = ${clean(4 * Math.PI * r * r)}`,
                target: {
                    tab: 'geometry',
                    shape: 'sphere',
                    mode: 'r',
                    inputs: { geo_r: r },
                    solverFn: 'calculateGeometry'
                }
            };
        }

        // 9. Cube
        if (/(\bkub|\bcube\b)/.test(text) && nums.length >= 1) {
            const a = extractNamedParam(text, [/(?:tərəf\w*|til\w*|side|edge|a)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[0];
            const res = mc && mc.solidCube ? mc.solidCube(a) : null;
            return {
                category: 'geometry',
                title: ui('u88', `Cube (a=${a})`, `Kub (a=${a})`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { shape: 'cube', mode: 'a', a },
                summary: res ? `V = ${clean(res.volume)}, S = ${clean(res.totalArea)}` : `V = ${clean(a * a * a)}`,
                target: {
                    tab: 'geometry',
                    shape: 'cube',
                    mode: 'a',
                    inputs: { geo_a: a },
                    solverFn: 'calculateGeometry'
                }
            };
        }

        // 10. Rectangle
        if (/(düzbucaqlı|rectangle)/.test(text) && nums.length >= 2) {
            const a = nums[0];
            const b = nums[1];
            return {
                category: 'geometry',
                title: ui('u89', `Rectangle (${a} × ${b})`, `Düzbucaqlı (${a} × ${b})`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { shape: 'rectangle', mode: 'ab', a, b },
                summary: `S = ${clean(a * b)}, P = ${clean(2 * (a + b))}`,
                target: {
                    tab: 'geometry',
                    shape: 'rectangle',
                    mode: 'ab',
                    inputs: { geo_a: a, geo_b: b },
                    solverFn: 'calculateGeometry'
                }
            };
        }

        // 11. Square (2D Geometry — e.g. "2 sm tərəfli kvadrat perimetri")
        if (/(kvadrat|square)/.test(text) && !/(tənlik|diskriminant|quadratic|equation)/.test(text) && nums.length >= 1) {
            const a = extractNamedParam(text, [/(?:tərəf\w*|side|a)\s*[:=]?\s*(\d+(?:\.\d+)?)/i]) || nums[0];
            const P = clean(4 * a);
            const S = clean(a * a);
            return {
                category: 'geometry',
                title: ui('u90', `Square (side a = ${a})`, `Kvadrat (tərəf a = ${a})`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { shape: 'square', mode: 'a', a },
                summary: `P = ${P}, S = ${S}`,
                target: {
                    tab: 'geometry',
                    shape: 'square',
                    mode: 'a',
                    inputs: { geo_a: a },
                    solverFn: 'calculateGeometry'
                }
            };
        }

        // 12. Trapezoid (with 3 bases+height parameters)
        if (/(trapesiya|trapezoid)/.test(text) && nums.length >= 3) {
            const a = nums[0];
            const b = nums[1];
            const h = nums[2];
            const S = clean(((a + b) / 2) * h);
            const m = clean((a + b) / 2);
            return {
                category: 'geometry',
                title: ui('u91', `Trapezoid (a=${a}, b=${b}, h=${h})`, `Trapesiya (a=${a}, b=${b}, h=${h})`, (typeof lang !== 'undefined' ? lang : undefined)),
                params: { shape: 'trapezoid', mode: 'abh', a, b, h },
                summary: `S = ${S}, ${ui('u92', 'midline', 'orta xətt', (typeof lang !== 'undefined' ? lang : undefined))} m = ${m}`,
                target: {
                    tab: 'geometry',
                    shape: 'trapezoid',
                    mode: 'abh',
                    inputs: { geo_a: a, geo_b: b, geo_h: h },
                    solverFn: 'calculateGeometry'
                }
            };
        }

        return null;
    }

    /* =====================================================================
       D. FORMULA HUB FUZZY BRIDGE (Strictly Category-Filtered v1.7.0)
       ===================================================================== */
    function findFormulaMatches(rawQuery, lang = null, categoryFilter = null) {
        const fh = getFormulaHub();
        if (!fh || !Array.isArray(fh.FORMULAS)) return [];
        const l = getActiveLang(lang);
        const norm = normalizeQuery(rawQuery);
        const qLow = norm.cleaned.toLowerCase();
        const stems = norm.stems;
        if (stems.length === 0) return [];

        const catAliases = {
            trigonometry: ['triqonometr', 'trigonometr', 'triqonometrik', 'trigonometric', 'sin', 'cos', 'tan', 'cot', 'bucaq', 'angle'],
            algebra: ['cəbr', 'algebr', 'diskriminant', 'viyet', 'vieta', 'silsilə', 'quadratic', 'series'],
            geometry: ['həndəs', 'geometr', 'heron', 'dairə', 'silindr', 'konus', 'kürə', 'kvadrat', 'trapesiya', 'kub', 'perimetr', 'circle', 'cone', 'sphere', 'cylinder', 'triangle', 'square', 'trapezoid', 'cube'],
            calculus: ['analiz', 'calcul', 'törəmə', 'inteqral', 'limit', 'euler', 'derivative', 'integral']
        };

        // Determine strict category if requested or strongly implied
        let strictCat = categoryFilter || null;
        if (!strictCat) {
            if (/(triqonometr|trigonometr|pythagor.*identit|pifaqor.*eynilik|əsas.*triqonometrik.*eynilik)/i.test(qLow) || (/(pythagor|pifaqor)/i.test(qLow) && /(identit|eynilik)/i.test(qLow))) {
                strictCat = 'trigonometry';
            } else if (/(həndəs|geometr)/i.test(qLow)) {
                strictCat = 'geometry';
            }
        }

        const isGeomKeywordQuery = /(kvadrat|kub|trapesiya|konus|kürə|silindr|üçbucaq|dairə|perimetr|square|cube|trapezoid|cone|sphere|cylinder|triangle|circle)/i.test(qLow)
            && !/(tənlik|diskriminant|viyet|fərq|cəm|equation|discriminant|vieta|difference)/i.test(qLow);

        const pool = strictCat ? fh.FORMULAS.filter(f => f.category === strictCat) : fh.FORMULAS;
        const scored = [];
        for (const f of pool) {
            let score = 0;
            const loc = f[l] || f.en || f.az;
            const allLocaleText = (typeof fh.LANGS !== 'undefined' ? fh.LANGS : ['az', 'en'])
                .map(x => f[x] ? [f[x].title, f[x].desc].join(' ') : '').join(' ');
            const haystack = [loc.title, loc.badge, loc.desc, allLocaleText, ...(f.keywords || [])].join(' ').toLowerCase();

            // Skip algebraic identities when geometry shapes are queried without identity/equation keywords
            if (isGeomKeywordQuery && f.category === 'algebra') continue;

            // If query is specifically about Pythagorean identity, strictly only allow trigonometry formulas
            if (/(pythagor|pifaqor)/i.test(qLow) && /(identit|eynilik)/i.test(qLow) && f.category !== 'trigonometry') continue;

            const aliases = catAliases[f.category] || [];
            for (const s of stems) {
                if (aliases.some(al => s.includes(al) || al.includes(s))) {
                    score += 30;
                }
                if (haystack.includes(s)) {
                    score += 45;
                }
                for (const kw of (f.keywords || [])) {
                    const k = kw.toLowerCase();
                    if (k === s || s.startsWith(k) || k.startsWith(s)) score += 35;
                }
            }

            if (score > 0) {
                scored.push({ score, formula: f });
            }
        }

        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, 4).map(s => s.formula);
    }

    /* =====================================================================
       D2. UNIT CONVERTER & POLYNOMIAL FACTORIZATION BRIDGES (v1.8.0)
       ===================================================================== */
    function resolveUnitAlias(rawToken, categoryHint = null) {
        const mc = getMathCore();
        if (!mc || typeof mc.findUnit !== 'function') return null;
        let tok = String(rawToken || '')
            .replace(/[?!.,]+$/g, '')
            .replace(/²/g, '2')
            .replace(/³/g, '3')
            .trim();
        if (!tok) return null;

        const compoundMap = {
            'kvadrat metr': 'm2', 'square meter': 'm2', 'square metre': 'm2',
            'kvadrat santimetr': 'cm2', 'square centimeter': 'cm2', 'square centimetre': 'cm2',
            'kvadrat kilometr': 'km2', 'square kilometer': 'km2', 'square kilometre': 'km2',
            'kvadrat millimetr': 'mm2', 'square millimeter': 'mm2',
            'kvadrat desimetr': 'dm2', 'square decimeter': 'dm2',
            'kub metr': 'm3', 'cubic meter': 'm3', 'cubic metre': 'm3',
            'kub santimetr': 'cm3', 'cubic centimeter': 'cm3', 'cubic centimetre': 'cm3',
            'kub millimetr': 'mm3', 'cubic millimeter': 'mm3',
            'kub kilometr': 'km3', 'cubic kilometer': 'km3',
            'işıq sürəti': 'c', 'speed of light': 'c',
            'dəniz mili': 'nmi', 'nautical mile': 'nmi', 'nautical miles': 'nmi',
            'mil/saat': 'mph', 'mile/hour': 'mph', 'miles/hour': 'mph',
            'km/saat': 'kmh', 'km/h': 'kmh',
            'm/san': 'mps', 'm/s': 'mps',
            'ft/s': 'fps', 'fl oz': 'fl_oz',
            'mm civə sütunu': 'mmHg', 'millimeter of mercury': 'mmHg',
            'maye unsiyası': 'fl_oz', 'fluid ounce': 'fl_oz',
            'sentner': 'centner', 'kilovatt-saat': 'kWh', 'kilowatt-hour': 'kWh',
            'vatt-saat': 'Wh', 'watt-hour': 'Wh'
        };

        const low = tok.toLowerCase();
        if (compoundMap[low]) {
            const mapped = mc.findUnit(compoundMap[low], categoryHint);
            if (mapped) return mapped;
        }

        const direct = mc.findUnit(tok, categoryHint);
        if (direct) return direct;

        // Strip common Azerbaijani / English inflectional & question suffixes iteratively
        let candidate = low
            .replace(/(dir|dır|dur|dür)$/i, '')
            .replace(/['’-](i|ı|u|ü|ə|a|ni|nı|nu|nü|yə|ya)$/i, '')
            .trim();
        if (candidate && candidate !== low) {
            if (compoundMap[candidate]) {
                const mapped = mc.findUnit(compoundMap[candidate], categoryHint);
                if (mapped) return mapped;
            }
            const res1 = mc.findUnit(candidate, categoryHint);
            if (res1) return res1;
        }

        const azInflections = ['ni', 'nı', 'nu', 'nü', 'yə', 'ya', 'dən', 'dan', 'də', 'da', 'ə', 'a', 'i', 'ı', 'u', 'ü'];
        for (const suf of azInflections) {
            if (candidate.length > suf.length + 1 && candidate.endsWith(suf)) {
                const stripped = candidate.slice(0, -suf.length).trim();
                if (compoundMap[stripped]) {
                    const mapped = mc.findUnit(compoundMap[stripped], categoryHint);
                    if (mapped) return mapped;
                }
                const found = mc.findUnit(stripped, categoryHint);
                if (found) return found;
            }
        }
        return null;
    }

    function parseUnitConversionQuery(rawQuery, lang = null) {
        const mc = getMathCore();
        if (!mc || typeof mc.convertUnit !== 'function' || typeof mc.findUnit !== 'function') return null;

        const l = getActiveLang(lang);
        let cleaned = normalizeDecimalCommas(String(rawQuery || ''))
            .replace(/−/g, '-')
            .replace(/[?!]+$/g, '')
            .trim();
        if (!cleaned) return null;

        // Strip leading "convert" / "çevir" command if present
        cleaned = cleaned.replace(/^(?:convert|çevir)\s+/i, '').trim();

        let lhsRaw = '';
        let rhsRaw = '';

        // 1. Arrow / "to" / "in" / "into" / "="
        const sepMatch = cleaned.match(/^(.+?)\s*(?:->|→|\bto\b|\bin\b|\binto\b|\bas\b|=)\s*\??\s*(.+?)$/i);
        if (sepMatch) {
            lhsRaw = sepMatch[1].trim();
            rhsRaw = sepMatch[2].trim();
        } else {
            // 2. AZ: "<val> <from> neçə <to> [edir/olur]"
            const azNeceMatch = cleaned.match(/^(.+?)\s+neçə\s+(.+?)(?:\s+(?:edir|olur))?$/i);
            if (azNeceMatch) {
                lhsRaw = azNeceMatch[1].trim();
                rhsRaw = azNeceMatch[2].trim();
            } else {
                // 3. AZ: "<val> <from>-i <to>-ə çevir"
                const azCevirMatch = cleaned.match(/^(.+?)\s+([^\s]+?)\s+çevir$/i);
                if (azCevirMatch) {
                    lhsRaw = azCevirMatch[1].trim();
                    rhsRaw = azCevirMatch[2].trim();
                }
            }
        }

        if (!lhsRaw || !rhsRaw) return null;
        // Skip algebraic equations with variables like "2x + 5 = 13" or "y = kx"
        if (/(?:^|[\d\s])x\b/i.test(lhsRaw) && /=/.test(cleaned)) return null;

        let valueInput = null;
        let fromResolved = null;

        // Check DMS source expression like "45° 30' 15\"" or "45d 30m 15s"
        const dmsCheck = lhsRaw.match(/^([+-]?\d+(?:\.\d+)?\s*[°d]\s*\d+(?:\.\d+)?\s*[′'m](?:\s*\d+(?:\.\d+)?\s*[″"s])?)$/i);
        if (dmsCheck) {
            valueInput = dmsCheck[1].trim();
            fromResolved = resolveUnitAlias('DMS', 'angle');
        } else if (/°\s*$/.test(lhsRaw)) {
            const numPart = lhsRaw.replace(/°\s*$/, '').trim();
            if (/^[+-]?\d+(?:\.\d+)?$/.test(numPart)) {
                valueInput = parseFloat(numPart);
                fromResolved = resolveUnitAlias('DEG', 'angle');
            }
        }

        if (!fromResolved) {
            // Split LHS into numeric/pi expression + unit token
            const lhsParts = lhsRaw
                .replace(/π/g, 'pi')
                .match(/^([+-]?(?:\d+(?:\.\d+)?(?:\s*[*/]\s*\d+(?:\.\d+)?)?|(?:\d+(?:\.\d+)?\s*\*?\s*)?pi(?:\s*\/\s*\d+(?:\.\d+)?)?))\s*[-']?\s*(.+)$/i);
            if (!lhsParts) return null;

            const valStr = lhsParts[1].trim();
            const unitStr = lhsParts[2].trim();
            fromResolved = resolveUnitAlias(unitStr);
            if (!fromResolved) return null;

            if (/pi/i.test(valStr)) {
                try {
                    const exprNorm = valStr.replace(/(\d)\s*pi/gi, '$1*pi');
                    valueInput = mc.evaluate(exprNorm, { angleMode: 'RAD' });
                } catch {
                    return null;
                }
            } else if (/[*/]/.test(valStr)) {
                try {
                    valueInput = mc.evaluate(valStr, { angleMode: 'RAD' });
                } catch {
                    return null;
                }
            } else {
                valueInput = parseFloat(valStr);
            }
        }

        if (!fromResolved) return null;
        if (typeof valueInput === 'number' && !isFinite(valueInput)) return null;

        // Clean trailing "dir/dır/dur/dür" or target words on RHS
        const rhsClean = rhsRaw.replace(/\s+(?:edir|olur)$/i, '').trim();
        const toResolved = resolveUnitAlias(rhsClean, fromResolved.category.id);
        if (!toResolved || toResolved.category.id !== fromResolved.category.id) return null;

        const res = mc.convertUnit(valueInput, fromResolved.unit.id, toResolved.unit.id, fromResolved.category.id);
        if (!res || !res.ok) return null;

        const ss = getStepSolver();
        const solved = (ss && typeof ss.solveUnitConversion === 'function')
            ? ss.solveUnitConversion(valueInput, fromResolved.unit.id, toResolved.unit.id, fromResolved.category.id, l)
            : null;

        const fromDisplay = res.fromUnit === 'DMS' ? res.value : `${res.value} ${res.fromSymbol}`;
        const toDisplay = res.toUnit === 'DMS' ? res.formattedResult : `${res.formattedResult} ${res.toSymbol}`;
        const catName = l === 'az' ? res.categoryAz : res.categoryEn;

        const lines = [`${fromDisplay} = ${toDisplay}`];
        if (res.angleSummary && res.angleSummary.piMultiple && res.toUnit === 'RAD') {
            lines[0] += `  (${res.angleSummary.piMultiple} rad)`;
        }
        if (res.formula) {
            lines.push(`${ui('u93', 'Ratio', 'Əmsal', (typeof lang !== 'undefined' ? lang : undefined))}: ${res.formula}`);
        }
        if (solved && Array.isArray(solved.steps) && solved.steps.length > 0 && solved.steps[0].explanation) {
            lines.push(solved.steps[0].explanation);
        }

        return {
            intent: 'unit_conversion',
            normalizedQuery: `${fromDisplay} -> ${res.toSymbol}`,
            lang: l,
            title: ui('u94', `Unit Conversion (${catName})`, `Vahid Çevirməsi (${catName})`, (typeof lang !== 'undefined' ? lang : undefined)),
            replyText: lines.join('\n'),
            conversion: res,
            actions: [
                {
                    type: 'openConverter',
                    label: tr('guideOpenConverter', 'Vahid Çeviricisində Aç', 'Open in Unit Converter', l),
                    payload: {
                        tab: 'converter',
                        category: res.category,
                        fromUnit: res.fromUnit,
                        toUnit: res.toUnit,
                        value: res.fromUnit === 'DMS' ? res.value : res.numericValue
                    }
                }
            ]
        };
    }

    function parseFactorizationQuery(rawQuery, lang = null, opts = {}) {
        const mc = getMathCore();
        if (!mc) return null;

        const l = getActiveLang(lang);
        const raw = String(rawQuery || '').trim();
        if (!raw) return null;

        const normStr = normalizeDecimalCommas(raw)
            .replace(/×/g, '*')
            .replace(/−/g, '-')
            .replace(/²/g, '^2')
            .replace(/³/g, '^3')
            .replace(/[?!]+$/g, '')
            .trim();

        // 1. Integer prime factorization (e.g. "24 sadə vuruqlara ayır", "prime factorize 60")
        if (/(sadə\s*vuruq|prime\s*factor)/i.test(normStr) && typeof mc.primeFactorize === 'function') {
            const ints = extractNumbers(normStr).map(n => Math.abs(Math.round(n))).filter(n => n >= 2);
            if (ints.length >= 1 && !/[a-zA-Z]\s*\^|\bx\b|\by\b/.test(normStr)) {
                const n = ints[0];
                const factors = mc.primeFactorize(n);
                if (Array.isArray(factors) && factors.length > 0) {
                    const rhs = factors.map(f => f.power > 1 ? `${f.prime}${toSuperscript(String(f.power))}` : String(f.prime)).join(' × ');
                    return {
                        intent: 'factorization',
                        normalizedQuery: String(n),
                        lang: l,
                        title: ui('u95', 'Prime Factorization', 'Sadə Vuruqlara Ayırma', (typeof lang !== 'undefined' ? lang : undefined)),
                        replyText: `${n} = ${rhs}`,
                        actions: [
                            {
                                type: 'fillModule',
                                label: ui('u96', 'Open in Number Theory', 'Ədədlər Bölməsində Aç', (typeof lang !== 'undefined' ? lang : undefined)),
                                payload: {
                                    tab: 'statistics',
                                    subtab: 'numbertheory',
                                    inputs: { gcdLcmInput: String(n) },
                                    solverFn: 'calcGcdLcm'
                                }
                            }
                        ]
                    };
                }
            }
        }

        // 2. Polynomial factorization (e.g. "vuruqlara ayır x^2 - 9", "factor x^2 - 5x + 6", or implicit degree >= 2 polynomial)
        const hasFactorCmd = /(vuruq\w*\s*ay[ıi]r|vuruqlara\s*ayırma|factoriz|factor\s+out|\bfactor\b)/i.test(normStr);
        const allowImplicit = Boolean(opts && opts.allowImplicitPolynomial)
            && !/=/.test(normStr)
            && /^[\s\d.+\-*^()xX]+$/.test(normStr)
            && /[xX]\s*\^\s*[2-9]|[xX]\s*\*?\s*[xX]/.test(normStr);
        if ((!hasFactorCmd && !allowImplicit) || typeof mc.factorPolynomial !== 'function') return null;

        let expr = normStr
            .replace(/\b(zəhmət\s+olmasa|please|çoxhədlisini|çoxhədlini|ifadəsini|polynomial|expression)\b/gi, ' ')
            .replace(/\b(vuruqlara\s*ayırma|vuruqlara\s*ayır\w*|vuruqlarına\s*ayır\w*|factorization|factorize|factor\s+out|factor|of)\b/gi, ' ')
            .replace(/^[\s:=-]+|[\s:=-]+$/g, '')
            .replace(/\s+/g, ' ')
            .trim();

        if (!expr || !/[a-zA-Z]/.test(expr)) return null;

        const res = mc.factorPolynomial(expr);
        if (!res || !res.ok) return null;
        if (!hasFactorCmd && (!res.degree || res.degree < 2)) return null;

        const ss = getStepSolver();
        const solved = (ss && typeof ss.solveFactorization === 'function')
            ? ss.solveFactorization(expr, l)
            : null;

        const lines = [`${res.normalized} = ${res.factored}`];
        if (res.irreducible) {
            lines.push(ui('u97', 'This polynomial is irreducible over ℝ (cannot be factored further with real coefficients).', 'Bu çoxhədli həqiqi ədədlər çoxluğunda (ℝ) daha kiçik vuruqlara ayrılmır.', (typeof lang !== 'undefined' ? lang : undefined)));
        } else if (solved && Array.isArray(solved.steps) && solved.steps.length > 0) {
            const stepSummary = solved.steps
                .slice(0, -1)
                .map(s => `${s.title}: ${s.formula}`)
                .join('\n');
            if (stepSummary) lines.push(stepSummary);
        }

        return {
            intent: 'factorization',
            normalizedQuery: res.normalized,
            lang: l,
            title: tr('guideBotFactorTitle', 'Vuruqlara Ayırma', 'Polynomial Factorization', l),
            replyText: lines.join('\n'),
            factorization: res,
            actions: [
                {
                    type: 'openFactorization',
                    label: tr('guideOpenFactorization', 'Vuruqlara Ayırmada Aç', 'Open in Factorization', l),
                    payload: {
                        tab: 'algebra',
                        subtab: 'factorization',
                        expr: res.normalizedAscii || expr
                    }
                },
                {
                    type: 'relatedFormulas',
                    isSecondaryChip: true,
                    label: ui('u98', 'Related Formulas', 'Əlaqəli düsturlar', (typeof lang !== 'undefined' ? lang : undefined)),
                    payload: {
                        query: ui('u99', 'algebra formulas', 'cəbr düsturları', (typeof lang !== 'undefined' ? lang : undefined)),
                        category: 'algebra'
                    }
                }
            ]
        };
    }

    /* =====================================================================
       E. CONTEXTUAL FOLLOW-UP CHIPS GENERATOR (v1.6.0)
       ===================================================================== */
    function getFollowUpChipList(key, lang, enList, azList) {
        const activeLang = getActiveLang(lang);
        const fallback = activeLang === 'az' ? azList : enList;
        const strings = getUiStrings();
        if (strings && typeof strings.getChips === 'function') {
            const localized = strings.getChips(key, activeLang);
            if (Array.isArray(localized) && localized.length) {
                const valid = localized.filter(x => typeof x === 'string' && x.trim().length > 0);
                if (valid.length === localized.length) return valid;
            }
        }
        return Array.isArray(fallback) ? fallback.slice() : [];
    }

    function getFollowUpChips(responseObj, lang = null) {
        const r = responseObj || {};
        const l = getActiveLang(lang || r.lang);
        const intent = r.intent || '';
        const textHint = `${r.normalizedQuery || ''} ${r.title || ''} ${r.replyText || ''}`.toLowerCase();

        // 1. After unit conversion
        if (intent === 'unit_conversion' || /(vahid|çevir|unit|convert|dms|radian|grad|paskal|pascal|kpa|atm|joule|coul)/.test(textHint)) {
            return getFollowUpChipList('chip_unit', l, ['5 km to m', '180 deg to rad', '45° 30\' 15" to deg'], ['5 km neçə metrdir?', '180 deg -> rad', '45° 30\' 15" -> deg']);
        }

        // 1b. After polynomial factorization
        if (intent === 'factorization' || /(vuruq|çoxhədli|factor|polynomial|grouping)/.test(textHint)) {
            return getFollowUpChipList('chip_factor', l, ['factor x^2 - 9', 'factor x^3 + 8', 'factor x^2 - 5x + 6'], ['vuruqlara ayır x² - 9', 'vuruqlara ayır x³ + 8', 'vuruqlara ayır x² - 5x + 6']);
        }

        // 1c. After angle mode explanation or conversion
        if (intent === 'angle_diagnostic' || intent === 'angle_info' || r.diagnostic) {
            return getFollowUpChipList('chip_angle', l, ['Difference between DEG and RAD?', 'What is sin(30°)?', 'How many degrees is π radians?'], ['DEG və RAD fərqi nədir?', 'sin(30°) neçə edir?', 'π radian neçə dərəcədir?']);
        }

        // 2. After trigonometry evaluation or trig formula lookup
        if (/(sin|cos|tan|cot|triqonometr|trigonometr)/.test(textHint)) {
            return getFollowUpChipList('chip_trig', l, ['Calculate cos(60°)', 'Law of Sines', 'Pythagorean Identity'], ['cos(60°) hesabla', 'Sinuslar teoremi', 'Əsas triqonometrik eynilik']);
        }

        // 3. Geometry responses
        if (
            (r.wordProblem && r.wordProblem.category === 'geometry') ||
            /(üçbucaq|konus|silindr|dairə|kürə|heron|triangle|cone|sphere|circle|geometry)/.test(textHint)
        ) {
            return getFollowUpChipList('chip_geo', l, ['Cone volume formula', "Heron's area formula", 'Circle area formula'], ['Konusun həcmi', 'Heron sahə düsturu', 'Dairənin sahəsi']);
        }

        // 4. Algebra / Equations / Quadratic
        if (
            intent === 'equation' ||
            (r.wordProblem && r.wordProblem.category === 'algebra') ||
            /(kvadrat|viyet|diskriminant|quadratic|vieta|discriminant)/.test(textHint)
        ) {
            return getFollowUpChipList('chip_algebra', l, ["Vieta's formulas", 'Discriminant formula', 'quadratic a=1 b=-5 c=6'], ['Viyet teoremi', 'Diskriminant düsturu', 'a=1, b=-5, c=6 kvadrat tənlik']);
        }

        // 5. Calculus
        if (/(limit|törəmə|inteqral|derivative|integral|euler)/.test(textHint)) {
            return getFollowUpChipList('chip_calc', l, ['First fundamental limit', 'Power derivative rule', 'Definite integral rule'], ['Birinci görkəmli limit', 'Qüvvət funksiyasının törəməsi', 'Müəyyən inteqral']);
        }

        // 6. General / Arithmetic / Statistics fallback
        return getFollowUpChipList('chip_general', l, ['Calculate sin(30°)', 'mean of 10, 20, 30, 40', 'trigonometric formulas'], ['sin(30°) hesabla', 'orta qiymət: 10, 20, 30, 40', 'triqonometrik düsturlar']);
    }

    /* =====================================================================
       MAIN INTENT PIPELINE (v1.6.0: Math Eval Prioritized Before Keywords)
       ===================================================================== */
    function processQuery(rawQuery, context = {}) {
        const lang = getActiveLang(context.lang);
        const angleMode = (context.angleMode || getCurrentAngleMode() || 'DEG').toUpperCase();
        const norm = normalizeQuery(rawQuery);
        const mc = getMathCore();

        const finalize = (obj) => {
            if (!Array.isArray(obj.followUps)) {
                obj.followUps = getFollowUpChips(obj, lang);
            }
            return obj;
        };

        if (!norm.cleaned) {
            return finalize({
                intent: 'fallback',
                lang,
                title: ui('u100', 'GuideBot 3.0', 'Bələdçi 3.0', (typeof lang !== 'undefined' ? lang : undefined)),
                replyText: ui('u101', 'Ask a math expression, word problem, or formula name.', 'Riyazi misal, mətn məsələsi və ya düstur adı yazın.', (typeof lang !== 'undefined' ? lang : undefined)),
                actions: []
            });
        }

        const lowCleaned = norm.cleaned.toLowerCase();

        // 0. Direct Navigation to Formula Hub ("Ağıllı düstur mərkəzi", "Formula Hub")
        if (/(ağıllı düstur|düsturlar? mərkəzi|formula\s*hub)/i.test(lowCleaned)) {
            return finalize({
                intent: 'formula_hub_nav',
                normalizedQuery: norm.cleaned,
                lang,
                title: ui('u102', 'Smart Formula Hub', 'Ağıllı Düstur Mərkəzi', (typeof lang !== 'undefined' ? lang : undefined)),
                replyText: ui('u103', 'Open Formula Hub to browse bilingual Algebra, Trigonometry, Geometry & Calculus templates and inject them into the Calculator.', 'Cəbr, Triqonometriya, Həndəsə və Analiz üzrə hazır şablonları görmək və redaktora ötürmək üçün Düsturlar bölməsinə keçin.', (typeof lang !== 'undefined' ? lang : undefined)),
                actions: [
                    {
                        type: 'openModule',
                        label: ui('u104', 'Open Formulas', 'Düsturlara keç', (typeof lang !== 'undefined' ? lang : undefined)),
                        payload: { tab: 'formulas' }
                    }
                ]
            });
        }

        // 1A. Specific Angle Education Questions ("DEG və RAD fərqi nədir?", "π radian neçə dərəcədir?")
        if (/(deg.*rad|rad.*deg).*(fərq|nədir|difference|what)|difference between deg and rad/i.test(lowCleaned)) {
            return finalize({
                intent: 'angle_info',
                normalizedQuery: norm.cleaned,
                lang,
                title: ui('u105', 'DEG vs RAD Angle Modes', 'DEG və RAD Fərqi Nədir?', (typeof lang !== 'undefined' ? lang : undefined)),
                replyText: ui('u106', 'A full circle is 360° in Degrees (DEG) and 2π radians in Radians (RAD), so 180° = π rad. Use DEG for angles like sin(30°), and RAD for π expressions like sin(π/2).', 'Tam çevrə Dərəcə (DEG) rejimində 360°, Radian (RAD) rejimində isə 2π radiandır (180° = π rad). sin(30°) üçün DEG, sin(π/2) üçün RAD seçin.', (typeof lang !== 'undefined' ? lang : undefined)),
                actions: [
                    {
                        type: 'switchAngleMode',
                        label: angleMode === 'RAD' ? (ui('u52', 'Switch to DEG', 'DEG rejiminə keç', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u50', 'Switch to RAD', 'RAD rejiminə keç', (typeof lang !== 'undefined' ? lang : undefined))),
                        payload: { mode: angleMode === 'RAD' ? 'DEG' : 'RAD' }
                    }
                ]
            });
        }

        if (/(π|pi)\s*radian.*(dərəcə|degree)|(how many degrees|degrees is).*(π|pi)\s*rad/i.test(lowCleaned)) {
            return finalize({
                intent: 'angle_info',
                normalizedQuery: 'pi rad -> 180 deg',
                lang,
                title: ui('u107', 'π Radians in Degrees', 'π Radian Neçə Dərəcədir?', (typeof lang !== 'undefined' ? lang : undefined)),
                replyText: ui('u108', 'π radians = 180° (exact half-circle). Formula: Degrees = Radians × (180 / π). Therefore π/2 = 90°, π/3 = 60°, π/6 = 30°.', 'π radian tam olaraq 180°-dir (yarım çevrə). Çevirmə düsturu: Dərəcə = Radian × (180 / π). Məsələn: π/2 = 90°, π/3 = 60°, π/6 = 30°.', (typeof lang !== 'undefined' ? lang : undefined)),
                actions: []
            });
        }

        // 1B. Why didn't trig expression give expected answer ("niyə sin(90) 1 vermir?")
        const angleDiagQuestion = diagnoseAngleMode(null, angleMode, norm.cleaned, lang);
        if (angleDiagQuestion && /(niyə|why|vermir|not\s+1|səhv|düzgün deyil)/.test(lowCleaned)) {
            return finalize({
                intent: 'angle_diagnostic',
                normalizedQuery: norm.exprReady,
                lang,
                title: ui('u109', 'Angle Mode Diagnostic', 'Bucaq Rejimi Diaqnostikası', (typeof lang !== 'undefined' ? lang : undefined)),
                replyText: angleDiagQuestion.reason,
                diagnostic: angleDiagQuestion,
                actions: [
                    {
                        type: 'switchAngleMode',
                        label: angleDiagQuestion.buttonLabel,
                        payload: { mode: angleDiagQuestion.suggestedMode, expr: angleDiagQuestion.expr }
                    }
                ]
            });
        }

        // 1C. Scientific & Angle Unit Conversion ("5 km neçə metrdir?", "180 deg to rad", "45° 30' 15\" to deg")
        const unitRes = parseUnitConversionQuery(rawQuery, lang);
        if (unitRes) {
            return finalize(unitRes);
        }

        // 1D. Polynomial & Integer Prime Factorization ("vuruqlara ayır x^2 - 9", "factor x^2 - 5x + 6")
        const factorRes = parseFactorizationQuery(rawQuery, lang);
        if (factorRes) {
            return finalize(factorRes);
        }

        // 2A. Function (y = kx, y = x³) vs. Multi-Variable Equation (a + b = 7, 2x + 3y = 12) Classifier
        const clsRes = classifyFunctionOrEquation(rawQuery, lang);
        if (clsRes) {
            if (clsRes.kind === 'function') {
                return finalize({
                    intent: 'function',
                    normalizedQuery: clsRes.graphExpr,
                    lang,
                    title: clsRes.title,
                    replyText: clsRes.summary,
                    fnClass: clsRes.fnClass,
                    actions: [
                        {
                            type: 'openGraph',
                            label: ui('u110', 'Plot on Graph', 'Qrafikdə çək', (typeof lang !== 'undefined' ? lang : undefined)),
                            payload: { expr: clsRes.plotFallback || clsRes.graphExpr }
                        }
                    ]
                });
            }
            if (clsRes.kind === 'two_var_equation') {
                return finalize({
                    intent: 'two_var_equation',
                    normalizedQuery: norm.cleaned,
                    lang,
                    title: clsRes.title,
                    replyText: clsRes.summary,
                    twoVarEquation: clsRes,
                    actions: []
                });
            }
        }

        // 2B. Word-Problem Analyzer (Geometry w/ unit stripping / Quadratic / GCD-LCM / Statistics)
        const wp = analyzeWordProblem(rawQuery, lang);
        if (wp) {
            return finalize({
                intent: 'word_problem',
                normalizedQuery: norm.exprReady,
                lang,
                title: wp.title,
                replyText: wp.summary,
                wordProblem: wp,
                actions: [
                    {
                        type: 'fillModule',
                        label: ui('u111', 'Fill & Solve in Module', 'Modulda Doldur və Həll Et', (typeof lang !== 'undefined' ? lang : undefined)),
                        payload: wp.target
                    }
                ]
            });
        }

        // 3. Single-Variable Equation with '=' and variable x (e.g. "2x + 5 = 13", "x^2 - 5x + 6 = 0")
        const eqRes = parsePolynomialEquation(rawQuery, lang);
        if (eqRes) {
            const actions = [];
            if (eqRes.degree >= 1) {
                actions.push({
                    type: 'openAlgebra',
                    label: ui('u112', 'Open in Algebra', 'Cəbr modulunda aç', (typeof lang !== 'undefined' ? lang : undefined)),
                    payload: { a: eqRes.a, b: eqRes.b, c: eqRes.c, degree: eqRes.degree }
                });
            }
            return finalize({
                intent: 'equation',
                normalizedQuery: norm.exprReady,
                lang,
                title: ui('u113', 'Equation Solution', 'Tənliyin Həlli', (typeof lang !== 'undefined' ? lang : undefined)),
                replyText: eqRes.summary,
                equation: eqRes,
                actions
            });
        }

        // 3B. Place-Value & Decimal Grouping Mode (e.g. "555", "276.7 + 35.86")
        const pvRes = analyzePlaceValue(rawQuery, lang);
        if (pvRes) {
            const exprForCalc = pvRes.expr || String(pvRes.value);
            return finalize({
                intent: 'place_value',
                normalizedQuery: exprForCalc,
                lang,
                title: pvRes.title,
                result: pvRes.result !== undefined ? pvRes.result : pvRes.value,
                placeValue: pvRes,
                replyText: pvRes.summary,
                actions: [
                    {
                        type: 'openCalc',
                        label: ui('u114', 'Open in Calculator', 'Kalkulyatora Göndər', (typeof lang !== 'undefined' ? lang : undefined)),
                        payload: { expr: exprForCalc }
                    }
                ]
            });
        }

        // 3C. Implicit Degree >= 2 Polynomial Factorization (e.g. "x^3 + 8", "x^2 - 9")
        const implicitFactorRes = parseFactorizationQuery(rawQuery, lang, { allowImplicitPolynomial: true });
        if (implicitFactorRes) {
            return finalize(implicitFactorRes);
        }

        // 4. Direct Math Evaluation (PRIORITIZED before keyword/FormulaHub lookup!)
        // Handles: sın30, sin30, SIN(30), sin30°, cos(60°) hesabla, 7,2/5?, sqrt25, nthRoot(24, 5)
        const rawCandidate = norm.exprReady;
        const hasDegreeSymbol = /°/.test(rawCandidate);
        const evalCandidate = rawCandidate.replace(/°/g, '').trim();

        if (mc && typeof mc.evaluate === 'function' && /^[\d\s.,+\-*/^()!%√π|a-zA-Z_]+$/.test(evalCandidate)) {
            const hasMathOpOrFunc = /[\d+\-*/^()√|]/.test(evalCandidate);
            if (hasMathOpOrFunc) {
                const effectiveMode = hasDegreeSymbol ? 'DEG' : angleMode;
                try {
                    const val = mc.evaluate(evalCandidate, { angleMode: effectiveMode, lang });
                    if (typeof val === 'number' && isFinite(val)) {
                        let fracObj = null;
                        let fracStr = '';
                        if (typeof mc.toFraction === 'function') {
                            const f = mc.toFraction(val);
                            if (f && f.d > 1 && f.d <= 10000) {
                                fracObj = f;
                                fracStr = `${f.n}/${f.d}`;
                            }
                        }
                        const diag = hasDegreeSymbol ? null : diagnoseAngleMode(evalCandidate, angleMode, rawQuery, lang);
                        const actions = [
                            {
                                type: 'openCalc',
                                label: ui('u114', 'Open in Calculator', 'Kalkulyatora Göndər', (typeof lang !== 'undefined' ? lang : undefined)),
                                payload: {
                                    expr: formatHumanMath(evalCandidate),
                                    forceAngleMode: hasDegreeSymbol ? 'DEG' : null
                                }
                            }
                        ];
                        if (diag) {
                            actions.push({
                                type: 'switchAngleMode',
                                label: diag.buttonLabel,
                                payload: { mode: diag.suggestedMode, expr: evalCandidate }
                            });
                        }

                        // Secondary related formulas chip with strict category filter
                        let relatedQuery = null;
                        let relatedCategory = null;
                        if (/(sin|cos|tan|cot)/i.test(evalCandidate)) {
                            relatedQuery = ui('u115', 'trigonometric formulas', 'triqonometrik düsturlar', (typeof lang !== 'undefined' ? lang : undefined));
                            relatedCategory = 'trigonometry';
                        } else if (/(sqrt|cbrt|nthroot)/i.test(evalCandidate)) {
                            relatedQuery = ui('u99', 'algebra formulas', 'cəbr düsturları', (typeof lang !== 'undefined' ? lang : undefined));
                            relatedCategory = 'algebra';
                        }
                        if (relatedQuery) {
                            actions.push({
                                type: 'relatedFormulas',
                                isSecondaryChip: true,
                                label: ui('u98', 'Related Formulas', 'Əlaqəli düsturlar', (typeof lang !== 'undefined' ? lang : undefined)),
                                payload: { query: relatedQuery, category: relatedCategory }
                            });
                        }

                        const rawDispInput = formatHumanMath(hasDegreeSymbol ? rawCandidate : evalCandidate);
                        const dispInput = (/[×·⋅]/.test(rawQuery) || /\d\s*[xX]\s*\d/.test(rawQuery)) && !/\//.test(rawDispInput)
                            ? rawDispInput.replace(/\s*\*\s*/g, ' × ')
                            : rawDispInput;
                        const hasAbs = /(abs\(|\|)/.test(evalCandidate) || /\|[^|]+\|/.test(rawCandidate);
                        let finalReply = fracStr
                            ? `${dispInput} = ${val}  (${fracStr})`
                            : `${dispInput} = ${val}`;
                        if (hasAbs) {
                            finalReply += ui('u116', '\n\nNote: The absolute value (modulus) of a number represents its distance from zero on the number line and is always non-negative: |x| ≥ 0.', '\n\nİzah: Ədədin modulu (mütləq qiyməti) onun koordinat başlanğıcından məsafəsidir və həmişə mənfi olmayan qiymət alır: |x| ≥ 0.', (typeof lang !== 'undefined' ? lang : undefined));
                        }

                        return finalize({
                            intent: 'arithmetic',
                            normalizedQuery: evalCandidate,
                            lang,
                            title: tr('guideBotResultTitle', 'Nəticə', 'Result', lang),
                            result: val,
                            fraction: fracObj,
                            diagnostic: diag,
                            replyText: finalReply,
                            actions
                        });
                    }
                } catch {
                    // Fall through to Topic / FormulaHub search
                }
            }
        }

        // 5A. Prioritize direct 2D/3D Geometry Shape Topics (e.g. "Trapesiya") before general formula cards
        const isPureShapeQuery = /(trapesiya|kvadrat|kub\b|konus|kürə|silindr|dairə|üçbucaq|trapezoid|square|cube|cone|sphere|cylinder|circle|triangle)/i.test(lowCleaned)
            && !/(düstur|formula|teorem|theorem|tənlik|equation)/i.test(lowCleaned);
        if (isPureShapeQuery) {
            const shapeTopics = searchTopics(norm.cleaned, lang);
            if (shapeTopics.length > 0 && shapeTopics[0].tab === 'geometry') {
                return finalize({
                    intent: 'topic',
                    normalizedQuery: norm.exprReady,
                    lang,
                    title: shapeTopics[0].title,
                    replyText: shapeTopics[0].desc,
                    topics: shapeTopics,
                    actions: [
                        {
                            type: 'openModule',
                            label: ui('u117', 'Open Module', 'Bölməyə keç', (typeof lang !== 'undefined' ? lang : undefined)),
                            payload: { tab: shapeTopics[0].tab, subtab: shapeTopics[0].subtab, shape: shapeTopics[0].shape }
                        }
                    ]
                });
            }
        }

        // 5B. FormulaHub Query Bridge (with strict category filtering)
        const formulaMatches = findFormulaMatches(rawQuery, lang, context.category || null);
        if (formulaMatches.length > 0) {
            return finalize({
                intent: 'formula_hub',
                normalizedQuery: norm.exprReady,
                lang,
                title: ui('u118', 'Matching Formulas', 'Uyğun Düsturlar', (typeof lang !== 'undefined' ? lang : undefined)),
                replyText: ui('u119', `Found ${formulaMatches.length} formula(s) from Formula Hub.`, `Düstur Mərkəzindən ${formulaMatches.length} uyğun düstur tapıldı.`, (typeof lang !== 'undefined' ? lang : undefined)),
                formulas: formulaMatches,
                actions: formulaMatches.map(f => ({
                    type: 'insertFormula',
                    label: f.actionType === 'editor'
                        ? (ui('u120', 'Insert to Editor', 'Redaktora Ötür', (typeof lang !== 'undefined' ? lang : undefined)))
                        : (ui('u121', 'Open Module', 'Modula Keç', (typeof lang !== 'undefined' ? lang : undefined))),
                    payload: { id: f.id }
                }))
            });
        }

        // 6. Fallback to Offline Curriculum TOPICS Search
        const topics = searchTopics(norm.cleaned, lang);
        if (topics.length > 0) {
            return finalize({
                intent: 'topic',
                normalizedQuery: norm.exprReady,
                lang,
                title: topics[0].title,
                replyText: topics[0].desc,
                topics,
                actions: [
                    {
                        type: 'openModule',
                        label: ui('u117', 'Open Module', 'Bölməyə keç', (typeof lang !== 'undefined' ? lang : undefined)),
                        payload: { tab: topics[0].tab, subtab: topics[0].subtab, shape: topics[0].shape }
                    }
                ]
            });
        }

        return finalize({
            intent: 'fallback',
            normalizedQuery: norm.exprReady,
            lang,
            title: ui('u122', 'No exact match found', 'Uyğun nəticə tapılmadı', (typeof lang !== 'undefined' ? lang : undefined)),
            replyText: ui('u123', 'Try an expression (e.g. "sin30°", "7,2/5?"), unit conversion ("5 km to m"), factorization ("factor x^2 - 9"), an equation ("x^2 - 5x + 6 = 0"), or "trigonometric formulas".', 'Misal ("sin30°", "7,2/5?"), vahid çevirməsi ("5 km neçə metrdir?"), vuruqlara ayırma ("vuruqlara ayır x^2 - 9"), tənlik ("x^2 - 5x + 6 = 0") və ya "triqonometrik düsturlar" yazın.', (typeof lang !== 'undefined' ? lang : undefined)),
            actions: []
        });
    }

    /* =====================================================================
       SOCRATIC DIAGNOSTICS (STEP EXPLAINER & ERROR DIAGNOSTICS)
       ===================================================================== */
    function formatSocraticTitle(baseTitle, expression) {
        const exprDisplay = formatContextBannerExpr(expression) || formatHumanMath(expression);
        if (!exprDisplay) return baseTitle;
        return `${exprDisplay} — ${baseTitle}`;
    }

    function buildSocraticStepExplanation(stepObj, expression = '', lang = null) {
        const l = getActiveLang(lang);
        const title = formatHumanMath(String((stepObj && stepObj.title) || ''));
        const humanExpr = formatHumanMath(expression);
        const low = title.toLowerCase();
        const withExprTitle = (baseTitle) => formatSocraticTitle(baseTitle, expression);

        if (/qarışıq|mixed/.test(low)) {
            return {
                title: withExprTitle(ui('u124', 'Why convert a mixed number first?', 'Niyə əvvəlcə düzgün olmayan kəsrə çeviririk?', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u125', `Great question! Multiplication and division act on the entire quantity. By rewriting a whole number + fraction as one improper fraction (whole × denominator + numerator), we put both parts over a single denominator so every operation applies uniformly without splitting terms.`, `Əla sualdır! Vurma və bölmə əməlləri kəsrin bütün qiymətinə təsir edir. Qarışıq ədədi (tam × məxrəc + sürət) vahid düzgün olmayan kəsrə çevirdikdə bütün hissələr eyni məxrəcə gəlir və hesab xətası ehtimalı sıfıra enir.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/ortaq məxrəc|common denominator|əbob|gcd|əkob|lcm|ixtisar|simplify/.test(low)) {
            return {
                title: withExprTitle(ui('u126', 'Why use LCM / GCD with fractions?', 'Kəsrlərdə niyə ƏKOB / ƏBOB istifadə olunur?', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u127', `Think of fractions like slices of different sizes: you can only add or subtract halves and thirds once they share the same slice size (LCM). Simplifying by GCD keeps the ratio identical while reducing numbers to their cleanest form.`, `Kəsrləri müxtəlif ölçülü dilimlər kimi düşünün: 1/2 və 1/3-ü yalnız eyni ölçüyə (ortaq məxrəcə — ƏKOB) gətirdikdə toplamaq və ya çıxmaq olar. ƏBOB ilə ixtisar isə kəsrin qiymətini dəyişmədən ən sadə şəklinə salır.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/pemdas|struktur|structure|ardıcıllıq|precedence|order of/.test(low)) {
            return {
                title: withExprTitle(ui('u128', 'Why follow PEMDAS order?', 'Niyə PEMDAS ardıcıllığı tətbiq olunur?', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u129', `PEMDAS guarantees every mathematician gets the exact same answer for ${humanExpr || 'this expression'}. Parentheses group priority parts first, then powers/roots (repeated multiplication), then ×/÷, and finally +/−.`, `PEMDAS qaydası ${humanExpr || 'bu ifadə'} üçün bütün dünyada eyni nəticənin alınmasını təmin edir: əvvəlcə mötərizələr, sonra qüvvətlər/köklər, ardınca vurma/bölmə, sonda isə toplama/çıxma icra edilir.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/kök|root|nth|dərəcədən/.test(low)) {
            return {
                title: withExprTitle(ui('u130', 'How does root degree control signs?', 'Kök dərəcəsi işarəyə necə təsir edir?', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u131', `An even root (like √) requires a non-negative radicand in real numbers because any real number squared is ≥ 0. An odd root (like ∛) preserves negative signs because (−a)³ = −(a³)!`, `Cüt dərəcəli kök (məsələn √) həqiqi ədədlərdə mənfi ola bilməz, çünki hər hansı ədədin kvadratı ≥ 0 olur. Tək dərəcəli kök (∛) isə mənfini qoruyur, çünki (−2)³ = −8 edir!`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/triqonometrik|trig|angle|bucaq/.test(low)) {
            return {
                title: withExprTitle(ui('u132', 'Angle mode awareness (DEG vs RAD)', 'Bucaq rejimi (DEG və RAD fərqi)', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u133', `Remember that 180° equals π radians. Always check whether the badge at the top of the display says DEG or RAD before evaluating trig functions.`, `Unutmayın ki, 180° = π radian deməkdir. Triqonometrik hesablamadan əvvəl ekranın yuxarısındakı DEG və ya RAD nişanını yoxlamaq vacibdir.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/faiz|percentage/.test(low)) {
            return {
                title: withExprTitle(ui('u134', 'How does calculator percentage work?', 'Kalkulyatorda faiz necə hesablanır?', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u135', `In "A + B%", B% means B percent of the base A (A × B / 100), so 100 + 20% adds 20 to get 120. When isolated like (20%), it evaluates simply as 0.2.`, `"A + B%" yazılışında B% əsas A ədədinin B faizi deməkdir (A × B / 100), məsələn 100 + 20% = 120. Tək (20%) yazıldıqda isə sadəcə 0.2 kimi hesablanır.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/vuruq|kvadratlar fərqi|kublar|qruplaşdırma|tam kvadrat|factor|common factor|difference of squares|cubes|grouping|irreducible/.test(low)) {
            return {
                title: withExprTitle(ui('u136', 'Why factor polynomials step by step?', 'Niyə çoxhədlini mərhələli vuruqlara ayırırıq?', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u137', `Always extract the Greatest Common Factor (GCF) first so the remaining polynomial has smaller coefficients and lower degree. Then check algebraic identities (a²−b², a³±b³), quadratic trinomials, or 4-term grouping.`, `Əvvəlcə ortaq vuruğu mötərizə xaricinə çıxarmaq əmsalları kiçildir və gizli müxtəsər vurma düsturlarını (a²−b², a³±b³) görməyi asanlaşdırır. Sonra kvadrat üçhədli və ya qruplaşdırma tətbiq olunur.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/çevirmə|dms|onluq dərəcə|dərəcədən|conversion|decimal degrees|d° m′ s″/.test(low)) {
            return {
                title: withExprTitle(ui('u138', 'How does SI / angle unit conversion work?', 'Vahid və bucaq çevirməsi necə işləyir?', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u139', `Every category converts through an exact SI or degree base unit (e.g. meters, kilograms, degrees): multiply by the source factor to reach the base unit, then divide by the target factor. For DMS, 1° = 60′ = 3600″.`, `Hər kateqoriyada vahidlər baza vahidi (metr, kiloqram, dərəcə) üzərindən çevrilir: əvvəlcə mənbə əmsalına vurub baza qiyməti tapılır, sonra hədəf vahidin əmsalına bölünür. DMS üçün 1° = 60′ = 3600″ qəbul edilir.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }

        const rawExp = (stepObj && stepObj.explanation) ? formatHumanMath(stepObj.explanation) : '';
        return {
            title: withExprTitle(title || ui('uStepInsight', 'Step Insight', 'Addımın İzahı', l)),
            body: rawExp || (ui('u140', 'Each step transforms the expression equivalently so the final numerical value stays exact.', 'Hər bir addım ifadəni ekvivalent formada sadələşdirir və yekun qiymətin dəqiqliyini qoruyur.', (typeof lang !== 'undefined' ? lang : undefined)))
        };
    }

    function buildSocraticErrorDiagnosis(errorMsg, expression = '', lang = null) {
        const l = getActiveLang(lang);
        const msg = String(errorMsg || '').toLowerCase();
        const humanExpr = formatHumanMath(expression);
        const withExprTitle = (baseTitle) => formatSocraticTitle(baseTitle, expression);

        if (/(sıfıra bölmə|division by zero|div_zero)/.test(msg)) {
            return {
                title: withExprTitle(ui('u141', 'Why is division by zero undefined?', 'Niyə sıfıra bölmək olmaz?', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u142', `Think of a ÷ b = c as "what number c times b equals a?" If b = 0, then c × 0 is always 0 — so no finite number can ever work when a ≠ 0! Fix: check your denominator (${humanExpr || 'expr'}) and make sure it is non-zero.`, `a ÷ b = c yazılışı "hansı c ədədini b-yə vursaq a alınar?" deməkdir. Əgər b = 0 olarsa, c × 0 həmişə 0 verər! İfadənin məxrəcini yoxlayın və sıfırdan fərqli qiymət daxil edin.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/(diskriminant|discriminant|d < 0|d<0|complex)/.test(msg)) {
            return {
                title: withExprTitle(ui('u143', 'Negative Discriminant (D < 0)', 'Mənfi Diskriminant (D < 0)', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u144', `When D = b² − 4ac < 0, √D requires the square root of a negative number. The parabola does not cross the x-axis, so there are two conjugate complex roots instead of real roots.`, `D = b² − 4ac < 0 olduqda √D mənfi ədəddən kök tələb edir. Bu zaman parabola x oxunu kəsmir — həqiqi kök yoxdur, əvəzində iki qoşma kompleks kök alınır.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/(loqarifm|logarithm|log|ln)/.test(msg)) {
            return {
                title: withExprTitle(ui('u145', 'Logarithm Domain Error (x > 0)', 'Loqarifmin Təyin Oblastı (x > 0)', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u146', `A logarithm asks "to what power must the base be raised to get x?" Positive bases raised to any real power are strictly positive, so the argument inside log(...) or ln(...) must be > 0.`, `Loqarifm "əsası neçənci qüvvətə yüksəltsək x alınar?" sualına cavab verir. Müsbət əsasın istənilən həqiqi qüvvəti həmişə > 0 olduğu üçün log/ln arqumenti müsbət olmalıdır.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/(mənfi ədəddən|square root of a negative|sqrt)/.test(msg)) {
            return {
                title: withExprTitle(ui('u147', 'Even Root of a Negative Number', 'Mənfi Ədəddən Cüt Kök', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u148', `In real numbers, squaring any value yields ≥ 0, so √(negative) is undefined here. Tip: for cube or odd roots of negative numbers, long-press √ and use ∛ or ⁿ√□ (e.g. ∛(-8) = −2)!`, `Həqiqi ədədlərdə kvadrat kökaltı ifadə ≥ 0 olmalıdır. Məsləhət: mənfi ədədin tək dərəcəli kökünü (məsələn ∛(-8) = −2) hesablamaq üçün √ düyməsini basılı saxlayıb ∛ və ya ⁿ√□ seçin!`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }
        if (/(mötərizə|parenthes|sintaksis|syntax|operand|çatışmır|missing)/.test(msg)) {
            return {
                title: withExprTitle(ui('u149', 'Syntax or Slot Mismatch', 'Sintaksis və ya Yuva Uyğunsuzluğu', (typeof lang !== 'undefined' ? lang : undefined))),
                body: ui('u150', `Check that every "(" has a matching ")", no operator (+, −, ×, ÷) is left hanging at the end, and every dashed parameter box (□) has a value filled in.`, `Hər "(" mötərizəsinin bağlandığını, sonda boş operator (+, −, ×, ÷) qalmadığını və bütün qırıq xətli parametr yuvalarının (□) doldurulduğunu yoxlayın.`, (typeof lang !== 'undefined' ? lang : undefined))
            };
        }

        return {
            title: withExprTitle(ui('u151', 'Error Diagnostic', 'Xəta Diaqnostikası', (typeof lang !== 'undefined' ? lang : undefined))),
            body: errorMsg || (ui('u152', 'Check expression values and domain constraints.', 'İfadənin qiymətlərini və təyin oblastını yoxlayın.', (typeof lang !== 'undefined' ? lang : undefined)))
        };
    }

    /* =====================================================================
       BROWSER DOM CONTROLLER: PERSISTENT CHAT, EDGE HANDLE / CIRCLE SWITCHER
       ===================================================================== */
    const FAB_POS_KEY = 'math_engine_az_guide_fab_pos';
    const HISTORY_KEY = 'math_engine_az_guide_history';
    const TRIGGER_STYLE_KEY = 'math_engine_az_guide_style'; // 'edge_handle' | 'floating_circle'
    const MAX_CHAT_HISTORY = 50;

    let isOpen = false;
    let selectedTopicId = null;
    let chatMessages = [];
    let suppressNextTriggerClick = false;
    let activeContextExpr = '';
    let activeContextResult = '';

    function loadChatHistory() {
        if (typeof localStorage === 'undefined') return [];
        try {
            const raw = localStorage.getItem(HISTORY_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed.slice(-MAX_CHAT_HISTORY) : [];
        } catch {
            return [];
        }
    }

    function saveChatHistory(messages) {
        if (typeof localStorage === 'undefined') return;
        try {
            const clipped = Array.isArray(messages) ? messages.slice(-MAX_CHAT_HISTORY) : [];
            localStorage.setItem(HISTORY_KEY, JSON.stringify(clipped));
        } catch {}
    }

    function clearChatHistory() {
        chatMessages = [];
        if (typeof localStorage !== 'undefined') {
            try { localStorage.removeItem(HISTORY_KEY); } catch {}
        }
        renderPopover();
    }

    function getTriggerStyle() {
        if (typeof localStorage === 'undefined') return 'edge_handle';
        try {
            const val = localStorage.getItem(TRIGGER_STYLE_KEY);
            return val === 'floating_circle' ? 'floating_circle' : 'edge_handle';
        } catch {
            return 'edge_handle';
        }
    }

    function applyTriggerStyle(style) {
        if (typeof document === 'undefined') return;
        const trigger = document.getElementById('guideBotTrigger');
        const resolved = style === 'floating_circle' ? 'floating_circle' : 'edge_handle';
        if (trigger) {
            const isHandle = resolved === 'edge_handle';
            trigger.classList.toggle('style-edge-handle', isHandle);
            trigger.classList.toggle('style-floating-circle', !isHandle);
            if (isHandle) {
                trigger.style.left = '';
                trigger.style.right = '0px';
                trigger.style.top = '50%';
                trigger.style.bottom = '';
            } else {
                applyFabPosition(trigger, readFabPosition());
            }
        }
        const seg = document.getElementById('guideStyleSegmented');
        if (seg) {
            seg.querySelectorAll('[data-style-val]').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.styleVal === resolved);
            });
        }
    }

    function setTriggerStyle(style) {
        const resolved = style === 'floating_circle' ? 'floating_circle' : 'edge_handle';
        if (typeof localStorage !== 'undefined') {
            try { localStorage.setItem(TRIGGER_STYLE_KEY, resolved); } catch {}
        }
        applyTriggerStyle(resolved);
        return resolved;
    }

    function updateContextBanner(expr, result = '') {
        activeContextExpr = String(expr || '').trim();
        activeContextResult = String(result || '').trim();
        if (isOpen && typeof document !== 'undefined') {
            renderPopover();
        }
    }

    function resolveTabElement(tabId) {
        if (typeof document === 'undefined') return { tabId, btn: null };
        const candidates = tabId === 'converter'
            ? ['converter', 'unit-converter', 'unitconverter', 'units']
            : [tabId];
        for (const id of candidates) {
            const btn = document.querySelector(`.tab-btn[data-tab="${id}"]`);
            if (btn) return { tabId: id, btn };
        }
        return { tabId, btn: null };
    }

    function resolveSubtabElement(sec, subtabId) {
        if (!sec || !subtabId) return null;
        const candidates = subtabId === 'factorization'
            ? ['factorization', 'factor', 'polyfactor']
            : [subtabId];
        for (const id of candidates) {
            const btn = sec.querySelector(`.sub-tab[data-subtab="${id}"]`);
            if (btn) return btn;
        }
        return null;
    }

    function navigateTo(tabId, subtabId) {
        let mappedTab = tabId;
        let mappedSub = subtabId;
        let openConverterPanel = false;
        if (tabId === 'graphing') {
            mappedTab = 'analysis';
            mappedSub = subtabId || 'functions';
        } else if (tabId === 'formulas') {
            mappedTab = 'algebra';
            mappedSub = 'formulas';
        } else if (tabId === 'converter') {
            mappedTab = 'calculator';
            openConverterPanel = true;
        }

        const resolved = resolveTabElement(mappedTab);
        const targetTab = resolved.tabId;
        if (typeof window !== 'undefined' && typeof window.navigateToModule === 'function') {
            window.navigateToModule(openConverterPanel ? 'converter' : targetTab, mappedSub);
            if (mappedSub && typeof document !== 'undefined') {
                const sec = document.getElementById(`sec-${targetTab}`);
                const subBtn = resolveSubtabElement(sec, mappedSub);
                if (subBtn && !subBtn.classList.contains('active')) subBtn.click();
            }
            return;
        }
        if (typeof document === 'undefined') return;
        if (resolved.btn) resolved.btn.click();
        if (openConverterPanel && typeof window !== 'undefined' && typeof window.setCalcConverterView === 'function') {
            window.setCalcConverterView(true);
        }
        if (mappedSub) {
            const sec = document.getElementById(`sec-${targetTab}`);
            const subBtn = resolveSubtabElement(sec, mappedSub);
            if (subBtn) subBtn.click();
        }
    }

    function executeAction(action) {
        if (!action || !action.type) return false;
        const payload = action.payload || {};

        if (typeof window !== 'undefined' && typeof window.triggerHaptic === 'function') {
            window.triggerHaptic();
        }

        if (action.type === 'switchAngleMode') {
            if (typeof window !== 'undefined' && typeof window.setAngleMode === 'function') {
                window.setAngleMode(payload.mode || 'DEG', false);
            } else if (typeof document !== 'undefined') {
                const btn = document.getElementById('angleModeBtn');
                if (btn && btn.textContent.trim() !== (payload.mode || 'DEG')) btn.click();
            }
            if (payload.expr) {
                navigateTo('calculator');
                const ed = getEditor();
                if (ed && typeof ed.setExpression === 'function') {
                    ed.setExpression(payload.expr);
                }
                if (typeof window !== 'undefined' && typeof window.evaluateCalc === 'function') {
                    window.evaluateCalc();
                }
            }
            return true;
        }

        if (action.type === 'openCalc') {
            if (payload.forceAngleMode && typeof window !== 'undefined' && typeof window.setAngleMode === 'function') {
                window.setAngleMode(payload.forceAngleMode, false);
            }
            navigateTo('calculator');
            const ed = getEditor();
            if (ed && typeof ed.setExpression === 'function') {
                ed.setExpression(payload.expr || '');
            }
            if (typeof window !== 'undefined' && typeof window.evaluateCalc === 'function') {
                window.evaluateCalc();
            }
            return true;
        }

        if (action.type === 'relatedFormulas') {
            const q = payload.query || '';
            const res = processQuery(q, {
                angleMode: getCurrentAngleMode(),
                lang: getActiveLang(),
                category: payload.category || null
            });
            pushUserAndBotTurn(q, res);
            return true;
        }

        if (action.type === 'openGraph') {
            navigateTo('graphing', 'functions');
            if (typeof window !== 'undefined') {
                if (typeof window.plotExpressionInGraphingHub === 'function') {
                    window.plotExpressionInGraphingHub(payload.expr || '');
                } else if (typeof window.addExpressionRow === 'function' && payload.expr) {
                    window.addExpressionRow(payload.expr);
                }
            }
            return true;
        }

        if (action.type === 'openAlgebra') {
            navigateTo('algebra', 'quadratic');
            if (typeof document !== 'undefined' && payload.a !== undefined && payload.a !== 0) {
                const qa = document.getElementById('qa');
                const qb = document.getElementById('qb');
                const qc = document.getElementById('qc');
                if (qa) qa.value = String(payload.a ?? '');
                if (qb) qb.value = String(payload.b ?? '');
                if (qc) qc.value = String(payload.c ?? '');
                if (typeof window !== 'undefined' && typeof window.solveQuadratic === 'function') {
                    window.solveQuadratic();
                }
            }
            return true;
        }

        if (action.type === 'openFactorization') {
            navigateTo(payload.tab || 'algebra', payload.subtab || 'factorization');
            if (typeof document !== 'undefined' && payload.expr) {
                const inputIds = ['factorExprInput', 'factorInput', 'polyFactorInput', 'algebraFactorInput'];
                for (const id of inputIds) {
                    const el = document.getElementById(id);
                    if (el) {
                        el.value = String(payload.expr);
                        if (typeof el.dispatchEvent === 'function') {
                            el.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                        break;
                    }
                }
                if (typeof window !== 'undefined') {
                    const fnNames = ['solveFactorizationUI', 'calcFactorization', 'solvePolyFactor', 'runFactorization'];
                    for (const fn of fnNames) {
                        if (typeof window[fn] === 'function') {
                            window[fn](payload.expr);
                            break;
                        }
                    }
                }
            }
            return true;
        }

        if (action.type === 'openConverter') {
            navigateTo(payload.tab || 'converter');
            if (typeof window !== 'undefined' && typeof window.applyUnitConversionFromGuide === 'function') {
                window.applyUnitConversionFromGuide(payload);
                return true;
            }
            if (typeof document !== 'undefined') {
                const catIds = ['unitCategory', 'unitCatSelect', 'converterCategory'];
                const fromIds = ['unitFrom', 'unitFromSelect', 'converterFrom'];
                const toIds = ['unitTo', 'unitToSelect', 'converterTo'];
                const valIds = ['unitInput', 'unitValueInput', 'converterInput', 'unitValue'];

                const setFirst = (ids, val, evtType = 'change') => {
                    if (val === undefined || val === null) return;
                    for (const id of ids) {
                        const el = document.getElementById(id);
                        if (el) {
                            el.value = String(val);
                            if (typeof el.dispatchEvent === 'function') {
                                el.dispatchEvent(new Event(evtType, { bubbles: true }));
                            }
                            return el;
                        }
                    }
                    return null;
                };

                setFirst(catIds, payload.category, 'change');
                setFirst(fromIds, payload.fromUnit, 'change');
                setFirst(toIds, payload.toUnit, 'change');
                setFirst(valIds, payload.value, 'input');

                if (typeof window !== 'undefined') {
                    const fnNames = ['convertUnitsUI', 'calcUnitConversion', 'updateUnitConversion', 'runUnitConversion'];
                    for (const fn of fnNames) {
                        if (typeof window[fn] === 'function') {
                            window[fn]();
                            break;
                        }
                    }
                }
            }
            return true;
        }

        if (action.type === 'fillModule') {
            navigateTo(payload.tab, payload.subtab);
            if (typeof document !== 'undefined') {
                if (payload.tab === 'geometry' && payload.shape) {
                    const shapeSel = document.getElementById('shapeSelect');
                    if (shapeSel) {
                        shapeSel.value = payload.shape;
                        if (typeof window.onShapeSelect === 'function') window.onShapeSelect(false);
                    }
                    if (payload.mode) {
                        const modeSel = document.getElementById('inputModeSelect');
                        if (modeSel) {
                            modeSel.value = payload.mode;
                            if (typeof window.onInputModeChange === 'function') window.onInputModeChange();
                        }
                    }
                }
                const inputs = payload.inputs || {};
                Object.keys(inputs).forEach(id => {
                    const el = document.getElementById(id);
                    if (el) {
                        el.value = String(inputs[id]);
                        if (typeof el.dispatchEvent === 'function') {
                            el.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                    }
                });
                if (payload.solverFn && typeof window !== 'undefined' && typeof window[payload.solverFn] === 'function') {
                    window[payload.solverFn]();
                }
            }
            return true;
        }

        if (action.type === 'insertFormula') {
            const fh = getFormulaHub();
            if (fh && typeof fh.applyFormula === 'function') {
                fh.applyFormula(payload.id);
                return true;
            }
        }

        if (action.type === 'openModule') {
            navigateTo(payload.tab, payload.subtab);
            if (typeof document !== 'undefined' && payload.tab === 'geometry' && (payload.shape || payload.subtab)) {
                const shape = payload.shape || payload.subtab;
                const shapeSel = document.getElementById('shapeSelect');
                if (shapeSel) {
                    shapeSel.value = shape;
                    if (typeof shapeSel.dispatchEvent === 'function') {
                        shapeSel.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                    if (typeof window !== 'undefined' && typeof window.onShapeSelect === 'function') {
                        window.onShapeSelect(false);
                    }
                }
                if (typeof window !== 'undefined' && typeof window.updateGeometryDiagram === 'function') {
                    window.updateGeometryDiagram();
                }
            }
            return true;
        }

        return false;
    }

    function openPopover(force = true) {
        isOpen = Boolean(force);
        if (typeof document === 'undefined') return;
        const backdrop = document.getElementById('guideBotBackdrop');
        const popover = document.getElementById('guideBotPopover');
        const trigger = document.getElementById('guideBotTrigger');
        const miniSettings = document.getElementById('guideBotMiniSettings');
        if (backdrop) backdrop.classList.toggle('hidden', !isOpen);
        if (popover) {
            popover.classList.toggle('hidden', !isOpen);
            popover.style.transform = '';
        }
        if (!isOpen && miniSettings) {
            miniSettings.classList.add('hidden');
        }
        if (trigger) trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (isOpen) {
            renderPopover();
        }
    }

    function pushUserAndBotTurn(userText, responseObj) {
        if (userText) {
            chatMessages.push({ role: 'user', text: userText });
        }
        chatMessages.push({ role: 'bot', response: responseObj });
        if (chatMessages.length > MAX_CHAT_HISTORY) {
            chatMessages = chatMessages.slice(-MAX_CHAT_HISTORY);
        }
        saveChatHistory(chatMessages);
        openPopover(true);
    }

    function submitQuery(rawText, displayText = null) {
        const q = String(rawText || '').trim();
        if (!q) return null;
        const res = processQuery(q, { angleMode: getCurrentAngleMode(), lang: getActiveLang() });
        const bubbleText = displayText ? String(displayText).trim() : q;
        pushUserAndBotTurn(bubbleText, res);
        return res;
    }

    function explainStep(stepObj, expression = '', lang = null) {
        const l = getActiveLang(lang);
        const socratic = buildSocraticStepExplanation(stepObj, expression, l);
        pushUserAndBotTurn(null, {
            intent: 'socratic',
            lang: l,
            title: socratic.title,
            replyText: socratic.body,
            followUps: getFollowUpChips({ intent: 'socratic', title: socratic.title, replyText: socratic.body, lang: l }, l),
            actions: []
        });
        return socratic;
    }

    function explainError(errorMsg, expression = '', lang = null) {
        const l = getActiveLang(lang);
        const diag = buildSocraticErrorDiagnosis(errorMsg, expression, l);
        pushUserAndBotTurn(null, {
            intent: 'socratic_error',
            lang: l,
            title: diag.title,
            replyText: diag.body,
            followUps: getFollowUpChips({ intent: 'socratic_error', title: diag.title, replyText: diag.body, lang: l }, l),
            actions: []
        });
        return diag;
    }

    function renderChatMessageCard(msg, idx) {
        if (msg.role === 'user') {
            return `<div class="guide-msg guide-msg-user">${esc(msg.text)}</div>`;
        }
        const r = msg.response || {};
        const isAz = r.lang === 'az';
        let extraHtml = '';

        if (Array.isArray(r.formulas) && r.formulas.length > 0) {
            extraHtml = `<div class="guide-formula-list">
                ${r.formulas.map(f => {
                    const loc = f[r.lang] || f.az;
                    const btnText = f.actionType === 'editor'
                        ? (ui('u120', 'Insert to Editor', 'Redaktora Ötür', (typeof lang !== 'undefined' ? lang : undefined)))
                        : (ui('u121', 'Open Module', 'Modula Keç', (typeof lang !== 'undefined' ? lang : undefined)));
                    return `
                        <div class="guide-mini-formula">
                            <div class="guide-mini-title">${esc(loc.title)}</div>
                            <div class="guide-topic-formula">${f.formulaHtml}</div>
                            <button type="button" class="guide-open-btn" data-insert-formula="${esc(f.id)}">${esc(btnText)}</button>
                        </div>
                    `;
                }).join('')}
            </div>`;
        }

        const actionsHtml = (r.intent !== 'formula_hub' && Array.isArray(r.actions) && r.actions.length > 0)
            ? `<div class="guide-msg-actions">
                ${r.actions.map((act, aIdx) =>
                    `<button type="button" class="guide-open-btn${act.isSecondaryChip ? ' is-secondary-chip' : ''}" data-msg-idx="${idx}" data-action-idx="${aIdx}">${esc(act.label)}</button>`
                ).join('')}
              </div>`
            : '';

        const followUpsHtml = (Array.isArray(r.followUps) && r.followUps.length > 0)
            ? `<div class="guide-followup-chips">
                ${r.followUps.slice(0, 3).map(q =>
                    `<button type="button" class="guide-followup-chip" data-followup-query="${esc(q)}">${esc(q)}</button>`
                ).join('')}
              </div>`
            : '';

        const normalizedTitle = (!isAz && r.title === 'Notice')
            ? tr('guideBotResultTitle', 'Nəticə', 'Result', r.lang || 'az')
            : (r.title || (ui('u100', 'GuideBot 3.0', 'Bələdçi 3.0', (typeof lang !== 'undefined' ? lang : undefined))));

        return `
            <div class="guide-msg guide-msg-bot">
                <div class="guide-topic-title">${esc(normalizedTitle)}</div>
                <p class="guide-topic-desc" style="white-space: pre-line;">${esc(r.replyText || '')}</p>
                ${extraHtml}
                ${actionsHtml}
                ${followUpsHtml}
            </div>
        `;
    }

    function renderPopover() {
        if (typeof document === 'undefined') return;
        const popover = document.getElementById('guideBotPopover');
        if (!popover) return;

        const lang = getActiveLang();
        const activeTab = getActiveTabId();

        const titleEl = document.getElementById('guideBotTitle');
        const tourBtn = document.getElementById('guideBotTourBtn');
        const inputEl = document.getElementById('guideBotInput');
        const chipsEl = document.getElementById('guideBotChips');
        const bodyEl = document.getElementById('guideBotBody');

        if (titleEl) titleEl.textContent = tr('guideBotTitle', 'Bələdçi 3.0', 'GuideBot 3.0', lang);
        if (tourBtn) tourBtn.classList.add('hidden');
        if (inputEl) {
            inputEl.placeholder = tr(
                'guideBotSearchPlaceholder',
                'Sual və ya misal yazın (məs: sin30°)...',
                'Ask a question or math (e.g. sin30°)...',
                lang
            );
        }

        const chips = getQuickChips(activeTab, lang);
        if (chipsEl) {
            chipsEl.innerHTML = chips.map(c =>
                `<button type="button" class="guide-chip ${selectedTopicId === c.id ? 'active' : ''}" data-topic-id="${esc(c.id)}">${esc(c.title)}</button>`
            ).join('');
        }

        const bannerExpr = formatContextBannerExpr(activeContextExpr);
        const bannerResult = activeContextResult ? formatHumanMath(activeContextResult) : '';
        const contextBannerHtml = bannerExpr ? `
            <div id="guideBotContextBanner" class="guide-context-banner">
                <div class="guide-context-info">
                    <span class="guide-context-badge">${esc(tr('guideActiveExpression', 'Aktiv İfadə', 'Active Expression', lang))}</span>
                    <span class="guide-context-expr">${esc(bannerExpr)}${bannerResult ? ` = ${esc(bannerResult)}` : ''}</span>
                </div>
                <button type="button" class="guide-context-btn" id="guideContextExplainBtn">${esc(tr('socraticExplainBtn', 'Bələdçidə izah et', 'Explain in Guide', lang))}</button>
            </div>
        ` : '';

        if (bodyEl) {
            if (chatMessages.length > 0) {
                bodyEl.innerHTML = contextBannerHtml + chatMessages.map((m, idx) => renderChatMessageCard(m, idx)).join('');
                bodyEl.scrollTop = bodyEl.scrollHeight;
            } else {
                const defaultTopic = selectedTopicId ? getTopicById(selectedTopicId, lang) : (chips[0] || null);
                const welcomeCard = `
                    <div class="guide-msg guide-msg-bot">
                        <div class="guide-topic-title">${ui('u153', '100% Offline Math Assistant', '100% Oflayn Riyazi Köməkçi', (typeof lang !== 'undefined' ? lang : undefined))}</div>
                        <p class="guide-topic-desc">${ui('u154', 'Try "sin30°", "factor x² - 5x + 6", "100 km/h to m/s", or "trigonometric formulas".', '"sin30°", "vuruqlara ayır x² - 5x + 6", "5 km neçə metrdir" və ya "triqonometrik düsturlar" yazın.', (typeof lang !== 'undefined' ? lang : undefined))}</p>
                        <div class="guide-followup-chips">
                            <button type="button" class="guide-followup-chip" data-followup-query="sin30°">sin30°</button>
                            <button type="button" class="guide-followup-chip" data-followup-query="${ui('u155', 'factor x^2 - 5x + 6', 'vuruqlara ayır x^2 - 5x + 6', (typeof lang !== 'undefined' ? lang : undefined))}">${ui('u156', 'Factor x² - 5x + 6', 'Vuruqlara ayır', (typeof lang !== 'undefined' ? lang : undefined))}</button>
                            <button type="button" class="guide-followup-chip" data-followup-query="${ui('u157', '100 km/h to m/s', '100 km/saat neçə m/s', (typeof lang !== 'undefined' ? lang : undefined))}">${ui('u158', '100 km/h → m/s', '100 km/saat → m/s', (typeof lang !== 'undefined' ? lang : undefined))}</button>
                        </div>
                    </div>
                `;
                const topicCard = defaultTopic ? `
                    <div class="guide-topic-card">
                        <div class="guide-topic-title">${esc(defaultTopic.title)}</div>
                        <div class="guide-topic-formula">${esc(defaultTopic.formula)}</div>
                        <p class="guide-topic-desc">${esc(defaultTopic.desc)}</p>
                        <button type="button" class="guide-open-btn" data-open-tab="${esc(defaultTopic.tab)}" data-open-subtab="${esc(defaultTopic.subtab || '')}" data-open-shape="${esc(defaultTopic.shape || '')}">
                            ${ui('u117', 'Open Module', 'Bölməyə keç', (typeof lang !== 'undefined' ? lang : undefined))} →
                        </button>
                    </div>
                ` : '';
                bodyEl.innerHTML = contextBannerHtml + welcomeCard + topicCard;
            }
        }
    }

    /* =====================================================================
       DRAGGABLE EDGE-SNAPPING FAB POSITION PERSISTENCE
       ===================================================================== */
    function readFabPosition() {
        const def = { side: 'right', topPercent: 52 };
        if (typeof localStorage === 'undefined') return def;
        try {
            const raw = localStorage.getItem(FAB_POS_KEY);
            if (!raw) return def;
            const parsed = JSON.parse(raw);
            if (parsed && (parsed.side === 'left' || parsed.side === 'right') && typeof parsed.topPercent === 'number') {
                return {
                    side: parsed.side,
                    topPercent: Math.max(12, Math.min(78, parsed.topPercent))
                };
            }
        } catch {}
        return def;
    }

    function saveFabPosition(pos) {
        if (typeof localStorage === 'undefined') return;
        try {
            localStorage.setItem(FAB_POS_KEY, JSON.stringify(pos));
        } catch {}
    }

    function applyFabPosition(trigger, pos) {
        if (!trigger) return;
        const winW = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 390;
        const winH = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 800;
        const btnSize = 46;
        const margin = 10;
        const minTop = 64;
        const maxTop = Math.max(minTop, winH - btnSize - 72);
        const topPx = Math.round(Math.max(minTop, Math.min(maxTop, (pos.topPercent / 100) * winH)));
        const leftPx = pos.side === 'left' ? margin : Math.max(margin, winW - btnSize - margin);

        trigger.style.top = `${topPx}px`;
        trigger.style.left = `${leftPx}px`;
        trigger.style.right = 'auto';
        trigger.style.bottom = 'auto';
    }

    function initDraggableFab(trigger, onTap, onSwipeLeft) {
        if (!trigger || trigger.dataset.dragBound) return;
        trigger.dataset.dragBound = '1';

        applyTriggerStyle(getTriggerStyle());

        let dragState = null;

        trigger.addEventListener('pointerdown', (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            const style = getTriggerStyle();
            const rect = trigger.getBoundingClientRect ? trigger.getBoundingClientRect() : { left: parseFloat(trigger.style.left) || 320, top: parseFloat(trigger.style.top) || 380 };
            dragState = {
                style,
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                origLeft: rect.left,
                origTop: rect.top,
                moved: false,
                swipedOpen: false
            };
            if (style === 'floating_circle') {
                trigger.classList.add('is-dragging');
            }
            if (typeof trigger.setPointerCapture === 'function' && e.pointerId !== undefined) {
                try { trigger.setPointerCapture(e.pointerId); } catch {}
            }
        });

        trigger.addEventListener('pointermove', (e) => {
            if (!dragState) return;
            const dx = e.clientX - dragState.startX;
            const dy = e.clientY - dragState.startY;
            if (dragState.style === 'edge_handle') {
                // Swipe right-to-left opens drawer
                if (!dragState.swipedOpen && dx < -18) {
                    dragState.swipedOpen = true;
                    dragState.moved = true;
                    suppressNextTriggerClick = true;
                    if (typeof onSwipeLeft === 'function') onSwipeLeft();
                }
                return;
            }
            if (!dragState.moved && Math.hypot(dx, dy) >= 6) {
                dragState.moved = true;
            }
            if (!dragState.moved) return;
            if (typeof e.preventDefault === 'function') e.preventDefault();

            const winW = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 390;
            const winH = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 800;
            const btnSize = 46;
            const nextLeft = Math.max(8, Math.min(winW - btnSize - 8, dragState.origLeft + dx));
            const nextTop = Math.max(56, Math.min(winH - btnSize - 16, dragState.origTop + dy));
            trigger.style.left = `${Math.round(nextLeft)}px`;
            trigger.style.top = `${Math.round(nextTop)}px`;
        });

        const finishDrag = () => {
            if (!dragState) return;
            const st = dragState;
            dragState = null;
            trigger.classList.remove('is-dragging');

            if (st.style === 'edge_handle') {
                if (!st.swipedOpen) {
                    suppressNextTriggerClick = true;
                    onTap();
                }
                return;
            }

            if (!st.moved) {
                suppressNextTriggerClick = true;
                onTap();
                return;
            }

            const winW = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 390;
            const winH = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 800;
            const btnSize = 46;
            const curLeft = parseFloat(trigger.style.left) || 0;
            const curTop = parseFloat(trigger.style.top) || 0;
            const centerX = curLeft + btnSize / 2;
            const side = centerX < (winW / 2) ? 'left' : 'right';
            const topPercent = Math.max(12, Math.min(78, Math.round((curTop / Math.max(1, winH)) * 1000) / 10));
            const snappedPos = { side, topPercent };
            saveFabPosition(snappedPos);
            applyFabPosition(trigger, snappedPos);
            suppressNextTriggerClick = true;
        };

        trigger.addEventListener('pointerup', finishDrag);
        trigger.addEventListener('pointercancel', finishDrag);

        if (typeof window !== 'undefined') {
            window.addEventListener('resize', () => {
                if (getTriggerStyle() === 'floating_circle') {
                    applyFabPosition(trigger, readFabPosition());
                }
            });
        }
    }

    function initDrawerSwipe(popover) {
        if (!popover || popover.dataset.swipeBound) return;
        popover.dataset.swipeBound = '1';

        let swipeStartX = null;
        let swipeStartY = null;
        let currentDx = 0;
        let isTracking = false;

        popover.addEventListener('pointerdown', (e) => {
            if (e.target && e.target.closest('button, input, select, textarea, .guide-mini-settings, #guideBotSettingsBtn')) return;
            swipeStartX = e.clientX;
            swipeStartY = e.clientY;
            currentDx = 0;
            isTracking = true;
        });

        popover.addEventListener('pointermove', (e) => {
            if (!isTracking || swipeStartX === null || swipeStartY === null) return;
            const dx = e.clientX - swipeStartX;
            const dy = e.clientY - swipeStartY;

            // Swiping left-to-right (dx > 0) to slide closed to the right
            if (dx > 0 && Math.abs(dx) > Math.abs(dy)) {
                currentDx = dx;
                popover.style.transition = 'none';
                popover.style.transform = `translateX(${Math.min(dx, 420)}px)`;
            }
        });

        const endSwipe = () => {
            if (!isTracking) return;
            isTracking = false;
            popover.style.transition = '';
            if (currentDx > 50) {
                popover.style.transform = '';
                openPopover(false);
            } else {
                popover.style.transform = '';
            }
            swipeStartX = null;
            swipeStartY = null;
            currentDx = 0;
        };

        popover.addEventListener('pointerup', endSwipe);
        popover.addEventListener('pointercancel', endSwipe);
    }

    const LABS_GUIDE_KEY = 'math_engine_az_labs_guide';
    // v1.7.0: GuideBot graduated out of Advanced Features — enabled by default across the app
    let isEnabled = true;

    function setEnabled(enabled) {
        isEnabled = Boolean(enabled);
        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.setItem(LABS_GUIDE_KEY, isEnabled ? '1' : '0');
            } catch {}
        }
        if (typeof document !== 'undefined') {
            const container = document.getElementById('guideBotContainer');
            const backdrop = document.getElementById('guideBotBackdrop');
            const popover = document.getElementById('guideBotPopover');
            const trigger = document.getElementById('guideBotTrigger');
            if (container) container.classList.add('hidden');
            if (!isEnabled) {
                isOpen = false;
                if (backdrop) backdrop.classList.add('hidden');
                if (popover) popover.classList.add('hidden');
                if (trigger) trigger.setAttribute('aria-expanded', 'false');
            } else if (trigger) {
                applyTriggerStyle(getTriggerStyle());
            }
        }
        return isEnabled;
    }

    function getEnabled() {
        return isEnabled;
    }

    function getQuickChips(tabId, lang) {
        const ids = CONTEXT_CHIPS[tabId] || CONTEXT_CHIPS.calculator;
        const l = getActiveLang(lang);
        return ids.map(id => {
            const topic = TOPICS.find(t => t.id === id);
            if (!topic) return null;
            const loc = topic[l] || topic.en || topic.az;
            return {
                id: topic.id,
                tab: topic.tab,
                subtab: topic.subtab || null,
                title: loc.title,
                formula: loc.formula,
                desc: loc.desc
            };
        }).filter(Boolean);
    }

    function searchTopics(query, lang) {
        const l = getActiveLang(lang);
        const norm = normalizeQuery(query);
        const q = norm.cleaned.toLowerCase();
        if (!q) return [];

        const scored = [];
        for (const topic of TOPICS) {
            const loc = topic[l] || topic.en || topic.az;
            let score = 0;
            for (const kw of topic.keywords) {
                const k = kw.toLowerCase();
                if (k === q) score += 100;
                else if (k.startsWith(q)) score += 60;
                else if (k.includes(q) || q.includes(k)) score += 35;
                for (const s of norm.stems) {
                    if (k === s || k.startsWith(s) || s.startsWith(k)) score += 25;
                }
            }
            if (loc.title.toLowerCase().includes(q)) score += 40;
            if (loc.desc.toLowerCase().includes(q)) score += 15;
            if (loc.formula.toLowerCase().includes(q)) score += 10;

            if (score > 0) {
                scored.push({
                    score,
                    id: topic.id,
                    tab: topic.tab,
                    subtab: topic.subtab || null,
                    shape: topic.shape || null,
                    title: loc.title,
                    formula: loc.formula,
                    desc: loc.desc
                });
            }
        }

        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, 5);
    }

    function getTopicById(id, lang) {
        const l = getActiveLang(lang);
        const topic = TOPICS.find(t => t.id === id);
        if (!topic) return null;
        const loc = topic[l] || topic.en || topic.az;
        return {
            id: topic.id,
            tab: topic.tab,
            subtab: topic.subtab || null,
            shape: topic.shape || null,
            title: loc.title,
            formula: loc.formula,
            desc: loc.desc
        };
    }

    function init() {
        if (typeof document === 'undefined') return;
        const container = document.getElementById('guideBotContainer');
        const backdrop = document.getElementById('guideBotBackdrop');
        const trigger = document.getElementById('guideBotTrigger');
        const popover = document.getElementById('guideBotPopover');
        const closeBtn = document.getElementById('guideBotClose');
        const tourBtn = document.getElementById('guideBotTourBtn');
        const settingsBtn = document.getElementById('guideBotSettingsBtn');
        const miniSettings = document.getElementById('guideBotMiniSettings');
        const styleSeg = document.getElementById('guideStyleSegmented');
        const clearHistBtn = document.getElementById('guideBotClearHistoryBtn');
        const formEl = document.getElementById('guideBotInputForm');
        const inputEl = document.getElementById('guideBotInput');
        const chipsEl = document.getElementById('guideBotChips');
        const bodyEl = document.getElementById('guideBotBody');

        isEnabled = true;
        chatMessages = loadChatHistory();
        if (container) container.classList.add('hidden');
        if (backdrop) backdrop.classList.add('hidden');
        if (popover) popover.classList.add('hidden');
        if (trigger) trigger.classList.add('hidden');

        // v1.7.7: the floating trigger and the side drawer are removed from the UI.
        // Only the rule-explanation helpers stay available for StepSolver step cards.
        if (!popover) return;

        const toggle = (force) => {
            openPopover(typeof force === 'boolean' ? force : !isOpen);
        };

        if (trigger) {
            trigger.addEventListener('click', () => {
                if (suppressNextTriggerClick) {
                    suppressNextTriggerClick = false;
                    return;
                }
                toggle();
            });
        }

        if (backdrop) backdrop.addEventListener('click', () => toggle(false));
        if (closeBtn) closeBtn.addEventListener('click', () => toggle(false));

        if (tourBtn) {
            tourBtn.classList.add('hidden');
        }

        if (settingsBtn && miniSettings) {
            ['pointerdown', 'touchstart', 'click'].forEach(evtName => {
                settingsBtn.addEventListener(evtName, (e) => {
                    e.stopPropagation();
                    if (evtName === 'click') {
                        miniSettings.classList.toggle('hidden');
                    }
                });
                miniSettings.addEventListener(evtName, (e) => {
                    e.stopPropagation();
                });
            });

            if (typeof document !== 'undefined') {
                document.addEventListener('pointerdown', (e) => {
                    if (!miniSettings.classList.contains('hidden')) {
                        if (!e.target.closest('#guideBotMiniSettings') && !e.target.closest('#guideBotSettingsBtn')) {
                            miniSettings.classList.add('hidden');
                        }
                    }
                });
            }
        }

        if (styleSeg) {
            styleSeg.querySelectorAll('[data-style-val]').forEach(btn => {
                btn.addEventListener('click', () => {
                    setTriggerStyle(btn.dataset.styleVal);
                    if (miniSettings) miniSettings.classList.add('hidden');
                });
            });
        }

        if (clearHistBtn) {
            clearHistBtn.addEventListener('click', () => {
                clearChatHistory();
                if (miniSettings) miniSettings.classList.add('hidden');
            });
        }

        if (formEl && inputEl) {
            formEl.addEventListener('submit', (e) => {
                e.preventDefault();
                const q = inputEl.value.trim();
                if (!q) return;
                inputEl.value = '';
                submitQuery(q);
            });
        }

        if (chipsEl) {
            chipsEl.addEventListener('click', (e) => {
                const chip = e.target.closest('[data-topic-id]');
                if (!chip) return;
                selectedTopicId = chip.dataset.topicId;
                const topic = getTopicById(selectedTopicId, getActiveLang());
                if (topic) {
                    chatMessages.push({
                        role: 'bot',
                        response: {
                            intent: 'topic',
                            lang: getActiveLang(),
                            title: topic.title,
                            replyText: `${topic.formula} — ${topic.desc}`,
                            followUps: getFollowUpChips({ intent: 'topic', title: topic.title, replyText: topic.desc, lang: getActiveLang() }),
                            actions: [
                                {
                                    type: 'openModule',
                                    label: getActiveLang() === 'en' ? 'Open Module' : 'Bölməyə keç',
                                    payload: { tab: topic.tab, subtab: topic.subtab, shape: topic.shape }
                                }
                            ]
                        }
                    });
                    if (chatMessages.length > MAX_CHAT_HISTORY) chatMessages = chatMessages.slice(-MAX_CHAT_HISTORY);
                    saveChatHistory(chatMessages);
                }
                renderPopover();
            });
        }

        if (bodyEl) {
            bodyEl.addEventListener('click', (e) => {
                const ctxExplainBtn = e.target.closest('#guideContextExplainBtn');
                if (ctxExplainBtn && activeContextExpr) {
                    submitQuery(activeContextExpr, formatContextBannerExpr(activeContextExpr));
                    return;
                }
                const followBtn = e.target.closest('[data-followup-query]');
                if (followBtn) {
                    submitQuery(followBtn.dataset.followupQuery);
                    return;
                }
                const formulaBtn = e.target.closest('[data-insert-formula]');
                if (formulaBtn) {
                    executeAction({ type: 'insertFormula', payload: { id: formulaBtn.dataset.insertFormula } });
                    toggle(false);
                    return;
                }
                const actBtn = e.target.closest('[data-action-idx]');
                if (actBtn) {
                    const mIdx = parseInt(actBtn.dataset.msgIdx, 10);
                    const aIdx = parseInt(actBtn.dataset.actionIdx, 10);
                    const msg = chatMessages[mIdx];
                    const act = msg && msg.response && msg.response.actions ? msg.response.actions[aIdx] : null;
                    if (act) {
                        executeAction(act);
                        if (act.type !== 'switchAngleMode' && act.type !== 'relatedFormulas') {
                            toggle(false);
                        }
                    }
                    return;
                }
                const openBtn = e.target.closest('[data-open-tab]');
                if (openBtn) {
                    const tab = openBtn.dataset.openTab;
                    const subtab = openBtn.dataset.openSubtab || undefined;
                    const shape = openBtn.dataset.openShape || undefined;
                    executeAction({ type: 'openModule', payload: { tab, subtab, shape } });
                    toggle(false);
                }
            });
        }

        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (isOpen) {
                    selectedTopicId = null;
                    setTimeout(renderPopover, 20);
                }
            });
        });

        if (typeof window !== 'undefined') {
            window.addEventListener('languagechange', () => {
                if (isOpen) renderPopover();
            });
        }
    }

    return {
        TOPICS,
        CONTEXT_CHIPS,
        formatHumanMath,
        formatContextBannerExpr,
        normalizeMathExpression,
        normalizeQuery,
        diagnoseAngleMode,
        classifyFunctionOrEquation,
        analyzePlaceValue,
        parsePolynomialEquation,
        parseFactorizationQuery,
        parseUnitConversionQuery,
        analyzeWordProblem,
        findFormulaMatches,
        getFollowUpChips,
        processQuery,
        submitQuery,
        executeAction,
        buildSocraticStepExplanation,
        buildSocraticErrorDiagnosis,
        explainStep,
        explainError,
        clearChatHistory,
        getTriggerStyle,
        setTriggerStyle,
        updateContextBanner,
        getQuickChips,
        searchTopics,
        getTopicById,
        init,
        setEnabled,
        isEnabled: getEnabled,
        renderPopover
    };
}));
