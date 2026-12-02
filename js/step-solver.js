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
                    error: I18n.t('step1')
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
                    title: I18n.t('step2'),
                    formula: `${renderMixedHtml(whole, num, den)} = ${renderFracHtml(impNum, den)}`,
                    explanation: I18n.t('step3', { whole, den, num, whole, den, num, impNum }),
                    substeps: [
                        {
                            formula: `${renderMixedHtml(whole, num, den)} → ${renderFracHtml(`${whole} × ${den} + ${num}`, den)} → ${renderFracHtml(`${whole * den} + ${num}`, den)} → ${renderFracHtml(impNum, den)}`,
                            explanation: I18n.t('step4', { whole, den, p3: (whole * den), p3: (whole * den), num, impNum })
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
                        title: I18n.t('step5'),
                        formula: `${factor} × ${renderFracHtml(impNum, den)} = ${renderFracHtml(`${factor} × ${impNum}`, den)} = ${renderFracHtml(prodNum, den)}${g > 1 ? ` = ${renderFracHtml(simpN, simpD)}` : ''}`,
                        explanation: I18n.t('step6', { factor, impNum, factor, impNum, prodNum }),
                        substeps: [
                            {
                                formula: `${renderFracHtml(factor, 1)} × ${renderFracHtml(impNum, den)} = ${renderFracHtml(`${factor} × ${impNum}`, `1 × ${den}`)} = ${renderFracHtml(prodNum, den)}`,
                                explanation: I18n.t('step7')
                            },
                            ...(g > 1 ? [{
                                formula: `${renderFracHtml(prodNum, den)} = ${renderFracHtml(`${prodNum} ÷ ${g}`, `${den} ÷ ${g}`)} = ${renderFracHtml(simpN, simpD)}`,
                                explanation: I18n.t('step8', { prodNum, den, g })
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
                        title: I18n.t('step9'),
                        formula: `${renderFracHtml(impNum, den)} ÷ ${divisor} = ${renderFracHtml(impNum, den)} × ${renderFracHtml(1, divisor)} = ${renderFracHtml(impNum, newDen)}${g > 1 ? ` = ${renderFracHtml(simpN, simpD)}` : ''}`,
                        explanation: I18n.t('step10', { divisor, p2: (renderFracHtml(1, divisor)) }),
                        substeps: [
                            {
                                formula: `${renderFracHtml(impNum, den)} × ${renderFracHtml(1, divisor)} = ${renderFracHtml(impNum, newDen)}`,
                                explanation: I18n.t('step11')
                            }
                        ]
                    });
                } else if (steps.length === 1 && finalVal !== null) {
                    const isStandaloneMixed = raw.replace(/\s+/g, '') === mixedMatch[0].replace(/\s+/g, '');
                    if (isStandaloneMixed) {
                        // Only standalone mixed number
                        steps.push({
                            title: I18n.t('step12'),
                            formula: `${renderFracHtml(impNum, den)} = ${finalVal}`,
                            explanation: I18n.t('step13', { impNum, den }),
                            substeps: [
                                {
                                    formula: `${impNum} ÷ ${den} = ${finalVal}`,
                                    explanation: I18n.t('step14')
                                }
                            ]
                        });
                    } else {
                        // Compound multi-factor/multi-term expression: preserve full LHS context
                        const replacedHtml = raw.replace(mixedMatch[0], renderFracHtml(impNum, den));
                        const replacedText = raw.replace(mixedMatch[0], `(${impNum}/${den})`);
                        steps.push({
                            title: I18n.t('step15'),
                            formula: `${replacedHtml} = ${finalVal}`,
                            explanation: I18n.t('step16', { impNum, den }),
                            substeps: [
                                {
                                    formula: `${replacedText} = ${finalVal}`,
                                    explanation: I18n.t('step17')
                                }
                            ]
                        });
                    }
                }

                // Final Step: Result
                steps.push({
                    title: I18n.t('step18', { p1: (steps.length + 1) }),
                    formula: `= ${finalVal}`,
                    explanation: I18n.t('step19')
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
                        title: I18n.t('step20', { p1: (stepNum++) }),
                        formula: `${intVal} = ${renderFracHtml(intVal, 1)}`,
                        explanation: I18n.t('step21', { p1: (renderFracHtml('a', 1)) }),
                        substeps: [
                            {
                                formula: `${intVal} = ${renderFracHtml(intVal, 1)}`,
                                explanation: I18n.t('step22')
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
                    title: I18n.t('step23', { p1: (stepNum++) }),
                    formula: `${renderFracHtml(n1, d1)} × ${renderFracHtml(n2, d2)} = ${renderFracHtml(`${n1} × ${n2}`, `${d1} × ${d2}`)} = ${renderFracHtml(rawNum, rawDen)}`,
                    explanation: I18n.t('step24'),
                    substeps: [
                        {
                            formula: `${I18n.t('step25')}: ${n1} × ${n2} = ${rawNum}`,
                            explanation: I18n.t('step26')
                        },
                        {
                            formula: `${I18n.t('step27')}: ${d1} × ${d2} = ${rawDen}`,
                            explanation: I18n.t('step28')
                        },
                        {
                            formula: `${renderFracHtml(rawNum, rawDen)}`,
                            explanation: I18n.t('step29')
                        }
                    ]
                });

                if (g > 1) {
                    steps.push({
                        title: I18n.t('step30', { p1: (stepNum++) }),
                        formula: `${renderFracHtml(rawNum, rawDen)} = ${renderFracHtml(`${rawNum} ÷ ${g}`, `${rawDen} ÷ ${g}`)} = ${renderFracHtml(simpNum, simpDen)}`,
                        explanation: I18n.t('step31', { rawNum, rawDen, g }),
                        substeps: [
                            {
                                formula: `${I18n.t('step32')}(${rawNum}, ${rawDen}) = ${g}`,
                                explanation: I18n.t('step33', { g })
                            },
                            {
                                formula: `${rawNum} ÷ ${g} = ${simpNum}, &nbsp; ${rawDen} ÷ ${g} = ${simpDen}`,
                                explanation: I18n.t('step34')
                            }
                        ]
                    });
                }

                steps.push({
                    title: I18n.t('step18', { p1: (stepNum++) }),
                    formula: `= ${finalVal}`,
                    explanation: I18n.t('step35')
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
                    title: I18n.t('step36'),
                    formula: `${I18n.t('step37')}(${d1}, ${d2}) = ${commonDen}`,
                    explanation: I18n.t('step38', { d1, d2 }),
                    substeps: [
                        {
                            formula: `${I18n.t('step39')}: ${commonDen} ÷ ${d1} = ${mult1}`,
                            explanation: I18n.t('step40', { mult1 })
                        },
                        {
                            formula: `${I18n.t('step41')}: ${commonDen} ÷ ${d2} = ${mult2}`,
                            explanation: I18n.t('step42', { mult2 })
                        }
                    ]
                });

                steps.push({
                    title: I18n.t('step43'),
                    formula: `${renderFracHtml(n1, d1)} ${op} ${renderFracHtml(n2, d2)} = ${renderFracHtml(adjN1, commonDen)} ${op} ${renderFracHtml(adjN2, commonDen)}`,
                    explanation: I18n.t('step44'),
                    substeps: [
                        {
                            formula: `${renderFracHtml(`${n1} × ${mult1}`, `${d1} × ${mult1}`)} = ${renderFracHtml(adjN1, commonDen)}`,
                            explanation: I18n.t('step45')
                        },
                        {
                            formula: `${renderFracHtml(`${n2} × ${mult2}`, `${d2} × ${mult2}`)} = ${renderFracHtml(adjN2, commonDen)}`,
                            explanation: I18n.t('step46')
                        }
                    ]
                });

                const resN = op === '+' ? adjN1 + adjN2 : adjN1 - adjN2;
                const g = gcd(resN, commonDen);
                const simpN = resN / g;
                const simpD = commonDen / g;

                steps.push({
                    title: I18n.t('step47'),
                    formula: `${renderFracHtml(`${adjN1} ${op} ${adjN2}`, commonDen)} = ${renderFracHtml(resN, commonDen)}`,
                    explanation: I18n.t('step48', { commonDen }),
                    substeps: [
                        {
                            formula: `${adjN1} ${op} ${adjN2} = ${resN}`,
                            explanation: I18n.t('step49')
                        }
                    ]
                });

                if (g > 1) {
                    steps.push({
                        title: I18n.t('step50'),
                        formula: `${renderFracHtml(resN, commonDen)} = ${renderFracHtml(simpN, simpD)}`,
                        explanation: I18n.t('step51', { g }),
                        substeps: [
                            {
                                formula: `${I18n.t('step32')}(${resN}, ${commonDen}) = ${g}`,
                                explanation: I18n.t('step52', { g })
                            }
                        ]
                    });
                }

                steps.push({
                    title: I18n.t('step18', { p1: (steps.length + 1) }),
                    formula: `= ${finalVal}`,
                    explanation: I18n.t('step53')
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
                title: I18n.t('step54'),
                formula: `${I18n.t('step55', { pct, base })} = ${base} × ${renderFracHtml(pct, 100)} = ${pctVal}`,
                explanation: I18n.t('step56', { base, pct }),
                substeps: [
                    {
                        formula: `${renderFracHtml(pct, 100)} = ${pct / 100}`,
                        explanation: I18n.t('step57')
                    },
                    {
                        formula: `${base} × ${pct / 100} = ${pctVal}`,
                        explanation: I18n.t('step58')
                    }
                ]
            });

            steps.push({
                title: op === '+' ? I18n.t('stepPctAddBase') : I18n.t('stepPctSubBase'),
                formula: `${base} ${op} ${pctVal} = ${finalVal}`,
                explanation: I18n.t('step59'),
                substeps: [
                    {
                        formula: `${base} ${op} ${pctVal} = ${finalVal}`,
                        explanation: I18n.t('step60')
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
                    title: I18n.t('step61'),
                    formula: `(${innerNum})<sup>${expVal}</sup> = ${Array(Math.min(expVal, 5)).fill(`(${innerNum})`).join(' × ')}`,
                    explanation: I18n.t('step62'),
                    substeps: [
                        {
                            formula: `(${innerNum}) × (${innerNum}) = ${innerNum * innerNum}`,
                            explanation: I18n.t('step63')
                        }
                    ]
                });
            } else {
                const innerNum = parseFloat(baseStr.replace('-', ''));
                steps.push({
                    title: I18n.t('step64'),
                    formula: `-${innerNum}<sup>${expVal}</sup> = -(${innerNum}<sup>${expVal}</sup>) = -(${Math.pow(innerNum, expVal)}) = ${finalVal}`,
                    explanation: I18n.t('stepNegPower', { innerNum, expVal }),
                    substeps: [
                        {
                            formula: `${innerNum}<sup>${expVal}</sup> = ${Math.pow(innerNum, expVal)}`,
                            explanation: I18n.t('step65')
                        },
                        {
                            formula: `-(${Math.pow(innerNum, expVal)}) = ${finalVal}`,
                            explanation: I18n.t('step66')
                        }
                    ]
                });
            }

            steps.push({
                title: I18n.t('step67'),
                formula: `= ${finalVal}`,
                explanation: I18n.t('step68')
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
                title: I18n.t('step69', { fn }),
                formula: `${fn}(${arg}${angleMode === 'DEG' && !arg.includes('pi') ? '°' : ''}) = ${finalVal}`,
                explanation: I18n.t('step70', { angleMode }),
                substeps: [
                    {
                        formula: angleMode === 'DEG'
                            ? (I18n.t('step71'))
                            : (I18n.t('step72')),
                        explanation: I18n.t('step73', { angleMode })
                    }
                ]
            });

            steps.push({
                title: I18n.t('step67'),
                formula: `= ${finalVal}`,
                explanation: I18n.t('step74')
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
                title: I18n.t('step75', { degExpr }),
                formula: `${supDeg}√(${radExpr}) = (${radExpr})<sup>1/${degExpr}</sup>`,
                explanation: isOddNeg
                    ? (I18n.t('step76', { degExpr, radExpr }))
                    : (I18n.t('step77', { degExpr, radExpr })),
                substeps: [
                    {
                        formula: `(${finalVal})<sup>${degExpr}</sup> = ${isFinite(radVal) ? radVal : radExpr}`,
                        explanation: I18n.t('step78', { finalVal, degExpr })
                    }
                ]
            });

            steps.push({
                title: I18n.t('step67'),
                formula: `${supDeg}√(${radExpr}) = ${finalVal}`,
                explanation: I18n.t('step79')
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
                title: I18n.t('step80'),
                formula: formatHumanMath(raw),
                explanation: I18n.t('step81'),
                substeps: [
                    {
                        formula: 'PEMDAS: P → E → MD → AS',
                        explanation: I18n.t('step82')
                    }
                ]
            });

            if (finalVal !== null) {
                steps.push({
                    title: I18n.t('step83'),
                    formula: `= ${finalVal}`,
                    explanation: I18n.t('step84'),
                    substeps: [
                        {
                            formula: `${formatHumanMath(raw)} = ${finalVal}`,
                            explanation: I18n.t('step85')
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
                title: I18n.t('step86', { p1: (stepNum++) }),
                formula: formatHumanMath(raw),
                explanation: I18n.t('step87'),
                substeps: [
                    {
                        formula: 'PEMDAS: P → E → MD → AS',
                        explanation: I18n.t('step82')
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
                        ? MC.evaluate(factor, { angleMode, lang: (typeof I18n !== 'undefined' && I18n.getLanguage ? I18n.getLanguage() : (isEn ? 'en' : 'az')) })
                        : null;
                } catch (e) { factorVal = null; }

                if (factorVal !== null && factor !== String(factorVal)) {
                    substepsDetail.push({
                        formula: `${formatHumanMath(factor)} = ${factorVal}`,
                        explanation: I18n.t('step89', { p1: (formatHumanMath(factor)) })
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
                    title: I18n.t('step90', { p1: (stepNum++) }),
                    formula: `${formatHumanMath(raw)} → ${formatHumanMath(partialExpr)}`,
                    explanation: I18n.t('step91'),
                    substeps: substepsDetail
                });
            }

            steps.push({
                title: I18n.t('step18', { p1: (stepNum++) }),
                formula: `${formatHumanMath(raw)} = ${finalVal}`,
                explanation: I18n.t('step92'),
                substeps: [
                    {
                        formula: `= ${finalVal}`,
                        explanation: I18n.t('step85')
                    }
                ]
            });

            return steps;
        }

        // Multi-term addition/subtraction: show each term evaluation
        const steps = [];
        let stepNum = 1;

        steps.push({
            title: I18n.t('step86', { p1: (stepNum++) }),
            formula: formatHumanMath(raw),
            explanation: I18n.t('step93'),
            substeps: [
                {
                    formula: 'PEMDAS: P → E → MD → AS',
                    explanation: I18n.t('step82')
                }
            ]
        });

        const termDetails = [];
        for (const t of tokens) {
            const term = t.term.trim();
            let termVal;
            try {
                termVal = MC && typeof MC.evaluate === 'function'
                    ? MC.evaluate(term, { angleMode, lang: (typeof I18n !== 'undefined' && I18n.getLanguage ? I18n.getLanguage() : (isEn ? 'en' : 'az')) })
                    : null;
            } catch (e) { termVal = null; }

            if (termVal !== null && term !== String(termVal)) {
                termDetails.push({
                    formula: `${formatHumanMath(term)} = ${termVal}`,
                    explanation: I18n.t('step94', { p1: (formatHumanMath(term)) })
                });
            }
        }

        if (termDetails.length > 0) {
            steps.push({
                title: I18n.t('step95', { p1: (stepNum++) }),
                formula: formatHumanMath(raw),
                explanation: I18n.t('step96'),
                substeps: termDetails
            });
        }

        steps.push({
            title: I18n.t('step18', { p1: (stepNum++) }),
            formula: `${formatHumanMath(raw)} = ${finalVal}`,
            explanation: I18n.t('step84'),
            substeps: [
                {
                    formula: `= ${finalVal}`,
                    explanation: I18n.t('step85')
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
                title: I18n.t('step97', { p1: (stepNum++) }),
                formula: `${formatHumanMath(res.input)} = ${res.normalized}`,
                explanation: I18n.t('step98')
            });
        }

        if (res.isPrime) {
            const absN = Math.abs(parseInt(normNoSpace, 10));
            steps.push({
                title: I18n.t('step99', { p1: (stepNum++) }),
                formula: `${res.normalized} = ${res.factored}`,
                explanation: I18n.t('step100', { absN })
            });
            steps.push({
                title: I18n.t('step101', { p1: (stepNum++) }),
                formula: `${res.normalized} = ${res.factored}`,
                explanation: I18n.t('step102')
            });
            return steps;
        }

        const t = Array.isArray(res.trace) ? res.trace.find(item => item.stage === 'prime_factorization') : null;
        if (!t) return steps;

        if (t.value < 0) {
            steps.push({
                title: I18n.t('step103', { p1: (stepNum++) }),
                formula: `${res.normalized} = −1 × ${t.absValue}`,
                explanation: I18n.t('step104', { p1: (t.absValue) })
            });
        }

        let divSubsteps;
        if (Array.isArray(t.divisionSteps) && t.divisionSteps.length <= 16) {
            divSubsteps = t.divisionSteps.map(d => ({
                formula: `${d.dividend} ÷ ${d.divisor} = ${d.quotient}`,
                explanation: I18n.t('step105', { p1: (d.dividend), p2: (d.divisor) })
            }));
        } else {
            divSubsteps = [];
            let cur = t.absValue;
            for (const f of t.factors) {
                const divisorDisp = f.power > 1 ? `${f.prime}${toSuperscript(f.power)}` : String(f.prime);
                const next = Math.trunc(cur / Math.pow(f.prime, f.power));
                divSubsteps.push({
                    formula: `${cur} ÷ ${divisorDisp} = ${next}`,
                    explanation: f.power > 1
                        ? I18n.t('stepDivPrimePlural', { prime: f.prime, power: f.power })
                        : I18n.t('stepDivPrimeSingle', { prime: f.prime, power: f.power })
                });
                cur = next;
            }
        }

        steps.push({
            title: I18n.t('step106', { p1: (stepNum++) }),
            formula: t.expandedProduct ? `${t.absValue} = ${t.expandedProduct}` : `${t.absValue} = ${t.groupedProduct}`,
            explanation: I18n.t('step107'),
            substeps: divSubsteps
        });

        if (t.hasRepeatedPower) {
            const powerSummary = t.factors
                .map(f => f.power > 1
                    ? (I18n.t('step108', { p1: (f.prime), p2: (f.power) }))
                    : (I18n.t('step109', { p1: (f.prime) })))
                .join(', ');
            steps.push({
                title: I18n.t('step110', { p1: (stepNum++) }),
                formula: t.expandedProduct ? `${t.expandedProduct} = ${t.groupedProduct}` : t.groupedProduct,
                explanation: I18n.t('step111', { powerSummary })
            });
        }

        steps.push({
            title: I18n.t('step112', { p1: (stepNum++) }),
            formula: `${res.normalized} = ${res.factored}`,
            explanation: I18n.t('step113')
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
                error: I18n.t('step114')
            };
        }

        const res = MathCore.factorPolynomial(input, { lang });
        if (!res || !res.ok) {
            return {
                empty: false,
                expression: typeof input === 'string' ? input.trim() : '',
                error: (res && res.error) || (I18n.t('step115'))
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
                title: I18n.t('step116', { p1: (stepNum++) }),
                formula: `${formatHumanMath(res.input)} = ${res.normalized}`,
                explanation: I18n.t('step117'),
                substeps: [
                    {
                        formula: res.normalized,
                        explanation: I18n.t('step118', { p1: (res.degree) })
                    }
                ]
            });
        }

        for (const t of res.trace) {
            if (t.stage === 'common_factor') {
                const divisorDisp = t.commonFactor === '−1' ? '−1' : t.commonFactor;
                steps.push({
                    title: I18n.t('step119', { p1: (stepNum++) }),
                    formula: t.formula,
                    explanation: I18n.t('step120', { divisorDisp }),
                    substeps: [
                        {
                            formula: `${I18n.t('step121')} = ${divisorDisp}`,
                            explanation: I18n.t('step122', { divisorDisp, p2: (t.quotient) })
                        }
                    ]
                });
            } else if (t.stage === 'diff_squares') {
                steps.push({
                    title: I18n.t('step123', { p1: (stepNum++) }),
                    formula: t.formula,
                    explanation: I18n.t('step124', { p1: (t.aTerm), p2: (t.bTerm) }),
                    substeps: [
                        {
                            formula: `a = ${t.aTerm},  b = ${t.bTerm}`,
                            explanation: I18n.t('step125')
                        },
                        {
                            formula: `a² − b² = (a − b)(a + b) = ${t.after}`,
                            explanation: I18n.t('step126')
                        }
                    ]
                });
            } else if (t.stage === 'diff_squares_irrational') {
                const vName = t.v1 || 'x';
                steps.push({
                    title: I18n.t('step127', { p1: (stepNum++) }),
                    formula: t.formula,
                    explanation: I18n.t('step128', { p1: (t.irr.radDisplay) }),
                    substeps: [
                        {
                            formula: `${vName}₁,₂ = ${t.irr.r1Display},  ${t.irr.r2Display}`,
                            explanation: I18n.t('step129')
                        }
                    ]
                });
            } else if (t.stage === 'diff_cubes' || t.stage === 'sum_cubes') {
                const isSum = t.stage === 'sum_cubes';
                steps.push({
                    title: isSum
                        ? (I18n.t('step130', { p1: (stepNum++) }))
                        : (I18n.t('step131', { p1: (stepNum++) })),
                    formula: t.formula,
                    explanation: isSum
                        ? (I18n.t('step132', { p1: (t.aTerm), p2: (t.bTerm) }))
                        : (I18n.t('step133', { p1: (t.aTerm), p2: (t.bTerm) })),
                    substeps: [
                        {
                            formula: `a = ${t.aTerm},  b = ${t.bTerm}`,
                            explanation: I18n.t('step134')
                        },
                        {
                            formula: isSum
                                ? `a³ + b³ = (a + b)(a² − ab + b²)`
                                : `a³ − b³ = (a − b)(a² + ab + b²)`,
                            explanation: I18n.t('step135')
                        }
                    ]
                });
            } else if (t.stage === 'perfect_square') {
                const subSign = t.sign;
                steps.push({
                    title: I18n.t('step136', { p1: (stepNum++) }),
                    formula: t.formula,
                    explanation: I18n.t('step137', { subSign }),
                    substeps: [
                        {
                            formula: `D = (${t.b})² − 4 × (${t.a}) × (${t.c}) = 0`,
                            explanation: I18n.t('step138')
                        },
                        {
                            formula: `(${t.aTerm})² ${subSign} 2·(${t.aTerm})·(${t.bTerm}) + (${t.bTerm})² = ${t.after}`,
                            explanation: I18n.t('step139')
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
                    title: I18n.t('step140', { p1: (stepNum++) }),
                    formula: t.formula,
                    explanation: I18n.t('step141', { p1: (t.D), p2: (t.sqrtD) }),
                    substeps: [
                        {
                            formula: `D = (${t.b})² − 4 × (${t.a}) × (${t.c}) = ${t.D},  √${t.D} = ${t.sqrtD}`,
                            explanation: I18n.t('step142')
                        },
                        {
                            formula: `${ratioLabel}₁ = ${r1Disp},  ${ratioLabel}₂ = ${r2Disp}`,
                            explanation: I18n.t('step143')
                        },
                        {
                            formula: `${t.a === 1 ? '' : t.a}${v1Lead} ${formatSignedIntTerm(t.mSplit, midVar)} ${formatSignedIntTerm(t.nSplit, midVar)} ${formatSignedIntTerm(t.c, endVar)} = ${t.after}`,
                            explanation: I18n.t('stepSplitMiddle', { b: t.b, midVar, mSplit: t.mSplit, nSplit: t.nSplit, ac: t.a * t.c })
                        }
                    ]
                });
            } else if (t.stage === 'quadratic_irrational') {
                const vName = t.v1 || 'x';
                steps.push({
                    title: I18n.t('step144', { p1: (stepNum++) }),
                    formula: t.formula,
                    explanation: I18n.t('step145', { p1: (t.D), vName, vName, vName, vName }),
                    substeps: [
                        {
                            formula: `D = (${t.b})² − 4 × (${t.a}) × (${t.c}) = ${t.D}`,
                            explanation: I18n.t('step146')
                        },
                        {
                            formula: `${vName}₁ = ${t.irr.r1Display},  ${vName}₂ = ${t.irr.r2Display}`,
                            explanation: I18n.t('step147')
                        }
                    ]
                });
            } else if (t.stage === 'grouping') {
                steps.push({
                    title: I18n.t('step148', { p1: (stepNum++) }),
                    formula: t.formula,
                    explanation: I18n.t('step149'),
                    substeps: [
                        {
                            formula: `${t.before} = ${t.grouped}`,
                            explanation: I18n.t('step150')
                        },
                        {
                            formula: t.after,
                            explanation: I18n.t('step151')
                        }
                    ]
                });
            }
        }

        // Check irreducible polynomials (e.g. x^2 + 4 or D < 0 or prime linear)
        if (res.irreducible || res.irreducibleRemainder) {
            const hasNegD = typeof res.discriminant === 'number' && res.discriminant < 0;
            steps.push({
                title: I18n.t('step152', { p1: (stepNum++), p2: (res.irreducible ? 'Irreducible polynomial' : 'Remaining quadratic factor') }),
                formula: hasNegD ? `D = ${res.discriminant} < 0` : res.factored,
                explanation: hasNegD
                    ? (I18n.t('step153', { p1: (res.discriminant) }))
                    : (I18n.t('step154'))
            });
        }

        // Final Summary Step
        steps.push({
            title: I18n.t('step101', { p1: (stepNum++) }),
            formula: `${res.normalized} = ${res.factored}`,
            explanation: res.irreducible
                ? (I18n.t('step155'))
                : (I18n.t('step156'))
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
                error: I18n.t('step157')
            };
        }

        const res = MathCore.convertUnit(value, fromUnit, toUnit, categoryOrOpts);
        if (!res || !res.ok) {
            return {
                empty: false,
                error: (res && res.error) || (I18n.t('step158'))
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
                    title: I18n.t('step159', { p1: (stepNum++) }),
                    formula: `${res.value} = ${sgnPrefix}(${p.deg} + ${p.min}/60 + ${p.sec}/3600)° = ${res.baseValue}°`,
                    explanation: I18n.t('step160'),
                    substeps: [
                        {
                            formula: `1° = 60′,  1′ = 60″  →  1° = 3600″`,
                            explanation: I18n.t('step161')
                        }
                    ]
                });
            } else if (res.fromUnit !== 'DEG') {
                steps.push({
                    title: I18n.t('step162', { p1: (stepNum++) }),
                    formula: res.fromUnit === 'RAD'
                        ? `${res.value} rad × 180 / π = ${res.baseValue}°`
                        : `${res.value} grad × 0.9 = ${res.baseValue}°`,
                    explanation: I18n.t('step163', { p1: (res.fromUnit) })
                });
            }

            if (res.toUnit === 'DMS' && res.dms) {
                const absDeg = Math.abs(res.baseValue);
                const dPart = res.dms.deg;
                const remMin = (absDeg - dPart) * 60;
                steps.push({
                    title: I18n.t('step164', { p1: (stepNum++) }),
                    formula: `${res.baseValue}° → ${res.dms.formatted}`,
                    explanation: I18n.t('step165'),
                    substeps: [
                        {
                            formula: `D = ${dPart}°,  (|deg| − D) × 60 = ${MathCore.cleanPrecision(remMin, 6)}′ → M = ${res.dms.min}′`,
                            explanation: I18n.t('step166')
                        },
                        {
                            formula: `S = ${res.dms.sec}″`,
                            explanation: I18n.t('step167')
                        }
                    ]
                });
            } else if (res.toUnit !== 'DEG') {
                const piNote = res.angleSummary && res.angleSummary.piMultiple ? ` (${res.angleSummary.piMultiple})` : '';
                steps.push({
                    title: I18n.t('step168', { p1: (stepNum++), p2: (res.toUnit) }),
                    formula: res.toUnit === 'RAD'
                        ? `${res.baseValue}° × π / 180 = ${res.formattedResult} rad${piNote}`
                        : `${res.baseValue}° × 400 / 360 = ${res.formattedResult} grad`,
                    explanation: res.toUnit === 'RAD'
                        ? (I18n.t('step169'))
                        : (I18n.t('step170'))
                });
            }
        } else {
            const directFormula = res.category === 'angle'
                ? '180° = π rad = 200 grad'
                : res.formula;

            steps.push({
                title: I18n.t('step171', { p1: (stepNum++) }),
                formula: directFormula,
                explanation: I18n.t('step172', { p1: (res.factor) }),
                substeps: (res.fromUnit !== res.baseUnit && res.toUnit !== res.baseUnit)
                    ? [
                        {
                            formula: `${fromDisplay} = ${res.baseValue} ${baseSym} → ${toDisplay}`,
                            explanation: I18n.t('step173', { baseSym })
                        }
                    ]
                    : undefined
            });
        }

        steps.push({
            title: I18n.t('step174', { p1: (stepNum++) }),
            formula: `${fromDisplay} = ${toDisplay}`,
            explanation: I18n.t('step175')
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
                title: I18n.t('step176'),
                formula: formattedDef,
                explanation: I18n.t('step177', { p1: (formatHumanMath(lhs)) }),
                rule: I18n.t('step178')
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
                            title: I18n.t('step179'),
                            formula: `${formatHumanMath(lhs)} = ${lhsVal}`,
                            explanation: I18n.t('step180')
                        },
                        {
                            title: I18n.t('step181'),
                            formula: `${formatHumanMath(rhs)} = ${rhsVal}`,
                            explanation: I18n.t('step182')
                        },
                        {
                            title: I18n.t('step183'),
                            formula: `${lhsVal} ${isTrue ? '=' : '≠'} ${rhsVal}`,
                            explanation: isTrue
                                ? (I18n.t('step184'))
                                : (I18n.t('step185')),
                            rule: I18n.t('step186')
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
                            ? (I18n.t('step187', { lhsVal, rhsVal }))
                            : (I18n.t('step188', { lhsVal, rhsVal })),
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
            title: I18n.t('step189'),
            formula: `${formatHumanMath(lhs)} = ${formatHumanMath(rhs)} → ${formatHumanMath(normalized)} = 0`,
            explanation: I18n.t('step190', { lhs, rhs }),
            rule: I18n.t('step191')
        });

        if (vars.length === 0) {
            const constant = polyCoeffMap(poly, 'x')[0] || 0;
            const truth = Math.abs(constant) < 1e-12;
            steps.push({
                title: I18n.t('step192'),
                formula: `${formatHumanMath(normalized)} = 0`,
                explanation: truth
                    ? (I18n.t('step193'))
                    : (I18n.t('step194')),
                rule: I18n.t('step195')
            });
            return { empty: false, expression: raw, finalResult: truth ? (I18n.t('step196')) : (I18n.t('step197')), steps };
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
                title: I18n.t('step198', { target }),
                formula: `${formatHumanMath(normalized)} = 0 → ${target} = ${formatHumanMath(solved)}`,
                explanation: I18n.t('step199', { target, restStr }),
                rule: I18n.t('step200')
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
                                title: I18n.t('step201'),
                                formula: `(${v1}, ${v2}) = ${pairs.map(p => `(${p[0]}, ${p[1]})`).join(', ')}`,
                                explanation: I18n.t('step202', { v2, v1, v2 }),
                                substeps: pairs.map(p => ({
                                    formula: `${v2} = ${p[1]} → ${v1} = ${p[0]}`,
                                    explanation: I18n.t('step203', { v1, v2, p3: (p[0]), p4: (p[1]) })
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
                title: I18n.t('step204', { varName }),
                formula: `${MathCore.cleanPrecision(a)}${varName} = ${MathCore.cleanPrecision(-b)}`,
                explanation: I18n.t('step205', { p1: (MathCore.cleanPrecision(b)) }),
                rule: I18n.t('step206')
            });
            steps.push({
                title: I18n.t('step207'),
                formula: `${varName} = ${MathCore.cleanPrecision(-b)} / ${MathCore.cleanPrecision(a)} = ${MathCore.cleanPrecision(root)}`,
                explanation: I18n.t('step208', { p1: (MathCore.cleanPrecision(a)), varName }),
                rule: I18n.t('step209')
            });
            return { empty: false, expression: raw, finalResult: `${varName} = ${MathCore.cleanPrecision(root)}`, steps };
        }

        if (degree === 2) {
            const a = coeffs[2];
            const b = coeffs[1] || 0;
            const c = coeffs[0] || 0;
            const disc = b * b - 4 * a * c;
            steps.push({
                title: I18n.t('step210'),
                formula: `a = ${MathCore.cleanPrecision(a)}, b = ${MathCore.cleanPrecision(b)}, c = ${MathCore.cleanPrecision(c)}`,
                explanation: I18n.t('step211', { varName, varName }),
                rule: I18n.t('step212')
            });
            steps.push({
                title: I18n.t('step213'),
                formula: `D = b² − 4ac = (${MathCore.cleanPrecision(b)})² − 4·${MathCore.cleanPrecision(a)}·${MathCore.cleanPrecision(c)} = ${MathCore.cleanPrecision(disc)}`,
                explanation: I18n.t('step214'),
                rule: I18n.t('step215')
            });

            if (disc < 0) {
                steps.push({
                    title: I18n.t('step216'),
                    formula: `D = ${MathCore.cleanPrecision(disc)} < 0`,
                    explanation: I18n.t('step217'),
                    rule: I18n.t('step218')
                });
                return { empty: false, expression: raw, finalResult: I18n.t('step219'), steps };
            }

            const sqrtD = Math.sqrt(disc);
            const r1 = (-b + sqrtD) / (2 * a);
            const r2 = (-b - sqrtD) / (2 * a);
            steps.push({
                title: I18n.t('step220'),
                formula: `${varName}₁,₂ = (−b ± √D) / 2a = (${MathCore.cleanPrecision(-b)} ± ${MathCore.cleanPrecision(sqrtD)}) / ${MathCore.cleanPrecision(2 * a)}`,
                explanation: I18n.t('step221'),
                rule: I18n.t('step222')
            });
            steps.push({
                title: I18n.t('step223'),
                formula: `${varName}₁ = ${MathCore.cleanPrecision(r1)}, ${varName}₂ = ${MathCore.cleanPrecision(r2)}`,
                explanation: I18n.t('step224'),
                rule: I18n.t('step225')
            });

            try {
                const factored = MathCore.factorPolynomial(normalized, { lang });
                if (factored && factored.ok && factored.factored) {
                    steps.push({
                        title: I18n.t('step226'),
                        formula: `${formatHumanMath(factored.factored)} = 0`,
                        explanation: I18n.t('step227'),
                        rule: I18n.t('step228')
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
                    title: I18n.t('step229'),
                    formula: `${formatHumanMath(normalized)} = ${formatHumanMath(factored.factored)}`,
                    explanation: I18n.t('step230'),
                    rule: I18n.t('step231')
                });
            }
        } catch (e) {}

        return {
            empty: false,
            expression: raw,
            finalResult: I18n.t('step232'),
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
                    title: I18n.t('step233', { p1: (stepNum++) }),
                    formula: ruleItem.formula,
                    explanation: I18n.t('step234', { p1: (ruleItem.arg) }),
                    rule: I18n.t(ruleItem.ruleKey, ruleItem.ruleParams)
                });
            });
        }

        if (sym.isConstant) {
            if (steps.length === 0 || sym.probedConstant) {
                steps.push({
                    title: I18n.t('step235', { p1: (stepNum++) }),
                    formula: `${formatHumanMath(raw)} = ${sym.finalResult}`,
                    explanation: I18n.t('step236'),
                    rule: I18n.t('step237')
                });
            }
            steps.push({
                title: I18n.t('step18', { p1: (stepNum++) }),
                formula: `= ${sym.finalResult}`,
                explanation: I18n.t('step238')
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
                title: I18n.t('step239', { p1: (stepNum++) }),
                formula: `${formatHumanMath(raw)} = ${sym.finalResult}`,
                explanation: I18n.t('step240')
            });
        } else {
            steps.push({
                title: I18n.t('step241', { p1: (stepNum++) }),
                formula: sym.finalResult,
                explanation: I18n.t('step242', { p1: (sym.variables.join(', ')) }),
                rule: I18n.t('step243')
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
                    title: I18n.t('step244'),
                    formula: `${formatHumanMath(expr)} = ${formatHumanMath(factored.factored)}`,
                    explanation: I18n.t('step245', { p1: (factored.method || 'common factor') }),
                    rule: I18n.t('step246')
                });
            }
        } catch (e) {}

        try {
            const deriv = MathCore.derivative(expr, varName);
            if (deriv) {
                steps.push({
                    title: I18n.t('step247'),
                    formula: `d/d${varName} (${formatHumanMath(expr)}) = ${formatHumanMath(String(deriv))}`,
                    explanation: I18n.t('step248'),
                    rule: I18n.t('step249')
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
                    title: I18n.t('step250'),
                    formula: `∫ ${formatHumanMath(expr)} d${varName} = ${formatHumanMath(integralStr)} + C`,
                    explanation: I18n.t('step251'),
                    rule: I18n.t('step252')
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
