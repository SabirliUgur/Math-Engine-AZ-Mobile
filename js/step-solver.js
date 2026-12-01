/**
 * StepSolver v3.1.0 — Interactive Step-by-Step Mathematical Solver for Math Engine AZ
 * Generates transparent, human-readable primary step cards and expandable sub-steps
 * (Photomath-inspired breakdown) with true visual stacked fractions, mixed numbers,
 * and alternative representations in Azerbaijani and English.
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define(['./math-core', './i18n'], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./math-core'), require('./i18n'));
    } else {
        root.StepSolver = factory(root.MathCore, root.I18n);
    }
}(typeof self !== 'undefined' ? self : this, function (MathCore, I18n) {
    'use strict';

    function gcd(a, b) {
        a = Math.abs(Math.round(a));
        b = Math.abs(Math.round(b));
        while (b) {
            const t = b;
            b = a % b;
            a = t;
        }
        return a;
    }

    function lcm(a, b) {
        if (!a || !b) return 0;
        return Math.abs(Math.round((a * b) / gcd(a, b)));
    }

    function normalizeMulX(expr) {
        if (!expr) return '';
        let s = String(expr);
        let prev;
        do {
            prev = s;
            s = s.replace(/(\d(?:\.\d+)?|%|!)\s*[xX]\s*(?=\d)/g, '$1*');
        } while (s !== prev);
        if (!/(?:^|[+\-*/^(])x\b|\bx(?:[+\-*/^)]|$)/i.test(s)) {
            do {
                prev = s;
                s = s.replace(/(\))\s*[xX]\s*(?=\d)/g, '$1*');
            } while (s !== prev);
        }
        return s;
    }

    function hasVariableX(expr) {
        if (!expr) return false;
        // Normalize digit-x-digit multiplication (e.g. 25x4, 25 x 4) and strip exp() before variable check
        const sanitized = normalizeMulX(expr).replace(/exp\s*\(/gi, '');
        return /\bx\b/i.test(sanitized) ||
               /\d\s*x\b/i.test(sanitized) ||
               /\bx\s*\d/i.test(sanitized) ||
               /\(x\b/i.test(sanitized) ||
               /\bx\)/i.test(sanitized) ||
               /[\+\-\*\/\^\(]\s*x\b/i.test(sanitized);
    }

    /**
     * Format a fraction as true HTML stacked fraction
     */
    function renderFracHtml(num, den) {
        if (den === 1) return `<span class="sol-num">${num}</span>`;
        return `<span class="calc-frac"><span class="calc-num">${num}</span><span class="calc-den">${den}</span></span>`;
    }

    /**
     * Format a mixed fraction as HTML
     */
    function renderMixedHtml(whole, num, den) {
        return `<span class="sol-mixed"><span class="sol-whole">${whole}</span>${renderFracHtml(num, den)}</span>`;
    }

    function toSuperscript(numStr) {
        const map = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹' };
        return String(numStr || '').split('').map(ch => map[ch] || ch).join('');
    }

    /**
     * Format human-readable math: √x instead of sqrt(x), clean fractions without redundant outer/double parens
     * e.g. "((sqrt(3)) / (2))" -> "√3 / 2", "abs(-5)" -> "|-5|"
     */
    function formatHumanMath(expr) {
        if (!expr) return '';
        let s = String(expr);

        function hasComplexMathOp(term) {
            if (!term) return false;
            const t = String(term).trim();
            return /[+*\/×÷^]/.test(t) || /(?!^)[-]/.test(t);
        }

        s = s.replace(/\bnth\s*root\s*\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)/gi, (m, radicand, n) => {
            const cleanRad = radicand.trim();
            const cleanN = n.trim();
            const radStr = /^[a-zA-Z0-9.]+$/.test(cleanRad) ? cleanRad : `(${cleanRad})`;
            if (cleanN === '2') return `√${radStr}`;
            if (cleanN === '3') return `∛${radStr}`;
            return `${toSuperscript(cleanN)}√${radStr}`;
        });

        s = s.replace(/\bsqrt\s*\(([^()]+)\)/gi, (m, inner) => /^[a-zA-Z0-9.]+$/.test(inner.trim()) ? `√${inner.trim()}` : `√(${inner.trim()})`);
        s = s.replace(/\bcbrt\s*\(([^()]+)\)/gi, (m, inner) => /^[a-zA-Z0-9.]+$/.test(inner.trim()) ? `∛${inner.trim()}` : `∛(${inner.trim()})`);
        s = s.replace(/\babs\s*\(([^()]+)\)/gi, (m, inner) => `|${inner.trim()}|`);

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
            s = s.replace(/\(\s*([^()]+?)\s*\)\s*\/\s*\(\s*([^()]+?)\s*\)\s*\)/g, (m, a, b) => {
                const cleanA = a.trim();
                const cleanB = b.trim();
                const partA = hasComplexMathOp(cleanA) ? `(${cleanA})` : cleanA;
                const partB = hasComplexMathOp(cleanB) ? `(${cleanB})` : cleanB;
                return `${partA} / ${partB}`;
            });
            // (A) / B -> A / B
            s = s.replace(/\(\s*([a-zA-Z0-9.√∛|]+)\s*\)\s*\/\s*([a-zA-Z0-9.√∛|]+)/g, '$1 / $2');
            // A / (B) -> A / B (only if B is simple without complex ops)
            s = s.replace(/([a-zA-Z0-9.√∛|]+)\s*\/\s*\(\s*([^()]+?)\s*\)/g, (m, a, b) => {
                const cleanB = b.trim();
                return hasComplexMathOp(cleanB) ? `${a} / (${cleanB})` : `${a} / ${cleanB}`;
            });
            // Standalone numbers in parens: (5) -> 5
            s = s.replace(/(^|[^a-zA-Z0-9_])\(\s*([0-9.]+)\s*\)/g, '$1$2');
            // Double parens ((A)) -> (A)
            s = s.replace(/\(\s*\(([a-zA-Z0-9.√∛|]+)\)\s*\)/g, '($1)');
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
     * Generate step-by-step solution object
     */
    function solve(expr, angleMode = 'DEG') {
        const lang = (I18n && typeof I18n.getLanguage === 'function')
            ? I18n.getLanguage()
            : ((typeof window !== 'undefined' && window.I18n && typeof window.I18n.getLanguage === 'function')
                ? window.I18n.getLanguage()
                : ((typeof localStorage !== 'undefined' && (localStorage.getItem('math_engine_az_lang') === 'en' || localStorage.getItem('math_engine_az_lang') === 'az'))
                    ? localStorage.getItem('math_engine_az_lang')
                    : (MathCore && MathCore.getLanguage ? MathCore.getLanguage() : 'az')));
        const isEn = lang === 'en';

        if (!expr || !expr.trim()) {
            return {
                empty: true,
                hasVariable: false
            };
        }

        const raw = expr.trim();

        // 0. Equation or Function input containing '='
        if (raw.includes('=')) {
            const eqSplit = raw.split('=');
            if (eqSplit.length !== 2 || !eqSplit[0].trim() || !eqSplit[1].trim()) {
                return {
                    hasVariable: false,
                    error: isEn
                        ? 'Equation must have both left and right sides.'
                        : 'Bərabərliyin həm sol, həm də sağ tərəfi daxil edilməlidir.'
                };
            }
            const lhs = eqSplit[0].trim();
            const rhs = eqSplit[1].trim();
            const isFunctionCallLhs = /^[a-zA-Z_][a-zA-Z0-9_]*\s*\(\s*x\s*\)$/i.test(lhs);
            const isYLhs = /^[yY]$/.test(lhs) && !/\by\b/i.test(rhs);
            if (isFunctionCallLhs || isYLhs) {
                return solveFunctionDefinition(raw, lhs, rhs, lang, angleMode);
            }
            return solveEquation(raw, lang, angleMode);
        }

        // 1. Symbolic trigonometric & algebraic expressions (a, b, c, x, y, z, α, β, θ, etc.)
        if (MathCore && typeof MathCore.simplifySymbolic === 'function' && !raw.includes('=')) {
            let sym;
            try {
                sym = MathCore.simplifySymbolic(raw, { angleMode, lang });
            } catch (e) {
                return {
                    hasVariable: false,
                    error: e.message
                };
            }
            if (sym && sym.ok && sym.hasVariables) {
                return buildSymbolicSolution(raw, sym, lang);
            }
        }

        // 2. Check if expression has variable 'x' -> Plotter mode + symbolic polynomial steps
        if (hasVariableX(raw)) {
            return {
                hasVariable: true,
                expression: raw,
                steps: solveSymbolicSteps(raw, lang)
            };
        }

        // Evaluate overall result using MathCore
        let finalVal = null;
        try {
            if (MathCore && typeof MathCore.evaluate === 'function') {
                finalVal = MathCore.evaluate(raw, { angleMode, lang });
            }
        } catch (e) {
            return {
                hasVariable: false,
                error: e.message
            };
        }

        const steps = [];
        let altForms = null;

        // Calculate fraction alternative representation if finite
        if (finalVal !== null && isFinite(finalVal) && MathCore && typeof MathCore.toFraction === 'function') {
            const frac = MathCore.toFraction(finalVal);
            if (frac && frac.d > 1 && frac.d <= 50000) {
                altForms = {
                    improper: `${frac.n}/${frac.d}`,
                    improperHtml: renderFracHtml(frac.n, frac.d),
                    mixed: frac.mixed ? `${frac.mixed.whole} ${frac.mixed.rem}/${frac.mixed.d}` : null,
                    mixedHtml: frac.mixed ? renderMixedHtml(frac.mixed.whole, frac.mixed.rem, frac.mixed.d) : null,
                    decimal: String(frac.decimal)
                };
            }
        }

        // PATTERN 0: Mixed Fraction Conversion & Arithmetic (e.g. "5 1/2", "(5 + (1/2))", "5 * 5 1/2", "5 * ((5) + ((1)/(2)))")
        // Normalized match for serialized or plain mixed fractions:
        const mixedRegex = /(?:\(\(?(\d+)\)?\s*\+\s*\(?\(?(\d+)\)?\s*\/\s*\(?(\d+)\)?\)?\)?|(\b\d+)\s+(\d+)\s*\/\s*(\d+\b))/;
        const mixedMatch = raw.match(mixedRegex);

        if (mixedMatch) {
            const whole = parseInt(mixedMatch[1] || mixedMatch[4], 10);
            const num = parseInt(mixedMatch[2] || mixedMatch[5], 10);
            const den = parseInt(mixedMatch[3] || mixedMatch[6], 10);

            if (den > 0) {
                const impNum = whole * den + num;

                // Step 1: Convert mixed number to improper fraction
                steps.push({
                    title: isEn ? "1. Convert mixed number to improper fraction" : "1. Qarışıq kəsri düzgün olmayan kəsrə çevirin",
                    formula: `${renderMixedHtml(whole, num, den)} = ${renderFracHtml(impNum, den)}`,
                    explanation: isEn
                        ? `Multiply the whole number ${whole} by denominator ${den} and add the numerator ${num}: ${whole} × ${den} + ${num} = ${impNum}.`
                        : `Tam hissəni (${whole}) məxrəcə (${den}) vurun və sürəti (${num}) əlavə edin: ${whole} × ${den} + ${num} = ${impNum}.`,
                    substeps: [
                        {
                            formula: `${renderMixedHtml(whole, num, den)} → ${renderFracHtml(`${whole} × ${den} + ${num}`, den)} → ${renderFracHtml(`${whole * den} + ${num}`, den)} → ${renderFracHtml(impNum, den)}`,
                            explanation: isEn
                                ? `Intermediate steps: ${whole} × ${den} = ${whole * den}, then ${whole * den} + ${num} = ${impNum}.`
                                : `Aralıq addımlar: ${whole} × ${den} = ${whole * den}, sonra ${whole * den} + ${num} = ${impNum}.`
                        }
                    ]
                });

                // Check if there is a simple outer operation (e.g. "5 * 5 1/2" or "5 1/2 / 2")
                const escapedMixed = mixedMatch[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const outerMulMatch = raw.match(new RegExp(`^([0-9.]+)\\s*[*×·]\\s*${escapedMixed}$`)) ||
                                      raw.match(new RegExp(`^${escapedMixed}\\s*[*×·]\\s*([0-9.]+)$`));
                const outerDivMatch = raw.match(new RegExp(`^${escapedMixed}\\s*[/÷]\\s*([0-9.]+)$`));

                if (outerMulMatch) {
                    const factor = parseFloat(outerMulMatch[1]);
                    const prodNum = factor * impNum;
                    const g = gcd(prodNum, den);
                    const simpN = prodNum / g;
                    const simpD = den / g;

                    steps.push({
                        title: isEn ? "2. Simplify the expression" : "2. İfadəni sadələşdirin",
                        formula: `${factor} × ${renderFracHtml(impNum, den)} = ${renderFracHtml(`${factor} × ${impNum}`, den)} = ${renderFracHtml(prodNum, den)}${g > 1 ? ` = ${renderFracHtml(simpN, simpD)}` : ''}`,
                        explanation: isEn
                            ? `Multiply the factor ${factor} by the numerator ${impNum}: ${factor} × ${impNum} = ${prodNum}.`
                            : `${factor} vuruğunu kəsrin sürətinə (${impNum}) vurun: ${factor} × ${impNum} = ${prodNum}.`,
                        substeps: [
                            {
                                formula: `${renderFracHtml(factor, 1)} × ${renderFracHtml(impNum, den)} = ${renderFracHtml(`${factor} × ${impNum}`, `1 × ${den}`)} = ${renderFracHtml(prodNum, den)}`,
                                explanation: isEn ? "Multiply numerators and denominators." : "Sürətləri və məxrəcləri ayrı-ayrılıqda vurun."
                            },
                            ...(g > 1 ? [{
                                formula: `${renderFracHtml(prodNum, den)} = ${renderFracHtml(`${prodNum} ÷ ${g}`, `${den} ÷ ${g}`)} = ${renderFracHtml(simpN, simpD)}`,
                                explanation: isEn ? `Simplify fraction by GCD(${prodNum}, ${den}) = ${g}.` : `Sürət və məxrəci ƏBOB(${prodNum}, ${den}) = ${g} ədədinə bölün.`
                            }] : [])
                        ]
                    });
                } else if (outerDivMatch) {
                    const divisor = parseFloat(outerDivMatch[1]);
                    const newDen = den * divisor;
                    const g = gcd(impNum, newDen);
                    const simpN = impNum / g;
                    const simpD = newDen / g;

                    steps.push({
                        title: isEn ? "2. Perform division by reciprocal" : "2. Bölmə əməlini tərs kəsrə vurma ilə əvəz edin",
                        formula: `${renderFracHtml(impNum, den)} ÷ ${divisor} = ${renderFracHtml(impNum, den)} × ${renderFracHtml(1, divisor)} = ${renderFracHtml(impNum, newDen)}${g > 1 ? ` = ${renderFracHtml(simpN, simpD)}` : ''}`,
                        explanation: isEn
                            ? `Dividing by ${divisor} is equivalent to multiplying by ${renderFracHtml(1, divisor)}.`
                            : `${divisor} ədədinə bölmək ${renderFracHtml(1, divisor)} kəsrinə vurmaq deməkdir.`,
                        substeps: [
                            {
                                formula: `${renderFracHtml(impNum, den)} × ${renderFracHtml(1, divisor)} = ${renderFracHtml(impNum, newDen)}`,
                                explanation: isEn ? "Multiply across." : "Sürətləri və məxrəcləri vurun."
                            }
                        ]
                    });
                } else if (steps.length === 1 && finalVal !== null) {
                    const isStandaloneMixed = raw.replace(/\s+/g, '') === mixedMatch[0].replace(/\s+/g, '');
                    if (isStandaloneMixed) {
                        // Only standalone mixed number
                        steps.push({
                            title: isEn ? "2. Decimal equivalent" : "2. Onluq kəsr qarşılığı",
                            formula: `${renderFracHtml(impNum, den)} = ${finalVal}`,
                            explanation: isEn
                                ? `Divide numerator ${impNum} by denominator ${den} to obtain decimal form.`
                                : `Sürəti (${impNum}) məxrəcə (${den}) bölərək onluq kəsr qiymətini əldə edin.`,
                            substeps: [
                                {
                                    formula: `${impNum} ÷ ${den} = ${finalVal}`,
                                    explanation: isEn ? "Long division calculation." : "Bölmə əməliyyatının nəticəsi."
                                }
                            ]
                        });
                    } else {
                        // Compound multi-factor/multi-term expression: preserve full LHS context
                        const replacedHtml = raw.replace(mixedMatch[0], renderFracHtml(impNum, den));
                        const replacedText = raw.replace(mixedMatch[0], `(${impNum}/${den})`);
                        steps.push({
                            title: isEn ? "2. Substitute improper fraction & evaluate" : "2. Düzgün olmayan kəsri yerinə qoyun və hesablayın",
                            formula: `${replacedHtml} = ${finalVal}`,
                            explanation: isEn
                                ? `Substitute ${impNum}/${den} back into the full expression and evaluate.`
                                : `${impNum}/${den} kəsrini tam ifadədə yerinə qoyub hesablayın.`,
                            substeps: [
                                {
                                    formula: `${replacedText} = ${finalVal}`,
                                    explanation: isEn ? "Full expression context preserved." : "Tam ifadə konteksti qorunaraq hesablandı."
                                }
                            ]
                        });
                    }
                }

                // Final Step: Result
                steps.push({
                    title: isEn ? `${steps.length + 1}. Final Result` : `${steps.length + 1}. Yekun nəticə`,
                    formula: `= ${finalVal}`,
                    explanation: isEn
                        ? "Calculated with exact precision arithmetic."
                        : "Dəqiq arifmetik hesablama ilə tamamlandı."
                });

                return {
                    empty: false,
                    hasVariable: false,
                    expression: raw,
                    finalResult: finalVal,
                    steps,
                    altForms
                };
            }
        }

        // PATTERN A: Fraction multiplication / division, e.g. "5/7 * 2", "2 * 5/7", "(5/7) * (2/3)"
        const fracMulMatch = raw.match(/^\(?\s*(-?\d+)\s*\/\s*(\d+)\s*\)?\s*([*×·])\s*\(?\s*(-?\d+)(?:\s*\/\s*(\d+))?\s*\)?$/) ||
                             raw.match(/^\(?\s*(-?\d+)\s*\)?\s*([*×·])\s*\(?\s*(-?\d+)\s*\/\s*(\d+)\s*\)?$/);
        
        if (fracMulMatch) {
            let n1, d1, n2, d2;
            if (fracMulMatch.length === 6) {
                n1 = parseInt(fracMulMatch[1], 10);
                d1 = parseInt(fracMulMatch[2], 10);
                n2 = parseInt(fracMulMatch[4], 10);
                d2 = fracMulMatch[5] ? parseInt(fracMulMatch[5], 10) : 1;
            } else {
                n1 = parseInt(fracMulMatch[1], 10);
                d1 = 1;
                n2 = parseInt(fracMulMatch[3], 10);
                d2 = parseInt(fracMulMatch[4], 10);
            }

            if (d1 !== 0 && d2 !== 0) {
                let stepNum = 1;
                // Step 1: Write integers as fractions if applicable
                if (d1 === 1 || d2 === 1) {
                    const intVal = d1 === 1 ? n1 : n2;
                    steps.push({
                        title: isEn ? `${stepNum++}. Convert integer to fraction` : `${stepNum++}. Tam ədədi kəsr şəklinə gətirin`,
                        formula: `${intVal} = ${renderFracHtml(intVal, 1)}`,
                        explanation: isEn ? `Any integer a can be written as ${renderFracHtml('a', 1)}.` : `İstənilən tam a ədədi ${renderFracHtml('a', 1)} şəklində yazıla bilər.`,
                        substeps: [
                            {
                                formula: `${intVal} = ${renderFracHtml(intVal, 1)}`,
                                explanation: isEn ? "Place the integer over denominator 1." : "Tam ədədi 1 məxrəci üzərinə qoyun."
                            }
                        ]
                    });
                }

                // Step 2: Multiply numerators and denominators
                const rawNum = n1 * n2;
                const rawDen = d1 * d2;
                const g = gcd(rawNum, rawDen);
                const simpNum = rawNum / g;
                const simpDen = rawDen / g;

                steps.push({
                    title: isEn ? `${stepNum++}. Multiply numerators and denominators` : `${stepNum++}. Sürətləri və məxrəcləri ayrı-ayrılıqda vurun`,
                    formula: `${renderFracHtml(n1, d1)} × ${renderFracHtml(n2, d2)} = ${renderFracHtml(`${n1} × ${n2}`, `${d1} × ${d2}`)} = ${renderFracHtml(rawNum, rawDen)}`,
                    explanation: isEn ? "Multiply top numbers together and bottom numbers together." : "Sürətlər öz aralarında, məxrəclər isə öz aralarında vurulur.",
                    substeps: [
                        {
                            formula: `${isEn ? 'Numerator' : 'Sürət'}: ${n1} × ${n2} = ${rawNum}`,
                            explanation: isEn ? "Multiply numerators." : "Sürətlərin hasili hesablanır."
                        },
                        {
                            formula: `${isEn ? 'Denominator' : 'Məxrəc'}: ${d1} × ${d2} = ${rawDen}`,
                            explanation: isEn ? "Multiply denominators." : "Məxrəclərin hasili hesablanır."
                        },
                        {
                            formula: `${renderFracHtml(rawNum, rawDen)}`,
                            explanation: isEn ? "Combine into single fraction." : "Vurulmuş nəticə tək bir kəsr şəklinə gətirilir."
                        }
                    ]
                });

                if (g > 1) {
                    steps.push({
                        title: isEn ? `${stepNum++}. Simplify fraction by Greatest Common Divisor` : `${stepNum++}. ƏBOB ilə ixtisar edin`,
                        formula: `${renderFracHtml(rawNum, rawDen)} = ${renderFracHtml(`${rawNum} ÷ ${g}`, `${rawDen} ÷ ${g}`)} = ${renderFracHtml(simpNum, simpDen)}`,
                        explanation: isEn ? `Divide numerator and denominator by gcd(${rawNum}, ${rawDen}) = ${g}.` : `Sürət və məxrəci ƏBOB(${rawNum}, ${rawDen}) = ${g} ədədinə bölün.`,
                        substeps: [
                            {
                                formula: `${isEn ? 'GCD' : 'ƏBOB'}(${rawNum}, ${rawDen}) = ${g}`,
                                explanation: isEn ? `Greatest common divisor is ${g}.` : `Ən böyük ortaq bölən ${g}-dir.`
                            },
                            {
                                formula: `${rawNum} ÷ ${g} = ${simpNum}, &nbsp; ${rawDen} ÷ ${g} = ${simpDen}`,
                                explanation: isEn ? "Divide both parts." : "Hər iki hissə ixtisar olunur."
                            }
                        ]
                    });
                }

                steps.push({
                    title: isEn ? `${stepNum++}. Final Result` : `${stepNum++}. Yekun nəticə`,
                    formula: `= ${finalVal}`,
                    explanation: isEn ? "Evaluation complete." : "Hesablama tamamlandı."
                });

                return {
                    empty: false,
                    hasVariable: false,
                    expression: raw,
                    finalResult: finalVal,
                    steps,
                    altForms
                };
            }
        }

        // PATTERN B: Fraction Addition or Subtraction, e.g. "1/2 + 1/3" or "3/4 - 1/8"
        const fracAddMatch = raw.match(/^\(?\s*(-?\d+)\s*\/\s*(\d+)\s*\)?\s*([+\-])\s*\(?\s*(-?\d+)\s*\/\s*(\d+)\s*\)?$/);
        if (fracAddMatch) {
            const n1 = parseInt(fracAddMatch[1], 10);
            const d1 = parseInt(fracAddMatch[2], 10);
            const op = fracAddMatch[3];
            const n2 = parseInt(fracAddMatch[4], 10);
            const d2 = parseInt(fracAddMatch[5], 10);

            if (d1 !== 0 && d2 !== 0) {
                const commonDen = lcm(d1, d2);
                const mult1 = commonDen / d1;
                const mult2 = commonDen / d2;
                const adjN1 = n1 * mult1;
                const adjN2 = n2 * mult2;

                steps.push({
                    title: isEn ? "1. Find Common Denominator (LCM)" : "1. Ortaq Məxrəc Tapın (ƏKOB)",
                    formula: `${isEn ? 'LCM' : 'ƏKOB'}(${d1}, ${d2}) = ${commonDen}`,
                    explanation: isEn ? `Find least common multiple of denominators ${d1} and ${d2}.` : `${d1} və ${d2} məxrəclərinin Ən Kiçik Ortaq Bölünənini (ƏKOB) tapın.`,
                    substeps: [
                        {
                            formula: `${isEn ? 'Factor 1' : 'Vuruq 1'}: ${commonDen} ÷ ${d1} = ${mult1}`,
                            explanation: isEn ? `Multiplier for fraction 1 is ${mult1}.` : `Birinci kəsr üçün tamamlayıcı vuruq ${mult1}-dir.`
                        },
                        {
                            formula: `${isEn ? 'Factor 2' : 'Vuruq 2'}: ${commonDen} ÷ ${d2} = ${mult2}`,
                            explanation: isEn ? `Multiplier for fraction 2 is ${mult2}.` : `İkinci kəsr üçün tamamlayıcı vuruq ${mult2}-dir.`
                        }
                    ]
                });

                steps.push({
                    title: isEn ? "2. Rewrite fractions with common denominator" : "2. Kəsrləri ortaq məxrəcə gətirin",
                    formula: `${renderFracHtml(n1, d1)} ${op} ${renderFracHtml(n2, d2)} = ${renderFracHtml(adjN1, commonDen)} ${op} ${renderFracHtml(adjN2, commonDen)}`,
                    explanation: isEn ? "Expand each fraction by its corresponding factor." : "Hər bir kəsri uyğun tamamlayıcı vuruğa vurun.",
                    substeps: [
                        {
                            formula: `${renderFracHtml(`${n1} × ${mult1}`, `${d1} × ${mult1}`)} = ${renderFracHtml(adjN1, commonDen)}`,
                            explanation: isEn ? "Expanded fraction 1." : "Birinci kəsrin genişləndirilmiş forması."
                        },
                        {
                            formula: `${renderFracHtml(`${n2} × ${mult2}`, `${d2} × ${mult2}`)} = ${renderFracHtml(adjN2, commonDen)}`,
                            explanation: isEn ? "Expanded fraction 2." : "İkinci kəsrin genişləndirilmiş forması."
                        }
                    ]
                });

                const resN = op === '+' ? adjN1 + adjN2 : adjN1 - adjN2;
                const g = gcd(resN, commonDen);
                const simpN = resN / g;
                const simpD = commonDen / g;

                steps.push({
                    title: isEn ? "3. Combine numerators" : "3. Sürətləri hesablayın",
                    formula: `${renderFracHtml(`${adjN1} ${op} ${adjN2}`, commonDen)} = ${renderFracHtml(resN, commonDen)}`,
                    explanation: isEn ? `Add or subtract numerators over the common denominator ${commonDen}.` : `Ortaq ${commonDen} məxrəcində sürətləri hesablayın.`,
                    substeps: [
                        {
                            formula: `${adjN1} ${op} ${adjN2} = ${resN}`,
                            explanation: isEn ? "Numerator operation." : "Sürətlərin hesablanması."
                        }
                    ]
                });

                if (g > 1) {
                    steps.push({
                        title: isEn ? "4. Simplify by GCD" : "4. ƏBOB ilə ixtisar edin",
                        formula: `${renderFracHtml(resN, commonDen)} = ${renderFracHtml(simpN, simpD)}`,
                        explanation: isEn ? `Divide top and bottom by ${g}.` : `Sürət və məxrəci ${g} ədədinə bölün.`,
                        substeps: [
                            {
                                formula: `${isEn ? 'GCD' : 'ƏBOB'}(${resN}, ${commonDen}) = ${g}`,
                                explanation: isEn ? `Divide both by ${g}.` : `Hər iki ədədi ${g}-yə bölün.`
                            }
                        ]
                    });
                }

                steps.push({
                    title: isEn ? `${steps.length + 1}. Final Result` : `${steps.length + 1}. Yekun nəticə`,
                    formula: `= ${finalVal}`,
                    explanation: isEn ? "Calculation complete." : "Hesablama tamamlandı."
                });

                return {
                    empty: false,
                    hasVariable: false,
                    expression: raw,
                    finalResult: finalVal,
                    steps,
                    altForms
                };
            }
        }

        // PATTERN C: Percentage addition / subtraction: "A + B%" or "A - B%"
        const pctAddMatch = raw.match(/^\(?\s*([0-9.]+)\s*\)?\s*([+\-])\s*([0-9.]+)%$/);
        if (pctAddMatch) {
            const base = parseFloat(pctAddMatch[1]);
            const op = pctAddMatch[2];
            const pct = parseFloat(pctAddMatch[3]);
            const pctVal = (base * pct) / 100;

            steps.push({
                title: isEn ? "1. Calculate percentage value" : "1. Faiz miqdarını hesablayın",
                formula: `${isEn ? `${pct}% of ${base}` : `${base}-in ${pct}%-i`} = ${base} × ${renderFracHtml(pct, 100)} = ${pctVal}`,
                explanation: isEn ? `Multiply base ${base} by ${pct} over 100.` : `${base} əsas qiymətini ${pct}/100 nisbətinə vurun.`,
                substeps: [
                    {
                        formula: `${renderFracHtml(pct, 100)} = ${pct / 100}`,
                        explanation: isEn ? "Convert percentage to decimal." : "Faizi onluq kəsrə çevirin."
                    },
                    {
                        formula: `${base} × ${pct / 100} = ${pctVal}`,
                        explanation: isEn ? "Multiply by base value." : "Əsas qiymətə vurun."
                    }
                ]
            });

            steps.push({
                title: isEn ? (op === '+' ? "2. Add to base value" : "2. Subtract from base value") : (op === '+' ? "2. Əsas qiymətə əlavə edin" : "2. Əsas qiymətdən çıxın"),
                formula: `${base} ${op} ${pctVal} = ${finalVal}`,
                explanation: isEn ? `Perform final operation.` : `Yekun əməliyyatı icra edin.`,
                substeps: [
                    {
                        formula: `${base} ${op} ${pctVal} = ${finalVal}`,
                        explanation: isEn ? "Final arithmetic result." : "Yekun arifmetik nəticə."
                    }
                ]
            });

            return {
                empty: false,
                hasVariable: false,
                expression: raw,
                finalResult: finalVal,
                steps,
                altForms
            };
        }

        // PATTERN D: Negation with exponentiation: "(-A)^B" vs "-A^B"
        const negExpMatch = raw.match(/^(\(-?[0-9.]+\)|-[0-9.]+)\^([0-9.]+)$/);
        if (negExpMatch) {
            const baseStr = negExpMatch[1];
            const expVal = parseFloat(negExpMatch[2]);
            const isParen = baseStr.startsWith('(');

            if (isParen) {
                const innerNum = parseFloat(baseStr.replace(/[()]/g, ''));
                steps.push({
                    title: isEn ? "1. Base is negative inside parentheses" : "1. Əsas mötərizə daxilində mənfidir",
                    formula: `(${innerNum})<sup>${expVal}</sup> = ${Array(Math.min(expVal, 5)).fill(`(${innerNum})`).join(' × ')}`,
                    explanation: isEn ? `Even powers of a negative base result in a positive number.` : `Mənfi ədədin cüt dərəcədən qüvvəti müsbət nəticə verir.`,
                    substeps: [
                        {
                            formula: `(${innerNum}) × (${innerNum}) = ${innerNum * innerNum}`,
                            explanation: isEn ? "Multiply negative numbers (negative × negative = positive)." : "Mənfi ədədlərin vurulması (mənfi × mənfi = müsbət)."
                        }
                    ]
                });
            } else {
                const innerNum = parseFloat(baseStr.replace('-', ''));
                steps.push({
                    title: isEn ? "1. Order of precedence: Exponentiation before Negation" : "1. Əməllər sırası: Qüvvətə yüksəltmə mənfi işarədən əvvəl icra olunur",
                    formula: `-${innerNum}<sup>${expVal}</sup> = -(${innerNum}<sup>${expVal}</sup>) = -(${Math.pow(innerNum, expVal)}) = ${finalVal}`,
                    explanation: isEn ? `Only the base ${innerNum} is raised to power ${expVal}, then negated.` : `Yalnız ${innerNum} əsası qüvvətə yüksəlir, sonra mənfi işarəsi tətbiq olunur.`,
                    substeps: [
                        {
                            formula: `${innerNum}<sup>${expVal}</sup> = ${Math.pow(innerNum, expVal)}`,
                            explanation: isEn ? "Raise base to exponent." : "Əsası qüvvətə yüksəldin."
                        },
                        {
                            formula: `-(${Math.pow(innerNum, expVal)}) = ${finalVal}`,
                            explanation: isEn ? "Apply leading negative sign." : "Mənfi işarəsini tətbiq edin."
                        }
                    ]
                });
            }

            steps.push({
                title: isEn ? "2. Final Result" : "2. Yekun nəticə",
                formula: `= ${finalVal}`,
                explanation: isEn ? "Evaluated successfully." : "Uğurla hesablandı."
            });

            return {
                empty: false,
                hasVariable: false,
                expression: raw,
                finalResult: finalVal,
                steps,
                altForms
            };
        }

        // PATTERN E: Trigonometric function: "sin(30)", "cos(60)", etc.
        const trigMatch = raw.match(/^(sin|cos|tan|cot)\((pi\/[0-9]+|[0-9.]+)\)$/i);
        if (trigMatch) {
            const fn = trigMatch[1].toLowerCase();
            const arg = trigMatch[2];
            steps.push({
                title: isEn ? `1. Trigonometric function: ${fn}` : `1. Triqonometrik funksiya: ${fn}`,
                formula: `${fn}(${arg}${angleMode === 'DEG' && !arg.includes('pi') ? '°' : ''}) = ${finalVal}`,
                explanation: isEn ? `Evaluated respecting ${angleMode} angle mode.` : `${angleMode} bucaq rejiminə uyğun olaraq hesablandı.`,
                substeps: [
                    {
                        formula: angleMode === 'DEG'
                            ? (isEn ? 'Angle mode: Degree (°)' : 'Bucaq rejimi: Dərəcə (°)')
                            : (isEn ? 'Angle mode: Radian (rad)' : 'Bucaq rejimi: Radian (rad)'),
                        explanation: isEn ? `Angle evaluation mode is ${angleMode}.` : `Bucaq vahidi ${angleMode} olaraq təyin olunub.`
                    }
                ]
            });

            steps.push({
                title: isEn ? "2. Final Result" : "2. Yekun nəticə",
                formula: `= ${finalVal}`,
                explanation: isEn ? "Exact numerical value." : "Dəqiq ədədi qiymət."
            });

            return {
                empty: false,
                hasVariable: false,
                expression: raw,
                finalResult: finalVal,
                steps,
                altForms
            };
        }

        // PATTERN F: N-th root / Cube root: "nthRoot(x, n)" or "cbrt(x)"
        const nthMatch = raw.match(/^(?:nthRoot|nthroot)\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/);
        const cbrtMatch = raw.match(/^cbrt\(\s*([^)]+?)\s*\)$/);
        if (nthMatch || cbrtMatch) {
            const radExpr = nthMatch ? nthMatch[1].trim() : cbrtMatch[1].trim();
            const degExpr = nthMatch ? nthMatch[2].trim() : '3';
            let radVal = NaN;
            let degVal = NaN;
            try { radVal = MathCore ? MathCore.evaluate(radExpr, { angleMode, lang }) : parseFloat(radExpr); } catch {}
            try { degVal = MathCore ? MathCore.evaluate(degExpr, { angleMode, lang }) : parseFloat(degExpr); } catch {}

            const isOddNeg = isFinite(radVal) && radVal < 0 && isFinite(degVal) && Math.abs(degVal % 2) === 1;
            const supDeg = String(degExpr).replace(/[0-9]/g, d => ({ '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹' }[d] || d));

            steps.push({
                title: isEn ? `1. ${degExpr}-th Root Definition` : `1. ${degExpr}-ci Dərəcədən Kök Tərifi`,
                formula: `${supDeg}√(${radExpr}) = (${radExpr})<sup>1/${degExpr}</sup>`,
                explanation: isOddNeg
                    ? (isEn
                        ? `Because the root degree (${degExpr}) is odd, the real root of a negative number (${radExpr}) is negative.`
                        : `Kökün dərəcəsi (${degExpr}) tək ədəd olduğu üçün mənfi ədədin (${radExpr}) həqiqi kökü mənfidir.`)
                    : (isEn
                        ? `Find a real number y such that y<sup>${degExpr}</sup> = ${radExpr}.`
                        : `y<sup>${degExpr}</sup> = ${radExpr} şərtini ödəyən həqiqi y ədədini tapın.`),
                substeps: [
                    {
                        formula: `(${finalVal})<sup>${degExpr}</sup> = ${isFinite(radVal) ? radVal : radExpr}`,
                        explanation: isEn ? `Verify by raising ${finalVal} to power ${degExpr}.` : `${finalVal} ədədini ${degExpr} dərəcəsinə yüksəltməklə yoxlayın.`
                    }
                ]
            });

            steps.push({
                title: isEn ? "2. Final Result" : "2. Yekun nəticə",
                formula: `${supDeg}√(${radExpr}) = ${finalVal}`,
                explanation: isEn ? "Exact real n-th root computed." : "Dəqiq həqiqi n-ci dərəcədən kök hesablandı."
            });

            return {
                empty: false,
                hasVariable: false,
                expression: raw,
                finalResult: finalVal,
                steps,
                altForms
            };
        }

        // DEFAULT: General Arithmetic Steps (PEMDAS breakdown)
        // Try to build intermediate multi-factor steps that preserve full context
        const intermediateSteps = buildIntermediateSteps(raw, finalVal, isEn, MathCore, angleMode);

        if (intermediateSteps && intermediateSteps.length > 0) {
            intermediateSteps.forEach(s => steps.push(s));
        } else {
            steps.push({
                title: isEn ? "1. Expression structure" : "1. İfadənin strukturu",
                formula: formatHumanMath(raw),
                explanation: isEn
                    ? "Evaluate following standard mathematical order of operations (PEMDAS)."
                    : "Standart riyazi əməliyyat ardıcıllığı (mötərizələr, qüvvətlər, vurma/bölmə, toplama/çıxma) ilə icra olunur.",
                substeps: [
                    {
                        formula: 'PEMDAS: P → E → MD → AS',
                        explanation: isEn ? "Parentheses → Exponents → Multiplication/Division → Addition/Subtraction." : "Mötərizələr → Qüvvətlər → Vurma/Bölmə → Toplama/Çıxma."
                    }
                ]
            });

            if (finalVal !== null) {
                steps.push({
                    title: isEn ? "2. Evaluated result" : "2. Yekun nəticə",
                    formula: `= ${finalVal}`,
                    explanation: isEn ? "Cleaned of floating-point precision artifacts." : "IEEE-754 üzən nöqtə dəqiqlik təmizləyicisi ilə hesablandı.",
                    substeps: [
                        {
                            formula: `${formatHumanMath(raw)} = ${finalVal}`,
                            explanation: isEn ? "Final value verified." : "Yekun qiymət təsdiqləndi."
                        }
                    ]
                });
            }
        }

        return {
            empty: false,
            hasVariable: false,
            expression: formatHumanMath(raw),
            finalResult: finalVal,
            steps,
            altForms
        };
    }

    /**
     * Build intermediate step cards that preserve full expression context.
     * For compound expressions like "√5 × 3 2/3", this ensures the LHS
     * of each step shows the complete expression rather than dropping earlier factors.
     */
    function buildIntermediateSteps(raw, finalVal, isEn, MC, angleMode) {
        if (finalVal === null || !isFinite(finalVal)) return null;

        // Tokenize by top-level + or - operators (respecting parentheses)
        const tokens = tokenizeTopLevel(raw);
        if (!tokens || tokens.length < 2) {
            // For single-term or simple compound multiplication: try factor decomposition
            const factors = tokenizeFactors(raw);
            if (!factors || factors.length < 2) return null;

            // Multi-factor expression: evaluate each factor while preserving full context
            const steps = [];
            let stepNum = 1;

            steps.push({
                title: isEn ? `${stepNum++}. Expression structure` : `${stepNum++}. İfadənin strukturu`,
                formula: formatHumanMath(raw),
                explanation: isEn
                    ? "Identify each factor in the expression and evaluate them following PEMDAS."
                    : "İfadədəki hər bir vuruğu müəyyən edin və PEMDAS qaydasına uyğun hesablayın.",
                substeps: [
                    {
                        formula: 'PEMDAS: P → E → MD → AS',
                        explanation: isEn ? "Parentheses → Exponents → Multiplication/Division → Addition/Subtraction." : "Mötərizələr → Qüvvətlər → Vurma/Bölmə → Toplama/Çıxma."
                    }
                ]
            });

            // Show intermediate evaluations preserving full expression context
            const partialParts = [];
            const substepsDetail = [];
            for (let i = 0; i < factors.length; i++) {
                const factor = factors[i].term.trim();
                const op = factors[i].op;
                let factorVal;
                try {
                    factorVal = MC && typeof MC.evaluate === 'function'
                        ? MC.evaluate(factor, { angleMode, lang: isEn ? 'en' : 'az' })
                        : null;
                } catch (e) { factorVal = null; }

                if (factorVal !== null && factor !== String(factorVal)) {
                    substepsDetail.push({
                        formula: `${formatHumanMath(factor)} = ${factorVal}`,
                        explanation: isEn ? `Evaluate factor: ${formatHumanMath(factor)}` : `Vuruğu hesablayın: ${formatHumanMath(factor)}`
                    });
                    partialParts.push(String(factorVal));
                } else {
                    partialParts.push(formatHumanMath(factor));
                }
                if (op) {
                    partialParts.push(op === '*' ? '×' : op);
                }
            }
            const partialExpr = partialParts.join(' ').trim();

            if (substepsDetail.length > 0) {
                steps.push({
                    title: isEn ? `${stepNum++}. Evaluate individual factors` : `${stepNum++}. Hər bir vuruğu hesablayın`,
                    formula: `${formatHumanMath(raw)} → ${formatHumanMath(partialExpr)}`,
                    explanation: isEn
                        ? "Evaluate each sub-expression while preserving the full expression context."
                        : "Tam ifadə kontekstini qoruyaraq hər bir alt-ifadəni hesablayın.",
                    substeps: substepsDetail
                });
            }

            steps.push({
                title: isEn ? `${stepNum++}. Final Result` : `${stepNum++}. Yekun nəticə`,
                formula: `${formatHumanMath(raw)} = ${finalVal}`,
                explanation: isEn ? "Full expression evaluated with exact precision." : "Tam ifadə dəqiq arifmetik ilə hesablandı.",
                substeps: [
                    {
                        formula: `= ${finalVal}`,
                        explanation: isEn ? "Final value verified." : "Yekun qiymət təsdiqləndi."
                    }
                ]
            });

            return steps;
        }

        // Multi-term addition/subtraction: show each term evaluation
        const steps = [];
        let stepNum = 1;

        steps.push({
            title: isEn ? `${stepNum++}. Expression structure` : `${stepNum++}. İfadənin strukturu`,
            formula: formatHumanMath(raw),
            explanation: isEn
                ? "Evaluate following standard mathematical order of operations (PEMDAS)."
                : "Standart riyazi əməliyyat ardıcıllığı ilə icra olunur.",
            substeps: [
                {
                    formula: 'PEMDAS: P → E → MD → AS',
                    explanation: isEn ? "Parentheses → Exponents → Multiplication/Division → Addition/Subtraction." : "Mötərizələr → Qüvvətlər → Vurma/Bölmə → Toplama/Çıxma."
                }
            ]
        });

        const termDetails = [];
        for (const t of tokens) {
            const term = t.term.trim();
            let termVal;
            try {
                termVal = MC && typeof MC.evaluate === 'function'
                    ? MC.evaluate(term, { angleMode, lang: isEn ? 'en' : 'az' })
                    : null;
            } catch (e) { termVal = null; }

            if (termVal !== null && term !== String(termVal)) {
                termDetails.push({
                    formula: `${formatHumanMath(term)} = ${termVal}`,
                    explanation: isEn ? `Evaluate term: ${formatHumanMath(term)}` : `Həddi hesablayın: ${formatHumanMath(term)}`
                });
            }
        }

        if (termDetails.length > 0) {
            steps.push({
                title: isEn ? `${stepNum++}. Evaluate each term` : `${stepNum++}. Hər bir həddi hesablayın`,
                formula: formatHumanMath(raw),
                explanation: isEn ? "Compute sub-expressions preserving full expression context." : "Tam ifadə kontekstini qoruyaraq alt-ifadələri hesablayın.",
                substeps: termDetails
            });
        }

        steps.push({
            title: isEn ? `${stepNum++}. Final Result` : `${stepNum++}. Yekun nəticə`,
            formula: `${formatHumanMath(raw)} = ${finalVal}`,
            explanation: isEn ? "Cleaned of floating-point precision artifacts." : "IEEE-754 üzən nöqtə dəqiqlik təmizləyicisi ilə hesablandı.",
            substeps: [
                {
                    formula: `= ${finalVal}`,
                    explanation: isEn ? "Final value verified." : "Yekun qiymət təsdiqləndi."
                }
            ]
        });

        return steps;
    }

    /**
     * Tokenize expression into top-level terms split by + or - (outside parentheses).
     */
    function tokenizeTopLevel(expr) {
        const tokens = [];
        let depth = 0;
        let current = '';
        for (let i = 0; i < expr.length; i++) {
            const ch = expr[i];
            if (ch === '(') { depth++; current += ch; }
            else if (ch === ')') { depth--; current += ch; }
            else if (depth === 0 && (ch === '+' || ch === '-') && i > 0 && current.trim()) {
                tokens.push({ term: current.trim(), op: ch });
                current = ch === '-' ? '-' : '';
            }
            else { current += ch; }
        }
        if (current.trim()) tokens.push({ term: current.trim() });
        return tokens.length >= 2 ? tokens : null;
    }

    /**
     * Tokenize expression into top-level multiplication/division factors (explicit & implicit).
     */
    function tokenizeFactors(expr) {
        const norm = normalizeMulX(expr);
        const tokens = [];
        let depth = 0;
        let current = '';
        for (let i = 0; i < norm.length; i++) {
            const ch = norm[i];
            if (ch === '(') {
                if (depth === 0 && /[\d)%!]$/.test(current.trim())) {
                    tokens.push({ term: current.trim(), op: '×' });
                    current = '';
                }
                depth++;
                current += ch;
            } else if (ch === ')') {
                depth--;
                current += ch;
            } else if (depth === 0 && (ch === '*' || ch === '×' || ch === '·' || ch === '/')) {
                if (current.trim()) tokens.push({ term: current.trim(), op: ch });
                current = '';
            } else if (depth === 0 && /\)$/.test(current.trim()) && /[\d√]/.test(ch)) {
                tokens.push({ term: current.trim(), op: '×' });
                current = ch;
            } else {
                current += ch;
            }
        }
        if (current.trim()) tokens.push({ term: current.trim() });
        return tokens.length >= 2 ? tokens : null;
    }

    function resolveSolverLang(langOverride) {
        if (langOverride === 'en' || langOverride === 'az') return langOverride;
        if (I18n && typeof I18n.getLanguage === 'function') return I18n.getLanguage();
        if (typeof window !== 'undefined' && window.I18n && typeof window.I18n.getLanguage === 'function') {
            return window.I18n.getLanguage();
        }
        if (typeof localStorage !== 'undefined') {
            try {
                const stored = localStorage.getItem('math_engine_az_lang');
                if (stored === 'en' || stored === 'az') return stored;
            } catch (e) {}
        }
        return (MathCore && MathCore.getLanguage) ? MathCore.getLanguage() : 'az';
    }

    function formatSignedIntTerm(n, varPart = '') {
        const abs = Math.abs(n);
        const coeff = (varPart && abs === 1) ? '' : String(abs);
        return n < 0 ? `− ${coeff}${varPart}` : `+ ${coeff}${varPart}`;
    }

    /**
     * Build step-by-step prime factorization / primality steps for integer constants.
     */
    function buildIntegerFactorSteps(res, isEn) {
        const steps = [];
        let stepNum = 1;

        const rawNoSpace = String(res.input || '').replace(/\s+/g, '').replace(/−/g, '-');
        const normNoSpace = String(res.normalized || '').replace(/\s+/g, '').replace(/−/g, '-');
        if (rawNoSpace && rawNoSpace !== normNoSpace) {
            steps.push({
                title: isEn ? `${stepNum++}. Evaluate numeric expression` : `${stepNum++}. Ədədi ifadəni hesablayın`,
                formula: `${formatHumanMath(res.input)} = ${res.normalized}`,
                explanation: isEn
                    ? 'Simplify the numeric expression to an integer before prime factorization.'
                    : 'Sadə vuruqlara ayırmadan əvvəl ifadəni tam ədəd şəklinə gətirin.'
            });
        }

        if (res.isPrime) {
            const absN = Math.abs(parseInt(normNoSpace, 10));
            steps.push({
                title: isEn ? `${stepNum++}. Primality check` : `${stepNum++}. Sadə ədədin yoxlanması`,
                formula: `${res.normalized} = ${res.factored}`,
                explanation: isEn
                    ? `${absN} has no positive divisors other than 1 and itself, so it is a prime number.`
                    : `${absN} ədədinin 1-dən və özündən başqa müsbət böləni yoxdur, yəni sadə ədəddir.`
            });
            steps.push({
                title: isEn ? `${stepNum++}. Final factored form` : `${stepNum++}. Yekun vuruqlara ayrılış`,
                formula: `${res.normalized} = ${res.factored}`,
                explanation: isEn
                    ? 'A prime number cannot be decomposed into smaller prime factors.'
                    : 'Sadə ədəd daha kiçik sadə vuruqlara ayrılmır.'
            });
            return steps;
        }

        const t = Array.isArray(res.trace) ? res.trace.find(item => item.stage === 'prime_factorization') : null;
        if (!t) return steps;

        if (t.value < 0) {
            steps.push({
                title: isEn ? `${stepNum++}. Factor out −1` : `${stepNum++}. Mənfi işarəsini (−1) ayırın`,
                formula: `${res.normalized} = −1 × ${t.absValue}`,
                explanation: isEn
                    ? `Separate the negative sign and factor the positive integer ${t.absValue}.`
                    : `Mənfi işarəsini −1 vuruğu kimi ayırıb ${t.absValue} müsbət tam ədədini sadə vuruqlara ayırın.`
            });
        }

        let divSubsteps;
        if (Array.isArray(t.divisionSteps) && t.divisionSteps.length <= 16) {
            divSubsteps = t.divisionSteps.map(d => ({
                formula: `${d.dividend} ÷ ${d.divisor} = ${d.quotient}`,
                explanation: isEn
                    ? `${d.dividend} is divisible by prime factor ${d.divisor}.`
                    : `${d.dividend} ədədi ${d.divisor} sadə vuruğuna qalıqsız bölünür.`
            }));
        } else {
            divSubsteps = [];
            let cur = t.absValue;
            for (const f of t.factors) {
                const divisorDisp = f.power > 1 ? `${f.prime}${toSuperscript(f.power)}` : String(f.prime);
                const next = Math.trunc(cur / Math.pow(f.prime, f.power));
                divSubsteps.push({
                    formula: `${cur} ÷ ${divisorDisp} = ${next}`,
                    explanation: isEn
                        ? `Divide by prime ${f.prime} (${f.power} time${f.power > 1 ? 's' : ''}).`
                        : `${f.prime} sadə vuruğuna ${f.power} dəfə bölün.`
                });
                cur = next;
            }
        }

        steps.push({
            title: isEn ? `${stepNum++}. Trial division by prime factors` : `${stepNum++}. Sadə vuruqlara ardıcıl bölmə`,
            formula: t.expandedProduct ? `${t.absValue} = ${t.expandedProduct}` : `${t.absValue} = ${t.groupedProduct}`,
            explanation: isEn
                ? 'Divide successively by the smallest prime divisors (2, 3, 5, ...) until the quotient reaches 1.'
                : 'Ədədi ən kiçik sadə bölənlərdən (2, 3, 5, ...) başlayaraq qismət 1 alınana qədər ardıcıl bölün.',
            substeps: divSubsteps
        });

        if (t.hasRepeatedPower) {
            const powerSummary = t.factors
                .map(f => f.power > 1
                    ? (isEn ? `${f.prime} (${f.power} times)` : `${f.prime} (${f.power} dəfə)`)
                    : (isEn ? `${f.prime} (1 time)` : `${f.prime} (1 dəfə)`))
                .join(', ');
            steps.push({
                title: isEn ? `${stepNum++}. Write repeated factors as powers` : `${stepNum++}. Təkrarlanan vuruqları qüvvət şəklində yazın`,
                formula: t.expandedProduct ? `${t.expandedProduct} = ${t.groupedProduct}` : t.groupedProduct,
                explanation: isEn
                    ? `Combine identical prime factors using exponents: ${powerSummary}.`
                    : `Eyni sadə vuruqları qüvvət üstü ilə qruplaşdırın: ${powerSummary}.`
            });
        }

        steps.push({
            title: isEn ? `${stepNum++}. Final prime factorization` : `${stepNum++}. Yekun sadə vuruqlara ayrılış`,
            formula: `${res.normalized} = ${res.factored}`,
            explanation: isEn
                ? 'Complete prime factorization verified.'
                : 'Tam sadə vuruqlara ayrılış təsdiqləndi.'
        });

        return steps;
    }

    /**
     * Step-by-step solver for polynomial factorization:
     * common factor extraction, a² − b², a³ ± b³, ax² + bx + c, and grouping.
     */
    function solveFactorization(input, langOverride) {
        const lang = resolveSolverLang(langOverride);
        const isEn = lang === 'en';

        if (!input || (typeof input === 'string' && !input.trim())) {
            return { empty: true };
        }
        if (!MathCore || typeof MathCore.factorPolynomial !== 'function') {
            return {
                empty: false,
                error: isEn ? 'Factorization engine unavailable.' : 'Vuruqlara ayırma mühərriki tapılmadı.'
            };
        }

        const res = MathCore.factorPolynomial(input, { lang });
        if (!res || !res.ok) {
            return {
                empty: false,
                expression: typeof input === 'string' ? input.trim() : '',
                error: (res && res.error) || (isEn ? 'Invalid polynomial expression.' : 'Yanlış çoxhədli ifadəsi.')
            };
        }

        if (res.method === 'prime_factorization' || res.isPrime) {
            return {
                empty: false,
                expression: res.normalized,
                finalResult: res.factored,
                factored: res.factored,
                factoredAscii: res.factoredAscii,
                method: res.method,
                methodsUsed: res.methodsUsed,
                commonFactor: res.commonFactor,
                factors: res.factors,
                primeFactors: res.primeFactors || null,
                isPrime: Boolean(res.isPrime),
                irreducible: res.irreducible,
                discriminant: res.discriminant,
                roots: res.roots,
                steps: buildIntegerFactorSteps(res, isEn)
            };
        }

        const steps = [];
        let stepNum = 1;

        // If raw input differed from expanded standard form (e.g. "(x+1)^2 - 9" -> "x² + 2x − 8")
        const rawNormCheck = res.input.replace(/\s+/g, '').replace(/\^([0-9])/g, '$1');
        const cleanNormCheck = res.normalized.replace(/\s+/g, '').replace(/−/g, '-');
        if (res.trace.length > 0 && rawNormCheck !== cleanNormCheck && res.input.includes('(')) {
            steps.push({
                title: isEn ? `${stepNum++}. Expand to standard form` : `${stepNum++}. İfadəni standart çoxhədli şəklinə gətirin`,
                formula: `${formatHumanMath(res.input)} = ${res.normalized}`,
                explanation: isEn
                    ? 'Expand brackets and combine like terms in descending degree order.'
                    : 'Mötərizələri açın və oxşar hədləri azalan dərəcə sırası ilə islah edin.',
                substeps: [
                    {
                        formula: res.normalized,
                        explanation: isEn ? `Degree: ${res.degree}` : `Çoxhədlinin dərəcəsi: ${res.degree}`
                    }
                ]
            });
        }

        for (const t of res.trace) {
            if (t.stage === 'common_factor') {
                const divisorDisp = t.commonFactor === '−1' ? '−1' : t.commonFactor;
                steps.push({
                    title: isEn ? `${stepNum++}. Extract common factor` : `${stepNum++}. Ortaq vuruğu mötərizə xaricinə çıxarın`,
                    formula: t.formula,
                    explanation: isEn
                        ? `Identify the greatest common factor (${divisorDisp}) across all terms and factor it out.`
                        : `Bütün hədlər üçün ortaq olan "${divisorDisp}" vuruğunu müəyyən edib mötərizə xaricinə çıxarın.`,
                    substeps: [
                        {
                            formula: `${isEn ? 'GCF' : 'Ortaq vuruq'} = ${divisorDisp}`,
                            explanation: isEn
                                ? `Divide each term by ${divisorDisp} to get (${t.quotient}).`
                                : `Hər bir həddi ${divisorDisp} vuruğuna böldükdə (${t.quotient}) alınır.`
                        }
                    ]
                });
            } else if (t.stage === 'diff_squares') {
                steps.push({
                    title: isEn ? `${stepNum++}. Difference of squares identity` : `${stepNum++}. Kvadratlar fərqi düsturu (a² − b²)`,
                    formula: t.formula,
                    explanation: isEn
                        ? `Apply a² − b² = (a − b)(a + b) with a = ${t.aTerm} and b = ${t.bTerm}.`
                        : `Müxtəsər vurma düsturu a² − b² = (a − b)(a + b) tətbiq olunur: a = ${t.aTerm}, b = ${t.bTerm}.`,
                    substeps: [
                        {
                            formula: `a = ${t.aTerm},  b = ${t.bTerm}`,
                            explanation: isEn ? 'Take principal square roots of both squared terms.' : 'Hər iki kvadrat həddin kvadrat kökünü tapın.'
                        },
                        {
                            formula: `a² − b² = (a − b)(a + b) = ${t.after}`,
                            explanation: isEn ? 'Write product of sum and difference.' : 'Fərq və cəm vuruqlarının hasilini yazın.'
                        }
                    ]
                });
            } else if (t.stage === 'diff_squares_irrational') {
                const vName = t.v1 || 'x';
                steps.push({
                    title: isEn ? `${stepNum++}. Difference of squares (over ℝ)` : `${stepNum++}. Kvadratlar fərqi (həqiqi ədədlər çoxluğunda)`,
                    formula: t.formula,
                    explanation: isEn
                        ? `Express the constant as a square of ${t.irr.radDisplay} and apply a² − b² = (a − b)(a + b).`
                        : `Sabit həddi (${t.irr.radDisplay})² kimi göstərib a² − b² = (a − b)(a + b) düsturunu tətbiq edin.`,
                    substeps: [
                        {
                            formula: `${vName}₁,₂ = ${t.irr.r1Display},  ${t.irr.r2Display}`,
                            explanation: isEn ? 'Exact radical roots over ℝ.' : 'Həqiqi ədədlər çoxluğunda dəqiq irrasional köklər.'
                        }
                    ]
                });
            } else if (t.stage === 'diff_cubes' || t.stage === 'sum_cubes') {
                const isSum = t.stage === 'sum_cubes';
                steps.push({
                    title: isSum
                        ? (isEn ? `${stepNum++}. Sum of cubes identity (a³ + b³)` : `${stepNum++}. Kublar cəmi düsturu (a³ + b³)`)
                        : (isEn ? `${stepNum++}. Difference of cubes identity (a³ − b³)` : `${stepNum++}. Kublar fərqi düsturu (a³ − b³)`),
                    formula: t.formula,
                    explanation: isSum
                        ? (isEn
                            ? `Apply a³ + b³ = (a + b)(a² − ab + b²) with a = ${t.aTerm} and b = ${t.bTerm}.`
                            : `Kublar cəmi düsturu a³ + b³ = (a + b)(a² − ab + b²) tətbiq edilir: a = ${t.aTerm}, b = ${t.bTerm}.`)
                        : (isEn
                            ? `Apply a³ − b³ = (a − b)(a² + ab + b²) with a = ${t.aTerm} and b = ${t.bTerm}.`
                            : `Kublar fərqi düsturu a³ − b³ = (a − b)(a² + ab + b²) tətbiq edilir: a = ${t.aTerm}, b = ${t.bTerm}.`),
                    substeps: [
                        {
                            formula: `a = ${t.aTerm},  b = ${t.bTerm}`,
                            explanation: isEn ? 'Take cube roots of both terms.' : 'Hər iki həddin kub kökünü tapın.'
                        },
                        {
                            formula: isSum
                                ? `a³ + b³ = (a + b)(a² − ab + b²)`
                                : `a³ − b³ = (a − b)(a² + ab + b²)`,
                            explanation: isEn ? 'Substitute a and b into the cubic factorization identity.' : 'a və b ifadələrini uyğun düsturda yerinə yazın.'
                        }
                    ]
                });
            } else if (t.stage === 'perfect_square') {
                const subSign = t.sign;
                steps.push({
                    title: isEn ? `${stepNum++}. Perfect square trinomial (D = 0)` : `${stepNum++}. Tam kvadrat üçhədlisi (D = 0)`,
                    formula: t.formula,
                    explanation: isEn
                        ? `Because D = b² − 4ac = 0, the trinomial collapses into a squared binomial (a ${subSign} b)².`
                        : `Diskriminant D = b² − 4ac = 0 olduğu üçün üçhədli tam kvadrat (a ${subSign} b)² düsturuna yığılır.`,
                    substeps: [
                        {
                            formula: `D = (${t.b})² − 4 × (${t.a}) × (${t.c}) = 0`,
                            explanation: isEn ? 'Discriminant equals zero (double root).' : 'Diskriminant sıfıra bərabərdir (təkrarlanan kök).'
                        },
                        {
                            formula: `(${t.aTerm})² ${subSign} 2·(${t.aTerm})·(${t.bTerm}) + (${t.bTerm})² = ${t.after}`,
                            explanation: isEn ? `Verify middle term ±2ab.` : `Orta həddin ±2ab şərtini ödədiyini yoxlayın.`
                        }
                    ]
                });
            } else if (t.stage === 'quadratic') {
                const r1Disp = t.r1.d === 1 ? String(t.r1.n) : renderFracHtml(t.r1.n, t.r1.d);
                const r2Disp = t.r2.d === 1 ? String(t.r2.n) : renderFracHtml(t.r2.n, t.r2.d);
                const vPow = t.k === 1 ? t.v1 : `${t.v1}${Math.round(t.k) === 2 ? '²' : '^' + t.k}`;
                const v2Pow = t.mode === 'homogeneous' && t.v2
                    ? (t.k === 1 ? t.v2 : `${t.v2}${Math.round(t.k) === 2 ? '²' : '^' + t.k}`)
                    : '';
                const midVar = `${vPow}${v2Pow}`;
                const endVar = v2Pow ? (t.k === 1 ? `${t.v2}²` : `${t.v2}^${2 * t.k}`) : '';
                const v1Lead = t.k === 1 ? `${t.v1}²` : `${t.v1}^${2 * t.k}`;
                const ratioLabel = v2Pow ? `(${vPow}/${v2Pow})` : vPow;
                steps.push({
                    title: isEn ? `${stepNum++}. Quadratic trinomial factorization` : `${stepNum++}. Kvadrat üçhədlinin vuruqlara ayrılması`,
                    formula: t.formula,
                    explanation: isEn
                        ? `Compute discriminant D = ${t.D} (√D = ${t.sqrtD}) and split into linear factors.`
                        : `Diskriminant D = ${t.D} (√D = ${t.sqrtD}) hesablanır və vuruqlara ayrılır.`,
                    substeps: [
                        {
                            formula: `D = (${t.b})² − 4 × (${t.a}) × (${t.c}) = ${t.D},  √${t.D} = ${t.sqrtD}`,
                            explanation: isEn ? 'Calculate discriminant D = b² − 4ac.' : 'Diskriminant D = b² − 4ac düsturu ilə hesablanır.'
                        },
                        {
                            formula: `${ratioLabel}₁ = ${r1Disp},  ${ratioLabel}₂ = ${r2Disp}`,
                            explanation: isEn ? 'Compute roots using (−b ± √D) / (2a).' : 'Kökləri (−b ± √D) / (2a) düsturu ilə tapın.'
                        },
                        {
                            formula: `${t.a === 1 ? '' : t.a}${v1Lead} ${formatSignedIntTerm(t.mSplit, midVar)} ${formatSignedIntTerm(t.nSplit, midVar)} ${formatSignedIntTerm(t.c, endVar)} = ${t.after}`,
                            explanation: isEn
                                ? `Split middle term ${t.b}${midVar} into ${t.mSplit}${midVar} and ${t.nSplit}${midVar} (product a·c = ${t.a * t.c}) and group.`
                                : `Orta həddi ${t.mSplit}${midVar} + (${t.nSplit}${midVar}) kimi parçalayıb (hasil a·c = ${t.a * t.c}) qruplaşdırın.`
                        }
                    ]
                });
            } else if (t.stage === 'quadratic_irrational') {
                const vName = t.v1 || 'x';
                steps.push({
                    title: isEn ? `${stepNum++}. Quadratic factorization over ℝ` : `${stepNum++}. Kvadrat üçhədli (həqiqi köklərlə, ℝ üzərində)`,
                    formula: t.formula,
                    explanation: isEn
                        ? `D = ${t.D} > 0 is not a rational square; factor using exact radical roots a(${vName} − ${vName}₁)(${vName} − ${vName}₂).`
                        : `D = ${t.D} > 0 tam kvadrat olmadığından dəqiq kökaltı köklərlə a(${vName} − ${vName}₁)(${vName} − ${vName}₂) şəklində yazılır.`,
                    substeps: [
                        {
                            formula: `D = (${t.b})² − 4 × (${t.a}) × (${t.c}) = ${t.D}`,
                            explanation: isEn ? 'Compute discriminant D = b² − 4ac.' : 'Diskriminantı hesablayın.'
                        },
                        {
                            formula: `${vName}₁ = ${t.irr.r1Display},  ${vName}₂ = ${t.irr.r2Display}`,
                            explanation: isEn ? 'Simplify quadratic formula roots.' : 'Kvadrat tənlik köklərini sadələşdirin.'
                        }
                    ]
                });
            } else if (t.stage === 'grouping') {
                steps.push({
                    title: isEn ? `${stepNum++}. Factor by grouping` : `${stepNum++}. Qruplaşdırma üsulu`,
                    formula: t.formula,
                    explanation: isEn
                        ? 'Pair terms with a common factor and extract the shared binomial factor.'
                        : 'Oxşar ortaq vuruğu olan hədləri cüt-cüt qruplaşdırıb ortaq ikihədlini mötərizə xaricinə çıxarın.',
                    substeps: [
                        {
                            formula: `${t.before} = ${t.grouped}`,
                            explanation: isEn ? 'Factor GCF from each pair.' : 'Hər cütdən ortaq vuruğu çıxarın.'
                        },
                        {
                            formula: t.after,
                            explanation: isEn ? 'Pull out the common binomial factor.' : 'Ortaq mötərizə ifadəsini xaricə çıxarın.'
                        }
                    ]
                });
            }
        }

        // Check irreducible polynomials (e.g. x^2 + 4 or D < 0 or prime linear)
        if (res.irreducible || res.irreducibleRemainder) {
            const hasNegD = typeof res.discriminant === 'number' && res.discriminant < 0;
            steps.push({
                title: isEn
                    ? `${stepNum++}. ${res.irreducible ? 'Irreducible polynomial' : 'Remaining quadratic factor'}`
                    : `${stepNum++}. ${res.irreducible ? 'Vuruqlara ayrılmayan ifadə' : 'Qalıq kvadratik vuruq'}`,
                formula: hasNegD ? `D = ${res.discriminant} < 0` : res.factored,
                explanation: hasNegD
                    ? (isEn
                        ? `The discriminant is negative (D = ${res.discriminant} < 0), so it has no real roots and cannot be factored further over ℝ.`
                        : `Diskriminant mənfi olduğu üçün (D = ${res.discriminant} < 0) həqiqi kökü yoxdur və həqiqi ədədlər çoxluğunda daha kiçik vuruqlara ayrılmır.`)
                    : (isEn
                        ? 'The expression is already in its simplest irreducible polynomial form.'
                        : 'İfadə artıq ən sadə, vuruqlara ayrılmayan şəkildədir.')
            });
        }

        // Final Summary Step
        steps.push({
            title: isEn ? `${stepNum++}. Final factored form` : `${stepNum++}. Yekun vuruqlara ayrılış`,
            formula: `${res.normalized} = ${res.factored}`,
            explanation: res.irreducible
                ? (isEn ? 'Polynomial cannot be factored non-trivially over ℝ.' : 'Çoxhədli həqiqi ədədlər çoxluğunda vuruqlara ayrılmır.')
                : (isEn ? 'Complete factorization verified.' : 'Tam vuruqlara ayrılış təsdiqləndi.')
        });

        return {
            empty: false,
            expression: res.normalized,
            finalResult: res.factored,
            factored: res.factored,
            factoredAscii: res.factoredAscii,
            method: res.method,
            methodsUsed: res.methodsUsed,
            commonFactor: res.commonFactor,
            factors: res.factors,
            irreducible: res.irreducible,
            discriminant: res.discriminant,
            roots: res.roots,
            steps
        };
    }

    /**
     * Step-by-step solver for scientific & angle unit conversions (incl. DEG/RAD/GRAD/DMS).
     */
    function solveUnitConversion(value, fromUnit, toUnit, categoryOrOpts = null, langOverride = null) {
        const lang = resolveSolverLang(langOverride);
        const isEn = lang === 'en';

        if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
            return { empty: true };
        }
        if (!MathCore || typeof MathCore.convertUnit !== 'function') {
            return {
                empty: false,
                error: isEn ? 'Unit converter unavailable.' : 'Vahid çeviricisi tapılmadı.'
            };
        }

        const res = MathCore.convertUnit(value, fromUnit, toUnit, categoryOrOpts);
        if (!res || !res.ok) {
            return {
                empty: false,
                error: (res && res.error) || (isEn ? 'Invalid unit conversion.' : 'Yanlış vahid çevirməsi.')
            };
        }

        const catInfo = MathCore.UNIT_CATEGORIES ? MathCore.UNIT_CATEGORIES[res.category] : null;
        const baseObj = catInfo && catInfo.units[res.baseUnit] ? catInfo.units[res.baseUnit] : null;
        const baseSym = baseObj ? baseObj.symbol : res.baseUnit;
        const fromDisplay = res.fromUnit === 'DMS' ? res.value : `${res.value} ${res.fromSymbol}`;
        const toDisplay = res.toUnit === 'DMS' ? res.formattedResult : `${res.formattedResult} ${res.toSymbol}`;
        const steps = [];
        let stepNum = 1;

        if (res.category === 'angle' && (res.fromUnit === 'DMS' || res.toUnit === 'DMS')) {
            if (res.fromUnit === 'DMS' && res.parsedDms) {
                const p = res.parsedDms;
                const sgnPrefix = p.sign < 0 ? '−' : '';
                steps.push({
                    title: isEn ? `${stepNum++}. Convert DMS to decimal degrees` : `${stepNum++}. DMS-i onluq dərəcəyə çevirin`,
                    formula: `${res.value} = ${sgnPrefix}(${p.deg} + ${p.min}/60 + ${p.sec}/3600)° = ${res.baseValue}°`,
                    explanation: isEn
                        ? 'Convert minutes by dividing by 60 and seconds by dividing by 3600.'
                        : 'Dəqiqələri 60-a, saniyələri isə 3600-a bölüb dərəcəyə əlavə edin.',
                    substeps: [
                        {
                            formula: `1° = 60′,  1′ = 60″  →  1° = 3600″`,
                            explanation: isEn ? 'Sexagesimal degree relation.' : 'Altmışlıq bucaq dərəcəsi münasibəti.'
                        }
                    ]
                });
            } else if (res.fromUnit !== 'DEG') {
                steps.push({
                    title: isEn ? `${stepNum++}. Convert to degrees (DEG)` : `${stepNum++}. Dərəcəyə (DEG) çevirin`,
                    formula: res.fromUnit === 'RAD'
                        ? `${res.value} rad × 180 / π = ${res.baseValue}°`
                        : `${res.value} grad × 0.9 = ${res.baseValue}°`,
                    explanation: isEn
                        ? `First convert ${res.fromUnit} to decimal degrees as the intermediate angle unit.`
                        : `Əvvəlcə ${res.fromUnit} vahidini aralıq olaraq onluq dərəcəyə (DEG) çevirin.`
                });
            }

            if (res.toUnit === 'DMS' && res.dms) {
                const absDeg = Math.abs(res.baseValue);
                const dPart = res.dms.deg;
                const remMin = (absDeg - dPart) * 60;
                steps.push({
                    title: isEn ? `${stepNum++}. Split decimal degrees into D° M′ S″` : `${stepNum++}. Onluq dərəcəni D° M′ S″ hissələrinə ayırın`,
                    formula: `${res.baseValue}° → ${res.dms.formatted}`,
                    explanation: isEn
                        ? 'Take whole part as degrees D, multiply fractional remainder by 60 for minutes M, and again by 60 for seconds S.'
                        : 'Tam hissəni dərəcə (D), kəsr hissəni 60-a vuraraq dəqiqəni (M), qalan kəsri yenidən 60-a vuraraq saniyəni (S) tapın.',
                    substeps: [
                        {
                            formula: `D = ${dPart}°,  (|deg| − D) × 60 = ${MathCore.cleanPrecision(remMin, 6)}′ → M = ${res.dms.min}′`,
                            explanation: isEn ? 'Extract whole degrees and minutes.' : 'Tam dərəcə və dəqiqə hissəsini ayırın.'
                        },
                        {
                            formula: `S = ${res.dms.sec}″`,
                            explanation: isEn ? 'Multiply remaining fractional minute by 60 for seconds.' : 'Qalıq dəqiqə hissəsini 60-a vurun.'
                        }
                    ]
                });
            } else if (res.toUnit !== 'DEG') {
                const piNote = res.angleSummary && res.angleSummary.piMultiple ? ` (${res.angleSummary.piMultiple})` : '';
                steps.push({
                    title: isEn ? `${stepNum++}. Convert degrees to ${res.toUnit}` : `${stepNum++}. Dərəcədən ${res.toUnit} vahidinə çevirin`,
                    formula: res.toUnit === 'RAD'
                        ? `${res.baseValue}° × π / 180 = ${res.formattedResult} rad${piNote}`
                        : `${res.baseValue}° × 400 / 360 = ${res.formattedResult} grad`,
                    explanation: res.toUnit === 'RAD'
                        ? (isEn ? 'Multiply degrees by π / 180.' : 'Dərəcəni π / 180 nisbətinə vurun.')
                        : (isEn ? 'Multiply degrees by 10 / 9 (400 grad = 360°).' : 'Dərəcəni 10 / 9 əmsalına vurun (400 grad = 360°).')
                });
            }
        } else {
            const directFormula = res.category === 'angle'
                ? '180° = π rad = 200 grad'
                : res.formula;

            steps.push({
                title: isEn ? `${stepNum++}. Conversion ratio` : `${stepNum++}. Çevirmə əmsalı`,
                formula: directFormula,
                explanation: isEn
                    ? `Multiply input value by conversion factor (${res.factor}).`
                    : `Daxil edilən qiyməti çevirmə əmsalına (${res.factor}) vurun.`,
                substeps: (res.fromUnit !== res.baseUnit && res.toUnit !== res.baseUnit)
                    ? [
                        {
                            formula: `${fromDisplay} = ${res.baseValue} ${baseSym} → ${toDisplay}`,
                            explanation: isEn
                                ? `Via SI/base unit (${baseSym}).`
                                : `Əsas baza vahidi (${baseSym}) üzərindən aralıq keçid.`
                        }
                    ]
                    : undefined
            });
        }

        steps.push({
            title: isEn ? `${stepNum++}. Converted result` : `${stepNum++}. Yekun nəticə`,
            formula: `${fromDisplay} = ${toDisplay}`,
            explanation: isEn ? 'Scientific precision preserved.' : 'Elmi dəqiqlik qorunmaqla hesablandı.'
        });

        return {
            empty: false,
            expression: fromDisplay,
            finalResult: toDisplay,
            conversion: res,
            steps
        };
    }

    function polyCoeffMap(poly, varName) {
        const map = {};
        (poly || []).forEach(term => {
            const vars = term.vars || {};
            const keys = Object.keys(vars);
            let deg = null;
            if (keys.length === 0) deg = 0;
            else if (keys.length === 1 && keys[0] === varName) deg = vars[varName];
            if (deg === null || !Number.isFinite(deg)) return;
            const value = term.coeff && term.coeff.d ? term.coeff.n / term.coeff.d : Number(term.coeff && term.coeff.n);
            map[deg] = (map[deg] || 0) + value;
        });
        return map;
    }

    function formatPolyTerms(terms) {
        if (!terms || terms.length === 0) return '0';
        return terms.map((term, index) => {
            const coeff = term.coeff && term.coeff.d ? term.coeff.n / term.coeff.d : Number(term.coeff && term.coeff.n);
            const vars = term.vars || {};
            const varStr = Object.keys(vars).map(v => (vars[v] === 1 ? v : `${v}^${vars[v]}`)).join('*');
            const abs = Math.abs(coeff);
            const coeffStr = (varStr && abs === 1) ? '' : String(MathCore.cleanPrecision(abs));
            const body = `${coeffStr}${varStr}`;
            if (index === 0) return coeff < 0 ? `−${body}` : body;
            return coeff < 0 ? ` − ${body}` : ` + ${body}`;
        }).join('');
    }

    function negatePolyTerms(terms) {
        return (terms || []).map(term => ({
            coeff: { n: -term.coeff.n, d: term.coeff.d },
            vars: term.vars || {}
        })).sort((a, b) => {
            const da = Object.values(a.vars).reduce((s, v) => s + v, 0);
            const db = Object.values(b.vars).reduce((s, v) => s + v, 0);
            return da - db;
        });
    }

    /**
     * Step-by-step handler for function definitions: y = 2x, y = x² - 4, f(x) = sin(x)
     */
    function solveFunctionDefinition(raw, lhs, rhs, lang, angleMode) {
        const isEn = lang === 'en';
        try {
            if (MathCore && typeof MathCore.tokenize === 'function' && typeof MathCore.toRPN === 'function') {
                MathCore.toRPN(MathCore.tokenize(rhs));
            }
        } catch (e) {
            return { hasVariable: false, error: e.message };
        }

        const formattedDef = `${formatHumanMath(lhs)} = ${formatHumanMath(rhs)}`;
        const steps = [
            {
                title: isEn ? '1. Function definition & 2D graph' : '1. Funksiya təyini və 2D qrafik',
                formula: formattedDef,
                explanation: isEn
                    ? `${formatHumanMath(lhs)} defines y as a function of x; its curve is plotted on the 2D graph.`
                    : `${formatHumanMath(lhs)} yazılışı x arqumentindən asılı funksiyanı ifadə edir və 2D qrafik müstəvisində çəkilir.`,
                rule: isEn
                    ? 'Rule: each input x maps to y = f(x) on the coordinate plane.'
                    : 'Qayda: koordinat müstəvisində hər x arqumentinə uyğun y = f(x) nöqtəsi qurulur.'
            }
        ];

        const extraSteps = solveSymbolicSteps(rhs, lang);
        extraSteps.forEach((st, idx) => {
            steps.push({
                ...st,
                title: st.title.replace(/^\d+\./, `${idx + 2}.`)
            });
        });

        return {
            empty: false,
            isFunction: true,
            hasVariable: true,
            expression: raw,
            plotExpression: rhs,
            finalResult: formattedDef,
            steps
        };
    }

    /**
     * Step-by-step equation solver for "LHS = RHS" inputs.
     */
    function solveEquation(raw, lang, angleMode) {
        const isEn = lang === 'en';
        const parts = String(raw).split('=');
        const lhs = parts[0].trim();
        const rhs = parts.slice(1).join('=').trim();

        // Check pure numeric equality first (e.g. "5 + 2 = 7", "5 + 2 = 8", "sin(30) = 0.5")
        if (MathCore && typeof MathCore.evaluate === 'function') {
            try {
                const lhsVal = MathCore.evaluate(lhs, { angleMode, lang });
                const rhsVal = MathCore.evaluate(rhs, { angleMode, lang });
                if (typeof lhsVal === 'number' && Number.isFinite(lhsVal) && typeof rhsVal === 'number' && Number.isFinite(rhsVal)) {
                    const isTrue = Math.abs(lhsVal - rhsVal) <= 1e-9 * Math.max(1, Math.abs(lhsVal), Math.abs(rhsVal));
                    const steps = [
                        {
                            title: isEn ? '1. Evaluate the left-hand side' : '1. Sol tərəfi hesablayın',
                            formula: `${formatHumanMath(lhs)} = ${lhsVal}`,
                            explanation: isEn ? `Compute the numerical value of the left expression.` : `Sol tərəfdəki ifadənin ədədi qiymətini hesablayırıq.`
                        },
                        {
                            title: isEn ? '2. Evaluate the right-hand side' : '2. Sağ tərəfi hesablayın',
                            formula: `${formatHumanMath(rhs)} = ${rhsVal}`,
                            explanation: isEn ? `Compute the numerical value of the right expression.` : `Sağ tərəfdəki ifadənin ədədi qiymətini hesablayırıq.`
                        },
                        {
                            title: isEn ? '3. Verify the equality' : '3. Bərabərliyi yoxlayın',
                            formula: `${lhsVal} ${isTrue ? '=' : '≠'} ${rhsVal}`,
                            explanation: isTrue
                                ? (isEn ? 'Both sides are equal, so the equality is true.' : 'Sol və sağ tərəf bərabər olduğu üçün bərabərlik doğrudur.')
                                : (isEn ? 'The two sides are unequal, so the equality is false.' : 'Sol və sağ tərəf fərqli olduğu üçün bərabərlik yanlışdır.'),
                            rule: isEn
                                ? 'Rule: a numeric equality is true when both sides evaluate to the same number.'
                                : 'Qayda: ədədi bərabərlik sol və sağ tərəfin qiymətləri eyni olduqda doğrudur.'
                        }
                    ];
                    return {
                        empty: false,
                        isNumericEquality: true,
                        isTrue,
                        lhsVal,
                        rhsVal,
                        expression: raw,
                        finalResult: isTrue
                            ? (isEn ? `True (${lhsVal} = ${rhsVal})` : `Doğrudur (${lhsVal} = ${rhsVal})`)
                            : (isEn ? `False (${lhsVal} ≠ ${rhsVal})` : `Yanlışdır (${lhsVal} ≠ ${rhsVal})`),
                        steps
                    };
                }
            } catch (e) {}
        }

        let parsed;
        try {
            parsed = MathCore.parsePolynomial(`(${lhs}) - (${rhs})`);
        } catch (e) {
            return { hasVariable: false, error: e.message };
        }

        const poly = parsed.poly || [];
        const vars = [];
        poly.forEach(term => Object.keys(term.vars || {}).forEach(v => {
            if (!vars.includes(v)) vars.push(v);
        }));

        const steps = [];
        const normalized = formatPolyTerms(poly) || '0';

        steps.push({
            title: isEn ? '1. Move every term to one side' : '1. Bütün hədləri bir tərəfə keçirin',
            formula: `${formatHumanMath(lhs)} = ${formatHumanMath(rhs)} → ${formatHumanMath(normalized)} = 0`,
            explanation: isEn
                ? `Subtract the right-hand side from both sides: (${lhs}) − (${rhs}) = 0.`
                : `Sağ tərəfi hər iki tərəfdən çıxırıq: (${lhs}) − (${rhs}) = 0.`,
            rule: isEn
                ? 'Rule: adding or subtracting the same expression on both sides keeps the equality.'
                : 'Qayda: bərabərliyin hər iki tərəfinə eyni ifadə əlavə etdikdə və ya çıxdıqda bərabərlik pozulmur.'
        });

        if (vars.length === 0) {
            const constant = polyCoeffMap(poly, 'x')[0] || 0;
            const truth = Math.abs(constant) < 1e-12;
            steps.push({
                title: isEn ? '2. Check the constant equality' : '2. Sabit bərabərliyi yoxlayın',
                formula: `${formatHumanMath(normalized)} = 0`,
                explanation: truth
                    ? (isEn ? 'Both sides are equal, so the equality is true.' : 'Hər iki tərəf eynidir, bərabərlik doğrudur.')
                    : (isEn ? 'The two sides are not equal, so the equality is false.' : 'Tərəflər bərabər deyil, bərabərlik yanlışdır.'),
                rule: isEn ? 'Rule: a constant equality is either always true or always false.' : 'Qayda: sabit bərabərlik ya həmişə doğrudur, ya da həmişə yanlışdır.'
            });
            return { empty: false, expression: raw, finalResult: truth ? (isEn ? 'True' : 'Doğrudur') : (isEn ? 'False' : 'Yanlışdır'), steps };
        }

        if (vars.length >= 2) {
            const target = vars[0];
            const targetTerms = poly.filter(term => {
                const keys = Object.keys(term.vars || {});
                return keys.length === 1 && keys[0] === target;
            });
            const restTerms = poly.filter(term => {
                const keys = Object.keys(term.vars || {});
                return !(keys.length === 1 && keys[0] === target);
            });
            const coeff = targetTerms.reduce((sum, term) => sum + (term.coeff.d ? term.coeff.n / term.coeff.d : term.coeff.n), 0) || 1;
            const restStr = formatPolyTerms(restTerms);
            const negated = formatPolyTerms(negatePolyTerms(restTerms));
            const solved = coeff === 1 ? negated : `(${negated}) / ${MathCore.cleanPrecision(coeff)}`;

            steps.push({
                title: isEn ? `2. Isolate ${target}` : `2. ${target} dəyişənini təcrid edin`,
                formula: `${formatHumanMath(normalized)} = 0 → ${target} = ${formatHumanMath(solved)}`,
                explanation: isEn
                    ? `Keep ${target} alone on the left and move the remaining terms (${restStr}) to the right.`
                    : `${target} dəyişənini solda tək saxlayırıq, qalan hədləri (${restStr}) sağ tərəfə keçiririk.`,
                rule: isEn
                    ? 'Rule: a two-variable linear equation has infinitely many solutions; one variable is expressed through the other.'
                    : 'Qayda: iki dəyişənli xətti tənliyin sonsuz sayda həlli var; bir dəyişən digəri ilə ifadə olunur.'
            });

            // Integer solution examples for two-variable linear equations
            if (vars.length === 2) {
                const maxDeg = Math.max(...poly.map(t => Object.values(t.vars || {}).reduce((s, d) => s + d, 0)));
                if (maxDeg === 1) {
                    const v1 = vars[0];
                    const v2 = vars[1];
                    let c1 = 0, c2 = 0, c0 = 0;
                    poly.forEach(t => {
                        const val = t.coeff.d ? t.coeff.n / t.coeff.d : t.coeff.n;
                        const keys = Object.keys(t.vars || {});
                        if (keys.length === 0) c0 += val;
                        else if (keys[0] === v1) c1 += val;
                        else if (keys[0] === v2) c2 += val;
                    });
                    if (Math.abs(c1) > 1e-12) {
                        const candidates = [0, 1, 2, 3, -1, 4, 5, -2, 6, 7, -3, 8, 9, 10, -4, -5];
                        const pairs = [];
                        for (const v2Val of candidates) {
                            const v1Val = (-c0 - c2 * v2Val) / c1;
                            if (Math.abs(v1Val - Math.round(v1Val)) < 1e-9) {
                                pairs.push([Math.round(v1Val), v2Val]);
                                if (pairs.length >= 4) break;
                            }
                        }
                        if (pairs.length > 0) {
                            steps.push({
                                title: isEn ? '3. Integer solution examples' : '3. Tam ədədli həll nümunələri',
                                formula: `(${v1}, ${v2}) = ${pairs.map(p => `(${p[0]}, ${p[1]})`).join(', ')}`,
                                explanation: isEn
                                    ? `Substitute sample integers for ${v2} to obtain integer pairs (${v1}, ${v2}).`
                                    : `${v2} üçün tam qiymətlər verərək uyğun (${v1}, ${v2}) tam ədədli həll cütlərini alırıq.`,
                                substeps: pairs.map(p => ({
                                    formula: `${v2} = ${p[1]} → ${v1} = ${p[0]}`,
                                    explanation: isEn
                                        ? `Check: (${v1}, ${v2}) = (${p[0]}, ${p[1]}) satisfies the equation.`
                                        : `Yoxlama: (${v1}, ${v2}) = (${p[0]}, ${p[1]}) cütü tənliyi ödəyir.`
                                }))
                            });
                        }
                    }
                }
            }

            return {
                empty: false,
                expression: raw,
                finalResult: `${target} = ${formatHumanMath(solved)}`,
                steps
            };
        }

        const varName = vars[0];
        const coeffs = polyCoeffMap(poly, varName);
        const degrees = Object.keys(coeffs).map(Number).filter(d => Math.abs(coeffs[d]) > 1e-12);
        const degree = degrees.length ? Math.max(...degrees) : 0;

        if (degree === 1) {
            const a = coeffs[1];
            const b = coeffs[0] || 0;
            const root = -b / a;
            steps.push({
                title: isEn ? `2. Isolate the ${varName} term` : `2. ${varName} həddini təcrid edin`,
                formula: `${MathCore.cleanPrecision(a)}${varName} = ${MathCore.cleanPrecision(-b)}`,
                explanation: isEn
                    ? `Move the constant ${MathCore.cleanPrecision(b)} to the right side.`
                    : `Sabit həddi (${MathCore.cleanPrecision(b)}) sağ tərəfə keçiririk.`,
                rule: isEn ? 'Rule: the same number added to both sides keeps the balance.' : 'Qayda: hər iki tərəfə eyni ədədi əlavə etdikdə tarazlıq qorunur.'
            });
            steps.push({
                title: isEn ? '3. Divide both sides by the coefficient' : '3. Hər iki tərəfi əmsala bölün',
                formula: `${varName} = ${MathCore.cleanPrecision(-b)} / ${MathCore.cleanPrecision(a)} = ${MathCore.cleanPrecision(root)}`,
                explanation: isEn
                    ? `Divide by ${MathCore.cleanPrecision(a)} to leave ${varName} alone.`
                    : `${varName} tək qalsın deyə ${MathCore.cleanPrecision(a)} əmsalına bölürük.`,
                rule: isEn ? 'Rule: dividing both sides by the same non-zero number keeps the equality.' : 'Qayda: hər iki tərəfi sıfırdan fərqli eyni ədədə böldükdə bərabərlik pozulmur.'
            });
            return { empty: false, expression: raw, finalResult: `${varName} = ${MathCore.cleanPrecision(root)}`, steps };
        }

        if (degree === 2) {
            const a = coeffs[2];
            const b = coeffs[1] || 0;
            const c = coeffs[0] || 0;
            const disc = b * b - 4 * a * c;
            steps.push({
                title: isEn ? '2. Identify the coefficients' : '2. Əmsalları müəyyən edin',
                formula: `a = ${MathCore.cleanPrecision(a)}, b = ${MathCore.cleanPrecision(b)}, c = ${MathCore.cleanPrecision(c)}`,
                explanation: isEn
                    ? `Compare with the standard form a${varName}² + b${varName} + c = 0.`
                    : `a${varName}² + b${varName} + c = 0 standart forması ilə müqayisə edirik.`,
                rule: isEn ? 'Rule: every quadratic can be written as a·x² + b·x + c = 0.' : 'Qayda: hər kvadrat tənlik a·x² + b·x + c = 0 şəklində yazıla bilər.'
            });
            steps.push({
                title: isEn ? '3. Compute the discriminant' : '3. Diskriminantı hesablayın',
                formula: `D = b² − 4ac = (${MathCore.cleanPrecision(b)})² − 4·${MathCore.cleanPrecision(a)}·${MathCore.cleanPrecision(c)} = ${MathCore.cleanPrecision(disc)}`,
                explanation: isEn
                    ? 'The sign of D decides how many real roots the equation has.'
                    : 'D-nin işarəsi tənliyin neçə həqiqi kökü olduğunu müəyyən edir.',
                rule: isEn ? 'Rule: D > 0 gives two roots, D = 0 gives one, D < 0 gives no real roots.' : 'Qayda: D > 0 iki kök, D = 0 bir kök, D < 0 həqiqi kök yoxdur.'
            });

            if (disc < 0) {
                steps.push({
                    title: isEn ? '4. No real roots' : '4. Həqiqi kök yoxdur',
                    formula: `D = ${MathCore.cleanPrecision(disc)} < 0`,
                    explanation: isEn ? 'The parabola does not cross the x-axis.' : 'Parabola x oxunu kəsmir.',
                    rule: isEn ? 'Rule: a negative discriminant means the roots are complex.' : 'Qayda: mənfi diskriminant köklərin kompleks olduğunu bildirir.'
                });
                return { empty: false, expression: raw, finalResult: isEn ? 'No real roots' : 'Həqiqi kök yoxdur', steps };
            }

            const sqrtD = Math.sqrt(disc);
            const r1 = (-b + sqrtD) / (2 * a);
            const r2 = (-b - sqrtD) / (2 * a);
            steps.push({
                title: isEn ? '4. Apply the quadratic formula' : '4. Kvadrat köklər düsturunu tətbiq edin',
                formula: `${varName}₁,₂ = (−b ± √D) / 2a = (${MathCore.cleanPrecision(-b)} ± ${MathCore.cleanPrecision(sqrtD)}) / ${MathCore.cleanPrecision(2 * a)}`,
                explanation: isEn
                    ? `Substitute a, b and D into x = (−b ± √D) / 2a.`
                    : `a, b və D-ni x = (−b ± √D) / 2a düsturunda yerinə qoyuruq.`,
                rule: isEn ? 'Rule: the quadratic formula always produces both roots.' : 'Qayda: kvadrat köklər düsturu hər iki kökü verir.'
            });
            steps.push({
                title: isEn ? '5. Write both roots' : '5. Hər iki kökü yazın',
                formula: `${varName}₁ = ${MathCore.cleanPrecision(r1)}, ${varName}₂ = ${MathCore.cleanPrecision(r2)}`,
                explanation: isEn ? 'One root uses +√D, the other uses −√D.' : 'Bir kök +√D, digəri −√D ilə hesablanır.',
                rule: isEn ? 'Rule: a quadratic has at most two real roots.' : 'Qayda: kvadrat tənliyin ən çoxu iki həqiqi kökü olur.'
            });

            try {
                const factored = MathCore.factorPolynomial(normalized, { lang });
                if (factored && factored.ok && factored.factored) {
                    steps.push({
                        title: isEn ? '6. Factored form' : '6. Vuruqlara ayrılmış forma',
                        formula: `${formatHumanMath(factored.factored)} = 0`,
                        explanation: isEn ? 'Each factor set to zero gives one of the roots.' : 'Hər vuruğu sıfıra bərabər tutsaq, köklərdən birini alırıq.',
                        rule: isEn ? 'Rule: if a·b = 0 then a = 0 or b = 0.' : 'Qayda: a·b = 0 olarsa, a = 0 və ya b = 0 olur.'
                    });
                }
            } catch (e) {}

            return {
                empty: false,
                expression: raw,
                finalResult: `${varName}₁ = ${MathCore.cleanPrecision(r1)}, ${varName}₂ = ${MathCore.cleanPrecision(r2)}`,
                steps
            };
        }

        try {
            const factored = MathCore.factorPolynomial(normalized, { lang });
            if (factored && factored.ok && factored.factored) {
                steps.push({
                    title: isEn ? '2. Factor the polynomial' : '2. Çoxhədini vuruqlara ayırın',
                    formula: `${formatHumanMath(normalized)} = ${formatHumanMath(factored.factored)}`,
                    explanation: isEn ? 'Set every factor to zero to read the roots.' : 'Kökləri oxumaq üçün hər vuruğu sıfıra bərabər tuturuq.',
                    rule: isEn ? 'Rule: a product is zero only when one of its factors is zero.' : 'Qayda: hasil yalnız vuruqlardan biri sıfır olduqda sıfırdır.'
                });
            }
        } catch (e) {}

        return {
            empty: false,
            expression: raw,
            finalResult: isEn ? 'See factored form' : 'Vuruqlara ayrılmış formaya baxın',
            steps
        };
    }

    /**
     * Build step-by-step solution object for symbolic trigonometric & algebraic expressions.
     */
    function buildSymbolicSolution(raw, sym, lang) {
        const isEn = lang === 'en';
        const steps = [];
        let stepNum = 1;

        if (Array.isArray(sym.appliedRules) && sym.appliedRules.length > 0) {
            sym.appliedRules.forEach((ruleItem) => {
                steps.push({
                    title: isEn ? `${stepNum++}. Apply trigonometric identity` : `${stepNum++}. Triqonometrik eyniliyi tətbiq edin`,
                    formula: ruleItem.formula,
                    explanation: isEn
                        ? `Simplify using the standard trigonometric identity for ${ruleItem.arg}.`
                        : `${ruleItem.arg} dəyişəni üçün əsas triqonometrik eyniliyi tətbiq edirik.`,
                    rule: isEn ? ruleItem.ruleEn : ruleItem.ruleAz
                });
            });
        }

        if (sym.isConstant) {
            if (steps.length === 0 || sym.probedConstant) {
                steps.push({
                    title: isEn ? `${stepNum++}. Evaluate constant identity` : `${stepNum++}. Eynilik sabitinin təyini`,
                    formula: `${formatHumanMath(raw)} = ${sym.finalResult}`,
                    explanation: isEn
                        ? 'The expression evaluates identically to the same constant across multiple distinct variable values.'
                        : 'İfadə dəyişənlərin müxtəlif sınaq nöqtələrində eyni sabit ədədə bərabər çıxır.',
                    rule: isEn
                        ? 'Rule: an identity holds identically for every valid value of its variables.'
                        : 'Qayda: eynilik dəyişənlərin bütün mümkün qiymətlərində eyni sabit nəticəni verir.'
                });
            }
            steps.push({
                title: isEn ? `${stepNum++}. Final Result` : `${stepNum++}. Yekun nəticə`,
                formula: `= ${sym.finalResult}`,
                explanation: isEn ? 'Identity simplified to a constant.' : 'Eynilik sabit ədədə sadələşdirildi.'
            });
            return {
                empty: false,
                hasVariable: false,
                expression: raw,
                finalResult: sym.finalResult,
                steps
            };
        }

        // Non-constant symbolic expression
        const isPurePlotX = hasVariableX(raw) && Array.isArray(sym.variables) && sym.variables.length === 1 && sym.variables[0] === 'x';

        if (sym.factorResult && sym.factorResult.ok) {
            const factSteps = solveFactorization(raw, lang);
            if (factSteps && Array.isArray(factSteps.steps) && factSteps.steps.length > 0) {
                factSteps.steps.forEach((st, idx) => {
                    steps.push({
                        ...st,
                        title: st.title.replace(/^\d+\./, `${stepNum + idx}.`)
                    });
                });
                stepNum += factSteps.steps.length;
            }
        } else if (steps.length > 0) {
            steps.push({
                title: isEn ? `${stepNum++}. Simplified form` : `${stepNum++}. Sadələşdirilmiş ifadə`,
                formula: `${formatHumanMath(raw)} = ${sym.finalResult}`,
                explanation: isEn ? 'Expression simplified using symbolic identities.' : 'İfadə simvolik eyniliklərlə sadələşdirildi.'
            });
        } else {
            steps.push({
                title: isEn ? `${stepNum++}. Symbolic expression` : `${stepNum++}. Simvolik ifadə`,
                formula: sym.finalResult,
                explanation: isEn
                    ? `Contains free variable(s): ${sym.variables.join(', ')}.`
                    : `Dəyişən(lər) daxildir: ${sym.variables.join(', ')}.`,
                rule: isEn
                    ? 'Rule: unlike terms with different variables cannot be combined further.'
                    : 'Qayda: müxtəlif dəyişənli və ya oxşar olmayan hədlər daha artıq islah olunmur.'
            });
        }

        if (isPurePlotX) {
            const extraSteps = solveSymbolicSteps(raw, lang);
            extraSteps.forEach((st) => {
                if (!steps.some(existing => existing.formula === st.formula)) {
                    steps.push({
                        ...st,
                        title: st.title.replace(/^\d+\./, `${stepNum++}.`)
                    });
                }
            });
        }

        return {
            empty: false,
            hasVariable: isPurePlotX,
            expression: raw,
            finalResult: sym.finalResult,
            steps
        };
    }

    /**
     * Symbolic polynomial steps: factorization, derivative and integral.
     */
    function solveSymbolicSteps(expr, lang) {
        const isEn = lang === 'en';
        const steps = [];
        const varName = /[a-zA-Z]/.test(expr.replace(/sqrt|nthRoot|sin|cos|tan|cot|ln|log|pi|ans/gi, '')) ? 'x' : 'x';

        try {
            const factored = MathCore.factorPolynomial(expr, { lang });
            if (factored && factored.ok && factored.factored) {
                steps.push({
                    title: isEn ? '1. Factor the polynomial' : '1. Çoxhədini vuruqlara ayırın',
                    formula: `${formatHumanMath(expr)} = ${formatHumanMath(factored.factored)}`,
                    explanation: isEn
                        ? `Method used: ${factored.method || 'common factor'}.`
                        : `İstifadə olunan üsul: ${factored.method || 'ortaq vuruq'}.`,
                    rule: isEn
                        ? 'Rule: common factors, difference of squares and the quadratic trinomial cover most school polynomials.'
                        : 'Qayda: ortaq vuruq, kvadratlar fərqi və kvadrat üçhədli məktəb çoxhədlilərinin əksəriyyətini əhatə edir.'
                });
            }
        } catch (e) {}

        try {
            const deriv = MathCore.derivative(expr, varName);
            if (deriv) {
                steps.push({
                    title: isEn ? '2. Derivative' : '2. Törəmə',
                    formula: `d/d${varName} (${formatHumanMath(expr)}) = ${formatHumanMath(String(deriv))}`,
                    explanation: isEn
                        ? 'Apply the power rule term by term.'
                        : 'Qüvvət qaydasını hər həd üzrə tətbiq edirik.',
                    rule: isEn
                        ? 'Rule: d/dx (xⁿ) = n·xⁿ⁻¹ and the derivative of a constant is zero.'
                        : 'Qayda: d/dx (xⁿ) = n·xⁿ⁻¹, sabitin törəməsi isə sıfırdır.'
                });
            }
        } catch (e) {}

        try {
            const parsed = MathCore.parsePolynomial(expr);
            const poly = parsed.poly || [];
            const integralTerms = poly.map(term => {
                const vars = term.vars || {};
                const keys = Object.keys(vars);
                const deg = keys.length === 0 ? 0 : (keys.length === 1 ? vars[keys[0]] : NaN);
                if (!Number.isFinite(deg)) return null;
                const coeff = term.coeff.d ? term.coeff.n / term.coeff.d : term.coeff.n;
                return { coeff: coeff / (deg + 1), deg: deg + 1 };
            }).filter(Boolean).sort((a, b) => b.deg - a.deg);

            if (integralTerms.length) {
                const integralStr = integralTerms.map((term, index) => {
                    const body = term.deg === 1 ? `${varName}` : `${varName}^${term.deg}`;
                    const abs = Math.abs(term.coeff);
                    const isWhole = Math.abs(abs - Math.round(abs)) < 1e-10;
                    const coeffStr = isWhole
                        ? (abs === 1 ? '' : String(Math.round(abs)))
                        : renderFracHtml(1, Math.round(1 / abs));
                    if (index === 0) return term.coeff < 0 ? `−${coeffStr}${body}` : `${coeffStr}${body}`;
                    return term.coeff < 0 ? ` − ${coeffStr}${body}` : ` + ${coeffStr}${body}`;
                }).join('');
                steps.push({
                    title: isEn ? '3. Indefinite integral' : '3. Qeyri-müəyyən inteqral',
                    formula: `∫ ${formatHumanMath(expr)} d${varName} = ${formatHumanMath(integralStr)} + C`,
                    explanation: isEn
                        ? 'Raise each power by one and divide by the new power.'
                        : 'Hər qüvvəti bir vahid artırıb yeni qüvvətə bölürük.',
                    rule: isEn
                        ? 'Rule: ∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C for n ≠ −1.'
                        : 'Qayda: n ≠ −1 olduqda ∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C.'
                });
            }
        } catch (e) {}

        return steps;
    }

    return {
        hasVariableX,
        toFraction: MathCore ? MathCore.toFraction : null,
        formatHumanMath,
        solve,
        solveEquation,
        solveSymbolicSteps,
        solveFactorization,
        solveUnitConversion
    };
}));
