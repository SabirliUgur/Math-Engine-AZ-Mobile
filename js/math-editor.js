/**
 * VisualMathEditor — Structured WYSIWYG Math Editor for Math Engine AZ (v3.0.0)
 * Slot-based AST renderer for stacked fractions, mixed numbers, exponents, and radicals.
 * Supports bidirectional slot navigation (← / →), atomic function deletion,
 * and clean algebraic serialization to MathCore.
 * Zero external dependencies.
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.VisualMathEditor = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const ATOMIC_FUNCTIONS = [
        'log10(', 'asin(', 'acos(', 'atan(', 'sqrt(', 'cbrt(', 'nthRoot(',
        'sin(', 'cos(', 'tan(', 'cot(', 'abs(', 'exp(',
        'ln(', 'log('
    ];

    let idCounter = 1;
    function nextId(prefix = 'node') {
        return `${prefix}_${idCounter++}`;
    }

    /**
     * Create a slot object
     */
    function createSlot(id, parentNode = null, slotType = 'text') {
        return {
            id,
            parentNode,
            slotType,
            items: [] // array of strings or child node objects
        };
    }

    /**
     * Create an editor instance
     */
    function createEditor() {
        const rootSlot = createSlot('root', null, 'root');
        let slotsMap = { 'root': rootSlot };
        let activeSlotId = 'root';
        let cursorItemIdx = 0;
        let cursorCharOffset = 0;
        let containerElement = null;
        let changeCallback = null;
        let thousandsEnabled = (() => {
            try {
                if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
                    const saved = localStorage.getItem('math_engine_az_thousands');
                    return saved !== '0' && saved !== 'false';
                }
            } catch (e) {}
            return true;
        })();

        function getActiveSlot() {
            return slotsMap[activeSlotId] || rootSlot;
        }

        function setChangeCallback(cb) {
            changeCallback = cb;
        }

        function notifyChange() {
            if (typeof changeCallback === 'function') {
                changeCallback(serialize(), renderHtml());
            }
        }

        function setCursorToSlotEnd(slotId) {
            const slot = slotsMap[slotId] || rootSlot;
            activeSlotId = slot.id;
            mergeSlotStrings(slot);
            if (slot.items.length === 0) {
                cursorItemIdx = 0;
                cursorCharOffset = 0;
                return;
            }
            const lastIdx = slot.items.length - 1;
            const last = slot.items[lastIdx];
            if (typeof last === 'string') {
                cursorItemIdx = lastIdx;
                cursorCharOffset = last.length;
            } else {
                cursorItemIdx = slot.items.length;
                cursorCharOffset = 0;
            }
        }

        function mergeSlotStrings(slot) {
            if (!slot || !Array.isArray(slot.items)) return;
            const isActive = slot.id === activeSlotId;
            const nextItems = [];
            let newItemIdx = cursorItemIdx;
            let newCharOff = cursorCharOffset;

            for (let i = 0; i < slot.items.length; i++) {
                const it = slot.items[i];
                if (typeof it === 'string') {
                    if (it === '') {
                        if (isActive && i < cursorItemIdx) {
                            newItemIdx--;
                        } else if (isActive && i === cursorItemIdx) {
                            newCharOff = 0;
                        }
                        continue;
                    }
                    const prevIdx = nextItems.length - 1;
                    if (prevIdx >= 0 && typeof nextItems[prevIdx] === 'string') {
                        const prevLen = nextItems[prevIdx].length;
                        nextItems[prevIdx] += it;
                        if (isActive) {
                            if (i === cursorItemIdx) {
                                newItemIdx = prevIdx;
                                newCharOff = prevLen + cursorCharOffset;
                            } else if (i < cursorItemIdx) {
                                newItemIdx--;
                            }
                        }
                    } else {
                        const targetIdx = nextItems.length;
                        nextItems.push(it);
                        if (isActive && i === cursorItemIdx) {
                            newItemIdx = targetIdx;
                        }
                    }
                } else {
                    const targetIdx = nextItems.length;
                    nextItems.push(it);
                    if (isActive && i === cursorItemIdx) {
                        newItemIdx = targetIdx;
                        newCharOff = 0;
                    }
                }
            }

            slot.items = nextItems;
            if (isActive) {
                if (cursorItemIdx >= slot.items.length) {
                    if (nextItems.length === 0) {
                        cursorItemIdx = 0;
                        cursorCharOffset = 0;
                    } else {
                        cursorItemIdx = nextItems.length;
                        cursorCharOffset = 0;
                    }
                } else {
                    cursorItemIdx = Math.max(0, Math.min(nextItems.length, newItemIdx));
                    if (cursorItemIdx < nextItems.length && typeof nextItems[cursorItemIdx] === 'string') {
                        cursorCharOffset = Math.max(0, Math.min(nextItems[cursorItemIdx].length, newCharOff));
                    } else {
                        cursorCharOffset = 0;
                    }
                }
            }
        }

        function getStringUnitBoundaries(str) {
            const bounds = [0];
            let i = 0;
            while (i < str.length) {
                let matched = null;
                for (const fn of ATOMIC_FUNCTIONS) {
                    if (str.startsWith(fn, i)) {
                        matched = fn;
                        break;
                    }
                }
                if (matched) {
                    i += matched.length;
                    bounds.push(i);
                    continue;
                }
                if (/^\s[+\-*/=×÷−]\s/.test(str.slice(i))) {
                    i += 3;
                    bounds.push(i);
                    continue;
                }
                if (/^(pi|ans)(?![a-zA-Z0-9_])/.test(str.slice(i))) {
                    const m = str.slice(i).match(/^(pi|ans)/);
                    i += m[1].length;
                    bounds.push(i);
                    continue;
                }
                i += 1;
                bounds.push(i);
            }
            return bounds;
        }

        function getNodeChildSlotsInOrder(node) {
            if (!node || typeof node !== 'object') return [];
            if (node.type === 'mixed') return [node.whole, node.num, node.den].filter(Boolean);
            if (node.type === 'frac') return [node.num, node.den].filter(Boolean);
            if (node.type === 'pow') return [node.exp].filter(Boolean);
            if (node.type === 'sqrt') return [node.radicand].filter(Boolean);
            if (node.type === 'nthroot') return [node.deg, node.radicand].filter(Boolean);
            if (node.type === 'box') return [node.inner].filter(Boolean);
            if (node.type === 'eq') return [node.lhs, node.rhs].filter(Boolean);
            return [];
        }

        function collectCaretStops(slot = rootSlot, list = []) {
            if (!slot) return list;
            mergeSlotStrings(slot);

            if (slot.id === 'root' && slot.items.length === 1 && slot.items[0] && slot.items[0].type === 'eq') {
                const eqNode = slot.items[0];
                if (eqNode.lhs) collectCaretStops(eqNode.lhs, list);
                if (eqNode.rhs) collectCaretStops(eqNode.rhs, list);
                return list;
            }

            if (slot.items.length === 0) {
                list.push({ slotId: slot.id, itemIdx: 0, charOffset: 0 });
                return list;
            }

            for (let i = 0; i < slot.items.length; i++) {
                const item = slot.items[i];
                if (typeof item === 'string') {
                    const bounds = getStringUnitBoundaries(item);
                    for (const off of bounds) {
                        list.push({ slotId: slot.id, itemIdx: i, charOffset: off });
                    }
                } else if (typeof item === 'object' && item !== null) {
                    if (i === 0) {
                        list.push({ slotId: slot.id, itemIdx: i, charOffset: 0 });
                    }
                    const childSlots = getNodeChildSlotsInOrder(item);
                    for (const cs of childSlots) {
                        collectCaretStops(cs, list);
                    }
                    if (i === slot.items.length - 1 || typeof slot.items[i + 1] !== 'string') {
                        list.push({ slotId: slot.id, itemIdx: i + 1, charOffset: 0 });
                    }
                }
            }
            return list;
        }

        function findCurrentCaretStopIndex(stops) {
            const cur = { slotId: activeSlotId, itemIdx: cursorItemIdx, charOffset: cursorCharOffset };
            let exactIdx = stops.findIndex(s =>
                s.slotId === cur.slotId && s.itemIdx === cur.itemIdx && s.charOffset === cur.charOffset
            );
            if (exactIdx >= 0) return exactIdx;
            // Match equivalent boundary if cursor sits at end of node vs start of next string or vice versa
            const slotStops = stops
                .map((s, idx) => ({ s, idx }))
                .filter(entry => entry.s.slotId === cur.slotId);
            if (slotStops.length > 0) {
                let best = slotStops[slotStops.length - 1].idx;
                for (const entry of slotStops) {
                    if (entry.s.itemIdx > cur.itemIdx || (entry.s.itemIdx === cur.itemIdx && entry.s.charOffset >= cur.charOffset)) {
                        best = entry.idx;
                        break;
                    }
                }
                return best;
            }
            return stops.length - 1;
        }

        /**
         * Navigation: Left (←) — step symbol-by-symbol across numbers, vars, operators & slots
         */
        function navigateLeft() {
            const stops = collectCaretStops();
            if (stops.length === 0) return false;
            const idx = findCurrentCaretStopIndex(stops);
            if (idx > 0) {
                const target = stops[idx - 1];
                activeSlotId = target.slotId;
                cursorItemIdx = target.itemIdx;
                cursorCharOffset = target.charOffset;
                render();
                return true;
            }
            return false;
        }

        /**
         * Navigation: Right (→) — step symbol-by-symbol across numbers, vars, operators & slots
         */
        function navigateRight() {
            const stops = collectCaretStops();
            if (stops.length === 0) return false;
            const idx = findCurrentCaretStopIndex(stops);
            if (idx >= 0 && idx < stops.length - 1) {
                const target = stops[idx + 1];
                activeSlotId = target.slotId;
                cursorItemIdx = target.itemIdx;
                cursorCharOffset = target.charOffset;
                render();
                return true;
            }
            return false;
        }

        /**
         * Set active slot directly (moves cursor to end of target slot)
         */
        function setActiveSlot(slotId) {
            if (slotsMap[slotId]) {
                setCursorToSlotEnd(slotId);
                render();
                return true;
            }
            return false;
        }

        function isNodeCompleted(node) {
            if (!node || typeof node !== 'object') return false;
            if (node.type === 'frac') {
                return !isSlotEmpty(node.num) && !isSlotEmpty(node.den);
            }
            if (node.type === 'mixed') {
                return !isSlotEmpty(node.whole) && !isSlotEmpty(node.num) && !isSlotEmpty(node.den);
            }
            if (node.type === 'pow') {
                return !isSlotEmpty(node.exp);
            }
            if (node.type === 'sqrt') {
                return !isSlotEmpty(node.radicand);
            }
            if (node.type === 'nthroot') {
                return !isSlotEmpty(node.deg) && !isSlotEmpty(node.radicand);
            }
            if (node.type === 'box') {
                return !isSlotEmpty(node.inner);
            }
            return false;
        }

        function getPrecedingContext(slot) {
            if (!slot || !Array.isArray(slot.items)) {
                return { atStart: true, afterOpener: false, afterOperator: false, endsWithMinus: false, hasOperand: false, textBefore: '' };
            }
            mergeSlotStrings(slot);
            let idx = (slot.id === activeSlotId) ? cursorItemIdx : slot.items.length;
            let off = (slot.id === activeSlotId) ? cursorCharOffset : 0;

            let textBefore = '';
            let precedingNode = null;

            if (idx < slot.items.length && typeof slot.items[idx] === 'string') {
                const sliceStr = slot.items[idx].slice(0, off);
                if (sliceStr.trim().length > 0) {
                    textBefore = sliceStr.trimEnd();
                } else {
                    idx--;
                }
            } else {
                idx--;
            }

            while (!textBefore && !precedingNode && idx >= 0) {
                const item = slot.items[idx];
                if (typeof item === 'string') {
                    if (item.trim().length > 0) {
                        textBefore = item.trimEnd();
                        break;
                    }
                    idx--;
                } else if (typeof item === 'object' && item !== null) {
                    precedingNode = item;
                    break;
                } else {
                    idx--;
                }
            }

            if (precedingNode) {
                const completed = isNodeCompleted(precedingNode);
                return {
                    atStart: false,
                    afterOpener: false,
                    afterOperator: false,
                    endsWithMinus: false,
                    hasOperand: completed,
                    precedingNode,
                    textBefore: ''
                };
            }

            if (!textBefore) {
                return {
                    atStart: true,
                    afterOpener: false,
                    afterOperator: false,
                    endsWithMinus: false,
                    hasOperand: false,
                    textBefore: ''
                };
            }

            const lastChar = textBefore.slice(-1);
            if (lastChar === '(' || lastChar === ',') {
                return {
                    atStart: false,
                    afterOpener: true,
                    afterOperator: false,
                    endsWithMinus: false,
                    hasOperand: false,
                    textBefore
                };
            }
            if (['+', '-', '−', '*', '×', '/', '÷', '^', '='].includes(lastChar)) {
                return {
                    atStart: false,
                    afterOpener: false,
                    afterOperator: true,
                    endsWithMinus: lastChar === '-' || lastChar === '−',
                    hasOperand: false,
                    textBefore
                };
            }
            const hasOperand = /[0-9a-zA-Z_\u0370-\u03FF)!%∞.]$/.test(lastChar);
            return {
                atStart: false,
                afterOpener: false,
                afterOperator: false,
                endsWithMinus: false,
                hasOperand,
                textBefore
            };
        }

        /**
         * Return the last non-empty trimmed string or AST node before cursor, or null if empty.
         */
        function getLastNonEmptyInSlot(slot) {
            const ctx = getPrecedingContext(slot);
            if (ctx.precedingNode) return ctx.precedingNode;
            if (ctx.textBefore) return ctx.textBefore;
            return null;
        }

        /**
         * Enforce strict operator guards:
         * - At start of empty slot/expression or after '(' only a single unary '-' is allowed; '--' is blocked.
         * - +, −, ×, ÷, %, ^ require a valid preceding operand (digit, variable/constant, ')' or completed node);
         *   consecutive operators (++, ×÷, //, +-, etc.) are blocked.
         */
        function shouldBlockTokenInSlot(slot, token) {
            if (typeof token !== 'string') return false;
            const trimmed = token.trim();
            if (!trimmed) return false;

            const firstChar = trimmed[0];
            const isMinusOnly = /^[-−]$/.test(trimmed);
            const isBinaryOrSuffixOp = /^[+*×/÷%^]$/.test(firstChar);
            const isStartsWithMinusAndMore = /^[-−]/.test(trimmed) && trimmed.length > 1;

            if (!isMinusOnly && !isBinaryOrSuffixOp && !isStartsWithMinusAndMore) {
                return false;
            }

            const ctx = getPrecedingContext(slot);

            if (isMinusOnly) {
                if (ctx.hasOperand) return false; // binary subtraction is valid
                if (ctx.atStart || ctx.afterOpener) return false; // single unary minus allowed here
                return true; // block '--', '+-', '×-', etc.
            }

            if (isStartsWithMinusAndMore) {
                // Multi-char programmatic tokens like "-8"
                if (ctx.afterOperator) return true;
                return false;
            }

            // Binary or suffix operator (+, *, ×, /, ÷, %, ^)
            if (!ctx.hasOperand) {
                return true;
            }
            return false;
        }

        /**
         * Smartly insert '(' or ')' based on active slot parenthesis balance & trailing token.
         */
        function insertSmartParen() {
            const slot = getActiveSlot();
            const ctx = getPrecedingContext(slot);
            let balance = 0;

            for (const item of slot.items) {
                if (typeof item === 'string') {
                    for (let i = 0; i < item.length; i++) {
                        if (item[i] === '(') balance++;
                        else if (item[i] === ')' && balance > 0) balance--;
                    }
                }
            }

            let shouldClose = false;
            if (balance > 0 && ctx.hasOperand) {
                shouldClose = true;
            }

            const token = shouldClose ? ')' : '(';
            insertToken(token);
            return token;
        }

        function insertTextAtCursor(slot, text) {
            mergeSlotStrings(slot);
            if (slot.items.length === 0) {
                slot.items.push(text);
                cursorItemIdx = 0;
                cursorCharOffset = text.length;
                return;
            }
            if (cursorItemIdx < slot.items.length && typeof slot.items[cursorItemIdx] === 'string') {
                const str = slot.items[cursorItemIdx];
                const pos = Math.max(0, Math.min(str.length, cursorCharOffset));
                slot.items[cursorItemIdx] = str.slice(0, pos) + text + str.slice(pos);
                cursorCharOffset = pos + text.length;
                return;
            }
            if (cursorItemIdx > 0 && typeof slot.items[cursorItemIdx - 1] === 'string') {
                const prevStr = slot.items[cursorItemIdx - 1];
                slot.items[cursorItemIdx - 1] = prevStr + text;
                cursorItemIdx = cursorItemIdx - 1;
                cursorCharOffset = prevStr.length + text.length;
                return;
            }
            slot.items.splice(cursorItemIdx, 0, text);
            cursorCharOffset = text.length;
        }

        /**
         * Insert string token into current active slot at exact cursor position
         */
        function insertToken(token) {
            const slot = getActiveSlot();
            if (shouldBlockTokenInSlot(slot, token)) {
                return false;
            }
            let textToInsert = token;
            const trimmed = typeof token === 'string' ? token.trim() : '';
            if (trimmed === '-' || trimmed === '−') {
                const ctx = getPrecedingContext(slot);
                if (ctx.atStart || ctx.afterOpener) {
                    textToInsert = '-';
                }
            }
            insertTextAtCursor(slot, textToInsert);
            render();
            notifyChange();
            return true;
        }

        function insertNodeAtCursor(slot, node, nextSlotId) {
            mergeSlotStrings(slot);
            if (cursorItemIdx < slot.items.length && typeof slot.items[cursorItemIdx] === 'string') {
                const str = slot.items[cursorItemIdx];
                const pos = Math.max(0, Math.min(str.length, cursorCharOffset));
                const left = str.slice(0, pos);
                const right = str.slice(pos);
                const replacement = [];
                if (left) replacement.push(left);
                replacement.push(node);
                if (right) replacement.push(right);
                slot.items.splice(cursorItemIdx, 1, ...replacement);
            } else {
                slot.items.splice(cursorItemIdx, 0, node);
            }
            if (nextSlotId && slotsMap[nextSlotId]) {
                setCursorToSlotEnd(nextSlotId);
            } else {
                const nodePos = slot.items.indexOf(node);
                activeSlotId = slot.id;
                cursorItemIdx = nodePos + 1;
                cursorCharOffset = 0;
                mergeSlotStrings(slot);
            }
        }

        /**
         * Insert Stacked Fraction (□/□)
         */
        function insertFraction() {
            const slot = getActiveSlot();
            mergeSlotStrings(slot);
            const fracId = nextId('frac');
            const numSlot = createSlot(`${fracId}_num`, fracId, 'num');
            const denSlot = createSlot(`${fracId}_den`, fracId, 'den');

            slotsMap[numSlot.id] = numSlot;
            slotsMap[denSlot.id] = denSlot;

            const node = {
                type: 'frac',
                id: fracId,
                parentSlotId: slot.id,
                num: numSlot,
                den: denSlot
            };

            // If string before cursor ends with a simple integer or variable, migrate it to numerator
            const curStrIdx = (cursorItemIdx < slot.items.length && typeof slot.items[cursorItemIdx] === 'string')
                ? cursorItemIdx
                : ((cursorItemIdx > 0 && typeof slot.items[cursorItemIdx - 1] === 'string') ? cursorItemIdx - 1 : -1);
            if (curStrIdx >= 0) {
                const fullStr = slot.items[curStrIdx];
                const splitPos = (curStrIdx === cursorItemIdx) ? cursorCharOffset : fullStr.length;
                const beforeStr = fullStr.slice(0, splitPos);
                const afterStr = fullStr.slice(splitPos);
                const match = beforeStr.match(/([0-9.]+|[a-zA-Z_\u0370-\u03FF]+)$/);
                if (match) {
                    const extracted = match[1];
                    const remBefore = beforeStr.slice(0, -extracted.length);
                    const replacement = [];
                    if (remBefore) replacement.push(remBefore);
                    replacement.push(node);
                    if (afterStr) replacement.push(afterStr);
                    slot.items.splice(curStrIdx, 1, ...replacement);
                    numSlot.items.push(extracted);
                    setCursorToSlotEnd(denSlot.id);
                    render();
                    notifyChange();
                    return node;
                }
            }

            insertNodeAtCursor(slot, node, numSlot.id);
            render();
            notifyChange();
            return node;
        }

        /**
         * Insert Mixed Fraction (□ □/□)
         */
        function insertMixedFraction() {
            const slot = getActiveSlot();
            mergeSlotStrings(slot);
            const mixedId = nextId('mixed');
            const wholeSlot = createSlot(`${mixedId}_whole`, mixedId, 'whole');
            const numSlot = createSlot(`${mixedId}_num`, mixedId, 'num');
            const denSlot = createSlot(`${mixedId}_den`, mixedId, 'den');

            slotsMap[wholeSlot.id] = wholeSlot;
            slotsMap[numSlot.id] = numSlot;
            slotsMap[denSlot.id] = denSlot;

            const node = {
                type: 'mixed',
                id: mixedId,
                parentSlotId: slot.id,
                whole: wholeSlot,
                num: numSlot,
                den: denSlot
            };

            const curStrIdx = (cursorItemIdx < slot.items.length && typeof slot.items[cursorItemIdx] === 'string')
                ? cursorItemIdx
                : ((cursorItemIdx > 0 && typeof slot.items[cursorItemIdx - 1] === 'string') ? cursorItemIdx - 1 : -1);
            if (curStrIdx >= 0) {
                const fullStr = slot.items[curStrIdx];
                const splitPos = (curStrIdx === cursorItemIdx) ? cursorCharOffset : fullStr.length;
                const beforeStr = fullStr.slice(0, splitPos);
                const afterStr = fullStr.slice(splitPos);
                const match = beforeStr.match(/([0-9]+)$/);
                if (match) {
                    const wholeVal = match[1];
                    const remBefore = beforeStr.slice(0, -wholeVal.length);
                    const replacement = [];
                    if (remBefore) replacement.push(remBefore);
                    replacement.push(node);
                    if (afterStr) replacement.push(afterStr);
                    slot.items.splice(curStrIdx, 1, ...replacement);
                    wholeSlot.items.push(wholeVal);
                    setCursorToSlotEnd(numSlot.id);
                    render();
                    notifyChange();
                    return node;
                }
            }

            insertNodeAtCursor(slot, node, wholeSlot.id);
            render();
            notifyChange();
            return node;
        }

        /**
         * Insert Superscript Exponent (base^{exp})
         */
        function insertExponent(defaultExp = null) {
            const slot = getActiveSlot();
            const ctx = getPrecedingContext(slot);
            if (!ctx.hasOperand) {
                return null;
            }

            // Auto-wrap negative base in parentheses if needed: e.g. -3 -> (-3)
            const curStrIdx = (cursorItemIdx < slot.items.length && typeof slot.items[cursorItemIdx] === 'string')
                ? cursorItemIdx
                : ((cursorItemIdx > 0 && typeof slot.items[cursorItemIdx - 1] === 'string') ? cursorItemIdx - 1 : -1);
            if (curStrIdx >= 0) {
                const fullStr = slot.items[curStrIdx];
                const splitPos = (curStrIdx === cursorItemIdx) ? cursorCharOffset : fullStr.length;
                const beforeStr = fullStr.slice(0, splitPos);
                const afterStr = fullStr.slice(splitPos);
                const negMatch = beforeStr.match(/(^|[+*/(,]\s*)-\s*([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)$/);
                if (negMatch && !/\(-[0-9.]+\)$/.test(beforeStr)) {
                    const prefix = negMatch[1] || '';
                    const base = negMatch[2];
                    const beforeMatch = beforeStr.slice(0, beforeStr.length - negMatch[0].length);
                    const wrapped = beforeMatch + prefix + `(-${base})`;
                    slot.items[curStrIdx] = wrapped + afterStr;
                    if (curStrIdx === cursorItemIdx) cursorCharOffset = wrapped.length;
                }
            }

            const powId = nextId('pow');
            const expSlot = createSlot(`${powId}_exp`, powId, 'exp');
            slotsMap[expSlot.id] = expSlot;

            if (defaultExp !== null) {
                expSlot.items.push(String(defaultExp));
            }

            const node = {
                type: 'pow',
                id: powId,
                parentSlotId: slot.id,
                exp: expSlot
            };

            insertNodeAtCursor(slot, node, defaultExp === null ? expSlot.id : null);
            render();
            notifyChange();
            return node;
        }

        /**
         * Insert Radical (√radicand)
         */
        function insertRadical() {
            const slot = getActiveSlot();
            const sqrtId = nextId('sqrt');
            const radSlot = createSlot(`${sqrtId}_radicand`, sqrtId, 'radicand');
            slotsMap[radSlot.id] = radSlot;

            const node = {
                type: 'sqrt',
                id: sqrtId,
                parentSlotId: slot.id,
                radicand: radSlot
            };

            insertNodeAtCursor(slot, node, radSlot.id);
            render();
            notifyChange();
            return node;
        }

        /**
         * Insert N-th Root (ⁿ√radicand) with two editable slots: degree (deg) and radicand.
         * @param {number|string|null} defaultDegree - e.g. 3 for cube root, or null for custom n
         */
        function insertNthRoot(defaultDegree = null) {
            const slot = getActiveSlot();
            const nthId = nextId('nthroot');
            const degSlot = createSlot(`${nthId}_deg`, nthId, 'deg');
            const radSlot = createSlot(`${nthId}_radicand`, nthId, 'radicand');
            slotsMap[degSlot.id] = degSlot;
            slotsMap[radSlot.id] = radSlot;

            if (defaultDegree !== null && defaultDegree !== undefined && String(defaultDegree).trim() !== '') {
                degSlot.items.push(String(defaultDegree));
            }

            const node = {
                type: 'nthroot',
                id: nthId,
                parentSlotId: slot.id,
                deg: degSlot,
                radicand: radSlot
            };

            insertNodeAtCursor(slot, node, (degSlot.items.length > 0) ? radSlot.id : degSlot.id);
            render();
            notifyChange();
            return node;
        }

        /**
         * Insert an editable boxed coefficient/parameter slot (□)
         */
        function insertParamBox(hint = '') {
            const slot = getActiveSlot();
            const boxId = nextId('box');
            const innerSlot = createSlot(`${boxId}_inner`, boxId, 'box');
            innerSlot.hint = hint ? String(hint) : '';
            slotsMap[innerSlot.id] = innerSlot;

            const node = {
                type: 'box',
                id: boxId,
                parentSlotId: slot.id,
                inner: innerSlot,
                hint: innerSlot.hint
            };

            insertNodeAtCursor(slot, node, innerSlot.id);
            render();
            notifyChange();
            return node;
        }

        /**
         * Insert inline equation '=' separator splitting root expression into editable LHS and RHS slots.
         */
        function insertEquals() {
            const existingEq = rootSlot.items.find(
                item => typeof item === 'object' && item !== null && item.type === 'eq'
            );
            if (existingEq) {
                setCursorToSlotEnd(existingEq.rhs.id);
                render();
                return existingEq;
            }

            const eqId = nextId('eq');
            const lhsSlot = createSlot(`${eqId}_lhs`, eqId, 'lhs');
            const rhsSlot = createSlot(`${eqId}_rhs`, eqId, 'rhs');
            slotsMap[lhsSlot.id] = lhsSlot;
            slotsMap[rhsSlot.id] = rhsSlot;

            lhsSlot.items = rootSlot.items.slice();
            lhsSlot.items.forEach(item => {
                if (typeof item === 'object' && item !== null) {
                    item.parentSlotId = lhsSlot.id;
                }
            });

            const node = {
                type: 'eq',
                id: eqId,
                parentSlotId: 'root',
                lhs: lhsSlot,
                rhs: rhsSlot
            };

            rootSlot.items = [node];
            setCursorToSlotEnd(rhsSlot.id);
            render();
            notifyChange();
            return node;
        }

        function buildTemplateItems(targetSlot, items, firstEditableRef) {
            if (!Array.isArray(items)) return;
            for (const entry of items) {
                if (typeof entry === 'string') {
                    if (entry.length > 0) {
                        const prev = targetSlot.items[targetSlot.items.length - 1];
                        if (typeof prev === 'string') {
                            targetSlot.items[targetSlot.items.length - 1] = prev + entry;
                        } else {
                            targetSlot.items.push(entry);
                        }
                    }
                } else if (entry && typeof entry === 'object') {
                    if (entry.kind === 'box') {
                        const boxId = nextId('box');
                        const innerSlot = createSlot(`${boxId}_inner`, boxId, 'box');
                        innerSlot.hint = entry.hint ? String(entry.hint) : '';
                        slotsMap[innerSlot.id] = innerSlot;
                        if (entry.value) innerSlot.items.push(String(entry.value));
                        if (!firstEditableRef.slotId && isSlotEmpty(innerSlot)) {
                            firstEditableRef.slotId = innerSlot.id;
                        }
                        targetSlot.items.push({
                            type: 'box',
                            id: boxId,
                            parentSlotId: targetSlot.id,
                            inner: innerSlot,
                            hint: innerSlot.hint
                        });
                    } else if (entry.kind === 'frac') {
                        const fracId = nextId('frac');
                        const numSlot = createSlot(`${fracId}_num`, fracId, 'num');
                        const denSlot = createSlot(`${fracId}_den`, fracId, 'den');
                        slotsMap[numSlot.id] = numSlot;
                        slotsMap[denSlot.id] = denSlot;
                        buildTemplateItems(numSlot, entry.num || [], firstEditableRef);
                        buildTemplateItems(denSlot, entry.den || [], firstEditableRef);
                        if (!firstEditableRef.slotId && isSlotEmpty(numSlot)) firstEditableRef.slotId = numSlot.id;
                        if (!firstEditableRef.slotId && isSlotEmpty(denSlot)) firstEditableRef.slotId = denSlot.id;
                        targetSlot.items.push({
                            type: 'frac',
                            id: fracId,
                            parentSlotId: targetSlot.id,
                            num: numSlot,
                            den: denSlot
                        });
                    } else if (entry.kind === 'pow') {
                        const powId = nextId('pow');
                        const expSlot = createSlot(`${powId}_exp`, powId, 'exp');
                        slotsMap[expSlot.id] = expSlot;
                        buildTemplateItems(expSlot, entry.exp || [], firstEditableRef);
                        if (!firstEditableRef.slotId && isSlotEmpty(expSlot)) firstEditableRef.slotId = expSlot.id;
                        targetSlot.items.push({
                            type: 'pow',
                            id: powId,
                            parentSlotId: targetSlot.id,
                            exp: expSlot
                        });
                    } else if (entry.kind === 'sqrt') {
                        const sqrtId = nextId('sqrt');
                        const radSlot = createSlot(`${sqrtId}_radicand`, sqrtId, 'radicand');
                        slotsMap[radSlot.id] = radSlot;
                        buildTemplateItems(radSlot, entry.rad || [], firstEditableRef);
                        if (!firstEditableRef.slotId && isSlotEmpty(radSlot)) firstEditableRef.slotId = radSlot.id;
                        targetSlot.items.push({
                            type: 'sqrt',
                            id: sqrtId,
                            parentSlotId: targetSlot.id,
                            radicand: radSlot
                        });
                    } else if (entry.kind === 'nthroot') {
                        const nthId = nextId('nthroot');
                        const degSlot = createSlot(`${nthId}_deg`, nthId, 'deg');
                        const radSlot = createSlot(`${nthId}_radicand`, nthId, 'radicand');
                        slotsMap[degSlot.id] = degSlot;
                        slotsMap[radSlot.id] = radSlot;
                        buildTemplateItems(degSlot, entry.deg || [], firstEditableRef);
                        buildTemplateItems(radSlot, entry.rad || [], firstEditableRef);
                        if (!firstEditableRef.slotId && isSlotEmpty(degSlot)) firstEditableRef.slotId = degSlot.id;
                        if (!firstEditableRef.slotId && isSlotEmpty(radSlot)) firstEditableRef.slotId = radSlot.id;
                        targetSlot.items.push({
                            type: 'nthroot',
                            id: nthId,
                            parentSlotId: targetSlot.id,
                            deg: degSlot,
                            radicand: radSlot
                        });
                    }
                }
            }
        }

        /**
         * Clear current editor and inject a structured AST template with empty parameter slots.
         */
        function loadTemplate(templateItems) {
            rootSlot.items = [];
            slotsMap = { 'root': rootSlot };
            const firstEditableRef = { slotId: null };
            buildTemplateItems(rootSlot, templateItems, firstEditableRef);
            setCursorToSlotEnd(firstEditableRef.slotId || 'root');
            render();
            notifyChange();
            return serialize();
        }

        function deleteFromStringPrefix(before) {
            for (const fn of ATOMIC_FUNCTIONS) {
                if (before.endsWith(fn)) {
                    return before.slice(0, -fn.length);
                }
            }
            if (/\s[+\-*/=×÷−]\s$/.test(before)) {
                return before.slice(0, -3);
            }
            const constMatch = before.match(/(^|[^a-zA-Z0-9_])(pi|ans)$/);
            if (constMatch) {
                return before.slice(0, -constMatch[2].length);
            }
            return before.slice(0, -1);
        }

        /**
         * Atomic Deletion (DEL & Backspace) at exact cursor position
         */
        function deleteAtomic() {
            const slot = getActiveSlot();
            mergeSlotStrings(slot);

            if (slot.items.length > 0) {
                // Case 1: Cursor inside a string with charOffset > 0
                if (cursorItemIdx < slot.items.length && typeof slot.items[cursorItemIdx] === 'string' && cursorCharOffset > 0) {
                    const str = slot.items[cursorItemIdx];
                    const before = str.slice(0, cursorCharOffset);
                    const after = str.slice(cursorCharOffset);
                    const newBefore = deleteFromStringPrefix(before);
                    const combined = newBefore + after;
                    if (combined.length === 0) {
                        slot.items.splice(cursorItemIdx, 1);
                        cursorCharOffset = 0;
                    } else {
                        slot.items[cursorItemIdx] = combined;
                        cursorCharOffset = newBefore.length;
                    }
                    mergeSlotStrings(slot);
                    render();
                    notifyChange();
                    return true;
                }

                // Case 2: Cursor at boundary immediately after an item (cursorItemIdx > 0)
                if (cursorItemIdx > 0) {
                    const prevIdx = cursorItemIdx - 1;
                    const prev = slot.items[prevIdx];
                    if (typeof prev === 'string' && prev.length > 0) {
                        const newPrev = deleteFromStringPrefix(prev);
                        if (newPrev.length === 0) {
                            slot.items.splice(prevIdx, 1);
                            cursorItemIdx = prevIdx;
                            cursorCharOffset = 0;
                        } else {
                            slot.items[prevIdx] = newPrev;
                            cursorItemIdx = prevIdx;
                            cursorCharOffset = newPrev.length;
                        }
                        mergeSlotStrings(slot);
                        render();
                        notifyChange();
                        return true;
                    } else if (typeof prev === 'object' && prev !== null) {
                        const subSlots = getChildSlotsOfNode(prev);
                        const lastSubSlot = subSlots[subSlots.length - 1];
                        if (lastSubSlot && isSlotEmpty(lastSubSlot)) {
                            slot.items.splice(prevIdx, 1);
                            removeSlotsFromMap(subSlots);
                            cursorItemIdx = prevIdx;
                            cursorCharOffset = 0;
                            mergeSlotStrings(slot);
                            render();
                            notifyChange();
                            return true;
                        } else if (lastSubSlot) {
                            setCursorToSlotEnd(lastSubSlot.id);
                            render();
                            return true;
                        }
                    }
                }
            }

            // 2. Slot is EMPTY (or cursor at start of empty non-root slot): Cleanly unwrap or remove parent structure!
            if (slot.id !== 'root' && isSlotEmpty(slot)) {
                const parentNodeId = slot.parentNode;
                const parentContainerSlotId = findParentSlotIdOfNode(parentNodeId);
                const parentContainer = slotsMap[parentContainerSlotId] || rootSlot;

                const nodeIdx = parentContainer.items.findIndex(
                    item => typeof item === 'object' && item !== null && item.id === parentNodeId
                );

                if (nodeIdx >= 0) {
                    const node = parentContainer.items[nodeIdx];
                    const childSlots = getChildSlotsOfNode(node);

                    if (node.type === 'eq') {
                        const keptSlot = (slot.id === node.rhs.id) ? node.lhs : node.rhs;
                        const restoredItems = (keptSlot && Array.isArray(keptSlot.items)) ? keptSlot.items.slice() : [];
                        restoredItems.forEach(it => {
                            if (typeof it === 'object' && it !== null) {
                                it.parentSlotId = parentContainer.id;
                            }
                        });
                        parentContainer.items.splice(nodeIdx, 1, ...restoredItems);
                        removeSlotsFromMap(childSlots);
                        setCursorToSlotEnd(parentContainer.id);
                        render();
                        notifyChange();
                        return true;
                    }

                    parentContainer.items.splice(nodeIdx, 1);
                    removeSlotsFromMap(childSlots);

                    activeSlotId = parentContainer.id;
                    cursorItemIdx = nodeIdx;
                    cursorCharOffset = 0;
                    mergeSlotStrings(parentContainer);
                    render();
                    notifyChange();
                    return true;
                }
            }

            return false;
        }

        function getChildSlotsOfNode(node) {
            const res = [];
            if (!node) return res;
            if (node.whole) res.push(node.whole);
            if (node.num) res.push(node.num);
            if (node.den) res.push(node.den);
            if (node.exp) res.push(node.exp);
            if (node.deg) res.push(node.deg);
            if (node.radicand) res.push(node.radicand);
            if (node.inner) res.push(node.inner);
            if (node.lhs) res.push(node.lhs);
            if (node.rhs) res.push(node.rhs);
            return res;
        }

        function isSlotEmpty(slot) {
            return !slot || slot.items.length === 0 || (slot.items.length === 1 && slot.items[0] === '');
        }

        function findParentSlotIdOfNode(nodeId) {
            for (const sId in slotsMap) {
                const s = slotsMap[sId];
                if (s.items.some(item => typeof item === 'object' && item !== null && item.id === nodeId)) {
                    return s.id;
                }
            }
            return 'root';
        }

        function removeSlotsFromMap(slotList) {
            slotList.forEach(s => {
                delete slotsMap[s.id];
            });
        }

        /**
         * Clear all contents
         */
        function clear() {
            rootSlot.items = [];
            slotsMap = { 'root': rootSlot };
            activeSlotId = 'root';
            cursorItemIdx = 0;
            cursorCharOffset = 0;
            render();
            notifyChange();
        }

        /**
         * Toggle Sign (±) in current active slot
         */
        function toggleSign() {
            const slot = getActiveSlot();
            if (slot.items.length === 0) {
                slot.items.push('(-');
                setCursorToSlotEnd(slot.id);
                render();
                notifyChange();
                return;
            }
            const lastIdx = slot.items.length - 1;
            const last = slot.items[lastIdx];
            if (typeof last === 'string') {
                if (/\(-([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)\)$/.test(last)) {
                    slot.items[lastIdx] = last.replace(/\(-([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)\)$/, '$1');
                } else if (/(^|[+*/(,]\s*)-\s*([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)$/.test(last)) {
                    slot.items[lastIdx] = last.replace(/(^|[+*/(,]\s*)-\s*([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)$/, '$1$2');
                } else if (/(^|[+*/(,]\s*)([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)$/.test(last)) {
                    slot.items[lastIdx] = last.replace(/(^|[+*/(,]\s*)([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)$/, '$1(-$2)');
                } else if (last.endsWith('(-')) {
                    slot.items[lastIdx] = last.slice(0, -2);
                    if (!slot.items[lastIdx]) slot.items.pop();
                } else {
                    slot.items[lastIdx] = last + '(-';
                }
            } else {
                slot.items.push('(-');
            }
            setCursorToSlotEnd(slot.id);
            render();
            notifyChange();
        }

        /**
         * Insert string or parsed number/fraction/mixed number
         */
        function insertParsed(str) {
            if (!str) return;
            const text = String(str).trim();
            if (text.includes('=') && rootSlot.items.length === 0) {
                const eqIdx = text.indexOf('=');
                const lhsText = text.slice(0, eqIdx).trim();
                const rhsText = text.slice(eqIdx + 1).trim();
                if (lhsText) rootSlot.items.push(lhsText);
                const eqNode = insertEquals();
                if (rhsText) {
                    eqNode.rhs.items.push(rhsText);
                }
                setCursorToSlotEnd(eqNode.rhs.id);
                render();
                notifyChange();
                return;
            }
            // Check mixed fraction format: "5 1/2"
            const mixedMatch = text.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
            if (mixedMatch) {
                const node = insertMixedFraction();
                node.whole.items = [mixedMatch[1]];
                node.num.items = [mixedMatch[2]];
                node.den.items = [mixedMatch[3]];
                setCursorToSlotEnd(node.den.id);
                render();
                notifyChange();
                return;
            }
            // Check fraction format: "11/2"
            const fracMatch = text.match(/^(\d+)\s*\/\s*(\d+)$/);
            if (fracMatch) {
                const node = insertFraction();
                node.num.items = [fracMatch[1]];
                node.den.items = [fracMatch[2]];
                setCursorToSlotEnd(node.den.id);
                render();
                notifyChange();
                return;
            }
            insertToken(text);
        }

        /**
         * Set complete expression (clears first)
         */
        function setExpression(expr) {
            clear();
            if (expr) {
                insertParsed(expr);
            }
        }

        /**
         * Check if editor is visually empty
         */
        function isEmpty() {
            return isSlotEmpty(rootSlot);
        }

        /**
         * Serialize AST cleanly to standard algebraic syntax for MathCore
         * Mixed numbers e.g. 5 1/2 serialize to ((5) + ((1)/(2)))
         * Stacked fractions serialize to ((num) / (den))
         * Exponents serialize to ^(exp)
         * Radicals serialize to sqrt(radicand)
         */
        function serializeSlot(slot) {
            if (!slot || !slot.items) return '';
            let out = '';
            for (let i = 0; i < slot.items.length; i++) {
                const item = slot.items[i];
                if (typeof item === 'string') {
                    out += item;
                } else if (typeof item === 'object' && item !== null) {
                    if (item.type === 'frac') {
                        const numStr = serializeSlot(item.num).trim() || '0';
                        const denStr = serializeSlot(item.den).trim() || '1';
                        out += `((${numStr}) / (${denStr}))`;
                    } else if (item.type === 'mixed') {
                        const wholeStr = serializeSlot(item.whole).trim() || '0';
                        const numStr = serializeSlot(item.num).trim() || '0';
                        const denStr = serializeSlot(item.den).trim() || '1';
                        out += `((${wholeStr}) + ((${numStr}) / (${denStr})))`;
                    } else if (item.type === 'pow') {
                        const expStr = serializeSlot(item.exp).trim() || '1';
                        out += `^(${expStr})`;
                    } else if (item.type === 'sqrt') {
                        const radStr = serializeSlot(item.radicand).trim() || '0';
                        out += `sqrt(${radStr})`;
                    } else if (item.type === 'nthroot') {
                        const degStr = serializeSlot(item.deg).trim() || '2';
                        const radStr = serializeSlot(item.radicand).trim() || '0';
                        out += `nthRoot(${radStr}, ${degStr})`;
                    } else if (item.type === 'box') {
                        const boxStr = serializeSlot(item.inner).trim();
                        if (boxStr) out += `(${boxStr})`;
                    } else if (item.type === 'eq') {
                        const lStr = serializeSlot(item.lhs).trim();
                        const rStr = serializeSlot(item.rhs).trim();
                        out += `${lStr} = ${rStr}`;
                    }
                }
            }
            return out;
        }

        function serialize() {
            return serializeSlot(rootSlot).trim();
        }

        /**
         * Compute nested fraction depth across AST slots (0 = no fractions, 1 = single fraction, 2+ = nested)
         */
        function getFractionDepth(slot = rootSlot) {
            if (!slot || !Array.isArray(slot.items)) return 0;
            let maxDepth = 0;
            for (const item of slot.items) {
                if (typeof item === 'object' && item !== null) {
                    if (item.type === 'frac' || item.type === 'mixed') {
                        const childDepth = Math.max(
                            item.whole ? getFractionDepth(item.whole) : 0,
                            getFractionDepth(item.num),
                            getFractionDepth(item.den)
                        );
                        maxDepth = Math.max(maxDepth, 1 + childDepth);
                    } else {
                        for (const cs of getNodeChildSlotsInOrder(item)) {
                            maxDepth = Math.max(maxDepth, getFractionDepth(cs));
                        }
                    }
                }
            }
            return maxDepth;
        }

        function setThousandsSeparator(enabled) {
            thousandsEnabled = Boolean(enabled);
            render();
        }

        function isThousandsSeparatorEnabled() {
            return thousandsEnabled;
        }

        function escapeEditorText(str) {
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        }

        function renderTextWithThousands(rawStr, caretSplitIdx = -1, caretHtml = '') {
            const str = String(rawStr || '');
            if (!thousandsEnabled) {
                if (caretSplitIdx >= 0) {
                    const split = Math.max(0, Math.min(str.length, caretSplitIdx));
                    const leftStr = str.slice(0, split);
                    const rightStr = str.slice(split);
                    let html = '';
                    if (leftStr) html += `<span class="vmath-text">${escapeEditorText(leftStr)}</span>`;
                    html += caretHtml;
                    if (rightStr) html += `<span class="vmath-text">${escapeEditorText(rightStr)}</span>`;
                    return html;
                }
                return str ? `<span class="vmath-text">${escapeEditorText(str)}</span>` : '';
            }

            const sepPositions = new Set();
            const tokenRe = /(\.\d+|[A-Za-z_]\w*|\d+)/g;
            let match;
            while ((match = tokenRe.exec(str)) !== null) {
                const tok = match[0];
                if (tok[0] === '.' || !/^\d+$/.test(tok)) continue;
                if (tok.length < 4) continue;
                const start = match.index;
                for (let k = tok.length - 3; k > 0; k -= 3) {
                    sepPositions.add(start + k);
                }
            }

            let html = '';
            let buf = '';
            const flushBuf = () => {
                if (buf) {
                    html += `<span class="vmath-text">${escapeEditorText(buf)}</span>`;
                    buf = '';
                }
            };

            const split = caretSplitIdx >= 0 ? Math.max(0, Math.min(str.length, caretSplitIdx)) : -1;
            for (let pos = 0; pos <= str.length; pos++) {
                if (pos === split) {
                    flushBuf();
                    html += caretHtml;
                }
                if (pos < str.length) {
                    if (sepPositions.has(pos) && pos > 0) {
                        flushBuf();
                        html += '<span class="thousand-sep" aria-hidden="true">\u2009</span>';
                    }
                    buf += str[pos];
                }
            }
            flushBuf();
            return html;
        }

        /**
         * Render HTML structure
         */
        function renderSlotHtml(slot, isRoot = false) {
            mergeSlotStrings(slot);
            const isActive = slot.id === activeSlotId;
            const caretHtml = isActive ? '<span class="vmath-caret" aria-hidden="true"></span>' : '';
            let innerHtml = '';
            let caretRendered = false;

            for (let i = 0; i < slot.items.length; i++) {
                const item = slot.items[i];
                if (typeof item === 'string') {
                    if (isActive && !caretRendered && cursorItemIdx === i) {
                        innerHtml += renderTextWithThousands(item, cursorCharOffset, caretHtml);
                        caretRendered = true;
                    } else {
                        innerHtml += renderTextWithThousands(item);
                    }
                } else if (typeof item === 'object' && item !== null) {
                    if (isActive && !caretRendered && cursorItemIdx === i && cursorCharOffset === 0) {
                        innerHtml += caretHtml;
                        caretRendered = true;
                    }
                    if (item.type === 'frac') {
                        innerHtml += `
                            <span class="vmath-frac" data-node-id="${item.id}">
                                ${renderSlotHtml(item.num)}
                                <span class="vmath-frac-bar"></span>
                                ${renderSlotHtml(item.den)}
                            </span>
                        `;
                    } else if (item.type === 'mixed') {
                        innerHtml += `
                            <span class="vmath-mixed" data-node-id="${item.id}">
                                ${renderSlotHtml(item.whole)}
                                <span class="vmath-frac">
                                    ${renderSlotHtml(item.num)}
                                    <span class="vmath-frac-bar"></span>
                                    ${renderSlotHtml(item.den)}
                                </span>
                            </span>
                        `;
                    } else if (item.type === 'pow') {
                        innerHtml += `
                            <sup class="vmath-pow" data-node-id="${item.id}">
                                ${renderSlotHtml(item.exp)}
                            </sup>
                        `;
                    } else if (item.type === 'sqrt') {
                        innerHtml += `
                            <span class="vmath-sqrt" data-node-id="${item.id}">
                                <span class="vmath-radical-symbol">√</span>
                                <span class="vmath-radicand-wrap">
                                    <span class="vmath-radicand-overline"></span>
                                    ${renderSlotHtml(item.radicand)}
                                </span>
                            </span>
                        `;
                    } else if (item.type === 'nthroot') {
                        innerHtml += `
                            <span class="vmath-nthroot" data-node-id="${item.id}">
                                <sup class="vmath-root-deg">${renderSlotHtml(item.deg)}</sup>
                                <span class="vmath-radical-symbol">√</span>
                                <span class="vmath-radicand-wrap">
                                    <span class="vmath-radicand-overline"></span>
                                    ${renderSlotHtml(item.radicand)}
                                </span>
                            </span>
                        `;
                    } else if (item.type === 'box') {
                        innerHtml += `
                            <span class="vmath-box-node" data-node-id="${item.id}">
                                ${renderSlotHtml(item.inner)}
                            </span>
                        `;
                    } else if (item.type === 'eq') {
                        innerHtml += `
                            <span class="vmath-eq-node" data-node-id="${item.id}">
                                ${renderSlotHtml(item.lhs)}<span class="vmath-eq-op"> = </span>${renderSlotHtml(item.rhs)}
                            </span>
                        `;
                    }
                }
            }

            if (isActive && !caretRendered) {
                innerHtml += caretHtml;
            }

            if (isRoot) {
                const activeClass = isActive ? ' is-active-slot' : '';
                const fracDepth = getFractionDepth(rootSlot);
                const depthClass = fracDepth >= 3 ? ' vmath-depth-3' : (fracDepth === 2 ? ' vmath-depth-2' : '');
                return `<div class="vmath-root-slot${activeClass}${depthClass}" data-slot-id="${slot.id}">${innerHtml || '<span class="vmath-placeholder">&nbsp;</span>'}</div>`;
            }

            const slotTypeClass = ` vmath-${slot.slotType || 'box'}`;
            const activeClass = isActive ? ' is-active-slot' : '';
            const hintAttr = (slot.hint && isSlotEmpty(slot))
                ? ` data-hint="${String(slot.hint).replace(/"/g, '&quot;')}"`
                : '';
            return `<span class="vmath-slot${slotTypeClass}${activeClass}" data-slot-id="${slot.id}"${hintAttr}>${innerHtml}</span>`;
        }

        function renderHtml() {
            return renderSlotHtml(rootSlot, true);
        }

        function render() {
            if (containerElement) {
                const fracDepth = getFractionDepth(rootSlot);
                if (containerElement.classList) {
                    containerElement.classList.toggle('vmath-depth-2', fracDepth === 2);
                    containerElement.classList.toggle('vmath-depth-3', fracDepth >= 3);
                }
                containerElement.innerHTML = renderHtml();
            }
        }

        function init(container, onChange) {
            containerElement = container;
            changeCallback = onChange;
            if (containerElement && !containerElement.dataset.vmeClickBound) {
                containerElement.dataset.vmeClickBound = '1';
                containerElement.addEventListener('click', (event) => {
                    const slotEl = event && event.target && typeof event.target.closest === 'function'
                        ? event.target.closest('[data-slot-id]')
                        : null;
                    if (slotEl && containerElement.contains(slotEl)) {
                        setActiveSlot(slotEl.dataset.slotId, event);
                    }
                });
            }
            render();
        }

        return {
            init,
            insertToken,
            insertSmartParen,
            insertParsed,
            setExpression,
            toggleSign,
            insertFraction,
            insertMixedFraction,
            insertExponent,
            insertRadical,
            insertNthRoot,
            insertParamBox,
            insertEquals,
            loadTemplate,
            deleteAtomic,
            navigateLeft,
            navigateRight,
            setActiveSlot,
            clear,
            isEmpty,
            serialize,
            renderHtml,
            render,
            setChangeCallback,
            setThousandsSeparator,
            isThousandsSeparatorEnabled,
            getFractionDepth,
            getActiveSlotId: () => activeSlotId
        };
    }

    // Default global singleton instance
    const defaultInstance = createEditor();

    return {
        create: createEditor,
        default: defaultInstance,
        init: defaultInstance.init,
        insertToken: defaultInstance.insertToken,
        insertSmartParen: defaultInstance.insertSmartParen,
        insertParsed: defaultInstance.insertParsed,
        setExpression: defaultInstance.setExpression,
        toggleSign: defaultInstance.toggleSign,
        insertFraction: defaultInstance.insertFraction,
        insertMixedFraction: defaultInstance.insertMixedFraction,
        insertExponent: defaultInstance.insertExponent,
        insertRadical: defaultInstance.insertRadical,
        insertNthRoot: defaultInstance.insertNthRoot,
        insertParamBox: defaultInstance.insertParamBox,
        insertEquals: defaultInstance.insertEquals,
        loadTemplate: defaultInstance.loadTemplate,
        deleteAtomic: defaultInstance.deleteAtomic,
        navigateLeft: defaultInstance.navigateLeft,
        navigateRight: defaultInstance.navigateRight,
        getFractionDepth: defaultInstance.getFractionDepth,
        setActiveSlot: function (slotId, e) {
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            return defaultInstance.setActiveSlot(slotId);
        },
        setThousandsSeparator: defaultInstance.setThousandsSeparator,
        isThousandsSeparatorEnabled: defaultInstance.isThousandsSeparatorEnabled,
        clear: defaultInstance.clear,
        isEmpty: defaultInstance.isEmpty,
        serialize: defaultInstance.serialize,
        renderHtml: defaultInstance.renderHtml,
        render: defaultInstance.render,
        getActiveSlotId: defaultInstance.getActiveSlotId
    };
}));
