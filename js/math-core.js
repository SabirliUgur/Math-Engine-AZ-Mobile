/**
 * MathCore v1.7.0 ("Expression Geometry, Percentage Engine & Bug Fixes")
 * Deterministic Shunting-Yard (RPN) mathematical parser, IEEE-754 precision cleaner,
 * localized error handler, symbolic differentiation, numerical integration, and persistent history store.
 * Zero external dependencies.
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.MathCore = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    let currentLang = 'az';

    // Localized Error Messages (Azerbaijani & English)
    const ERRORS_MAP = {
        az: {
            DIV_ZERO: "Sıfıra bölmə yolverilməzdir",
            UNBALANCED_PARENS: "Mötərizələr düzgün bağlanmayıb",
            INVALID_SYNTAX: "Sintaksis xətası: ifadə düzgün deyil",
            SQRT_NEGATIVE: "Mənfi ədəddən kvadrat kök almaq olmaz",
            LOG_NON_POSITIVE: "Loqarifmin arqumenti müsbət olmalıdır (x > 0)",
            ASIN_DOMAIN: "asin arqumenti [-1, 1] parçasında olmalıdır",
            ACOS_DOMAIN: "acos arqumenti [-1, 1] parçasında olmalıdır",
            TAN_ASYMPTOTE: "tan funksiyası bu nöqtədə təyin olunmayıb (90° + k·180°)",
            COT_ASYMPTOTE: "cot funksiyası bu nöqtədə təyin olunmayıb (k·180°)",
            FACTORIAL_INVALID: "Faktorial yalnız mənfi olmayan tam ədədlər üçün təyin olunub",
            UNKNOWN_IDENTIFIER: "Naməlum simvol və ya funksiya: ",
            MISSING_OPERAND: "Riyazi əməl və ya ədəd çatışmır",
            EMPTY_EXPRESSION: "İfadə boşdur"
        },
        en: {
            DIV_ZERO: "Division by zero is undefined",
            UNBALANCED_PARENS: "Mismatched or unclosed parentheses",
            INVALID_SYNTAX: "Syntax error: invalid expression",
            SQRT_NEGATIVE: "Cannot take square root of a negative number",
            LOG_NON_POSITIVE: "Logarithm argument must be positive (x > 0)",
            ASIN_DOMAIN: "asin argument must be in [-1, 1]",
            ACOS_DOMAIN: "acos argument must be in [-1, 1]",
            TAN_ASYMPTOTE: "tan is undefined at this point (90° + k·180°)",
            COT_ASYMPTOTE: "cot is undefined at this point (k·180°)",
            FACTORIAL_INVALID: "Factorial is only defined for non-negative integers",
            UNKNOWN_IDENTIFIER: "Unknown symbol or function: ",
            MISSING_OPERAND: "Missing operand or operator",
            EMPTY_EXPRESSION: "Expression is empty"
        }
    };

    function getActiveLang() {
        if (typeof window !== 'undefined' && window.I18n && typeof window.I18n.getLanguage === 'function') {
            return window.I18n.getLanguage();
        }
        if (typeof localStorage !== 'undefined') {
            try {
                const s = localStorage.getItem('math_engine_az_lang');
                if (s === 'en' || s === 'az') return s;
            } catch (e) {}
        }
        return currentLang || 'az';
    }

    const ERROR_KEYS = {
        DIV_ZERO: 'errDivZero',
        UNBALANCED_PARENS: 'errUnbalancedParens',
        INVALID_SYNTAX: 'errInvalidSyntax',
        SQRT_NEGATIVE: 'errSqrtNegative',
        LOG_NON_POSITIVE: 'errLogNonPositive',
        ASIN_DOMAIN: 'errAsinDomain',
        ACOS_DOMAIN: 'errAcosDomain',
        TAN_ASYMPTOTE: 'errTanAsymptote',
        COT_ASYMPTOTE: 'errCotAsymptote',
        FACTORIAL_INVALID: 'errFactorialInvalid',
        UNKNOWN_IDENTIFIER: 'errUnknownIdentifier',
        MISSING_OPERAND: 'errMissingOperand',
        EMPTY_EXPRESSION: 'errEmptyExpression'
    };

    function getI18n() {
        if (typeof window !== 'undefined' && window.I18n) return window.I18n;
        if (typeof globalThis !== 'undefined' && globalThis.I18n) return globalThis.I18n;
        return null;
    }

    const ERRORS = new Proxy({}, {
        get: function (target, prop) {
            const key = ERROR_KEYS[prop];
            const i18n = getI18n();
            if (key && i18n && typeof i18n.t === 'function') {
                const translated = i18n.t(key);
                if (translated && translated !== key) return translated;
            }
            const lang = getActiveLang();
            const dict = ERRORS_MAP[lang] || ERRORS_MAP.az;
            return dict[prop] || ERRORS_MAP.az[prop] || prop;
        }
    });

    function setLanguage(lang) {
        if (lang === 'en' || lang === 'az') {
            currentLang = lang;
        }
    }

    function getLanguage() {
        return getActiveLang();
    }

    /**
     * IEEE-754 Floating-Point Precision Cleaner
     * Eliminates artifacts like 0.1 + 0.2 = 0.30000000000000004
     * Snaps values near zero (< 1e-13) and nearby integers.
     */
    function cleanPrecision(num, digits = 12) {
        if (typeof num !== 'number') {
            const parsed = parseFloat(num);
            if (isNaN(parsed)) return num;
            num = parsed;
        }
        if (!isFinite(num)) return num;
        if (Math.abs(num) < 1e-13) return 0;

        // Snap to nearest integer if within 1e-9
        const nearestInt = Math.round(num);
        if (Math.abs(num - nearestInt) < 1e-9) return nearestInt;

        // Precision rounding
        const factor = Math.pow(10, digits);
        const rounded = Math.round(num * factor) / factor;
        const cleaned = parseFloat(rounded.toPrecision(digits));

        if (Math.abs(cleaned) < 1e-13) return 0;
        if (Math.abs(cleaned - Math.round(cleaned)) < 1e-9) return Math.round(cleaned);
        return Object.is(cleaned, -0) ? 0 : cleaned;
    }

    /**
     * Converts a decimal or floating point number to an exact rational fraction
     * using continued fraction expansion. Returns { n, d, isInteger, isImproper, mixed, decimal }.
     */
    function toFraction(val, tolerance = 1e-9) {
        if (typeof val !== 'number') {
            val = parseFloat(val);
        }
        if (isNaN(val) || !isFinite(val)) return null;

        const sign = val < 0 ? -1 : 1;
        val = Math.abs(val);

        const intPart = Math.floor(val);
        const fracPart = val - intPart;

        if (fracPart < tolerance) {
            return {
                n: sign * intPart,
                d: 1,
                sign,
                isInteger: true,
                isImproper: false,
                mixed: null,
                decimal: cleanPrecision(sign * intPart)
            };
        }

        let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
        let b = val;
        let maxIter = 50;

        while (maxIter-- > 0) {
            const a = Math.floor(b);
            const auxH = h1; h1 = a * h1 + h2; h2 = auxH;
            const auxK = k1; k1 = a * k1 + k2; k2 = auxK;

            if (Math.abs(val - h1 / k1) <= Math.max(val * tolerance, tolerance) || k1 > 100000) {
                break;
            }
            const diff = b - a;
            if (Math.abs(diff) < 1e-12) break;
            b = 1 / diff;
        }

        if (k1 === 0 || !isFinite(h1) || !isFinite(k1)) return null;

        const n = sign * h1;
        const d = k1;
        const isImproper = Math.abs(n) >= d && d > 1;
        const whole = isImproper ? Math.floor(Math.abs(n) / d) * sign : 0;
        const rem = isImproper ? Math.abs(n) % d : 0;

        return {
            n,
            d,
            sign,
            isInteger: d === 1,
            isImproper,
            mixed: (isImproper && rem > 0) ? { whole, rem, d } : null,
            decimal: cleanPrecision(sign * (h1 / k1))
        };
    }

    // Supported Constants, Greek Variables, and Functions
    const CONSTANTS = {
        'pi': Math.PI,
        'π': Math.PI,
        'e': Math.E
    };

    const GREEK_VARIABLES = ['α', 'β', 'γ', 'θ', 'Δ', 'λ', 'φ', 'ω'];

    const FUNCTIONS = [
        'sin', 'cos', 'tan', 'cot',
        'asin', 'acos', 'atan',
        'sqrt', 'cbrt', 'nthroot', 'abs',
        'ln', 'log', 'log10', 'exp'
    ];

    /**
     * Compute real n-th root of x, supporting exact real odd roots of negative numbers
     * (e.g. nthRoot(-8, 3) === -2).
     */
    function nthRoot(x, n) {
        if (!isFinite(x) || !isFinite(n) || Math.abs(n) < 1e-12) {
            throw new Error(ERRORS.INVALID_SYNTAX);
        }
        if (x < 0) {
            const roundedN = Math.round(n);
            if (Math.abs(n - roundedN) < 1e-9 && Math.abs(roundedN) % 2 === 1) {
                return cleanPrecision(-Math.pow(-x, 1 / roundedN));
            }
            throw new Error(ERRORS.SQRT_NEGATIVE);
        }
        if (x === 0) {
            if (n <= 0) throw new Error(ERRORS.DIV_ZERO);
            return 0;
        }
        return cleanPrecision(Math.pow(x, 1 / n));
    }

    // Token Types
    const TOKEN_TYPES = {
        NUMBER: 'NUMBER',
        IDENTIFIER: 'IDENTIFIER',
        FUNCTION: 'FUNCTION',
        OPERATOR: 'OPERATOR',
        UNARY_OP: 'UNARY_OP',
        POSTFIX_OP: 'POSTFIX_OP',
        LPAREN: 'LPAREN',
        RPAREN: 'RPAREN',
        COMMA: 'COMMA'
    };

    // Operator definitions
    const OPERATORS = {
        '+': { prec: 1, assoc: 'L', arity: 2 },
        '-': { prec: 1, assoc: 'L', arity: 2 },
        '*': { prec: 2, assoc: 'L', arity: 2 },
        '/': { prec: 2, assoc: 'L', arity: 2 },
        'neg': { prec: 4, assoc: 'R', arity: 1 }, // Unary minus
        'pos': { prec: 4, assoc: 'R', arity: 1 }, // Unary plus
        '^': { prec: 5, assoc: 'R', arity: 2 },
        '!': { prec: 6, assoc: 'L', arity: 1 }  // Factorial postfix
    };

    function normalizeTrigPowersInStr(str) {
        if (!str || !/\^\s*\d+\s*\(/.test(str)) return str;
        const fnRe = /\b(sin|cos|tan|cot)\s*\^\s*(\d+)\s*\(/gi;
        let out = '';
        let idx = 0;
        let match;
        while ((match = fnRe.exec(str)) !== null) {
            out += str.slice(idx, match.index);
            const fnName = match[1];
            const exp = match[2];
            const openPos = fnRe.lastIndex - 1;
            let depth = 0;
            let endPos = -1;
            for (let k = openPos; k < str.length; k++) {
                if (str[k] === '(') depth++;
                else if (str[k] === ')') {
                    depth--;
                    if (depth === 0) {
                        endPos = k;
                        break;
                    }
                }
            }
            if (endPos === -1) {
                out += str.slice(match.index);
                idx = str.length;
                break;
            }
            const inner = str.slice(openPos + 1, endPos);
            out += `(${fnName}(${normalizeTrigPowersInStr(inner)}))^${exp}`;
            idx = endPos + 1;
            fnRe.lastIndex = idx;
        }
        out += str.slice(idx);
        return out;
    }

    /**
     * Tokenize raw mathematical expression with normalization and implicit multiplication
     */
    function tokenize(rawExpr) {
        if (!rawExpr || typeof rawExpr !== 'string') {
            throw new Error(ERRORS.EMPTY_EXPRESSION);
        }

        // Normalize special characters & Unicode superscripts
        let str = rawExpr
            .replace(/[×·⋅]/g, '*')
            .replace(/÷/g, '/')
            .replace(/[−–]/g, '-')
            .replace(/π/g, 'pi')
            .replace(/\u2070|\u00b9|\u00b2|\u00b3|\u2074|\u2075|\u2076|\u2077|\u2078|\u2079/g, ch => {
                const map = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
                return `^${map[ch]}`;
            })
            .replace(/\^([0-9]+)(?:\^([0-9]+))+/g, (m) => '^' + m.replace(/\^/g, ''))
            .trim();

        str = normalizeTrigPowersInStr(str);

        // Normalize 'x' / 'X' used as multiplication operator between numeric operands (e.g. 25x4, 25 x 4, 2(3+4)x5)
        // while preserving algebraic variable 'x' (e.g. 2x + 3, 2x(x+1), x^2)
        let prevMulX;
        do {
            prevMulX = str;
            str = str.replace(/(\d(?:\.\d+)?|%|!)\s*[xX]\s*(?=\d)/g, '$1*');
        } while (str !== prevMulX);
        if (!/(?:^|[+\-*/^(])x\b|\bx(?:[+\-*/^)]|$)/i.test(str)) {
            do {
                prevMulX = str;
                str = str.replace(/(\))\s*[xX]\s*(?=\d)/g, '$1*');
            } while (str !== prevMulX);
        }

        // Support mixed numbers in raw text: e.g. "5 1/2" -> "((5) + ((1)/(2)))"
        str = str.replace(/(\b\d+)\s+(\d+)\s*\/\s*(\d+\b)/g, '(($1) + (($2)/($3)))');

        // Support balanced vertical-bar absolute value: e.g. "|-5|" -> "abs(-5)", "|3 - 8|" -> "abs(3 - 8)"
        let prevBarStr;
        do {
            prevBarStr = str;
            str = str.replace(/\|([^|]+)\|/g, 'abs($1)');
        } while (str !== prevBarStr);

        // Support unicode radical symbol √ (e.g. √3 -> sqrt(3), √(3+1) -> sqrt(3+1), 2√3 -> 2*sqrt(3))
        str = str.replace(/√\s*\(/g, 'sqrt(');
        let prevRadicalStr;
        do {
            prevRadicalStr = str;
            str = str.replace(/√\s*([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_]+|[αβγθΔλφω])/g, 'sqrt($1)');
        } while (str !== prevRadicalStr);

        if (!str) throw new Error(ERRORS.EMPTY_EXPRESSION);

        const rawTokens = [];
        const parenStack = [];
        let i = 0;
        const len = str.length;

        while (i < len) {
            const ch = str[i];

            if (/\s/.test(ch)) {
                i++;
                continue;
            }

            // Numbers (including decimals and scientific notation like 1e5, 2.5e-3)
            if (/[0-9.]/.test(ch)) {
                let numStr = '';
                let hasDot = false;
                while (i < len && /[0-9.]/.test(str[i])) {
                    if (str[i] === '.') {
                        if (hasDot) throw new Error(ERRORS.INVALID_SYNTAX);
                        hasDot = true;
                    }
                    numStr += str[i];
                    i++;
                }
                // Check for scientific notation exponent
                if (i < len && (str[i] === 'e' || str[i] === 'E') && i + 1 < len) {
                    const nextChar = str[i + 1];
                    if (/[0-9]/.test(nextChar) || ((nextChar === '+' || nextChar === '-') && i + 2 < len && /[0-9]/.test(str[i + 2]))) {
                        numStr += str[i];
                        i++;
                        if (str[i] === '+' || str[i] === '-') {
                            numStr += str[i];
                            i++;
                        }
                        while (i < len && /[0-9]/.test(str[i])) {
                            numStr += str[i];
                            i++;
                        }
                    }
                }
                const val = parseFloat(numStr);
                if (isNaN(val)) throw new Error(ERRORS.INVALID_SYNTAX);
                rawTokens.push({ type: TOKEN_TYPES.NUMBER, value: val, raw: numStr });
                continue;
            }

            // Identifiers (functions, constants, variables)
            if (/[a-zA-Z_]/.test(ch)) {
                let idStr = '';
                while (i < len && /[a-zA-Z0-9_]/.test(str[i])) {
                    idStr += str[i];
                    i++;
                }
                const lower = idStr.toLowerCase();
                if (FUNCTIONS.includes(lower)) {
                    rawTokens.push({ type: TOKEN_TYPES.FUNCTION, value: lower });
                } else {
                    rawTokens.push({ type: TOKEN_TYPES.IDENTIFIER, value: lower });
                }
                continue;
            }

            // Parentheses and paren tracking
            if (ch === '(') {
                parenStack.push(rawTokens.length);
                rawTokens.push({ type: TOKEN_TYPES.LPAREN, value: '(' });
                i++;
                continue;
            }
            if (ch === ')') {
                if (parenStack.length > 0) {
                    const openIdx = parenStack.pop();
                    const insideTokens = rawTokens.slice(openIdx + 1);
                    // Check if parentheses directly isolate a percentage expression like (70%) or (-20%)
                    if (insideTokens.length > 0 && insideTokens[insideTokens.length - 1].value === '%') {
                        const hasBinaryOp = insideTokens.some(t => t.type === TOKEN_TYPES.OPERATOR);
                        if (!hasBinaryOp) {
                            insideTokens[insideTokens.length - 1].isolatedInParens = true;
                        }
                    }
                }
                rawTokens.push({ type: TOKEN_TYPES.RPAREN, value: ')' });
                i++;
                continue;
            }

            // Factorial & Percentage postfix operators
            if (ch === '!' || ch === '%') {
                rawTokens.push({ type: TOKEN_TYPES.POSTFIX_OP, value: ch });
                i++;
                continue;
            }

            // Lone radical symbol √ (as function sqrt)
            if (ch === '√') {
                rawTokens.push({ type: TOKEN_TYPES.FUNCTION, value: 'sqrt' });
                i++;
                continue;
            }

            // Comma
            if (ch === ',') {
                rawTokens.push({ type: TOKEN_TYPES.COMMA, value: ',' });
                i++;
                continue;
            }

            // Greek variables (α, β, γ, θ, Δ, λ, φ, ω)
            if (GREEK_VARIABLES.includes(ch)) {
                rawTokens.push({ type: TOKEN_TYPES.IDENTIFIER, value: ch });
                i++;
                continue;
            }

            // Binary Operators (+, -, *, /, ^)
            if ('+-*/^'.includes(ch)) {
                rawTokens.push({ type: TOKEN_TYPES.OPERATOR, value: ch });
                i++;
                continue;
            }

            throw new Error(ERRORS.UNKNOWN_IDENTIFIER + ch);
        }

        if (rawTokens.length === 0) throw new Error(ERRORS.EMPTY_EXPRESSION);

        // Step 2: Handle Unary Minus and Plus
        const processedTokens = [];
        for (let idx = 0; idx < rawTokens.length; idx++) {
            const tok = rawTokens[idx];
            if (tok.type === TOKEN_TYPES.OPERATOR && (tok.value === '-' || tok.value === '+')) {
                const prev = processedTokens[processedTokens.length - 1];
                const isUnary = !prev ||
                    prev.type === TOKEN_TYPES.OPERATOR ||
                    prev.type === TOKEN_TYPES.UNARY_OP ||
                    prev.type === TOKEN_TYPES.LPAREN ||
                    prev.type === TOKEN_TYPES.COMMA;

                if (isUnary) {
                    if (tok.value === '-') {
                        processedTokens.push({ type: TOKEN_TYPES.UNARY_OP, value: 'neg' });
                    } else {
                        processedTokens.push({ type: TOKEN_TYPES.UNARY_OP, value: 'pos' });
                    }
                    continue;
                }
            }
            processedTokens.push(tok);
        }

        // Step 3: Insert Implicit Multiplication
        // Examples: 2x -> 2*x, 2(x+1) -> 2*(x+1), (x+1)(x-1) -> (x+1)*(x-1), 2sin(x) -> 2*sin(x), x y -> x*y
        const finalTokens = [];
        for (let idx = 0; idx < processedTokens.length; idx++) {
            const current = processedTokens[idx];
            finalTokens.push(current);

            if (idx + 1 < processedTokens.length) {
                const next = processedTokens[idx + 1];

                const currentCanPrecedeMultiply =
                    current.type === TOKEN_TYPES.NUMBER ||
                    current.type === TOKEN_TYPES.IDENTIFIER ||
                    current.type === TOKEN_TYPES.RPAREN ||
                    current.type === TOKEN_TYPES.POSTFIX_OP;

                const nextCanFollowMultiply =
                    next.type === TOKEN_TYPES.NUMBER ||
                    next.type === TOKEN_TYPES.IDENTIFIER ||
                    next.type === TOKEN_TYPES.FUNCTION ||
                    next.type === TOKEN_TYPES.LPAREN;

                if (currentCanPrecedeMultiply && nextCanFollowMultiply) {
                    finalTokens.push({ type: TOKEN_TYPES.OPERATOR, value: '*' });
                }
            }
        }

        return finalTokens;
    }

    /**
     * Convert infix token stream to Reverse Polish Notation (RPN) via Shunting-Yard
     */
    function toRPN(tokens) {
        const outputQueue = [];
        const opStack = [];

        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];

            switch (token.type) {
                case TOKEN_TYPES.NUMBER:
                case TOKEN_TYPES.IDENTIFIER:
                    outputQueue.push(token);
                    break;

                case TOKEN_TYPES.FUNCTION:
                    opStack.push(token);
                    break;

                case TOKEN_TYPES.POSTFIX_OP:
                    outputQueue.push(token);
                    break;

                case TOKEN_TYPES.COMMA:
                    while (opStack.length > 0 && opStack[opStack.length - 1].type !== TOKEN_TYPES.LPAREN) {
                        outputQueue.push(opStack.pop());
                    }
                    if (opStack.length === 0) {
                        throw new Error(ERRORS.INVALID_SYNTAX);
                    }
                    break;

                case TOKEN_TYPES.UNARY_OP: {
                    opStack.push(token);
                    break;
                }
                case TOKEN_TYPES.OPERATOR: {
                    const op1 = token.value;
                    const def1 = OPERATORS[op1];
                    if (!def1) throw new Error(ERRORS.INVALID_SYNTAX);

                    while (opStack.length > 0) {
                        const top = opStack[opStack.length - 1];
                        if (top.type === TOKEN_TYPES.FUNCTION) {
                            outputQueue.push(opStack.pop());
                            continue;
                        }
                        if (top.type === TOKEN_TYPES.OPERATOR || top.type === TOKEN_TYPES.UNARY_OP) {
                            const op2 = top.value;
                            const def2 = OPERATORS[op2];
                            if (def2) {
                                if ((def1.assoc === 'L' && def1.prec <= def2.prec) ||
                                    (def1.assoc === 'R' && def1.prec < def2.prec)) {
                                    outputQueue.push(opStack.pop());
                                    continue;
                                }
                            }
                        }
                        break;
                    }
                    opStack.push(token);
                    break;
                }

                case TOKEN_TYPES.LPAREN:
                    opStack.push(token);
                    break;

                case TOKEN_TYPES.RPAREN: {
                    let matched = false;
                    while (opStack.length > 0) {
                        const top = opStack.pop();
                        if (top.type === TOKEN_TYPES.LPAREN) {
                            matched = true;
                            break;
                        }
                        outputQueue.push(top);
                    }
                    if (!matched) {
                        throw new Error(ERRORS.UNBALANCED_PARENS);
                    }
                    // If a function precedes the parenthesis, pop it to output
                    if (opStack.length > 0 && opStack[opStack.length - 1].type === TOKEN_TYPES.FUNCTION) {
                        outputQueue.push(opStack.pop());
                    }
                    break;
                }

                default:
                    throw new Error(ERRORS.INVALID_SYNTAX);
            }
        }

        while (opStack.length > 0) {
            const top = opStack.pop();
            if (top.type === TOKEN_TYPES.LPAREN || top.type === TOKEN_TYPES.RPAREN) {
                throw new Error(ERRORS.UNBALANCED_PARENS);
            }
            outputQueue.push(top);
        }

        return outputQueue;
    }

    /**
     * Evaluate RPN token queue with given context
     * @param {Array} rpn - RPN tokens
     * @param {Object} context - { x, ans, angleMode: 'DEG'|'RAD', ... }
     */
    function evaluateRPN(rpn, context = {}) {
        const stack = [];
        const angleMode = (context.angleMode || 'DEG').toUpperCase();

        for (let i = 0; i < rpn.length; i++) {
            const token = rpn[i];

            if (token.type === TOKEN_TYPES.NUMBER) {
                stack.push(token.value);
                continue;
            }

            if (token.type === TOKEN_TYPES.IDENTIFIER) {
                const id = token.value;
                if (CONSTANTS[id] !== undefined) {
                    stack.push(CONSTANTS[id]);
                } else if (id === 'ans') {
                    const ansVal = context.ans !== undefined ? Number(context.ans) : (HistoryStore.getAns() || 0);
                    stack.push(ansVal);
                } else if (context[id] !== undefined) {
                    const val = Number(context[id]);
                    if (isNaN(val)) throw new Error(ERRORS.INVALID_SYNTAX);
                    stack.push(val);
                } else if (id.length > 1 && /^[a-z]+$/.test(id) && id.split('').every(ch => context[ch] !== undefined)) {
                    let prod = 1;
                    for (const ch of id) {
                        const val = Number(context[ch]);
                        if (isNaN(val)) throw new Error(ERRORS.INVALID_SYNTAX);
                        prod *= val;
                    }
                    stack.push(prod);
                } else {
                    throw new Error(ERRORS.UNKNOWN_IDENTIFIER + id);
                }
                continue;
            }

            if (token.type === TOKEN_TYPES.UNARY_OP) {
                if (stack.length < 1) throw new Error(ERRORS.MISSING_OPERAND);
                const a = stack.pop();
                if (token.value === 'neg') {
                    stack.push(-a);
                } else if (token.value === 'pos') {
                    stack.push(+a);
                }
                continue;
            }

            if (token.type === TOKEN_TYPES.POSTFIX_OP) {
                if (token.value === '!') {
                    if (stack.length < 1) throw new Error(ERRORS.MISSING_OPERAND);
                    const a = stack.pop();
                    if (a < 0 || !Number.isInteger(Math.round(a)) || Math.abs(a - Math.round(a)) > 1e-10) {
                        throw new Error(ERRORS.FACTORIAL_INVALID);
                    }
                    const n = Math.round(a);
                    if (n > 170) {
                        stack.push(Infinity);
                    } else {
                        let fact = 1;
                        for (let f = 2; f <= n; f++) fact *= f;
                        stack.push(fact);
                    }
                    continue;
                } else if (token.value === '%') {
                    if (stack.length < 1) throw new Error(ERRORS.MISSING_OPERAND);
                    const b = stack.pop();
                    const nextTok = rpn[i + 1];
                    // Standard calculator additive/subtractive percentage:
                    // If A + B% or A - B%, evaluate B% as A * (B / 100).
                    // Only active if not explicitly isolated in parentheses like (70%) and base A exists on stack.
                    if (!token.isolatedInParens && stack.length >= 1 && nextTok && nextTok.type === TOKEN_TYPES.OPERATOR && (nextTok.value === '+' || nextTok.value === '-')) {
                        const base = stack[stack.length - 1];
                        stack.push(base * (b / 100));
                    } else {
                        stack.push(b / 100);
                    }
                    continue;
                }
            }

            if (token.type === TOKEN_TYPES.OPERATOR) {
                if (stack.length < 2) throw new Error(ERRORS.MISSING_OPERAND);
                const b = stack.pop();
                const a = stack.pop();
                let res;

                switch (token.value) {
                    case '+': res = a + b; break;
                    case '-': res = a - b; break;
                    case '*': res = a * b; break;
                    case '/':
                        if (Math.abs(b) < 1e-15) throw new Error(ERRORS.DIV_ZERO);
                        res = a / b;
                        break;
                    case '^':
                        res = Math.pow(a, b);
                        break;
                    default:
                        throw new Error(ERRORS.INVALID_SYNTAX);
                }
                stack.push(res);
                continue;
            }

            if (token.type === TOKEN_TYPES.FUNCTION) {
                const fn = token.value;
                if (fn === 'nthroot') {
                    if (stack.length < 2) throw new Error(ERRORS.MISSING_OPERAND);
                    const nVal = stack.pop();
                    const xVal = stack.pop();
                    stack.push(nthRoot(xVal, nVal));
                    continue;
                }
                if (stack.length < 1) throw new Error(ERRORS.MISSING_OPERAND);
                const a = stack.pop();
                let res;

                const toRad = (val) => {
                    if (angleMode === 'DEG') return val * Math.PI / 180;
                    if (angleMode === 'GRAD') return val * Math.PI / 200;
                    return val;
                };
                const fromRad = (val) => {
                    if (angleMode === 'DEG') return val * 180 / Math.PI;
                    if (angleMode === 'GRAD') return val * 200 / Math.PI;
                    return val;
                };

                switch (fn) {
                    case 'sin': {
                        res = Math.sin(toRad(a));
                        break;
                    }
                    case 'cos': {
                        res = Math.cos(toRad(a));
                        break;
                    }
                    case 'tan': {
                        if (angleMode === 'DEG') {
                            const mod = Math.abs((a - 90) % 180);
                            if (mod < 1e-10 || Math.abs(mod - 180) < 1e-10) {
                                throw new Error(ERRORS.TAN_ASYMPTOTE);
                            }
                        } else if (angleMode === 'GRAD') {
                            const mod = Math.abs((a - 100) % 200);
                            if (mod < 1e-10 || Math.abs(mod - 200) < 1e-10) {
                                throw new Error(ERRORS.TAN_ASYMPTOTE);
                            }
                        } else if (Math.abs(Math.cos(a)) < 1e-14) {
                            throw new Error(ERRORS.TAN_ASYMPTOTE);
                        }
                        res = Math.tan(toRad(a));
                        break;
                    }
                    case 'cot': {
                        if (angleMode === 'DEG') {
                            const mod = Math.abs(a % 180);
                            if (mod < 1e-10 || Math.abs(mod - 180) < 1e-10) {
                                throw new Error(ERRORS.COT_ASYMPTOTE);
                            }
                        } else if (angleMode === 'GRAD') {
                            const mod = Math.abs(a % 200);
                            if (mod < 1e-10 || Math.abs(mod - 200) < 1e-10) {
                                throw new Error(ERRORS.COT_ASYMPTOTE);
                            }
                        } else if (Math.abs(Math.sin(a)) < 1e-14) {
                            throw new Error(ERRORS.COT_ASYMPTOTE);
                        }
                        res = 1 / Math.tan(toRad(a));
                        break;
                    }
                    case 'asin': {
                        if (a < -1 || a > 1) throw new Error(ERRORS.ASIN_DOMAIN);
                        res = fromRad(Math.asin(a));
                        break;
                    }
                    case 'acos': {
                        if (a < -1 || a > 1) throw new Error(ERRORS.ACOS_DOMAIN);
                        res = fromRad(Math.acos(a));
                        break;
                    }
                    case 'atan': {
                        res = fromRad(Math.atan(a));
                        break;
                    }
                    case 'sqrt': {
                        if (a < 0) throw new Error(ERRORS.SQRT_NEGATIVE);
                        res = Math.sqrt(a);
                        break;
                    }
                    case 'cbrt': {
                        res = Math.cbrt(a);
                        break;
                    }
                    case 'abs': {
                        res = Math.abs(a);
                        break;
                    }
                    case 'ln': {
                        if (a <= 0) throw new Error(ERRORS.LOG_NON_POSITIVE);
                        res = Math.log(a);
                        break;
                    }
                    case 'log':
                    case 'log10': {
                        if (a <= 0) throw new Error(ERRORS.LOG_NON_POSITIVE);
                        res = Math.log10 ? Math.log10(a) : Math.log(a) / Math.LN10;
                        break;
                    }
                    case 'exp': {
                        res = Math.exp(a);
                        break;
                    }
                    default:
                        throw new Error(ERRORS.UNKNOWN_IDENTIFIER + fn);
                }
                stack.push(res);
                continue;
            }

            throw new Error(ERRORS.INVALID_SYNTAX);
        }

        if (stack.length !== 1) {
            throw new Error(ERRORS.INVALID_SYNTAX);
        }

        return cleanPrecision(stack[0]);
    }

    /**
     * Main evaluation entry point
     */
    function evaluate(expr, context = {}) {
        if (context && (context.lang === 'en' || context.lang === 'az')) {
            currentLang = context.lang;
        }
        const tokens = tokenize(expr);
        const rpn = toRPN(tokens);
        return evaluateRPN(rpn, context);
    }

    /* ==========================================================
       SYMBOLIC DIFFERENTIATION ENGINE (AST BASED)
       ========================================================== */

    function buildAST(rpn) {
        const stack = [];
        for (let i = 0; i < rpn.length; i++) {
            const tok = rpn[i];
            if (tok.type === TOKEN_TYPES.NUMBER) {
                stack.push({ type: 'num', value: tok.value });
            } else if (tok.type === TOKEN_TYPES.IDENTIFIER) {
                if (CONSTANTS[tok.value] !== undefined) {
                    stack.push({ type: 'const', name: tok.value });
                } else {
                    stack.push({ type: 'var', name: tok.value });
                }
            } else if (tok.type === TOKEN_TYPES.UNARY_OP) {
                if (stack.length < 1) throw new Error(ERRORS.MISSING_OPERAND);
                const arg = stack.pop();
                stack.push(tok.value === 'pos' ? arg : { type: 'neg', arg });
            } else if (tok.type === TOKEN_TYPES.POSTFIX_OP) {
                if (stack.length < 1) throw new Error(ERRORS.MISSING_OPERAND);
                const arg = stack.pop();
                stack.push({ type: 'postfix', op: tok.value, arg });
            } else if (tok.type === TOKEN_TYPES.OPERATOR) {
                if (stack.length < 2) throw new Error(ERRORS.MISSING_OPERAND);
                const b = stack.pop();
                const a = stack.pop();
                stack.push({ type: 'bin', op: tok.value, left: a, right: b });
            } else if (tok.type === TOKEN_TYPES.FUNCTION) {
                if (tok.value === 'nthroot') {
                    if (stack.length < 2) throw new Error(ERRORS.MISSING_OPERAND);
                    const deg = stack.pop();
                    const arg = stack.pop();
                    stack.push({ type: 'func', name: tok.value, arg, deg });
                } else {
                    if (stack.length < 1) throw new Error(ERRORS.MISSING_OPERAND);
                    const arg = stack.pop();
                    stack.push({ type: 'func', name: tok.value, arg });
                }
            } else {
                throw new Error(ERRORS.INVALID_SYNTAX);
            }
        }
        if (stack.length !== 1) throw new Error(ERRORS.INVALID_SYNTAX);
        return stack[0];
    }

    function diffAST(node, varName = 'x') {
        if (!node) return { type: 'num', value: 0 };

        switch (node.type) {
            case 'num':
            case 'const':
                return { type: 'num', value: 0 };

            case 'var':
                return node.name === varName ? { type: 'num', value: 1 } : { type: 'num', value: 0 };

            case 'neg':
                return { type: 'neg', arg: diffAST(node.arg, varName) };

            case 'bin': {
                const u = node.left;
                const v = node.right;
                const du = diffAST(u, varName);
                const dv = diffAST(v, varName);

                if (node.op === '+') {
                    return { type: 'bin', op: '+', left: du, right: dv };
                }
                if (node.op === '-') {
                    return { type: 'bin', op: '-', left: du, right: dv };
                }
                if (node.op === '*') {
                    // (u*v)' = u'*v + u*v'
                    return {
                        type: 'bin', op: '+',
                        left: { type: 'bin', op: '*', left: du, right: v },
                        right: { type: 'bin', op: '*', left: u, right: dv }
                    };
                }
                if (node.op === '/') {
                    // (u/v)' = (u'*v - u*v') / v^2
                    return {
                        type: 'bin', op: '/',
                        left: {
                            type: 'bin', op: '-',
                            left: { type: 'bin', op: '*', left: du, right: v },
                            right: { type: 'bin', op: '*', left: u, right: dv }
                        },
                        right: { type: 'bin', op: '^', left: v, right: { type: 'num', value: 2 } }
                    };
                }
                if (node.op === '^') {
                    // Power rule: u^c where c is constant
                    if (v.type === 'num') {
                        const n = v.value;
                        return {
                            type: 'bin', op: '*',
                            left: {
                                type: 'bin', op: '*',
                                left: { type: 'num', value: n },
                                right: { type: 'bin', op: '^', left: u, right: { type: 'num', value: cleanPrecision(n - 1) } }
                            },
                            right: du
                        };
                    }
                    // General case u^v: u^v * (v'*ln(u) + v*u'/u)
                    return {
                        type: 'bin', op: '*',
                        left: node,
                        right: {
                            type: 'bin', op: '+',
                            left: { type: 'bin', op: '*', left: dv, right: { type: 'func', name: 'ln', arg: u } },
                            right: { type: 'bin', op: '/', left: { type: 'bin', op: '*', left: v, right: du }, right: u }
                        }
                    };
                }
                return { type: 'num', value: 0 };
            }

            case 'func': {
                const u = node.arg;
                const du = diffAST(u, varName);
                const fn = node.name;

                if (fn === 'sin') {
                    return { type: 'bin', op: '*', left: { type: 'func', name: 'cos', arg: u }, right: du };
                }
                if (fn === 'cos') {
                    return { type: 'bin', op: '*', left: { type: 'neg', arg: { type: 'func', name: 'sin', arg: u } }, right: du };
                }
                if (fn === 'tan') {
                    return {
                        type: 'bin', op: '*',
                        left: { type: 'bin', op: '+', left: { type: 'num', value: 1 }, right: { type: 'bin', op: '^', left: node, right: { type: 'num', value: 2 } } },
                        right: du
                    };
                }
                if (fn === 'cot') {
                    return {
                        type: 'bin', op: '*',
                        left: { type: 'neg', arg: { type: 'bin', op: '+', left: { type: 'num', value: 1 }, right: { type: 'bin', op: '^', left: node, right: { type: 'num', value: 2 } } } },
                        right: du
                    };
                }
                if (fn === 'ln') {
                    return { type: 'bin', op: '/', left: du, right: u };
                }
                if (fn === 'log' || fn === 'log10') {
                    return { type: 'bin', op: '/', left: du, right: { type: 'bin', op: '*', left: u, right: { type: 'func', name: 'ln', arg: { type: 'num', value: 10 } } } };
                }
                if (fn === 'exp') {
                    return { type: 'bin', op: '*', left: node, right: du };
                }
                if (fn === 'sqrt') {
                    return {
                        type: 'bin', op: '/',
                        left: du,
                        right: { type: 'bin', op: '*', left: { type: 'num', value: 2 }, right: node }
                    };
                }
                return { type: 'num', value: 0 };
            }

            case 'postfix': {
                if (node.op === '%') {
                    return { type: 'bin', op: '/', left: diffAST(node.arg, varName), right: { type: 'num', value: 100 } };
                }
                return { type: 'num', value: 0 };
            }

            default:
                return { type: 'num', value: 0 };
        }
    }

    function simplifyAST(node) {
        if (!node) return null;

        if (node.type === 'neg') {
            const inner = simplifyAST(node.arg);
            if (inner.type === 'num') return { type: 'num', value: cleanPrecision(-inner.value) };
            if (inner.type === 'neg') return inner.arg;
            return { type: 'neg', arg: inner };
        }

        if (node.type === 'func') {
            return { type: 'func', name: node.name, arg: simplifyAST(node.arg) };
        }

        if (node.type === 'bin') {
            let left = simplifyAST(node.left);
            let right = simplifyAST(node.right);

            // Constant folding
            if (left.type === 'num' && right.type === 'num') {
                if (node.op === '+') return { type: 'num', value: cleanPrecision(left.value + right.value) };
                if (node.op === '-') return { type: 'num', value: cleanPrecision(left.value - right.value) };
                if (node.op === '*') return { type: 'num', value: cleanPrecision(left.value * right.value) };
                if (node.op === '/' && right.value !== 0) return { type: 'num', value: cleanPrecision(left.value / right.value) };
                if (node.op === '^') return { type: 'num', value: cleanPrecision(Math.pow(left.value, right.value)) };
            }

            if (node.op === '+') {
                if (left.type === 'num' && left.value === 0) return right;
                if (right.type === 'num' && right.value === 0) return left;
            }
            if (node.op === '-') {
                if (right.type === 'num' && right.value === 0) return left;
                if (left.type === 'num' && left.value === 0) return { type: 'neg', arg: right };
            }
            if (node.op === '*') {
                if ((left.type === 'num' && left.value === 0) || (right.type === 'num' && right.value === 0)) {
                    return { type: 'num', value: 0 };
                }
                if (left.type === 'num' && left.value === 1) return right;
                if (right.type === 'num' && right.value === 1) return left;
            }
            if (node.op === '/') {
                if (left.type === 'num' && left.value === 0) return { type: 'num', value: 0 };
                if (right.type === 'num' && right.value === 1) return left;
            }
            if (node.op === '^') {
                if (right.type === 'num' && right.value === 0) return { type: 'num', value: 1 };
                if (right.type === 'num' && right.value === 1) return left;
                if (left.type === 'num' && (left.value === 0 || left.value === 1)) return left;
            }

            return { type: 'bin', op: node.op, left, right };
        }

        return node;
    }

    function astToInfix(node, parentPrec = 0) {
        if (!node) return '';
        if (node.type === 'num') return String(cleanPrecision(node.value));
        if (node.type === 'const') return node.name;
        if (node.type === 'var') return node.name;
        if (node.type === 'neg') {
            const argStr = astToInfix(node.arg, 4);
            return '-' + (node.arg.type === 'bin' ? '(' + argStr + ')' : argStr);
        }
        if (node.type === 'func') {
            return node.name + '(' + astToInfix(node.arg, 0) + ')';
        }
        if (node.type === 'postfix') {
            return astToInfix(node.arg, 6) + node.op;
        }
        if (node.type === 'bin') {
            const def = OPERATORS[node.op] || { prec: 1 };
            const myPrec = def.prec;
            let leftStr = astToInfix(node.left, myPrec);
            let rightStr = astToInfix(node.right, myPrec + (def.assoc === 'L' ? 1 : 0));

            const res = leftStr + ' ' + (node.op === '*' ? '·' : node.op) + ' ' + rightStr;
            return myPrec < parentPrec ? '(' + res + ')' : res;
        }
        return '';
    }

    /**
     * Symbolic Differentiation of an expression
     */
    function derivative(expr, varName = 'x') {
        const tokens = tokenize(expr);
        const rpn = toRPN(tokens);
        const ast = buildAST(rpn);
        const diffed = diffAST(ast, varName);
        let simplified = simplifyAST(diffed);
        // Secondary simplification pass
        simplified = simplifyAST(simplified);
        return astToInfix(simplified).replace(/·/g, '*');
    }

    /**
     * Numerical Definite Integral via Simpson's 1/3 Rule
     * @param {string} expr - Function expression in terms of x
     * @param {number} a - Lower limit
     * @param {number} b - Upper limit
     * @param {number} n - Number of sub-intervals (must be even, default 1000)
     * @param {Object} context - Optional context
     */
    function definiteIntegral(expr, a, b, n = 1000, context = {}) {
        if (n % 2 !== 0) n += 1;
        const h = (b - a) / n;

        const evalAt = (xVal) => {
            return evaluate(expr, { ...context, x: xVal, angleMode: 'RAD' });
        };

        let sum = evalAt(a) + evalAt(b);
        for (let i = 1; i < n; i++) {
            const xi = a + i * h;
            const factor = (i % 2 === 0) ? 2 : 4;
            sum += factor * evalAt(xi);
        }

        const result = (h / 3) * sum;
        return cleanPrecision(result);
    }

    /**
     * Sample function values for canvas plotting safely without eval
     */
    function sampleFunction(expr, xMin, xMax, count = 500, context = {}) {
        const step = (xMax - xMin) / count;
        const points = [];

        for (let i = 0; i <= count; i++) {
            const x = xMin + i * step;
            let y = NaN;
            let valid = false;
            try {
                y = evaluate(expr, { ...context, x, angleMode: 'RAD' });
                if (isFinite(y)) valid = true;
            } catch {
                valid = false;
            }
            points.push({ x, y, valid });
        }
        return points;
    }

    /* ==========================================================
       PERSISTENT HISTORY STORE & ANS MEMORY
       ========================================================== */

    const HISTORY_STORAGE_KEY = 'math_engine_az_history_v1';
    const MAX_HISTORY_ENTRIES = 100;

    const HistoryStore = {
        lastResult: 0,

        normalizeEntry: function (entry) {
            if (!entry || typeof entry !== 'object') return null;
            return {
                ...entry,
                id: String(entry.id !== undefined ? entry.id : (Date.now() + '-' + Math.random().toString(36).substr(2, 5))),
                type: entry.type || 'Kalkulyator',
                expression: String(entry.expression || ''),
                result: String(entry.result !== undefined ? entry.result : ''),
                time: entry.time || '',
                pinned: Boolean(entry.pinned),
                label: typeof entry.label === 'string' ? entry.label : ''
            };
        },

        sortEntries: function (list) {
            if (!Array.isArray(list)) return [];
            const normalized = list.map(item => this.normalizeEntry(item)).filter(Boolean);
            return normalized.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
        },

        saveAll: function (list) {
            const sorted = this.sortEntries(list);
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(sorted));
                }
            } catch (err) {
                console.error('History save error:', err);
            }
            return sorted;
        },

        getAll: function () {
            try {
                if (typeof localStorage === 'undefined') return [];
                const data = localStorage.getItem(HISTORY_STORAGE_KEY);
                const parsed = data ? JSON.parse(data) : [];
                return this.sortEntries(parsed);
            } catch {
                return [];
            }
        },

        add: function (type, expression, result, options = {}) {
            try {
                const rawList = this.getAll();
                const numResult = typeof result === 'number' ? result : parseFloat(result);
                if (!isNaN(numResult)) {
                    this.setAns(numResult);
                }

                const entry = this.normalizeEntry({
                    id: Date.now() + '-' + Math.random().toString(36).substr(2, 5),
                    type: type || 'Kalkulyator',
                    expression: String(expression),
                    result: String(result),
                    time: new Date().toLocaleTimeString('az'),
                    pinned: Boolean(options && options.pinned),
                    label: (options && typeof options.label === 'string') ? options.label.trim() : ''
                });

                const unpinned = rawList.filter(e => !e.pinned);
                const pinned = rawList.filter(e => e.pinned);
                if (entry.pinned) {
                    pinned.unshift(entry);
                } else {
                    unpinned.unshift(entry);
                }
                while (pinned.length + unpinned.length > MAX_HISTORY_ENTRIES && unpinned.length > 0) {
                    unpinned.pop();
                }
                while (pinned.length + unpinned.length > MAX_HISTORY_ENTRIES && pinned.length > 0) {
                    pinned.pop();
                }

                this.saveAll([...pinned, ...unpinned]);
                return entry;
            } catch (err) {
                console.error('History save error:', err);
                return null;
            }
        },

        togglePin: function (id) {
            try {
                const targetId = String(id);
                const list = this.getAll();
                const idx = list.findIndex(item => String(item.id) === targetId);
                if (idx < 0) return null;
                const updated = { ...list[idx], pinned: !list[idx].pinned };
                list.splice(idx, 1);
                if (updated.pinned) {
                    list.unshift(updated);
                } else {
                    const firstUnpinned = list.findIndex(item => !item.pinned);
                    if (firstUnpinned >= 0) {
                        list.splice(firstUnpinned, 0, updated);
                    } else {
                        list.push(updated);
                    }
                }
                this.saveAll(list);
                return updated;
            } catch (err) {
                console.error('History togglePin error:', err);
                return null;
            }
        },

        setLabel: function (id, label) {
            try {
                const targetId = String(id);
                const list = this.getAll();
                const idx = list.findIndex(item => String(item.id) === targetId);
                if (idx < 0) return null;
                list[idx] = { ...list[idx], label: String(label || '').trim() };
                this.saveAll(list);
                return list[idx];
            } catch (err) {
                console.error('History setLabel error:', err);
                return null;
            }
        },

        clear: function () {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.removeItem(HISTORY_STORAGE_KEY);
                }
            } catch (err) {
                console.error('History clear error:', err);
            }
        },

        getAns: function () {
            return this.lastResult;
        },

        setAns: function (val) {
            const cleanVal = cleanPrecision(val);
            this.lastResult = cleanVal;
            try {
                if (typeof sessionStorage !== 'undefined') {
                    sessionStorage.setItem('math_engine_az_ans', String(cleanVal));
                }
            } catch {}
        },

        initAns: function () {
            try {
                if (typeof sessionStorage !== 'undefined') {
                    const saved = sessionStorage.getItem('math_engine_az_ans');
                    if (saved !== null) {
                        this.lastResult = parseFloat(saved) || 0;
                        return;
                    }
                }
                const history = this.getAll();
                if (history.length > 0) {
                    const parsed = parseFloat(history[0].result);
                    if (!isNaN(parsed)) this.lastResult = parsed;
                }
            } catch {}
        },

        exportJSON: function () {
            const history = this.getAll();
            const jsonStr = JSON.stringify(history, null, 2);
            if (typeof document !== 'undefined') {
                const blob = new Blob([jsonStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'math-engine-az-history.json';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }
            return jsonStr;
        }
    };

    // =========================================================
    // 7B. NUMBER THEORY & COMBINATORICS
    // =========================================================

    /** Greatest Common Divisor of two integers. */
    function gcd(a, b) {
        a = Math.abs(Math.trunc(a));
        b = Math.abs(Math.trunc(b));
        while (b !== 0) {
            const t = b;
            b = a % b;
            a = t;
        }
        return a;
    }

    /** Least Common Multiple of two integers. */
    function lcm(a, b) {
        a = Math.abs(Math.trunc(a));
        b = Math.abs(Math.trunc(b));
        if (a === 0 || b === 0) return 0;
        return Math.abs((a / gcd(a, b)) * b);
    }

    /** Greatest Common Divisor of an array of integers. */
    function gcdMulti(arr) {
        if (!Array.isArray(arr) || arr.length === 0) return NaN;
        return arr.reduce((acc, val) => gcd(acc, val));
    }

    /** Least Common Multiple of an array of integers. */
    function lcmMulti(arr) {
        if (!Array.isArray(arr) || arr.length === 0) return NaN;
        return arr.reduce((acc, val) => lcm(acc, val));
    }

    /** Prime factorization of a positive integer >= 2. Returns [{ prime, power }]. */
    function primeFactorize(n) {
        n = Math.trunc(n);
        if (!Number.isInteger(n) || n < 2) return [];
        const factors = [];
        let d = 2;
        while (d * d <= n) {
            if (n % d === 0) {
                let power = 0;
                while (n % d === 0) {
                    n = Math.trunc(n / d);
                    power++;
                }
                factors.push({ prime: d, power });
            }
            d += (d === 2 ? 1 : 2);
        }
        if (n > 1) {
            factors.push({ prime: n, power: 1 });
        }
        return factors;
    }

    /** Factorial of non-negative integer n. */
    function intFactorial(n) {
        if (!Number.isInteger(n) || n < 0) return NaN;
        let res = 1;
        for (let i = 2; i <= n; i++) res *= i;
        return res;
    }

    /** Permutation P_n = n! */
    function permutation(n) {
        return intFactorial(n);
    }

    /** Arrangement A_n^k = n! / (n - k)! */
    function arrangement(n, k) {
        if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) return NaN;
        let res = 1;
        for (let i = 0; i < k; i++) res *= (n - i);
        return res;
    }

    /** Combination C_n^k = n! / (k! * (n - k)!) */
    function combination(n, k) {
        if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) return NaN;
        k = Math.min(k, n - k);
        let res = 1;
        for (let i = 1; i <= k; i++) {
            res = (res * (n - k + i)) / i;
        }
        return Math.round(res);
    }

    // =========================================================
    // 7C. 2D GEOMETRY, COORDINATE METHOD & PLANE VECTORS (v3.2.0)
    // =========================================================

    /** Compute regular n-gon properties for n >= 3, side length a > 0. */
    function regularPolygon(n, a) {
        if (!Number.isInteger(n) || n < 3 || !isFinite(a) || a <= 0) return null;
        const interiorSum = cleanPrecision((n - 2) * 180);
        const interiorAngle = cleanPrecision(interiorSum / n);
        const exteriorAngle = cleanPrecision(360 / n);
        const diagonals = (n * (n - 3)) / 2;
        const perimeter = cleanPrecision(n * a);
        const area = cleanPrecision((n * a * a) / (4 * Math.tan(Math.PI / n)));
        return { n, a, interiorSum, interiorAngle, exteriorAngle, diagonals, perimeter, area };
    }

    /** Compute distance, midpoint, slope, and line equation for A(x1,y1) and B(x2,y2). */
    function coordinateGeometry(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const distance = cleanPrecision(Math.sqrt(dx * dx + dy * dy));
        const midX = cleanPrecision((x1 + x2) / 2);
        const midY = cleanPrecision((y1 + y2) / 2);
        const isVertical = Math.abs(dx) < 1e-12;
        const slope = isVertical ? null : cleanPrecision(dy / dx);
        const intercept = isVertical ? null : cleanPrecision(y1 - slope * x1);
        let equation;
        if (isVertical) {
            equation = `x = ${cleanPrecision(x1)}`;
        } else if (Math.abs(slope) < 1e-12) {
            equation = `y = ${cleanPrecision(y1)}`;
        } else {
            const kStr = slope === 1 ? 'x' : (slope === -1 ? '-x' : `${slope}x`);
            if (Math.abs(intercept) < 1e-12) {
                equation = `y = ${kStr}`;
            } else if (intercept > 0) {
                equation = `y = ${kStr} + ${intercept}`;
            } else {
                equation = `y = ${kStr} - ${Math.abs(intercept)}`;
            }
        }
        return {
            distance,
            midpoint: { x: midX, y: midY },
            slope,
            intercept,
            isVertical,
            equation
        };
    }

    /** Compute sum, difference, magnitudes, dot product, and angle for u(x1,y1) and v(x2,y2). */
    function planeVectors(x1, y1, x2, y2) {
        const sum = { x: cleanPrecision(x1 + x2), y: cleanPrecision(y1 + y2) };
        const diff = { x: cleanPrecision(x1 - x2), y: cleanPrecision(y1 - y2) };
        const magU = cleanPrecision(Math.sqrt(x1 * x1 + y1 * y1));
        const magV = cleanPrecision(Math.sqrt(x2 * x2 + y2 * y2));
        const dot = cleanPrecision(x1 * x2 + y1 * y2);
        let angleRad = null;
        let angleDeg = null;
        if (magU > 1e-12 && magV > 1e-12) {
            const cosTheta = Math.max(-1, Math.min(1, dot / (magU * magV)));
            angleRad = cleanPrecision(Math.acos(cosTheta));
            angleDeg = cleanPrecision((angleRad * 180) / Math.PI);
        }
        return { sum, diff, magU, magV, dot, angleRad, angleDeg };
    }

    // =========================================================
    // 7D. 3D SOLID GEOMETRY (v3.3.0)
    // =========================================================

    /** Cube: edge a > 0 */
    function solidCube(a) {
        if (!isFinite(a) || a <= 0) return null;
        return {
            volume: cleanPrecision(a * a * a),
            totalArea: cleanPrecision(6 * a * a),
            faceDiagonal: cleanPrecision(a * Math.sqrt(2)),
            spaceDiagonal: cleanPrecision(a * Math.sqrt(3))
        };
    }

    /** Rectangular Prism / Cuboid: edges a, b, c > 0 */
    function solidCuboid(a, b, c) {
        if (!isFinite(a) || a <= 0 || !isFinite(b) || b <= 0 || !isFinite(c) || c <= 0) return null;
        return {
            volume: cleanPrecision(a * b * c),
            lateralArea: cleanPrecision(2 * (a + b) * c),
            totalArea: cleanPrecision(2 * (a * b + b * c + a * c)),
            spaceDiagonal: cleanPrecision(Math.sqrt(a * a + b * b + c * c))
        };
    }

    /** Cylinder: radius r > 0, height h > 0 */
    function solidCylinder(r, h) {
        if (!isFinite(r) || r <= 0 || !isFinite(h) || h <= 0) return null;
        const π = Math.PI;
        return {
            baseArea: cleanPrecision(π * r * r),
            lateralArea: cleanPrecision(2 * π * r * h),
            totalArea: cleanPrecision(2 * π * r * (r + h)),
            volume: cleanPrecision(π * r * r * h)
        };
    }

    /** Cone: radius r > 0, height h > 0 */
    function solidCone(r, h) {
        if (!isFinite(r) || r <= 0 || !isFinite(h) || h <= 0) return null;
        const π = Math.PI;
        const l = Math.sqrt(r * r + h * h);
        return {
            slantHeight: cleanPrecision(l),
            baseArea: cleanPrecision(π * r * r),
            lateralArea: cleanPrecision(π * r * l),
            totalArea: cleanPrecision(π * r * (r + l)),
            volume: cleanPrecision((1 / 3) * π * r * r * h)
        };
    }

    /** Regular Square Pyramid: base side a > 0, height h > 0 */
    function solidPyramid(a, h) {
        if (!isFinite(a) || a <= 0 || !isFinite(h) || h <= 0) return null;
        const l = Math.sqrt(h * h + (a / 2) * (a / 2));
        const baseArea = a * a;
        const lateralArea = 2 * a * l;
        return {
            slantHeight: cleanPrecision(l),
            baseArea: cleanPrecision(baseArea),
            lateralArea: cleanPrecision(lateralArea),
            totalArea: cleanPrecision(baseArea + lateralArea),
            volume: cleanPrecision((1 / 3) * baseArea * h)
        };
    }

    /** Conical Frustum: bottom radius R > top radius r > 0, height h > 0 */
    function solidFrustum(R, r, h) {
        if (!isFinite(R) || R <= 0 || !isFinite(r) || r <= 0 || !isFinite(h) || h <= 0 || R <= r) return null;
        const π = Math.PI;
        const l = Math.sqrt(h * h + (R - r) * (R - r));
        const lateralArea = π * (R + r) * l;
        const totalArea = π * (R * R + r * r + (R + r) * l);
        const volume = (1 / 3) * π * h * (R * R + R * r + r * r);
        return {
            slantHeight: cleanPrecision(l),
            lateralArea: cleanPrecision(lateralArea),
            totalArea: cleanPrecision(totalArea),
            volume: cleanPrecision(volume)
        };
    }

    // =========================================================
    // 7E. ALGEBRA EXPANSION: COMPLEX, INEQUALITIES & GP (v3.4.0)
    // =========================================================

    /** Complex arithmetic for z1 = a + bi and z2 = c + di */
    function complexOps(a, b, c, d) {
        if (![a, b, c, d].every(v => typeof v === 'number' && isFinite(v))) return null;
        const sum = { re: cleanPrecision(a + c), im: cleanPrecision(b + d) };
        const diff = { re: cleanPrecision(a - c), im: cleanPrecision(b - d) };
        const prod = {
            re: cleanPrecision(a * c - b * d),
            im: cleanPrecision(a * d + b * c)
        };
        const denom = c * c + d * d;
        const quot = denom < 1e-18 ? null : {
            re: cleanPrecision((a * c + b * d) / denom),
            im: cleanPrecision((b * c - a * d) / denom)
        };
        const mod1 = cleanPrecision(Math.hypot(a, b));
        const mod2 = cleanPrecision(Math.hypot(c, d));
        const conj1 = { re: cleanPrecision(a), im: cleanPrecision(-b) };
        const conj2 = { re: cleanPrecision(c), im: cleanPrecision(-d) };
        const arg1Rad = mod1 < 1e-15 ? null : cleanPrecision(Math.atan2(b, a));
        const arg1Deg = arg1Rad === null ? null : cleanPrecision((arg1Rad * 180) / Math.PI);
        const arg2Rad = mod2 < 1e-15 ? null : cleanPrecision(Math.atan2(d, c));
        const arg2Deg = arg2Rad === null ? null : cleanPrecision((arg2Rad * 180) / Math.PI);
        return { sum, diff, prod, quot, mod1, mod2, conj1, conj2, arg1Rad, arg1Deg, arg2Rad, arg2Deg };
    }

    /** Solve quadratic or linear inequality: ax^2 + bx + c [op] 0 */
    function solveInequality(a, b, c, op) {
        if (![a, b, c].every(v => typeof v === 'number' && isFinite(v))) return null;
        const validOps = ['>', '<', '>=', '<='];
        if (!validOps.includes(op)) return null;

        const flipOp = { '>': '<', '<': '>', '>=': '<=', '<=': '>=' };
        const evalOp = (val, targetOp) => {
            if (targetOp === '>') return val > 0;
            if (targetOp === '<') return val < 0;
            if (targetOp === '>=') return val >= 0;
            return val <= 0;
        };

        // Linear case: a == 0
        if (Math.abs(a) < 1e-12) {
            if (Math.abs(b) < 1e-12) {
                const holds = evalOp(c, op);
                return {
                    isLinear: true, a: 0, b: 0, c, op,
                    discriminant: null, roots: [],
                    intervalType: holds ? 'allReal' : 'empty',
                    intervalStr: holds ? 'ℝ (-∞, +∞)' : '∅',
                    intervals: holds ? [{ from: -Infinity, to: Infinity, leftClosed: false, rightClosed: false }] : []
                };
            }
            const effOp = b < 0 ? flipOp[op] : op;
            const x0 = cleanPrecision(-c / b);
            const isGt = effOp === '>' || effOp === '>=';
            const closed = effOp === '>=' || effOp === '<=';
            const intervalStr = isGt
                ? `${closed ? '[' : '('}${x0}, +∞)`
                : `(-∞, ${x0}${closed ? ']' : ')'}`;
            const intervals = isGt
                ? [{ from: x0, to: Infinity, leftClosed: closed, rightClosed: false }]
                : [{ from: -Infinity, to: x0, leftClosed: false, rightClosed: closed }];
            return {
                isLinear: true, a: 0, b, c, op,
                discriminant: null, roots: [x0],
                intervalType: 'single',
                intervalStr,
                intervals
            };
        }

        // Quadratic case
        const D = cleanPrecision(b * b - 4 * a * c);
        const effOp = a < 0 ? flipOp[op] : op;
        const closed = effOp === '>=' || effOp === '<=';
        const isOutside = effOp === '>' || effOp === '>=';

        if (D > 1e-12) {
            const sqrtD = Math.sqrt(D);
            const rA = cleanPrecision((-b - sqrtD) / (2 * a));
            const rB = cleanPrecision((-b + sqrtD) / (2 * a));
            const r1 = Math.min(rA, rB);
            const r2 = Math.max(rA, rB);

            if (isOutside) {
                const brL = closed ? ']' : ')';
                const brR = closed ? '[' : '(';
                return {
                    isLinear: false, a, b, c, op, discriminant: D, roots: [r1, r2],
                    intervalType: 'union',
                    intervalStr: `(-∞, ${r1}${brL} ∪ ${brR}${r2}, +∞)`,
                    intervals: [
                        { from: -Infinity, to: r1, leftClosed: false, rightClosed: closed },
                        { from: r2, to: Infinity, leftClosed: closed, rightClosed: false }
                    ]
                };
            }
            const br1 = closed ? '[' : '(';
            const br2 = closed ? ']' : ')';
            return {
                isLinear: false, a, b, c, op, discriminant: D, roots: [r1, r2],
                intervalType: 'bounded',
                intervalStr: `${br1}${r1}, ${r2}${br2}`,
                intervals: [{ from: r1, to: r2, leftClosed: closed, rightClosed: closed }]
            };
        }

        if (Math.abs(D) <= 1e-12) {
            const r0 = cleanPrecision(-b / (2 * a));
            if (effOp === '>=') {
                return {
                    isLinear: false, a, b, c, op, discriminant: 0, roots: [r0],
                    intervalType: 'allReal',
                    intervalStr: 'ℝ (-∞, +∞)',
                    intervals: [{ from: -Infinity, to: Infinity, leftClosed: false, rightClosed: false }]
                };
            }
            if (effOp === '>') {
                return {
                    isLinear: false, a, b, c, op, discriminant: 0, roots: [r0],
                    intervalType: 'punctured',
                    intervalStr: `(-∞, ${r0}) ∪ (${r0}, +∞)`,
                    intervals: [
                        { from: -Infinity, to: r0, leftClosed: false, rightClosed: false },
                        { from: r0, to: Infinity, leftClosed: false, rightClosed: false }
                    ]
                };
            }
            if (effOp === '<=') {
                return {
                    isLinear: false, a, b, c, op, discriminant: 0, roots: [r0],
                    intervalType: 'point',
                    intervalStr: `{${r0}}`,
                    intervals: [{ from: r0, to: r0, leftClosed: true, rightClosed: true }]
                };
            }
            return {
                isLinear: false, a, b, c, op, discriminant: 0, roots: [r0],
                intervalType: 'empty',
                intervalStr: '∅',
                intervals: []
            };
        }

        // D < 0 (parabola never crosses x-axis, with normalized a' > 0)
        return {
            isLinear: false, a, b, c, op, discriminant: D, roots: [],
            intervalType: isOutside ? 'allReal' : 'empty',
            intervalStr: isOutside ? 'ℝ (-∞, +∞)' : '∅',
            intervals: isOutside ? [{ from: -Infinity, to: Infinity, leftClosed: false, rightClosed: false }] : []
        };
    }

    /** Geometric progression: b_n, S_n, infinite sum (|q| < 1), and first min(n,12) terms */
    function geometricProgression(b1, q, n) {
        if (!isFinite(b1) || !isFinite(q) || !Number.isInteger(n) || n < 1) return null;
        const bn = cleanPrecision(b1 * Math.pow(q, n - 1));
        const Sn = cleanPrecision(Math.abs(q - 1) < 1e-12 ? n * b1 : (b1 * (Math.pow(q, n) - 1)) / (q - 1));
        const converges = Math.abs(q) < 1;
        const infSum = converges ? cleanPrecision(b1 / (1 - q)) : null;
        const count = Math.min(n, 12);
        const terms = [];
        for (let i = 0; i < count; i++) {
            terms.push({ k: i + 1, value: cleanPrecision(b1 * Math.pow(q, i)) });
        }
        return { b1, q, n, bn, Sn, converges, infSum, terms };
    }

    // =========================================================
    // 7F. CALCULUS 2.0: FUNCTION LIMITS, ROOTS & INTERSECTIONS (v3.5.0)
    // =========================================================

    /**
     * Parse limit approach target: number, expression (e.g. 'pi/2'), or infinity ('inf', '+inf', '-inf', '∞', '-∞').
     */
    function parseLimitTarget(targetInput) {
        if (typeof targetInput === 'number') {
            if (!isFinite(targetInput)) {
                return { value: targetInput, isInfinity: true, sign: targetInput > 0 ? 1 : -1 };
            }
            return { value: targetInput, isInfinity: false, sign: 0 };
        }
        const raw = String(targetInput ?? '').trim().toLowerCase().replace(/\s+/g, '');
        if (!raw) throw new Error(ERRORS.EMPTY_EXPRESSION);

        if (raw === 'inf' || raw === '+inf' || raw === 'infinity' || raw === '+infinity' || raw === '∞' || raw === '+∞') {
            return { value: Infinity, isInfinity: true, sign: 1 };
        }
        if (raw === '-inf' || raw === '-infinity' || raw === '-∞') {
            return { value: -Infinity, isInfinity: true, sign: -1 };
        }

        const val = evaluate(raw, { angleMode: 'RAD' });
        if (!isFinite(val)) throw new Error(ERRORS.INVALID_SYNTAX);
        return { value: val, isInfinity: false, sign: 0 };
    }

    /**
     * Evaluate a one-sided sequence of probe points and classify convergence or divergence.
     * For finite approach: probes x_k = a + dir * delta_k where delta_k = [1e-3, 1e-5, 1e-7, 1e-9].
     * For infinite approach: probes x_k = sign * M_k where M_k = [1e2, 1e3, 1e4, 1e5, 1e6].
     */
    function probeLimitSequence(evalFn, points, isInfinity) {
        const vals = [];
        for (let i = 0; i < points.length; i++) {
            try {
                const y = evalFn(points[i]);
                vals.push(typeof y === 'number' && isFinite(y) ? y : null);
            } catch {
                vals.push(null);
            }
        }

        const validIdx = [];
        for (let i = 0; i < vals.length; i++) {
            if (vals[i] !== null) validIdx.push(i);
        }

        if (validIdx.length < 2) {
            return { kind: 'undefined', value: null, samples: vals };
        }

        const last = vals[validIdx[validIdx.length - 1]];
        const prev = vals[validIdx[validIdx.length - 2]];
        const prev2 = validIdx.length >= 3 ? vals[validIdx[validIdx.length - 3]] : null;

        // Check monotonic divergence to +-Infinity
        if (Math.abs(last) > 1e4 && Math.abs(last) > Math.abs(prev) * 3) {
            if (prev2 === null || Math.abs(prev) > Math.abs(prev2) * 2) {
                const sameSign = (last > 0 && prev > 0) || (last < 0 && prev < 0);
                if (sameSign) {
                    return { kind: 'infinite', value: last > 0 ? Infinity : -Infinity, samples: vals };
                }
            }
        }

        // Check finite convergence using Richardson extrapolation to suppress O(delta) or O(1/M) bias
        if (isInfinity) {
            // points are 10^2, 10^3, 10^4, 10^5, 10^6 (ratio = 10)
            if (validIdx.length >= 3) {
                const v2 = prev;
                const v3 = last;
                const richardson = (10 * v3 - v2) / 9;
                const scale = Math.max(1, Math.abs(v3), Math.abs(v2));
                if (Math.abs(v3 - v2) <= 1e-2 * scale && (prev2 === null || Math.abs(v2 - prev2) <= 0.2 * scale)) {
                    return { kind: 'finite', value: cleanPrecision(richardson, 10), samples: vals };
                }
            }
            const scale = Math.max(1, Math.abs(last));
            if (Math.abs(last - prev) <= 1e-4 * scale) {
                return { kind: 'finite', value: cleanPrecision(last, 10), samples: vals };
            }
            return { kind: 'dne', value: null, samples: vals };
        }

        // Finite approach: deltas = [1e-3, 1e-5, 1e-7, 1e-9] (step ratio = 100)
        // Prefer indices 1 (1e-5) and 2 (1e-7) if index 3 (1e-9) suffers from catastrophic cancellation
        const v3 = vals[1]; // 1e-5
        const v4 = vals[2]; // 1e-7
        const v5 = vals[3]; // 1e-9

        if (v3 !== null && v4 !== null) {
            const diff34 = Math.abs(v4 - v3);
            const scale34 = Math.max(1, Math.abs(v4), Math.abs(v3));
            const richardson = (100 * v4 - v3) / 99;

            if (v5 !== null) {
                const diff45 = Math.abs(v5 - v4);
                const scale45 = Math.max(1, Math.abs(v5), Math.abs(v4));
                // If 1e-9 is even closer than 1e-7, use 1e-9 or Richardson(v4, v5)
                if (diff45 <= 1e-5 * scale45 && diff45 <= diff34 * 1.5) {
                    const rich45 = (100 * v5 - v4) / 99;
                    return { kind: 'finite', value: cleanPrecision(rich45, 10), samples: vals };
                }
                // If 1e-7 -> 1e-9 got noisier (cancellation) while 1e-5 -> 1e-7 converged well, trust Richardson(v3, v4)
                if (diff34 <= 1e-3 * scale34 && diff45 <= 1e-3 * scale45) {
                    return { kind: 'finite', value: cleanPrecision(richardson, 10), samples: vals };
                }
            } else if (diff34 <= 1e-4 * scale34) {
                return { kind: 'finite', value: cleanPrecision(richardson, 10), samples: vals };
            }
        }

        // Fallback check on last two valid points
        const scale = Math.max(1, Math.abs(last));
        if (Math.abs(last - prev) <= 1e-4 * scale) {
            return { kind: 'finite', value: cleanPrecision(last, 10), samples: vals };
        }

        return { kind: 'dne', value: null, samples: vals };
    }

    /**
     * Compute numerical & asymptotic function limit: lim_{x -> a} f(x)
     * Returns { target, isInfinity, left, right, twoSided, status, discontinuity, directValue }
     */
    function computeLimit(expr, targetInput) {
        if (!expr || typeof expr !== 'string' || !expr.trim()) {
            throw new Error(ERRORS.EMPTY_EXPRESSION);
        }
        const target = parseLimitTarget(targetInput);
        const evalFn = (xVal) => evaluate(expr, { x: xVal, angleMode: 'RAD' });

        if (target.isInfinity) {
            const mags = [1e2, 1e3, 1e4, 1e5, 1e6];
            const pts = mags.map(m => target.sign * m);
            const res = probeLimitSequence(evalFn, pts, true);
            return {
                expr: expr.trim(),
                target: target.value,
                isInfinity: true,
                left: null,
                right: null,
                twoSided: res.value,
                status: res.kind, // 'finite' | 'infinite' | 'dne' | 'undefined'
                discontinuity: null,
                directValue: null
            };
        }

        const a = target.value;
        const deltas = [1e-3, 1e-5, 1e-7, 1e-9];
        const leftPts = deltas.map(d => a - d);
        const rightPts = deltas.map(d => a + d);

        const leftRes = probeLimitSequence(evalFn, leftPts, false);
        const rightRes = probeLimitSequence(evalFn, rightPts, false);

        let directValue = null;
        try {
            const dv = evalFn(a);
            if (typeof dv === 'number' && isFinite(dv)) directValue = cleanPrecision(dv, 10);
        } catch {
            directValue = null;
        }

        let twoSided = null;
        let status = 'dne';
        let discontinuity = null;

        if (leftRes.kind === 'finite' && rightRes.kind === 'finite') {
            const tol = 1e-4 * Math.max(1, Math.abs(leftRes.value), Math.abs(rightRes.value));
            if (Math.abs(leftRes.value - rightRes.value) <= tol) {
                twoSided = cleanPrecision((leftRes.value + rightRes.value) / 2, 10);
                status = 'finite';
                if (directValue === null || Math.abs(directValue - twoSided) > 1e-5) {
                    discontinuity = 'removable';
                }
            } else {
                status = 'dne';
                discontinuity = 'jump';
            }
        } else if (leftRes.kind === 'infinite' && rightRes.kind === 'infinite') {
            if (leftRes.value === rightRes.value) {
                twoSided = leftRes.value;
                status = 'infinite';
                discontinuity = 'infinite';
            } else {
                status = 'dne';
                discontinuity = 'asymptotic';
            }
        } else if (leftRes.kind === 'infinite' || rightRes.kind === 'infinite') {
            status = 'dne';
            discontinuity = 'asymptotic';
        } else if ((leftRes.kind === 'finite' && rightRes.kind === 'undefined') ||
                   (rightRes.kind === 'finite' && leftRes.kind === 'undefined')) {
            status = 'one-sided';
            discontinuity = 'boundary';
        }

        return {
            expr: expr.trim(),
            target: a,
            isInfinity: false,
            left: leftRes,
            right: rightRes,
            twoSided,
            status,
            discontinuity,
            directValue
        };
    }

    /**
     * Strip optional graphing LHS like "y =" or "f(x) =" / "f1(x) =" from a curve expression.
     */
    function stripGraphLHS(expr) {
        if (!expr || typeof expr !== 'string') return '';
        const trimmed = expr.trim();
        const match = trimmed.match(/^\s*(?:y|[a-zA-Z_][a-zA-Z0-9₀-₉_]*\s*\(\s*x\s*\))\s*=\s*(.*)$/i);
        return match ? match[1].trim() : trimmed;
    }

    /**
     * Detect free scalar parameters in a graphing expression (e.g. "k" in "y = k*x").
     * Excludes independent variable "x", "ans", built-in constants (pi, e), and functions.
     */
    function extractParameters(expr) {
        const rhs = stripGraphLHS(expr);
        if (!rhs) return [];

        const found = [];
        const pushId = (rawId) => {
            const id = String(rawId || '').toLowerCase();
            if (!id || id === 'x' || id === 'ans' || id === 'inf' || id === 'infinity') return;
            if (CONSTANTS[id] !== undefined || FUNCTIONS.includes(id)) return;
            if (!found.includes(id)) found.push(id);
        };

        try {
            const tokens = tokenize(rhs);
            for (const tok of tokens) {
                if (tok.type === TOKEN_TYPES.IDENTIFIER) {
                    pushId(tok.value);
                }
            }
            return found;
        } catch {
            // Fallback scan when expression is still incomplete (e.g. "k*x + ")
            const normalized = rhs.replace(/π/g, 'pi');
            const matches = normalized.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
            for (const m of matches) {
                pushId(m);
            }
            return found;
        }
    }

    /**
     * Find real roots f(x) = 0 in [xMin, xMax] using sign-change scan + bisection.
     */
    function findRoots(expr, xMin, xMax, steps = 400, context = {}) {
        const rhs = stripGraphLHS(expr);
        if (!rhs || xMax <= xMin) return [];
        const evalFn = (xVal) => {
            try {
                const y = evaluate(rhs, { angleMode: 'RAD', ...context, x: xVal });
                return isFinite(y) ? y : NaN;
            } catch {
                return NaN;
            }
        };

        const roots = [];
        const dx = (xMax - xMin) / steps;
        const maxJump = Math.max(50, (xMax - xMin) * 20);
        let prevX = xMin;
        let prevY = evalFn(prevX);

        const pushRoot = (rx) => {
            const cleaned = cleanPrecision(rx, 6);
            if (roots.every(r => Math.abs(r.x - cleaned) > dx * 0.6)) {
                roots.push({ x: cleaned, y: 0 });
            }
        };

        if (isFinite(prevY) && Math.abs(prevY) < 1e-9) pushRoot(prevX);

        for (let i = 1; i <= steps; i++) {
            const x = xMin + i * dx;
            const y = evalFn(x);

            if (isFinite(prevY) && isFinite(y)) {
                if (Math.abs(y) < 1e-9) {
                    pushRoot(x);
                } else if (prevY * y < 0 && Math.abs(y - prevY) < maxJump) {
                    let lo = prevX, hi = x, flo = prevY;
                    for (let iter = 0; iter < 32; iter++) {
                        const mid = 0.5 * (lo + hi);
                        const fmid = evalFn(mid);
                        if (!isFinite(fmid)) break;
                        if (Math.abs(fmid) < 1e-11) { lo = hi = mid; break; }
                        if (flo * fmid <= 0) {
                            hi = mid;
                        } else {
                            lo = mid;
                            flo = fmid;
                        }
                    }
                    const rootX = 0.5 * (lo + hi);
                    const verifyY = evalFn(rootX);
                    if (isFinite(verifyY) && Math.abs(verifyY) < 1e-3) {
                        pushRoot(rootX);
                    }
                }
            }
            prevX = x;
            prevY = y;
        }
        return roots;
    }

    /**
     * Find intersection points where f(x) = g(x) in [xMin, xMax].
     */
    function findIntersections(expr1, expr2, xMin, xMax, steps = 400, context = {}) {
        const rhs1 = stripGraphLHS(expr1);
        const rhs2 = stripGraphLHS(expr2);
        if (!rhs1 || !rhs2 || xMax <= xMin) return [];
        const diffExpr = `(${rhs1}) - (${rhs2})`;
        const rawRoots = findRoots(diffExpr, xMin, xMax, steps, context);
        const intersections = [];
        for (const r of rawRoots) {
            try {
                const y1 = evaluate(rhs1, { angleMode: 'RAD', ...context, x: r.x });
                const y2 = evaluate(rhs2, { angleMode: 'RAD', ...context, x: r.x });
                if (isFinite(y1) && isFinite(y2) && Math.abs(y1 - y2) < 1e-3) {
                    intersections.push({
                        x: cleanPrecision(r.x, 6),
                        y: cleanPrecision((y1 + y2) / 2, 6)
                    });
                }
            } catch {}
        }
        return intersections;
    }

    // =========================================================
    // 7G. POLYNOMIAL PARSER & FACTORIZATION ENGINE (v3.6.0)
    // =========================================================

    /** Exact rational helper { n, d } with d > 0 and gcd(|n|, d) === 1. */
    function ratMake(n, d = 1) {
        if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
        if (Math.abs(n) < 1e-14) return { n: 0, d: 1 };
        if (!Number.isInteger(n) || !Number.isInteger(d)) {
            const f = toFraction(n / d);
            if (!f) return null;
            return { n: f.n, d: f.d };
        }
        if (d < 0) {
            n = -n;
            d = -d;
        }
        const g = gcd(Math.abs(n), d);
        return { n: n / g, d: d / g };
    }

    function ratAdd(a, b) {
        return ratMake(a.n * b.d + b.n * a.d, a.d * b.d);
    }

    function ratSub(a, b) {
        return ratMake(a.n * b.d - b.n * a.d, a.d * b.d);
    }

    function ratMul(a, b) {
        return ratMake(a.n * b.n, a.d * b.d);
    }

    function ratDiv(a, b) {
        if (!b || b.n === 0) return null;
        return ratMake(a.n * b.d, a.d * b.n);
    }

    function ratNeg(a) {
        return { n: -a.n, d: a.d };
    }

    function ratAbs(a) {
        return { n: Math.abs(a.n), d: a.d };
    }

    function ratIsZero(a) {
        return !a || a.n === 0;
    }

    function ratIsOne(a) {
        return a && a.n === 1 && a.d === 1;
    }

    function ratEq(a, b) {
        return a && b && a.n === b.n && a.d === b.d;
    }

    function ratPowInt(a, exp) {
        if (!Number.isInteger(exp) || exp < 0) return null;
        if (exp === 0) return { n: 1, d: 1 };
        return ratMake(Math.pow(a.n, exp), Math.pow(a.d, exp));
    }

    function ratFromDecimalString(str) {
        const cleanStr = String(str).trim();
        if (!cleanStr) return null;
        if (/^-?\d+$/.test(cleanStr)) {
            return ratMake(parseInt(cleanStr, 10), 1);
        }
        const m = cleanStr.match(/^(-?)(\d*)\.(\d+)$/);
        if (m) {
            const sign = m[1] === '-' ? -1 : 1;
            const intPart = m[2] || '0';
            const fracPart = m[3];
            if (fracPart.length <= 9) {
                const denom = Math.pow(10, fracPart.length);
                const numer = parseInt(intPart, 10) * denom + parseInt(fracPart, 10);
                return ratMake(sign * numer, denom);
            }
        }
        const val = parseFloat(cleanStr);
        return isFinite(val) ? ratMake(val, 1) : null;
    }

    function ratSqrtExact(r) {
        if (!r || r.n < 0) return null;
        if (r.n === 0) return { n: 0, d: 1 };
        const rn = Math.round(Math.sqrt(r.n));
        const rd = Math.round(Math.sqrt(r.d));
        if (rn * rn === r.n && rd * rd === r.d) {
            return ratMake(rn, rd);
        }
        return null;
    }

    function ratCbrtExact(r) {
        if (!r) return null;
        if (r.n === 0) return { n: 0, d: 1 };
        const sign = r.n < 0 ? -1 : 1;
        const an = Math.abs(r.n);
        const rn = Math.round(Math.cbrt(an));
        const rd = Math.round(Math.cbrt(r.d));
        if (rn * rn * rn === an && rd * rd * rd === r.d) {
            return ratMake(sign * rn, rd);
        }
        return null;
    }

    function simplifyIntSqrt(n) {
        n = Math.round(n);
        if (!Number.isInteger(n) || n < 0) return null;
        if (n === 0) return { outer: 0, inner: 1 };
        if (n === 1) return { outer: 1, inner: 1 };
        const pf = primeFactorize(n);
        let outer = 1;
        let inner = 1;
        for (const item of pf) {
            outer *= Math.pow(item.prime, Math.floor(item.power / 2));
            if (item.power % 2 === 1) inner *= item.prime;
        }
        return { outer, inner };
    }

    function toSuperscriptNum(n) {
        const map = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
        return String(n).split('').map(c => map[c] || c).join('');
    }

    function ratToDisplay(r, opts = {}) {
        const ascii = Boolean(opts.ascii);
        if (!r) return '';
        if (r.d === 1) return r.n < 0 && !ascii ? `−${Math.abs(r.n)}` : String(r.n);
        const core = `${Math.abs(r.n)}/${r.d}`;
        if (r.n < 0) return ascii ? `-${core}` : `−${core}`;
        return core;
    }

    function monoKey(vars) {
        const names = Object.keys(vars || {}).filter(v => vars[v] > 0).sort();
        return names.map(v => vars[v] === 1 ? v : `${v}^${vars[v]}`).join('*');
    }

    function monoCloneVars(vars) {
        const out = {};
        for (const k of Object.keys(vars || {})) {
            if (vars[k] > 0) out[k] = vars[k];
        }
        return out;
    }

    function monoTotalDeg(term) {
        let sum = 0;
        for (const k of Object.keys(term.vars)) sum += term.vars[k];
        return sum;
    }

    function polyCompareTerms(a, b) {
        const degDiff = monoTotalDeg(b) - monoTotalDeg(a);
        if (degDiff !== 0) return degDiff;
        const allVars = Array.from(new Set([...Object.keys(a.vars), ...Object.keys(b.vars)])).sort();
        for (const v of allVars) {
            const diff = (b.vars[v] || 0) - (a.vars[v] || 0);
            if (diff !== 0) return diff;
        }
        return 0;
    }

    function polyNormalize(terms) {
        const map = new Map();
        for (const t of terms || []) {
            if (!t || ratIsZero(t.coeff)) continue;
            const vars = monoCloneVars(t.vars);
            const k = monoKey(vars);
            if (map.has(k)) {
                const prev = map.get(k);
                const sum = ratAdd(prev.coeff, t.coeff);
                if (ratIsZero(sum)) map.delete(k);
                else map.set(k, { coeff: sum, vars });
            } else {
                map.set(k, { coeff: t.coeff, vars });
            }
        }
        return Array.from(map.values()).sort(polyCompareTerms);
    }

    function polyAdd(p1, p2) {
        return polyNormalize([...p1, ...p2]);
    }

    function polySub(p1, p2) {
        return polyNormalize([...p1, ...p2.map(t => ({ coeff: ratNeg(t.coeff), vars: t.vars }))]);
    }

    function polyMul(p1, p2) {
        const raw = [];
        for (const a of p1) {
            for (const b of p2) {
                const c = ratMul(a.coeff, b.coeff);
                if (!c || ratIsZero(c)) continue;
                const vars = monoCloneVars(a.vars);
                for (const k of Object.keys(b.vars)) {
                    vars[k] = (vars[k] || 0) + b.vars[k];
                }
                raw.push({ coeff: c, vars });
            }
        }
        return polyNormalize(raw);
    }

    function polyPowInt(p, exp) {
        if (!Number.isInteger(exp) || exp < 0 || exp > 24) return null;
        let res = [{ coeff: { n: 1, d: 1 }, vars: {} }];
        for (let i = 0; i < exp; i++) {
            res = polyMul(res, p);
            if (res.length > 150) return null;
        }
        return res;
    }

    function polyVarsList(poly) {
        const s = new Set();
        for (const t of poly) {
            for (const v of Object.keys(t.vars)) s.add(v);
        }
        return Array.from(s).sort();
    }

    function polyEquals(p1, p2) {
        if (p1.length !== p2.length) return false;
        for (let i = 0; i < p1.length; i++) {
            if (!ratEq(p1[i].coeff, p2[i].coeff)) return false;
            if (monoKey(p1[i].vars) !== monoKey(p2[i].vars)) return false;
        }
        return true;
    }

    function monoFormat(term, opts = {}) {
        const ascii = Boolean(opts.ascii);
        const absCoeff = ratAbs(term.coeff);
        const vNames = Object.keys(term.vars || {}).sort();
        const hasVars = vNames.length > 0;
        const parts = [];

        if (!hasVars || !ratIsOne(absCoeff)) {
            if (absCoeff.d === 1) {
                parts.push(String(absCoeff.n));
            } else {
                parts.push(hasVars ? `(${absCoeff.n}/${absCoeff.d})` : `${absCoeff.n}/${absCoeff.d}`);
            }
        }

        for (const v of vNames) {
            const p = term.vars[v];
            if (p === 1) parts.push(v);
            else parts.push(ascii ? `${v}^${p}` : `${v}${toSuperscriptNum(p)}`);
        }

        const joiner = ascii ? '*' : '';
        return parts.join(joiner);
    }

    function polyFormat(poly, opts = {}) {
        const ascii = Boolean(opts.ascii);
        if (!poly || poly.length === 0) return '0';
        let out = '';
        for (let i = 0; i < poly.length; i++) {
            const t = poly[i];
            const isNeg = t.coeff.n < 0;
            const body = monoFormat(t, { ascii });
            if (i === 0) {
                out += isNeg ? (ascii ? `-${body}` : `−${body}`) : body;
            } else {
                out += isNeg ? (ascii ? ` - ${body}` : ` − ${body}`) : ` + ${body}`;
            }
        }
        return out;
    }

    /** Parse a polynomial expression string into normalized monomial terms. */
    function parsePolynomial(rawInput) {
        if (rawInput === null || rawInput === undefined) {
            throw new Error(ERRORS.EMPTY_EXPRESSION);
        }
        let s = String(rawInput).trim();
        if (!s) throw new Error(ERRORS.EMPTY_EXPRESSION);

        // Normalize visual operators, Unicode superscripts, and decimals
        s = s
            .replace(/×|·/g, '*')
            .replace(/÷/g, '/')
            .replace(/−|–/g, '-')
            .replace(/\u2070|\u00b9|\u00b2|\u00b3|\u2074|\u2075|\u2076|\u2077|\u2078|\u2079/g, ch => {
                const map = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
                return `^${map[ch]}`;
            })
            .replace(/(\^\d+)\^(\d+)/g, '$1$2');

        // Merge consecutive superscripts e.g. x¹² -> x^1^2 above became x^12 via next line
        // Fix any sequence like ^1^2 produced by digit-by-digit replacement
        s = s.replace(/\^([0-9]+)(?:\^([0-9]+))+/g, (m) => '^' + m.replace(/\^/g, ''));

        // Handle optional "= 0" or "P(x) = ..." or "LHS = RHS"
        if (s.includes('=')) {
            const parts = s.split('=');
            if (parts.length !== 2) throw new Error(ERRORS.INVALID_SYNTAX);
            const lhs = parts[0].trim();
            const rhs = parts[1].trim();
            if (!lhs || !rhs) throw new Error(ERRORS.INVALID_SYNTAX);
            if (/^[a-zA-Z]\s*\(\s*[a-zA-ZαβγθΔλφω]\s*\)$/.test(lhs)) {
                s = rhs;
            } else if (/^(?:0|0\.0+)$/.test(rhs)) {
                s = lhs;
            } else {
                s = `(${lhs}) - (${rhs})`;
            }
        }

        // Convert decimal commas (only digits on both sides)
        s = s.replace(/(\d),(\d)/g, '$1.$2');

        // Tokenize for polynomial grammar (splitting multi-letter monomials like ab, xy -> a, b / x, y)
        const tokens = [];
        let i = 0;
        const len = s.length;
        while (i < len) {
            const ch = s[i];
            if (/\s/.test(ch)) { i++; continue; }

            if (/[0-9.]/.test(ch)) {
                let numStr = '';
                let hasDot = false;
                while (i < len && /[0-9.]/.test(s[i])) {
                    if (s[i] === '.') {
                        if (hasDot) throw new Error(ERRORS.INVALID_SYNTAX);
                        hasDot = true;
                    }
                    numStr += s[i++];
                }
                const val = ratFromDecimalString(numStr);
                if (!val) throw new Error(ERRORS.INVALID_SYNTAX);
                tokens.push({ type: 'NUM', val, raw: numStr });
                continue;
            }

            if (/[a-zA-Z]/.test(ch)) {
                // Support numeric constant sqrt(k) inside coefficient expressions
                if (s.slice(i).toLowerCase().startsWith('sqrt(')) {
                    tokens.push({ type: 'SQRT' });
                    i += 4;
                    continue;
                }
                // Reject non-polynomial math functions so "sin(x)" is never split into variables s*i*n*x
                const fnMatch = s.slice(i).match(/^(asin|acos|atan|sin|cos|tan|cot|log10|log|ln|exp|abs|cbrt|nthroot)\s*\(/i);
                if (fnMatch) {
                    throw new Error(ERRORS.INVALID_SYNTAX);
                }
                tokens.push({ type: 'VAR', name: ch });
                i++;
                continue;
            }

            if (GREEK_VARIABLES.includes(ch)) {
                tokens.push({ type: 'VAR', name: ch });
                i++;
                continue;
            }

            if (ch === '√') {
                tokens.push({ type: 'SQRT' });
                i++;
                continue;
            }

            if ('+-*/^()'.includes(ch)) {
                tokens.push({ type: ch });
                i++;
                continue;
            }

            throw new Error(ERRORS.INVALID_SYNTAX);
        }

        if (tokens.length === 0) throw new Error(ERRORS.EMPTY_EXPRESSION);

        let pos = 0;
        const peek = () => tokens[pos] || null;
        const consume = () => tokens[pos++];

        function parseExpr() {
            let left = parseTerm();
            while (peek() && (peek().type === '+' || peek().type === '-')) {
                const op = consume().type;
                const right = parseTerm();
                left = op === '+' ? polyAdd(left, right) : polySub(left, right);
            }
            return left;
        }

        function startsFactor(tok) {
            return tok && (tok.type === 'NUM' || tok.type === 'VAR' || tok.type === '(' || tok.type === 'SQRT');
        }

        function parseTerm() {
            let left = parseUnary();
            while (peek()) {
                const t = peek();
                if (t.type === '*') {
                    consume();
                    left = polyMul(left, parseUnary());
                } else if (t.type === '/') {
                    consume();
                    const right = parseUnary();
                    if (right.length !== 1 || Object.keys(right[0].vars).length > 0 || ratIsZero(right[0].coeff)) {
                        throw new Error(ERRORS.INVALID_SYNTAX);
                    }
                    const denom = right[0].coeff;
                    left = polyNormalize(left.map(term => ({ coeff: ratDiv(term.coeff, denom), vars: term.vars })));
                } else if (startsFactor(t)) {
                    left = polyMul(left, parseUnary());
                } else {
                    break;
                }
            }
            return left;
        }

        function parseUnary() {
            if (peek() && peek().type === '+') {
                consume();
                return parseUnary();
            }
            if (peek() && peek().type === '-') {
                consume();
                const inner = parseUnary();
                return polyNormalize(inner.map(t => ({ coeff: ratNeg(t.coeff), vars: t.vars })));
            }
            return parsePower();
        }

        function parsePower() {
            let base = parsePrimary();
            if (peek() && peek().type === '^') {
                consume();
                const expSign = (peek() && peek().type === '-') ? (consume(), -1) : 1;
                if (expSign < 0) throw new Error(ERRORS.INVALID_SYNTAX);
                const expTok = peek();
                if (!expTok || expTok.type !== 'NUM' || expTok.val.d !== 1) {
                    throw new Error(ERRORS.INVALID_SYNTAX);
                }
                consume();
                const res = polyPowInt(base, expTok.val.n);
                if (!res) throw new Error(ERRORS.INVALID_SYNTAX);
                return res;
            }
            return base;
        }

        function parsePrimary() {
            const tok = peek();
            if (!tok) throw new Error(ERRORS.MISSING_OPERAND);
            if (tok.type === 'NUM') {
                consume();
                return polyNormalize([{ coeff: tok.val, vars: {} }]);
            }
            if (tok.type === 'VAR') {
                consume();
                return [{ coeff: { n: 1, d: 1 }, vars: { [tok.name]: 1 } }];
            }
            if (tok.type === 'SQRT') {
                consume();
                let radPoly;
                if (peek() && peek().type === '(') {
                    consume();
                    radPoly = parseExpr();
                    if (!peek() || peek().type !== ')') throw new Error(ERRORS.UNBALANCED_PARENS);
                    consume();
                } else if (peek() && peek().type === 'NUM') {
                    const numTok = consume();
                    radPoly = [{ coeff: numTok.val, vars: {} }];
                } else {
                    throw new Error(ERRORS.INVALID_SYNTAX);
                }
                if (radPoly.length !== 1 || Object.keys(radPoly[0].vars).length > 0) {
                    throw new Error(ERRORS.INVALID_SYNTAX);
                }
                const sq = ratSqrtExact(radPoly[0].coeff);
                if (!sq) throw new Error(ERRORS.INVALID_SYNTAX);
                return polyNormalize([{ coeff: sq, vars: {} }]);
            }
            if (tok.type === '(') {
                consume();
                const inner = parseExpr();
                if (!peek() || peek().type !== ')') throw new Error(ERRORS.UNBALANCED_PARENS);
                consume();
                return inner;
            }
            throw new Error(ERRORS.INVALID_SYNTAX);
        }

        const poly = parseExpr();
        if (pos < tokens.length) {
            throw new Error(ERRORS.INVALID_SYNTAX);
        }

        // Preserve whether raw expression originally began with negative sign on 2-term constant-first expressions
        const startsNegative = s.startsWith('-');
        return {
            poly,
            startsNegative,
            raw: String(rawInput).trim()
        };
    }

    /** Extract numeric content and common variable powers from polynomial terms. */
    function extractPolyContent(poly, preferNegative = false) {
        if (!poly || poly.length === 0) return null;
        const nums = poly.map(t => Math.abs(t.coeff.n));
        const dens = poly.map(t => t.coeff.d);
        const numGcd = gcdMulti(nums);
        const denLcm = lcmMulti(dens);
        let scalar = ratMake(numGcd, denLcm);

        // Common variables across EVERY term
        const commonVars = {};
        const firstVars = Object.keys(poly[0].vars);
        for (const v of firstVars) {
            let minPow = poly[0].vars[v];
            let allHave = true;
            for (let i = 1; i < poly.length; i++) {
                const p = poly[i].vars[v] || 0;
                if (p === 0) {
                    allHave = false;
                    break;
                }
                if (p < minPow) minPow = p;
            }
            if (allHave && minPow > 0) commonVars[v] = minPow;
        }

        // Determine sign: factor out -1 when all terms negative, or multi-term leading negative, or user explicitly started with negative
        const allNeg = poly.every(t => t.coeff.n < 0);
        const leadNeg = poly[0].coeff.n < 0;
        if (allNeg || (leadNeg && (poly.length >= 3 || preferNegative))) {
            scalar = ratNeg(scalar);
        }

        const hasCommonVar = Object.keys(commonVars).length > 0;
        const isTrivial = ratIsOne(scalar) && !hasCommonVar;

        const quotient = polyNormalize(poly.map(t => {
            const newVars = monoCloneVars(t.vars);
            for (const v of Object.keys(commonVars)) {
                newVars[v] -= commonVars[v];
                if (newVars[v] <= 0) delete newVars[v];
            }
            return { coeff: ratDiv(t.coeff, scalar), vars: newVars };
        }));

        return {
            isTrivial,
            scalar,
            commonVars,
            factorTerm: { coeff: scalar, vars: commonVars },
            quotient
        };
    }

    function checkRationalDiffSquares(t1, t2) {
        if (t1.coeff.n * t2.coeff.n >= 0) return null;
        const pos = t1.coeff.n > 0 ? t1 : t2;
        const neg = t1.coeff.n < 0 ? t1 : t2;

        // Ensure all exponents even
        for (const v of Object.keys(pos.vars)) if (pos.vars[v] % 2 !== 0) return null;
        for (const v of Object.keys(neg.vars)) if (neg.vars[v] % 2 !== 0) return null;

        const sA = ratSqrtExact(pos.coeff);
        const sB = ratSqrtExact(ratAbs(neg.coeff));
        if (!sA || !sB) return null;

        const varsA = {};
        for (const v of Object.keys(pos.vars)) varsA[v] = pos.vars[v] / 2;
        const varsB = {};
        for (const v of Object.keys(neg.vars)) varsB[v] = neg.vars[v] / 2;

        const A = [{ coeff: sA, vars: varsA }];
        const B = [{ coeff: sB, vars: varsB }];
        return {
            pos,
            neg,
            A,
            B,
            f1: polySub(A, B),
            f2: polyAdd(A, B)
        };
    }

    function checkRationalCubes(t1, t2) {
        // Every exponent must be divisible by 3
        for (const v of Object.keys(t1.vars)) if (t1.vars[v] % 3 !== 0) return null;
        for (const v of Object.keys(t2.vars)) if (t2.vars[v] % 3 !== 0) return null;

        const isSameSign = t1.coeff.n * t2.coeff.n > 0;
        const c1 = ratCbrtExact(ratAbs(t1.coeff));
        const c2 = ratCbrtExact(ratAbs(t2.coeff));
        if (!c1 || !c2) return null;

        if (isSameSign) {
            if (t1.coeff.n < 0) return null; // (-1) was already factored out unless special case
            const varsA = {}, varsB = {};
            for (const v of Object.keys(t1.vars)) varsA[v] = t1.vars[v] / 3;
            for (const v of Object.keys(t2.vars)) varsB[v] = t2.vars[v] / 3;
            const A = [{ coeff: c1, vars: varsA }];
            const B = [{ coeff: c2, vars: varsB }];
            const linear = polyAdd(A, B);
            const quad = polyAdd(polySub(polyMul(A, A), polyMul(A, B)), polyMul(B, B));
            return { kind: 'sum_cubes', A, B, linear, quad };
        }

        const pos = t1.coeff.n > 0 ? t1 : t2;
        const neg = t1.coeff.n < 0 ? t1 : t2;
        const pC = ratCbrtExact(pos.coeff);
        const nC = ratCbrtExact(ratAbs(neg.coeff));
        const varsA = {}, varsB = {};
        for (const v of Object.keys(pos.vars)) varsA[v] = pos.vars[v] / 3;
        for (const v of Object.keys(neg.vars)) varsB[v] = neg.vars[v] / 3;
        const A = [{ coeff: pC, vars: varsA }];
        const B = [{ coeff: nC, vars: varsB }];
        const linear = polySub(A, B);
        const quad = polyAdd(polyAdd(polyMul(A, A), polyMul(A, B)), polyMul(B, B));
        return { kind: 'diff_cubes', A, B, linear, quad };
    }

    /** Format irrational radical coefficient part for v ± radical */
    function formatIrrationalRootParts(a, b, D, varName = 'x') {
        const sim = simplifyIntSqrt(D);
        const denom = 2 * a;
        const g = gcdMulti([Math.abs(b), sim.outer, denom]);
        const bp = -b / g;
        const sp = sim.outer / g;
        const dp = denom / g;
        const inner = sim.inner;
        const v = varName || 'x';

        // Radical string: e.g. "√5" or "2√3"
        const radDisplay = sp === 1 ? `√${inner}` : `${sp}√${inner}`;
        const radAscii = sp === 1 ? `sqrt(${inner})` : `${sp}*sqrt(${inner})`;

        // Roots r1 = (bp - rad)/dp (minus branch), r2 = (bp + rad)/dp (plus branch)
        const buildRootStr = (minusBranch, ascii) => {
            const rad = ascii ? radAscii : radDisplay;
            const op = minusBranch ? (ascii ? ' - ' : ' − ') : ' + ';
            if (dp === 1) {
                if (bp === 0) return minusBranch ? (ascii ? `-${rad}` : `−${rad}`) : rad;
                return `${bp}${op}${rad}`;
            }
            if (bp === 0) {
                const negP = minusBranch ? (ascii ? '-' : '−') : '';
                return `${negP}${rad}/${dp}`;
            }
            return `(${bp}${op}${rad})/${dp}`;
        };

        // Factor string (v - root)
        const buildFactorStr = (minusBranch, ascii) => {
            const rad = ascii ? radAscii : radDisplay;
            const signSym = ascii ? ' - ' : ' − ';
            if (bp === 0) {
                const rTerm = dp === 1 ? rad : `${rad}/${dp}`;
                return minusBranch ? `(${v}${signSym}${rTerm})` : `(${v} + ${rTerm})`;
            }
            if (dp === 1) {
                const nb = -bp;
                const bPart = nb > 0 ? ` + ${nb}` : (ascii ? ` - ${Math.abs(nb)}` : ` − ${Math.abs(nb)}`);
                const rOp = minusBranch ? ' + ' : signSym;
                return `(${v}${bPart}${rOp}${rad})`;
            }
            const rExpr = buildRootStr(minusBranch, ascii);
            return `(${v}${signSym}${rExpr})`;
        };

        return {
            radDisplay,
            radAscii,
            r1Display: buildRootStr(true, false),
            r2Display: buildRootStr(false, false),
            r1Ascii: buildRootStr(true, true),
            r2Ascii: buildRootStr(false, true),
            f1Display: buildFactorStr(true, false),
            f2Display: buildFactorStr(false, false),
            f1Ascii: buildFactorStr(true, true),
            f2Ascii: buildFactorStr(false, true)
        };
    }

    /**
     * Recognize quadratic form ax² + bx + c (or ax^(2k) + bx^k + c, or homogeneous ax² + bxy + cy²).
     * Expects primitive integer coefficients from extractPolyContent.
     */
    function analyzeQuadraticForm(poly) {
        if (!poly || poly.length < 2 || poly.length > 3) return null;
        if (!poly.every(t => t.coeff.d === 1)) return null;

        const vars = polyVarsList(poly);
        let mode = null;
        let v1 = null, v2 = null, k = 1;
        let a = 0, b = 0, c = 0;

        if (vars.length === 1) {
            v1 = vars[0];
            const maxDeg = Math.max(...poly.map(t => t.vars[v1] || 0));
            if (maxDeg < 2 || maxDeg % 2 !== 0) return null;
            k = maxDeg / 2;
            for (const t of poly) {
                const d = t.vars[v1] || 0;
                if (d === 2 * k) a = t.coeff.n;
                else if (d === k) b = t.coeff.n;
                else if (d === 0) c = t.coeff.n;
                else return null;
            }
            mode = 'univariate';
        } else if (vars.length === 2) {
            v1 = vars[0];
            v2 = vars[1];
            const totalDeg = monoTotalDeg(poly[0]);
            if (totalDeg < 2 || totalDeg % 2 !== 0) return null;
            k = totalDeg / 2;
            for (const t of poly) {
                if (monoTotalDeg(t) !== totalDeg) return null;
                const d1 = t.vars[v1] || 0;
                const d2 = t.vars[v2] || 0;
                if (d1 === 2 * k && d2 === 0) a = t.coeff.n;
                else if (d1 === k && d2 === k) b = t.coeff.n;
                else if (d1 === 0 && d2 === 2 * k) c = t.coeff.n;
                else return null;
            }
            mode = 'homogeneous';
        } else {
            return null;
        }

        if (a <= 0 || c === 0) return null;
        if (b === 0 && poly.length === 2) return null; // Binomial handled by diff_squares/cubes unless irrational fallback needed

        const D = b * b - 4 * a * c;
        const makeVarPoly = (coeff1, coeff2) => {
            const terms = [];
            if (coeff1 !== 0) terms.push({ coeff: ratMake(coeff1, 1), vars: { [v1]: k } });
            if (coeff2 !== 0) terms.push({ coeff: ratMake(coeff2, 1), vars: mode === 'homogeneous' ? { [v2]: k } : {} });
            return polyNormalize(terms);
        };

        return { mode, v1, v2, k, a, b, c, D, makeVarPoly };
    }

    /** Try 4-term pairwise grouping factorization. */
    function tryGrouping4Terms(poly) {
        if (!poly || poly.length !== 4) return null;
        const pairs = [
            [[poly[0], poly[1]], [poly[2], poly[3]]],
            [[poly[0], poly[2]], [poly[1], poly[3]]],
            [[poly[0], poly[3]], [poly[1], poly[2]]]
        ];

        for (const [g1Terms, g2Terms] of pairs) {
            const p1 = polyNormalize(g1Terms);
            const p2 = polyNormalize(g2Terms);
            const c1 = extractPolyContent(p1, p1[0].coeff.n < 0);
            const c2 = extractPolyContent(p2, p2[0].coeff.n < 0);
            if (!c1 || !c2) continue;

            // Check both same sign quotient and negated quotient
            let matchQuot = null;
            let cf2Term = c2.factorTerm;
            if (polyEquals(c1.quotient, c2.quotient)) {
                matchQuot = c1.quotient;
            } else {
                const negQ2 = polyNormalize(c2.quotient.map(t => ({ coeff: ratNeg(t.coeff), vars: t.vars })));
                if (polyEquals(c1.quotient, negQ2)) {
                    matchQuot = c1.quotient;
                    cf2Term = { coeff: ratNeg(c2.factorTerm.coeff), vars: c2.factorTerm.vars };
                }
            }

            if (matchQuot && matchQuot.length >= 2) {
                const outerPoly = polyNormalize([c1.factorTerm, cf2Term]);
                if (outerPoly.length >= 2) {
                    return {
                        g1: p1,
                        g2: p2,
                        cf1: [c1.factorTerm],
                        cf2: [cf2Term],
                        commonBinomial: matchQuot,
                        otherFactor: outerPoly
                    };
                }
            }
        }
        return null;
    }

    /** Core recursive polynomial factorizer building step traces & raw factor list. */
    function factorPolyNode(poly, ctx) {
        if (!poly || poly.length === 0) return [];
        if (poly.length === 1) {
            return [{ type: 'poly', poly, power: 1 }];
        }

        // Check binomial identities first when signs allow clean presentation (e.g. 9 - x² vs -x² + 9)
        if (poly.length === 2) {
            const wrapPowBase = s => (/^[a-zA-Z0-9αβγθΔλφω]+$/.test(s) ? s : `(${s})`);
            const sq = checkRationalDiffSquares(poly[0], poly[1]);
            if (sq) {
                const beforeStr = `${monoFormat(sq.pos)} − ${monoFormat({ coeff: ratAbs(sq.neg.coeff), vars: sq.neg.vars })}`;
                const afterStr = `(${polyFormatFactor(sq.f1)})(${polyFormatFactor(sq.f2)})`;
                const aBase = polyFormat(sq.A);
                const bBase = polyFormat(sq.B);
                ctx.methodsUsed.add('diff_squares');
                ctx.trace.push({
                    stage: 'diff_squares',
                    before: beforeStr,
                    after: afterStr,
                    aTerm: aBase,
                    bTerm: bBase,
                    formula: `${beforeStr} = ${wrapPowBase(aBase)}² − ${wrapPowBase(bBase)}² = ${afterStr}`
                });
                return [
                    ...factorPolyNode(sq.f1, ctx),
                    ...factorPolyNode(sq.f2, ctx)
                ];
            }

            const cb = checkRationalCubes(poly[0], poly[1]);
            if (cb) {
                ctx.methodsUsed.add(cb.kind);
                const linStr = polyFormatFactor(cb.linear);
                const quadStr = polyFormat(cb.quad);
                const aStr = polyFormat(cb.A);
                const bStr = polyFormat(cb.B);
                const exprNorm = polyFormatFactor(poly);
                ctx.trace.push({
                    stage: cb.kind,
                    before: exprNorm,
                    after: `(${linStr})(${quadStr})`,
                    aTerm: aStr,
                    bTerm: bStr,
                    formula: cb.kind === 'sum_cubes'
                        ? `${wrapPowBase(aStr)}³ + ${wrapPowBase(bStr)}³ = (${linStr})(${quadStr})`
                        : `${wrapPowBase(aStr)}³ − ${wrapPowBase(bStr)}³ = (${linStr})(${quadStr})`
                });
                return [
                    ...factorPolyNode(cb.linear, ctx),
                    { type: 'poly', poly: cb.quad, power: 1 }
                ];
            }
        }

        // Quadratic analysis (trinomials & homogeneous quadratics)
        const q = analyzeQuadraticForm(poly);
        if (q) {
            ctx.discriminant = q.D;
            ctx.quadraticInfo = { a: q.a, b: q.b, c: q.c, D: q.D, variable: q.v1, k: q.k, mode: q.mode };

            if (q.D === 0) {
                const sa = Math.round(Math.sqrt(q.a));
                const sc = Math.round(Math.sqrt(Math.abs(q.c)));
                if (sa * sa === q.a && sc * sc === Math.abs(q.c)) {
                    const signedC = q.b >= 0 ? sc : -sc;
                    const base = q.makeVarPoly(sa, signedC);
                    const baseStr = polyFormat(base);
                    ctx.methodsUsed.add('perfect_square');
                    ctx.trace.push({
                        stage: 'perfect_square',
                        before: polyFormat(poly),
                        after: `(${baseStr})²`,
                        a: q.a, b: q.b, c: q.c, D: 0,
                        root: ratMake(-q.b, 2 * q.a),
                        sign: q.b >= 0 ? '+' : '−',
                        aTerm: polyFormat(q.makeVarPoly(sa, 0)),
                        bTerm: polyFormat(q.makeVarPoly(0, sc)),
                        formula: `${polyFormat(poly)} = (${baseStr})²`
                    });
                    const subFactors = factorPolyNode(base, ctx);
                    return [...subFactors, ...subFactors];
                }
            } else if (q.D > 0) {
                const s = Math.round(Math.sqrt(q.D));
                if (s * s === q.D) {
                    const r1 = ratMake(-q.b - s, 2 * q.a);
                    const r2 = ratMake(-q.b + s, 2 * q.a);
                    // Primitive linear factors: (q1*x - p1)(q2*x - p2)
                    const f1 = q.makeVarPoly(r1.d, -r1.n);
                    const f2 = q.makeVarPoly(r2.d, -r2.n);
                    const mSplit = -(q.a * r1.n) / r1.d;
                    const nSplit = -(q.a * r2.n) / r2.d;

                    ctx.roots = q.mode === 'univariate' && q.k === 1 ? [r1, r2] : null;
                    ctx.methodsUsed.add('quadratic');
                    ctx.trace.push({
                        stage: 'quadratic',
                        mode: q.mode,
                        before: polyFormat(poly),
                        after: `(${polyFormat(f1)})(${polyFormat(f2)})`,
                        a: q.a, b: q.b, c: q.c, D: q.D, sqrtD: s,
                        r1, r2, mSplit, nSplit,
                        v1: q.v1,
                        v2: q.v2,
                        k: q.k,
                        f1Str: polyFormat(f1),
                        f2Str: polyFormat(f2),
                        formula: `${polyFormat(poly)} = (${polyFormat(f1)})(${polyFormat(f2)})`
                    });
                    return [
                        ...factorPolyNode(f1, ctx),
                        ...factorPolyNode(f2, ctx)
                    ];
                } else if (ctx.allowIrrational && q.mode === 'univariate' && q.k === 1) {
                    const irr = formatIrrationalRootParts(q.a, q.b, q.D, q.v1);
                    ctx.overRationals = false;
                    ctx.methodsUsed.add('quadratic_irrational');
                    ctx.roots = [irr.r1Display, irr.r2Display];
                    if (q.a !== 1) ctx.scalarExtra = ratMul(ctx.scalarExtra, ratMake(q.a, 1));
                    const leadStr = q.a === 1 ? '' : String(q.a);
                    ctx.trace.push({
                        stage: 'quadratic_irrational',
                        before: polyFormat(poly),
                        after: `${leadStr}${irr.f1Display}${irr.f2Display}`,
                        a: q.a, b: q.b, c: q.c, D: q.D, v1: q.v1,
                        irr,
                        formula: `${polyFormat(poly)} = ${leadStr}${irr.f1Display}${irr.f2Display}`
                    });
                    return [
                        { type: 'raw', display: irr.f1Display, ascii: irr.f1Ascii, power: 1 },
                        { type: 'raw', display: irr.f2Display, ascii: irr.f2Ascii, power: 1 }
                    ];
                }
            } else {
                // D < 0: irreducible over ℝ
                ctx.irreducibleQuadratic = true;
            }
        }

        // Irrational difference of squares fallback for x² - k (e.g. x² - 5) over ℝ
        if (poly.length === 2 && ctx.allowIrrational) {
            const vars = polyVarsList(poly);
            if (vars.length === 1) {
                const v = vars[0];
                const d0 = monoTotalDeg(poly[0]);
                const d1 = monoTotalDeg(poly[1]);
                if ((d0 === 2 && d1 === 0) || (d0 === 0 && d1 === 2)) {
                    const leadTerm = d0 === 2 ? poly[0] : poly[1];
                    const constTerm = d0 === 0 ? poly[0] : poly[1];
                    const a = leadTerm.coeff.n;
                    const c = constTerm.coeff.n;
                    if (leadTerm.coeff.d === 1 && constTerm.coeff.d === 1 && a > 0 && c < 0) {
                        const D = -4 * a * c;
                        const irr = formatIrrationalRootParts(a, 0, D, v);
                        ctx.overRationals = false;
                        ctx.discriminant = D;
                        ctx.methodsUsed.add('diff_squares_irrational');
                        if (a !== 1) ctx.scalarExtra = ratMul(ctx.scalarExtra, ratMake(a, 1));
                        const leadStr = a === 1 ? '' : String(a);
                        ctx.trace.push({
                            stage: 'diff_squares_irrational',
                            before: polyFormat(poly),
                            after: `${leadStr}${irr.f1Display}${irr.f2Display}`,
                            a, c, v1: v, irr,
                            formula: `${polyFormat(poly)} = ${leadStr}${irr.f1Display}${irr.f2Display}`
                        });
                        return [
                            { type: 'raw', display: irr.f1Display, ascii: irr.f1Ascii, power: 1 },
                            { type: 'raw', display: irr.f2Display, ascii: irr.f2Ascii, power: 1 }
                        ];
                    }
                }
            }
        }

        // 4-term grouping factorization
        if (poly.length === 4) {
            const grp = tryGrouping4Terms(poly);
            if (grp) {
                ctx.methodsUsed.add('grouping');
                const groupedStr = `${polyFormat(grp.cf1)}(${polyFormat(grp.commonBinomial)}) ${grp.cf2[0].coeff.n < 0 ? '−' : '+'} ${monoFormat(grp.cf2[0])}(${polyFormat(grp.commonBinomial)})`;
                ctx.trace.push({
                    stage: 'grouping',
                    before: polyFormat(poly),
                    grouped: groupedStr,
                    after: `(${polyFormat(grp.otherFactor)})(${polyFormat(grp.commonBinomial)})`,
                    formula: `${polyFormat(poly)} = ${groupedStr} = (${polyFormat(grp.otherFactor)})(${polyFormat(grp.commonBinomial)})`
                });
                return [
                    ...factorPolyNode(grp.otherFactor, ctx),
                    ...factorPolyNode(grp.commonBinomial, ctx)
                ];
            }
        }

        return [{ type: 'poly', poly, power: 1 }];
    }

    /** Format binomial factor nicely: order "-a + b" as "b − a". */
    function polyFormatFactor(poly, opts = {}) {
        if (poly && poly.length === 2 && poly[0].coeff.n < 0 && poly[1].coeff.n > 0) {
            return polyFormat([poly[1], poly[0]], opts);
        }
        return polyFormat(poly, opts);
    }

    /** Combine scalar/monomial prefix + grouped factor powers into human & ASCII strings. */
    function assembleFactoredExpression(prefixTerm, factorNodes, unwrapSingle = false) {
        const hasPrefixCoeff = !ratIsOne(prefixTerm.coeff);
        const hasPrefixVars = Object.keys(prefixTerm.vars).length > 0;
        const isNegOnePrefix = prefixTerm.coeff.n === -1 && prefixTerm.coeff.d === 1 && !hasPrefixVars;

        // Group identical factors while preserving order of appearance
        const grouped = [];
        for (const node of factorNodes) {
            const innerDisp = node.type === 'raw' ? null : polyFormatFactor(node.poly);
            const innerAsc = node.type === 'raw' ? null : polyFormatFactor(node.poly, { ascii: true });
            const disp = node.type === 'raw' ? node.display : `(${innerDisp})`;
            const asc = node.type === 'raw' ? node.ascii : `(${innerAsc})`;
            const existing = grouped.find(g => g.ascii === asc);
            if (existing) existing.power += node.power;
            else grouped.push({ display: disp, ascii: asc, innerDisp, innerAsc, power: node.power, raw: node });
        }

        let prefixDisp = '';
        let prefixAscii = '';
        if (hasPrefixVars || (hasPrefixCoeff && !isNegOnePrefix)) {
            const negSign = prefixTerm.coeff.n < 0;
            const coreDisp = monoFormat({ coeff: ratAbs(prefixTerm.coeff), vars: prefixTerm.vars });
            const coreAsc = monoFormat({ coeff: ratAbs(prefixTerm.coeff), vars: prefixTerm.vars }, { ascii: true });
            const needsFractionParens = !hasPrefixVars && prefixTerm.coeff.d > 1 && grouped.length > 0;
            prefixDisp = needsFractionParens
                ? `${negSign ? '−' : ''}(${coreDisp})`
                : `${negSign ? '−' : ''}${coreDisp}`;
            prefixAscii = needsFractionParens
                ? `${negSign ? '-' : ''}(${coreAsc})`
                : `${negSign ? '-' : ''}${coreAsc}`;
        } else if (isNegOnePrefix) {
            prefixDisp = '−';
            prefixAscii = '-';
        }

        const factorList = [];
        const dispParts = [];
        const ascParts = [];
        if (prefixDisp) factorList.push(prefixDisp === '−' ? '−1' : prefixDisp);

        for (const g of grouped) {
            if (g.power > 1) {
                dispParts.push(`${g.display}${toSuperscriptNum(g.power)}`);
                ascParts.push(`${g.ascii}^${g.power}`);
                factorList.push(`${g.display}${toSuperscriptNum(g.power)}`);
            } else {
                dispParts.push(g.display);
                ascParts.push(g.ascii);
                factorList.push(g.display);
            }
        }

        // Handle monomial-only result (0 parenthesized factors)
        if (dispParts.length === 0) {
            const monoDisp = prefixDisp === '−' ? '−1' : (prefixDisp || '1');
            const monoAsc = prefixAscii === '-' ? '-1' : (prefixAscii || '1');
            return { factored: monoDisp, factoredAscii: monoAsc, factors: [monoDisp] };
        }

        // Unwrap single factor outer parentheses when irreducible (no prefix and power === 1)
        if (unwrapSingle && !prefixDisp && grouped.length === 1 && grouped[0].power === 1 && grouped[0].innerDisp) {
            return {
                factored: grouped[0].innerDisp,
                factoredAscii: grouped[0].innerAsc,
                factors: [grouped[0].innerDisp]
            };
        }

        const factored = `${prefixDisp}${dispParts.join('')}`;
        const ascJoin = ascParts.join('*');
        const factoredAscii = prefixAscii
            ? (prefixAscii === '-' ? `-${ascJoin}` : `${prefixAscii}*${ascJoin}`)
            : ascJoin;

        return { factored, factoredAscii, factors: factorList };
    }

    /**
     * Factor a variable-free integer constant (|n| >= 2) into prime powers (e.g. 10000 -> 2⁴ × 5⁴).
     */
    function factorIntegerConstant(intVal, parsedRaw, normalized, normalizedAscii, lang) {
        const absVal = Math.abs(intVal);
        if (absVal < 2 || !Number.isSafeInteger(absVal)) return null;

        const pf = primeFactorize(absVal);
        if (!pf.length) return null;

        if (pf.length === 1 && pf[0].power === 1) {
            return {
                ok: true,
                input: parsedRaw,
                normalized,
                normalizedAscii,
                variables: [],
                variable: null,
                degree: 0,
                method: 'irreducible',
                methodsUsed: [],
                commonFactor: null,
                factored: normalized,
                factoredAscii: normalizedAscii,
                factors: [normalized],
                primeFactors: pf,
                isPrime: true,
                irreducible: true,
                overRationals: true,
                discriminant: null,
                roots: null,
                trace: [{
                    stage: 'prime_check',
                    value: intVal,
                    absValue: absVal,
                    isPrime: true
                }]
            };
        }

        const dispTerms = pf.map(f => f.power > 1 ? `${f.prime}${toSuperscriptNum(f.power)}` : String(f.prime));
        const ascTerms = pf.map(f => f.power > 1 ? `${f.prime}^${f.power}` : String(f.prime));
        const groupedDisp = dispTerms.join(' × ');
        const groupedAsc = ascTerms.join(' * ');
        const isNeg = intVal < 0;
        const factored = isNeg ? `−1 × ${groupedDisp}` : groupedDisp;
        const factoredAscii = isNeg ? `-1 * ${groupedAsc}` : groupedAsc;
        const factors = isNeg ? ['−1', ...dispTerms] : dispTerms;

        const divisionSteps = [];
        let cur = absVal;
        for (const f of pf) {
            for (let k = 0; k < f.power; k++) {
                const next = Math.trunc(cur / f.prime);
                divisionSteps.push({ dividend: cur, divisor: f.prime, quotient: next });
                cur = next;
            }
        }

        const primeFallback = lang === 'en' ? 'Prime factorization' : 'Sadə vuruqlara ayırma';
        const primeLabel = (typeof window !== 'undefined' && window.I18n && typeof window.I18n.t === 'function')
            ? window.I18n.t('algFactorMethodPrime', primeFallback)
            : primeFallback;

        return {
            ok: true,
            input: parsedRaw,
            normalized,
            normalizedAscii,
            variables: [],
            variable: null,
            degree: 0,
            method: 'prime_factorization',
            methodsUsed: [primeLabel],
            commonFactor: null,
            factored,
            factoredAscii,
            factors,
            primeFactors: pf,
            isPrime: false,
            irreducible: false,
            overRationals: true,
            discriminant: null,
            roots: null,
            trace: [{
                stage: 'prime_factorization',
                value: intVal,
                absValue: absVal,
                factors: pf,
                divisionSteps,
                expandedProduct: divisionSteps.length <= 16 ? divisionSteps.map(s => String(s.divisor)).join(' × ') : null,
                groupedProduct: groupedDisp,
                hasRepeatedPower: pf.some(f => f.power > 1),
                formula: `${normalized} = ${factored}`
            }]
        };
    }

    /**
     * Factor a polynomial expression or quadratic { a, b, c } into irreducible factors
     * using common factor extraction, algebraic identities (a² - b², a³ ± b³),
     * quadratic trinomial factorization (ax² + bx + c), and grouping.
     */
    function factorPolynomial(input, options = {}) {
        const allowIrrational = options.allowIrrational !== false;
        const activeLang = (options && (options.lang === 'en' || options.lang === 'az'))
            ? options.lang
            : getActiveLang();
        let parsed;
        try {
            if (input && typeof input === 'object' && !Array.isArray(input) && input.expr === undefined) {
                const v = (input.variable && /^[a-zA-Z]$/.test(String(input.variable).trim())) ? String(input.variable).trim() : 'x';
                const a = Number(input.a ?? 0);
                const b = Number(input.b ?? 0);
                const c = Number(input.c ?? 0);
                if (![a, b, c].every(n => Number.isFinite(n))) {
                    return { ok: false, error: ERRORS.INVALID_SYNTAX };
                }
                const terms = [];
                if (a !== 0) terms.push({ coeff: ratMake(a, 1), vars: { [v]: 2 } });
                if (b !== 0) terms.push({ coeff: ratMake(b, 1), vars: { [v]: 1 } });
                if (c !== 0) terms.push({ coeff: ratMake(c, 1), vars: {} });
                const poly = polyNormalize(terms);
                parsed = { poly, startsNegative: a < 0, raw: polyFormat(poly) };
            } else {
                const exprStr = (input && typeof input === 'object') ? input.expr : input;
                parsed = parsePolynomial(exprStr);
            }
        } catch (err) {
            return {
                ok: false,
                input: String(input ?? ''),
                error: err.message || ERRORS.INVALID_SYNTAX
            };
        }

        const poly = parsed.poly;
        if (poly.length === 0) {
            return {
                ok: true,
                input: parsed.raw,
                normalized: '0',
                variables: [],
                variable: null,
                degree: 0,
                method: 'constant',
                methodsUsed: [],
                commonFactor: null,
                factored: '0',
                factoredAscii: '0',
                factors: ['0'],
                irreducible: true,
                overRationals: true,
                discriminant: null,
                roots: null,
                trace: []
            };
        }

        const vars = polyVarsList(poly);
        const totalDeg = Math.max(...poly.map(monoTotalDeg));
        const normalized = polyFormat(poly);
        const normalizedAscii = polyFormat(poly, { ascii: true });

        if (poly.length === 1) {
            if (vars.length === 0 && poly[0].coeff.d === 1) {
                const intFactored = factorIntegerConstant(poly[0].coeff.n, parsed.raw, normalized, normalizedAscii, activeLang);
                if (intFactored) return intFactored;
            }
            return {
                ok: true,
                input: parsed.raw,
                normalized,
                normalizedAscii,
                variables: vars,
                variable: vars[0] || null,
                degree: totalDeg,
                method: totalDeg === 0 ? 'constant' : 'monomial',
                methodsUsed: [],
                commonFactor: null,
                factored: normalized,
                factoredAscii: normalizedAscii,
                factors: [normalized],
                irreducible: true,
                overRationals: true,
                discriminant: null,
                roots: null,
                trace: []
            };
        }

        const ctx = {
            allowIrrational,
            overRationals: true,
            methodsUsed: new Set(),
            trace: [],
            discriminant: null,
            roots: null,
            quadraticInfo: null,
            scalarExtra: { n: 1, d: 1 },
            irreducibleQuadratic: false
        };

        // Stage 1: Common factor extraction
        const content = extractPolyContent(poly, parsed.startsNegative);
        let workingPoly = poly;
        let prefixTerm = { coeff: { n: 1, d: 1 }, vars: {} };
        let commonFactorStr = null;

        if (content && !content.isTrivial) {
            prefixTerm = content.factorTerm;
            workingPoly = content.quotient;
            const cfDisp = (prefixTerm.coeff.n === -1 && prefixTerm.coeff.d === 1 && Object.keys(prefixTerm.vars).length === 0)
                ? '−1'
                : (prefixTerm.coeff.n < 0
                    ? `−${monoFormat({ coeff: ratAbs(prefixTerm.coeff), vars: prefixTerm.vars })}`
                    : monoFormat(prefixTerm));
            commonFactorStr = cfDisp;
            ctx.methodsUsed.add('common_factor');
            ctx.trace.push({
                stage: 'common_factor',
                before: normalized,
                commonFactor: cfDisp,
                quotient: polyFormat(workingPoly),
                after: `${cfDisp === '−1' ? '−' : cfDisp}(${polyFormat(workingPoly)})`,
                formula: `${normalized} = ${cfDisp === '−1' ? '−' : cfDisp}(${polyFormat(workingPoly)})`
            });
        }

        // Stage 2: Identities, quadratic, grouping (recursive)
        const factorsList = factorPolyNode(workingPoly, ctx);
        const totalPrefix = {
            coeff: ratMul(prefixTerm.coeff, ctx.scalarExtra),
            vars: prefixTerm.vars
        };

        const usedList = Array.from(ctx.methodsUsed);
        const didSplitIntoMultiple = factorsList.length > 1 || (factorsList[0] && factorsList[0].power > 1);
        const didExtractCommon = usedList.includes('common_factor');
        const isIrreducible = !didSplitIntoMultiple && !didExtractCommon;

        const assembled = assembleFactoredExpression(totalPrefix, factorsList, isIrreducible);

        let primaryMethod = 'irreducible';
        if (usedList.length === 1) primaryMethod = usedList[0];
        else if (usedList.length > 1) primaryMethod = usedList.filter(m => m !== 'common_factor')[0] || 'composite';

        return {
            ok: true,
            input: parsed.raw,
            normalized,
            normalizedAscii,
            variables: vars,
            variable: vars[0] || null,
            degree: totalDeg,
            method: primaryMethod,
            methodsUsed: usedList,
            commonFactor: commonFactorStr,
            factored: assembled.factored,
            factoredAscii: assembled.factoredAscii,
            factors: assembled.factors,
            irreducible: isIrreducible,
            irreducibleRemainder: ctx.irreducibleQuadratic,
            overRationals: ctx.overRationals,
            discriminant: ctx.discriminant,
            roots: ctx.roots,
            quadraticInfo: ctx.quadraticInfo,
            trace: ctx.trace
        };
    }

    /** Convenience wrapper for quadratic trinomial ax² + bx + c factorization. */
    function factorQuadratic(a, b, c, variableOrOptions = 'x') {
        const opts = (typeof variableOrOptions === 'object' && variableOrOptions !== null)
            ? variableOrOptions
            : { variable: variableOrOptions || 'x' };
        return factorPolynomial({ a, b, c, variable: opts.variable || 'x' }, opts);
    }

    // =========================================================
    // 7H. SCIENTIFIC UNIT CONVERTER (v3.6.0)
    // =========================================================

    /**
     * Precision helper for scientific units spanning 1e-24 .. 1e24 without
     * clamping valid small physical quantities (such as 1 eV = 1.602176634e-19 J) to 0.
     */
    function cleanUnitPrecision(num, sigDigits = 12) {
        if (typeof num !== 'number' || !isFinite(num)) return num;
        if (num === 0 || Object.is(num, -0)) return 0;
        if (Math.abs(num) >= 1e-9 && Math.abs(num) <= 1e12) {
            const nearest = Math.round(num);
            if (Math.abs(num - nearest) < 1e-10 * Math.max(1, Math.abs(nearest))) {
                return nearest === 0 ? 0 : nearest;
            }
        }
        const cleaned = parseFloat(num.toPrecision(sigDigits));
        return Object.is(cleaned, -0) ? 0 : cleaned;
    }

    /** Format numeric conversion result with clean decimal or Unicode scientific notation. */
    function formatUnitValue(num, sigDigits = 10) {
        if (typeof num !== 'number' || !isFinite(num)) return String(num);
        const val = cleanUnitPrecision(num, sigDigits);
        if (val === 0) return '0';
        const abs = Math.abs(val);
        if (abs >= 1e-6 && abs < 1e12) {
            return String(val);
        }
        const expStr = val.toExponential(sigDigits - 1);
        const m = expStr.match(/^(-?\d+(?:\.\d+)?)e([+-]?\d+)$/i);
        if (!m) return expStr;
        const mantissa = m[1].replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
        const exp = parseInt(m[2], 10);
        return `${mantissa} × 10${toSuperscriptNum(exp)}`;
    }

    const UNIT_CATEGORIES = {
        angle: {
            id: 'angle',
            az: 'Bucaq',
            en: 'Angle',
            baseUnit: 'DEG',
            units: {
                DEG: { id: 'DEG', symbol: '°', az: 'Dərəcə (DEG)', en: 'Degree (DEG)', toBase: 1, aliases: ['deg', 'degree', 'degrees', 'dərəcə', '°'] },
                RAD: { id: 'RAD', symbol: 'rad', az: 'Radian (RAD)', en: 'Radian (RAD)', toBase: 180 / Math.PI, aliases: ['rad', 'radian', 'radians'] },
                GRAD: { id: 'GRAD', symbol: 'grad', az: 'Qrad (GRAD)', en: 'Gradian (GRAD)', toBase: 0.9, aliases: ['grad', 'gon', 'gradian', 'gradians', 'qrad'] },
                DMS: { id: 'DMS', symbol: '° ′ ″', az: 'Dər / Dəq / San (DMS)', en: 'Deg Min Sec (DMS)', toBase: 1, isDms: true, aliases: ['dms', '°′″'] }
            }
        },
        length: {
            id: 'length',
            az: 'Uzunluq',
            en: 'Length',
            baseUnit: 'm',
            units: {
                nm: { id: 'nm', symbol: 'nm', az: 'Nanometr', en: 'Nanometer', toBase: 1e-9, aliases: ['nanometer', 'nanometre', 'nanometr'] },
                um: { id: 'um', symbol: 'µm', az: 'Mikrometr', en: 'Micrometer', toBase: 1e-6, aliases: ['µm', 'μm', 'micron', 'mikrometr', 'micrometer'] },
                mm: { id: 'mm', symbol: 'mm', az: 'Millimetr', en: 'Millimeter', toBase: 0.001, aliases: ['millimeter', 'millimetr'] },
                cm: { id: 'cm', symbol: 'cm', az: 'Santimetr', en: 'Centimeter', toBase: 0.01, aliases: ['sm', 'centimeter', 'santimetr'] },
                dm: { id: 'dm', symbol: 'dm', az: 'Desimetr', en: 'Decimeter', toBase: 0.1, aliases: ['decimeter', 'desimetr'] },
                m: { id: 'm', symbol: 'm', az: 'Metr', en: 'Meter', toBase: 1, aliases: ['meter', 'metre', 'metr'] },
                km: { id: 'km', symbol: 'km', az: 'Kilometr', en: 'Kilometer', toBase: 1000, aliases: ['kilometer', 'kilometre', 'kilometr'] },
                in: { id: 'in', symbol: 'in', az: 'Düym', en: 'Inch', toBase: 0.0254, aliases: ['inch', 'inches', 'düym', '"'] },
                ft: { id: 'ft', symbol: 'ft', az: 'Fut', en: 'Foot', toBase: 0.3048, aliases: ['foot', 'feet', 'fut'] },
                yd: { id: 'yd', symbol: 'yd', az: 'Yard', en: 'Yard', toBase: 0.9144, aliases: ['yard', 'yards'] },
                mi: { id: 'mi', symbol: 'mi', az: 'Mil', en: 'Mile', toBase: 1609.344, aliases: ['mile', 'miles', 'mil'] },
                nmi: { id: 'nmi', symbol: 'nmi', az: 'Dəniz mili', en: 'Nautical mile', toBase: 1852, aliases: ['nautical', 'nmi'] }
            }
        },
        area: {
            id: 'area',
            az: 'Sahə',
            en: 'Area',
            baseUnit: 'm2',
            units: {
                mm2: { id: 'mm2', symbol: 'mm²', az: 'Kvadrat millimetr', en: 'Square millimeter', toBase: 1e-6, aliases: ['mm²', 'mm^2'] },
                cm2: { id: 'cm2', symbol: 'cm²', az: 'Kvadrat santimetr', en: 'Square centimeter', toBase: 1e-4, aliases: ['cm²', 'cm^2', 'sm2', 'sm²'] },
                dm2: { id: 'dm2', symbol: 'dm²', az: 'Kvadrat desimetr', en: 'Square decimeter', toBase: 0.01, aliases: ['dm²', 'dm^2'] },
                m2: { id: 'm2', symbol: 'm²', az: 'Kvadrat metr', en: 'Square meter', toBase: 1, aliases: ['m²', 'm^2', 'sqm'] },
                a: { id: 'a', symbol: 'a', az: 'Ar (sot)', en: 'Are', toBase: 100, aliases: ['are', 'ar', 'sot'] },
                ha: { id: 'ha', symbol: 'ha', az: 'Hektar', en: 'Hectare', toBase: 10000, aliases: ['hectare', 'hektar'] },
                km2: { id: 'km2', symbol: 'km²', az: 'Kvadrat kilometr', en: 'Square kilometer', toBase: 1e6, aliases: ['km²', 'km^2'] },
                in2: { id: 'in2', symbol: 'in²', az: 'Kvadrat düym', en: 'Square inch', toBase: 0.00064516, aliases: ['in²', 'in^2', 'sqin'] },
                ft2: { id: 'ft2', symbol: 'ft²', az: 'Kvadrat fut', en: 'Square foot', toBase: 0.09290304, aliases: ['ft²', 'ft^2', 'sqft'] },
                yd2: { id: 'yd2', symbol: 'yd²', az: 'Kvadrat yard', en: 'Square yard', toBase: 0.83612736, aliases: ['yd²', 'yd^2', 'sqyd'] },
                ac: { id: 'ac', symbol: 'ac', az: 'Akr', en: 'Acre', toBase: 4046.8564224, aliases: ['acre', 'acres', 'akr'] },
                mi2: { id: 'mi2', symbol: 'mi²', az: 'Kvadrat mil', en: 'Square mile', toBase: 2589988.110336, aliases: ['mi²', 'mi^2', 'sqmi'] }
            }
        },
        volume: {
            id: 'volume',
            az: 'Həcm',
            en: 'Volume',
            baseUnit: 'm3',
            units: {
                mm3: { id: 'mm3', symbol: 'mm³', az: 'Kub millimetr', en: 'Cubic millimeter', toBase: 1e-9, aliases: ['mm³', 'mm^3'] },
                cm3: { id: 'cm3', symbol: 'cm³', az: 'Kub santimetr', en: 'Cubic centimeter', toBase: 1e-6, aliases: ['cm³', 'cm^3', 'sm3', 'sm³', 'cc'] },
                ml: { id: 'ml', symbol: 'mL', az: 'Millilitr', en: 'Milliliter', toBase: 1e-6, aliases: ['milliliter', 'millilitr'] },
                l: { id: 'l', symbol: 'L', az: 'Litr', en: 'Liter', toBase: 0.001, aliases: ['liter', 'litre', 'litr'] },
                m3: { id: 'm3', symbol: 'm³', az: 'Kub metr', en: 'Cubic meter', toBase: 1, aliases: ['m³', 'm^3'] },
                km3: { id: 'km3', symbol: 'km³', az: 'Kub kilometr', en: 'Cubic kilometer', toBase: 1e9, aliases: ['km³', 'km^3'] },
                in3: { id: 'in3', symbol: 'in³', az: 'Kub düym', en: 'Cubic inch', toBase: 1.6387064e-5, aliases: ['in³', 'in^3'] },
                ft3: { id: 'ft3', symbol: 'ft³', az: 'Kub fut', en: 'Cubic foot', toBase: 0.028316846592, aliases: ['ft³', 'ft^3'] },
                fl_oz: { id: 'fl_oz', symbol: 'fl oz', az: 'Maye unsiyası (ABŞ)', en: 'Fluid ounce (US)', toBase: 0.003785411784 / 128, aliases: ['floz', 'fl oz', 'fl.oz'] },
                gal: { id: 'gal', symbol: 'gal', az: 'Qallon (ABŞ)', en: 'Gallon (US)', toBase: 0.003785411784, aliases: ['gallon', 'qallon', 'gal_us'] },
                bbl: { id: 'bbl', symbol: 'bbl', az: 'Barel (neft)', en: 'Barrel (oil)', toBase: 0.158987294928, aliases: ['barrel', 'barel'] }
            }
        },
        mass: {
            id: 'mass',
            az: 'Kütlə',
            en: 'Mass',
            baseUnit: 'kg',
            units: {
                ug: { id: 'ug', symbol: 'µg', az: 'Mikroqram', en: 'Microgram', toBase: 1e-9, aliases: ['µg', 'μg', 'mcg', 'mikroqram', 'microgram'] },
                mg: { id: 'mg', symbol: 'mg', az: 'Milliqram', en: 'Milligram', toBase: 1e-6, aliases: ['milligram', 'milliqram', 'mq'] },
                ct: { id: 'ct', symbol: 'ct', az: 'Karat', en: 'Carat', toBase: 0.0002, aliases: ['carat', 'karat'] },
                g: { id: 'g', symbol: 'g', az: 'Qram', en: 'Gram', toBase: 0.001, aliases: ['gram', 'qram', 'q', 'qr'] },
                kg: { id: 'kg', symbol: 'kg', az: 'Kiloqram', en: 'Kilogram', toBase: 1, aliases: ['kilogram', 'kiloqram', 'kq'] },
                centner: { id: 'centner', symbol: 'sent', az: 'Sentner', en: 'Quintal (Centner)', toBase: 100, aliases: ['sent', 'sentner', 'quintal', 'cwt_metric'] },
                t: { id: 't', symbol: 't', az: 'Ton', en: 'Metric Tonne', toBase: 1000, aliases: ['ton', 'tonne', 'tonna'] },
                oz: { id: 'oz', symbol: 'oz', az: 'Unsiya', en: 'Ounce', toBase: 0.028349523125, aliases: ['ounce', 'unsiya'] },
                lb: { id: 'lb', symbol: 'lb', az: 'Funt', en: 'Pound', toBase: 0.45359237, aliases: ['lbs', 'pound', 'funt'] }
            }
        },
        speed: {
            id: 'speed',
            az: 'Sürət',
            en: 'Speed',
            baseUnit: 'mps',
            units: {
                mps: { id: 'mps', symbol: 'm/s', az: 'Metr/saniyə', en: 'Meter/second', toBase: 1, aliases: ['m/s', 'ms', 'm/san'] },
                kmh: { id: 'kmh', symbol: 'km/h', az: 'Kilometr/saat', en: 'Kilometer/hour', toBase: 1000 / 3600, aliases: ['km/h', 'kmph', 'km/saat', 'kph'] },
                mph: { id: 'mph', symbol: 'mph', az: 'Mil/saat', en: 'Mile/hour', toBase: 0.44704, aliases: ['mi/h', 'mil/saat'] },
                fps: { id: 'fps', symbol: 'ft/s', az: 'Fut/saniyə', en: 'Foot/second', toBase: 0.3048, aliases: ['ft/s'] },
                kn: { id: 'kn', symbol: 'kn', az: 'Uzel (düyün)', en: 'Knot', toBase: 1852 / 3600, aliases: ['knot', 'knots', 'uzel', 'düyün'] },
                mach: { id: 'mach', symbol: 'Ma', az: 'Max ədədi (dəniz səv.)', en: 'Mach (sea level)', toBase: 340.29, aliases: ['ma', 'max'] },
                c: { id: 'c', symbol: 'c', az: 'İşıq sürəti', en: 'Speed of light', toBase: 299792458, aliases: ['light'] }
            }
        },
        energy: {
            id: 'energy',
            az: 'Enerji',
            en: 'Energy',
            baseUnit: 'J',
            units: {
                J: { id: 'J', symbol: 'J', az: 'Coul', en: 'Joule', toBase: 1, aliases: ['j', 'joule', 'coul'] },
                kJ: { id: 'kJ', symbol: 'kJ', az: 'Kilocoul', en: 'Kilojoule', toBase: 1000, aliases: ['kj', 'kilojoule', 'kilocoul'] },
                MJ: { id: 'MJ', symbol: 'MJ', az: 'Meqacoul', en: 'Megajoule', toBase: 1e6, aliases: ['mj', 'megajoule', 'meqacoul'] },
                Wh: { id: 'Wh', symbol: 'Wh', az: 'Vatt-saat', en: 'Watt-hour', toBase: 3600, aliases: ['wh', 'w*h', 'watt-hour', 'vs'] },
                kWh: { id: 'kWh', symbol: 'kWh', az: 'Kilovatt-saat', en: 'Kilowatt-hour', toBase: 3600000, aliases: ['kwh', 'kw*h', 'kilowatt-hour', 'kvs'] },
                cal: { id: 'cal', symbol: 'cal', az: 'Kalori', en: 'Calorie', toBase: 4.184, aliases: ['calorie', 'kalori'] },
                kcal: { id: 'kcal', symbol: 'kcal', az: 'Kilokalori', en: 'Kilocalorie', toBase: 4184, aliases: ['kkal', 'kilocalorie', 'kilokalori'] },
                eV: { id: 'eV', symbol: 'eV', az: 'Elektronvolt', en: 'Electronvolt', toBase: 1.602176634e-19, aliases: ['ev', 'electronvolt', 'elektronvolt'] },
                BTU: { id: 'BTU', symbol: 'BTU', az: 'BTU (İstilik vahidi)', en: 'British Thermal Unit', toBase: 1055.05585262, aliases: ['btu'] }
            }
        },
        pressure: {
            id: 'pressure',
            az: 'Təzyiq',
            en: 'Pressure',
            baseUnit: 'Pa',
            units: {
                Pa: { id: 'Pa', symbol: 'Pa', az: 'Paskal', en: 'Pascal', toBase: 1, aliases: ['pa', 'pascal', 'paskal'] },
                hPa: { id: 'hPa', symbol: 'hPa', az: 'Hektopaskal', en: 'Hectopascal', toBase: 100, aliases: ['hpa', 'hectopascal'] },
                kPa: { id: 'kPa', symbol: 'kPa', az: 'Kilopaskal', en: 'Kilopascal', toBase: 1000, aliases: ['kpa', 'kilopascal'] },
                MPa: { id: 'MPa', symbol: 'MPa', az: 'Meqapaskal', en: 'Megapascal', toBase: 1e6, aliases: ['mpa', 'megapascal'] },
                mbar: { id: 'mbar', symbol: 'mbar', az: 'Millibar', en: 'Millibar', toBase: 100, aliases: ['millibar'] },
                bar: { id: 'bar', symbol: 'bar', az: 'Bar', en: 'Bar', toBase: 1e5, aliases: ['bars'] },
                atm: { id: 'atm', symbol: 'atm', az: 'Atmosfer (fiziki)', en: 'Standard Atmosphere', toBase: 101325, aliases: ['atmosphere', 'atmosfer'] },
                mmHg: { id: 'mmHg', symbol: 'mmHg', az: 'mm civə sütunu', en: 'Millimeter of mercury', toBase: 101325 / 760, aliases: ['mmhg', 'torr', 'mm c.st.'] },
                psi: { id: 'psi', symbol: 'psi', az: 'PSI (lb/in²)', en: 'Pound per sq. inch (PSI)', toBase: 6894.757293168361, aliases: ['lbf/in2'] }
            }
        }
    };

    /** Convert decimal degrees to Degrees-Minutes-Seconds (DMS). */
    function degToDms(degInput, secDecimals = 4) {
        const degVal = typeof degInput === 'number' ? degInput : parseFloat(degInput);
        if (!Number.isFinite(degVal)) {
            return { ok: false, error: ERRORS.INVALID_SYNTAX };
        }
        const sign = degVal < 0 ? -1 : 1;
        const abs = Math.abs(degVal);
        let deg = Math.floor(abs + 1e-12);
        const minFloat = Math.max(0, (abs - deg) * 60);
        let min = Math.floor(minFloat + 1e-10);
        let sec = Math.max(0, (minFloat - min) * 60);

        const factor = Math.pow(10, secDecimals);
        sec = Math.round(sec * factor) / factor;

        if (sec >= 60 - 1e-9) {
            sec = 0;
            min += 1;
        }
        if (min >= 60) {
            min -= 60;
            deg += 1;
        }
        sec = cleanUnitPrecision(sec, 10);
        if (deg === 0 && min === 0 && sec === 0) {
            return {
                ok: true,
                sign: 1,
                deg: 0,
                min: 0,
                sec: 0,
                totalDeg: 0,
                formatted: `0° 0′ 0″`,
                ascii: `0d 0m 0s`
            };
        }

        const prefix = sign < 0 ? '-' : '';
        return {
            ok: true,
            sign,
            deg,
            min,
            sec,
            totalDeg: cleanUnitPrecision(degVal),
            formatted: `${prefix}${deg}° ${min}′ ${sec}″`,
            ascii: `${prefix}${deg}d ${min}m ${sec}s`
        };
    }

    /** Parse DMS input string ("45° 30' 15\"", "-12°30'0\"", "45d 30m 15s", "45:30:15", "45 30 15") or object { deg, min, sec, sign? }. */
    function dmsToDeg(input) {
        if (input === null || input === undefined) {
            return { ok: false, error: ERRORS.EMPTY_EXPRESSION };
        }

        let sign = 1;
        let deg = 0, min = 0, sec = 0;

        if (typeof input === 'object') {
            const rawD = Number(input.deg ?? input.d ?? 0);
            const rawM = Number(input.min ?? input.m ?? 0);
            const rawS = Number(input.sec ?? input.s ?? 0);
            if (![rawD, rawM, rawS].every(Number.isFinite) || rawM < 0 || rawS < 0) {
                return { ok: false, error: ERRORS.INVALID_SYNTAX };
            }
            if (input.sign === -1 || Object.is(rawD, -0) || rawD < 0) sign = -1;
            deg = Math.abs(rawD);
            min = rawM;
            sec = rawS;
        } else if (typeof input === 'number') {
            if (!Number.isFinite(input)) return { ok: false, error: ERRORS.INVALID_SYNTAX };
            sign = input < 0 ? -1 : 1;
            deg = Math.abs(input);
        } else {
            const rawStr = String(input).trim();
            if (!rawStr) return { ok: false, error: ERRORS.EMPTY_EXPRESSION };
            const s = rawStr.replace(/−/g, '-').replace(/,/g, '.').trim();

            if (s.startsWith('-')) sign = -1;

            // Match explicit markers: 45° 30' 15" / 45d 30m 15s / 45:30:15 / 45 30 15
            const absBody = s.replace(/^[+-]\s*/, '');
            const nums = absBody.match(/^\d+(?:\.\d+)?(?=\s*[°d:\s]|$)|(?<=[°d'′:m\s])\d+(?:\.\d+)?/g);
            const simpleParts = absBody
                .replace(/[°d]/gi, ' ')
                .replace(/[′'m]/gi, ' ')
                .replace(/[″"s]/gi, ' ')
                .replace(/:/g, ' ')
                .trim()
                .split(/\s+/)
                .filter(Boolean);

            if (simpleParts.length === 0 || simpleParts.length > 3 || !simpleParts.every(p => /^\d+(?:\.\d+)?$/.test(p))) {
                // Reject invalid/negative subparts
                if (!nums || nums.length === 0) return { ok: false, error: ERRORS.INVALID_SYNTAX };
                return { ok: false, error: ERRORS.INVALID_SYNTAX };
            }

            deg = parseFloat(simpleParts[0] || '0');
            min = parseFloat(simpleParts[1] || '0');
            sec = parseFloat(simpleParts[2] || '0');
        }

        if (![deg, min, sec].every(Number.isFinite) || min < 0 || sec < 0) {
            return { ok: false, error: ERRORS.INVALID_SYNTAX };
        }

        const totalAbsDeg = deg + min / 60 + sec / 3600;
        const degrees = cleanUnitPrecision(sign * totalAbsDeg);
        const radians = cleanUnitPrecision((degrees * Math.PI) / 180);
        const gradians = cleanUnitPrecision(degrees / 0.9);
        const normalizedDms = degToDms(degrees);

        return {
            ok: true,
            sign,
            deg,
            min,
            sec,
            degrees,
            radians,
            gradians,
            formattedDms: normalizedDms.ok ? normalizedDms.formatted : ''
        };
    }

    /** Find unit definition by id, symbol, or alias (case-insensitive, optionally scoped to category). */
    function findUnit(unitKey, categoryId = null) {
        if (!unitKey || typeof unitKey !== 'string') return null;
        const q = unitKey.trim();
        const qLower = q.toLowerCase();
        const catIds = categoryId
            ? (UNIT_CATEGORIES[categoryId] ? [categoryId] : [])
            : Object.keys(UNIT_CATEGORIES);

        // Pass 1: exact id match (case-sensitive, then case-insensitive)
        for (const cId of catIds) {
            const cat = UNIT_CATEGORIES[cId];
            if (cat.units[q]) return { category: cat, unit: cat.units[q] };
        }
        for (const cId of catIds) {
            const cat = UNIT_CATEGORIES[cId];
            for (const uKey of Object.keys(cat.units)) {
                const u = cat.units[uKey];
                if (uKey.toLowerCase() === qLower || u.symbol.toLowerCase() === qLower) {
                    return { category: cat, unit: u };
                }
            }
        }
        // Pass 2: alias match
        for (const cId of catIds) {
            const cat = UNIT_CATEGORIES[cId];
            for (const uKey of Object.keys(cat.units)) {
                const u = cat.units[uKey];
                if (Array.isArray(u.aliases) && u.aliases.some(al => al.toLowerCase() === qLower)) {
                    return { category: cat, unit: u };
                }
            }
        }
        return null;
    }

    /** v1.9.6: 9-language unit names (az/en inline, others from I18N table; no hardcoded-AZ fallback). */
    function localizedUnitName(u, lang) {
        if (lang === 'az') return u.az;
        if (lang === 'en') return u.en;
        const tbl = (typeof globalThis !== 'undefined' && globalThis.UNIT_NAME_I18N) ? globalThis.UNIT_NAME_I18N : null;
        const hit = tbl && tbl[u.id] && tbl[u.id][lang];
        return hit || u.en;
    }

    /** Return ordered metadata list of unit categories and units for UI rendering. */
    function getUnitCategories(lang = getActiveLang()) {
        const isEn = lang === 'en';
        return Object.values(UNIT_CATEGORIES).map(cat => ({
            id: cat.id,
            name: isEn ? cat.en : cat.az,
            az: cat.az,
            en: cat.en,
            baseUnit: cat.baseUnit,
            units: Object.values(cat.units).map(u => ({
                id: u.id,
                symbol: u.symbol,
                name: localizedUnitName(u, lang),
                az: u.az,
                en: u.en,
                toBase: u.toBase,
                isDms: Boolean(u.isDms)
            }))
        }));
    }

    function getUnitsForCategory(categoryId, lang = getActiveLang()) {
        const cat = UNIT_CATEGORIES[categoryId];
        if (!cat) return [];
        const isEn = lang === 'en';
        return Object.values(cat.units).map(u => ({
            id: u.id,
            symbol: u.symbol,
            name: localizedUnitName(u, lang),
            az: u.az,
            en: u.en,
            toBase: u.toBase,
            isDms: Boolean(u.isDms)
        }));
    }

    /** Express degree angle as nice fraction of π when close (e.g. 45° -> π/4). */
    function formatPiFractionIfNice(deg) {
        if (!Number.isFinite(deg)) return null;
        if (Math.abs(deg) < 1e-12) return '0';
        const frac = toFraction(deg / 180, 1e-8);
        if (!frac || frac.d > 720) return null;
        if (Math.abs(deg / 180 - frac.n / frac.d) > 1e-8) return null;
        const sign = frac.n < 0 ? '−' : '';
        const absN = Math.abs(frac.n);
        if (frac.d === 1) return absN === 1 ? `${sign}π` : `${sign}${absN}π`;
        return absN === 1 ? `${sign}π/${frac.d}` : `${sign}${absN}π/${frac.d}`;
    }

    /**
     * Convert a numeric value (or DMS object/string for angles) between any two compatible scientific units.
     * Categories: angle (DEG, RAD, GRAD, DMS), length, area, volume, mass, speed, energy, pressure.
     */
    function convertUnit(value, fromUnitKey, toUnitKey, categoryOrOpts = null) {
        const categoryHint = (typeof categoryOrOpts === 'string')
            ? categoryOrOpts
            : (categoryOrOpts && categoryOrOpts.category ? categoryOrOpts.category : null);

        const fromResolved = findUnit(fromUnitKey, categoryHint);
        const toResolved = findUnit(toUnitKey, categoryHint || (fromResolved ? fromResolved.category.id : null));

        if (!fromResolved || !toResolved) {
            return { ok: false, error: ERRORS.INVALID_SYNTAX };
        }
        if (fromResolved.category.id !== toResolved.category.id) {
            return { ok: false, error: ERRORS.INVALID_SYNTAX };
        }

        const cat = fromResolved.category;
        const fromUnit = fromResolved.unit;
        const toUnit = toResolved.unit;

        let numericInput = NaN;
        let parsedDms = null;

        if (fromUnit.isDms) {
            const dmsRes = dmsToDeg(value);
            if (!dmsRes.ok) return { ok: false, error: dmsRes.error || ERRORS.INVALID_SYNTAX };
            parsedDms = dmsRes;
            numericInput = dmsRes.degrees;
        } else {
            if (typeof value === 'number') {
                numericInput = value;
            } else if (typeof value === 'string') {
                const trimmed = value.trim();
                if (!trimmed) return { ok: false, error: ERRORS.EMPTY_EXPRESSION };
                if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) {
                    numericInput = parseFloat(trimmed);
                } else {
                    try {
                        numericInput = evaluate(trimmed, { angleMode: 'RAD' });
                    } catch {
                        return { ok: false, error: ERRORS.INVALID_SYNTAX };
                    }
                }
            }
            if (!Number.isFinite(numericInput)) {
                return { ok: false, error: ERRORS.INVALID_SYNTAX };
            }
        }

        const baseVal = fromUnit.isDms ? numericInput : (numericInput * fromUnit.toBase);
        let resultVal;
        let dmsOut = null;

        if (cat.id === 'angle') {
            dmsOut = degToDms(baseVal);
        }

        if (toUnit.isDms) {
            const cleanBase = cleanUnitPrecision(baseVal);
            const dmsRes = dmsOut && dmsOut.ok ? dmsOut : degToDms(cleanBase);
            resultVal = cleanBase;
            const piStr = formatPiFractionIfNice(baseVal);
            return {
                ok: true,
                category: cat.id,
                categoryAz: cat.az,
                categoryEn: cat.en,
                value: parsedDms ? parsedDms.formattedDms : numericInput,
                numericValue: numericInput,
                fromUnit: fromUnit.id,
                fromSymbol: fromUnit.symbol,
                toUnit: toUnit.id,
                toSymbol: toUnit.symbol,
                baseValue: cleanBase,
                baseUnit: cat.baseUnit,
                result: dmsRes.formatted,
                numericResult: cleanBase,
                formattedResult: dmsRes.formatted,
                factor: cleanUnitPrecision(fromUnit.toBase / toUnit.toBase),
                dms: dmsRes,
                parsedDms,
                angleSummary: {
                    deg: cleanBase,
                    rad: cleanUnitPrecision((baseVal * Math.PI) / 180),
                    grad: cleanUnitPrecision(baseVal / 0.9),
                    dms: dmsRes,
                    piMultiple: piStr
                },
                formula: `${parsedDms ? parsedDms.formattedDms : numericInput} ${fromUnit.isDms ? '' : fromUnit.symbol} → ${dmsRes.formatted}`.trim()
            };
        }

        if (fromUnit.id === toUnit.id) {
            resultVal = cleanUnitPrecision(numericInput);
        } else {
            resultVal = cleanUnitPrecision(baseVal / toUnit.toBase);
        }

        const factor = cleanUnitPrecision(fromUnit.toBase / toUnit.toBase);
        const formattedResult = formatUnitValue(resultVal, 10);
        const factorDisplay = formatUnitValue(factor, 8);
        const formula = fromUnit.isDms
            ? (toUnit.id === 'DEG'
                ? 'D° M′ S″ = D + M/60 + S/3600 (°)'
                : `D° M′ S″ → (D + M/60 + S/3600) × ${factorDisplay} ${toUnit.symbol}`)
            : `1 ${fromUnit.symbol} = ${factorDisplay} ${toUnit.symbol}`;

        const out = {
            ok: true,
            category: cat.id,
            categoryAz: cat.az,
            categoryEn: cat.en,
            value: parsedDms ? parsedDms.formattedDms : numericInput,
            numericValue: numericInput,
            fromUnit: fromUnit.id,
            fromSymbol: fromUnit.symbol,
            toUnit: toUnit.id,
            toSymbol: toUnit.symbol,
            baseValue: cleanUnitPrecision(baseVal),
            baseUnit: cat.baseUnit,
            result: resultVal,
            numericResult: resultVal,
            formattedResult,
            factor,
            dms: dmsOut,
            parsedDms,
            formula
        };

        if (cat.id === 'angle') {
            out.angleSummary = {
                deg: cleanUnitPrecision(baseVal),
                rad: cleanUnitPrecision((baseVal * Math.PI) / 180),
                grad: cleanUnitPrecision(baseVal / 0.9),
                dms: dmsOut,
                piMultiple: formatPiFractionIfNice(baseVal)
            };
        }

        return out;
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escapeHtmlText(value) {
        return escapeHtml(value);
    }

    function astEquals(a, b) {
        if (!a || !b || a.type !== b.type) return false;
        switch (a.type) {
            case 'num':
                return Math.abs(a.value - b.value) < 1e-12;
            case 'const':
            case 'var':
                return a.name === b.name;
            case 'neg':
                return astEquals(a.arg, b.arg);
            case 'postfix':
                return a.op === b.op && astEquals(a.arg, b.arg);
            case 'func':
                return a.name === b.name && astEquals(a.arg, b.arg) && (!a.deg || astEquals(a.deg, b.deg));
            case 'bin':
                if (a.op !== b.op) return false;
                if (astEquals(a.left, b.left) && astEquals(a.right, b.right)) return true;
                if (a.op === '+' || a.op === '*') {
                    return astEquals(a.left, b.right) && astEquals(a.right, b.left);
                }
                return false;
            default:
                return false;
        }
    }

    function formatAstSymbolic(node, parentPrec = 0) {
        if (!node) return '';
        if (node.type === 'num') {
            const v = cleanPrecision(node.value);
            return v < 0 ? `−${Math.abs(v)}` : String(v);
        }
        if (node.type === 'const') {
            return node.name === 'pi' ? 'π' : node.name;
        }
        if (node.type === 'var') {
            return node.name;
        }
        if (node.type === 'neg') {
            const inner = formatAstSymbolic(node.arg, 4);
            const wrapped = node.arg && node.arg.type === 'bin' ? `(${inner})` : inner;
            return `−${wrapped}`;
        }
        if (node.type === 'postfix') {
            return `${formatAstSymbolic(node.arg, 6)}${node.op}`;
        }
        if (node.type === 'func') {
            if (node.name === 'nthroot' && node.deg) {
                const d = formatAstSymbolic(node.deg, 0);
                const r = formatAstSymbolic(node.arg, 0);
                const rDisp = (node.arg.type === 'num' || node.arg.type === 'var' || node.arg.type === 'const') ? r : `(${r})`;
                return `${toSuperscriptNum(d)}√${rDisp}`;
            }
            if (node.name === 'sqrt') {
                const r = formatAstSymbolic(node.arg, 0);
                const rDisp = (node.arg.type === 'num' || node.arg.type === 'var' || node.arg.type === 'const') ? r : `(${r})`;
                return `√${rDisp}`;
            }
            if (node.name === 'abs') {
                return `|${formatAstSymbolic(node.arg, 0)}|`;
            }
            return `${node.name}(${formatAstSymbolic(node.arg, 0)})`;
        }
        if (node.type === 'bin') {
            if (node.op === '^' && node.right && node.right.type === 'num' && Number.isInteger(node.right.value) && node.right.value >= 2 && node.right.value <= 9) {
                const sup = toSuperscriptNum(node.right.value);
                if (node.left && node.left.type === 'func' && ['sin', 'cos', 'tan', 'cot'].includes(node.left.name)) {
                    return `${node.left.name}${sup}(${formatAstSymbolic(node.left.arg, 0)})`;
                }
                if (node.left && (node.left.type === 'var' || node.left.type === 'const' || node.left.type === 'num')) {
                    return `${formatAstSymbolic(node.left, 5)}${sup}`;
                }
            }
            const def = OPERATORS[node.op] || { prec: 1, assoc: 'L' };
            const myPrec = def.prec;
            const leftStr = formatAstSymbolic(node.left, myPrec);
            const rightStr = formatAstSymbolic(node.right, myPrec + (def.assoc === 'L' ? 1 : 0));
            let res;
            if (node.op === '*') {
                if (node.left.type === 'num' && (node.right.type === 'var' || node.right.type === 'const')) {
                    res = `${leftStr}${rightStr}`;
                } else {
                    res = `${leftStr} · ${rightStr}`;
                }
            } else if (node.op === '-') {
                res = `${leftStr} − ${rightStr}`;
            } else if (node.op === '^') {
                res = `${leftStr}^${rightStr}`;
            } else {
                res = `${leftStr} ${node.op} ${rightStr}`;
            }
            return myPrec < parentPrec ? `(${res})` : res;
        }
        return '';
    }

    function extractTrigSquare(node) {
        if (!node) return null;
        if (node.type === 'bin' && node.op === '^' && node.right && node.right.type === 'num' && Math.abs(node.right.value - 2) < 1e-12) {
            if (node.left && node.left.type === 'func' && (node.left.name === 'sin' || node.left.name === 'cos')) {
                return { fn: node.left.name, arg: node.left.arg };
            }
        }
        if (node.type === 'bin' && node.op === '*' && node.left && node.right && node.left.type === 'func' && node.right.type === 'func') {
            if ((node.left.name === 'sin' || node.left.name === 'cos') && node.left.name === node.right.name && astEquals(node.left.arg, node.right.arg)) {
                return { fn: node.left.name, arg: node.left.arg };
            }
        }
        return null;
    }

    function flattenAddTerms(node, sign = 1, out = []) {
        if (!node) return out;
        if (node.type === 'neg') {
            return flattenAddTerms(node.arg, -sign, out);
        }
        if (node.type === 'bin' && node.op === '+') {
            flattenAddTerms(node.left, sign, out);
            flattenAddTerms(node.right, sign, out);
            return out;
        }
        if (node.type === 'bin' && node.op === '-') {
            flattenAddTerms(node.left, sign, out);
            flattenAddTerms(node.right, -sign, out);
            return out;
        }
        if (node.type === 'num' && node.value < 0) {
            out.push({ sign: -sign, node: { type: 'num', value: -node.value } });
            return out;
        }
        out.push({ sign, node });
        return out;
    }

    function rebuildAddTerms(terms) {
        if (!terms || terms.length === 0) return { type: 'num', value: 0 };
        let acc = terms[0].sign < 0 ? { type: 'neg', arg: terms[0].node } : terms[0].node;
        for (let i = 1; i < terms.length; i++) {
            const t = terms[i];
            if (t.sign < 0) {
                acc = { type: 'bin', op: '-', left: acc, right: t.node };
            } else {
                acc = { type: 'bin', op: '+', left: acc, right: t.node };
            }
        }
        return simplifyAST(acc);
    }

    function flattenMulFactors(node, out = []) {
        if (!node) return out;
        if (node.type === 'bin' && node.op === '*') {
            flattenMulFactors(node.left, out);
            flattenMulFactors(node.right, out);
            return out;
        }
        out.push(node);
        return out;
    }

    function rebuildMulFactors(factors) {
        if (!factors || factors.length === 0) return { type: 'num', value: 1 };
        let acc = factors[0];
        for (let i = 1; i < factors.length; i++) {
            acc = { type: 'bin', op: '*', left: acc, right: factors[i] };
        }
        return simplifyAST(acc);
    }

    function applySymbolicIdentities(ast, appliedRules = []) {
        if (!ast) return ast;

        // First simplify children recursively
        let cur = ast;
        if (cur.type === 'neg') {
            cur = { type: 'neg', arg: applySymbolicIdentities(cur.arg, appliedRules) };
        } else if (cur.type === 'func') {
            cur = { type: 'func', name: cur.name, arg: applySymbolicIdentities(cur.arg, appliedRules), deg: cur.deg ? applySymbolicIdentities(cur.deg, appliedRules) : undefined };
        } else if (cur.type === 'bin') {
            cur = {
                type: 'bin',
                op: cur.op,
                left: applySymbolicIdentities(cur.left, appliedRules),
                right: applySymbolicIdentities(cur.right, appliedRules)
            };
        }
        cur = simplifyAST(cur);

        // Multiplicative identity rules: tan(u) * cot(u) = 1
        if (cur.type === 'bin' && cur.op === '*') {
            const factors = flattenMulFactors(cur);
            let changed = true;
            while (changed) {
                changed = false;
                for (let i = 0; i < factors.length && !changed; i++) {
                    for (let j = i + 1; j < factors.length && !changed; j++) {
                        const fi = factors[i];
                        const fj = factors[j];
                        if (fi.type === 'func' && fj.type === 'func' &&
                            ((fi.name === 'tan' && fj.name === 'cot') || (fi.name === 'cot' && fj.name === 'tan')) &&
                            astEquals(fi.arg, fj.arg)) {
                            const uDisp = formatAstSymbolic(fi.arg, 0);
                            appliedRules.push({
                                type: 'tan_cot',
                                arg: uDisp,
                                formula: `tan(${uDisp}) · cot(${uDisp}) = 1`,
                                ruleKey: 'stepRuleTanCot',
                                ruleParams: { arg: uDisp }
                            });
                            factors.splice(j, 1);
                            factors.splice(i, 1, { type: 'num', value: 1 });
                            changed = true;
                        }
                    }
                }
            }
            cur = rebuildMulFactors(factors);
        }

        // Additive identity rules: sin²(u) + cos²(u) = 1, 1 - sin²(u) = cos²(u), 1 - cos²(u) = sin²(u), cancellation
        if (cur.type === 'bin' && (cur.op === '+' || cur.op === '-')) {
            const terms = flattenAddTerms(cur);
            let changed = true;
            while (changed) {
                changed = false;
                for (let i = 0; i < terms.length && !changed; i++) {
                    for (let j = i + 1; j < terms.length && !changed; j++) {
                        const ti = terms[i];
                        const tj = terms[j];

                        // Combine/cancel identical terms: +A - A = 0, +A + A = 2*A
                        if (astEquals(ti.node, tj.node)) {
                            if (ti.sign !== tj.sign) {
                                terms.splice(j, 1);
                                terms.splice(i, 1);
                                changed = true;
                                break;
                            }
                            if (ti.node.type === 'num') {
                                const sumVal = cleanPrecision(ti.sign * ti.node.value + tj.sign * tj.node.value);
                                terms.splice(j, 1);
                                if (Math.abs(sumVal) < 1e-12) {
                                    terms.splice(i, 1);
                                } else {
                                    terms.splice(i, 1, { sign: sumVal < 0 ? -1 : 1, node: { type: 'num', value: Math.abs(sumVal) } });
                                }
                                changed = true;
                                break;
                            }
                        }

                        // Combine two numbers
                        if (ti.node.type === 'num' && tj.node.type === 'num') {
                            const sumVal = cleanPrecision(ti.sign * ti.node.value + tj.sign * tj.node.value);
                            terms.splice(j, 1);
                            if (Math.abs(sumVal) < 1e-12) {
                                terms.splice(i, 1);
                            } else {
                                terms.splice(i, 1, { sign: sumVal < 0 ? -1 : 1, node: { type: 'num', value: Math.abs(sumVal) } });
                            }
                            changed = true;
                            break;
                        }

                        const sqi = extractTrigSquare(ti.node);
                        const sqj = extractTrigSquare(tj.node);

                        // sin²(u) + cos²(u) = 1 or -sin²(u) - cos²(u) = -1
                        if (sqi && sqj && sqi.fn !== sqj.fn && ti.sign === tj.sign && astEquals(sqi.arg, sqj.arg)) {
                            const uDisp = formatAstSymbolic(sqi.arg, 0);
                            appliedRules.push({
                                type: 'pythagorean_sum',
                                arg: uDisp,
                                formula: `sin²(${uDisp}) + cos²(${uDisp}) = 1`,
                                ruleKey: 'stepRuleSinCos',
                                ruleParams: { arg: uDisp }
                            });
                            terms.splice(j, 1);
                            terms.splice(i, 1, { sign: ti.sign, node: { type: 'num', value: 1 } });
                            changed = true;
                            break;
                        }

                        // 1 - sin²(u) = cos²(u) or 1 - cos²(u) = sin²(u)
                        const oneSide = (ti.node.type === 'num' && Math.abs(ti.node.value - 1) < 1e-12 && ti.sign === 1 && sqj && tj.sign === -1)
                            ? { oneIdx: i, sqIdx: j, sq: sqj }
                            : (tj.node.type === 'num' && Math.abs(tj.node.value - 1) < 1e-12 && tj.sign === 1 && sqi && ti.sign === -1)
                                ? { oneIdx: j, sqIdx: i, sq: sqi }
                                : null;
                        if (oneSide) {
                            const targetFn = oneSide.sq.fn === 'sin' ? 'cos' : 'sin';
                            const uDisp = formatAstSymbolic(oneSide.sq.arg, 0);
                            appliedRules.push({
                                type: oneSide.sq.fn === 'sin' ? 'one_minus_sin2' : 'one_minus_cos2',
                                arg: uDisp,
                                formula: `1 − ${oneSide.sq.fn}²(${uDisp}) = ${targetFn}²(${uDisp})`,
                                ruleKey: 'stepRuleOneMinus',
                                ruleParams: { fn: oneSide.sq.fn, arg: uDisp, target: targetFn }
                            });
                            const replacement = {
                                sign: 1,
                                node: {
                                    type: 'bin',
                                    op: '^',
                                    left: { type: 'func', name: targetFn, arg: oneSide.sq.arg },
                                    right: { type: 'num', value: 2 }
                                }
                            };
                            const firstIdx = Math.min(oneSide.oneIdx, oneSide.sqIdx);
                            const secondIdx = Math.max(oneSide.oneIdx, oneSide.sqIdx);
                            terms.splice(secondIdx, 1);
                            terms.splice(firstIdx, 1, replacement);
                            changed = true;
                            break;
                        }
                    }
                }
            }
            cur = rebuildAddTerms(terms);
        }

        return cur;
    }

    function probeConstantIdentity(rpn, vars, angleMode = 'DEG') {
        if (!Array.isArray(rpn) || !Array.isArray(vars) || vars.length === 0) return null;
        const baseSeeds = [1.37, 2.83, -2.47, 5.19, -7.63, 13.71];
        const validValues = [];

        for (let t = 0; t < baseSeeds.length; t++) {
            const ctx = { angleMode };
            for (let vIdx = 0; vIdx < vars.length; vIdx++) {
                const shift = vIdx * 1.913 + ((vIdx % 3) * 0.41);
                ctx[vars[vIdx]] = baseSeeds[t] >= 0 ? baseSeeds[t] + shift : baseSeeds[t] - shift;
            }
            try {
                const val = evaluateRPN(rpn, ctx);
                if (typeof val === 'number' && Number.isFinite(val)) {
                    validValues.push(val);
                }
            } catch (e) {
                // Skip domain/asymptote point and rely on remaining valid test points
            }
        }

        if (validValues.length < 4) return null;
        const first = validValues[0];
        const tol = 1e-8 * Math.max(1, Math.abs(first));
        for (let i = 1; i < validValues.length; i++) {
            if (Math.abs(validValues[i] - first) > tol) {
                return null;
            }
        }
        return cleanPrecision(first);
    }

    /**
     * Simplify symbolic trigonometric and algebraic expressions without throwing UNKNOWN_IDENTIFIER on variables.
     */
    function simplifySymbolic(rawExpr, options = {}) {
        const expr = String(rawExpr == null ? '' : rawExpr).trim();
        if (!expr) throw new Error(ERRORS.EMPTY_EXPRESSION);
        if (expr.includes('=')) return { ok: false, isEquation: true };

        const angleMode = (options.angleMode || 'DEG').toUpperCase();
        const lang = (options.lang === 'en' || options.lang === 'az') ? options.lang : getActiveLang();

        const tokens = tokenize(expr);
        const rpn = toRPN(tokens);
        const ast = buildAST(rpn);

        const vars = [];
        for (const tok of tokens) {
            if (tok.type === TOKEN_TYPES.IDENTIFIER) {
                const id = tok.value;
                if (CONSTANTS[id] === undefined && id !== 'ans') {
                    if (/^[a-z]{2,}$/.test(id)) {
                        for (const ch of id) {
                            if (!vars.includes(ch)) vars.push(ch);
                        }
                    } else if (!vars.includes(id)) {
                        vars.push(id);
                    }
                }
            }
        }

        if (vars.length === 0) {
            const val = evaluateRPN(rpn, { angleMode });
            return {
                ok: true,
                hasVariables: false,
                isConstant: true,
                constValue: val,
                finalResult: String(val),
                variables: [],
                appliedRules: [],
                factorResult: null
            };
        }

        const appliedRules = [];
        const rewrittenAst = applySymbolicIdentities(ast, appliedRules);

        if (rewrittenAst.type === 'num') {
            const cVal = cleanPrecision(rewrittenAst.value);
            return {
                ok: true,
                hasVariables: true,
                isConstant: true,
                constValue: cVal,
                finalResult: String(cVal),
                simplifiedExpr: String(cVal),
                variables: vars,
                appliedRules,
                factorResult: null
            };
        }

        // Probe multiple distinct sample points to detect constant trig/algebraic identities
        const probedConst = probeConstantIdentity(rpn, vars, angleMode);
        if (probedConst !== null) {
            return {
                ok: true,
                hasVariables: true,
                isConstant: true,
                constValue: probedConst,
                finalResult: String(probedConst),
                simplifiedExpr: String(probedConst),
                variables: vars,
                appliedRules,
                probedConstant: true,
                factorResult: null
            };
        }

        const simplifiedDisp = formatAstSymbolic(rewrittenAst, 0);
        if (appliedRules.length > 0) {
            return {
                ok: true,
                hasVariables: true,
                isConstant: false,
                finalResult: simplifiedDisp,
                simplifiedExpr: simplifiedDisp,
                variables: vars,
                appliedRules,
                factorResult: null
            };
        }

        // Try algebraic polynomial simplification & factorization (only when no non-polynomial functions exist)
        const hasMathFunc = tokens.some(t => t.type === TOKEN_TYPES.FUNCTION);
        if (!hasMathFunc) {
            try {
                const fact = factorPolynomial(expr, { lang });
                if (fact && fact.ok) {
                    const chosen = fact.factored || fact.normalized || simplifiedDisp;
                    return {
                        ok: true,
                        hasVariables: true,
                        isConstant: false,
                        finalResult: chosen,
                        simplifiedExpr: fact.normalized || chosen,
                        variables: vars,
                        appliedRules,
                        factorResult: fact
                    };
                }
            } catch (e) {}
        }

        return {
            ok: true,
            hasVariables: true,
            isConstant: false,
            finalResult: simplifiedDisp || expr,
            simplifiedExpr: simplifiedDisp || expr,
            variables: vars,
            appliedRules,
            factorResult: null
        };
    }

    /**
     * Detect the kind of user input so the UI can pick the right solver pipeline.
     * Returns: 'empty' | 'equation' | 'symbolic' | 'radical' | 'fraction' | 'numeric'
     */
    function detectExpressionKind(raw) {
        const expr = String(raw == null ? '' : raw).trim();
        if (!expr) return 'empty';
        if (expr.includes('=')) return 'equation';

        const stripped = expr
            .replace(/\d+(?:[.,]\d+)?[eE][+-]?\d+/g, '0')
            .replace(/\b(?:sqrt|cbrt|nthRoot|sin|cos|tan|cot|asin|acos|atan|ln|log10|log|abs|exp|pi|ans)\b/gi, '');
        if (GREEK_VARIABLES.some(g => stripped.includes(g))) return 'symbolic';
        if (/[a-zA-Z]/.test(stripped)) return 'symbolic';
        if (/sqrt|cbrt|nthRoot|√/.test(expr)) return 'radical';
        if (/[/÷]/.test(expr)) return 'fraction';
        return 'numeric';
    }

    /**
     * Group the integer part of a number with thin spaces (1 000 000).
     */
    function formatGroupedNumber(value) {
        const n = typeof value === 'number' ? value : parseFloat(value);
        if (!isFinite(n)) return String(value);
        const negative = n < 0;
        const abs = Math.abs(n);
        const rounded = Math.abs(abs - Math.round(abs)) < 1e-10
            ? String(Math.round(abs))
            : String(cleanPrecision(abs));
        const parts = rounded.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
        return (negative ? '−' : '') + parts.join('.');
    }

    function formatDecimalResult(value) {
        let n = typeof value === 'number' ? value : parseFloat(value);
        if (!isFinite(n)) return n > 0 ? '∞' : (n < 0 ? '-∞' : escapeHtmlText(value));
        n = cleanPrecision(n);
        if (Math.abs(n) < 1e-12) return '0';
        if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n);
        if (Math.abs(n) > 1e15 || Math.abs(n) < 1e-6) {
            return n.toExponential(6).replace(/\.?0+e/, 'e');
        }
        return n.toFixed(10).replace(/\.?0+$/, '');
    }

    /**
     * Render a numeric result as clean decimal text (fractions remain in StepSolver only).
     */
    function toVisualHtml(value) {
        const n = typeof value === 'number' ? value : parseFloat(value);
        if (!isFinite(n)) return escapeHtmlText(value);
        return formatDecimalResult(n);
    }

    // Auto-init ans from existing storage if available
    HistoryStore.initAns();

    return {
        evaluate,
        nthRoot,
        tokenize,
        toRPN,
        cleanPrecision,
        toFraction,
        setLanguage,
        getLanguage,
        derivative,
        definiteIntegral,
        sampleFunction,
        gcd,
        lcm,
        gcdMulti,
        lcmMulti,
        primeFactorize,
        permutation,
        arrangement,
        combination,
        regularPolygon,
        coordinateGeometry,
        planeVectors,
        solidCube,
        solidCuboid,
        solidCylinder,
        solidCone,
        solidPyramid,
        solidFrustum,
        complexOps,
        solveInequality,
        geometricProgression,
        computeLimit,
        stripGraphLHS,
        extractParameters,
        findRoots,
        findIntersections,
        parsePolynomial,
        factorPolynomial,
        factorQuadratic,
        UNIT_CATEGORIES,
        getUnitCategories,
        getUnitsForCategory,
        findUnit,
        degToDms,
        dmsToDeg,
        convertUnit,
        detectExpressionKind,
        simplifySymbolic,
        formatGroupedNumber,
        formatDecimalResult,
        toVisualHtml,
        escapeHtml,
        HistoryStore,
        ERRORS,
        CONSTANTS,
        FUNCTIONS
    };
}));
