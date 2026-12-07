/**
 * Mobile v1.0.0 Verification Suite for Math-Engine-AZ
 * Validates:
 * 1. Keypad & Display Header Cleanup (Basic 6-row layout, Scientific alignment, C, ⌫ SVG, no Ans in Basic)
 * 2. Smart Parentheses ( ) & Long-Press Popover logic
 * 3. Dedicated Graphing Hub (Navigation reorganization, Multi-function inputs, parameter sliders, Graph Options)
 * 4. Labs Interactive Guide toggle (default hidden/disabled) & Smooth Page Transitions / Safe Area
 * 5. Capacitor Mobile v1.0.0 metadata, build script, and Android Release Update Checker
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

const ROOT = __dirname;
console.log('=== Math-Engine-AZ Mobile v1.0.0 Verification Suite ===\n');

let passed = 0;
let total = 0;

function it(name, fn) {
    total++;
    try {
        fn();
        console.log(`  ✓ ${name}`);
        passed++;
    } catch (err) {
        console.error(`  ✗ ${name}`);
        console.error(`    ${err.message}`);
    }
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const MathCore = require(path.join(ROOT, 'js/math-core.js'));
const VisualMathEditor = require(path.join(ROOT, 'js/math-editor.js'));
const GuideBot = require(path.join(ROOT, 'js/guide-bot.js'));
const I18n = require(path.join(ROOT, 'js/i18n.js'));
global.I18n = I18n;

// -------------------------------------------------------------
// 1. Keypad & Display Header Cleanup
// -------------------------------------------------------------
console.log('[1] Keypad & Display Header Cleanup');

it('Display top bar contains only angleModeBtn and copy-btn (slot-nav-toolbar removed)', () => {
    assert.ok(!html.includes('slot-nav-toolbar'), 'slot-nav-toolbar should be removed from display header');
    assert.ok(!html.includes('id="slotNavLeft"'), '#slotNavLeft should not be in display header');
    assert.ok(!html.includes('id="slotNavRight"'), '#slotNavRight should not be in display header');
    assert.ok(html.includes('id="angleModeBtn"'), '#angleModeBtn must remain');
    assert.ok(html.includes('id="copy-btn"'), '#copy-btn must remain');
});

it('Basic (Bəsit) keypad uses exact 6-row layout without Ans, with C, SVG backspace, smart (), split ←|→, □/□, tall =', () => {
    const besitMatch = html.match(/<div id="keypad-besit"[\s\S]*?<\/div>\s*<!-- 2\. ELMİ/);
    assert.ok(besitMatch, 'Basic keypad block should exist');
    const besitHtml = besitMatch[0];

    assert.ok(!besitHtml.includes('data-action="ans"'), 'Ans must be removed from Basic keypad');
    assert.ok(!besitHtml.includes('>AC<'), 'AC must be renamed to C in Basic keypad');
    assert.ok(!besitHtml.includes('>DEL<'), 'DEL text must be replaced with SVG backspace in Basic keypad');
    assert.ok(besitHtml.includes('>C</button>'), 'C button must exist in Basic keypad');
    assert.ok(besitHtml.includes('class="backspace-svg"'), 'Backspace SVG must exist in Basic keypad');
    assert.ok(besitHtml.includes('data-action="parens"') && besitHtml.includes('data-longpress="parens"'), 'Smart () with longpress must exist');
    assert.ok(besitHtml.includes('data-action="fraction"') && besitHtml.includes('data-longpress="fraction"'), 'Fraction key with longpress must exist');
    assert.ok(besitHtml.includes('data-action="navLeft"') && besitHtml.includes('data-action="navRight"'), 'Split ←|→ nav keys must exist');
    assert.ok(besitHtml.includes('key-eq key-row-2'), '= key must span 2 rows vertically');

    // Verify Row 6 order: ., 0, ± after tall =
    const row6Idx = besitHtml.indexOf('<!-- Row 6');
    const row6Html = besitHtml.slice(row6Idx);
    const decPos = row6Html.indexOf('data-action="decimal"');
    const zeroPos = row6Html.indexOf('data-value="0"');
    const negPos = row6Html.indexOf('data-action="negate"');
    assert.ok(decPos > 0 && zeroPos > decPos && negPos > zeroPos, 'Row 6 must be ordered ., 0, ±');
});

it('Scientific (f(x)) layer is a single grid with the same keypad height', () => {
    const elmiMatch = html.match(/<div id="keypad-elmi"[\s\S]*?<\/div>\s*<!-- 3\. abc/);
    assert.ok(elmiMatch, 'Scientific layer block should exist');
    const elmiHtml = elmiMatch[0];

    for (const act of ['sin', 'cos', 'tan', 'cot', 'ln', 'log', 'sqrt', 'nthroot', 'square', 'pow', 'abs', 'factorial', 'pi', 'e', 'ans', 'angleToggle']) {
        assert.ok(elmiHtml.includes(`data-action="${act}"`), `Scientific layer must retain ${act}`);
    }
    assert.ok(elmiHtml.includes('class="backspace-svg"'), 'Backspace SVG must exist in Scientific layer');
    assert.ok(elmiHtml.includes('data-action="equals"'), 'Equals must exist in Scientific layer');
    assert.ok(!elmiHtml.includes('data-action="num"'), 'Scientific layer must not duplicate the number block');
    assert.ok(html.includes('id="calcKeyPopover"'), 'Floating long-press popover element must exist');
});

// -------------------------------------------------------------
// 2. Smart Parentheses ( ) Unit Tests
// -------------------------------------------------------------
console.log('\n[2] Smart Parentheses & MathEditor Rules');

it('Smart parentheses inserts "(" on empty slot and after operators/functions', () => {
    const ed = VisualMathEditor.create();
    assert.strictEqual(ed.insertSmartParen(), '(');
    assert.strictEqual(ed.serialize(), '(');
    ed.insertToken('2 + ');
    assert.strictEqual(ed.insertSmartParen(), '(');
    assert.strictEqual(ed.serialize(), '(2 + (');
});

it('Smart parentheses closes ")" when there is an unclosed "(" after an operand', () => {
    const ed = VisualMathEditor.create();
    ed.insertSmartParen(); // (
    ed.insertToken('2 + 3');
    assert.strictEqual(ed.insertSmartParen(), ')');
    assert.strictEqual(ed.serialize(), '(2 + 3)');
    assert.strictEqual(MathCore.evaluate(ed.serialize()), 5);
});

it('Smart parentheses works inside nested sin( and multi-level groups', () => {
    const ed = VisualMathEditor.create();
    ed.insertToken('sin(');
    ed.insertToken('30');
    assert.strictEqual(ed.insertSmartParen(), ')');
    assert.strictEqual(ed.serialize(), 'sin(30)');
    assert.strictEqual(MathCore.evaluate(ed.serialize(), { angleMode: 'DEG' }), 0.5);

    const ed2 = VisualMathEditor.create();
    ed2.insertSmartParen(); // (
    ed2.insertToken('2 * ');
    ed2.insertSmartParen(); // (
    ed2.insertToken('3 + 4');
    assert.strictEqual(ed2.insertSmartParen(), ')'); // closes inner
    assert.strictEqual(ed2.insertSmartParen(), ')'); // closes outer
    assert.strictEqual(ed2.serialize(), '(2 * (3 + 4))');
    assert.strictEqual(MathCore.evaluate(ed2.serialize()), 14);
});

it('Smart parentheses closes ")" after a fraction AST node when "(" is unclosed', () => {
    const ed = VisualMathEditor.create();
    ed.insertSmartParen(); // (
    const frac = ed.insertFraction();
    ed.insertToken('1');
    ed.navigateRight();
    ed.insertToken('2');
    ed.setActiveSlot('root');
    assert.strictEqual(ed.insertSmartParen(), ')');
    assert.strictEqual(ed.serialize(), '(((1) / (2)))');
    assert.strictEqual(MathCore.evaluate(ed.serialize()), 0.5);
});

it('Smart parentheses opens "(" for implicit multiplication when parens are balanced', () => {
    const ed = VisualMathEditor.create();
    ed.insertToken('2');
    assert.strictEqual(ed.insertSmartParen(), '(');
    ed.insertToken('3 + 4');
    assert.strictEqual(ed.insertSmartParen(), ')');
    assert.strictEqual(MathCore.evaluate(ed.serialize()), 14);
});

// -------------------------------------------------------------
// 3. Dedicated Graphing Hub & Multi-Function Engine
// -------------------------------------------------------------
console.log('\n[3] Dedicated Graphing Hub & Parameter Sliders');

it('Navigation consolidates the sidebar into Kalkulyator, Həndəsə, Düsturlar and isolated Parametrlər', () => {
    const navMatch = html.match(/<aside class="app-sidebar" id="appSidebar">[\s\S]*?<\/aside>/);
    assert.ok(navMatch, 'Sidebar nav should exist');
    const nav = navMatch[0];
    const mainTabs = ['calculator', 'geometry', 'formulas'];
    for (const tab of mainTabs) {
        assert.ok(nav.includes(`data-tab="${tab}"`), `Sidebar must include ${tab}`);
    }
    assert.ok(
        nav.indexOf('data-tab="calculator"') < nav.indexOf('data-tab="geometry"') &&
        nav.indexOf('data-tab="geometry"') < nav.indexOf('data-tab="formulas"') &&
        nav.indexOf('data-tab="formulas"') < nav.indexOf('data-tab="settings"'),
        'Sidebar tabs must be ordered: Kalkulyator, Həndəsə, Düsturlar, Parametrlər'
    );
    for (const removed of ['algebra', 'analysis', 'statistics', 'graphing', 'converter']) {
        assert.ok(!nav.includes(`data-tab="${removed}"`), `${removed} must be removed from the unified calculator sidebar`);
    }
    assert.ok(nav.includes('data-tab="settings"') && nav.includes('sidebar-nav-divider'), 'Parametrlər must stay isolated below divider');
});

it('Coordinate Method, Plane Vectors & Qrafik live inside Analiz; Düsturlar lives inside Cəbr', () => {
    const geoSec = html.match(/<section id="sec-geometry"[\s\S]*?<\/section>/)[0];
    assert.ok(!geoSec.includes('value="coordinate"'), 'Coordinate Method must be removed from Geometry');
    assert.ok(!geoSec.includes('value="vector"'), 'Plane Vectors must be removed from Geometry');

    const analysisSec = html.match(/<section id="sec-analysis"[\s\S]*?<\/section>/)[0];
    assert.ok(analysisSec.includes('data-subtab="functions"'), 'Functions/Qrafik subtab must exist in Analiz');
    assert.ok(analysisSec.includes('data-subtab="coordinate"'), 'Coordinate Method subtab must exist in Analiz');
    assert.ok(analysisSec.includes('data-subtab="vector"'), 'Plane Vectors subtab must exist in Analiz');

    const algebraSec = html.match(/<section id="sec-algebra"[\s\S]*?<\/section>/)[0];
    assert.ok(algebraSec.includes('data-subtab="formulas"') && algebraSec.includes('id="sub-formulas"'), 'Formulas subtab must exist in Cəbr');
});

it('Multi-Function Graphing UI controls exist (dynamic list, Add Expr, Options popover, Parameter sliders)', () => {
    for (const id of [
        'graphFunctionsList', 'addGraphExprBtn', 'graphOptionsToggleBtn',
        'graphOptionsPopover', 'graphXMin', 'graphXMax', 'graphYMin', 'graphYMax',
        'graphAutoY', 'graphAngleSegmented', 'graphLineWidthInput', 'graphParametersPanel'
    ]) {
        assert.ok(html.includes(`id="${id}"`), `Missing graphing hub element #${id}`);
    }
});

it('MathCore.stripGraphLHS and extractParameters detect parameter k in "y = k*x"', () => {
    assert.strictEqual(MathCore.stripGraphLHS('y = k*x'), 'k*x');
    assert.strictEqual(MathCore.stripGraphLHS('f₁(x) = a*x^2 + b*x + c'), 'a*x^2 + b*x + c');
    assert.deepStrictEqual(MathCore.extractParameters('y = k*x'), ['k']);
    assert.deepStrictEqual(MathCore.extractParameters('a*sin(k*x) + pi'), ['a', 'k']);
    assert.deepStrictEqual(MathCore.extractParameters('x^2 - 4'), []);
    assert.strictEqual(MathCore.evaluate(MathCore.stripGraphLHS('y = k*x'), { x: 3, k: 2 }), 6);
});

it('MathCore.findRoots & findIntersections work with parameter context & DEG/RAD', () => {
    const roots = MathCore.findRoots('k*x - 6', -10, 10, 400, { k: 2, angleMode: 'RAD' });
    assert.strictEqual(roots.length, 1);
    assert.strictEqual(roots[0].x, 3);

    const inter = MathCore.findIntersections('k*x', 'x + 2', -10, 10, 400, { k: 2, angleMode: 'RAD' });
    assert.strictEqual(inter.length, 1);
    assert.strictEqual(inter[0].x, 2);
    assert.strictEqual(inter[0].y, 4);
});

// -------------------------------------------------------------
// 4. Labs Section, Page Transitions & Safe-Area Polish
// -------------------------------------------------------------
console.log('\n[4] Labs Toggle, Page Transitions & Safe Area');

it('GuideBot rule helpers stay available while the floating trigger and drawer are removed', () => {
    assert.ok(html.includes('id="guideBotContainer" class="guide-bot-container hidden"'), 'GuideBot container must stay hidden after the drawer removal');
    assert.ok(!html.includes('id="guideBotTrigger"'), 'Floating GuideBot trigger must be removed');
    assert.ok(!html.includes('id="guideBotPopover"'), 'GuideBot drawer panel must be removed');
    assert.ok(html.includes('id="labsSettingsCard"') && html.includes('data-i18n="labsEmptyState"'), 'Labs section with localized empty-state must exist in Settings');
    assert.ok(!html.includes('id="labsGuideToggle"'), 'Labs GuideBot toggle must be removed');
    assert.strictEqual(GuideBot.isEnabled(), true, 'GuideBot helpers must default to enabled');
    assert.strictEqual(GuideBot.setEnabled(false), false);
    assert.strictEqual(GuideBot.isEnabled(), false);
    assert.strictEqual(GuideBot.setEnabled(true), true);
    assert.strictEqual(GuideBot.isEnabled(), true);
});

it('Smooth page transitions and mobile safe-area rules exist in CSS & HTML', () => {
    assert.ok(css.includes('@keyframes pageSectionEnter'), 'pageSectionEnter animation must exist');
    assert.ok(css.includes('env(safe-area-inset-top'), 'safe-area-inset-top padding must be configured');
    assert.ok(css.includes('env(safe-area-inset-bottom'), 'safe-area-inset-bottom padding must be configured');
    assert.ok(css.includes('100dvh'), '100dvh must be used for responsive mobile viewport');
    assert.ok(html.includes('viewport-fit=cover'), 'viewport-fit=cover must be set for Android safe areas');
    assert.ok(!html.includes('id="mobileBottomNav"'), 'Redundant bottom nav must be removed from HTML');
    assert.ok(!css.includes('.mobile-bottom-nav'), 'Bottom nav CSS must be cleaned up');
});

// -------------------------------------------------------------
// 5. Capacitor Android Setup & Mobile v1.0.0 Metadata
// -------------------------------------------------------------
console.log('\n[5] Capacitor Config & Mobile v1.0.0 Metadata');

it('package.json & capacitor.config.json match Mobile v1.9.6 Android specs', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const cap = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
    assert.strictEqual(pkg.version, '1.9.6');
    assert.strictEqual(cap.appId, 'com.sabirliugur.mathengineaz');
    assert.strictEqual(cap.appName, 'Math EA');
    assert.strictEqual(cap.webDir, 'www');
    assert.ok(fs.existsSync(path.join(ROOT, 'scripts/build-www.js')), 'scripts/build-www.js must exist');
});

it('Version metadata across index.html, i18n.js, README.md, CHANGELOG.md reflects Mobile v1.9.6 & Update Checker targets Math-Engine-AZ-Mobile', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    assert.ok(html.includes('Mobile v1.9.6'), 'index.html should show Mobile v1.7.1');
    assert.ok(html.includes('id="checkUpdateBtn"') && appJs.includes('checkAndroidReleaseUpdate'), 'GitHub Release checker must be present');
    assert.ok(appJs.includes("const APP_MOBILE_VERSION = '1.9.6'"), 'APP_MOBILE_VERSION must be 1.9.6');
    assert.ok(appJs.includes('https://api.github.com/repos/SabirliUgur/Math-Engine-AZ-Mobile/releases/latest'), 'Update API must point to Math-Engine-AZ-Mobile');
    assert.ok(appJs.includes('https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases'), 'Releases URL must point to Math-Engine-AZ-Mobile');
    assert.ok(!appJs.includes('repos/SabirliUgur/Math-Engine-AZ/releases'), 'Old web repo release endpoint must not be referenced');
    assert.strictEqual(pkg.repository.url, 'git+https://github.com/SabirliUgur/Math-Engine-AZ-Mobile.git');
    assert.ok(!html.includes('class="settings-info-title"') && !html.includes('class="settings-info-desc"'), 'Duplicate inner Sistem Məlumatı heading/subtitle must be removed');
    assert.ok(I18n.TRANSLATIONS.az.appVersionVal.includes('Mobile v1.9.6'));
    assert.ok(I18n.TRANSLATIONS.en.appVersionVal.includes('Mobile v1.9.6'));
    assert.ok(readme.includes('Mobile v1.7.1') && readme.includes('SabirliUgur/Math-Engine-AZ-Mobile'));
    assert.ok(changelog.includes('Mobile v1.7.1'));
});

it('Capacitor android/ project is initialized with com.sabirliugur.mathengineaz and synced www assets', () => {
    const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
    const strings = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/values/strings.xml'), 'utf8');
    const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.ok(gradle.includes('applicationId "com.sabirliugur.mathengineaz"'));
    assert.ok(gradle.includes('versionCode 34'));
    assert.ok(gradle.includes('versionName "1.9.6"'));
    assert.ok(strings.includes('<string name="app_name">Math EA</string>'));
    assert.ok(manifest.includes('android:windowSoftInputMode="adjustResize"'));
    assert.ok(fs.existsSync(path.join(ROOT, 'android/app/src/main/assets/public/index.html')), 'Synced public/index.html must exist in Android assets');
    assert.ok(fs.existsSync(path.join(ROOT, 'android/app/src/main/assets/public/app.js')), 'Synced public/app.js must exist in Android assets');
});

it('All JavaScript files pass Node syntax check', () => {
    const { execFileSync } = require('child_process');
    const files = [
        'app.js',
        'js/math-core.js',
        'js/math-editor.js',
        'js/visual-charts.js',
        'js/step-solver.js',
        'js/guide-bot.js',
        'js/formula-hub.js',
        'js/i18n.js',
        'scripts/build-www.js'
    ];
    for (const f of files) {
        execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' });
    }
});

// -------------------------------------------------------------
// 6. Runtime Integration Tests (VM execution of app.js)
// -------------------------------------------------------------
console.log('\n[6] App.js Runtime Integration Tests');

it('app.js loads cleanly in VM and verifies Smart Parens, GraphingHub parameter sliders, and Labs default state', () => {
    const vm = require('vm');
    const storage = {};
    const makeEl = (id = '') => {
        const classes = new Set();
        const listeners = {};
        return {
            id,
            value: '',
            textContent: '',
            innerHTML: '',
            checked: false,
            disabled: false,
            dataset: {},
            style: {},
            parentElement: { classList: { contains: () => true }, clientWidth: 400, clientHeight: 300 },
            classList: {
                add: (...c) => c.forEach(x => classes.add(x)),
                remove: (...c) => c.forEach(x => classes.delete(x)),
                toggle: (c, force) => {
                    const has = classes.has(c);
                    const next = typeof force === 'boolean' ? force : !has;
                    if (next) classes.add(c); else classes.delete(c);
                    return next;
                },
                contains: (c) => classes.has(c)
            },
            addEventListener: (ev, cb) => { listeners[ev] = listeners[ev] || []; listeners[ev].push(cb); },
            appendChild: () => {},
            dispatchEvent: () => {},
            setAttribute: () => {},
            querySelector: () => null,
            querySelectorAll: () => [],
            closest: () => null,
            focus: () => {},
            getContext: () => ({
                scale: () => {}, fillRect: () => {}, beginPath: () => {}, moveTo: () => {},
                lineTo: () => {}, stroke: () => {}, fillText: () => {}, arc: () => {}, fill: () => {},
                save: () => {}, restore: () => {}, setLineDash: () => {}, measureText: () => ({ width: 40 })
            })
        };
    };

    const elementsById = {
        calcExpression: makeEl('calcExpression'),
        calcResult: makeEl('calcResult'),
        graphCanvas: makeEl('graphCanvas'),
        graphFunctionsList: makeEl('graphFunctionsList'),
        graphParametersPanel: makeEl('graphParametersPanel'),
        graphParametersList: makeEl('graphParametersList'),
        graphAnalysisSummary: makeEl('graphAnalysisSummary'),
        guideBotContainer: makeEl('guideBotContainer')
    };
    elementsById.guideBotContainer.classList.add('hidden');
    elementsById.matrixSize = makeEl('matrixSize');
    elementsById.matrixSize.value = '2';
    elementsById.matrixOp = makeEl('matrixOp');
    elementsById.matrixOp.value = 'add';
    elementsById.pctType = makeEl('pctType');
    elementsById.pctType.value = 'findPercent';
    elementsById.appendChild = () => {};
    Object.values(elementsById).forEach(el => { el.appendChild = () => {}; });

    const docListeners = {};
    const sandbox = {
        console,
        Math,
        Number,
        String,
        Boolean,
        Array,
        Object,
        JSON,
        Date,
        RegExp,
        Error,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        requestAnimationFrame: (cb) => setTimeout(cb, 0),
        addEventListener: () => {},
        dispatchEvent: () => {},
        localStorage: {
            getItem: (k) => (k in storage ? storage[k] : null),
            setItem: (k, v) => { storage[k] = String(v); },
            removeItem: (k) => { delete storage[k]; }
        },
        sessionStorage: {
            getItem: () => null,
            setItem: () => {}
        },
        navigator: { onLine: true, vibrate: () => {} },
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
        MathCore,
        VisualMathEditor,
        I18n,
        GuideBot,
        VisualCharts: require(path.join(ROOT, 'js/visual-charts.js')),
        StepSolver: require(path.join(ROOT, 'js/step-solver.js')),
        document: {
            documentElement: { classList: makeEl().classList, lang: 'az' },
            body: makeEl('body'),
            createElement: (tag) => makeEl(tag),
            getElementById: (id) => {
                if (!elementsById[id]) {
                    const el = makeEl(id);
                    if (id === 'matrixSize') el.value = '2';
                    if (id === 'matrixOp') el.value = 'add';
                    if (id === 'pctType') el.value = 'findPercent';
                    elementsById[id] = el;
                }
                return elementsById[id];
            },
            querySelector: () => null,
            querySelectorAll: () => [],
            addEventListener: (ev, cb) => { docListeners[ev] = docListeners[ev] || []; docListeners[ev].push(cb); }
        },
        getComputedStyle: () => ({ getPropertyValue: () => '#4F46E5' })
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;

    vm.runInNewContext(appJs, sandbox, { filename: 'app.js' });
    (docListeners.DOMContentLoaded || []).forEach(fn => fn());

    // Verify GuideBot graduated and stays enabled by default after init
    assert.strictEqual(GuideBot.isEnabled(), true, 'GuideBot rule helpers must stay enabled after the drawer removal');

    // Test Smart Parentheses via handleCalcButton + evaluate
    VisualMathEditor.clear();
    sandbox.handleCalcButton('parens');
    sandbox.handleCalcButton('num', '7');
    sandbox.handleCalcButton('op', '+');
    sandbox.handleCalcButton('num', '3');
    sandbox.handleCalcButton('parens');
    assert.strictEqual(VisualMathEditor.serialize(), '(7 + 3)');
    sandbox.handleCalcButton('equals');
    assert.strictEqual(elementsById.calcResult.textContent, '10');

    // Test GraphingHub multi-function & parameter slider auto-detection for y = k*x
    sandbox.GraphingHub.addExpressionRow('y = k*x');
    assert.strictEqual(sandbox.GraphingHub.state.functions.length, 2);
    assert.ok(sandbox.GraphingHub.state.params.k, 'Parameter k should be auto-detected');
    assert.strictEqual(sandbox.GraphingHub.state.params.k.value, 1, 'Default parameter value must be 1');
    assert.strictEqual(elementsById.graphParametersPanel.classList.contains('hidden'), false, 'Parameter slider panel must be visible');

    // Toggle visibility and remove row
    const addedId = sandbox.GraphingHub.state.functions[1].id;
    sandbox.GraphingHub.toggleRowVisibility(addedId);
    assert.strictEqual(sandbox.GraphingHub.state.functions[1].visible, false);
    sandbox.GraphingHub.removeExpressionRow(addedId);
    assert.strictEqual(sandbox.GraphingHub.state.functions.length, 1);
    assert.strictEqual(elementsById.graphParametersPanel.classList.contains('hidden'), true, 'Parameter panel hides when parameter row removed');

    // Fullscreen graph toggle & Escape exit must preserve calculator expression
    VisualMathEditor.clear();
    sandbox.handleCalcButton('num', '4');
    sandbox.handleCalcButton('num', '2');
    assert.strictEqual(sandbox.setGraphFullscreen(true), true);
    assert.strictEqual(elementsById.rightWorkspaceCard.classList.contains('is-graph-fullscreen'), true);
    assert.strictEqual(sandbox.document.body.classList.contains('graph-fullscreen-open'), true);
    assert.strictEqual(elementsById['graph-fullscreen-btn'].classList.contains('is-active'), true);

    (docListeners.keydown || []).forEach(fn => fn({ key: 'Escape', preventDefault: () => {}, stopPropagation: () => {} }));
    assert.strictEqual(elementsById.rightWorkspaceCard.classList.contains('is-graph-fullscreen'), false, 'Escape must exit graph fullscreen');
    assert.strictEqual(sandbox.document.body.classList.contains('graph-fullscreen-open'), false);
    assert.strictEqual(VisualMathEditor.serialize(), '42', 'Escape exiting fullscreen must not wipe calculator input');

    // Viewport pan/zoom bounds helper updates graphRenderState
    sandbox.plotGraphingHub(true);
    sandbox.applyGraphViewportBounds(-5, 5, -8, 8);
    const rs = vm.runInNewContext('graphRenderState', sandbox);
    assert.strictEqual(rs.xMin, -5);
    assert.strictEqual(rs.xMax, 5);
    assert.strictEqual(rs.yMin, -8);
    assert.strictEqual(rs.yMax, 8);
});

// -----------------------------------------------------------------------------
// 7. UX Polish v1.0.1: Labs Label Removal, Hold-to-Delete & Fullscreen Graph
// -----------------------------------------------------------------------------
console.log('\n[7] UX Polish: Labs Removal, Hold-to-Delete & Fullscreen Graph');

it('Labs text and LABS pill badge are removed across HTML, i18n, and CSS while keeping Advanced Features card', () => {
    assert.ok(!html.includes('(Labs)'), 'Visible (Labs) text must be removed from index.html');
    assert.ok(!html.includes('labs-pill-badge') && !html.includes('>LABS<'), 'LABS pill badge must be removed from index.html');
    assert.ok(html.includes('id="labsSettingsCard"') && html.includes('data-i18n="labsEmptyState"'), 'Advanced Features card must show localized empty state');

    assert.strictEqual(I18n.translations.az.labsSectionTitle, 'Təkmilləşmiş Xüsusiyyətlər');
    assert.strictEqual(I18n.translations.en.labsSectionTitle, 'Advanced Features');
    assert.ok(!('labsBadge' in I18n.translations.az) && !('labsBadge' in I18n.translations.en), 'labsBadge key must be removed');
    assert.ok(!css.includes('.labs-pill-badge'), '.labs-pill-badge style rule must be removed from style.css');
});

it('Fullscreen toggle button, overlay CSS, and canvas touch/mouse pan-zoom handlers are wired', () => {
    assert.ok(html.includes('id="graph-fullscreen-btn"'), 'Graph zoom toolbar must include #graph-fullscreen-btn');
    assert.ok(html.includes('class="graph-fs-icon icon-expand"') && html.includes('class="graph-fs-icon icon-collapse"'), 'Expand and collapse SVG icons must exist');
    assert.ok(css.includes('.visual-model-card.is-graph-fullscreen') && css.includes('body.graph-fullscreen-open'), 'Fullscreen CSS rules must exist');
    assert.ok(css.includes('touch-action: none'), '#graphCanvas must disable conflicting browser touch scrolling');
    assert.ok(css.includes('.calc-key.key-backspace') && css.includes('user-select: none'), 'Backspace key must suppress text selection on long-press');
    assert.ok(appJs.includes('initGraphFullscreen') && appJs.includes('applyGraphViewportBounds'), 'Fullscreen and bounds helpers must exist in app.js');
});

it('Hold-to-delete on backspace performs single delete on tap and repeats at 75ms after 400ms hold', () => {
    // Deterministic fake timer clock to verify 400ms hold + 75ms repeat + no double-delete on click
    let now = 0;
    let nextTimerId = 1;
    const timers = new Map();
    const fakeSetTimeout = (cb, ms = 0) => {
        const id = nextTimerId++;
        timers.set(id, { cb, at: now + ms, interval: null });
        return id;
    };
    const fakeClearTimeout = (id) => timers.delete(id);
    const fakeSetInterval = (cb, ms = 75) => {
        const id = nextTimerId++;
        timers.set(id, { cb, at: now + ms, interval: ms });
        return id;
    };
    const fakeClearInterval = (id) => timers.delete(id);
    const advanceTimersBy = (ms) => {
        const target = now + ms;
        while (true) {
            let earliest = null;
            for (const [id, t] of timers.entries()) {
                if (t.at <= target && (!earliest || t.at < earliest.t.at)) {
                    earliest = { id, t };
                }
            }
            if (!earliest) break;
            now = earliest.t.at;
            if (earliest.t.interval !== null) {
                earliest.t.at = now + earliest.t.interval;
            } else {
                timers.delete(earliest.id);
            }
            earliest.t.cb();
        }
        now = target;
    };

    const mkBtn = (action) => {
        const listeners = {};
        const cls = new Set(['calc-key', 'key-del', 'key-backspace']);
        return {
            dataset: { action },
            classList: {
                add: (c) => cls.add(c),
                remove: (c) => cls.delete(c),
                contains: (c) => cls.has(c)
            },
            addEventListener: (ev, cb) => { listeners[ev] = listeners[ev] || []; listeners[ev].push(cb); },
            closest: () => null,
            dispatch: (ev, payload = {}) => (listeners[ev] || []).forEach(fn => fn({ pointerType: 'touch', button: 0, target: { closest: () => null }, ...payload }))
        };
    };

    const basicBackspace = mkBtn('backspace');
    basicBackspace.closest = () => basicBackspace;
    const btnsListeners = {};
    const btnsEl = {
        addEventListener: (ev, cb) => { btnsListeners[ev] = btnsListeners[ev] || []; btnsListeners[ev].push(cb); },
        querySelectorAll: () => [basicBackspace],
        click: (btn) => (btnsListeners.click || []).forEach(fn => fn({ target: { closest: (sel) => sel === '#calcKeyPopover' ? null : btn } }))
    };

    const storage = {};
    const docListeners = {};
    const makeSimpleEl = (id) => {
        const cls = new Set();
        return {
            id, value: '', textContent: '', innerHTML: '', checked: false, dataset: {}, style: {},
            parentElement: { classList: { contains: () => true }, clientWidth: 400, clientHeight: 300 },
            classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), toggle: (c, f) => { const n = typeof f === 'boolean' ? f : !cls.has(c); if (n) cls.add(c); else cls.delete(c); return n; }, contains: (c) => cls.has(c) },
            addEventListener: () => {}, appendChild: () => {}, setAttribute: () => {}, querySelector: () => null, querySelectorAll: () => [], closest: () => null, focus: () => {},
            getContext: () => ({ scale: () => {}, fillRect: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, stroke: () => {}, fillText: () => {}, arc: () => {}, fill: () => {}, save: () => {}, restore: () => {}, setLineDash: () => {}, measureText: () => ({ width: 40 }) })
        };
    };
    const els = {
        calcButtons: btnsEl,
        calcExpression: makeSimpleEl('calcExpression'),
        calcResult: makeSimpleEl('calcResult'),
        graphCanvas: makeSimpleEl('graphCanvas')
    };

    const sb = {
        console, Math, Number, String, Boolean, Array, Object, JSON, Date, RegExp, Error,
        setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout,
        setInterval: fakeSetInterval, clearInterval: fakeClearInterval,
        requestAnimationFrame: (cb) => fakeSetTimeout(cb, 0),
        addEventListener: () => {}, dispatchEvent: () => {},
        localStorage: { getItem: (k) => (k in storage ? storage[k] : null), setItem: (k, v) => { storage[k] = String(v); }, removeItem: (k) => { delete storage[k]; } },
        sessionStorage: { getItem: () => null, setItem: () => {} },
        navigator: { onLine: true, vibrate: () => {} },
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
        MathCore: require(path.join(ROOT, 'js/math-core.js')),
        VisualMathEditor,
        I18n,
        GuideBot: require(path.join(ROOT, 'js/guide-bot.js')),
        VisualCharts: require(path.join(ROOT, 'js/visual-charts.js')),
        StepSolver: require(path.join(ROOT, 'js/step-solver.js')),
        document: {
            documentElement: { classList: makeSimpleEl().classList, lang: 'az' },
            body: { ...makeSimpleEl('body'), contains: () => true },
            createElement: (tag) => makeSimpleEl(tag),
            getElementById: (id) => els[id] || (els[id] = makeSimpleEl(id)),
            querySelector: () => null,
            querySelectorAll: () => [],
            addEventListener: (ev, cb) => { docListeners[ev] = docListeners[ev] || []; docListeners[ev].push(cb); }
        },
        getComputedStyle: () => ({ getPropertyValue: () => '#4F46E5' })
    };
    sb.window = sb;
    sb.self = sb;

    vm.runInNewContext(appJs, sb, { filename: 'app.js' });
    (docListeners.DOMContentLoaded || []).forEach(fn => fn());

    // 1. Short tap deletes exactly ONCE (even when click follows pointerup)
    VisualMathEditor.clear();
    '12345'.split('').forEach(d => sb.handleCalcButton('num', d));
    assert.strictEqual(VisualMathEditor.serialize(), '12345');

    basicBackspace.dispatch('pointerdown');
    advanceTimersBy(100);
    basicBackspace.dispatch('pointerup');
    btnsEl.click(basicBackspace);
    assert.strictEqual(VisualMathEditor.serialize(), '1234', 'Short tap + synthetic click must only delete 1 char');
    advanceTimersBy(100);

    // 2. Hold 400ms + 3 * 75ms deletes initial char (1) + 400ms step (1) + 2 repeats (wait: 400 + 150 = 4 chars)
    VisualMathEditor.clear();
    '987654321'.split('').forEach(d => sb.handleCalcButton('num', d));
    basicBackspace.dispatch('pointerdown'); // deletes '1' immediately -> '98765432'
    assert.strictEqual(VisualMathEditor.serialize(), '98765432');
    advanceTimersBy(400); // fires holdTimer -> deletes '2' -> '9876543', starts 75ms repeat
    assert.strictEqual(VisualMathEditor.serialize(), '9876543');
    assert.strictEqual(basicBackspace.classList.contains('is-repeating'), true);
    advanceTimersBy(225); // 3 * 75ms -> deletes '3', '4', '5' -> '9876'
    assert.strictEqual(VisualMathEditor.serialize(), '9876');

    basicBackspace.dispatch('pointerleave');
    assert.strictEqual(basicBackspace.classList.contains('is-repeating'), false);
    advanceTimersBy(300); // no further deletes after pointerleave
    assert.strictEqual(VisualMathEditor.serialize(), '9876', 'Repeat must stop on pointerleave');

    // 3. Holding until empty stops cleanly without errors
    basicBackspace.dispatch('pointerdown'); // '987'
    advanceTimersBy(800);
    assert.strictEqual(VisualMathEditor.isEmpty(), true, 'Continuous hold must empty expression cleanly');
    assert.strictEqual(basicBackspace.classList.contains('is-repeating'), false, 'Repeat state clears automatically once empty');
    basicBackspace.dispatch('pointerup');

    // 4. Semver comparison against Mobile v1.1.0
    assert.strictEqual(sb.compareSemver('v1.1.0', '1.1.0'), 0);
    assert.strictEqual(sb.compareSemver('v1.1.1', '1.1.0'), 1);
    assert.strictEqual(sb.compareSemver('v1.2.0', '1.1.0'), 1);
    assert.strictEqual(sb.compareSemver('v1.0.0', '1.1.0'), -1);
});

// -----------------------------------------------------------------------------
// 8. Mobile v1.1.0 UX, Layout, Placeholder, Haptics & Gesture Tests
// -----------------------------------------------------------------------------
console.log('\n[8] Mobile v1.1.0: Header Cleanup, Full-Height Calc, Placeholder, Haptics & Gestures');

it('Top header badge removed, Android VIBRATE permission added, and full-height calculator CSS configured', () => {
    const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.ok(!html.includes('class="mobile-top-version"'), 'Top header Mobile v1.0.0 badge must be removed from index.html');
    assert.ok(!css.includes('.mobile-top-version'), '.mobile-top-version CSS rule must be removed');
    assert.ok(html.includes('data-i18n="appVersionVal"'), 'Parametrlər -> Sistem Məlumatı version info must remain intact');

    assert.ok(manifest.includes('android.permission.VIBRATE'), 'AndroidManifest.xml must declare VIBRATE permission');
    assert.ok(css.includes('min-height: calc(100dvh - var(--header-height'), 'Calculator section must use 100dvh full-height layout');
    assert.ok(css.includes('.split-workspace-grid.is-calc-full .right-panel-col'), 'Split grid must hide right panel when steps are hidden');
    assert.ok(css.includes('.calc-result-text.is-placeholder') && css.includes('opacity: 0.42'), 'Low-contrast placeholder CSS must exist');
    assert.ok(css.includes('.calc-popover-option.is-hovered'), 'Slide-to-select hover style must exist');

    assert.strictEqual(I18n.translations.az.calcPlaceholder, 'Bir riyazi misal daxil edin...');
    assert.strictEqual(I18n.translations.en.calcPlaceholder, 'Enter a math expression...');
});

it('Conditional Həll Addımları, bilingual placeholder, Capacitor/navigator haptics & display swipe work at runtime', () => {
    const storage = {};
    const docListeners = {};
    let vibrateCount = 0;
    let lastVibrateMs = 0;
    let capImpactCalls = 0;

    const makeEl = (id) => {
        const cls = new Set();
        const listeners = {};
        return {
            id, value: '', textContent: '', innerHTML: '', checked: false, dataset: {}, style: {},
            parentElement: { classList: { contains: () => true }, clientWidth: 400, clientHeight: 300 },
            classList: {
                add: (...c) => c.forEach(x => cls.add(x)),
                remove: (...c) => c.forEach(x => cls.delete(x)),
                toggle: (c, f) => { const n = typeof f === 'boolean' ? f : !cls.has(c); if (n) cls.add(c); else cls.delete(c); return n; },
                contains: (c) => cls.has(c)
            },
            addEventListener: (ev, cb) => { listeners[ev] = listeners[ev] || []; listeners[ev].push(cb); },
            dispatch: (ev, payload = {}) => (listeners[ev] || []).forEach(fn => fn({ preventDefault: () => {}, stopPropagation: () => {}, ...payload })),
            appendChild: () => {}, setAttribute: () => {}, querySelector: () => null, querySelectorAll: () => [], closest: () => null, focus: () => {},
            getContext: () => ({ scale: () => {}, fillRect: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, stroke: () => {}, fillText: () => {}, arc: () => {}, fill: () => {}, save: () => {}, restore: () => {}, setLineDash: () => {}, measureText: () => ({ width: 40 }) })
        };
    };

    const splitGrid = makeEl('splitGrid');
    const displayChassis = makeEl('calcDisplayChassis');
    const els = {
        calcExpression: makeEl('calcExpression'),
        calcResult: makeEl('calcResult'),
        rightWorkspaceCard: makeEl('rightWorkspaceCard'),
        solverContainer: makeEl('solver-container'),
        'solver-container': makeEl('solver-container'),
        'solver-empty': makeEl('solver-empty'),
        'solver-content': makeEl('solver-content'),
        graphCanvas: makeEl('graphCanvas')
    };

    const winListeners = {};
    const sb = {
        console, Math, Number, String, Boolean, Array, Object, JSON, Date, RegExp, Error,
        setTimeout, clearTimeout, setInterval, clearInterval,
        requestAnimationFrame: (cb) => setTimeout(cb, 0),
        addEventListener: (ev, cb) => { winListeners[ev] = winListeners[ev] || []; winListeners[ev].push(cb); },
        dispatchEvent: () => {},
        localStorage: {
            getItem: (k) => (k in storage ? storage[k] : null),
            setItem: (k, v) => { storage[k] = String(v); },
            removeItem: (k) => { delete storage[k]; }
        },
        sessionStorage: { getItem: () => null, setItem: () => {} },
        navigator: {
            onLine: true,
            vibrate: (ms) => { vibrateCount++; lastVibrateMs = ms; }
        },
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
        MathCore: require(path.join(ROOT, 'js/math-core.js')),
        VisualMathEditor,
        I18n,
        GuideBot: require(path.join(ROOT, 'js/guide-bot.js')),
        VisualCharts: require(path.join(ROOT, 'js/visual-charts.js')),
        StepSolver: require(path.join(ROOT, 'js/step-solver.js')),
        document: {
            documentElement: { classList: makeEl().classList, lang: 'az' },
            body: makeEl('body'),
            createElement: (tag) => makeEl(tag),
            getElementById: (id) => els[id] || (els[id] = makeEl(id)),
            querySelector: (sel) => {
                if (sel === '.split-workspace-grid') return splitGrid;
                if (sel === '.calc-display-chassis') return displayChassis;
                return null;
            },
            querySelectorAll: () => [],
            addEventListener: (ev, cb) => { docListeners[ev] = docListeners[ev] || []; docListeners[ev].push(cb); }
        },
        getComputedStyle: () => ({ getPropertyValue: () => '#4F46E5' })
    };
    sb.window = sb;
    sb.self = sb;

    vm.runInNewContext(appJs, sb, { filename: 'app.js' });
    (docListeners.DOMContentLoaded || []).forEach(fn => fn());

    // 1. Launch state: placeholder shown, rightWorkspaceCard hidden
    assert.strictEqual(els.calcResult.classList.contains('is-placeholder'), true);
    assert.strictEqual(els.calcResult.textContent, 'Bir riyazi misal daxil edin...');
    assert.strictEqual(els.rightWorkspaceCard.classList.contains('hidden'), true, 'Həll Addımları must be hidden on launch');
    assert.strictEqual(splitGrid.classList.contains('is-calc-full'), true);

    // Language switch updates placeholder immediately when empty
    storage.math_engine_az_lang = 'en';
    I18n.setLanguage('en');
    sb.refreshLocalizedUI();
    assert.strictEqual(els.calcResult.textContent, 'Enter a math expression...');
    storage.math_engine_az_lang = 'az';
    I18n.setLanguage('az');
    sb.refreshLocalizedUI();
    assert.strictEqual(els.calcResult.textContent, 'Bir riyazi misal daxil edin...');

    // 2. Typing keeps Həll Addımları hidden & removes placeholder
    VisualMathEditor.clear();
    sb.handleCalcButton('num', '4');
    sb.handleCalcButton('op', '+');
    sb.handleCalcButton('num', '5');
    assert.strictEqual(els.calcResult.classList.contains('is-placeholder'), false, 'Placeholder must disappear on input');
    assert.strictEqual(els.rightWorkspaceCard.classList.contains('hidden'), true, 'Həll Addımları must remain hidden while typing');

    // 3. Pressing = evaluates and reveals Həll Addımları
    sb.handleCalcButton('equals');
    assert.strictEqual(els.calcResult.textContent, '9');
    assert.strictEqual(els.rightWorkspaceCard.classList.contains('hidden'), false, 'Həll Addımları must reveal after =');
    assert.strictEqual(splitGrid.classList.contains('is-calc-full'), false);

    // 4. Pressing C hides Həll Addımları and restores placeholder
    sb.handleCalcButton('allClear');
    assert.strictEqual(els.rightWorkspaceCard.classList.contains('hidden'), true, 'Həll Addımları must hide on C');
    assert.strictEqual(els.calcResult.classList.contains('is-placeholder'), true);

    // 5. Micro-haptics fallback & Capacitor ApkUpdater.microTick support (restricted to calculator keypad)
    sb.triggerHaptic();
    assert.ok(vibrateCount >= 1 && lastVibrateMs >= 10 && lastVibrateMs <= 15, 'triggerHaptic() must fire a subtle 10-15ms navigator.vibrate fallback');
    vibrateCount = 0;
    sb.triggerKeypadHaptic();
    assert.ok(vibrateCount >= 1 && lastVibrateMs >= 10 && lastVibrateMs <= 15, 'Fallback navigator.vibrate(10-15ms) must fire on keypad');
    let microTickCalls = 0;
    sb.Capacitor = { Plugins: { ApkUpdater: { microTick: () => { microTickCalls++; return Promise.resolve(); } } } };
    sb.triggerKeypadHaptic();
    assert.strictEqual(microTickCalls, 1, 'Capacitor ApkUpdater.microTick must be invoked when available');

    // 6. Display swipe cursor navigation (18px horizontal threshold)
    let leftCount = 0;
    let rightCount = 0;
    VisualMathEditor.navigateLeft = () => { leftCount++; };
    VisualMathEditor.navigateRight = () => { rightCount++; };
    displayChassis.dispatch('pointerdown', { pointerType: 'touch', clientX: 200, clientY: 50, target: displayChassis });
    (winListeners.pointermove || []).forEach(fn => fn({ clientX: 160, clientY: 50 })); // -40px -> 2 left steps (lastStepX=164)
    (winListeners.pointermove || []).forEach(fn => fn({ clientX: 185, clientY: 50 })); // +21px from 164 -> 1 right step
    (winListeners.pointerup || []).forEach(fn => fn({}));
    assert.strictEqual(leftCount, 2, 'Swipe left must move cursor left per 18px step');
    assert.strictEqual(rightCount, 1, 'Swipe right must move cursor right per 18px step');
});

// -----------------------------------------------------------------------------
// 9. Mobile v1.2.0: Card-Deck Steps, N-th Root, Graph POI/Sliders & OTA Installer
// -----------------------------------------------------------------------------
console.log('\n[9] Mobile v1.2.0: Card-Deck Steps, N-th Root, Graph POI/Sliders & OTA Installer');

it('Stacked Card-Deck Carousel CSS & markup are configured for Həll Addımları', () => {
    assert.ok(css.includes('.step-deck-stage .deck-card.is-deck-next') && css.includes('translateY(10px) scale(0.96)'), 'Next deck card peeking transform must exist');
    assert.ok(css.includes('.step-deck-nav-btn') && appJs.includes('stepDeckPrevBtn') && appJs.includes('stepDeckNextBtn'), 'Card-deck navigation buttons must exist');
    assert.ok(appJs.includes('selectionChanged'), 'Haptics.selectionChanged() must be wired for deck & POI snap');
});

it('Editable N-th root (nthroot) works in MathEditor, MathCore, and StepSolver', () => {
    // Odd real root of negative number
    assert.strictEqual(MathCore.nthRoot(-8, 3), -2, 'nthRoot(-8, 3) must equal -2');
    assert.strictEqual(MathCore.evaluate('nthRoot(-27, 3)'), -3, 'evaluate("nthRoot(-27, 3)") must equal -3');
    assert.strictEqual(MathCore.evaluate('nthRoot(16, 4)'), 2, 'evaluate("nthRoot(16, 4)") must equal 2');

    // VisualMathEditor 2-slot nthroot node & navigation
    const ed = VisualMathEditor.create();
    ed.insertNthRoot();
    ed.insertToken('3');
    ed.navigateRight();
    ed.insertToken('-8');
    const serialized = ed.serialize();
    assert.strictEqual(serialized, 'nthRoot(-8, 3)', '2-slot nthroot must serialize to nthRoot(-8, 3)');
    assert.strictEqual(MathCore.evaluate(serialized), -2, 'Serialized nthroot must evaluate to -2');
    assert.ok(ed.renderHtml().includes('vmath-nthroot') && ed.renderHtml().includes('vmath-root-deg'), 'HTML must render vmath-nthroot with root degree slot');

    // Atomic deletion removes entire nthroot cleanly when slot is empty
    const ed2 = VisualMathEditor.create();
    ed2.insertNthRoot();
    ed2.deleteAtomic();
    assert.strictEqual(ed2.isEmpty(), true, 'Atomic delete on empty nthroot degree slot must remove node cleanly');

    // StepSolver explains nthRoot(-8, 3)
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    const sol = StepSolver.solve('nthRoot(-8, 3)', 'DEG');
    assert.strictEqual(sol.finalResult, -2);
    assert.ok(sol.steps.length >= 2, 'StepSolver must generate steps for nthRoot');
});

it('VisualCharts detects Graph POIs (roots, y-intercept, extrema, intersections) & snaps within 24px', () => {
    const VisualCharts = require(path.join(ROOT, 'js/visual-charts.js'));
    const curves = [
        { id: 'f1', label: 'f₁(x)', expr: 'x^2 - 4', color: '#4F46E5' },
        { id: 'f2', label: 'f₂(x)', expr: '0', color: '#10B981' }
    ];
    const pois = VisualCharts.detectGraphPOIs(curves, -5, 5, {}, 'RAD', MathCore);
    assert.ok(pois.roots.some(r => Math.abs(r.x - 2) < 1e-3), 'Must detect root x = 2');
    assert.ok(pois.yIntercepts.some(p => p.x === 0 && p.y === -4), 'Must detect y-intercept (0, -4)');
    assert.ok(pois.extrema.some(e => e.kind === 'min' && Math.abs(e.x) < 1e-3 && Math.abs(e.y + 4) < 1e-3), 'Must detect local min at (0, -4)');

    const params = MathCore.extractParameters('a*x^2 + b*x + c');
    assert.deepStrictEqual(params, ['a', 'b', 'c'], 'Must auto-detect multiple free parameters a, b, c');

    const toX = (x) => ((x + 5) / 10) * 400;
    const toY = (y) => 300 - ((y + 10) / 20) * 300;
    const snapped = VisualCharts.findSnappedPOI(pois.all, toX(2) + 10, toY(0) - 5, toX, toY, 24);
    assert.ok(snapped && Math.abs(snapped.x - 2) < 1e-3, 'Must snap to POI within 24px radius');
    assert.ok(html.includes('id="graphZoomLockSegmented"'), 'Axis zoom-lock toggle (XY/X/Y) must exist');
});

it('In-App OTA APK Downloader & Native Android Installer (ApkInstallerPlugin) are wired', () => {
    const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    const mainAct = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/sabirliugur/mathengineaz/MainActivity.java'), 'utf8');
    const pluginPath = path.join(ROOT, 'android/app/src/main/java/com/sabirliugur/mathengineaz/ApkInstallerPlugin.java');
    assert.ok(fs.readFileSync(path.join(ROOT, 'android/app/src/github/AndroidManifest.xml'), 'utf8').includes('android.permission.REQUEST_INSTALL_PACKAGES'), 'github flavor AndroidManifest.xml must declare REQUEST_INSTALL_PACKAGES');
    assert.ok(!manifest.includes('android.permission.REQUEST_INSTALL_PACKAGES'), 'main AndroidManifest.xml must not declare REQUEST_INSTALL_PACKAGES');
    assert.ok(fs.existsSync(pluginPath), 'ApkInstallerPlugin.java must exist');
    assert.ok(mainAct.includes('registerPlugin(ApkInstallerPlugin.class)'), 'MainActivity.java must register ApkInstallerPlugin');
    assert.ok(html.includes('id="otaUpdateModal"') && appJs.includes('startInAppApkUpdate'), 'In-app OTA update modal & streaming downloader must exist');
});

// -----------------------------------------------------------------------------
// 10. Mobile v1.3.0: Offline PNG Share, WebView Lock, StatusBar & ApkUpdaterPlugin
// -----------------------------------------------------------------------------
console.log('\n[10] Mobile v1.3.0: Offline PNG Share, WebView Lock, StatusBar & ApkUpdaterPlugin');

it('Offline PNG Share buttons and Capacitor Share/Filesystem integration are wired', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    assert.ok(pkg.dependencies['@capacitor/share'], '@capacitor/share must be in package.json');
    assert.ok(pkg.dependencies['@capacitor/filesystem'], '@capacitor/filesystem must be in package.json');
    assert.ok(html.includes('id="graphShareBtn"') && html.includes('id="solverShareBtn"'), 'Share buttons must exist for Graph and Solution Steps');
    assert.ok(appJs.includes('shareGraphImage') && appJs.includes('shareSolutionImage') && appJs.includes('math-engine-graph.png') && appJs.includes('math-engine-solution.png'), 'PNG share helpers must exist in app.js');
});

it('WebView performance lock CSS and dynamic StatusBar contrast sync are configured', () => {
    assert.ok(css.includes('overscroll-behavior-y: none'), 'overscroll-behavior-y: none must be set');
    assert.ok(css.includes('touch-action: manipulation'), 'touch-action: manipulation must be set on interactive buttons');
    assert.ok(css.includes('-webkit-text-size-adjust: 100%') && css.includes('text-size-adjust: 100%'), 'text-size-adjust: 100% must be set');
    assert.ok(appJs.includes('StatusBar') && appJs.includes('setStyle'), 'applyTheme must sync Capacitor StatusBar style');
});

it('Native ApkUpdaterPlugin.java, file_paths.xml & zero-browser OTA flow are configured', () => {
    const updaterPath = path.join(ROOT, 'android/app/src/main/java/com/sabirliugur/mathengineaz/ApkUpdaterPlugin.java');
    const mainAct = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/sabirliugur/mathengineaz/MainActivity.java'), 'utf8');
    const filePaths = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/xml/file_paths.xml'), 'utf8');
    const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.ok(fs.existsSync(updaterPath), 'ApkUpdaterPlugin.java must exist');
    const updaterSrc = fs.readFileSync(updaterPath, 'utf8');
    assert.ok(updaterSrc.includes('downloadAndInstall') && updaterSrc.includes('downloadProgress') && updaterSrc.includes('canRequestPackageInstalls'), 'ApkUpdaterPlugin must implement downloadAndInstall, downloadProgress, and permission check');
    assert.ok(mainAct.includes('registerPlugin(ApkUpdaterPlugin.class)'), 'MainActivity.java must register ApkUpdaterPlugin');
    assert.ok(filePaths.includes('<cache-path name="apk_cache" path="." />'), 'file_paths.xml must declare apk_cache');
    assert.ok(fs.readFileSync(path.join(ROOT, 'android/app/src/github/AndroidManifest.xml'), 'utf8').includes('android.permission.REQUEST_INSTALL_PACKAGES'), 'github flavor AndroidManifest.xml must declare REQUEST_INSTALL_PACKAGES');
    assert.ok(!manifest.includes('android.permission.REQUEST_INSTALL_PACKAGES'), 'main AndroidManifest.xml must not declare REQUEST_INSTALL_PACKAGES');
    assert.ok(appJs.includes('apkUpdater.downloadAndInstall'), 'app.js must wire ApkUpdater.downloadAndInstall');
});

// -----------------------------------------------------------------------------
// 11. Mobile v1.4.0: Smart Formula Hub, History Pin/Label/Worksheet & CI
// -----------------------------------------------------------------------------
console.log('\n[11] Mobile v1.4.0: Smart Formula Hub, Pinned/Labeled History Worksheet & CI');

it('FormulaHub bilingual catalog covers all 4 categories and search filters work in AZ & EN', () => {
    const FormulaHub = require(path.join(ROOT, 'js/formula-hub.js'));
    assert.ok(html.includes('data-subtab="formulas"') && html.includes('id="sub-formulas"'), 'Formulas subtab inside Algebra must exist without bottom bar');
    assert.ok(!html.includes('id="mobileBottomNav"'), 'No bottom bar must be added');

    const cats = ['algebra', 'trigonometry', 'geometry', 'calculus'];
    for (const c of cats) {
        const list = FormulaHub.getFormulas(c, '', 'az');
        assert.ok(list.length >= 4, `Category ${c} must have at least 4 formulas`);
    }

    for (const f of FormulaHub.FORMULAS) {
        assert.ok(f.az && f.az.title && f.az.badge && f.az.desc, `Formula ${f.id} missing AZ localization`);
        assert.ok(f.en && f.en.title && f.en.badge && f.en.desc, `Formula ${f.id} missing EN localization`);
        assert.ok(f.formulaHtml && f.formulaHtml.length > 0, `Formula ${f.id} missing visual formulaHtml`);
        if (f.actionType === 'editor') {
            assert.ok(Array.isArray(f.template) && f.template.length > 0, `Editor formula ${f.id} must define AST template`);
        } else {
            assert.strictEqual(f.actionType, 'module');
            assert.ok(f.target && f.target.tab, `Module formula ${f.id} must define navigation target`);
        }
    }

    assert.ok(FormulaHub.getFormulas('all', 'Diskriminant', 'az').some(f => f.id === 'discriminant'), 'AZ search must match Discriminant');
    assert.ok(FormulaHub.getFormulas('all', 'Heron', 'en').some(f => f.id === 'heron_area'), 'EN search must match Heron formula');
});

it('VisualMathEditor supports editable parameter boxes (loadTemplate) and AST evaluation', () => {
    const FormulaHub = require(path.join(ROOT, 'js/formula-hub.js'));
    const disc = FormulaHub.FORMULAS.find(f => f.id === 'discriminant');
    const quad = FormulaHub.FORMULAS.find(f => f.id === 'quadratic_formula');

    const ed = VisualMathEditor.create();
    ed.loadTemplate(disc.template);
    assert.ok(ed.renderHtml().includes('vmath-box-node') && ed.renderHtml().includes('data-hint="b"'), 'Template must render editable parameter box slots with hint');

    // Fill b = 5, a = 1, c = 6 in b^2 - 4*a*c => 25 - 24 = 1
    ed.insertToken('5');
    const stepRightToSlot = (targetHint) => {
        const re = new RegExp(`vmath-slot vmath-box is-active-slot"[^>]*data-hint="${targetHint}"`);
        for (let k = 0; k < 25; k++) {
            ed.navigateRight();
            if (re.test(ed.renderHtml())) {
                break;
            }
        }
    };
    stepRightToSlot('a');
    ed.insertToken('1');
    stepRightToSlot('c');
    ed.insertToken('6');
    const expr = ed.serialize();
    assert.strictEqual(MathCore.evaluate(expr), 1, `Filled discriminant AST (${expr}) must evaluate to 1`);

    // Test Quadratic Formula AST injection (-b + sqrt(b^2 - 4ac)) / (2a) for a=1, b=-3, c=2 => (-(-3)+sqrt(9-8))/2 = 2
    ed.loadTemplate(quad.template);
    assert.ok(ed.renderHtml().includes('vmath-frac') && ed.renderHtml().includes('vmath-sqrt'), 'Quadratic template must render stacked fraction & radical');
});

it('MathCore.HistoryStore persists pinned/label fields, sorts pinned items to top & wires Worksheet PNG', () => {
    const store = {};
    const sandbox = {
        console,
        Math, Number, String, Boolean, Array, Object, JSON, Date, RegExp, Error,
        localStorage: {
            getItem: (k) => (k in store ? store[k] : null),
            setItem: (k, v) => { store[k] = String(v); },
            removeItem: (k) => { delete store[k]; }
        },
        sessionStorage: { getItem: () => null, setItem: () => {} }
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;
    const mcSrc = fs.readFileSync(path.join(ROOT, 'js/math-core.js'), 'utf8');
    vm.runInNewContext(mcSrc, sandbox, { filename: 'math-core.js' });
    const H = sandbox.MathCore.HistoryStore;

    const e1 = H.add('Kalkulyator', '2 + 2', '4');
    const e2 = H.add('Kalkulyator', '3 * 7', '21');
    const e3 = H.add('Kalkulyator', '5^2', '25');
    assert.strictEqual(H.getAll()[0].id, e3.id, 'Most recent item must be first initially');

    H.setLabel(e1.id, 'DİM Sınaq №4 — Sual 18');
    H.togglePin(e1.id);
    const listAfterPin = H.getAll();
    assert.strictEqual(listAfterPin[0].id, e1.id, 'Pinned item must anchor at the very top');
    assert.strictEqual(listAfterPin[0].pinned, true);
    assert.strictEqual(listAfterPin[0].label, 'DİM Sınaq №4 — Sual 18');

    // Adding a new unpinned entry keeps pinned item at index 0
    const e4 = H.add('Kalkulyator', '10 / 2', '5');
    const listAfterAdd = H.getAll();
    assert.strictEqual(listAfterAdd[0].id, e1.id, 'Pinned entry must stay above newly added entries');
    assert.strictEqual(listAfterAdd[1].id, e4.id, 'New unpinned entry must appear right below pinned items');

    // Unpinning restores chronological sorting under pinned items
    H.togglePin(e1.id);
    assert.strictEqual(H.getAll().every(x => !x.pinned), true);

    assert.ok(html.includes('id="worksheetSelectToggleBtn"') && html.includes('id="shareWorksheetBtn"'), 'Worksheet selection controls must exist in index.html');
    assert.ok(appJs.includes('shareHistoryWorksheet') && appJs.includes('math-engine-worksheet.png'), 'Worksheet PNG exporter must exist in app.js');
});

it('GitHub Actions Android APK & AAB Release Workflow is configured', () => {
    const wfPath = path.join(ROOT, '.github/workflows/android-release.yml');
    assert.ok(fs.existsSync(wfPath), '.github/workflows/android-release.yml must exist');
    const wf = fs.readFileSync(wfPath, 'utf8');
    assert.ok(wf.includes("tags:") && wf.includes("'v*'"), 'Workflow must trigger on v* tags');
    assert.ok(wf.includes("node-version: '20'") && wf.includes("java-version: '17'"), 'Workflow must set up Node 20 and Java 17');
    assert.ok(wf.includes('KEYSTORE_BASE64') && wf.includes('KEYSTORE_PASSWORD') && wf.includes('KEY_ALIAS') && wf.includes('KEY_PASSWORD'), 'Workflow must wire keystore signing secrets');
    assert.ok(wf.includes('assembleGithubRelease') && wf.includes('bundlePlayRelease'), 'Workflow must build github flavor APK and play flavor AAB');
    assert.ok(wf.includes('softprops/action-gh-release@v2') && wf.includes('app-github-release.apk') && wf.includes('app-play-release.aab'), 'Workflow must publish APK and AAB to GitHub Release');
});

// -----------------------------------------------------------------------------
// 12. Mobile v1.5.0: GuideBot 2.0 (Conversational, Word-Problem Auto-Filler & Socratic)
// -----------------------------------------------------------------------------
console.log('\n[12] Mobile v1.5.0: GuideBot 2.0 Offline Assistant & Socratic Diagnostics');

it('GuideBot 2.0 evaluates decimal-comma expressions ("7,2/5?" -> 1.44) & quadratic equations ("x^2 - 5x + 6 = 0")', () => {
    assert.ok(!html.includes('id="guideBotInputForm"'), 'Conversational drawer input bar must be removed with the drawer');
    const res1 = GuideBot.processQuery('7,2/5?', { lang: 'az', angleMode: 'DEG' });
    assert.strictEqual(res1.intent, 'arithmetic');
    assert.strictEqual(res1.result, 1.44);
    assert.ok(res1.fraction && res1.fraction.n === 36 && res1.fraction.d === 25, 'Decimal 1.44 must simplify to 36/25');
    assert.ok(res1.actions.some(a => a.type === 'openCalc'), 'Arithmetic reply must offer Open in Calculator action');

    const res2 = GuideBot.processQuery('sqrt(144) + 3^2', { lang: 'en', angleMode: 'DEG' });
    assert.strictEqual(res2.intent, 'arithmetic');
    assert.strictEqual(res2.result, 21);

    const eqRes = GuideBot.processQuery('x^2 - 5x + 6 = 0', { lang: 'az' });
    assert.strictEqual(eqRes.intent, 'equation');
    assert.deepStrictEqual(eqRes.equation.solutions, [3, 2]);
    assert.ok(eqRes.actions.some(a => a.type === 'openAlgebra'), 'Equation reply must offer Open in Algebra action');
});

it('GuideBot 2.0 extracts word-problem parameters in AZ & EN and bridges FormulaHub queries', () => {
    const tri = GuideBot.processQuery('tərəfləri 3, 4, 5 olan üçbucaq', { lang: 'az' });
    assert.strictEqual(tri.intent, 'word_problem');
    assert.strictEqual(tri.wordProblem.params.shape, 'triangle');
    assert.strictEqual(tri.wordProblem.params.mode, 'heron');
    assert.strictEqual(tri.wordProblem.target.inputs.geo_a, 3);
    assert.strictEqual(tri.wordProblem.target.inputs.geo_b, 4);
    assert.strictEqual(tri.wordProblem.target.inputs.geo_c, 5);

    const cone = GuideBot.processQuery('radiusu 4, hündürlüyü 9 olan konus', { lang: 'az' });
    assert.strictEqual(cone.intent, 'word_problem');
    assert.strictEqual(cone.wordProblem.params.shape, 'cone');
    assert.strictEqual(cone.wordProblem.params.r, 4);
    assert.strictEqual(cone.wordProblem.params.h, 9);

    const quadWp = GuideBot.processQuery('quadratic a=1 b=-5 c=6', { lang: 'en' });
    assert.strictEqual(quadWp.intent, 'word_problem');
    assert.strictEqual(quadWp.wordProblem.target.inputs.qa, 1);
    assert.strictEqual(quadWp.wordProblem.target.inputs.qb, -5);
    assert.strictEqual(quadWp.wordProblem.target.inputs.qc, 6);

    const gcdWp = GuideBot.processQuery('24, 36 və 60 əbob əkob', { lang: 'az' });
    assert.strictEqual(gcdWp.intent, 'word_problem');
    assert.strictEqual(gcdWp.wordProblem.target.inputs.gcdLcmInput, '24, 36, 60');

    const statWp = GuideBot.processQuery('mean of 10, 20, 30, 40', { lang: 'en' });
    assert.strictEqual(statWp.intent, 'word_problem');
    assert.strictEqual(statWp.wordProblem.params.mean, 25);

    const trigAz = GuideBot.processQuery('triqonometrik düsturlar', { lang: 'az' });
    assert.strictEqual(trigAz.intent, 'formula_hub');
    assert.ok(trigAz.formulas.length >= 3, 'FormulaHub query "triqonometrik düsturlar" must return trigonometry formulas');

    const trigEn = GuideBot.processQuery('trigonometric formulas', { lang: 'en' });
    assert.strictEqual(trigEn.intent, 'formula_hub');
    assert.strictEqual(trigEn.formulas.length, trigAz.formulas.length, 'AZ and EN FormulaHub query parity');
});

it('GuideBot 2.0 detects angle mode mismatch (RAD vs DEG) and provides bilingual Socratic diagnostics', () => {
    const diagRad = GuideBot.diagnoseAngleMode('sin(90)', 'RAD', '', 'az');
    assert.ok(diagRad && diagRad.suggestedMode === 'DEG', 'Must detect sin(90) in RAD mode and suggest DEG');

    const diagDegPi = GuideBot.diagnoseAngleMode('sin(pi/2)', 'DEG', '', 'en');
    assert.ok(diagDegPi && diagDegPi.suggestedMode === 'RAD', 'Must detect sin(pi/2) in DEG mode and suggest RAD');

    const whyRes = GuideBot.processQuery('niyə sin(90) 1 vermir?', { lang: 'az', angleMode: 'RAD' });
    assert.strictEqual(whyRes.intent, 'angle_diagnostic');
    assert.strictEqual(whyRes.actions[0].payload.mode, 'DEG');

    const sStepAz = GuideBot.buildSocraticStepExplanation({ title: '1. Qarışıq kəsri düzgün olmayan kəsrə çevirin' }, '5 * 5 1/2', 'az');
    const sStepEn = GuideBot.buildSocraticStepExplanation({ title: '1. Convert mixed number to improper fraction' }, '5 * 5 1/2', 'en');
    assert.ok(sStepAz.title.length > 0 && sStepAz.body.length > 10);
    assert.ok(sStepEn.title.length > 0 && sStepEn.body.length > 10);

    const errAz = GuideBot.buildSocraticErrorDiagnosis('Sıfıra bölmə yolverilməzdir', '5 / 0', 'az');
    const errEn = GuideBot.buildSocraticErrorDiagnosis('Division by zero is undefined', '5 / 0', 'en');
    assert.ok(errAz.body.includes('0') && errEn.body.includes('0'));
    assert.ok(!html.includes('id="calcErrorExplainBtn"') && html.includes('id="calcAngleWarning"') && !appJs.includes('explainSolutionStep') && !appJs.includes('explainActiveError'), 'Explain in Guide buttons must be removed while Angle warning UI hook remains');
});

// -----------------------------------------------------------------------------
// 13. Mobile v1.6.0: GuideBot 2.1 (Draggable FAB, Bottom-Sheet UI, Smart Trig & Follow-Up Chips)
// -----------------------------------------------------------------------------
console.log('\n[13] Mobile v1.6.0: GuideBot 2.1 Draggable FAB, Bottom-Sheet UI & Smart Trig/Degree Parser');

it('Floating GuideBot FAB, backdrop and bottom sheet are removed while placeholders stay bilingual', () => {
    assert.ok(!html.includes('id="guideBotBackdrop"'), 'Dimming backdrop must be removed from index.html');
    assert.ok(!html.includes('class="guide-sheet-handle-bar"'), 'Bottom-sheet drag handle must be removed');
    assert.ok(!html.includes('id="guideBotTrigger"'), 'Draggable FAB must be removed');
    assert.ok(!html.includes('guide-bot-trigger'), 'Draggable FAB markup must be removed');
    assert.ok(I18n.TRANSLATIONS.az.guideBotSearchPlaceholder.includes('sin30°') && I18n.TRANSLATIONS.en.guideBotSearchPlaceholder.includes('sin30°'), 'Short input placeholder must include sin30° example in both languages');
});

it('Smart math normalizer evaluates "sin30", "SIN(30)", "sin30°" before formula lookup with DEG override and Calculator CTA', () => {
    assert.strictEqual(GuideBot.normalizeMathExpression('SIN(30)'), 'sin(30)');
    assert.strictEqual(GuideBot.normalizeMathExpression('sin30'), 'sin(30)');
    assert.strictEqual(GuideBot.normalizeMathExpression('sin30°'), 'sin(30°)');
    assert.strictEqual(GuideBot.normalizeMathExpression('SQRT25 + COS 60°'), 'sqrt(25) + cos(60°)');

    // Even when active calculator angle mode is RAD, sin30° must evaluate accurately as 0.5
    const degInRad = GuideBot.processQuery('sin30°', { lang: 'az', angleMode: 'RAD' });
    assert.strictEqual(degInRad.intent, 'arithmetic');
    assert.ok(Math.abs(degInRad.result - 0.5) < 1e-10, `sin30° in RAD mode must evaluate to 0.5, got ${degInRad.result}`);
    const openCalcAct = degInRad.actions.find(a => a.type === 'openCalc');
    assert.ok(openCalcAct && openCalcAct.payload.forceAngleMode === 'DEG', 'sin30° action must offer Open in Calculator with DEG mode');
    assert.ok(degInRad.actions.some(a => a.type === 'relatedFormulas'), 'Math reply must offer compact Related Formulas chip');

    // "sin30" in DEG mode must resolve as arithmetic (not formula lookup)
    const sin30Deg = GuideBot.processQuery('sin30', { lang: 'en', angleMode: 'DEG' });
    assert.strictEqual(sin30Deg.intent, 'arithmetic');
    assert.ok(Math.abs(sin30Deg.result - 0.5) < 1e-10, `sin30 in DEG mode must equal 0.5, got ${sin30Deg.result}`);

    // Uppercase SIN(30)
    const upperSin = GuideBot.processQuery('SIN(30)', { lang: 'az', angleMode: 'DEG' });
    assert.strictEqual(upperSin.intent, 'arithmetic');
    assert.ok(Math.abs(upperSin.result - 0.5) < 1e-10);
});

it('Contextual follow-up chips & v1.6.0-accurate interface tour steps are present in AZ & EN', () => {
    const trigRes = GuideBot.processQuery('sin30°', { lang: 'az', angleMode: 'RAD' });
    const chipsAz = GuideBot.getFollowUpChips(trigRes, 'az');
    assert.strictEqual(chipsAz.length, 3, 'Trig arithmetic reply should return 3 AZ follow-up chips');
    assert.ok(chipsAz.every(c => typeof c === 'string' && c.trim().length > 0), 'Each follow-up chip must be a non-empty string');

    const eqRes = GuideBot.processQuery('x^2 - 5x + 6 = 0', { lang: 'en' });
    const chipsEn = GuideBot.getFollowUpChips(eqRes, 'en');
    assert.strictEqual(chipsEn.length, 3, 'Equation reply should return 3 EN follow-up chips');
    assert.ok(chipsEn.every(c => typeof c === 'string' && c.trim().length > 0), 'Each EN follow-up chip must be a non-empty string');

    const guideSrc = fs.readFileSync(path.join(ROOT, 'js/guide-bot.js'), 'utf8');
    assert.ok(guideSrc.includes("FAB_POS_KEY = 'math_engine_az_guide_fab_pos'"), 'Draggable FAB persistence key must be configured');
    assert.ok(!guideSrc.includes('TOUR_STEPS'), 'Interface tour (TOUR_STEPS) must be completely removed in v1.7.3');
});

// -----------------------------------------------------------------------------
// 14. Mobile v1.7.0: GuideBot 3.0 & Settings Cleanup
// -----------------------------------------------------------------------------
console.log('\n[14] Mobile v1.7.0: GuideBot 3.0 (Persistent Chat, Edge Handle/Circle, Place-Value, Classifier) & Settings Cleanup');

it('Settings Cleanup removes Shortcuts & legacy haptic notes, uses #hapticToggle & empty-state Advanced Features', () => {
    assert.ok(!html.includes('class="shortcuts-card"'), 'Desktop Keyboard Shortcuts card must be removed from Settings');
    assert.ok(html.includes('id="hapticToggle"') && !html.includes('id="hapticSegmented"'), 'Vibration setting must be a single #hapticToggle switch');
    assert.ok(!html.includes('data-i18n="settingHapticNote"'), 'Legacy web-browser haptic note paragraph must be removed');
    assert.ok(!html.includes('id="labsGuideToggle"'), 'Interactive Guide toggle must be graduated out of Advanced Features');
    assert.strictEqual(I18n.TRANSLATIONS.az.labsEmptyState, 'Hələlik yeni bir şey yoxdur');
    assert.strictEqual(I18n.TRANSLATIONS.en.labsEmptyState, 'Nothing new here yet');
    assert.ok(!html.includes('id="guideBotSettingsBtn"') && !html.includes('id="guideBotMiniSettings"'), 'Three-dot mini-settings menu must be removed with the drawer');
    assert.ok(!html.includes('data-style-val="edge_handle"') && !html.includes('data-style-val="floating_circle"'), 'Trigger style segmented switcher must be removed');
    assert.strictEqual(GuideBot.getTriggerStyle(), 'edge_handle', 'Default GuideBot trigger style must be edge_handle');
    const guideSrc = fs.readFileSync(path.join(ROOT, 'js/guide-bot.js'), 'utf8');
    assert.ok(guideSrc.includes('math_engine_az_guide_history') && guideSrc.includes('MAX_CHAT_HISTORY = 50'), 'Persistent 50-message chat history must be wired');
    assert.ok(guideSrc.includes('math_engine_az_guide_style'), 'Trigger style persistence key must be wired');
});

it('Normalizes AZ keyboard letters ("sın30" -> "sin(30)") and formats human math ("nthRoot(24, 5)" -> "⁵√24")', () => {
    assert.strictEqual(GuideBot.normalizeMathExpression('sın30'), 'sin(30)');
    assert.strictEqual(GuideBot.normalizeMathExpression('sın30°'), 'sin(30°)');
    assert.strictEqual(GuideBot.normalizeMathExpression('COSIN(60)'), 'cos(60)');
    assert.strictEqual(GuideBot.normalizeMathExpression('arcsın0.5'), 'asin(0.5)');
    assert.strictEqual(GuideBot.normalizeMathExpression('loq100'), 'log(100)');

    const azSin = GuideBot.processQuery('sın30', { lang: 'az', angleMode: 'DEG' });
    assert.strictEqual(azSin.intent, 'arithmetic');
    assert.ok(Math.abs(azSin.result - 0.5) < 1e-10, `sın30 in DEG mode must equal 0.5, got ${azSin.result}`);
    assert.ok(azSin.actions.some(a => a.type === 'openCalc' && a.label === 'Kalkulyatora Göndər'), 'Must offer Kalkulyatora Göndər button');

    const humanRoot = GuideBot.formatHumanMath('nthRoot(24, 5)');
    assert.ok(humanRoot.includes('⁵√') && !humanRoot.includes('nthRoot'), `Expected ⁵√ notation, got: ${humanRoot}`);
});

it('Decomposes standalone integers ("555") and decimal addition ("276.7 + 35.86") by place value', () => {
    const pv555 = GuideBot.processQuery('555', { lang: 'az' });
    assert.strictEqual(pv555.intent, 'place_value');
    assert.ok(pv555.replyText.includes('500 + 50 + 5') && pv555.replyText.includes('5×100 + 5×10 + 5×1'), `Unexpected 555 breakdown: ${pv555.replyText}`);

    const pvDec = GuideBot.processQuery('276.7 + 35.86', { lang: 'az' });
    assert.strictEqual(pvDec.intent, 'place_value');
    assert.strictEqual(pvDec.result, 312.56);
    assert.ok(pvDec.replyText.includes('200 + (70 + 30) + (6 + 5) + (0.7 + 0.86) = 200 + 100 + 11 + 1.56 = 312.56'), `Unexpected decimal breakdown: ${pvDec.replyText}`);
});

it('Classifies functions (y = kx, y = x³) vs multi-variable equations (a + b = 7) vs 1-var equations (2x + 5 = 13)', () => {
    const fnLin = GuideBot.processQuery('y = kx', { lang: 'az' });
    assert.strictEqual(fnLin.intent, 'function');
    assert.ok(fnLin.actions.some(a => a.type === 'openGraph'), 'Function must offer Plot on Graph button');

    const fnCubic = GuideBot.processQuery('y = x³', { lang: 'en' });
    assert.strictEqual(fnCubic.intent, 'function');
    assert.strictEqual(fnCubic.fnClass, 'cubic');

    const eqTwoVar = GuideBot.processQuery('a + b = 7', { lang: 'az' });
    assert.strictEqual(eqTwoVar.intent, 'two_var_equation');
    assert.ok(eqTwoVar.replyText.includes('a = 7 - b'), `Expected a = 7 - b, got: ${eqTwoVar.replyText}`);

    const eqOneVar = GuideBot.processQuery('2x + 5 = 13', { lang: 'az' });
    assert.strictEqual(eqOneVar.intent, 'equation');
    assert.deepStrictEqual(eqOneVar.equation.solutions, [4]);
    assert.ok(eqOneVar.actions.some(a => a.type === 'openAlgebra'), '1-var equation must offer Open in Algebra');
});

it('Strips measurement units ("2 sm tərəfli kvadrat perimetri"), fixes Trapezoid/FormulaHub routing & filters Related Formulas', () => {
    const sqWp = GuideBot.processQuery('2 sm tərəfli kvadrat perimetri', { lang: 'az' });
    assert.strictEqual(sqWp.intent, 'word_problem');
    assert.strictEqual(sqWp.wordProblem.params.shape, 'square');
    assert.strictEqual(sqWp.wordProblem.target.inputs.geo_a, 2);
    assert.ok(sqWp.replyText.includes('P = 8'), `Square perimeter with side 2 must be P = 8, got: ${sqWp.replyText}`);

    const trapRes = GuideBot.processQuery('Trapesiya', { lang: 'az' });
    assert.strictEqual(trapRes.intent, 'topic');
    const modAct = trapRes.actions.find(a => a.type === 'openModule');
    assert.ok(modAct && modAct.payload.tab === 'geometry' && modAct.payload.shape === 'trapezoid', 'Trapesiya must route to geometry with shape=trapezoid');

    const hubRes = GuideBot.processQuery('Ağıllı düstur mərkəzi', { lang: 'az' });
    assert.strictEqual(hubRes.intent, 'formula_hub_nav');
    assert.strictEqual(hubRes.actions[0].payload.tab, 'formulas');

    const trigStrict = GuideBot.processQuery('triqonometrik düsturlar', { lang: 'az', category: 'trigonometry' });
    assert.strictEqual(trigStrict.intent, 'formula_hub');
    assert.ok(trigStrict.formulas.length >= 3 && trigStrict.formulas.every(f => f.category === 'trigonometry'), 'Related Formulas for trig must strictly filter to trigonometry');
});

// -------------------------------------------------------------
// 15. Mobile v1.7.1: Slide-Over Drawer, 3-Dot Mini-Settings, |x| Parser, Radical Formatting & Formula Hub Polish
// -------------------------------------------------------------
console.log('\n[15] Mobile v1.7.1: Slide-Over Drawer, 3-Dot Mini-Settings, |x| Parser, Radical Formatting & Formula Hub Polish');

it('GuideBot popover has right-to-left slide-over drawer styles & 44px settings touch target', () => {
    assert.ok(css.includes('width: min(92vw, 420px);') && css.includes('transform: translateX(100%);'), 'Drawer must have slide-over styling and translateX(100%) when hidden');
    assert.ok(css.includes('#guideBotSettingsBtn') && css.includes('width: 44px;') && css.includes('height: 44px;'), 'Three-dot settings button must have 44px x 44px touch target');
    assert.ok(css.includes('.guide-mini-settings') && css.includes('top: 54px;'), 'Mini settings popover must be positioned inside drawer under header');
    assert.ok(css.includes('.guide-sheet-handle-bar') && css.includes('display: none;'), 'Bottom sheet drag pill handle must be hidden in drawer mode');
});

it('GuideBot & MathCore parse and evaluate vertical-bar absolute value (|x|, |-5| = 5)', () => {
    assert.strictEqual(MathCore.evaluate('|-5|'), 5);
    assert.strictEqual(MathCore.evaluate('|3 - 8|'), 5);
    assert.strictEqual(MathCore.evaluate('2 * |-7| + 1'), 15);

    const absAz = GuideBot.processQuery('|-5|', { lang: 'az' });
    assert.strictEqual(absAz.intent, 'arithmetic');
    assert.strictEqual(absAz.result, 5);
    assert.ok(absAz.replyText.includes('Mütləq qiymət') || absAz.replyText.includes('|-5| = 5'), `Expected absolute value explanation, got: ${absAz.replyText}`);
    assert.ok(absAz.actions.some(a => a.type === 'openCalc' && a.label === 'Kalkulyatora Göndər'), 'Must offer Kalkulyatora Göndər action');

    const absEn = GuideBot.processQuery('|-5|', { lang: 'en' });
    assert.strictEqual(absEn.intent, 'arithmetic');
    assert.strictEqual(absEn.result, 5);
    assert.ok(absEn.replyText.includes('Absolute value') || absEn.replyText.includes('|-5| = 5'), `Expected absolute value explanation in en, got: ${absEn.replyText}`);
    assert.ok(absEn.actions.some(a => a.type === 'openCalc' && a.label === 'Open in Calculator'), 'Must offer Open in Calculator action in en');
});

it('StepSolver & GuideBot cleanly format ((sqrt(3)) / (2)) -> √3 / 2 without redundant parentheses', () => {
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    assert.strictEqual(StepSolver.formatHumanMath('((sqrt(3)) / (2))'), '√3 / 2');
    assert.strictEqual(StepSolver.formatHumanMath('sqrt(144) + 3^2'), '√144 + 3^2');
    assert.strictEqual(GuideBot.formatHumanMath('((sqrt(3)) / (2))'), '√3 / 2');
});

it('Interface tour is completely removed in v1.7.3', () => {
    assert.ok(!GuideBot.TOUR_STEPS || GuideBot.TOUR_STEPS.length === 0, 'Interface tour must be removed in v1.7.3');
});

it('Formula Hub contains b² superscript and Pythagorean Identity query isolates trigonometry category', () => {
    const FormulaHub = require(path.join(ROOT, 'js/formula-hub.js'));
    const disc = FormulaHub.FORMULAS.find(f => f.id === 'discriminant');
    assert.ok(disc && disc.az.badge.includes('b²') && disc.az.badge.includes('4ac'), 'Discriminant formula badge must use b² superscript');
    assert.ok(disc.az.title.includes('b² − 4ac') && disc.en.title.includes('b² − 4ac'), 'Discriminant titles must use b² superscript');

    const pythMatches = GuideBot.processQuery('Pythagorean identity', { lang: 'en' });
    assert.strictEqual(pythMatches.intent, 'formula_hub');
    assert.ok(pythMatches.formulas.every(f => f.category === 'trigonometry'), 'Pythagorean identity must only match trigonometry formulas');
    assert.ok(!pythMatches.formulas.some(f => f.id === 'alg_diff_squares'), 'Must not match Difference of Squares');
});

it('English up-to-date banner is localized as "You are using the latest version (Mobile v1.9.6)."', () => {
    assert.strictEqual(I18n.TRANSLATIONS.en.updateLatest, 'You are using the latest version (Mobile v1.9.6).');
    assert.ok(appJs.includes('You are using the latest version (Mobile v1.9.6).'), 'app.js must include v1.7.1 latest version string');
});

// -------------------------------------------------------------
// 16. Mobile v1.7.3: Subpage Blurred Safe-Area Header & Fraction Precedence Formatting
// -------------------------------------------------------------
console.log('\n[16] Mobile v1.7.3: Subpage Blurred Safe-Area Header & Fraction Precedence Formatting');

it('Subpage blurred frosted-glass safe-area header and mobile-subpage-title exist in CSS, HTML, and app.js', () => {
    assert.ok(html.includes('id="mobileSubpageTitle"'), 'mobileSubpageTitle span must exist in top bar');
    assert.ok(css.includes('.is-subpage .workspace-top-bar') || css.includes('body.is-subpage .workspace-top-bar'), 'Subpage top bar styles must exist');
    assert.ok(css.includes('backdrop-filter: blur(16px)'), 'Blurred backdrop filter must be present for subpage header');
    assert.ok(appJs.includes("classList.toggle('is-subpage'"), 'app.js must toggle is-subpage state on tab activation');
});

it('GuideBot formatHumanMath preserves complex denominator operations: 5 / (7 * 5) and displays accurate evaluation', () => {
    const formatted = GuideBot.formatHumanMath('((5) / (7 * 5))');
    assert.strictEqual(formatted, '5 / (7 * 5)', 'formatHumanMath must preserve denominator parentheses for 7 * 5');
    assert.strictEqual(GuideBot.formatHumanMath('((sqrt(3)) / (2))'), '√3 / 2');
    assert.strictEqual(GuideBot.formatHumanMath('((5) / (2))'), '5 / 2');
    assert.strictEqual(GuideBot.formatHumanMath('((5 * 2) / (7))'), '(5 * 2) / 7');

    const res = GuideBot.processQuery('((5) / (7 * 5))', { angleMode: 'DEG', lang: 'az' });
    assert.ok(res.replyText.includes('5 / (7 * 5) = 0.142857142857'), 'Reply must show accurate evaluation with preserved denominator parentheses');
    assert.strictEqual(res.actions[0].payload.expr, '5 / (7 * 5)', 'Open in Calculator CTA must send clean 5 / (7 * 5)');
});

it('StepSolver preserves complex fraction operations in solution steps and exported expression', () => {
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    const formatted = StepSolver.formatHumanMath('((5) / (7 * 5))');
    assert.strictEqual(formatted, '5 / (7 * 5)');
    const solution = StepSolver.solve('((5) / (7 * 5))');
    assert.strictEqual(solution.expression, '5 / (7 * 5)');
    assert.ok(solution.steps && solution.steps[0].formula.includes('5 / (7 * 5)'));
});

// -------------------------------------------------------------
// 17. Mobile v1.7.3: Polynomial Factoring, Unit Converter, Dual Worksheets & Discovery Dots
// -------------------------------------------------------------
console.log('\n[17] Mobile v1.7.3: Factoring, Unit Converter, Dual Worksheets & Discovery Dots');

it('MathCore and StepSolver factor polynomials (quadratic trinomial, difference of squares/cubes)', () => {
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    const diffSq = MathCore.factorPolynomial('x^2 - 9');
    assert.strictEqual(diffSq.ok, true);
    assert.strictEqual(diffSq.factored, '(x − 3)(x + 3)');

    const trinomial = MathCore.factorPolynomial('x^2 - 5x + 6');
    assert.strictEqual(trinomial.ok, true);
    assert.strictEqual(trinomial.factored, '(x − 2)(x − 3)');

    const diffCubes = MathCore.factorPolynomial('x^3 - 8');
    assert.strictEqual(diffCubes.ok, true);
    assert.strictEqual(diffCubes.factored, '(x − 2)(x² + 2x + 4)');

    const ssFact = StepSolver.solveFactorization('x^2 - 5x + 6', 'az');
    assert.strictEqual(ssFact.empty, false);
    assert.strictEqual(ssFact.finalResult, '(x − 2)(x − 3)');
    assert.ok(ssFact.steps.length >= 1, 'Should generate steps for factoring');
});

it('MathCore converts scientific units (Length, Area, Volume, Mass, Speed, Energy, Pressure, Angle with DMS)', () => {
    const len = MathCore.convertUnit(1, 'km', 'm', 'length');
    assert.strictEqual(len.result, 1000);

    const ang = MathCore.convertUnit(180, 'DEG', 'RAD', 'angle');
    assert.ok(Math.abs(ang.result - Math.PI) < 1e-6);
    assert.strictEqual(ang.dms.formatted, '180° 0′ 0″');

    const spd = MathCore.convertUnit(36, 'km/h', 'm/s', 'speed');
    assert.strictEqual(spd.result, 10);
});

it('VisualCharts exports teacher dual worksheets and provides limit marker synchronization', () => {
    const VisualCharts = require(path.join(ROOT, 'js/visual-charts.js'));
    assert.strictEqual(typeof VisualCharts.exportTeacherDualSheets, 'function');
    assert.strictEqual(typeof VisualCharts.syncLimitGraph, 'function');
});

it('GuideBot processes factoring and unit conversion queries and displays "Nəticə"', () => {
    const fact = GuideBot.processQuery('vuruqlara ayır x^2 - 5x + 6', { lang: 'az' });
    assert.strictEqual(fact.intent, 'factorization');
    assert.ok(fact.actions.some(a => a.type === 'openFactorization'));

    const unit = GuideBot.processQuery('50 km neçə m edir', { lang: 'az' });
    assert.strictEqual(unit.intent, 'unit_conversion');
    assert.ok(unit.actions.some(a => a.type === 'openConverter'));

    assert.ok(html.includes('id="sec-converter"'), 'Unit converter section must be in index.html');
    assert.ok(html.includes('id="sub-factorization"'), 'Factoring sub-tab must be in index.html');
    assert.ok(html.includes('id="dualWorksheetEntryBtn"'), 'Dual worksheet button must be in index.html');
    assert.ok(css.includes('.discovery-dot'), 'Discovery dot style must be in style.css');
    assert.ok(appJs.includes('DiscoveryDots'), 'DiscoveryDots logic must be in app.js');
});

// -------------------------------------------------------------
// 18. Mobile v1.7.5: Math EA Branding, 5-Tab Nav, Layout Stability, Parser & GuideBot
// -------------------------------------------------------------
console.log('\n[18] Mobile v1.7.5: Math EA Branding, 5-Tab Nav, Layout Shift Fix, Parser & GuideBot');

it('Rebrands UI/exports/manifests to Math EA & Math EA Mobile while preserving OTA GitHub API URL', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    const visualChartsJs = fs.readFileSync(path.join(ROOT, 'js/visual-charts.js'), 'utf8');
    assert.ok(html.includes('<title>Math EA</title>'));
    assert.strictEqual(I18n.TRANSLATIONS.az.brandTitle, 'Math EA');
    assert.strictEqual(I18n.TRANSLATIONS.en.brandTitle, 'Math EA');
    assert.ok(manifest.name.startsWith('Math EA') && manifest.short_name === 'Math EA');
    assert.ok(appJs.includes('Math EA ·') && visualChartsJs.includes('Math EA ·'));
    assert.ok(readme.includes('Math EA Mobile'));
    assert.ok(appJs.includes('https://api.github.com/repos/SabirliUgur/Math-Engine-AZ-Mobile/releases/latest'));
});

it('Prevents layout shift via fixed-height calc-buttons-wrap and uniform grid rows', () => {
    assert.ok(css.includes('.calc-buttons-wrap') && css.includes('height: 384px') && css.includes('clamp(310px, 47dvh, 460px)'));
    assert.ok(css.includes('grid-template-rows: repeat(5, minmax(0, 1fr))'));
    assert.ok(css.includes('grid-template-rows: repeat(6, minmax(0, 1fr))'));
});

it('Uses one compact segmented pill for 123 | f(x) | abc·αβγ and removes the old Bəsit | Elmi toggle', () => {
    assert.ok(!html.includes('segmented-mode-pill'), 'Old Bəsit | Elmi pill must be removed');
    assert.ok(!html.includes('id="mode-besit"') && !html.includes('id="mode-elmi"'), 'Old mode buttons must be removed');
    assert.ok(!html.includes('id="calcLayerPanel"'), 'Separate layer panel must be removed');
    assert.ok(html.includes('id="calcLayerBar"'), 'Compact layer bar must exist');
    assert.ok(css.includes('.calc-layer-bar') && css.includes('height: 36px'), 'Layer bar must be a 36px pill');
    assert.ok(css.includes('background: #4F46E5'), 'Active layer tab must use #4F46E5');
    assert.ok(css.includes('.calc-keypad-grid.is-abc'), 'abc layer must share the keypad grid system');
});

it('MathCore & StepSolver evaluate 25×4, 25x4, and implicit multiplication 2(3+4) accurately', () => {
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    assert.strictEqual(MathCore.evaluate('25×4'), 100);
    assert.strictEqual(MathCore.evaluate('25x4'), 100);
    assert.strictEqual(MathCore.evaluate('25 x 4'), 100);
    assert.strictEqual(MathCore.evaluate('2(3+4)'), 14);
    assert.strictEqual(MathCore.evaluate('2(3+4)x5'), 70);
    assert.strictEqual(MathCore.evaluate('2x + 3', { x: 5 }), 13);

    const s1 = StepSolver.solve('25x4');
    assert.strictEqual(s1.hasVariable, false);
    assert.strictEqual(s1.finalResult, 100);

    const s2 = StepSolver.solve('2(3+4)');
    assert.strictEqual(s2.finalResult, 14);
    assert.ok(s2.steps.some(st => st.formula.includes('2 × 7')));
});

it('GuideBot evaluates 25×4 / 25x4 directly and displays expression in Explain (?) card title', () => {
    const mul1 = GuideBot.processQuery('25×4', { lang: 'az' });
    assert.strictEqual(mul1.intent, 'arithmetic');
    assert.strictEqual(mul1.result, 100);
    assert.ok(mul1.replyText.includes('25 × 4 = 100'));

    const mul2 = GuideBot.processQuery('25x4', { lang: 'en' });
    assert.strictEqual(mul2.intent, 'arithmetic');
    assert.strictEqual(mul2.result, 100);

    const errCard = GuideBot.buildSocraticErrorDiagnosis('Sıfıra bölmə yolverilməzdir', '5 / 0', 'az');
    assert.ok(errCard.title.includes('5 / 0'), 'Explain (?) error card title must include the expression');

    const stepCard = GuideBot.buildSocraticStepExplanation({ title: '1. Expression structure' }, '2*(3+4)', 'en');
    assert.ok(stepCard.title.includes('2 × (3+4)'), 'Explain step card title must include the expression');
});

// -------------------------------------------------------------
// 19. Mobile v1.7.8: Symbolic Trig Identities, Explain Removal, abc 1-0 Strip & Adaptive Icons
// -------------------------------------------------------------
console.log('\n[19] Mobile v1.7.8: Symbolic Trig Identities, Explain Removal, abc 1-0 Strip & Adaptive Icons');

it('MathCore & StepSolver simplify symbolic trig identities and variable expressions without UNKNOWN_IDENTIFIER error', () => {
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    MathCore.setLanguage('az');

    const pythA = StepSolver.solve('sin(a)^2 + cos(a)^2', 'DEG');
    assert.strictEqual(pythA.error, undefined);
    assert.strictEqual(pythA.finalResult, '1');
    assert.ok(pythA.steps.some(s => s.rule && s.rule.includes('Əsas triqonometrik eynilik: sin²(a) + cos²(a) = 1')));

    const pythAlpha = StepSolver.solve('cos(α)^2 + sin(α)^2', 'RAD');
    assert.strictEqual(pythAlpha.error, undefined);
    assert.strictEqual(pythAlpha.finalResult, '1');

    const oneMinusSin = StepSolver.solve('1 - sin(θ)^2', 'DEG');
    assert.strictEqual(oneMinusSin.error, undefined);
    assert.strictEqual(oneMinusSin.finalResult, 'cos²(θ)');

    const oneMinusCos = StepSolver.solve('1 - cos(β)^2', 'DEG');
    assert.strictEqual(oneMinusCos.error, undefined);
    assert.strictEqual(oneMinusCos.finalResult, 'sin²(β)');

    const tanCot = StepSolver.solve('tan(a) * cot(a)', 'DEG');
    assert.strictEqual(tanCot.error, undefined);
    assert.strictEqual(tanCot.finalResult, '1');

    // Multi-point constant identity probe
    const probeTrig = StepSolver.solve('(sin(a) + cos(a))^2 + (sin(a) - cos(a))^2', 'DEG');
    assert.strictEqual(probeTrig.error, undefined);
    assert.strictEqual(probeTrig.finalResult, '2');

    const probeAlg = StepSolver.solve('(a + b)^2 - a^2 - 2*a*b - b^2', 'DEG');
    assert.strictEqual(probeAlg.error, undefined);
    assert.strictEqual(probeAlg.finalResult, '0');

    // Algebraic factoring & general symbolic expressions without errors
    const polySum = StepSolver.solve('a + a', 'DEG');
    assert.strictEqual(polySum.error, undefined);
    assert.strictEqual(polySum.finalResult, '2a');

    const diffSq = StepSolver.solve('a^2 - b^2', 'DEG');
    assert.strictEqual(diffSq.error, undefined);
    assert.strictEqual(diffSq.finalResult, '(a − b)(a + b)');

    const generalSym = StepSolver.solve('sin(a) + cos(b)', 'DEG');
    assert.strictEqual(generalSym.error, undefined);
    assert.ok(generalSym.finalResult.includes('sin(a)') && generalSym.finalResult.includes('cos(b)'));
});

it('Removes Explain in Guide buttons and listeners from index.html, app.js, and step-solver.js', () => {
    const stepSolverSrc = fs.readFileSync(path.join(ROOT, 'js/step-solver.js'), 'utf8');
    assert.ok(!html.includes('calcErrorExplainBtn') && !html.includes('explainActiveError'));
    assert.ok(!appJs.includes('Bələdçidə izah et') && !appJs.includes('Explain in Guide'));
    assert.ok(!appJs.includes('explainActiveError') && !appJs.includes('explainSolutionStep'));
    assert.ok(!stepSolverSrc.includes('explainActiveError') && !stepSolverSrc.includes('Bələdçidə izah et'));
});

it('Adds slim 1-0 digit row to abc·αβγ keypad inside fixed grid height', () => {
    const abcMatch = html.match(/<div id="layer-abc"[\s\S]*?<\/div>/);
    assert.ok(abcMatch, '#layer-abc must exist in index.html');
    const abcBlock = abcMatch[0];
    for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']) {
        assert.ok(abcBlock.includes(`data-action="num" data-value="${d}"`), `abc layer must include digit ${d}`);
    }
    assert.ok(css.includes('.calc-keypad-grid.is-abc') && css.includes('grid-template-rows: repeat(5, minmax(0, 1fr))'));
    assert.ok(css.includes('.calc-keypad-grid.is-abc .key-abc-num'));
});

it('Updates PWA and Android adaptive launcher icons and XML resources with #3B38D0 theme', () => {
    const bgXml = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/values/ic_launcher_background.xml'), 'utf8');
    const anydpi = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'), 'utf8');
    const anydpiRound = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml'), 'utf8');
    assert.ok(bgXml.includes('#3B38D0'), 'ic_launcher_background.xml must use #3B38D0');
    assert.ok(anydpi.includes('@color/ic_launcher_background') && anydpi.includes('@mipmap/ic_launcher_foreground'));
    assert.ok(anydpiRound.includes('@color/ic_launcher_background') && anydpiRound.includes('@mipmap/ic_launcher_foreground'));

    const icon512 = fs.readFileSync(path.join(ROOT, 'icon-512.png'));
    const icon192 = fs.readFileSync(path.join(ROOT, 'icon-192.png'));
    assert.strictEqual(icon512.readUInt32BE(16), 512);
    assert.strictEqual(icon192.readUInt32BE(16), 192);

    const xxxFg = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png'));
    assert.strictEqual(xxxFg.readUInt32BE(16), 432);
    assert.strictEqual(xxxFg.readUInt32BE(20), 432);
});

// -------------------------------------------------------------
// 20. Mobile v1.7.9: Enter SVG Action Key, Inline abc '=', Equation & Function Solving
// -------------------------------------------------------------
console.log('\n[20] Mobile v1.7.9: Enter SVG Action Key, Inline abc "=", Equation & Function Solving');

it('Replaces main execute "=" with Enter SVG icon across 123, f(x), and abc layers and adds inline "=" key to abc', () => {
    const enterBtns = html.match(/<button[^>]*data-action="equals"[^>]*>[\s\S]*?<\/button>/g) || [];
    assert.strictEqual(enterBtns.length, 3, 'All 3 keypad layers must have a data-action="equals" execute button');
    enterBtns.forEach((btnHtml, idx) => {
        assert.ok(btnHtml.includes('class="enter-svg"'), `Layer ${idx + 1} execute button must render Enter SVG icon`);
        assert.ok(!btnHtml.includes('>=</button>'), `Layer ${idx + 1} execute button must not contain "=" text`);
    });

    const abcMatch = html.match(/<div id="layer-abc"[\s\S]*?<\/div>\s*<\/div>/);
    assert.ok(abcMatch && abcMatch[0].includes('data-action="eqChar" data-value="="'), 'abc layer must include inline "=" button');
    assert.ok(I18n.TRANSLATIONS.az.btnEnterKey && I18n.TRANSLATIONS.en.btnEnterKey, 'btnEnterKey must exist in AZ and EN');
    assert.ok(I18n.TRANSLATIONS.az.btnEqCharKey && I18n.TRANSLATIONS.en.btnEqCharKey, 'btnEqCharKey must exist in AZ and EN');
});

it('VisualMathEditor supports inline "=", ←/→ navigation across "=", and atomic deletion', () => {
    const ed = VisualMathEditor.create();
    ed.insertToken('x + 7');
    ed.insertEquals();
    ed.insertToken('10');
    assert.strictEqual(ed.serialize(), 'x + 7 = 10');

    // Navigate left char-by-char across RHS ('10') and '=' to LHS and append ' + 1'
    assert.strictEqual(ed.navigateLeft(), true); // 1|0
    assert.strictEqual(ed.navigateLeft(), true); // |10
    assert.strictEqual(ed.navigateLeft(), true); // x + 7| = 10
    ed.insertToken(' + 1');
    assert.strictEqual(ed.serialize(), 'x + 7 + 1 = 10');

    // Navigate right across '=' back to end of RHS and delete RHS + '=' atomically
    assert.strictEqual(ed.navigateRight(), true); // |10
    assert.strictEqual(ed.navigateRight(), true); // 1|0
    assert.strictEqual(ed.navigateRight(), true); // 10|
    ed.deleteAtomic(); // deletes '0'
    ed.deleteAtomic(); // deletes '1'
    assert.strictEqual(ed.serialize(), 'x + 7 + 1 =');
    ed.deleteAtomic(); // deletes '=' cleanly leaving LHS intact
    assert.strictEqual(ed.serialize(), 'x + 7 + 1');
});

it('StepSolver solves 1-var equations, functions, 2-var linear equations with integer examples, and numeric equalities', () => {
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    MathCore.setLanguage('az');

    // 1. Single-variable equations
    const eq1 = StepSolver.solve('x + 7 = 10', 'DEG');
    assert.strictEqual(eq1.error, undefined);
    assert.strictEqual(eq1.finalResult, 'x = 3');

    const eq2 = StepSolver.solve('2x - 4 = 0', 'DEG');
    assert.strictEqual(eq2.finalResult, 'x = 2');

    const eqQuad = StepSolver.solve('x^2 - 5x + 6 = 0', 'DEG');
    assert.strictEqual(eqQuad.finalResult, 'x₁ = 3, x₂ = 2');

    // 2. Function definitions -> 2D graph mode + steps
    const fn1 = StepSolver.solve('y = 2x', 'DEG');
    assert.strictEqual(fn1.isFunction, true);
    assert.strictEqual(fn1.hasVariable, true);
    assert.strictEqual(fn1.plotExpression, '2x');

    const fn2 = StepSolver.solve('y = x^2 - 4', 'DEG');
    assert.strictEqual(fn2.isFunction, true);
    assert.strictEqual(fn2.hasVariable, true);
    assert.strictEqual(fn2.plotExpression, 'x^2 - 4');

    const fn3 = StepSolver.solve('f(x) = sin(x)', 'RAD');
    assert.strictEqual(fn3.isFunction, true);
    assert.strictEqual(fn3.hasVariable, true);
    assert.strictEqual(fn3.plotExpression, 'sin(x)');
    assert.ok(fn3.steps.some(s => s.formula.includes('cos(x)')));

    // 3. Multi-variable linear equation -> isolation + integer solution examples
    const twoVar = StepSolver.solve('a + b = 7', 'DEG');
    assert.strictEqual(twoVar.finalResult, 'a = 7 − b');
    assert.ok(twoVar.steps.some(s => s.formula.includes('(7, 0)') && s.formula.includes('(6, 1)')), 'Must include integer solution pairs');

    // 4. Numeric equality check
    const numTrue = StepSolver.solve('5 + 2 = 7', 'DEG');
    assert.strictEqual(numTrue.isNumericEquality, true);
    assert.strictEqual(numTrue.isTrue, true);
    assert.ok(numTrue.finalResult.includes('Doğrudur'));

    const numFalse = StepSolver.solve('5 + 2 = 8', 'DEG');
    assert.strictEqual(numFalse.isNumericEquality, true);
    assert.strictEqual(numFalse.isTrue, false);
    assert.ok(numFalse.finalResult.includes('Yanlışdır'));
});

// -------------------------------------------------------------
// 21. Mobile v1.8.0: Geometry Sidebar, No History Export, Equal abc Rows, Single Formula CTA & Split Display Modes
// -------------------------------------------------------------
console.log('\n[21] Mobile v1.8.0: Geometry Sidebar, No History Export, Equal abc Rows, Single Formula CTA & Split Display Modes');

it('Restores Geometry nav with 2D/3D/polygon shapes and removes broken history export button', () => {
    assert.ok(!html.includes('id="exportHistoryBtn"') && !html.includes('exportHistory('), 'History export button must be removed from HTML');
    assert.ok(!appJs.includes('function exportHistory'), 'exportHistory() must be removed from app.js');
    assert.ok(html.includes('id="worksheetSelectToggleBtn"') && html.includes('id="clearHistoryBtn"'), 'Select & Clear history buttons must remain');

    const geoSec = html.match(/<section id="sec-geometry"[\s\S]*?<\/section>/)[0];
    for (const shape of ['circle', 'square', 'rectangle', 'triangle', 'trapezoid', 'polygon', 'cube', 'cuboid', 'cylinder', 'cone', 'pyramid', 'frustum', 'sphere']) {
        assert.ok(geoSec.includes(`value="${shape}"`), `Geometry section must include ${shape}`);
    }
    const VisualCharts = require(path.join(ROOT, 'js/visual-charts.js'));
    assert.ok(VisualCharts.renderGeometry('polygon', 'na', { n: 6, a: 4 }, 'az').includes('<svg'));
    assert.ok(VisualCharts.renderGeometry('frustum', 'Rrh', { R: 5, r: 2, h: 4 }, 'en').includes('<svg'));
});

it('Uses equal 5-row grid height in abc keypad and single Kalkulyatora Ötür / Insert to Calculator button in FormulaHub', () => {
    assert.ok(css.includes('grid-template-rows: repeat(5, minmax(0, 1fr))'), 'abc keypad must use repeat(5, 1fr)');
    const formulaHubSrc = fs.readFileSync(path.join(ROOT, 'js/formula-hub.js'), 'utf8');
    assert.ok(!formulaHubSrc.includes('formula-send-btn') && !formulaHubSrc.includes('data-send-formula'), 'Second Send to Calculator button must be removed');
    assert.strictEqual(I18n.TRANSLATIONS.az.formulaInsertToCalculator, 'Kalkulyatora Ötür');
    assert.strictEqual(I18n.TRANSLATIONS.en.formulaInsertToCalculator, 'Insert to Calculator');
});

it('Separates display into Writing Mode (expression only) and Result Mode (result only after ↵) and returns to Writing Mode on edit', () => {
    const makeEl = (id) => {
        const cls = new Set();
        return {
            id,
            textContent: '',
            innerHTML: '',
            value: '',
            style: {},
            dataset: {},
            children: [],
            classList: {
                add: (...a) => a.forEach(c => cls.add(c)),
                remove: (...a) => a.forEach(c => cls.delete(c)),
                toggle: (c, f) => (f === undefined ? (cls.has(c) ? cls.delete(c) : cls.add(c)) : (f ? cls.add(c) : cls.delete(c))),
                contains: (c) => cls.has(c)
            },
            setAttribute: () => {},
            appendChild: () => {},
            querySelectorAll: () => [],
            querySelector: () => null,
            addEventListener: () => {}
        };
    };
    const els = {
        calcExpression: makeEl('calcExpression'),
        calcResult: makeEl('calcResult'),
        calcAngleWarning: makeEl('calcAngleWarning'),
        rightWorkspaceCard: makeEl('rightWorkspaceCard'),
        solverContainer: makeEl('solver-container'),
        'solver-container': makeEl('solver-container'),
        'solver-empty': makeEl('solver-empty'),
        'solver-content': makeEl('solver-content'),
        'canvas-container': makeEl('canvas-container')
    };
    const displayChassis = makeEl('displayChassis');
    const splitGrid = makeEl('splitGrid');
    const docListeners = {};
    const storage = { math_engine_az_lang: 'az' };
    const sb = {
        console, Math, Number, String, Boolean, Array, Object, JSON, Date, RegExp, Error,
        setTimeout, clearTimeout, setInterval, clearInterval,
        requestAnimationFrame: (cb) => setTimeout(cb, 0),
        addEventListener: () => {}, dispatchEvent: () => {},
        localStorage: { getItem: k => storage[k] || null, setItem: (k, v) => { storage[k] = String(v); }, removeItem: k => delete storage[k] },
        sessionStorage: { getItem: () => null, setItem: () => {} },
        navigator: { onLine: true, vibrate: () => {} },
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
        MathCore, VisualMathEditor, I18n, GuideBot,
        VisualCharts: require(path.join(ROOT, 'js/visual-charts.js')),
        StepSolver: require(path.join(ROOT, 'js/step-solver.js')),
        document: {
            documentElement: { classList: makeEl().classList, lang: 'az' },
            body: makeEl('body'),
            createElement: (t) => makeEl(t),
            getElementById: (id) => els[id] || (els[id] = makeEl(id)),
            querySelector: (sel) => (sel === '.calc-display-chassis' ? displayChassis : (sel === '.split-workspace-grid' ? splitGrid : null)),
            querySelectorAll: () => [],
            addEventListener: (ev, cb) => { docListeners[ev] = docListeners[ev] || []; docListeners[ev].push(cb); }
        },
        getComputedStyle: () => ({ getPropertyValue: () => '#4F46E5' })
    };
    sb.window = sb;
    sb.self = sb;
    vm.runInNewContext(appJs, sb, { filename: 'app.js' });
    (docListeners.DOMContentLoaded || []).forEach(fn => fn());

    // Writing mode: expression visible, live result completely hidden
    VisualMathEditor.clear();
    sb.handleCalcButton('num', '4');
    sb.handleCalcButton('op', '+');
    sb.handleCalcButton('num', '5');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), false, 'Writing mode must show expression');
    assert.strictEqual(els.calcResult.classList.contains('hidden'), true, 'Writing mode must hide live result');
    assert.strictEqual(displayChassis.classList.contains('is-result-mode'), false);

    // Result mode after ↵: expression hidden, final result shown
    sb.handleCalcButton('equals');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), true, 'Result mode must hide expression');
    assert.strictEqual(els.calcResult.classList.contains('hidden'), false, 'Result mode must show final result');
    assert.strictEqual(els.calcResult.textContent, '9');
    assert.strictEqual(displayChassis.classList.contains('is-result-mode'), true);

    // Pressing backspace (⌫) returns to Writing mode
    sb.handleCalcButton('backspace');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), false, 'Backspace after result must restore Writing mode');
    assert.strictEqual(els.calcResult.classList.contains('hidden'), true, 'Result must hide on backspace edit');

    // Finish expression (4 + 6), re-evaluate, then press new digit -> Writing mode
    sb.handleCalcButton('num', '6');
    sb.handleCalcButton('equals');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), true);
    assert.strictEqual(els.calcResult.textContent, '10');
    sb.handleCalcButton('num', '7');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), false, 'New digit after result must restore Writing mode');
    assert.strictEqual(els.calcResult.classList.contains('hidden'), true);

    // Re-evaluate, then press operator -> Writing mode
    sb.handleCalcButton('equals');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), true);
    sb.handleCalcButton('op', '+');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), false, 'New operator after result must restore Writing mode');
    assert.strictEqual(els.calcResult.classList.contains('hidden'), true);

    // Complete expression (7 + 2), re-evaluate, then press variable -> Writing mode
    sb.handleCalcButton('num', '2');
    sb.handleCalcButton('equals');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), true);
    assert.strictEqual(els.calcResult.textContent, '9');
    sb.handleCalcButton('var', 'a');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), false, 'New variable after result must restore Writing mode');
    assert.strictEqual(els.calcResult.classList.contains('hidden'), true);
});

// =========================================================================
// 22. Security Update 1 (v1.8.0): CSP, Zero Inline Handlers, XSS, OTA URL
// =========================================================================
console.log('\n[22] Security Update 1 (v1.8.0): CSP, Zero Inline Handlers, XSS Escaping & OTA URL Guard');

it('index.html enforces strict CSP meta tag and contains zero inline event handlers or inline scripts', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const expectedCsp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src https://api.github.com; font-src 'self' data:; object-src 'none'; base-uri 'self';";
    assert.ok(html.includes(`<meta http-equiv="Content-Security-Policy" content="${expectedCsp}">`), 'Strict CSP meta tag must match specification');
    assert.strictEqual(/\bon(click|change|input|submit|keydown|keyup|pointerdown)\s*=/i.test(html), false, 'index.html must not contain inline on* event attributes');
    assert.strictEqual(/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), false, 'index.html must not contain inline <script> blocks under script-src self');

    const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    const editorJs = fs.readFileSync(path.join(ROOT, 'js/math-editor.js'), 'utf8');
    assert.ok(appJs.includes('initDomEventBindings'), 'app.js must bind DOM events via addEventListener');
    assert.strictEqual(/\bon(click|change)\s*="/i.test(appJs), false, 'app.js dynamic HTML templates must not embed inline onclick/onchange attributes');
    assert.strictEqual(/\bonclick\s*="/i.test(editorJs), false, 'js/math-editor.js must use delegated event listeners instead of inline onclick attributes');
});

it('escapeHtml sanitizes &, <, >, ", and \' across math-core.js, formula-hub.js, and app.js', () => {
    const payload = `<img src="x" onerror='alert(1)'> & "test"`;
    const expected = '&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt; &amp; &quot;test&quot;';

    assert.strictEqual(MathCore.escapeHtml(payload), expected, 'MathCore.escapeHtml must escape all 5 HTML characters');

    const FormulaHub = require(path.join(ROOT, 'js/formula-hub.js'));
    assert.strictEqual(FormulaHub.escapeHtml(payload), expected, 'FormulaHub.escapeHtml must escape all 5 HTML characters');

    const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    const docListeners = {};
    const makeEl = (id) => ({
        id,
        value: '',
        textContent: '',
        innerHTML: '',
        style: {},
        dataset: {},
        classList: {
            _set: new Set(),
            add(...c) { c.forEach(x => this._set.add(x)); },
            remove(...c) { c.forEach(x => this._set.delete(x)); },
            toggle(c, f) { if (f === undefined) { if (this._set.has(c)) this._set.delete(c); else this._set.add(c); } else if (f) this._set.add(c); else this._set.delete(c); },
            contains(c) { return this._set.has(c); }
        },
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {}
    });
    const els = {};
    const sb = {
        console,
        Math,
        Number,
        String,
        Boolean,
        Array,
        Object,
        JSON,
        Date,
        RegExp,
        Error,
        setTimeout,
        clearTimeout,
        requestAnimationFrame: (cb) => setTimeout(cb, 0),
        addEventListener: () => {},
        dispatchEvent: () => {},
        localStorage: { _s: {}, getItem(k) { return this._s[k] || null; }, setItem(k, v) { this._s[k] = String(v); }, removeItem(k) { delete this._s[k]; } },
        MathCore,
        I18n,
        VisualMathEditor,
        StepSolver,
        FormulaHub,
        navigator: { onLine: true },
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
        document: {
            documentElement: makeEl('html'),
            body: makeEl('body'),
            createElement: (t) => makeEl(t),
            getElementById: (id) => els[id] || (els[id] = makeEl(id)),
            querySelector: () => null,
            querySelectorAll: () => [],
            addEventListener: (ev, cb) => { docListeners[ev] = docListeners[ev] || []; docListeners[ev].push(cb); }
        },
        getComputedStyle: () => ({ getPropertyValue: () => '#4F46E5' })
    };
    sb.window = sb;
    sb.self = sb;
    vm.runInNewContext(appJs, sb, { filename: 'app.js' });
    (docListeners.DOMContentLoaded || []).forEach(fn => fn());

    assert.strictEqual(sb.escapeHtml(payload), expected, 'app.js escapeHtml must escape all 5 HTML characters');

    // Verify FormulaHub search empty-state escapes injected HTML query
    const searchEl = makeEl('formulaSearchInput');
    const gridEl = makeEl('formulaCardsGrid');
    const chipsEl = makeEl('formulaCategoryChips');
    els.formulaSearchInput = searchEl;
    els.formulaCardsGrid = gridEl;
    els.formulaCategoryChips = chipsEl;
    const origDoc = global.document;
    const origStorage = global.localStorage;
    global.document = sb.document;
    global.localStorage = sb.localStorage;
    try {
        FormulaHub.init();
        const inputListeners = [];
        searchEl.dataset = {};
        searchEl.addEventListener = (ev, fn) => { if (ev === 'input') inputListeners.push(fn); };
        FormulaHub.init();
        searchEl.value = payload;
        inputListeners.forEach(fn => fn());
        assert.strictEqual(gridEl.innerHTML.includes('<img'), false, 'FormulaHub must never inject raw HTML from search query');
        assert.ok(gridEl.innerHTML.includes('&lt;img'), 'FormulaHub must escape search query safely');

        // Verify History custom label escaping in rendered history list
        els.historyList = makeEl('historyList');
        MathCore.HistoryStore.clear();
        MathCore.HistoryStore.add('Kalkulyator', '2 + 2', '4');
        const allHist = MathCore.HistoryStore.getAll();
        assert.ok(allHist.length >= 1, 'HistoryStore should return newly added item');
        sb.updateHistoryLabel(allHist[0].id, '<script>alert(1)</script>"\'&');
        assert.strictEqual(els.historyList.innerHTML.includes('<script>'), false, 'History label must never render raw <script> tag');
        assert.ok(els.historyList.innerHTML.includes('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;&amp;'));
    } finally {
        global.document = origDoc;
        if (origStorage === undefined) delete global.localStorage;
        else global.localStorage = origStorage;
    }
});

it('OTA APK download URL checker allows only official GitHub release downloads and blocks foreign domains', async () => {
    const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    const statusEl = {
        classList: { _s: new Set(), add(...a) { a.forEach(x => this._s.add(x)); }, remove(...a) { a.forEach(x => this._s.delete(x)); }, contains(x) { return this._s.has(x); } },
        textContent: ''
    };
    const modalEl = { classList: { _s: new Set(['hidden']), add(...a) { a.forEach(x => this._s.add(x)); }, remove(...a) { a.forEach(x => this._s.delete(x)); }, contains(x) { return this._s.has(x); } } };
    const statusTextEl = { textContent: '' };
    const els = {
        updateCheckStatus: statusEl,
        otaUpdateModal: modalEl,
        otaUpdateStatusText: statusTextEl
    };
    const sb = {
        console,
        Math,
        setTimeout,
        clearTimeout,
        localStorage: { getItem: () => 'az', setItem: () => {}, removeItem: () => {} },
        I18n,
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
        document: {
            documentElement: { classList: { add: () => {}, remove: () => {} } },
            body: { classList: { add: () => {}, remove: () => {} } },
            getElementById: (id) => els[id] || null,
            querySelector: () => null,
            querySelectorAll: () => [],
            addEventListener: () => {}
        },
        getComputedStyle: () => ({ getPropertyValue: () => '#4F46E5' })
    };
    sb.window = sb;
    sb.self = sb;
    vm.runInNewContext(appJs, sb, { filename: 'app.js' });

    assert.strictEqual(
        sb.isTrustedOtaApkUrl('https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases/download/v1.8.0/math-engine.apk'),
        true,
        'Official GitHub release APK URL must be trusted'
    );
    assert.strictEqual(
        sb.isTrustedOtaApkUrl('https://evil.example.com/SabirliUgur/Math-Engine-AZ-Mobile/releases/download/v1.8.0/evil.apk'),
        false,
        'Foreign domain APK URL must be blocked'
    );
    assert.strictEqual(
        sb.isTrustedOtaApkUrl('https://github.com/AnotherOrg/Math-Engine-AZ-Mobile/releases/download/v1.8.0/evil.apk'),
        false,
        'Different GitHub owner APK URL must be blocked'
    );

    const blockedResult = await sb.startInAppApkUpdate('https://evil.example.com/fake.apk', 'v9.9.9', 100);
    assert.strictEqual(blockedResult, false, 'startInAppApkUpdate must abort on untrusted domain');
    assert.strictEqual(modalEl.classList.contains('hidden'), true, 'OTA modal must stay hidden for blocked URL');
    assert.ok(statusEl.classList.contains('is-error'), 'Blocked URL must show error status');
    assert.ok(I18n.TRANSLATIONS.az.otaUntrustedUrl && I18n.TRANSLATIONS.en.otaUntrustedUrl, 'otaUntrustedUrl must exist in AZ and EN');
});

it('Removes all Google Fonts links and Material icon classes in favor of offline inline SVG icons', () => {
    const filesToCheck = [
        'index.html',
        'style.css',
        'app.js',
        'js/formula-hub.js',
        'js/visual-charts.js',
        'js/step-solver.js',
        'js/math-editor.js',
        'js/guide-bot.js'
    ];
    const matRe = new RegExp('material-(?:symbols|icons)', 'i');
    const gfontRe = new RegExp('fonts\\.(?:googleapis|gstatic)\\.com', 'i');

    for (const rel of filesToCheck) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        assert.strictEqual(matRe.test(src), false, `${rel} must not contain Material icon references`);
        assert.strictEqual(gfontRe.test(src), false, `${rel} must not contain external Google Fonts references`);
    }

    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
    assert.ok(html.includes('class="app-svg-icon'), 'index.html must render offline inline SVG icons');
    assert.ok(css.includes('.app-svg-icon'), 'style.css must style .app-svg-icon alignment');
    assert.ok(css.includes('gap: 8px;'), 'style.css must ensure 8px gap between icons and adjacent labels');
});

// =========================================================================
// 23. Mobile v1.8.1 UX & Engine Refinements (6 Fixes)
// =========================================================================
console.log('\n[23] Mobile v1.8.1 UX & Engine Refinements: Decimal Result, Nested Fractions, Char Cursor, Input Guards, Native Toast & MicroTick');

it('Main display shows decimal results only (39/7 -> 5.5714285714, 5/8 -> 0.625) and substeps CSS prevents accordion overlap', () => {
    assert.strictEqual(MathCore.formatDecimalResult(39 / 7), '5.5714285714');
    assert.strictEqual(MathCore.formatDecimalResult(5 / 8), '0.625');
    assert.strictEqual(MathCore.toVisualHtml(5 / 8), '0.625', 'toVisualHtml must no longer convert decimals into stacked fractions');
    assert.ok(css.includes('.substeps-body.hidden') && css.includes('display: none !important;'), 'Substeps hidden class must cleanly collapse');
    assert.ok(css.includes('.step-deck-stage .deck-card.is-deck-next') && css.includes('max-height: calc(100% - 16px)'), 'Peeking next card must not bleed over expanded substeps');
});

it('VisualMathEditor computes nested fraction depth and applies vmath-depth-2 / vmath-depth-3 scaling classes', () => {
    const ed = VisualMathEditor.create();
    assert.strictEqual(ed.getFractionDepth(), 0);
    ed.insertFraction(); // depth 1
    assert.strictEqual(ed.getFractionDepth(), 1);
    assert.strictEqual(ed.renderHtml().includes('vmath-depth-2'), false);
    ed.insertFraction(); // depth 2
    assert.strictEqual(ed.getFractionDepth(), 2);
    assert.ok(ed.renderHtml().includes('vmath-depth-2'), 'Depth 2 nested fraction must render vmath-depth-2');
    ed.insertFraction(); // depth 3
    assert.strictEqual(ed.getFractionDepth(), 3);
    assert.ok(ed.renderHtml().includes('vmath-depth-3'), 'Depth 3 nested fraction must render vmath-depth-3');
    assert.ok(css.includes('.vmath-root-slot.vmath-depth-2') && css.includes('.vmath-root-slot.vmath-depth-3'), 'CSS must define nested fraction scaling classes');
});

it('VisualMathEditor supports character-by-character cursor movement and mid-number insertion/deletion (12345| -> 123|45)', () => {
    const ed = VisualMathEditor.create();
    ed.insertToken('12345');
    assert.strictEqual(ed.navigateLeft(), true); // 1234|5
    assert.strictEqual(ed.navigateLeft(), true); // 123|45
    const normalizedHtml = ed.renderHtml()
        .replace(/<span class="thousand-sep"[^>]*>.*?<\/span>/g, '')
        .replace(/<\/span><span class="vmath-text">/g, '');
    assert.ok(normalizedHtml.includes('123</span><span class="vmath-caret"'), 'Caret must visually render between 3 and 4');
    ed.insertToken('9');
    assert.strictEqual(ed.serialize(), '123945', 'Inserting at cursor must place digit in middle of number');
    ed.deleteAtomic();
    assert.strictEqual(ed.serialize(), '12345', 'Backspace at cursor must delete only digit before caret');
    assert.strictEqual(ed.navigateRight(), true); // 1234|5
    assert.strictEqual(ed.navigateRight(), true); // 12345|
    ed.deleteAtomic();
    assert.strictEqual(ed.serialize(), '1234', 'Backspace at end deletes last char');
});

it('VisualMathEditor blocks invalid leading/consecutive operators while allowing a single unary minus', () => {
    const ed = VisualMathEditor.create();
    assert.strictEqual(ed.insertToken(' + '), false, 'Leading + on empty editor must be blocked');
    assert.strictEqual(ed.insertToken(' * '), false, 'Leading * on empty editor must be blocked');
    assert.strictEqual(ed.insertToken(' / '), false, 'Leading / on empty editor must be blocked');
    assert.strictEqual(ed.insertToken('%'), false, 'Leading % on empty editor must be blocked');
    assert.strictEqual(ed.insertExponent(), null, 'Leading ^ / exponent on empty editor must be blocked');
    assert.strictEqual(ed.insertToken('-'), true, 'Single unary minus at start must be allowed');
    assert.strictEqual(ed.serialize(), '-');
    assert.strictEqual(ed.insertToken('-'), false, 'Consecutive -- must be blocked');
    assert.strictEqual(ed.insertToken(' + '), false, 'Operator immediately after unary - must be blocked');
    ed.insertToken('5');
    assert.strictEqual(ed.serialize(), '-5');
    assert.strictEqual(ed.insertToken(' + '), true, 'Binary + after valid operand must succeed');
    assert.strictEqual(ed.insertToken(' * '), false, 'Consecutive +* must be blocked');
    assert.strictEqual(ed.insertToken('-'), false, 'Operator - right after + must be blocked');

    // Inside opening '('
    ed.clear();
    ed.insertToken('(');
    assert.strictEqual(ed.insertToken(' * '), false, '* right after ( must be blocked');
    assert.strictEqual(ed.insertToken('-'), true, 'Single unary - right after ( must be allowed');
    assert.strictEqual(ed.insertToken('-'), false, 'Double -- after ( must be blocked');
});

it('Android ApkUpdaterPlugin & app.js implement showSystemToast (keeping calc expression intact on error) and 70% lighter microTick', () => {
    const javaPlugin = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/sabirliugur/mathengineaz/ApkUpdaterPlugin.java'), 'utf8');
    assert.ok(javaPlugin.includes('public void showSystemToast(PluginCall call)') && javaPlugin.includes('Toast.makeText'), 'Android plugin must expose showSystemToast');
    assert.ok(javaPlugin.includes('public void microTick(PluginCall call)') && javaPlugin.includes('VibrationEffect.createOneShot(12, 60)'), 'Android plugin must expose microTick(12ms, 60)');
    assert.strictEqual(appJs.includes('Haptics.impact'), false, 'Legacy strong Haptics.impact calls must be removed');
    assert.ok(I18n.TRANSLATIONS.az.errInvalidFormat === 'Yanlış format istifadə edildi' && I18n.TRANSLATIONS.en.errInvalidFormat === 'Invalid format used');

    // Runtime check: division by zero keeps expression visible in Writing mode and triggers native Toast
    const els = {};
    const makeEl = (id) => ({
        id, value: '', textContent: '', innerHTML: '', style: {}, dataset: {},
        classList: {
            _set: new Set(),
            add(...c) { c.forEach(x => this._set.add(x)); },
            remove(...c) { c.forEach(x => this._set.delete(x)); },
            toggle(c, f) { if (f === undefined) { if (this._set.has(c)) this._set.delete(c); else this._set.add(c); } else if (f) this._set.add(c); else this._set.delete(c); },
            contains(c) { return this._set.has(c); }
        },
        querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {}, setAttribute: () => {}, appendChild: () => {}
    });
    const docListeners = {};
    const toastCalls = [];
    const sb = {
        console, Math, Number, String, Boolean, Array, Object, JSON, Date, RegExp, Error,
        setTimeout, clearTimeout, requestAnimationFrame: (cb) => setTimeout(cb, 0),
        addEventListener: () => {}, dispatchEvent: () => {},
        localStorage: { _s: {}, getItem(k) { return this._s[k] || null; }, setItem(k, v) { this._s[k] = String(v); }, removeItem(k) { delete this._s[k]; } },
        MathCore, I18n, VisualMathEditor: VisualMathEditor.create(),
        StepSolver: require(path.join(ROOT, 'js/step-solver.js')),
        Capacitor: { Plugins: { ApkUpdater: { showSystemToast: ({ message }) => { toastCalls.push(message); return Promise.resolve(); }, microTick: () => Promise.resolve() } } },
        navigator: { onLine: true, vibrate: () => {} },
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
        document: {
            documentElement: makeEl('html'), body: makeEl('body'),
            createElement: (t) => makeEl(t),
            getElementById: (id) => els[id] || (els[id] = makeEl(id)),
            querySelector: () => null, querySelectorAll: () => [],
            addEventListener: (ev, cb) => { docListeners[ev] = docListeners[ev] || []; docListeners[ev].push(cb); }
        },
        getComputedStyle: () => ({ getPropertyValue: () => '#4F46E5' })
    };
    sb.window = sb; sb.self = sb;
    vm.runInNewContext(appJs, sb, { filename: 'app.js' });
    (docListeners.DOMContentLoaded || []).forEach(fn => fn());

    // 1. Blocked '+' on empty display fires Toast without altering expression
    sb.handleCalcButton('op', '+');
    assert.strictEqual(toastCalls.length, 1);
    assert.strictEqual(toastCalls[0], 'Yanlış format istifadə edildi');

    // 2. Division by zero on '5 / 0' triggers Toast while keeping expression visible (not replaced with red error)
    sb.handleCalcButton('num', '5');
    sb.handleCalcButton('op', '/');
    sb.handleCalcButton('num', '0');
    sb.handleCalcButton('equals');
    assert.strictEqual(toastCalls.length, 2, 'Evaluation error must trigger Toast');
    assert.strictEqual(els.calcExpression.classList.contains('hidden'), false, 'Expression must remain visible on evaluation error');
    assert.strictEqual(els.calcResult.classList.contains('is-error'), false, 'Main screen must not show red inline error text');
});

// -------------------------------------------------------------
// Multi-language architecture (az, en, tr, ru, de, fr, it, pl, es)
// -------------------------------------------------------------
console.log('\n[Multi-language] Dictionary parity & selector wiring');

it('All nine dictionaries (az, en, tr, ru, de, fr, it, pl, es) expose an identical key set', () => {
    const langs = ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'];
    const baseKeys = Object.keys(I18n.TRANSLATIONS.az).sort();
    assert.ok(baseKeys.length > 0, 'az dictionary must not be empty');
    langs.forEach(lang => {
        assert.ok(I18n.TRANSLATIONS[lang], `Missing dictionary: ${lang}`);
        const keys = Object.keys(I18n.TRANSLATIONS[lang]).sort();
        assert.strictEqual(keys.length, baseKeys.length, `${lang} key count (${keys.length}) must equal az (${baseKeys.length})`);
        const missing = baseKeys.filter(k => !(k in I18n.TRANSLATIONS[lang]));
        const extra = keys.filter(k => !(k in I18n.TRANSLATIONS.az));
        assert.deepStrictEqual(missing, [], `${lang} is missing keys: ${missing.join(', ')}`);
        assert.deepStrictEqual(extra, [], `${lang} has unexpected keys: ${extra.join(', ')}`);
    });
});

it('Every dictionary value is a non-empty string', () => {
    ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'].forEach(lang => {
        Object.keys(I18n.TRANSLATIONS[lang]).forEach(key => {
            const val = I18n.TRANSLATIONS[lang][key];
            assert.strictEqual(typeof val, 'string', `${lang}.${key} must be a string`);
            assert.ok(val.trim().length > 0, `${lang}.${key} must not be empty`);
        });
    });
});

it('setLanguage accepts all nine languages and persists to math_engine_az_lang', () => {
    const store = {};
    global.localStorage = {
        getItem: k => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: k => { delete store[k]; }
    };
    try {
        ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'].forEach(lang => {
            I18n.setLanguage(lang);
            assert.strictEqual(I18n.getLanguage(), lang, `setLanguage('${lang}') must switch language`);
            assert.strictEqual(store['math_engine_az_lang'], lang, `localStorage must persist '${lang}'`);
        });
        I18n.setLanguage('xx');
        assert.strictEqual(I18n.getLanguage(), 'es', 'Unsupported language must be ignored');
    } finally {
        delete global.localStorage;
        I18n.setLanguage('az');
    }
});

it('t() falls back through en then az then the key itself', () => {
    I18n.setLanguage('de');
    assert.strictEqual(I18n.t('tabCalculator'), I18n.TRANSLATIONS.de.tabCalculator);
    assert.strictEqual(I18n.t('__missing_key__'), '__missing_key__');
    I18n.setLanguage('az');
});

it('Settings language selector is a 9-language grid wired via data-lang', () => {
    assert.ok(html.includes('id="langSelectorGrid"'), 'langSelectorGrid must exist in index.html');
    assert.ok(!html.includes('id="langSegmented"'), 'Legacy 2-button langSegmented control must be removed');
    ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'].forEach(lang => {
        assert.ok(html.includes(`data-lang="${lang}"`), `Selector must expose data-lang="${lang}"`);
    });
    assert.ok(css.includes('.lang-pill-btn') && css.includes('min-height: 44px'), 'lang-pill-btn style with 44px min-height must exist');
    assert.ok(css.includes('#4F46E5'), 'Active language pill must use #4F46E5 accent');
    assert.ok(appJs.includes("querySelectorAll('[data-lang]')"), 'app.js must bind all [data-lang] buttons');
    assert.ok(appJs.includes("localStorage.setItem('math_engine_az_lang'"), 'app.js must persist language selection');
});

console.log(`\n[Multi-language] StepSolver & math error localization`);

it('StepSolver renders step titles in the selected language for all nine languages', () => {
    const StepSolver = require(path.join(ROOT, 'js/step-solver.js'));
    const langs = ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'];
    const seen = {};
    langs.forEach(lang => {
        I18n.setLanguage(lang);
        const sol = StepSolver.solve('2 + 3 * 4', 'DEG');
        assert.ok(sol && Array.isArray(sol.steps) && sol.steps.length > 0, `StepSolver must produce steps for ${lang}`);
        const titles = sol.steps.map(s => s.title).join(' | ');
        assert.ok(titles.length > 0, `Step titles must not be empty for ${lang}`);
        assert.ok(!/undefined|\{p1\}|\{expr\}/.test(titles), `Step titles must be fully interpolated for ${lang}: ${titles}`);
        seen[lang] = titles;
    });
    assert.notStrictEqual(seen.az, seen.en, 'az and en step titles must differ');
    assert.notStrictEqual(seen.en, seen.de, 'en and de step titles must differ');
    assert.notStrictEqual(seen.en, seen.fr, 'en and fr step titles must differ');
    assert.notStrictEqual(seen.en, seen.es, 'en and es step titles must differ');
    I18n.setLanguage('az');
});

it('Division by zero error is returned in the selected language', () => {
    const langs = ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'];
    const seen = {};
    langs.forEach(lang => {
        I18n.setLanguage(lang);
        assert.throws(
            () => MathCore.evaluate('1 / 0'),
            err => {
                assert.ok(err instanceof Error, `1 / 0 must throw for ${lang}`);
                assert.ok(err.message && err.message.length > 0, `Error message must not be empty for ${lang}`);
                assert.strictEqual(err.message, I18n.TRANSLATIONS[lang].errDivZero, `${lang} must use its own errDivZero`);
                seen[lang] = err.message;
                return true;
            }
        );
    });
    assert.strictEqual(new Set(Object.values(seen)).size, langs.length, 'All nine division-by-zero messages must be distinct');
    I18n.setLanguage('az');
});

it('Math error keys resolve through the lang -> en -> az -> key fallback chain', () => {
    I18n.setLanguage('fr');
    assert.strictEqual(I18n.t('errSqrtNegative'), I18n.TRANSLATIONS.fr.errSqrtNegative, 'fr must win when present');
    assert.strictEqual(I18n.t('errLogNonPositive'), I18n.TRANSLATIONS.fr.errLogNonPositive, 'fr must win when present');
    assert.strictEqual(I18n.t('__no_such_key__'), '__no_such_key__', 'Unknown key must fall back to the key itself');
    assert.strictEqual(I18n.t('__no_such_key__', 'fallback'), 'fallback', 'String fallback must be honoured');
    I18n.setLanguage('az');
    assert.strictEqual(I18n.t('errDivZero'), I18n.TRANSLATIONS.az.errDivZero, 'az must resolve its own value');
});

it('I18n.t interpolates {param} placeholders', () => {
    I18n.setLanguage('en');
    const out = I18n.t('stepDivPrimePlural', { prime: 7, power: 3 });
    assert.ok(out.includes('7') && out.includes('3'), `Placeholders must be interpolated: ${out}`);
    assert.ok(!out.includes('{prime}') && !out.includes('{power}'), `No raw placeholders may remain: ${out}`);
    I18n.setLanguage('az');
});

it('style.css locks horizontal overflow and calculator height', () => {
    assert.ok(/html,\s*body\s*\{[^}]*overflow-x:\s*hidden/.test(css), 'html/body must set overflow-x: hidden');
    assert.ok(/html,\s*body\s*\{[^}]*overscroll-behavior-x:\s*none/.test(css), 'html/body must set overscroll-behavior-x: none');
    assert.ok(/\.app-container\s*\{[^}]*overflow-x:\s*hidden/.test(css), '.app-container must set overflow-x: hidden');
    assert.ok(/\.app-container\s*\{[^}]*max-width:\s*100vw/.test(css), '.app-container must set max-width: 100vw');
    assert.ok(/\.main-workspace[^{]*\{[^}]*overflow-x:\s*hidden/.test(css), '.main-workspace must set overflow-x: hidden');
    assert.ok(/#sec-calculator\s*>\s*\.workspace-card\s*\{[^}]*height:\s*calc\(100dvh/.test(css), 'Calculator card must lock its height to 100dvh');
    assert.ok(/#sec-calculator\s*>\s*\.workspace-card\s*\{[^}]*flex-shrink:\s*0/.test(css), 'Calculator card must set flex-shrink: 0');
    assert.ok(/text-overflow:\s*ellipsis/.test(css), 'Long labels must use text-overflow: ellipsis');
});

    it('Mobile v1.8.9: abc bottom row symmetry, equal grid rows, nav-bar insets, theme boot & subtle haptics', () => {
        const abc = html.match(/<div id="layer-abc"[\s\S]*?<\/div>\s*<\/div>/)[0];
        assert.ok(/key-eq-char key-span-2"/.test(abc), '= must span 2 columns');
        assert.ok(/key-backspace key-span-2"/.test(abc), 'backspace must span 2 columns');
        assert.ok(/key-eq key-span-2"/.test(abc) && !abc.includes('key-span-3'), 'enter must span 2 columns');
        assert.ok(css.includes('grid-template-rows: repeat(6, minmax(0, 1fr))'));
        assert.ok(!css.includes('repeat(5, 1fr)'));
        assert.ok(html.includes('js/theme-boot.js?v=1.9.6'));
        assert.ok(/#sec-calculator\.tab-section\.active\s*\{[^}]*animation:\s*none/.test(css), 'calculator entry must not fade');
        const main = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/sabirliugur/mathengineaz/MainActivity.java'), 'utf8');
        assert.ok(main.includes('setOnApplyWindowInsetsListener') && main.includes('Type.systemBars()'));
        const styles = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/values/styles.xml'), 'utf8');
        assert.ok(styles.includes('android:windowBackground'));
    });

    it('Mobile v1.9.0: Step Solver flows below keypad with vertical scroll & responsive keypad height', () => {
        assert.ok(css.includes('clamp(310px, 47dvh, 460px)'), 'calc-buttons-wrap must use clamp(310px, 47dvh, 460px)');
        assert.ok(/\.main-workspace:has\(#sec-calculator\.tab-section\.active\)\s*\{[^}]*overflow-y:\s*auto/.test(css), 'calculator workspace must allow vertical scroll');
        assert.ok(/\.main-workspace:has\(#sec-calculator\.tab-section\.active\)\s*\{[^}]*padding-bottom:\s*calc\(8px \+ env\(safe-area-inset-bottom, 0px\)\)/.test(css), 'calculator workspace must use dynamic bottom inset + 8px margin');
        assert.ok(/\.split-workspace-grid:not\(\.is-calc-full\)\s*\.left-panel-col/.test(css), 'left-panel-col must preserve height when Step Solver is revealed');
        assert.ok(/\.split-workspace-grid:not\(\.is-calc-full\)[^}]*\.solver-container\s*\{[^}]*overflow-y:\s*visible/.test(css), 'solver-container must flow naturally below keypad on mobile');
    });

    it('OTA Updater: Direct GitHub web release redirect is primary and API is fallback', () => {
        const updaterJava = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/sabirliugur/mathengineaz/ApkUpdaterPlugin.java'), 'utf8');
        assert.ok(updaterJava.includes('public void fetchWebRelease'), 'ApkUpdaterPlugin must implement fetchWebRelease');
        assert.ok(updaterJava.includes('/releases/latest') && updaterJava.includes('/releases/expanded_assets/'), 'ApkUpdaterPlugin must resolve /releases/latest and /releases/expanded_assets/');
        assert.ok(updaterJava.includes('app-github-release.apk') && appJs.includes('app-github-release.apk'), 'OTA updater must fall back deterministically to app-github-release.apk');
        assert.ok(appJs.includes('reportOtaFailure'), 'OTA updater must report specific failure messages without resetting silently');
        const webIdx = appJs.indexOf('await fetchWebLatestRelease()');
        const apiIdx = appJs.indexOf('const endpoints = [GITHUB_RELEASES_API');
        assert.ok(webIdx > 0 && apiIdx > webIdx, 'resolveLatestRelease must try fetchWebLatestRelease before API fallback');
    });

    it('Mobile v1.9.3: Stitch Design System, Settings Controls, GRAD Mode & 2D/3D Geometry Toggle', () => {
        // 1. Settings UI & Dedicated Language Sub-View
        ['amoledToggle', 'angleSegmented', 'precisionSegmented', 'thousandsToggle', 'soundToggle', 'settingsLangView', 'openLangViewBtn', 'langBackBtn'].forEach(id => {
            assert.ok(html.includes(`id="${id}"`), `index.html must include #${id}`);
        });
        assert.ok(!html.includes('v2.4.0'), 'index.html must not contain Stitch placeholder v2.4.0');
        assert.ok(!fs.existsSync(path.join(ROOT, 'stitch-design')), 'Temporary ./stitch-design/ folder must be removed');

        // 2. MathCore GRAD angle mode (100 grad = 90 deg -> sin(100) = 1, cos(200) = -1)
        assert.ok(Math.abs(MathCore.evaluate('sin(100)', { angleMode: 'GRAD' }) - 1) < 1e-10, 'sin(100 grad) must equal 1');
        assert.ok(Math.abs(MathCore.evaluate('cos(200)', { angleMode: 'GRAD' }) + 1) < 1e-10, 'cos(200 grad) must equal -1');
        assert.ok(Math.abs(MathCore.evaluate('asin(1)', { angleMode: 'GRAD' }) - 100) < 1e-10, 'asin(1) in GRAD must equal 100');

        // 3. VisualCharts 2D / 3D Geometry Toggle for 3D solids
        const VisualCharts = require('./js/visual-charts.js');
        const cone3d = VisualCharts.renderGeometry('cone', 'rh', { r: 3, h: 4 }, 'az', '3d');
        const cone2d = VisualCharts.renderGeometry('cone', 'rh', { r: 3, h: 4 }, 'az', '2d');
        assert.ok(cone3d.includes('data-geo-view="2d"') && cone3d.includes('data-geo-view="3d"'), '3D solid must include 2D/3D toggle buttons');
        assert.ok(cone3d.includes('geo-3d-canvas') && typeof VisualCharts.mountInteractive3D === 'function', '3D mode must render interactive 3D canvas');
        assert.ok(!cone2d.includes('geo-3d-canvas') && cone2d.includes('stroke-dasharray') && cone2d.includes('l = 5') && cone2d.includes('V = (1/3)πr²h'), '2D mode for cone must render classic wireframe SVG with dashed edges and real numeric l');
    });

    it('Mobile v1.9.4: 9-Lang Overflow Fixes, Frameless Calculator, Bottom Drawer Settings & 2D/3D Canvas', () => {
        assert.ok(css.includes('.settings-row-stackable') && css.includes('overflow-wrap: break-word'), 'Settings rows must prevent DE/RU text overlap');
        assert.ok(/#sec-calculator\s*>\s*\.workspace-card\s*\{[^}]*border:\s*none\s*!important/.test(css), 'Calculator screen must be frameless without outer card border');
        assert.ok(html.includes('sidebar-footer-settings'), 'Parametrlər must be pinned at the bottom of the slide-out drawer');
        const historyIdx = html.indexOf('id="historyList"');
        const footerSettingsIdx = html.indexOf('class="sidebar-footer-settings"');
        assert.ok(historyIdx > 0 && footerSettingsIdx > historyIdx, 'sidebar-footer-settings must appear below historyList in drawer');
        assert.ok(html.includes('js/theme-boot.js?v=1.9.6'), 'index.html must reference theme-boot.js?v=1.9.6');
    });

    it('Mobile v1.9.6: UI/i18n Polish, Live Thousands Separator, Classic 2D Wireframes & Motion Choreography', () => {
        // 1. Settings reset card vertical stack, button wrapping, es i18n version & Unicode settings headers
        assert.ok(/\.settings-reset-card\s*\{[^}]*flex-direction:\s*column/.test(css), 'settings-reset-card must stack vertically');
        assert.ok(/\.reset-defaults-btn\s*\{[^}]*white-space:\s*normal/.test(css), 'reset-defaults-btn must wrap long DE/PL labels');
        assert.strictEqual(I18n.TRANSLATIONS.es.appVersionVal, 'Móvil v1.9.6 (Android Capacitor)');
        assert.strictEqual(I18n.TRANSLATIONS.es.updateLatest, 'Estás usando la versión más reciente (Móvil v1.9.6).');
        assert.ok(/\.settings-section-label\s*\{[^}]*text-transform:\s*none/.test(css), 'Settings section headers must not force uppercase on AZ diacritics');

        // 2. Top bar alignment (#sidebarToggle + #calcConverterToggleBtn inside #workspaceTopBar) & formula pill gap
        const topBarMatch = html.match(/<header class="workspace-top-bar" id="workspaceTopBar">[\s\S]*?<\/header>/);
        assert.ok(topBarMatch && topBarMatch[0].includes('id="sidebarToggle"') && topBarMatch[0].includes('id="calcConverterToggleBtn"'), 'Vahidlər pill must sit inside #workspaceTopBar with #sidebarToggle');
        assert.ok(/\.formula-category-chips\s*\{[^}]*gap:\s*8px 10px/.test(css), 'Formula category chips must have 8px 10px gap');

        // 3. VisualMathEditor live thousands separator (pure serialization + .thousand-sep visual spans)
        const ed = VisualMathEditor.create();
        ed.setThousandsSeparator(true);
        ed.insertToken('55555555');
        assert.strictEqual(ed.serialize(), '55555555', 'Serialized value must remain pure digits');
        assert.ok(ed.renderHtml().includes('class="thousand-sep"'), 'Live typing 55555555 must render .thousand-sep spans');
        ed.setThousandsSeparator(false);
        assert.ok(!ed.renderHtml().includes('class="thousand-sep"'), 'Disabling thousands separator must omit .thousand-sep spans');

        // 4. Classic 2D wireframe SVG for 3D solids + interactive 3D canvas for 3D view
        const VisualCharts = require('./js/visual-charts.js');
        ['cube', 'cuboid', 'cylinder', 'cone', 'pyramid', 'frustum', 'sphere'].forEach(shape => {
            const svg2d = VisualCharts.renderGeometry(shape, '', { a: 4, b: 3, c: 5, r: 3, R: 5, h: 4 }, 'az', '2d');
            assert.ok(!svg2d.includes('geo-3d-canvas'), `${shape} 2D view must render static wireframe SVG, not 3D canvas`);
            assert.ok(svg2d.includes('stroke-dasharray'), `${shape} 2D wireframe must preserve dashed hidden/guide edges`);
        });

        // 5. v1.9.6 motion choreography & reduced-motion guard
        assert.ok(css.includes('@keyframes keypadLayerSwap') && css.includes('@keyframes solverSlideUp'), 'v1.9.6 keyframes must be defined');
        assert.ok(/#sec-calculator\.tab-section\.active\.is-tab-entering/.test(css), 'Calculator tab re-entry animation class must exist');
        assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'Reduced motion guard must be present');
    });

    it('Mobile v1.9.6 regression lock: History click-to-insert loads value into calculator editor and closes drawer', () => {
        // Behavioral: per-card stopPropagation must NOT swallow clicks before #historyList delegation
        const m = appJs.match(/function bindDrawerButtonIsolation\(rootEl\) \{[\s\S]*?\r?\n\}\r?\n/);
        assert.ok(m, 'bindDrawerButtonIsolation must exist');
        const sandbox = {};
        vm.runInNewContext(m[0] + '\nthis.fn = bindDrawerButtonIsolation;', sandbox);
        const makeEl = (inHistory) => ({
            listeners: {},
            closest(sel) { return (inHistory && sel === '#historyList') ? {} : null; },
            addEventListener(evt, cb) { (this.listeners[evt] = this.listeners[evt] || []).push(cb); }
        });
        const card = makeEl(true);
        const outerBtn = makeEl(false);
        const root = {
            listeners: {},
            addEventListener(evt, cb) { (this.listeners[evt] = this.listeners[evt] || []).push(cb); },
            querySelectorAll: () => [card, outerBtn]
        };
        sandbox.fn(root);
        assert.ok(!card.listeners.click, 'History cards must not get a click stopPropagation that blocks #historyList delegation');
        assert.ok(outerBtn.listeners.click && outerBtn.listeners.pointerdown && outerBtn.listeners.touchstart, 'Non-history drawer buttons keep stopPropagation isolation');
        assert.ok(root.listeners.click, 'Drawer root keeps click isolation');

        // Static: delegate + useHistoryItem switch to calculator, insert into VisualMathEditor and close the drawer
        const useFn = appJs.match(/function useHistoryItem\(index\) \{[\s\S]*?\r?\n\}\r?\n/)[0];
        assert.ok(useFn.includes('closeMobileSidebar()'), 'useHistoryItem must close the drawer');
        assert.ok(useFn.includes('[data-tab="calculator"]') && useFn.includes('VisualMathEditor.setExpression'), 'useHistoryItem must switch to Kalkulyator and set the editor value');
        assert.ok(appJs.includes("event.target.closest('.h-pin-btn[data-pin-id]')") && appJs.includes("closest('.h-label-btn[data-label-id]')"), 'Pin/Rename taps must be handled before card insert');
    });

    it('Mobile v1.9.6 regression lock: Enter and İnterfeys dili do not scroll the page; scrollTop locked to 0', () => {
        const evalFn = appJs.match(/function evaluateCalc\(\) \{[\s\S]*?\r?\n\}\r?\n/)[0];
        assert.ok(!/scrollIntoView|scrollTo\(/.test(evalFn), 'evaluateCalc must not call scrollIntoView/scrollTo');
        assert.ok(!/scrollIntoView/.test(appJs), 'app.js must not call scrollIntoView');
        const lockFn = appJs.match(/function lockScrollTop\(\) \{[\s\S]*?\r?\n\}\r?\n/)[0];
        assert.ok(lockFn.includes('window.scrollTo(0, 0)') && lockFn.includes('scrollTop = 0'), 'lockScrollTop must reset window and container scroll to 0');
        assert.ok(/case 'equals':\s*evaluateCalc\(\);\s*lockScrollTop\(\);/.test(appJs), 'Enter (equals) must lock scroll at top');
        assert.ok(/settingsLangView\.classList\.remove\('hidden'\);\s*lockScrollTop\(\);/.test(appJs), 'Opening İnterfeys dili must reset scroll to 0');
        assert.ok(/settingsMainView\.classList\.remove\('hidden'\);\s*lockScrollTop\(\);/.test(appJs), 'Returning from İnterfeys dili must reset scroll to 0');
        assert.ok(/\.main-workspace\.is-scroll-locking\s*\{[^}]*scroll-behavior:\s*auto/.test(css), 'Scroll lock must bypass smooth scrolling');
    });

    it('Mobile v1.9.6 regression lock: [ ← ] / [ → ] split keys share equal 1fr 1fr sizing', () => {
        assert.ok(/\.calc-key-split\s*\{[^}]*grid-template-columns:\s*1fr 1fr;[^}]*width:\s*100%/.test(css), '.calc-key-split must be 1fr 1fr at width 100%');
        assert.ok(/\.calc-key-split \.key-split-half\s*\{[^}]*min-width:\s*0;[^}]*width:\s*100%/.test(css) || /\.calc-key-split \.key-split-half\s*\{[^}]*width:\s*100%;[^}]*min-width:\s*0/.test(css), 'Split halves need width:100% and min-width:0');
        assert.strictEqual((html.match(/key-split-half/g) || []).length, 2, 'Exactly two split halves (← and →)');
    });

    it('Mobile v1.9.6: drawer subtitle removed, legacy Formulas header hidden, Share button contained, unified keypad safe-area', () => {
        assert.ok(!html.includes('brand-subtitle') && !css.includes('.brand-subtitle'), 'Drawer must show only Math EA brand title');
        assert.ok(/#sec-algebra:has\(#sub-formulas\.active\)[^{]*#algebraSubTabs/.test(css), 'Legacy Cəbr header/sub-tab cluster must be hidden in Formulas');
        assert.ok(/\.solver-share-btn\s*\{[^}]*flex-shrink:\s*0;[^}]*max-width:\s*100%/.test(css.slice(css.indexOf('v1.9.6: SURGICAL'))), 'Share button must not overflow');
        assert.ok(/\.card-header-flex > \.flex\.flex-col\s*\{[^}]*min-width:\s*0/.test(css), 'Header text must have min-width:0');
        assert.ok(/\.calc-buttons-wrap\s*\{[^}]*env\(safe-area-inset-bottom/.test(css.slice(css.indexOf('v1.9.6: SURGICAL'))), 'Keypad wrap must reserve bottom safe-area for all three layers');
    });

    it('Mobile v1.9.6: unit names and Geometry labels are localized in all 9 languages without AZ fallback', () => {
        const LANGS = ['az', 'en', 'tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'];
        const cats = ['angle', 'length', 'area', 'volume', 'mass', 'speed', 'energy', 'pressure'];
        ['tr', 'ru', 'de', 'fr', 'it', 'pl', 'es'].forEach(lang => {
            cats.forEach(cat => {
                MathCore.getUnitsForCategory(cat, lang).forEach(u => {
                    assert.ok(globalThis.UNIT_NAME_I18N[u.id] && globalThis.UNIT_NAME_I18N[u.id][lang], `Missing ${lang} unit name for ${u.id}`);
                    assert.strictEqual(u.name, globalThis.UNIT_NAME_I18N[u.id][lang]);
                });
            });
        });
        assert.strictEqual(MathCore.getUnitsForCategory('speed', 'de').find(u => u.id === 'kmh').name, 'Kilometer/Stunde');
        assert.strictEqual(MathCore.getUnitsForCategory('volume', 'fr').find(u => u.id === 'fl_oz').name, 'Once liquide (US)');

        // Geometry labels: every en label in app.js `shapes` has all 7 extra translations
        const shapesSrc = appJs.slice(appJs.indexOf('const shapes = {'), appJs.indexOf('let currentShape = null;'));
        const ens = new Set([...shapesSrc.matchAll(/az: '[^']*', en: '([^']*)'/g)].map(x => x[1]));
        assert.ok(ens.has('Bottom radius (R)') && ens.has('Top radius (r)') && ens.has('Height (h)'), 'Frustum labels present');
        ens.forEach(en => {
            assert.ok(globalThis.GEO_LABEL_I18N[en], `GEO_LABEL_I18N missing "${en}"`);
            LANGS.filter(l => l !== 'az' && l !== 'en').forEach(l => assert.ok(globalThis.GEO_LABEL_I18N[en][l], `GEO "${en}" missing ${l}`));
        });
        assert.strictEqual(globalThis.GEO_LABEL_I18N['Bottom radius (R)'].de, 'Unterer Radius (R)');
        assert.strictEqual(globalThis.GEO_LABEL_I18N['Conical Frustum'].pl, 'Stożek ścięty');
    });

    it('Mobile v1.9.6: version bump synchronized (1.9.6 / versionCode 34)', () => {
        const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
        assert.ok(/versionCode 34/.test(gradle) && /versionName "1\.9\.6"/.test(gradle));
        assert.strictEqual(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version, '1.9.6');
        assert.ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes('v1.9.6'));
        assert.ok(appJs.includes("APP_MOBILE_VERSION = '1.9.6'"));
        assert.ok(html.includes('style.css?v=1.9.6'));
        Object.keys(I18n.TRANSLATIONS).forEach(l => assert.ok(/1\.9\.6/.test(I18n.TRANSLATIONS[l].appVersionVal), `${l} appVersionVal`));
    });

console.log(`\n========================================`);
console.log(`Mobile v1.0.0 Summary: ${passed} / ${total} tests passed (${Math.round((passed / total) * 100)}%)`);
console.log(`========================================\n`);

if (passed !== total) {
    process.exit(1);
}

