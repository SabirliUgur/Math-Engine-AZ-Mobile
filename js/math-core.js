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

    const ERRORS = new Proxy({}, {
        get: function (target, prop) {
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

    // Supported Constants and Functions
    const CONSTANTS = {
        'pi': Math.PI,
        'π': Math.PI,
        'e': Math.E
    };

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

    /**
     * Tokenize raw mathematical expression with normalization and implicit multiplication
     */
    function tokenize(rawExpr) {
        if (!rawExpr || typeof rawExpr !== 'string') {
            throw new Error(ERRORS.EMPTY_EXPRESSION);
        }

        // Normalize special characters
        let str = rawExpr
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .replace(/π/g, 'pi')
            .trim();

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
            str = str.replace(/√\s*([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_]+)/g, 'sqrt($1)');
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

                switch (fn) {
                    case 'sin': {
                        const rad = angleMode === 'DEG' ? (a * Math.PI / 180) : a;
                        res = Math.sin(rad);
                        break;
                    }
                    case 'cos': {
                        const rad = angleMode === 'DEG' ? (a * Math.PI / 180) : a;
                        res = Math.cos(rad);
                        break;
                    }
                    case 'tan': {
                        if (angleMode === 'DEG') {
                            const mod = Math.abs((a - 90) % 180);
                            if (mod < 1e-10 || Math.abs(mod - 180) < 1e-10) {
                                throw new Error(ERRORS.TAN_ASYMPTOTE);
                            }
                            res = Math.tan(a * Math.PI / 180);
                        } else {
                            if (Math.abs(Math.cos(a)) < 1e-14) {
                                throw new Error(ERRORS.TAN_ASYMPTOTE);
                            }
                            res = Math.tan(a);
                        }
                        break;
                    }
                    case 'cot': {
                        if (angleMode === 'DEG') {
                            const mod = Math.abs(a % 180);
                            if (mod < 1e-10 || Math.abs(mod - 180) < 1e-10) {
                                throw new Error(ERRORS.COT_ASYMPTOTE);
                            }
                            res = 1 / Math.tan(a * Math.PI / 180);
                        } else {
                            if (Math.abs(Math.sin(a)) < 1e-14) {
                                throw new Error(ERRORS.COT_ASYMPTOTE);
                            }
                            res = 1 / Math.tan(a);
                        }
                        break;
                    }
                    case 'asin': {
                        if (a < -1 || a > 1) throw new Error(ERRORS.ASIN_DOMAIN);
                        res = Math.asin(a);
                        if (angleMode === 'DEG') res = res * 180 / Math.PI;
                        break;
                    }
                    case 'acos': {
                        if (a < -1 || a > 1) throw new Error(ERRORS.ACOS_DOMAIN);
                        res = Math.acos(a);
                        if (angleMode === 'DEG') res = res * 180 / Math.PI;
                        break;
                    }
                    case 'atan': {
                        res = Math.atan(a);
                        if (angleMode === 'DEG') res = res * 180 / Math.PI;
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
                const arg = stack.pop();
                stack.push({ type: 'neg', arg });
            } else if (tok.type === TOKEN_TYPES.POSTFIX_OP) {
                const arg = stack.pop();
                stack.push({ type: 'postfix', op: tok.value, arg });
            } else if (tok.type === TOKEN_TYPES.OPERATOR) {
                const b = stack.pop();
                const a = stack.pop();
                stack.push({ type: 'bin', op: tok.value, left: a, right: b });
            } else if (tok.type === TOKEN_TYPES.FUNCTION) {
                const arg = stack.pop();
                stack.push({ type: 'func', name: tok.value, arg });
            }
        }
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
        HistoryStore,
        ERRORS,
        CONSTANTS,
        FUNCTIONS
    };
}));
