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

it('Scientific (Elmi) keypad retains scientific functions and aligns C, SVG backspace, smart (), □/□, split ←|→', () => {
    const elmiMatch = html.match(/<div id="keypad-elmi"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/section>/);
    assert.ok(elmiMatch, 'Scientific keypad block should exist');
    const elmiHtml = elmiMatch[0];

    for (const act of ['sin', 'cos', 'tan', 'cot', 'ln', 'log', 'sqrt', 'square', 'pow', 'pi', 'e', 'ans']) {
        assert.ok(elmiHtml.includes(`data-action="${act}"`), `Scientific keypad must retain ${act}`);
    }
    assert.ok(!elmiHtml.includes('>AC<'), 'AC must be renamed to C in Scientific keypad');
    assert.ok(!elmiHtml.includes('>DEL<'), 'DEL text must be replaced with SVG in Scientific keypad');
    assert.ok(elmiHtml.includes('>C</button>'), 'C button must exist in Scientific keypad');
    assert.ok(elmiHtml.includes('class="backspace-svg"'), 'Backspace SVG must exist in Scientific keypad');
    assert.ok(elmiHtml.includes('data-longpress="parens"'), 'Smart () with longpress must exist in Scientific keypad');
    assert.ok(elmiHtml.includes('data-longpress="fraction"'), 'Fraction with longpress must exist in Scientific keypad');
    assert.ok(elmiHtml.includes('data-action="navLeft"') && elmiHtml.includes('data-action="navRight"'), 'Split ←|→ nav must exist in Scientific keypad');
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

it('Navigation includes Qrafik (graphing) right after Analiz and before Statistika', () => {
    const navMatch = html.match(/<nav class="sidebar-nav"[\s\S]*?<\/nav>/);
    assert.ok(navMatch, 'Sidebar nav should exist');
    const nav = navMatch[0];
    const idxAnalysis = nav.indexOf('data-tab="analysis"');
    const idxGraphing = nav.indexOf('data-tab="graphing"');
    const idxStats = nav.indexOf('data-tab="statistics"');
    assert.ok(idxAnalysis > 0 && idxGraphing > idxAnalysis && idxStats > idxGraphing, 'Order must be Analiz -> Qrafik -> Statistika');
});

it('Coordinate Method and 2D Plane Vectors are moved OUT of Həndəsə and Graph is moved OUT of Analiz', () => {
    const geoSec = html.match(/<section id="sec-geometry"[\s\S]*?<\/section>/)[0];
    assert.ok(!geoSec.includes('value="coordinate"'), 'Coordinate Method must be removed from Geometry');
    assert.ok(!geoSec.includes('value="vector"'), 'Plane Vectors must be removed from Geometry');

    const analysisSec = html.match(/<section id="sec-analysis"[\s\S]*?<\/section>/)[0];
    assert.ok(!analysisSec.includes('data-subtab="graph"'), 'Graph subtab must be removed from Analysis');
    assert.ok(!analysisSec.includes('id="sub-graph"'), 'sub-graph must be removed from Analysis');

    const graphingSec = html.match(/<section id="sec-graphing"[\s\S]*?<\/section>/)[0];
    assert.ok(graphingSec.includes('data-subtab="functions"'), 'Functions subtab must exist in Qrafik');
    assert.ok(graphingSec.includes('data-subtab="coordinate"'), 'Coordinate Method subtab must exist in Qrafik');
    assert.ok(graphingSec.includes('data-subtab="vector"'), 'Plane Vectors subtab must exist in Qrafik');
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

it('Floating GuideBot is hidden by default and controlled by Labs toggle in Parametrlər', () => {
    assert.ok(html.includes('id="guideBotContainer" class="guide-bot-container hidden"'), 'GuideBot container must start hidden');
    assert.ok(html.includes('id="labsSettingsCard"') && html.includes('id="labsGuideToggle"'), 'Labs section and toggle must exist in Settings');
    assert.strictEqual(GuideBot.isEnabled(), false, 'GuideBot must default to disabled');
    assert.strictEqual(GuideBot.setEnabled(true), true);
    assert.strictEqual(GuideBot.isEnabled(), true);
    assert.strictEqual(GuideBot.setEnabled(false), false);
});

it('Smooth page transitions and mobile safe-area / bottom-nav rules exist in CSS & HTML', () => {
    assert.ok(css.includes('@keyframes pageSectionEnter'), 'pageSectionEnter animation must exist');
    assert.ok(css.includes('env(safe-area-inset-top'), 'safe-area-inset-top padding must be configured');
    assert.ok(css.includes('env(safe-area-inset-bottom'), 'safe-area-inset-bottom padding must be configured');
    assert.ok(html.includes('viewport-fit=cover'), 'viewport-fit=cover must be set for Android safe areas');
    assert.ok(html.includes('id="mobileBottomNav"'), 'Mobile bottom navigation bar must exist');
});

// -------------------------------------------------------------
// 5. Capacitor Android Setup & Mobile v1.0.0 Metadata
// -------------------------------------------------------------
console.log('\n[5] Capacitor Config & Mobile v1.0.0 Metadata');

it('package.json & capacitor.config.json match Mobile v1.0.0 Android specs', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const cap = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
    assert.strictEqual(pkg.version, '1.0.0');
    assert.strictEqual(cap.appId, 'com.sabirliugur.mathengineaz');
    assert.strictEqual(cap.appName, 'Math Engine AZ');
    assert.strictEqual(cap.webDir, 'www');
    assert.ok(fs.existsSync(path.join(ROOT, 'scripts/build-www.js')), 'scripts/build-www.js must exist');
});

it('Version metadata across index.html, i18n.js, README.md, CHANGELOG.md reflects Mobile v1.0.0 & Update Checker exists', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    assert.ok(html.includes('Mobile v1.0.0'), 'index.html should show Mobile v1.0.0');
    assert.ok(html.includes('id="checkUpdateBtn"') && appJs.includes('checkAndroidReleaseUpdate'), 'GitHub Release checker must be present');
    assert.ok(I18n.TRANSLATIONS.az.appVersionVal.includes('Mobile v1.0.0'));
    assert.ok(I18n.TRANSLATIONS.en.appVersionVal.includes('Mobile v1.0.0'));
    assert.ok(readme.includes('Mobile v1.0.0'));
    assert.ok(changelog.includes('Mobile v1.0.0'));
});

it('Capacitor android/ project is initialized with com.sabirliugur.mathengineaz and synced www assets', () => {
    const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
    const strings = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/values/strings.xml'), 'utf8');
    const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.ok(gradle.includes('applicationId "com.sabirliugur.mathengineaz"'));
    assert.ok(gradle.includes('versionName "1.0.0"'));
    assert.ok(strings.includes('<string name="app_name">Math Engine AZ</string>'));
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

    // Verify Labs GuideBot stays hidden by default after init
    assert.strictEqual(elementsById.guideBotContainer.classList.contains('hidden'), true, 'GuideBot must stay hidden by default');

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
});

console.log(`\n========================================`);
console.log(`Mobile v1.0.0 Summary: ${passed} / ${total} tests passed (${Math.round((passed / total) * 100)}%)`);
console.log(`========================================\n`);

if (passed !== total) {
    process.exit(1);
}
