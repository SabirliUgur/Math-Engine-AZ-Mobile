/**
 * VisualCharts v3.0.0 — Live 2D Geometry Drawings & Statistical Distribution Charts
 * Renders dynamic SVG diagrams for geometric shapes (with side lengths, heights, angles)
 * and interactive statistical bar charts with mean line indicator for Math Engine AZ.
 * Zero external dependencies.
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.VisualCharts = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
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


    function formatVal(v) {
        if (v === undefined || v === null || isNaN(v)) return '';
        const n = parseFloat(v);
        if (Number.isInteger(n)) return String(n);
        return parseFloat(n.toFixed(2)).toString();
    }

    function getActiveLang(explicitLang) {
        if (explicitLang === 'en' || explicitLang === 'az') return explicitLang;
        if (typeof window !== 'undefined' && window.I18n && typeof window.I18n.getLanguage === 'function') {
            return window.I18n.getLanguage();
        }
        if (typeof localStorage !== 'undefined') {
            try {
                const s = localStorage.getItem('math_engine_az_lang');
                if (s === 'en' || s === 'az') return s;
            } catch (e) {}
        }
        return 'az';
    }

    const SOLID_SHAPES_3D = ['cube', 'cuboid', 'cylinder', 'cone', 'pyramid', 'frustum', 'sphere'];

    function renderSolid2DCrossSection(shapeKey, vals, accent, accentFill, guideCol, textCol, textSec, fontMono, lang) {
        switch (shapeKey) {
            case 'cube': {
                const aNum = parseFloat(vals.a);
                const aVal = formatVal(vals.a) || 'a';
                const dVal = (!isNaN(aNum) && aNum > 0) ? formatVal(aNum * Math.SQRT2) : 'a√2';
                return `
                    <rect x="140" y="68" width="120" height="120" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" />
                    <path d="M 140 176 L 152 176 L 152 188" fill="none" stroke="${guideCol}" stroke-width="1.5" />
                    <line x1="140" y1="188" x2="260" y2="68" stroke="${guideCol}" stroke-width="1.8" stroke-dasharray="4 3" />
                    <text x="200" y="212" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <text x="128" y="132" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="end">a = ${aVal}</text>
                    <text x="206" y="122" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">d = ${dVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u14', 'Cube', 'Kub', lang)} (2D): d = a√2</text>
                `;
            }
            case 'cuboid': {
                const aNum = parseFloat(vals.a);
                const cNum = parseFloat(vals.c);
                const aVal = formatVal(vals.a) || 'a';
                const bVal = formatVal(vals.b) || 'b';
                const cVal = formatVal(vals.c) || 'c';
                const dVal = (!isNaN(aNum) && !isNaN(cNum) && aNum > 0 && cNum > 0) ? formatVal(Math.hypot(aNum, cNum)) : '√(a²+c²)';
                return `
                    <rect x="115" y="72" width="170" height="116" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" />
                    <path d="M 115 176 L 127 176 L 127 188" fill="none" stroke="${guideCol}" stroke-width="1.5" />
                    <line x1="115" y1="188" x2="285" y2="72" stroke="${guideCol}" stroke-width="1.8" stroke-dasharray="4 3" />
                    <text x="200" y="212" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <text x="102" y="135" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="end">c = ${cVal}</text>
                    <text x="206" y="124" fill="${guideCol}" font-family="${fontMono}" font-size="11" font-weight="600">d = ${dVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u15', 'Rectangular Prism', 'Düzbucaqlı Paralelepiped', lang)} (2D): b = ${bVal}</text>
                `;
            }
            case 'cylinder': {
                const rNum = parseFloat(vals.r);
                const rVal = formatVal(vals.r) || 'r';
                const dVal = (!isNaN(rNum) && rNum > 0) ? formatVal(2 * rNum) : '2r';
                const hVal = formatVal(vals.h) || 'h';
                return `
                    <rect x="135" y="72" width="130" height="120" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" />
                    <line x1="200" y1="72" x2="200" y2="192" stroke="${guideCol}" stroke-width="1.8" stroke-dasharray="4 3" />
                    <path d="M 200 180 L 212 180 L 212 192" fill="none" stroke="${guideCol}" stroke-width="1.5" />
                    <line x1="200" y1="192" x2="265" y2="192" stroke="${accent}" stroke-width="2.2" />
                    <text x="208" y="135" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">h = ${hVal}</text>
                    <text x="232" y="212" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">r = ${rVal}</text>
                    <text x="200" y="60" fill="${textSec}" font-family="${fontMono}" font-size="11" font-weight="600" text-anchor="middle">2r = ${dVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u16', 'Cylinder', 'Silindr', lang)} (2D): S = 2r · h</text>
                `;
            }
            case 'cone': {
                const rNum = parseFloat(vals.r);
                const hNum = parseFloat(vals.h);
                const rVal = formatVal(vals.r) || 'r';
                const hVal = formatVal(vals.h) || 'h';
                const lVal = (!isNaN(rNum) && !isNaN(hNum) && rNum > 0 && hNum > 0) ? formatVal(Math.hypot(rNum, hNum)) : '√(r²+h²)';
                return `
                    <polygon points="200,58 122,194 278,194" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" />
                    <line x1="200" y1="58" x2="200" y2="194" stroke="${guideCol}" stroke-width="2" stroke-dasharray="4 3" />
                    <path d="M 200 182 L 212 182 L 212 194" fill="none" stroke="${guideCol}" stroke-width="1.5" />
                    <text x="208" y="132" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">h = ${hVal}</text>
                    <text x="239" y="214" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">r = ${rVal}</text>
                    <text x="250" y="118" fill="${accent}" font-family="${fontMono}" font-size="12" font-weight="600">l = ${lVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u18', 'Cone', 'Konus', lang)} (2D): l² = r² + h²</text>
                `;
            }
            case 'pyramid': {
                const aNum = parseFloat(vals.a);
                const hNum = parseFloat(vals.h);
                const aVal = formatVal(vals.a) || 'a';
                const hVal = formatVal(vals.h) || 'h';
                const lVal = (!isNaN(aNum) && !isNaN(hNum) && aNum > 0 && hNum > 0) ? formatVal(Math.hypot(aNum / 2, hNum)) : 'l';
                return `
                    <polygon points="200,58 122,194 278,194" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" />
                    <line x1="200" y1="58" x2="200" y2="194" stroke="${guideCol}" stroke-width="2" stroke-dasharray="4 3" />
                    <path d="M 200 182 L 212 182 L 212 194" fill="none" stroke="${guideCol}" stroke-width="1.5" />
                    <text x="208" y="132" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">h = ${hVal}</text>
                    <text x="200" y="215" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <text x="250" y="118" fill="${accent}" font-family="${fontMono}" font-size="12" font-weight="600">l = ${lVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u19', 'Square Pyramid', 'Düzgün Dördbucaqlı Piramida', lang)} (2D)</text>
                `;
            }
            case 'frustum': {
                const RNum = parseFloat(vals.R);
                const rNum = parseFloat(vals.r);
                const hNum = parseFloat(vals.h);
                const RVal = formatVal(vals.R) || 'R';
                const rVal = formatVal(vals.r) || 'r';
                const hVal = formatVal(vals.h) || 'h';
                const lVal = (!isNaN(RNum) && !isNaN(rNum) && !isNaN(hNum) && hNum > 0) ? formatVal(Math.hypot(Math.abs(RNum - rNum), hNum)) : 'l';
                return `
                    <polygon points="150,72 250,72 290,194 110,194" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" />
                    <line x1="200" y1="72" x2="200" y2="194" stroke="${guideCol}" stroke-width="2" stroke-dasharray="4 3" />
                    <path d="M 200 182 L 212 182 L 212 194" fill="none" stroke="${guideCol}" stroke-width="1.5" />
                    <text x="208" y="138" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">h = ${hVal}</text>
                    <text x="200" y="62" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">2r (r = ${rVal})</text>
                    <text x="200" y="215" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">2R (R = ${RVal})</text>
                    <text x="282" y="132" fill="${accent}" font-family="${fontMono}" font-size="12" font-weight="600">l = ${lVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u20', 'Conical Frustum', 'Kəsik Konus', lang)} (2D)</text>
                `;
            }
            case 'sphere': {
                const rNum = parseFloat(vals.r);
                const rVal = formatVal(vals.r) || 'r';
                const dVal = (!isNaN(rNum) && rNum > 0) ? formatVal(2 * rNum) : '2r';
                return `
                    <circle cx="200" cy="132" r="76" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" />
                    <line x1="124" y1="132" x2="276" y2="132" stroke="${textSec}" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.6" />
                    <circle cx="200" cy="132" r="4" fill="${accent}" />
                    <line x1="200" y1="132" x2="276" y2="132" stroke="${guideCol}" stroke-width="2.4" />
                    <text x="238" y="122" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">r = ${rVal}</text>
                    <text x="200" y="226" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">d = ${dVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u17', 'Sphere', 'Kürə', lang)} (2D): S = πr²</text>
                `;
            }
            default:
                return '';
        }
    }

    /**
     * Render dynamic 2D/3D Geometric Diagram SVG
     */
    function renderGeometry(shapeKey, modeId, vals = {}, lang, viewMode = '3d') {
        if (!shapeKey) return '';

        const w = 400;
        const h = 280;
        let content = '';

        const accent = 'var(--accent, #4F46E5)';
        const accentFill = 'rgba(79, 70, 229, 0.12)';
        const textCol = 'var(--text, #0F172A)';
        const textSec = 'var(--text-sec, #475569)';
        const guideCol = '#10B981'; // emerald for height/special
        const fontMono = "'JetBrains Mono', monospace";

        switch (shapeKey) {
            case 'circle': {
                const rVal = formatVal(vals.r) || 'r';
                content = `
                    <circle cx="200" cy="140" r="85" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" />
                    <!-- Center Point -->
                    <circle cx="200" cy="140" r="4.5" fill="${accent}" />
                    <!-- Radius Line -->
                    <line x1="200" y1="140" x2="285" y2="140" stroke="${guideCol}" stroke-width="2" stroke-linecap="round" />
                    <circle cx="285" cy="140" r="3" fill="${guideCol}" />
                    <!-- Label -->
                    <text x="242" y="132" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">r = ${rVal}</text>
                    <text x="200" y="248" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u1', 'Circle', 'Dairə', (typeof lang !== 'undefined' ? lang : undefined))} · O(0,0)</text>
                `;
                break;
            }

            case 'square': {
                const aVal = formatVal(vals.a) || 'a';
                content = `
                    <!-- Square Polygon -->
                    <rect x="130" y="65" width="140" height="140" rx="4" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" />
                    <!-- Right Angle Symbol at bottom-left -->
                    <path d="M 130 190 L 145 190 L 145 205" fill="none" stroke="${accent}" stroke-width="1.5" />
                    <circle cx="137" cy="198" r="1.5" fill="${accent}" />
                    <!-- Side a (Bottom) -->
                    <text x="200" y="225" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <!-- Side a (Left) -->
                    <text x="115" y="140" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <!-- Diagonal Dashed Line -->
                    <line x1="130" y1="205" x2="270" y2="65" stroke="${guideCol}" stroke-width="1.8" stroke-dasharray="4 3" />
                    <text x="215" y="125" fill="${guideCol}" font-family="${fontMono}" font-size="11" font-weight="600">d = a√2</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u2', 'Square', 'Kvadrat', (typeof lang !== 'undefined' ? lang : undefined))}</text>
                `;
                break;
            }

            case 'rectangle': {
                const aVal = formatVal(vals.a) || 'a';
                const bVal = formatVal(vals.b) || 'b';
                content = `
                    <!-- Rectangle Polygon -->
                    <rect x="110" y="80" width="180" height="110" rx="4" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" />
                    <!-- Right Angle Symbol -->
                    <path d="M 110 175 L 125 175 L 125 190" fill="none" stroke="${accent}" stroke-width="1.5" />
                    <!-- Side a (Bottom) -->
                    <text x="200" y="212" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <!-- Side b (Left) -->
                    <text x="95" y="140" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">b = ${bVal}</text>
                    <!-- Diagonal Line -->
                    <line x1="110" y1="190" x2="290" y2="80" stroke="${guideCol}" stroke-width="1.8" stroke-dasharray="4 3" />
                    <text x="215" y="130" fill="${guideCol}" font-family="${fontMono}" font-size="11" font-weight="600">d = √(a²+b²)</text>
                    <text x="200" y="250" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u3', 'Rectangle', 'Düzbucaqlı', (typeof lang !== 'undefined' ? lang : undefined))}</text>
                `;
                break;
            }

            case 'triangle': {
                if (modeId === 'right' || modeId === 'right_hyp') {
                    let a = vals.a;
                    let b = vals.b;
                    let c = vals.c !== undefined ? vals.c : vals.hyp;
                    if (c === undefined && a !== undefined && b !== undefined) {
                        c = Math.round(Math.sqrt(a * a + b * b) * 1000) / 1000;
                    } else if (b === undefined && a !== undefined && c !== undefined && c > a) {
                        b = Math.round(Math.sqrt(c * c - a * a) * 1000) / 1000;
                    }
                    const aVal = formatVal(a) || 'a';
                    const bVal = formatVal(b) || 'b';
                    const cVal = formatVal(c) || 'c';
                    content = `
                        <!-- Right Triangle: corner at (110, 200) -->
                        <polygon points="110,70 110,200 290,200" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" />
                        <!-- Right Angle Marker -->
                        <rect x="110" y="185" width="15" height="15" fill="none" stroke="${accent}" stroke-width="1.5" />
                        <!-- Leg a (Bottom) -->
                        <text x="200" y="220" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">${ui('u4', 'Leg a', 'Katet a', (typeof lang !== 'undefined' ? lang : undefined))} = ${aVal}</text>
                        <!-- Leg b (Left) -->
                        <text x="95" y="140" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">${ui('u5', 'Leg b', 'Katet b', (typeof lang !== 'undefined' ? lang : undefined))} = ${bVal}</text>
                        <!-- Hypotenuse c -->
                        <text x="215" y="125" fill="${guideCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">${ui('u6', 'Hypotenuse c', 'Hipotenuz c', (typeof lang !== 'undefined' ? lang : undefined))} = ${cVal}</text>
                        <!-- Alpha arc -->
                        <path d="M 260 200 A 30 30 0 0 0 270 185" fill="none" stroke="${guideCol}" stroke-width="1.5" />
                        <text x="250" y="195" fill="${guideCol}" font-size="11" font-weight="bold">α</text>
                        <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u7', 'Right Triangle', 'Düzbucaqlı Üçbucaq', (typeof lang !== 'undefined' ? lang : undefined))}</text>
                    `;
                } else if (modeId === 'bh') {
                    const baseVal = formatVal(vals.base) || 'a';
                    const hVal = formatVal(vals.h) || 'h';
                    content = `
                        <!-- Triangle with base and height -->
                        <polygon points="90,200 310,200 200,65" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" />
                        <!-- Altitude h (dashed) -->
                        <line x1="200" y1="65" x2="200" y2="200" stroke="${guideCol}" stroke-width="2" stroke-dasharray="4 3" />
                        <!-- Right angle box at foot of altitude -->
                        <path d="M 200 188 L 212 188 L 212 200" fill="none" stroke="${guideCol}" stroke-width="1.3" />
                        <!-- Labels -->
                        <text x="215" y="140" fill="${guideCol}" font-family="${fontMono}" font-size="13" font-weight="600">h = ${hVal}</text>
                        <text x="200" y="222" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">${ui('u8', 'Base a', 'Əsas a', (typeof lang !== 'undefined' ? lang : undefined))} = ${baseVal}</text>
                        <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u9', 'Triangle', 'Üçbucaq', (typeof lang !== 'undefined' ? lang : undefined))}: S = (a · h) / 2</text>
                    `;
                } else {
                    // Heron 3 sides
                    const aVal = formatVal(vals.a) || 'a';
                    const bVal = formatVal(vals.b) || 'b';
                    const cVal = formatVal(vals.c) || 'c';
                    content = `
                        <polygon points="90,200 310,200 220,65" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" />
                        <text x="200" y="222" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                        <text x="280" y="130" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600">b = ${bVal}</text>
                        <text x="135" y="130" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600">c = ${cVal}</text>
                        <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u10', 'Triangle (3 sides - Heron)', 'Üçbucaq (3 tərəf - Heron)', (typeof lang !== 'undefined' ? lang : undefined))}</text>
                    `;
                }
                break;
            }

            case 'trapezoid': {
                const aVal = formatVal(vals.a) || 'a';
                const bVal = formatVal(vals.b) || 'b';
                const hVal = formatVal(vals.h) || 'h';
                content = `
                    <!-- Trapezoid -->
                    <polygon points="145,80 255,80 320,200 80,200" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" />
                    <!-- Top base a -->
                    <text x="200" y="70" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">${ui('u11', 'Top base a', 'Üst əsas a', (typeof lang !== 'undefined' ? lang : undefined))} = ${aVal}</text>
                    <!-- Bottom base b -->
                    <text x="200" y="222" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">${ui('u12', 'Bottom base b', 'Alt əsas b', (typeof lang !== 'undefined' ? lang : undefined))} = ${bVal}</text>
                    <!-- Height h (dashed) -->
                    <line x1="145" y1="80" x2="145" y2="200" stroke="${guideCol}" stroke-width="2" stroke-dasharray="4 3" />
                    <path d="M 145 188 L 157 188 L 157 200" fill="none" stroke="${guideCol}" stroke-width="1.3" />
                    <text x="160" y="145" fill="${guideCol}" font-family="${fontMono}" font-size="13" font-weight="600">h = ${hVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u13', 'Trapezoid', 'Trapesiya', (typeof lang !== 'undefined' ? lang : undefined))}</text>
                `;
                break;
            }

            case 'cube': {
                const aVal = formatVal(vals.a) || 'a';
                content = `
                    <!-- Hidden back edges (dashed wireframe) -->
                    <line x1="170" y1="60" x2="170" y2="160" stroke="${accent}" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.55" />
                    <line x1="130" y1="200" x2="170" y2="160" stroke="${accent}" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.55" />
                    <line x1="170" y1="160" x2="270" y2="160" stroke="${accent}" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.55" />
                    <!-- Front face -->
                    <rect x="130" y="100" width="100" height="100" fill="${accentFill}" stroke="${accent}" stroke-width="2" />
                    <!-- Top face -->
                    <polygon points="130,100 170,60 270,60 230,100" fill="rgba(79, 70, 229, 0.08)" stroke="${accent}" stroke-width="2" />
                    <!-- Right face -->
                    <polygon points="230,100 270,60 270,160 230,200" fill="rgba(79, 70, 229, 0.16)" stroke="${accent}" stroke-width="2" />
                    <!-- Space diagonal -->
                    <line x1="130" y1="200" x2="270" y2="60" stroke="${guideCol}" stroke-width="1.6" stroke-dasharray="3 3" />
                    <!-- Side Label -->
                    <text x="180" y="222" fill="${textCol}" font-family="${fontMono}" font-size="13" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u14', 'Cube', 'Kub', (typeof lang !== 'undefined' ? lang : undefined))}: V = a³ · S = 6a²</text>
                `;
                break;
            }

            case 'cuboid': {
                const aVal = formatVal(vals.a) || 'a';
                const bVal = formatVal(vals.b) || 'b';
                const cVal = formatVal(vals.c) || 'c';
                content = `
                    <!-- Hidden back edges -->
                    <line x1="155" y1="65" x2="155" y2="165" stroke="${accent}" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.55" />
                    <line x1="110" y1="200" x2="155" y2="165" stroke="${accent}" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.55" />
                    <line x1="155" y1="165" x2="295" y2="165" stroke="${accent}" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.55" />
                    <!-- Front face -->
                    <rect x="110" y="100" width="140" height="100" fill="${accentFill}" stroke="${accent}" stroke-width="2" />
                    <!-- Top face -->
                    <polygon points="110,100 155,65 295,65 250,100" fill="rgba(79, 70, 229, 0.08)" stroke="${accent}" stroke-width="2" />
                    <!-- Right face -->
                    <polygon points="250,100 295,65 295,165 250,200" fill="rgba(79, 70, 229, 0.16)" stroke="${accent}" stroke-width="2" />
                    <!-- Labels -->
                    <text x="180" y="220" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <text x="284" y="190" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600">b = ${bVal}</text>
                    <text x="95" y="154" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="end">c = ${cVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u15', 'Rectangular Prism', 'Düzbucaqlı Paralelepiped', (typeof lang !== 'undefined' ? lang : undefined))}: V = abc</text>
                `;
                break;
            }

            case 'cylinder': {
                const rVal = formatVal(vals.r) || 'r';
                const hVal = formatVal(vals.h) || 'h';
                content = `
                    <!-- Body -->
                    <rect x="140" y="80" width="120" height="110" fill="${accentFill}" stroke="${accent}" stroke-width="2" />
                    <!-- Bottom ellipse -->
                    <ellipse cx="200" cy="190" rx="60" ry="18" fill="rgba(79, 70, 229, 0.2)" stroke="${accent}" stroke-width="2" />
                    <!-- Top ellipse -->
                    <ellipse cx="200" cy="80" rx="60" ry="18" fill="rgba(79, 70, 229, 0.1)" stroke="${accent}" stroke-width="2" />
                    <!-- Radius -->
                    <line x1="200" y1="80" x2="260" y2="80" stroke="${guideCol}" stroke-width="2" stroke-linecap="round" />
                    <text x="230" y="74" fill="${guideCol}" font-family="${fontMono}" font-size="11" font-weight="600">r = ${rVal}</text>
                    <!-- Height -->
                    <line x1="125" y1="80" x2="125" y2="190" stroke="${guideCol}" stroke-width="1.8" stroke-dasharray="3 3" />
                    <text x="110" y="140" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">h = ${hVal}</text>
                    <text x="200" y="250" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u16', 'Cylinder', 'Silindr', (typeof lang !== 'undefined' ? lang : undefined))}: V = πr²h</text>
                `;
                break;
            }

            case 'sphere': {
                const rVal = formatVal(vals.r) || 'r';
                content = `
                    <circle cx="200" cy="135" r="75" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" />
                    <ellipse cx="200" cy="135" rx="75" ry="22" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="4 3" />
                    <circle cx="200" cy="135" r="4" fill="${accent}" />
                    <line x1="200" y1="135" x2="275" y2="135" stroke="${guideCol}" stroke-width="2" />
                    <text x="238" y="127" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">r = ${rVal}</text>
                    <text x="200" y="250" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u17', 'Sphere', 'Kürə', (typeof lang !== 'undefined' ? lang : undefined))}: V = (4/3)πr³</text>
                `;
                break;
            }

            case 'cone': {
                const rNum = Number(vals.r);
                const hNum = Number(vals.h);
                const rVal = formatVal(vals.r) || 'r';
                const hVal = formatVal(vals.h) || 'h';
                const lVal = (rNum > 0 && hNum > 0) ? formatVal(Math.hypot(rNum, hNum)) : 'l';
                content = `
                    <!-- Cone body -->
                    <polygon points="200,60 135,190 265,190" fill="${accentFill}" stroke="${accent}" stroke-width="2" stroke-linejoin="round" />
                    <!-- Bottom ellipse (front arc solid, back arc dashed) -->
                    <path d="M 135 190 A 65 18 0 0 1 265 190" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.6" />
                    <path d="M 135 190 A 65 18 0 0 0 265 190" fill="rgba(79, 70, 229, 0.15)" stroke="${accent}" stroke-width="2" />
                    <!-- Height line -->
                    <line x1="200" y1="60" x2="200" y2="190" stroke="${guideCol}" stroke-width="2" stroke-dasharray="4 3" />
                    <text x="206" y="130" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">h = ${hVal}</text>
                    <!-- Slant height l -->
                    <text x="248" y="122" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600">l = ${lVal}</text>
                    <!-- Radius -->
                    <line x1="200" y1="190" x2="265" y2="190" stroke="${guideCol}" stroke-width="2" />
                    <text x="235" y="206" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">r = ${rVal}</text>
                    <text x="200" y="250" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u18', 'Cone', 'Konus', (typeof lang !== 'undefined' ? lang : undefined))}: V = (1/3)πr²h</text>
                `;
                break;
            }

            case 'pyramid': {
                const aNum = Number(vals.a);
                const hNum = Number(vals.h);
                const aVal = formatVal(vals.a) || 'a';
                const hVal = formatVal(vals.h) || 'h';
                const lVal = (aNum > 0 && hNum > 0) ? formatVal(Math.hypot(aNum / 2, hNum)) : 'l';
                content = `
                    <!-- Hidden back edges of square base & apex -->
                    <polygon points="105,205 160,165 295,165 240,205" fill="${accentFill}" stroke="none" />
                    <line x1="105" y1="205" x2="160" y2="165" stroke="${accent}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.6" />
                    <line x1="160" y1="165" x2="295" y2="165" stroke="${accent}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.6" />
                    <line x1="200" y1="55" x2="160" y2="165" stroke="${accent}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.6" />
                    <!-- Visible edges -->
                    <polyline points="105,205 240,205 295,165" fill="none" stroke="${accent}" stroke-width="2" stroke-linejoin="round" />
                    <line x1="200" y1="55" x2="105" y2="205" stroke="${accent}" stroke-width="2" />
                    <line x1="200" y1="55" x2="240" y2="205" stroke="${accent}" stroke-width="2" />
                    <line x1="200" y1="55" x2="295" y2="165" stroke="${accent}" stroke-width="2" />
                    <!-- Height h & Apothem/Slant height l -->
                    <line x1="200" y1="55" x2="200" y2="185" stroke="${guideCol}" stroke-width="2" stroke-dasharray="4 3" />
                    <line x1="200" y1="55" x2="268" y2="185" stroke="${guideCol}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.85" />
                    <circle cx="200" cy="185" r="3" fill="${guideCol}" />
                    <text x="192" y="132" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="end">h = ${hVal}</text>
                    <text x="255" y="124" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600">l = ${lVal}</text>
                    <text x="172" y="224" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">a = ${aVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u19', 'Square Pyramid', 'Düzgün Dördbucaqlı Piramida', (typeof lang !== 'undefined' ? lang : undefined))}: V = (1/3)a²h</text>
                `;
                break;
            }

            case 'frustum': {
                const RNum = Number(vals.R);
                const rNum = Number(vals.r);
                const hNum = Number(vals.h);
                const RVal = formatVal(vals.R) || 'R';
                const rVal = formatVal(vals.r) || 'r';
                const hVal = formatVal(vals.h) || 'h';
                const lVal = (RNum > 0 && rNum >= 0 && hNum > 0) ? formatVal(Math.hypot(RNum - rNum, hNum)) : 'l';
                content = `
                    <!-- Frustum body -->
                    <polygon points="155,80 245,80 285,195 115,195" fill="${accentFill}" stroke="none" />
                    <line x1="155" y1="80" x2="115" y2="195" stroke="${accent}" stroke-width="2" />
                    <line x1="245" y1="80" x2="285" y2="195" stroke="${accent}" stroke-width="2" />
                    <!-- Top ellipse -->
                    <ellipse cx="200" cy="80" rx="45" ry="13" fill="rgba(79, 70, 229, 0.12)" stroke="${accent}" stroke-width="2" />
                    <!-- Bottom ellipse (back dashed, front solid) -->
                    <path d="M 115 195 A 85 20 0 0 1 285 195" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.6" />
                    <path d="M 115 195 A 85 20 0 0 0 285 195" fill="rgba(79, 70, 229, 0.15)" stroke="${accent}" stroke-width="2" />
                    <!-- Height h & Slant height l -->
                    <line x1="200" y1="80" x2="200" y2="195" stroke="${guideCol}" stroke-width="2" stroke-dasharray="4 3" />
                    <text x="206" y="142" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">h = ${hVal}</text>
                    <text x="275" y="138" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600">l = ${lVal}</text>
                    <!-- Radii r & R -->
                    <line x1="200" y1="80" x2="245" y2="80" stroke="${guideCol}" stroke-width="1.8" />
                    <text x="223" y="74" fill="${guideCol}" font-family="${fontMono}" font-size="11" font-weight="600">r = ${rVal}</text>
                    <line x1="200" y1="195" x2="285" y2="195" stroke="${guideCol}" stroke-width="1.8" />
                    <text x="245" y="210" fill="${guideCol}" font-family="${fontMono}" font-size="11" font-weight="600">R = ${RVal}</text>
                    <text x="200" y="255" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u20', 'Conical Frustum', 'Kəsik Konus', (typeof lang !== 'undefined' ? lang : undefined))}: V = (1/3)πh(R²+Rr+r²)</text>
                `;
                break;
            }

            case 'polygon': {
                const nRaw = parseInt(vals.n, 10);
                const n = (!isNaN(nRaw) && nRaw >= 3) ? Math.min(nRaw, 12) : 6;
                const nDisplay = (!isNaN(nRaw) && nRaw >= 3) ? nRaw : 'n';
                const aVal = formatVal(vals.a) || 'a';
                const cx = 200;
                const cy = 132;
                const R = 78;
                const pts = [];
                for (let i = 0; i < n; i++) {
                    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n + Math.PI / n;
                    pts.push({
                        x: +(cx + R * Math.cos(ang)).toFixed(2),
                        y: +(cy + R * Math.sin(ang)).toFixed(2)
                    });
                }
                const ptsAttr = pts.map(p => `${p.x},${p.y}`).join(' ');
                const p0 = pts[0];
                const p1 = pts[1];
                const intAngle = (!isNaN(nRaw) && nRaw >= 3) ? formatVal(((nRaw - 2) * 180) / nRaw) + '°' : 'α';
                content = `
                    <polygon points="${ptsAttr}" fill="${accentFill}" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" />
                    <circle cx="${cx}" cy="${cy}" r="3.5" fill="${accent}" />
                    <text x="${(p0.x + p1.x) / 2 + 12}" y="${(p0.y + p1.y) / 2 + 4}" fill="${textCol}" font-family="${fontMono}" font-size="12" font-weight="600">a = ${aVal}</text>
                    <text x="${cx}" y="${cy - 8}" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600" text-anchor="middle">α = ${intAngle}</text>
                    <text x="200" y="250" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u21', `Regular ${nDisplay}-gon`, `Düzgün ${nDisplay}-bucaqlı`, (typeof lang !== 'undefined' ? lang : undefined))}: P = n·a</text>
                `;
                break;
            }

            case 'coordinate': {
                const x1 = typeof vals.x1 === 'number' && !isNaN(vals.x1) ? vals.x1 : -2;
                const y1 = typeof vals.y1 === 'number' && !isNaN(vals.y1) ? vals.y1 : -1;
                const x2 = typeof vals.x2 === 'number' && !isNaN(vals.x2) ? vals.x2 : 4;
                const y2 = typeof vals.y2 === 'number' && !isNaN(vals.y2) ? vals.y2 : 3;
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2;
                const maxAbs = Math.max(Math.abs(x1), Math.abs(y1), Math.abs(x2), Math.abs(y2), 2) * 1.3;
                const ox = 200;
                const oy = 135;
                const scale = 88 / maxAbs;
                const sx1 = +(ox + x1 * scale).toFixed(1);
                const sy1 = +(oy - y1 * scale).toFixed(1);
                const sx2 = +(ox + x2 * scale).toFixed(1);
                const sy2 = +(oy - y2 * scale).toFixed(1);
                const smx = +(ox + mx * scale).toFixed(1);
                const smy = +(oy - my * scale).toFixed(1);
                content = `
                    <!-- Axes -->
                    <line x1="65" y1="${oy}" x2="335" y2="${oy}" stroke="${textSec}" stroke-width="1.2" opacity="0.55" />
                    <line x1="${ox}" y1="30" x2="${ox}" y2="230" stroke="${textSec}" stroke-width="1.2" opacity="0.55" />
                    <text x="340" y="${oy + 4}" fill="${textSec}" font-family="${fontMono}" font-size="11">x</text>
                    <text x="${ox + 6}" y="35" fill="${textSec}" font-family="${fontMono}" font-size="11">y</text>
                    <!-- Segment AB -->
                    <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" />
                    <!-- Points A, B, M -->
                    <circle cx="${sx1}" cy="${sy1}" r="4.5" fill="${accent}" />
                    <circle cx="${sx2}" cy="${sy2}" r="4.5" fill="${accent}" />
                    <circle cx="${smx}" cy="${smy}" r="4.5" fill="${guideCol}" />
                    <text x="${sx1 - 6}" y="${sy1 - 8}" fill="${textCol}" font-family="${fontMono}" font-size="11" font-weight="600" text-anchor="end">A(${formatVal(x1)},${formatVal(y1)})</text>
                    <text x="${sx2 + 6}" y="${sy2 - 8}" fill="${textCol}" font-family="${fontMono}" font-size="11" font-weight="600">B(${formatVal(x2)},${formatVal(y2)})</text>
                    <text x="${smx + 8}" y="${smy + 14}" fill="${guideCol}" font-family="${fontMono}" font-size="11" font-weight="600">M(${formatVal(mx)},${formatVal(my)})</text>
                    <text x="200" y="256" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u22', 'Coordinate Method', 'Koordinatlar Metodu', (typeof lang !== 'undefined' ? lang : undefined))}: |AB|</text>
                `;
                break;
            }

            case 'vector': {
                const x1 = typeof vals.x1 === 'number' && !isNaN(vals.x1) ? vals.x1 : 3;
                const y1 = typeof vals.y1 === 'number' && !isNaN(vals.y1) ? vals.y1 : 1;
                const x2 = typeof vals.x2 === 'number' && !isNaN(vals.x2) ? vals.x2 : 1;
                const y2 = typeof vals.y2 === 'number' && !isNaN(vals.y2) ? vals.y2 : 3;
                const maxAbs = Math.max(Math.abs(x1), Math.abs(y1), Math.abs(x2), Math.abs(y2), 2) * 1.3;
                const ox = 200;
                const oy = 140;
                const scale = 88 / maxAbs;
                const ux = +(ox + x1 * scale).toFixed(1);
                const uy = +(oy - y1 * scale).toFixed(1);
                const vx = +(ox + x2 * scale).toFixed(1);
                const vy = +(oy - y2 * scale).toFixed(1);

                // Angle arc between u and v
                let arcSvg = '';
                const mu = Math.hypot(x1, y1);
                const mv = Math.hypot(x2, y2);
                if (mu > 1e-9 && mv > 1e-9) {
                    const angU = Math.atan2(-y1, x1);
                    const angV = Math.atan2(-y2, x2);
                    const ar = 26;
                    const ax1 = +(ox + ar * Math.cos(angU)).toFixed(1);
                    const ay1 = +(oy + ar * Math.sin(angU)).toFixed(1);
                    const ax2 = +(ox + ar * Math.cos(angV)).toFixed(1);
                    const ay2 = +(oy + ar * Math.sin(angV)).toFixed(1);
                    let diffAng = angV - angU;
                    while (diffAng > Math.PI) diffAng -= 2 * Math.PI;
                    while (diffAng < -Math.PI) diffAng += 2 * Math.PI;
                    const sweep = diffAng >= 0 ? 1 : 0;
                    const midAng = angU + diffAng / 2;
                    const tx = +(ox + (ar + 12) * Math.cos(midAng)).toFixed(1);
                    const ty = +(oy + (ar + 12) * Math.sin(midAng)).toFixed(1);
                    arcSvg = `
                        <path d="M ${ax1} ${ay1} A ${ar} ${ar} 0 0 ${sweep} ${ax2} ${ay2}" fill="none" stroke="#F59E0B" stroke-width="1.8" />
                        <text x="${tx}" y="${ty}" fill="#F59E0B" font-family="${fontMono}" font-size="11" font-weight="700" text-anchor="middle">θ</text>
                    `;
                }

                content = `
                    <defs>
                        <marker id="vecArrowU" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                            <path d="M0,0 L0,6 L7,3 z" fill="${accent}" />
                        </marker>
                        <marker id="vecArrowV" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                            <path d="M0,0 L0,6 L7,3 z" fill="${guideCol}" />
                        </marker>
                    </defs>
                    <!-- Axes -->
                    <line x1="65" y1="${oy}" x2="335" y2="${oy}" stroke="${textSec}" stroke-width="1.2" opacity="0.5" />
                    <line x1="${ox}" y1="30" x2="${ox}" y2="230" stroke="${textSec}" stroke-width="1.2" opacity="0.5" />
                    <circle cx="${ox}" cy="${oy}" r="3.5" fill="${textSec}" />
                    ${arcSvg}
                    <!-- Vector u -->
                    <line x1="${ox}" y1="${oy}" x2="${ux}" y2="${uy}" stroke="${accent}" stroke-width="2.5" marker-end="url(#vecArrowU)" />
                    <text x="${ux + 6}" y="${uy - 6}" fill="${accent}" font-family="${fontMono}" font-size="12" font-weight="600">u(${formatVal(x1)},${formatVal(y1)})</text>
                    <!-- Vector v -->
                    <line x1="${ox}" y1="${oy}" x2="${vx}" y2="${vy}" stroke="${guideCol}" stroke-width="2.5" marker-end="url(#vecArrowV)" />
                    <text x="${vx + 6}" y="${vy - 6}" fill="${guideCol}" font-family="${fontMono}" font-size="12" font-weight="600">v(${formatVal(x2)},${formatVal(y2)})</text>
                    <text x="200" y="256" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u23', '2D Plane Vectors', 'Müstəvi Vektorları', (typeof lang !== 'undefined' ? lang : undefined))}: u · v</text>
                `;
                break;
            }

            default:
                content = `<text x="200" y="140" fill="${textSec}" font-family="${fontMono}" font-size="13" text-anchor="middle">${ui('u24', 'No shape selected', 'Fiqur seçilməyib', (typeof lang !== 'undefined' ? lang : undefined))}</text>`;
        }

        const is3DSolid = SOLID_SHAPES_3D.includes(shapeKey);
        const activeView = (is3DSolid && viewMode === '2d') ? '2d' : '3d';

        const svgMarkup = `
            <svg class="w-full h-full" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                ${content}
            </svg>
        `;

        if (!is3DSolid) {
            return `<div class="geo-diagram-stage">${svgMarkup}</div>`;
        }

        const label2d = (typeof window !== 'undefined' && window.I18n && typeof window.I18n.t === 'function')
            ? window.I18n.t('geoView2D', '2D Çertyoj')
            : ui('geoView2D', '2D Blueprint', '2D Çertyoj', lang);
        const label3d = (typeof window !== 'undefined' && window.I18n && typeof window.I18n.t === 'function')
            ? window.I18n.t('geoView3D', '3D Görünüş')
            : ui('geoView3D', '3D View', '3D Görünüş', lang);
        const dragHint = (typeof window !== 'undefined' && window.I18n && typeof window.I18n.t === 'function')
            ? window.I18n.t('geoDragRotateHint', 'Barmaqla fırladın')
            : ui('geoDragRotateHint', 'Drag to rotate', 'Barmaqla fırladın', lang);

        const stageContent = activeView === '3d'
            ? `<div class="geo-3d-wrap">
                   <canvas class="geo-3d-canvas" data-geo-shape="${shapeKey}"></canvas>
                   <div class="geo-3d-hint" data-i18n="geoDragRotateHint">${dragHint}</div>
               </div>
               <div class="geo-svg-fallback hidden">${svgMarkup}</div>`
            : svgMarkup;

        return `
            <div class="geo-blueprint-card">
                <div class="geo-blueprint-header">
                    <span class="geo-blueprint-summary">${shapeKey.toUpperCase()}</span>
                    <div class="geo-view-tabs" role="tablist">
                        <button type="button" class="geo-view-tab ${activeView === '2d' ? 'active' : ''}" data-geo-view="2d" role="tab" aria-selected="${activeView === '2d'}">${label2d}</button>
                        <button type="button" class="geo-view-tab ${activeView === '3d' ? 'active' : ''}" data-geo-view="3d" role="tab" aria-selected="${activeView === '3d'}">${label3d}</button>
                    </div>
                </div>
                <div class="geo-diagram-stage">${stageContent}</div>
            </div>
        `;
    }

    /**
     * Render interactive Statistical Distribution / Bar Chart SVG with Mean Line Indicator
     */
    function renderStatistics(dataArray, statsObj = {}, lang) {
        if (!Array.isArray(dataArray) || dataArray.length === 0) {
            return `
                <div class="flex items-center justify-center h-full text-text-muted text-xs">
                    ${ui('u25', 'Enter numbers to view statistical distribution chart', 'Statistik göstəricilər üçün ədəd daxil edin', (typeof lang !== 'undefined' ? lang : undefined))}
                </div>
            `;
        }

        const w = 400;
        const h = 280;
        const padX = 50;
        const padY = 40;
        const chartW = w - padX * 2;
        const chartH = h - padY * 2;

        const nums = dataArray.map(Number).filter(n => !isNaN(n));
        if (nums.length === 0) return '';

        const minVal = Math.min(...nums);
        const maxVal = Math.max(...nums);
        const mean = typeof statsObj.mean === 'number' ? statsObj.mean : (nums.reduce((a, b) => a + b, 0) / nums.length);

        // Compute Y scale
        const yFloor = Math.min(0, minVal * 1.15);
        const yCeil = Math.max(maxVal * 1.15, mean * 1.15, 1);
        const yRange = yCeil - yFloor || 1;

        const getY = v => h - padY - ((v - yFloor) / yRange) * chartH;
        const zeroY = getY(0);
        const meanY = getY(mean);

        // Bar layout
        const n = Math.min(nums.length, 16); // up to 16 bars
        const displayNums = nums.slice(0, n);
        const barSpacing = chartW / n;
        const barWidth = Math.min(Math.max(barSpacing * 0.65, 8), 36);

        let barsSvg = '';
        displayNums.forEach((val, i) => {
            const x = padX + i * barSpacing + (barSpacing - barWidth) / 2;
            const y = getY(Math.max(val, 0));
            const barH = Math.max(Math.abs(getY(val) - zeroY), 3);

            barsSvg += `
                <g class="stat-bar-group">
                    <rect x="${x}" y="${val >= 0 ? y : zeroY}" width="${barWidth}" height="${barH}" rx="3"
                          fill="url(#statBarGrad)" stroke="var(--accent, #4F46E5)" stroke-width="1.2" opacity="0.9" />
                    <!-- Bar Value Label -->
                    <text x="${x + barWidth / 2}" y="${val >= 0 ? y - 5 : zeroY + barH + 12}"
                          fill="var(--text, #0F172A)" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="600" text-anchor="middle">
                        ${formatVal(val)}
                    </text>
                    <!-- X Index Label -->
                    <text x="${x + barWidth / 2}" y="${h - padY + 16}"
                          fill="var(--text-sec, #94A3B8)" font-family="'JetBrains Mono', monospace" font-size="9" text-anchor="middle">
                        #${i + 1}
                    </text>
                </g>
            `;
        });

        return `
            <svg class="w-full h-full" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="statBarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="var(--accent, #4F46E5)" stop-opacity="0.9" />
                        <stop offset="100%" stop-color="var(--accent-hover, #4338CA)" stop-opacity="0.4" />
                    </linearGradient>
                </defs>

                <!-- Coordinate Gridlines -->
                <line x1="${padX}" y1="${getY(yCeil * 0.75)}" x2="${w - padX}" y2="${getY(yCeil * 0.75)}" stroke="var(--border, #E2E8F0)" stroke-width="0.8" stroke-dasharray="3 3" />
                <line x1="${padX}" y1="${getY(yCeil * 0.5)}" x2="${w - padX}" y2="${getY(yCeil * 0.5)}" stroke="var(--border, #E2E8F0)" stroke-width="0.8" stroke-dasharray="3 3" />
                <line x1="${padX}" y1="${getY(yCeil * 0.25)}" x2="${w - padX}" y2="${getY(yCeil * 0.25)}" stroke="var(--border, #E2E8F0)" stroke-width="0.8" stroke-dasharray="3 3" />

                <!-- Base Zero Axis -->
                <line x1="${padX - 5}" y1="${zeroY}" x2="${w - padX + 5}" y2="${zeroY}" stroke="var(--border-strong, #CBD5E1)" stroke-width="1.5" />

                <!-- Sample Size & Header Info -->
                <text x="${padX}" y="28" fill="var(--text-sec, #94A3B8)" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600">
                    n = ${nums.length}
                </text>

                <!-- Bars -->
                ${barsSvg}

                <!-- Mean Line Indicator (Green Dashed) -->
                <line x1="${padX - 5}" y1="${meanY}" x2="${w - padX + 5}" y2="${meanY}" stroke="#10B981" stroke-width="2" stroke-dasharray="5 3" />
                <circle cx="${w - padX + 5}" cy="${meanY}" r="3.5" fill="#10B981" />
                <text x="${w - padX - 4}" y="${Math.max(meanY - 6, 18)}" fill="#10B981" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="700" text-anchor="end">
                    ${ui('u26', 'Mean', 'Orta', (typeof lang !== 'undefined' ? lang : undefined))}: x̄ = ${formatVal(mean)}
                </text>
            </svg>
        `;
    }

    /**
     * Render Complex Argand Plane (Re vs Im) with z1 and z2 vectors (v3.4.0)
     */
    function renderComplexArgand(a, b, c, d, lang) {
        const w = 400;
        const h = 280;
        const ox = 200;
        const oy = 140;
        const accent = 'var(--accent, #4F46E5)';
        const guideCol = '#10B981';
        const textCol = 'var(--text, #0F172A)';
        const textSec = 'var(--text-sec, #475569)';
        const fontMono = "'JetBrains Mono', monospace";

        const maxAbs = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d), 2) * 1.3;
        const scale = 90 / maxAbs;
        const x1 = +(ox + a * scale).toFixed(1);
        const y1 = +(oy - b * scale).toFixed(1);
        const x2 = +(ox + c * scale).toFixed(1);
        const y2 = +(oy - d * scale).toFixed(1);

        return `
            <svg class="w-full h-full" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <marker id="argArrow1" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                        <path d="M0,0 L0,6 L7,3 z" fill="${accent}" />
                    </marker>
                    <marker id="argArrow2" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                        <path d="M0,0 L0,6 L7,3 z" fill="${guideCol}" />
                    </marker>
                </defs>
                <line x1="55" y1="${oy}" x2="345" y2="${oy}" stroke="${textSec}" stroke-width="1.2" opacity="0.55" />
                <line x1="${ox}" y1="26" x2="${ox}" y2="238" stroke="${textSec}" stroke-width="1.2" opacity="0.55" />
                <text x="348" y="${oy + 4}" fill="${textSec}" font-family="${fontMono}" font-size="11" font-weight="600">Re</text>
                <text x="${ox + 6}" y="30" fill="${textSec}" font-family="${fontMono}" font-size="11" font-weight="600">Im</text>
                <circle cx="${ox}" cy="${oy}" r="3" fill="${textSec}" />
                <line x1="${ox}" y1="${oy}" x2="${x1}" y2="${y1}" stroke="${accent}" stroke-width="2.5" marker-end="url(#argArrow1)" />
                <text x="${x1 + 6}" y="${y1 - 6}" fill="${accent}" font-family="${fontMono}" font-size="11" font-weight="600">z₁(${formatVal(a)},${formatVal(b)})</text>
                <line x1="${ox}" y1="${oy}" x2="${x2}" y2="${y2}" stroke="${guideCol}" stroke-width="2.5" marker-end="url(#argArrow2)" />
                <text x="${x2 + 6}" y="${y2 + 12}" fill="${guideCol}" font-family="${fontMono}" font-size="11" font-weight="600">z₂(${formatVal(c)},${formatVal(d)})</text>
                <text x="200" y="264" fill="${textSec}" font-family="${fontMono}" font-size="12" text-anchor="middle">${ui('u27', 'Complex Argand Plane (Re / Im)', 'Kompleks Arqan Müstəvisi (Re / Im)', (typeof lang !== 'undefined' ? lang : undefined))}</text>
            </svg>
        `;
    }

    /**
     * Render Quadratic/Linear Inequality parabola/line & highlighted x-axis solution intervals (v3.4.0)
     */
    function renderInequalityGraph(sol, lang) {
        const w = 400;
        const h = 280;
        const ox = 200;
        const oy = 148;
        const accent = 'var(--accent, #4F46E5)';
        const guideCol = '#10B981';
        const textSec = 'var(--text-sec, #475569)';
        const fontMono = "'JetBrains Mono', monospace";

        if (!sol) return '';
        const { a, b, c, roots = [], intervals = [], intervalStr } = sol;
        const maxRoot = roots.length ? Math.max(...roots.map(Math.abs), 2) : 4;
        const xSpan = Math.max(maxRoot * 1.8, 5);
        const scaleX = 145 / xSpan;

        // Sample y values to determine vertical scale
        const samples = [];
        for (let i = -40; i <= 40; i++) {
            const x = (i / 40) * xSpan;
            const y = a * x * x + b * x + c;
            samples.push({ x, y });
        }
        const maxAbsY = Math.max(...samples.map(s => Math.abs(s.y)), 4);
        const scaleY = 85 / maxAbsY;

        const pathPts = samples.map((s, idx) => {
            const sx = +(ox + s.x * scaleX).toFixed(1);
            const sy = +(oy - s.y * scaleY).toFixed(1);
            return `${idx === 0 ? 'M' : 'L'} ${sx} ${Math.max(24, Math.min(242, sy))}`;
        }).join(' ');

        // Highlight solution intervals along x-axis
        const intervalSvg = intervals.map(iv => {
            const sx1 = iv.from === -Infinity ? 40 : Math.max(40, Math.min(360, ox + iv.from * scaleX));
            const sx2 = iv.to === Infinity ? 360 : Math.max(40, Math.min(360, ox + iv.to * scaleX));
            let marks = `<line x1="${sx1}" y1="${oy}" x2="${sx2}" y2="${oy}" stroke="${guideCol}" stroke-width="5" opacity="0.85" />`;
            if (isFinite(iv.from)) {
                marks += `<circle cx="${sx1}" cy="${oy}" r="4.5" fill="${iv.leftClosed ? guideCol : '#FFFFFF'}" stroke="${guideCol}" stroke-width="2" />`;
            }
            if (isFinite(iv.to)) {
                marks += `<circle cx="${sx2}" cy="${oy}" r="4.5" fill="${iv.rightClosed ? guideCol : '#FFFFFF'}" stroke="${guideCol}" stroke-width="2" />`;
            }
            return marks;
        }).join('');

        return `
            <svg class="w-full h-full" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                <line x1="40" y1="${oy}" x2="360" y2="${oy}" stroke="${textSec}" stroke-width="1.2" opacity="0.55" />
                <line x1="${ox}" y1="24" x2="${ox}" y2="242" stroke="${textSec}" stroke-width="1.2" opacity="0.55" />
                <path d="${pathPts}" fill="none" stroke="${accent}" stroke-width="2.2" />
                ${intervalSvg}
                <text x="200" y="264" fill="${textSec}" font-family="${fontMono}" font-size="11.5" text-anchor="middle">${ui('u28', 'Solution', 'Həll', (typeof lang !== 'undefined' ? lang : undefined))}: ${intervalStr}</text>
            </svg>
        `;
    }

    /**
     * Render Geometric Progression discrete terms (k, b_k) up to min(n, 12) (v3.4.0)
     */
    function renderGeometricProgression(gp, lang) {
        if (!gp || !Array.isArray(gp.terms) || gp.terms.length === 0) return '';
        const statsObj = {
            mean: gp.terms.reduce((acc, t) => acc + t.value, 0) / gp.terms.length
        };
        const w = 400;
        const h = 280;
        const padX = 48;
        const padY = 40;
        const chartW = w - padX * 2;
        const chartH = h - padY * 2;
        const accent = 'var(--accent, #4F46E5)';
        const textCol = 'var(--text, #0F172A)';
        const textSec = 'var(--text-sec, #475569)';
        const fontMono = "'JetBrains Mono', monospace";

        const vals = gp.terms.map(t => t.value);
        const yMin = Math.min(0, ...vals);
        const yMax = Math.max(0, ...vals, 1);
        const yRange = (yMax - yMin) || 1;
        const getY = v => h - padY - ((v - yMin) / yRange) * chartH;
        const zeroY = getY(0);
        const stepW = chartW / gp.terms.length;
        const barW = Math.max(8, Math.min(28, stepW * 0.6));

        const bars = gp.terms.map((t, i) => {
            const cx = padX + i * stepW + stepW / 2;
            const yVal = getY(t.value);
            const topY = Math.min(yVal, zeroY);
            const barH = Math.max(2, Math.abs(zeroY - yVal));
            return `
                <rect x="${(cx - barW / 2).toFixed(1)}" y="${topY.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${accent}" opacity="0.82" />
                <circle cx="${cx.toFixed(1)}" cy="${yVal.toFixed(1)}" r="3.2" fill="#10B981" />
                <text x="${cx.toFixed(1)}" y="${h - padY + 14}" fill="${textSec}" font-family="${fontMono}" font-size="9.5" text-anchor="middle">${t.k}</text>
            `;
        }).join('');

        return `
            <svg class="w-full h-full" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                <line x1="${padX}" y1="${zeroY.toFixed(1)}" x2="${w - padX}" y2="${zeroY.toFixed(1)}" stroke="${textSec}" stroke-width="1.2" opacity="0.65" />
                ${bars}
                <text x="200" y="26" fill="${textCol}" font-family="${fontMono}" font-size="11.5" font-weight="600" text-anchor="middle">${ui('u29', `Geometric Progression (b₁=${formatVal(gp.b1)}, q=${formatVal(gp.q)})`, `Həndəsi Silsilə (b₁=${formatVal(gp.b1)}, q=${formatVal(gp.q)})`, (typeof lang !== 'undefined' ? lang : undefined))}</text>
                <text x="200" y="266" fill="${textSec}" font-family="${fontMono}" font-size="11" text-anchor="middle">${ui('u30', `Showing first ${gp.terms.length} terms (bₖ)`, `İlk ${gp.terms.length} hədd (bₖ)`, (typeof lang !== 'undefined' ? lang : undefined))}</text>
            </svg>
        `;
    }

    /**
     * Detect Points of Interest (POIs) for visible graphing curves in [xMin, xMax]:
     * - Roots: f_i(x) = 0
     * - Y-intercepts: (0, f_i(0))
     * - Local Extrema: f_i'(x) = 0 (Local Max / Local Min)
     * - Intersections: f_i(x) = f_j(x)
     */
    function detectGraphPOIs(curves = [], xMin = -10, xMax = 10, params = {}, angleMode = 'RAD', mathCore = null) {
        const MC = mathCore || (typeof window !== 'undefined' && window.MathCore) || (typeof MathCore !== 'undefined' ? MathCore : null);
        if (!MC || !Array.isArray(curves) || curves.length === 0 || xMax <= xMin) {
            return { roots: [], yIntercepts: [], extrema: [], intersections: [], all: [] };
        }

        const evalSafe = (expr, xVal) => {
            try {
                const y = MC.evaluate(expr, { angleMode: 'RAD', ...params, angleMode, x: xVal });
                return (typeof y === 'number' && isFinite(y)) ? y : NaN;
            } catch {
                return NaN;
            }
        };

        const clean = (v) => (typeof MC.cleanPrecision === 'function' ? MC.cleanPrecision(v, 6) : Number(v.toPrecision(6)));
        const roots = [];
        const yIntercepts = [];
        const extrema = [];
        const intersections = [];

        const span = xMax - xMin;
        const hDeriv = Math.max(1e-5, span * 1e-4);
        const derivAt = (expr, xVal) => {
            const y1 = evalSafe(expr, xVal - hDeriv);
            const y2 = evalSafe(expr, xVal + hDeriv);
            if (!isFinite(y1) || !isFinite(y2)) return NaN;
            return (y2 - y1) / (2 * hDeriv);
        };

        for (let ci = 0; ci < curves.length; ci++) {
            const c = curves[ci];
            if (!c || !c.expr) continue;

            // 1. Roots f_i(x) = 0
            if (typeof MC.findRoots === 'function') {
                const rList = MC.findRoots(c.expr, xMin, xMax, 400, { ...params, angleMode });
                for (const r of rList) {
                    roots.push({
                        kind: 'root',
                        x: clean(r.x),
                        y: 0,
                        curveLabel: c.label || `f${ci + 1}(x)`,
                        color: c.color || '#f59e0b'
                    });
                }
            }

            // 2. Y-intercept (0, f_i(0))
            if (xMin <= 0 && xMax >= 0) {
                const y0 = evalSafe(c.expr, 0);
                if (isFinite(y0) && Math.abs(y0) < 1e6) {
                    yIntercepts.push({
                        kind: 'yIntercept',
                        x: 0,
                        y: clean(y0),
                        curveLabel: c.label || `f${ci + 1}(x)`,
                        color: c.color || '#10B981'
                    });
                }
            }

            // 3. Local Extrema f_i'(x) = 0
            const steps = 280;
            const dx = span / steps;
            let prevX = xMin;
            let prevD = derivAt(c.expr, prevX);
            const curveExtrema = [];

            for (let s = 1; s <= steps; s++) {
                const x = xMin + s * dx;
                const d = derivAt(c.expr, x);
                let exX = null;
                let slopeLeft = prevD;
                let slopeRight = d;

                if (isFinite(d) && Math.abs(d) < 1e-7) {
                    exX = clean(x);
                    slopeLeft = derivAt(c.expr, x - dx * 0.4);
                    slopeRight = derivAt(c.expr, x + dx * 0.4);
                } else if (isFinite(prevD) && isFinite(d) && prevD * d < 0) {
                    // Bisection on f'(x) = 0
                    let lo = prevX;
                    let hi = x;
                    let dlo = prevD;
                    for (let iter = 0; iter < 24; iter++) {
                        const mid = 0.5 * (lo + hi);
                        const dmid = derivAt(c.expr, mid);
                        if (!isFinite(dmid)) break;
                        if (Math.abs(dmid) < 1e-9) { lo = hi = mid; break; }
                        if (dlo * dmid <= 0) {
                            hi = mid;
                        } else {
                            lo = mid;
                            dlo = dmid;
                        }
                    }
                    exX = clean(0.5 * (lo + hi));
                }

                if (exX !== null && isFinite(slopeLeft) && isFinite(slopeRight) && slopeLeft * slopeRight < 0) {
                    const exY = evalSafe(c.expr, exX);
                    const leftCheck = evalSafe(c.expr, exX - dx * 0.25);
                    const rightCheck = evalSafe(c.expr, exX + dx * 0.25);
                    // Exclude asymptote sign flips where value jumps wildly instead of turning
                    if (isFinite(exY) && isFinite(leftCheck) && isFinite(rightCheck) && Math.abs(exY) < 1e6) {
                        const isMax = slopeLeft > 0 && slopeRight < 0 && exY >= leftCheck - 1e-5 && exY >= rightCheck - 1e-5;
                        const isMin = slopeLeft < 0 && slopeRight > 0 && exY <= leftCheck + 1e-5 && exY <= rightCheck + 1e-5;
                        if ((isMax || isMin) && curveExtrema.every(e => Math.abs(e.x - exX) > dx * 0.8)) {
                            const pt = {
                                kind: isMax ? 'max' : 'min',
                                x: exX,
                                y: clean(exY),
                                curveLabel: c.label || `f${ci + 1}(x)`,
                                color: c.color || '#a855f7'
                            };
                            curveExtrema.push(pt);
                            extrema.push(pt);
                        }
                    }
                }
                prevX = x;
                prevD = d;
            }
        }

        // 4. Pairwise Intersections f_i(x) = f_j(x)
        if (curves.length >= 2 && typeof MC.findIntersections === 'function') {
            for (let i = 0; i < curves.length; i++) {
                for (let j = i + 1; j < curves.length; j++) {
                    if (!curves[i].expr || !curves[j].expr) continue;
                    const inter = MC.findIntersections(curves[i].expr, curves[j].expr, xMin, xMax, 400, { ...params, angleMode });
                    for (const pt of inter) {
                        intersections.push({
                            kind: 'intersection',
                            x: clean(pt.x),
                            y: clean(pt.y),
                            curveLabel: `${curves[i].label || `f${i + 1}(x)`} ∩ ${curves[j].label || `f${j + 1}(x)`}`,
                            color: '#06b6d4'
                        });
                    }
                }
            }
        }

        const all = [
            ...intersections.slice(0, 16),
            ...extrema.slice(0, 16),
            ...roots.slice(0, 16),
            ...yIntercepts.slice(0, 8)
        ];

        return { roots, yIntercepts, extrema, intersections, all };
    }

    /**
     * Find the closest POI within snapRadiusPx (default 24px) of canvas pointer (px, py).
     */
    function findSnappedPOI(pois, px, py, toCanvasX, toCanvasY, snapRadiusPx = 24) {
        if (!Array.isArray(pois) || pois.length === 0) return null;
        let best = null;
        let bestDist = snapRadiusPx;
        for (const p of pois) {
            if (!p || !isFinite(p.x) || !isFinite(p.y)) continue;
            const cx = toCanvasX(p.x);
            const cy = toCanvasY(p.y);
            if (!isFinite(cx) || !isFinite(cy)) continue;
            const dist = Math.hypot(cx - px, cy - py);
            if (dist <= bestDist) {
                bestDist = dist;
                best = { ...p, cx, cy, dist };
            }
        }
        return best;
    }

    function resolveModule(explicit, globalName, localPath) {
        if (explicit) return explicit;
        if (typeof window !== 'undefined' && window[globalName]) return window[globalName];
        if (typeof globalThis !== 'undefined' && globalThis[globalName]) return globalThis[globalName];
        if (typeof module === 'object' && module.exports && typeof require === 'function') {
            try { return require(localPath); } catch (e) { return null; }
        }
        return null;
    }

    function tr(key, azText, enText, explicitLang, explicitI18n) {
        const lang = getActiveLang(explicitLang);
        const i18nMod = resolveModule(explicitI18n, 'I18n', './i18n');
        const dict = i18nMod && i18nMod.TRANSLATIONS && i18nMod.TRANSLATIONS[lang];
        if (dict && typeof dict[key] === 'string' && dict[key]) {
            return dict[key];
        }
        const strings = getUiStrings();
        if (strings && typeof strings.t === 'function') {
            return strings.t(key, enText, lang, azText);
        }
        return lang === 'az' ? azText : enText;
    }

    function stripHtmlPreserveFractions(str) {
        let s = String(str || '');
        // Convert stacked mixed/fraction HTML spans to clean plain-text math before stripping tags
        s = s.replace(/<span\s+class="sol-mixed"[^>]*>\s*<span\s+class="sol-whole"[^>]*>([\s\S]*?)<\/span>\s*<span\s+class="calc-frac"[^>]*>\s*<span\s+class="calc-num"[^>]*>([\s\S]*?)<\/span>\s*<span\s+class="calc-den"[^>]*>([\s\S]*?)<\/span>\s*<\/span>\s*<\/span>/gi, '$1 $2/$3');
        s = s.replace(/<span\s+class="calc-frac"[^>]*>\s*<span\s+class="calc-num"[^>]*>([\s\S]*?)<\/span>\s*<span\s+class="calc-den"[^>]*>([\s\S]*?)<\/span>\s*<\/span>/gi, (m, num, den) => {
            const n = num.replace(/<[^>]+>/g, '').trim();
            const d = den.replace(/<[^>]+>/g, '').trim();
            const nPart = /[+\-*\/×÷^]/.test(n) ? `(${n})` : n;
            const dPart = /[+\-*\/×÷^]/.test(d) ? `(${d})` : d;
            return `${nPart}/${dPart}`;
        });
        return s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function formatHumanMathClean(expr, stepSolver) {
        const plain = stripHtmlPreserveFractions(expr);
        if (!plain) return '';
        const ss = resolveModule(stepSolver, 'StepSolver', './step-solver');
        if (ss && typeof ss.formatHumanMath === 'function') {
            return ss.formatHumanMath(plain);
        }
        const sup = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹' };
        let out = plain
            .replace(/\bnth\s*root\s*\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)/gi, (_, r, n) => {
                const rad = /^[a-zA-Z0-9.]+$/.test(r.trim()) ? r.trim() : `(${r.trim()})`;
                const nStr = n.trim();
                if (nStr === '2') return `√${rad}`;
                if (nStr === '3') return `∛${rad}`;
                return `${nStr.split('').map(c => sup[c] || c).join('')}√${rad}`;
            })
            .replace(/\bsqrt\s*\(([^()]+)\)/gi, (_, inner) => /^[a-zA-Z0-9.]+$/.test(inner.trim()) ? `√${inner.trim()}` : `√(${inner.trim()})`)
            .replace(/\babs\s*\(([^()]+)\)/gi, (_, inner) => `|${inner.trim()}|`);
        let prev;
        do {
            prev = out;
            out = out.replace(/\(\s*\(\s*([^()]+?)\s*\)\s*\/\s*\(\s*([^()]+?)\s*\)\s*\)/g, (_, a, b) => {
                const pa = /[+*\/×÷^]|(?!^)-/.test(a.trim()) ? `(${a.trim()})` : a.trim();
                const pb = /[+*\/×÷^]|(?!^)-/.test(b.trim()) ? `(${b.trim()})` : b.trim();
                return `${pa} / ${pb}`;
            });
        } while (out !== prev);
        return out;
    }

    const WORKSHEET_TERM_PAIRS = [
        ['Kalkulyator', 'Calculator'],
        ['Həndəsə', 'Geometry'],
        ['Cəbr', 'Algebra'],
        ['Analiz', 'Calculus'],
        ['Qrafik', 'Graphing'],
        ['Statistika', 'Statistics'],
        ['Matris', 'Matrix'],
        ['Vahid Çeviricisi', 'Unit Converter'],
        ['Limit mövcud deyil', 'Does not exist'],
        ['Mövcud deyil', 'Does not converge'],
        ['Ədədi', 'Arithmetic'],
        ['Həndəsi silsilə', 'Geometric prog.'],
        ['Həndəsi', 'Geometric'],
        ['Bərabərsizlik', 'Inequality'],
        ['Kompleks', 'Complex'],
        ['Permutasiya', 'Permutation'],
        ['Aranjeman', 'Arrangement'],
        ['Kombinezon', 'Combination'],
        ['ƏBOB', 'GCD'],
        ['ƏKOB', 'LCM'],
        ['2 məchullu sistem', '2-var system'],
        ['3 məchullu sistem', '3-var system']
    ];

    function translateWorksheetField(str, lang) {
        let out = String(str || '');
        // Non-AZ locales receive the neutral English terms (never Azerbaijani).
        const toEn = getActiveLang(lang) !== 'az';
        for (const [az, en] of WORKSHEET_TERM_PAIRS) {
            const from = toEn ? az : en;
            const to = toEn ? en : az;
            if (out.includes(from)) {
                out = out.split(from).join(to);
            }
        }
        return out;
    }

    function buildTeacherStepsForItem(item, options = {}) {
        const lang = getActiveLang(options.lang);
        const ss = resolveModule(options.stepSolver, 'StepSolver', './step-solver');
        const mc = resolveModule(options.mathCore, 'MathCore', './math-core');
        const angleMode = options.angleMode || 'DEG';

        const rawExpr = String(item && item.expression ? item.expression : '');
        const rawRes = String(item && item.result !== undefined ? item.result : '');
        const cleanExpr = formatHumanMathClean(translateWorksheetField(rawExpr, lang), ss);
        const cleanRes = formatHumanMathClean(translateWorksheetField(rawRes, lang), ss);
        const typeLabel = translateWorksheetField(item && item.type ? item.type : (ui('u31', 'Calculator', 'Kalkulyator', (typeof lang !== 'undefined' ? lang : undefined))), lang);
        const label = item && item.label ? String(item.label).trim() : '';

        if (Array.isArray(item && item.steps) && item.steps.length > 0) {
            const customSteps = item.steps.slice(0, 5).map((s, idx) => ({
                title: s.title || `${ui('u32', 'Step', 'Addım', (typeof lang !== 'undefined' ? lang : undefined))} ${idx + 1}`,
                formula: formatHumanMathClean(s.formula || s.explanation || '', ss),
                explanation: s.explanation ? stripHtmlPreserveFractions(s.explanation) : ''
            }));
            return { expression: cleanExpr, answer: cleanRes, typeLabel, label, steps: customSteps };
        }

        const steps = [];

        // 1. Limit entries: lim(x→a) expr
        const limMatch = rawExpr.match(/lim\s*\(\s*x\s*→\s*([^)]+)\)\s*\[?(.+?)\]?$/i);
        if (limMatch) {
            const targetStr = limMatch[1].trim().replace('−', '-').replace('+∞', 'inf').replace('−∞', '-inf').replace('∞', 'inf');
            const fx = limMatch[2].trim();
            steps.push({
                title: ui('u33', '1. Approach point', '1. Yaxınlaşma nöqtəsi', (typeof lang !== 'undefined' ? lang : undefined)),
                formula: `f(x) = ${formatHumanMathClean(fx, ss)},  x → ${limMatch[1].trim()}`
            });
            if (mc && typeof mc.computeLimit === 'function') {
                try {
                    const lim = mc.computeLimit(fx, targetStr);
                    if (!lim.isInfinity && lim.left && lim.right) {
                        const fmtProbe = (p) => !p || p.kind === 'undefined' ? (ui('u34', 'Undefined', 'Təyin olunmayıb', (typeof lang !== 'undefined' ? lang : undefined))) : (p.kind === 'infinite' ? (p.value > 0 ? '+∞' : '−∞') : formatVal(p.value));
                        steps.push({
                            title: ui('u35', '2. One-sided limits', '2. Birtərəfli limitlər', (typeof lang !== 'undefined' ? lang : undefined)),
                            formula: `x→a⁻: ${fmtProbe(lim.left)}  |  x→a⁺: ${fmtProbe(lim.right)}`
                        });
                    }
                } catch (e) {}
            }
            steps.push({
                title: ui('u36', `${steps.length + 1}. Limit value`, `${steps.length + 1}. Limit qiyməti`, (typeof lang !== 'undefined' ? lang : undefined)),
                formula: `L = ${cleanRes}`
            });
            return { expression: cleanExpr, answer: cleanRes, typeLabel, label, steps };
        }

        // 2. Derivative: d/dx [expr]
        const derivMatch = rawExpr.match(/^d\/dx\s*\[(.+)\]$/i);
        if (derivMatch) {
            steps.push({
                title: ui('u37', '1. Differentiation', '1. Törəmə qaydası', (typeof lang !== 'undefined' ? lang : undefined)),
                formula: `f(x) = ${formatHumanMathClean(derivMatch[1], ss)}`
            });
            steps.push({
                title: ui('u38', '2. Symbolic derivative', '2. Simvolik törəmə', (typeof lang !== 'undefined' ? lang : undefined)),
                formula: `f′(x) = ${cleanRes}`
            });
            return { expression: cleanExpr, answer: cleanRes, typeLabel, label, steps };
        }

        // 3. Definite integral: ∫[a,b] expr dx
        const intMatch = rawExpr.match(/^∫\[([^,]+),([^\]]+)\]\s*(.+?)\s*dx$/i);
        if (intMatch) {
            steps.push({
                title: ui('u39', '1. Integration bounds', '1. İnteqral sərhədləri', (typeof lang !== 'undefined' ? lang : undefined)),
                formula: `[a, b] = [${intMatch[1].trim()}, ${intMatch[2].trim()}],  f(x) = ${formatHumanMathClean(intMatch[3], ss)}`
            });
            steps.push({
                title: ui('u40', '2. Numerical value', '2. Müəyyən inteqral', (typeof lang !== 'undefined' ? lang : undefined)),
                formula: `∫ f(x) dx ≈ ${cleanRes}`
            });
            return { expression: cleanExpr, answer: cleanRes, typeLabel, label, steps };
        }

        // 4. Quadratic equation: ax²+bx+c=0 (including app.js "+-" formatting and x^2)
        const normalizedQuad = rawExpr.replace(/\s+/g, '').replace(/\+-/g, '-').replace(/--/g, '+').replace(/x\^2/gi, 'x²');
        const quadMatch = normalizedQuad.match(/^([+-]?\d*\.?\d*)x²([+-]\d*\.?\d*)x([+-]\d*\.?\d*)=0$/i);
        if (quadMatch) {
            const parseCoef = (s, def) => (s === '' || s === '+') ? def : (s === '-' ? -def : parseFloat(s));
            const a = parseCoef(quadMatch[1], 1);
            const b = parseCoef(quadMatch[2], 1);
            const c = parseFloat(quadMatch[3]);
            if (isFinite(a) && isFinite(b) && isFinite(c) && a !== 0) {
                const D = +(b * b - 4 * a * c).toPrecision(8);
                steps.push({
                    title: ui('u41', '1. Discriminant', '1. Diskriminant', (typeof lang !== 'undefined' ? lang : undefined)),
                    formula: `D = (${formatVal(b)})² − 4·(${formatVal(a)})·(${formatVal(c)}) = ${formatVal(D)}`
                });
                steps.push({
                    title: ui('u42', '2. Quadratic formula', '2. Kök düsturu', (typeof lang !== 'undefined' ? lang : undefined)),
                    formula: `x = (−b ± √D) / (2a)  →  ${cleanRes}`
                });
                return { expression: cleanExpr, answer: cleanRes, typeLabel, label, steps };
            }
        }

        // 5. Combinatorics: P(n), P(n,r), A(n,k), C(n,k)
        const combMatch = rawExpr.replace(/\s+/g, '').match(/^([PAC])\((\d+)(?:,(\d+))?\)$/i);
        if (combMatch) {
            const kind = combMatch[1].toUpperCase();
            const n = combMatch[2];
            const k = combMatch[3];
            const formula = kind === 'P' && k === undefined
                ? `P(${n}) = ${n}!`
                : (kind === 'C' ? `C(${n},${k}) = ${n}! / (${k}!·(${n}−${k})!)` : `${kind}(${n},${k}) = ${n}! / (${n}−${k})!`);
            steps.push({
                title: ui('u43', '1. Combinatorial formula', '1. Kombinatorika düsturu', (typeof lang !== 'undefined' ? lang : undefined)),
                formula
            });
            steps.push({
                title: ui('u44', '2. Result', '2. Hesablama nəticəsi', (typeof lang !== 'undefined' ? lang : undefined)),
                formula: `= ${cleanRes}`
            });
            return { expression: cleanExpr, answer: cleanRes, typeLabel, label, steps };
        }

        // 6. Standard arithmetic / radical / trig expressions via StepSolver
        if (ss && typeof ss.solve === 'function' && rawExpr && !/[=<>]/.test(rawExpr) && !/^[A-Za-zƏəÖöÜüÇçŞşĞğİı]+:/.test(rawExpr)) {
            try {
                const sol = ss.solve(rawExpr, angleMode);
                if (sol && !sol.empty && !sol.error && !sol.hasVariable && Array.isArray(sol.steps) && sol.steps.length > 0) {
                    const extracted = [];
                    for (let i = 0; i < sol.steps.length && extracted.length < 4; i++) {
                        const st = sol.steps[i];
                        const fStr = formatHumanMathClean(st.formula || st.explanation || '', ss);
                        const titleStr = stripHtmlPreserveFractions(st.title || `${i + 1}`);
                        if (fStr) {
                            extracted.push({
                                title: titleStr,
                                formula: fStr
                            });
                        }
                        if (Array.isArray(st.substeps) && st.substeps.length > 0 && extracted.length < 4) {
                            const sub = st.substeps[0];
                            const subF = formatHumanMathClean(sub.formula || '', ss);
                            if (subF && subF !== fStr) {
                                extracted.push({
                                    title: ui('u45', 'Detail', 'Təfərrüat', (typeof lang !== 'undefined' ? lang : undefined)),
                                    formula: `↳ ${subF}`
                                });
                            }
                        }
                    }
                    if (sol.altForms && sol.altForms.improper && sol.altForms.improper !== String(sol.finalResult)) {
                        extracted.push({
                            title: ui('u46', 'Alternative form', 'Alternativ forma', (typeof lang !== 'undefined' ? lang : undefined)),
                            formula: sol.altForms.mixed ? `${sol.altForms.improper} = ${sol.altForms.mixed}` : sol.altForms.improper
                        });
                    }
                    if (extracted.length > 0) {
                        return {
                            expression: cleanExpr,
                            answer: cleanRes || String(sol.finalResult),
                            typeLabel,
                            label,
                            steps: extracted
                        };
                    }
                }
            } catch (e) {}
        }

        // 7. Generic fallback (geometry, statistics, systems, conversions)
        steps.push({
            title: ui('u47', '1. Given expression', '1. Verilən ifadə', (typeof lang !== 'undefined' ? lang : undefined)),
            formula: cleanExpr
        });
        steps.push({
            title: ui('u48', '2. Computed result', '2. Hesablanmış nəticə', (typeof lang !== 'undefined' ? lang : undefined)),
            formula: `→ ${cleanRes}`
        });
        return { expression: cleanExpr, answer: cleanRes, typeLabel, label, steps };
    }

    function wrapCanvasLines(ctx, text, maxWidth) {
        const raw = String(text || '');
        if (!raw) return [''];
        const words = raw.split(/\s+/);
        const lines = [];
        let current = '';
        for (const w of words) {
            const candidate = current ? `${current} ${w}` : w;
            if (!ctx || typeof ctx.measureText !== 'function' || ctx.measureText(candidate).width <= maxWidth) {
                current = candidate;
            } else {
                if (current) lines.push(current);
                if (ctx.measureText(w).width > maxWidth) {
                    let chunk = '';
                    for (const ch of w) {
                        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
                            lines.push(chunk);
                            chunk = ch;
                        } else {
                            chunk += ch;
                        }
                    }
                    current = chunk;
                } else {
                    current = w;
                }
            }
        }
        if (current) lines.push(current);
        return lines.length ? lines : [''];
    }

    function createSheetCanvas(width, height, scale, createCanvasFn) {
        let canvas = null;
        if (typeof createCanvasFn === 'function') {
            canvas = createCanvasFn(width * scale, height * scale);
        } else if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
            canvas = document.createElement('canvas');
        }
        if (!canvas || typeof canvas.getContext !== 'function') return null;
        canvas.width = width * scale;
        canvas.height = height * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        if (typeof ctx.scale === 'function') ctx.scale(scale, scale);
        return { canvas, ctx };
    }

    function drawRoundedBox(ctx, x, y, w, h, r, fill, stroke) {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, r);
        } else {
            ctx.rect(x, y, w, h);
        }
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    function renderWorksheetCanvas(spec) {
        const {
            role,
            width,
            height,
            scale,
            palette,
            headerTitle,
            headerSubtitle,
            metaBarText,
            cards,
            footerText,
            createCanvas
        } = spec;

        const created = createSheetCanvas(width, height, scale, createCanvas);
        if (!created) return null;
        const { canvas, ctx } = created;

        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, width, height);

        // Header banner
        const headerH = metaBarText ? 98 : 74;
        ctx.fillStyle = palette.accent;
        ctx.fillRect(0, 0, width, headerH);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px Inter, sans-serif';
        ctx.fillText(headerTitle, 22, 32);

        ctx.fillStyle = palette.headerSub;
        ctx.font = '500 12px Inter, sans-serif';
        ctx.fillText(headerSubtitle, 22, 54);

        if (metaBarText) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.fillRect(22, 66, width - 44, 24);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '500 11px Inter, sans-serif';
            ctx.fillText(metaBarText, 30, 82);
        }

        let y = headerH + 16;
        cards.forEach((card) => {
            drawRoundedBox(ctx, 18, y, width - 36, card.cardH, 8, palette.cardBg, palette.border);

            // Top row: #index + category
            ctx.fillStyle = palette.accent;
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.fillText(`#${card.index}  ${card.typeLabel.toUpperCase()}`, 30, y + 20);

            if (card.label) {
                ctx.fillStyle = palette.muted;
                ctx.font = '600 11px Inter, sans-serif';
                ctx.fillText(card.label.slice(0, 42), 180, y + 20);
            }

            let curY = y + 40;
            ctx.fillStyle = palette.text;
            ctx.font = 'bold 13.5px JetBrains Mono, monospace';
            card.exprLines.forEach((line) => {
                ctx.fillText(line, 30, curY);
                curY += 19;
            });

            if (role === 'student') {
                // Blank student work area (no answers, no steps)
                curY += 4;
                ctx.fillStyle = palette.muted;
                ctx.font = '600 11px Inter, sans-serif';
                ctx.fillText(card.workPrompt, 30, curY);
                curY += 14;
                ctx.save();
                if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 4]);
                ctx.strokeStyle = palette.lineGuide;
                ctx.lineWidth = 1;
                for (let li = 0; li < 2; li++) {
                    ctx.beginPath();
                    ctx.moveTo(30, curY);
                    ctx.lineTo(width - 30, curY);
                    ctx.stroke();
                    curY += 20;
                }
                ctx.restore();
            } else {
                // Teacher step-by-step solution + final answer box
                curY += 4;
                card.stepLines.forEach((st) => {
                    if (st.title) {
                        ctx.fillStyle = palette.accent;
                        ctx.font = 'bold 10.5px Inter, sans-serif';
                        ctx.fillText(st.title.slice(0, 66), 32, curY);
                        curY += 14;
                    }
                    ctx.fillStyle = palette.textSec;
                    ctx.font = '500 12px JetBrains Mono, monospace';
                    st.lines.forEach((line) => {
                        ctx.fillText(line, 36, curY);
                        curY += 16;
                    });
                    curY += 3;
                });

                const ansPillH = 26;
                drawRoundedBox(ctx, 30, curY, width - 60, ansPillH, 6, palette.answerBg, palette.accent);
                ctx.fillStyle = palette.accent;
                ctx.font = 'bold 12.5px JetBrains Mono, monospace';
                ctx.fillText(`${card.answerLabel}: ${card.answer}`.slice(0, 68), 40, curY + 17);
            }

            y += card.cardH + 12;
        });

        // Footer
        ctx.fillStyle = palette.muted;
        ctx.font = '11px Inter, sans-serif';
        ctx.fillText(footerText, 22, height - 16);

        return typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/png') : null;
    }

    /**
     * Export 2 separate PNG worksheets from 2-8 selected history items:
     * 1) Student blank question sheet (no answers/steps)
     * 2) Teacher step-by-step answer key
     */
    function exportTeacherDualSheets(items, options = {}) {
        const lang = getActiveLang(options.lang);
        const i18nMod = options.i18n;

        if (!Array.isArray(items) || items.length < 2 || items.length > 8) {
            throw new Error(tr(
                'dualWorksheetRangeError',
                'Dual vərəq ixracı üçün tarixçədən 2–8 misal seçin.',
                'Select 2–8 problems from history to export dual sheets.',
                lang,
                i18nMod
            ));
        }

        const ss = resolveModule(options.stepSolver, 'StepSolver', './step-solver');
        const mc = resolveModule(options.mathCore, 'MathCore', './math-core');
        const isDark = options.dark === true;
        const W = 600;
        const scale = options.scale || 2;

        const studentPalette = isDark ? {
            bg: '#0B0F17', cardBg: '#162032', border: '#334155', text: '#F8FAFC',
            textSec: '#CBD5E1', muted: '#94A3B8', accent: '#4F46E5', headerSub: '#E0E7FF',
            lineGuide: '#334155', answerBg: '#1E1B4B'
        } : {
            bg: '#F8FAFC', cardBg: '#FFFFFF', border: '#CBD5E1', text: '#0F172A',
            textSec: '#334155', muted: '#475569', accent: '#4F46E5', headerSub: '#E0E7FF',
            lineGuide: '#CBD5E1', answerBg: '#EEF2FF'
        };

        const teacherPalette = isDark ? {
            bg: '#0B0F17', cardBg: '#162032', border: '#334155', text: '#F8FAFC',
            textSec: '#CBD5E1', muted: '#94A3B8', accent: '#059669', headerSub: '#D1FAE5',
            lineGuide: '#334155', answerBg: '#064E3B'
        } : {
            bg: '#F8FAFC', cardBg: '#FFFFFF', border: '#CBD5E1', text: '#0F172A',
            textSec: '#334155', muted: '#475569', accent: '#059669', headerSub: '#D1FAE5',
            lineGuide: '#CBD5E1', answerBg: '#ECFDF5'
        };

        const mCreated = createSheetCanvas(W, 100, 1, options.createCanvas);
        const mctx = mCreated ? mCreated.ctx : null;

        const dateStr = new Date().toLocaleDateString(ui('u49', 'en-US', 'az-AZ', (typeof lang !== 'undefined' ? lang : undefined)), {
            year: 'numeric', month: 'short', day: 'numeric'
        });
        const countWord = tr('worksheetProblemsCount', 'tapşırıq', 'problems', lang, i18nMod);
        const workPrompt = tr('studentWorkPrompt', 'Həll / Cavab:', 'Work / Answer:', lang, i18nMod);
        const answerLabel = tr('teacherFinalAnswer', 'Cavab', 'Answer', lang, i18nMod);

        const studentCards = [];
        const teacherCards = [];

        items.forEach((rawItem, idx) => {
            const built = buildTeacherStepsForItem(rawItem, {
                lang,
                stepSolver: ss,
                mathCore: mc,
                angleMode: options.angleMode || 'DEG'
            });

            if (mctx) mctx.font = 'bold 13.5px JetBrains Mono, monospace';
            const exprLines = wrapCanvasLines(mctx, `${idx + 1}) ${built.expression}`, W - 64).slice(0, 3);

            // Student card height: header(30) + exprLines + blank writing box(54)
            const studentCardH = 44 + exprLines.length * 19 + 58;
            studentCards.push({
                index: idx + 1,
                typeLabel: built.typeLabel,
                label: built.label,
                expression: built.expression,
                exprLines,
                workPrompt,
                cardH: studentCardH
            });

            if (mctx) mctx.font = '500 12px JetBrains Mono, monospace';
            let stepsHeight = 0;
            const stepLines = built.steps.map((st) => {
                const lines = wrapCanvasLines(mctx, st.formula || '', W - 76).slice(0, 2);
                const titleH = st.title ? 14 : 0;
                stepsHeight += titleH + lines.length * 16 + 3;
                return { title: st.title, lines };
            });

            const teacherCardH = 44 + exprLines.length * 19 + 6 + stepsHeight + 36;
            teacherCards.push({
                index: idx + 1,
                typeLabel: built.typeLabel,
                label: built.label,
                expression: built.expression,
                exprLines,
                stepLines,
                steps: built.steps,
                answerLabel,
                answer: built.answer,
                cardH: teacherCardH
            });
        });

        const studentTitle = tr('studentSheetTitle', 'Şagird İş Vərəqi', 'Student Worksheet', lang, i18nMod);
        const studentSub = tr('studentSheetSubtitle', 'Boş sual vərəqi', 'Blank question sheet', lang, i18nMod);
        const studentMeta = tr(
            'studentNameLine',
            'Ad, Soyad: ______________________   Sinif: ______   Tarix: _________',
            'Name: __________________________   Class: ______   Date: __________',
            lang,
            i18nMod
        );
        const teacherTitle = tr('teacherSheetTitle', 'Müəllim Cavab Açarı', 'Teacher Answer Key', lang, i18nMod);
        const teacherSub = tr('teacherSheetSubtitle', 'Addımlı cavab açarı', 'Step-by-step answer key', lang, i18nMod);

        const studentH = 98 + 16 + studentCards.reduce((s, c) => s + c.cardH + 12, 0) + 40;
        const teacherH = 74 + 16 + teacherCards.reduce((s, c) => s + c.cardH + 12, 0) + 40;

        const studentDataUrl = renderWorksheetCanvas({
            role: 'student',
            width: W,
            height: studentH,
            scale,
            palette: studentPalette,
            headerTitle: `Math EA · ${studentTitle}`,
            headerSubtitle: `${items.length} ${countWord}  •  ${studentSub}  •  ${dateStr}`,
            metaBarText: studentMeta,
            cards: studentCards,
            footerText: `Math EA · ${studentTitle} (1/2)`,
            createCanvas: options.createCanvas
        });

        const teacherDataUrl = renderWorksheetCanvas({
            role: 'teacher',
            width: W,
            height: teacherH,
            scale,
            palette: teacherPalette,
            headerTitle: `Math EA · ${teacherTitle}`,
            headerSubtitle: `${items.length} ${countWord}  •  ${teacherSub}  •  ${dateStr}`,
            metaBarText: '',
            cards: teacherCards,
            footerText: `Math EA · ${teacherTitle} (2/2)`,
            createCanvas: options.createCanvas
        });

        return {
            count: items.length,
            lang,
            studentSheet: {
                role: 'student',
                fileName: 'math-engine-student-worksheet.png',
                title: `Math EA — ${studentTitle}`,
                width: W,
                height: studentH,
                dataUrl: studentDataUrl,
                items: studentCards.map(c => ({
                    index: c.index,
                    type: c.typeLabel,
                    label: c.label,
                    expression: c.expression
                }))
            },
            teacherSheet: {
                role: 'teacher',
                fileName: 'math-engine-teacher-answer-key.png',
                title: `Math EA — ${teacherTitle}`,
                width: W,
                height: teacherH,
                dataUrl: teacherDataUrl,
                items: teacherCards.map(c => ({
                    index: c.index,
                    type: c.typeLabel,
                    label: c.label,
                    expression: c.expression,
                    steps: c.steps,
                    answer: c.answer
                }))
            }
        };
    }

    async function triggerPngShareFallback(dataUrl, fileName, titleText) {
        if (!dataUrl || typeof window === 'undefined') return;
        if (typeof window.sharePngDataUrl === 'function') {
            await window.sharePngDataUrl(dataUrl, fileName, titleText);
            return;
        }
        const capPlugins = window.Capacitor && window.Capacitor.Plugins;
        if (capPlugins && capPlugins.Filesystem && typeof capPlugins.Filesystem.writeFile === 'function' &&
            capPlugins.Share && typeof capPlugins.Share.share === 'function') {
            try {
                const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
                await capPlugins.Filesystem.writeFile({ path: fileName, data: base64, directory: 'CACHE' });
                const uriRes = typeof capPlugins.Filesystem.getUri === 'function'
                    ? await capPlugins.Filesystem.getUri({ path: fileName, directory: 'CACHE' })
                    : null;
                if (uriRes && uriRes.uri) {
                    await capPlugins.Share.share({ title: titleText, text: titleText, url: uriRes.uri, dialogTitle: titleText });
                    return;
                }
            } catch (err) {}
        }
        if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    }

    async function shareTeacherDualSheets(items, options = {}) {
        const result = exportTeacherDualSheets(items, options);
        const shareFn = typeof options.shareFn === 'function' ? options.shareFn : triggerPngShareFallback;
        if (result.studentSheet.dataUrl) {
            await shareFn(result.studentSheet.dataUrl, result.studentSheet.fileName, result.studentSheet.title);
        }
        if (result.teacherSheet.dataUrl) {
            await shareFn(result.teacherSheet.dataUrl, result.teacherSheet.fileName, result.teacherSheet.title);
        }
        return result;
    }

    function formatLimitDisplayVal(val, lang, i18nMod) {
        if (val === Infinity) return '+∞';
        if (val === -Infinity) return '−∞';
        if (val === null || val === undefined || isNaN(val)) {
            return tr('limitDNE', 'Mövcud deyil', 'Does not exist', lang, i18nMod);
        }
        return formatVal(val);
    }

    /**
     * Compute synchronous (a, L) limit marker metadata & viewport bounds for Analiz -> Limit.
     */
    function computeLimitMarker(expr, targetInput, options = {}) {
        const mc = resolveModule(options.mathCore, 'MathCore', './math-core');
        if (!mc || typeof mc.computeLimit !== 'function') {
            throw new Error('MathCore.computeLimit is unavailable');
        }
        const lang = getActiveLang(options.lang);
        const res = mc.computeLimit(String(expr || '').trim(), String(targetInput || '').trim());
        const targetDisp = res.isInfinity ? (res.target > 0 ? '+∞' : '−∞') : formatVal(res.target);
        const twoSidedStr = (res.status === 'finite' || res.status === 'infinite')
            ? formatLimitDisplayVal(res.twoSided, lang, options.i18n)
            : tr('limitDNE', 'Mövcud deyil', 'Does not exist', lang, options.i18n);

        const plotMin = res.isInfinity ? (res.target > 0 ? -2 : -20) : res.target - 5;
        const plotMax = res.isInfinity ? (res.target > 0 ? 20 : 2) : res.target + 5;
        const markerY = (res.status === 'finite')
            ? res.twoSided
            : (res.right && res.right.kind === 'finite'
                ? res.right.value
                : (res.left && res.left.kind === 'finite' ? res.left.value : null));

        return {
            marker: {
                x: res.target,
                y: markerY,
                isInfiniteTarget: res.isInfinity,
                isOpen: res.discontinuity === 'removable' || res.status !== 'finite',
                discontinuity: res.discontinuity,
                status: res.status,
                targetLabel: targetDisp,
                valueLabel: twoSidedStr
            },
            plotMin,
            plotMax,
            result: res
        };
    }

    /**
     * Draw (a, L) open/filled circle marker or horizontal asymptote y = L on a 2D canvas.
     */
    function drawLimitMarker(ctx, limitMarker, viewport = {}) {
        if (!ctx || !limitMarker || !isFinite(limitMarker.y)) return false;
        const w = viewport.w || 400;
        const h = viewport.h || 300;
        const xMin = isFinite(viewport.xMin) ? viewport.xMin : -10;
        const xMax = isFinite(viewport.xMax) ? viewport.xMax : 10;
        const yMin = isFinite(viewport.yMin) ? viewport.yMin : -10;
        const yMax = isFinite(viewport.yMax) ? viewport.yMax : 10;
        if (xMax <= xMin || yMax <= yMin) return false;

        const bgColor = viewport.bgColor || '#FFFFFF';
        const limitColor = viewport.limitColor || '#f43f5e';
        const toCanvasX = x => ((x - xMin) / (xMax - xMin)) * w;
        const toCanvasY = y => h - ((y - yMin) / (yMax - yMin)) * h;
        const ly = toCanvasY(limitMarker.y);

        if (limitMarker.isInfiniteTarget) {
            if (ly < 0 || ly > h) return false;
            ctx.save();
            if (typeof ctx.setLineDash === 'function') ctx.setLineDash([6, 4]);
            ctx.strokeStyle = limitColor;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(0, ly);
            ctx.lineTo(w, ly);
            ctx.stroke();
            ctx.restore();
            ctx.fillStyle = limitColor;
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.fillText(`y = ${limitMarker.valueLabel}`, 10, Math.max(ly - 6, 14));
            return true;
        }

        if (!isFinite(limitMarker.x)) return false;
        const lx = toCanvasX(limitMarker.x);
        if (lx < 0 || lx > w || ly < 0 || ly > h) return false;

        ctx.save();
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 4]);
        ctx.strokeStyle = limitColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(lx, ly); ctx.lineTo(lx, Math.max(0, Math.min(h, toCanvasY(0))));
        ctx.moveTo(lx, ly); ctx.lineTo(Math.max(0, Math.min(w, toCanvasX(0))), ly);
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(lx, ly, 6, 0, Math.PI * 2);
        ctx.fillStyle = limitMarker.isOpen ? bgColor : limitColor;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = limitColor;
        ctx.stroke();

        ctx.fillStyle = limitColor;
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        const label = `(${limitMarker.targetLabel}, ${limitMarker.valueLabel})`;
        const labelX = Math.max(8, Math.min(lx + 10, w - 105));
        const labelY = Math.max(16, Math.min(ly - 10, h - 10));
        ctx.fillText(label, labelX, labelY);
        return true;
    }

    function isAnalysisLimitActive(doc) {
        const d = doc || (typeof document !== 'undefined' ? document : null);
        if (!d) return false;
        const sec = d.getElementById('sec-analysis');
        const sub = d.getElementById('sub-limit');
        return Boolean(sec && sec.classList && sec.classList.contains('active') &&
            sub && sub.classList && sub.classList.contains('active'));
    }

    /**
     * Synchronously compute (a, L) marker from Analiz -> Limit inputs and re-plot graph.
     */
    function syncLimitGraph(options = {}) {
        const doc = options.document || (typeof document !== 'undefined' ? document : null);
        const plotFn = options.plotFn || (typeof window !== 'undefined' ? window.plotFunction : null);
        const exprEl = doc ? doc.getElementById('limitFunc') : null;
        const pointEl = doc ? doc.getElementById('limitPoint') : null;

        const expr = (options.expr !== undefined ? String(options.expr) : (exprEl ? exprEl.value : '')).trim();
        const targetInput = (options.targetInput !== undefined ? String(options.targetInput) : (pointEl ? pointEl.value : '')).trim();

        if (!expr) {
            return { ok: false, reason: 'empty_expr' };
        }
        if (!targetInput) {
            if (typeof plotFn === 'function') {
                plotFn(expr, true, { xMin: -10, xMax: 10, skipSecondary: true, limitMarker: null });
            }
            return { ok: false, reason: 'empty_target' };
        }

        try {
            const computed = computeLimitMarker(expr, targetInput, {
                mathCore: options.mathCore,
                lang: options.lang,
                i18n: options.i18n
            });
            if (typeof plotFn === 'function') {
                plotFn(expr, true, {
                    xMin: isFinite(options.xMin) ? options.xMin : computed.plotMin,
                    xMax: isFinite(options.xMax) ? options.xMax : computed.plotMax,
                    skipSecondary: true,
                    limitMarker: computed.marker
                });
            }
            return { ok: true, expr, targetInput, ...computed };
        } catch (err) {
            // Clear stale marker when target is invalid while keeping valid function plotted if possible
            if (typeof plotFn === 'function') {
                try {
                    plotFn(expr, true, { skipSecondary: true, limitMarker: null });
                } catch (e) {}
            }
            return { ok: false, error: err && err.message ? err.message : 'invalid_limit' };
        }
    }

    const syncedDocs = typeof WeakSet !== 'undefined' ? new WeakSet() : null;

    /**
     * Bind synchronous (a, L) limit marker updates to DOM inputs, plotFunction, and resize/lang events.
     */
    function attachLimitSync(deps = {}) {
        const win = deps.window || (typeof window !== 'undefined' ? window : null);
        const doc = deps.document || (typeof document !== 'undefined' ? document : null);
        if (!win || !doc) return false;

        if (typeof win.plotFunction === 'function' && !win.plotFunction.__visualChartsLimitWrapped) {
            const origPlotFunction = win.plotFunction;
            const wrappedPlot = function (customExpr, skipHistory = false, options = {}) {
                if (isAnalysisLimitActive(doc)) {
                    const exprEl = doc.getElementById('limitFunc');
                    const pointEl = doc.getElementById('limitPoint');
                    const activeExpr = (typeof customExpr === 'string' && customExpr.trim())
                        ? customExpr.trim()
                        : (exprEl && exprEl.value ? exprEl.value.trim() : '');
                    const targetInput = pointEl && pointEl.value ? pointEl.value.trim() : '';

                    if (activeExpr && targetInput && (!options || options.limitMarker === undefined)) {
                        try {
                            const computed = computeLimitMarker(activeExpr, targetInput, {
                                mathCore: deps.mathCore,
                                i18n: deps.i18n
                            });
                            const mergedOpts = Object.assign({}, options || {}, {
                                xMin: (options && isFinite(options.xMin)) ? options.xMin : computed.plotMin,
                                xMax: (options && isFinite(options.xMax)) ? options.xMax : computed.plotMax,
                                skipSecondary: true,
                                limitMarker: computed.marker
                            });
                            return origPlotFunction.call(this, activeExpr, skipHistory, mergedOpts);
                        } catch (e) {
                            const clearedOpts = Object.assign({}, options || {}, { limitMarker: null });
                            return origPlotFunction.call(this, activeExpr, skipHistory, clearedOpts);
                        }
                    }
                }
                return origPlotFunction.apply(this, arguments);
            };
            wrappedPlot.__visualChartsLimitWrapped = true;
            win.plotFunction = wrappedPlot;
        }

        const alreadySynced = syncedDocs ? syncedDocs.has(doc) : Boolean(doc.__visualChartsLimitSynced);
        if (!alreadySynced) {
            if (syncedDocs) syncedDocs.add(doc);
            else doc.__visualChartsLimitSynced = true;

            const onLimitInputSync = () => {
                if (isAnalysisLimitActive(doc)) {
                    syncLimitGraph({ document: doc, plotFn: win.plotFunction, mathCore: deps.mathCore, i18n: deps.i18n });
                }
            };
            const limitFuncEl = doc.getElementById('limitFunc');
            const limitPointEl = doc.getElementById('limitPoint');
            if (limitFuncEl && typeof limitFuncEl.addEventListener === 'function') {
                limitFuncEl.addEventListener('input', onLimitInputSync);
                limitFuncEl.addEventListener('change', onLimitInputSync);
            }
            if (limitPointEl && typeof limitPointEl.addEventListener === 'function') {
                limitPointEl.addEventListener('input', onLimitInputSync);
                limitPointEl.addEventListener('change', onLimitInputSync);
            }
            if (typeof win.addEventListener === 'function') {
                win.addEventListener('languagechange', onLimitInputSync);
            }
        }

        if (isAnalysisLimitActive(doc)) {
            syncLimitGraph({ document: doc, plotFn: win.plotFunction, mathCore: deps.mathCore, i18n: deps.i18n });
        }
        return true;
    }

    if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        const scheduleAttach = () => {
            if (typeof setTimeout === 'function') {
                setTimeout(() => attachLimitSync(), 0);
            } else {
                attachLimitSync();
            }
        };
        if (document.readyState === 'complete' || document.readyState === 'interactive') {
            scheduleAttach();
        } else {
            document.addEventListener('DOMContentLoaded', scheduleAttach);
        }
    }

    /**
     * Mount an interactive 2D plot inside the Smart Output Card.
     * Single finger tracks (x, f(x)); two fingers pan/zoom; POIs snap; parameter sliders
     * for a, b, c, k, m; fullscreen toggle button.
     */
    function mountInteractivePlot(container, options = {}) {
        if (!container) return null;
        const doc = container.ownerDocument || (typeof document !== 'undefined' ? document : null);
        if (!doc || typeof doc.createElement !== 'function') return null;

        const state = {
            expression: String(options.expression || 'x').trim(),
            angleMode: options.angleMode || 'RAD',
            params: Object.assign({ a: 1, b: 1, c: 1, k: 1, m: 1 }, options.params || {}),
            xMin: typeof options.xMin === 'number' ? options.xMin : -10,
            xMax: typeof options.xMax === 'number' ? options.xMax : 10,
            yMin: -10,
            yMax: 10,
            autoY: true,
            crosshair: null,
            pointers: new Map(),
            pinch: null,
            destroyed: false
        };

        const root = doc.createElement('div');
        root.className = 'smart-plot';
        const canvas = doc.createElement('canvas');
        canvas.className = 'smart-plot-canvas';
        const badge = doc.createElement('div');
        badge.className = 'smart-plot-badge';
        badge.textContent = '';
        const fsBtn = doc.createElement('button');
        fsBtn.type = 'button';
        fsBtn.className = 'smart-plot-fs';
        fsBtn.setAttribute('aria-label', 'Fullscreen');
        fsBtn.textContent = '↗↙';
        const paramPanel = doc.createElement('div');
        paramPanel.className = 'smart-plot-params';

        root.appendChild(canvas);
        root.appendChild(badge);
        root.appendChild(fsBtn);
        root.appendChild(paramPanel);
        container.appendChild(root);

        const evalAt = (x) => {
            if (!MathCore || typeof MathCore.evaluate !== 'function') return NaN;
            try {
                const context = Object.assign({ x, angleMode: state.angleMode }, state.params);
                const value = MathCore.evaluate(state.expression, context);
                return typeof value === 'number' ? value : NaN;
            } catch (e) {
                return NaN;
            }
        };

        const size = () => {
            const w = (root.clientWidth > 40) ? root.clientWidth : 360;
            const h = (root.clientHeight > 40) ? root.clientHeight : 260;
            return { w, h };
        };

        const recomputeY = () => {
            if (!state.autoY) return;
            const { w } = size();
            const samples = [];
            for (let px = 0; px <= w; px += 2) {
                const x = state.xMin + (px / w) * (state.xMax - state.xMin);
                const y = evalAt(x);
                if (isFinite(y) && Math.abs(y) < 1e6) samples.push(y);
            }
            if (!samples.length) { state.yMin = -10; state.yMax = 10; return; }
            let lo = Math.min(...samples);
            let hi = Math.max(...samples);
            const pad = (hi - lo) * 0.15 || 2;
            state.yMin = lo - pad;
            state.yMax = hi + pad;
        };

        const draw = () => {
            if (state.destroyed) return;
            const { w, h } = size();
            const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            canvas.style.width = w + 'px';
            canvas.style.height = h + 'px';
            const ctx = canvas.getContext && canvas.getContext('2d');
            if (!ctx) return;
            if (typeof ctx.setTransform === 'function') ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            else if (typeof ctx.scale === 'function') ctx.scale(dpr, dpr);

            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, w, h);

            const toPx = x => ((x - state.xMin) / (state.xMax - state.xMin)) * w;
            const toPy = y => h - ((y - state.yMin) / (state.yMax - state.yMin)) * h;

            ctx.strokeStyle = 'rgba(148,163,184,0.18)';
            ctx.lineWidth = 1;
            const xStep = Math.max(1, Math.round((state.xMax - state.xMin) / 8));
            for (let x = Math.ceil(state.xMin / xStep) * xStep; x <= state.xMax; x += xStep) {
                ctx.beginPath();
                ctx.moveTo(toPx(x), 0);
                ctx.lineTo(toPx(x), h);
                ctx.stroke();
            }
            for (let y = Math.ceil(state.yMin / xStep) * xStep; y <= state.yMax; y += xStep) {
                ctx.beginPath();
                ctx.moveTo(0, toPy(y));
                ctx.lineTo(w, toPy(y));
                ctx.stroke();
            }

            ctx.strokeStyle = 'rgba(148,163,184,0.65)';
            ctx.beginPath();
            ctx.moveTo(0, toPy(0));
            ctx.lineTo(w, toPy(0));
            ctx.moveTo(toPx(0), 0);
            ctx.lineTo(toPx(0), h);
            ctx.stroke();

            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            let started = false;
            for (let px = 0; px <= w; px++) {
                const x = state.xMin + (px / w) * (state.xMax - state.xMin);
                const y = evalAt(x);
                if (!isFinite(y) || Math.abs(y) > 1e6) { started = false; continue; }
                const py = toPy(y);
                if (!started) { ctx.moveTo(px, py); started = true; }
                else ctx.lineTo(px, py);
            }
            ctx.stroke();

            let pois = [];
            try {
                if (typeof detectGraphPOIs === 'function') {
                    const poiData = detectGraphPOIs(
                        [{ id: 'smart', expr: state.expression, rawExpr: state.expression }],
                        state.xMin, state.xMax, state.params, state.angleMode, MathCore
                    );
                    pois = (poiData && poiData.all) || [];
                }
            } catch (e) { pois = []; }

            pois.forEach(poi => {
                if (!isFinite(poi.x) || !isFinite(poi.y)) return;
                const px = toPx(poi.x);
                const py = toPy(poi.y);
                if (px < -20 || px > w + 20 || py < -20 || py > h + 20) return;
                ctx.fillStyle = poi.type === 'root' ? '#f59e0b' : (poi.type === 'intersection' ? '#06b6d4' : '#f43f5e');
                ctx.beginPath();
                ctx.arc(px, py, 3.5, 0, Math.PI * 2);
                ctx.fill();
            });

            if (state.crosshair) {
                const px = toPx(state.crosshair.x);
                const py = toPy(state.crosshair.y);
                ctx.strokeStyle = 'rgba(99,102,241,0.55)';
                ctx.lineWidth = 1;
                ctx.setLineDash && ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.moveTo(px, 0);
                ctx.lineTo(px, h);
                ctx.moveTo(0, py);
                ctx.lineTo(w, py);
                ctx.stroke();
                ctx.setLineDash && ctx.setLineDash([]);
                ctx.fillStyle = '#6366f1';
                ctx.beginPath();
                ctx.arc(px, py, 4.5, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        const updateBadge = () => {
            if (!state.crosshair) { badge.textContent = ''; return; }
            const x = Math.round(state.crosshair.x * 1000) / 1000;
            const y = Math.round(state.crosshair.y * 1000) / 1000;
            badge.textContent = `(${x}, ${y})`;
        };

        const redraw = () => { recomputeY(); draw(); updateBadge(); };

        const pointerPos = (event) => {
            const rect = root.getBoundingClientRect ? root.getBoundingClientRect() : { left: 0, top: 0, width: 360, height: 260 };
            return {
                x: event.clientX - rect.left,
                y: event.clientY - rect.top,
                w: rect.width || 360,
                h: rect.height || 260
            };
        };

        const onPointerDown = (event) => {
            state.pointers.set(event.pointerId, pointerPos(event));
            if (state.pointers.size === 2) {
                const pts = Array.from(state.pointers.values());
                state.pinch = {
                    dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
                    xMin: state.xMin, xMax: state.xMax, yMin: state.yMin, yMax: state.yMax
                };
            }
        };

        const onPointerMove = (event) => {
            if (!state.pointers.has(event.pointerId)) return;
            const prev = state.pointers.get(event.pointerId);
            const pos = pointerPos(event);
            state.pointers.set(event.pointerId, pos);

            if (state.pointers.size >= 2 && state.pinch) {
                const pts = Array.from(state.pointers.values());
                const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
                const scale = state.pinch.dist / dist;
                const cx = (state.pinch.xMin + state.pinch.xMax) / 2;
                const cy = (state.pinch.yMin + state.pinch.yMax) / 2;
                const halfX = ((state.pinch.xMax - state.pinch.xMin) / 2) * scale;
                const halfY = ((state.pinch.yMax - state.pinch.yMin) / 2) * scale;
                state.xMin = cx - halfX;
                state.xMax = cx + halfX;
                state.yMin = cy - halfY;
                state.yMax = cy + halfY;
                state.autoY = false;
                draw();
                return;
            }

            const dx = pos.x - prev.x;
            const dy = pos.y - prev.y;
            if (Math.abs(dx) + Math.abs(dy) > 6) {
                const spanX = (state.xMax - state.xMin) / pos.w;
                const spanY = (state.yMax - state.yMin) / pos.h;
                state.xMin -= dx * spanX;
                state.xMax -= dx * spanX;
                state.yMin += dy * spanY;
                state.yMax += dy * spanY;
                state.autoY = false;
            }

            const x = state.xMin + (pos.x / pos.w) * (state.xMax - state.xMin);
            const y = evalAt(x);
            state.crosshair = isFinite(y) ? { x, y } : null;
            draw();
            updateBadge();
        };

        const onPointerUp = (event) => {
            state.pointers.delete(event.pointerId);
            if (state.pointers.size < 2) state.pinch = null;
        };

        const onWheel = (event) => {
            if (event.preventDefault) event.preventDefault();
            const factor = event.deltaY > 0 ? 1.12 : 0.89;
            const cx = (state.xMin + state.xMax) / 2;
            const cy = (state.yMin + state.yMax) / 2;
            const halfX = ((state.xMax - state.xMin) / 2) * factor;
            const halfY = ((state.yMax - state.yMin) / 2) * factor;
            state.xMin = cx - halfX;
            state.xMax = cx + halfX;
            state.yMin = cy - halfY;
            state.yMax = cy + halfY;
            state.autoY = false;
            draw();
        };

        const toggleFullscreen = () => {
            const isFull = root.classList.contains('is-smart-plot-full');
            if (isFull) root.classList.remove('is-smart-plot-full');
            else root.classList.add('is-smart-plot-full');
            if (doc.fullscreenElement && doc.exitFullscreen) doc.exitFullscreen();
            else if (!isFull && root.requestFullscreen) root.requestFullscreen();
            setTimeout(redraw, 30);
        };

        const buildParams = () => {
            const keys = ['a', 'b', 'c', 'k', 'm'];
            paramPanel.innerHTML = '';
            keys.forEach(key => {
                const row = doc.createElement('label');
                row.className = 'smart-plot-param';
                const name = doc.createElement('span');
                name.textContent = key;
                const input = doc.createElement('input');
                input.type = 'range';
                input.min = '-5';
                input.max = '5';
                input.step = '0.1';
                input.value = String(state.params[key]);
                input.setAttribute('data-param', key);
                input.addEventListener('input', () => {
                    state.params[key] = parseFloat(input.value);
                    redraw();
                });
                row.appendChild(name);
                row.appendChild(input);
                paramPanel.appendChild(row);
            });
        };

        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('pointerleave', onPointerUp);
        canvas.addEventListener('wheel', onWheel, { passive: false });
        fsBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            toggleFullscreen();
        });

        buildParams();
        redraw();

        return {
            setExpression(nextExpr) {
                state.expression = String(nextExpr || '').trim();
                state.crosshair = null;
                redraw();
            },
            redraw,
            destroy() {
                state.destroyed = true;
                if (root.parentNode && root.parentNode.removeChild) root.parentNode.removeChild(root);
            }
        };
    }

    /**
     * Interactive Touch-Rotatable 3D Solid Canvas Renderer (zero external dependencies)
     */
    function mountInteractive3D(canvas, shapeKey, vals = {}) {
        if (!canvas || typeof canvas.getContext !== 'function') return null;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        let rotX = -0.36;
        let rotY = 0.52;
        let dragging = false;
        let lastX = 0;
        let lastY = 0;

        function rotatePoint(p) {
            const cy = Math.cos(rotY), sy = Math.sin(rotY);
            const x1 = p[0] * cy + p[2] * sy;
            const z1 = -p[0] * sy + p[2] * cy;
            const cx = Math.cos(rotX), sx = Math.sin(rotX);
            const y2 = p[1] * cx - z1 * sx;
            const z2 = p[1] * sx + z1 * cx;
            return [x1, y2, z2];
        }

        function project(p, w, h) {
            const scale = Math.min(w, h) * 0.42;
            const dist = 4.2;
            const factor = dist / (dist - p[2]);
            return [w / 2 + p[0] * scale * factor, h / 2 - p[1] * scale * factor, p[2]];
        }

        function drawLabel(text, x, y, color) {
            ctx.save();
            ctx.font = '600 11px "Source Code Pro", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = color;
            ctx.fillText(text, x, y);
            ctx.restore();
        }

        function render() {
            const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? Math.min(window.devicePixelRatio, 2) : 1;
            const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 340, height: 240 };
            const w = Math.max(240, rect.width || 340);
            const h = Math.max(180, rect.height || 240);
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr);
                canvas.height = Math.round(h * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);

            const isDark = typeof document !== 'undefined' && document.documentElement && document.documentElement.classList.contains('dark');
            const accent = isDark ? '#6366F1' : '#3525CD';
            const fillCol = isDark ? 'rgba(99, 102, 241, 0.16)' : 'rgba(79, 70, 229, 0.12)';
            const fillFront = isDark ? 'rgba(99, 102, 241, 0.24)' : 'rgba(79, 70, 229, 0.20)';
            const guideCol = '#10B981';
            const textCol = isDark ? '#F1F5F9' : '#0B1C30';

            const drawSeg = (a, b, dashed, color, width) => {
                const pa = project(a, w, h);
                const pb = project(b, w, h);
                ctx.save();
                ctx.beginPath();
                if (dashed) ctx.setLineDash([4, 4]);
                ctx.moveTo(pa[0], pa[1]);
                ctx.lineTo(pb[0], pb[1]);
                ctx.strokeStyle = color || accent;
                ctx.lineWidth = width || 1.8;
                if (dashed) ctx.globalAlpha = 0.48;
                ctx.stroke();
                ctx.restore();
            };

            const drawFace = (pts, col) => {
                ctx.save();
                ctx.beginPath();
                pts.forEach((pt, idx) => {
                    const pr = project(pt, w, h);
                    if (idx === 0) ctx.moveTo(pr[0], pr[1]);
                    else ctx.lineTo(pr[0], pr[1]);
                });
                ctx.closePath();
                ctx.fillStyle = col || fillCol;
                ctx.fill();
                ctx.restore();
            };

            if (shapeKey === 'cube' || shapeKey === 'cuboid') {
                const sx = shapeKey === 'cuboid' ? 1.0 : 0.78;
                const sy = shapeKey === 'cuboid' ? 0.68 : 0.78;
                const sz = shapeKey === 'cuboid' ? 0.56 : 0.78;
                const verts = [
                    [-sx, -sy, -sz], [sx, -sy, -sz], [sx, sy, -sz], [-sx, sy, -sz],
                    [-sx, -sy, sz], [sx, -sy, sz], [sx, sy, sz], [-sx, sy, sz]
                ].map(rotatePoint);
                const faces = [
                    [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
                    [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]
                ];
                faces.sort((f1, f2) => {
                    const z1 = f1.reduce((s, i) => s + verts[i][2], 0) / 4;
                    const z2 = f2.reduce((s, i) => s + verts[i][2], 0) / 4;
                    return z1 - z2;
                });
                faces.forEach((f, idx) => drawFace(f.map(i => verts[i]), idx >= 3 ? fillFront : fillCol));
                const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
                edges.forEach(([i, j]) => {
                    const avgZ = (verts[i][2] + verts[j][2]) / 2;
                    drawSeg(verts[i], verts[j], avgZ < -0.15, accent, avgZ < -0.15 ? 1.3 : 2);
                });
                const pA = project([(verts[4][0] + verts[5][0]) / 2, (verts[4][1] + verts[5][1]) / 2, (verts[4][2] + verts[5][2]) / 2], w, h);
                drawLabel(`a = ${formatVal(vals.a) || 'a'}`, pA[0], pA[1] + 14, textCol);
                if (shapeKey === 'cuboid') {
                    const pB = project([(verts[5][0] + verts[1][0]) / 2, (verts[5][1] + verts[1][1]) / 2, (verts[5][2] + verts[1][2]) / 2], w, h);
                    drawLabel(`b = ${formatVal(vals.b) || 'b'}`, pB[0] + 16, pB[1], textCol);
                    const pC = project([(verts[5][0] + verts[6][0]) / 2, (verts[5][1] + verts[6][1]) / 2, (verts[5][2] + verts[6][2]) / 2], w, h);
                    drawLabel(`c = ${formatVal(vals.c) || 'c'}`, pC[0] + 16, pC[1], guideCol);
                }
            } else if (shapeKey === 'pyramid') {
                const s = 0.82;
                const verts = [[-s, -0.65, -s], [s, -0.65, -s], [s, -0.65, s], [-s, -0.65, s], [0, 0.85, 0]].map(rotatePoint);
                const center = rotatePoint([0, -0.65, 0]);
                const faces = [[0,1,2,3], [0,1,4], [1,2,4], [2,3,4], [3,0,4]];
                faces.sort((f1, f2) => (f1.reduce((s0, i) => s0 + verts[i][2], 0) / f1.length) - (f2.reduce((s0, i) => s0 + verts[i][2], 0) / f2.length));
                faces.forEach((f, idx) => drawFace(f.map(i => verts[i]), idx >= 2 ? fillFront : fillCol));
                [[0,1],[1,2],[2,3],[3,0],[0,4],[1,4],[2,4],[3,4]].forEach(([i, j]) => {
                    const avgZ = (verts[i][2] + verts[j][2]) / 2;
                    drawSeg(verts[i], verts[j], avgZ < -0.1, accent, 1.9);
                });
                drawSeg(verts[4], center, true, guideCol, 2);
                const pH = project([(verts[4][0] + center[0]) / 2, (verts[4][1] + center[1]) / 2, (verts[4][2] + center[2]) / 2], w, h);
                drawLabel(`h = ${formatVal(vals.h) || 'h'}`, pH[0] + 18, pH[1], guideCol);
                const pA = project([(verts[2][0] + verts[3][0]) / 2, (verts[2][1] + verts[3][1]) / 2, (verts[2][2] + verts[3][2]) / 2], w, h);
                drawLabel(`a = ${formatVal(vals.a) || 'a'}`, pA[0], pA[1] + 14, textCol);
            } else if (shapeKey === 'cylinder' || shapeKey === 'cone' || shapeKey === 'frustum') {
                const segs = 24;
                const rTop = shapeKey === 'cone' ? 0 : (shapeKey === 'frustum' ? 0.45 : 0.72);
                const rBot = shapeKey === 'frustum' ? 0.82 : 0.72;
                const yTop = 0.75, yBot = -0.75;
                const botPts = [], topPts = [];
                for (let i = 0; i < segs; i++) {
                    const ang = (2 * Math.PI * i) / segs;
                    botPts.push(rotatePoint([rBot * Math.cos(ang), yBot, rBot * Math.sin(ang)]));
                    topPts.push(rotatePoint([rTop * Math.cos(ang), yTop, rTop * Math.sin(ang)]));
                }
                const apex = rotatePoint([0, yTop, 0]);
                const botCenter = rotatePoint([0, yBot, 0]);
                for (let i = 0; i < segs; i++) {
                    const next = (i + 1) % segs;
                    const face = shapeKey === 'cone' ? [botPts[i], botPts[next], apex] : [botPts[i], botPts[next], topPts[next], topPts[i]];
                    const avgZ = face.reduce((s0, p) => s0 + p[2], 0) / face.length;
                    if (avgZ > -0.2) drawFace(face, fillCol);
                }
                for (let i = 0; i < segs; i++) {
                    const next = (i + 1) % segs;
                    const bz = (botPts[i][2] + botPts[next][2]) / 2;
                    drawSeg(botPts[i], botPts[next], bz < 0, accent, bz < 0 ? 1.3 : 2);
                    if (shapeKey !== 'cone') {
                        const tz = (topPts[i][2] + topPts[next][2]) / 2;
                        drawSeg(topPts[i], topPts[next], tz < 0, accent, tz < 0 ? 1.3 : 2);
                    }
                }
                // Silhouette edges
                let minI = 0, maxI = 0;
                for (let i = 1; i < segs; i++) {
                    if (botPts[i][0] < botPts[minI][0]) minI = i;
                    if (botPts[i][0] > botPts[maxI][0]) maxI = i;
                }
                drawSeg(botPts[minI], shapeKey === 'cone' ? apex : topPts[minI], false, accent, 2);
                drawSeg(botPts[maxI], shapeKey === 'cone' ? apex : topPts[maxI], false, accent, 2);
                // Height & Radius guides
                drawSeg(apex, botCenter, true, guideCol, 2);
                drawSeg(botCenter, botPts[0], false, guideCol, 2);
                const pH = project([(apex[0] + botCenter[0]) / 2, (apex[1] + botCenter[1]) / 2, (apex[2] + botCenter[2]) / 2], w, h);
                drawLabel(`h = ${formatVal(vals.h) || 'h'}`, pH[0] + 18, pH[1], guideCol);
                const pR = project([(botCenter[0] + botPts[0][0]) / 2, (botCenter[1] + botPts[0][1]) / 2, (botCenter[2] + botPts[0][2]) / 2], w, h);
                drawLabel(`${shapeKey === 'frustum' ? 'R' : 'r'} = ${formatVal(shapeKey === 'frustum' ? vals.R : vals.r) || (shapeKey === 'frustum' ? 'R' : 'r')}`, pR[0], pR[1] + 13, textCol);
                if (shapeKey === 'frustum') {
                    drawSeg(apex, topPts[0], false, guideCol, 1.8);
                    const prTop = project([(apex[0] + topPts[0][0]) / 2, (apex[1] + topPts[0][1]) / 2, (apex[2] + topPts[0][2]) / 2], w, h);
                    drawLabel(`r = ${formatVal(vals.r) || 'r'}`, prTop[0], prTop[1] - 12, textCol);
                }
            } else if (shapeKey === 'sphere') {
                const c = project([0, 0, 0], w, h);
                const radiusPx = Math.min(w, h) * 0.36;
                ctx.save();
                const grad = ctx.createRadialGradient(c[0] - radiusPx * 0.3, c[1] - radiusPx * 0.3, radiusPx * 0.1, c[0], c[1], radiusPx);
                grad.addColorStop(0, isDark ? 'rgba(129, 140, 248, 0.35)' : 'rgba(99, 102, 241, 0.28)');
                grad.addColorStop(1, isDark ? 'rgba(49, 46, 129, 0.18)' : 'rgba(79, 70, 229, 0.08)');
                ctx.beginPath();
                ctx.arc(c[0], c[1], radiusPx, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();
                ctx.strokeStyle = accent;
                ctx.lineWidth = 2.2;
                ctx.stroke();
                ctx.restore();
                const segs = 32;
                const R = 0.85;
                for (let ring = 0; ring < 2; ring++) {
                    const pts = [];
                    for (let i = 0; i < segs; i++) {
                        const a = (2 * Math.PI * i) / segs;
                        const raw = ring === 0 ? [R * Math.cos(a), 0, R * Math.sin(a)] : [0, R * Math.cos(a), R * Math.sin(a)];
                        pts.push(rotatePoint(raw));
                    }
                    for (let i = 0; i < segs; i++) {
                        const next = (i + 1) % segs;
                        const avgZ = (pts[i][2] + pts[next][2]) / 2;
                        drawSeg(pts[i], pts[next], avgZ < 0, accent, 1.4);
                    }
                }
                const radEnd = rotatePoint([R, 0, 0]);
                drawSeg([0, 0, 0], radEnd, false, guideCol, 2.2);
                const pRad = project([radEnd[0] * 0.55, radEnd[1] * 0.55, radEnd[2] * 0.55], w, h);
                drawLabel(`r = ${formatVal(vals.r) || 'r'}`, pRad[0], pRad[1] - 12, guideCol);
            }
        }

        const onDown = (e) => {
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            if (typeof canvas.setPointerCapture === 'function' && e.pointerId !== undefined) {
                try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
            }
        };
        const onMove = (e) => {
            if (!dragging) return;
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            rotY += dx * 0.012;
            rotX = Math.max(-1.35, Math.min(1.35, rotX + dy * 0.012));
            render();
        };
        const onUp = () => { dragging = false; };

        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', onUp);
        render();
        return { redraw: render };
    }

    return {
        renderGeometry,
        mountInteractive3D,
        renderStatistics,
        renderComplexArgand,
        renderInequalityGraph,
        renderGeometricProgression,
        detectGraphPOIs,
        findSnappedPOI,
        formatHumanMathClean,
        buildTeacherStepsForItem,
        exportTeacherDualSheets,
        shareTeacherDualSheets,
        computeLimitMarker,
        drawLimitMarker,
        syncLimitGraph,
        attachLimitSync,
        mountInteractivePlot
    };
}));
