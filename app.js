/* ============================================================
   ELMI KALKULYATOR — APP.JS (Mobile v1.9.7 — Capacitor Android Edition)
   Bütün riyazi hesablamalar lokal olaraq MathCore mühərriki ilə icra olunur.
   Heç bir eval() və ya new Function() istifadə olunmur.
   ============================================================ */

const APP_MOBILE_VERSION = '1.9.7';
const GITHUB_RELEASES_API = 'https://api.github.com/repos/SabirliUgur/Math-Engine-AZ-Mobile/releases/latest';
const GITHUB_RELEASES_LIST_API = 'https://api.github.com/repos/SabirliUgur/Math-Engine-AZ-Mobile/releases?per_page=30';
const GITHUB_API_HEADERS = {
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'Math-Engine-AZ-Mobile-Updater'
};
const UPDATE_CHECK_TIMEOUT_MS = 8000;
const GITHUB_RELEASES_URL = 'https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases';
const TRUSTED_OTA_APK_PREFIX = 'https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases/download/';
const TRUSTED_OTA_RELEASE_URL_PREFIX = 'https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases';

function isTrustedOtaApkUrl(url) {
    return typeof url === 'string' && url.startsWith(TRUSTED_OTA_APK_PREFIX);
}
if (typeof window !== 'undefined') {
    window.isTrustedOtaApkUrl = isTrustedOtaApkUrl;
}

let otaEnabled = true;
if (typeof window !== 'undefined') {
    window.isOtaEnabled = () => otaEnabled;
}

async function initDistributionInfo() {
    const capPlugins = window.Capacitor && window.Capacitor.Plugins;
    const apkUpdater = capPlugins && capPlugins.ApkUpdater;
    if (!apkUpdater || typeof apkUpdater.getDistributionInfo !== 'function') return;
    try {
        const info = await apkUpdater.getDistributionInfo();
        otaEnabled = !(info && info.otaEnabled === false);
    } catch (err) {
        otaEnabled = true;
    }
    applyDistributionUI();
}

function applyDistributionUI() {
    const card = document.getElementById('updateCheckCard');
    const statusEl = document.getElementById('updateCheckStatus');
    const badge = document.getElementById('playStoreBadge');

    if (otaEnabled) {
        if (card) card.classList.remove('hidden');
        if (badge) badge.classList.add('hidden');
        return;
    }

    if (card) card.classList.add('hidden');
    if (statusEl) {
        statusEl.classList.add('hidden');
        statusEl.textContent = '';
    }
    if (badge) badge.classList.remove('hidden');
}

function getActiveLang() {
    return (window.I18n && typeof I18n.getLanguage === 'function')
        ? I18n.getLanguage()
        : ((typeof localStorage !== 'undefined' && localStorage.getItem('math_engine_az_lang')) || 'az');
}

function getUiStrings() {
    if (typeof window !== 'undefined' && window.UIStrings) return window.UIStrings;
    if (typeof UIStrings !== 'undefined' && UIStrings) return UIStrings;
    return null;
}

/** Nine-language lookup with the lang -> en -> az -> key fallback chain. */
function ui(key, en, az, explicitLang) {
    const strings = getUiStrings();
    return strings && typeof strings.t === 'function'
        ? strings.t(key, en, explicitLang, az)
        : ((explicitLang || getActiveLang()) === 'az' ? az : en);
}


document.addEventListener('DOMContentLoaded', () => {
    if (window.GuideBot && typeof GuideBot.init === 'function') {
        GuideBot.init();
    }
    if (window.FormulaHub && typeof FormulaHub.init === 'function') {
        FormulaHub.init();
    }
    initSettings();
    initDistributionInfo();
    initSidebarDrawer();
    initTabs();
    initSubTabs();
    initCalculator();
    initCalcLongPressPopovers();
    initBackspaceHoldRepeat();
    initCalcDisplaySwipe();
    initCalcKeypadLayers();
    initCopyButton();
    initVisualCardZoom();
    initGraphFullscreen();
    initGraphCrosshair();
    initGeometry();
    initCalcFillHeight();
    initGraphingHub();
    initPercentage();
    initMatrix();
    initUnitConverter();
    initFactorization();
    initDiscoveryDots();
    loadHistory();
    initInputFocusTracking();
    initDomEventBindings();
    registerOfflineServiceWorker();

    updateCalcDisplay(false);
    const activeTabBtn = document.querySelector('.tab-btn.active');
    updateVisualCard(activeTabBtn ? activeTabBtn.dataset.tab : 'calculator');

    const statInput = document.getElementById('statData');
    if (statInput) {
        statInput.addEventListener('input', () => {
            updateStatisticsChart();
        });
    }

    window.addEventListener('resize', () => {
        const canvasContainer = document.getElementById('canvas-container');
        if (canvasContainer && !canvasContainer.classList.contains('hidden')) {
            plotFunction(undefined, true);
        }
    });
});

function registerOfflineServiceWorker() {
    const isNativeCapacitor = typeof window !== 'undefined' &&
        window.Capacitor &&
        typeof window.Capacitor.isNativePlatform === 'function' &&
        window.Capacitor.isNativePlatform();

    if (!isNativeCapacitor && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js', { scope: './' })
                .then((reg) => {
                    console.log('[SW] Service Worker qeydiyyatı uğurludur:', reg.scope);
                    reg.update();
                })
                .catch((err) => {
                    console.warn('[SW] Service Worker xətası:', err);
                });
        });

        let isRefreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!isRefreshing) {
                isRefreshing = true;
                window.location.reload();
            }
        });
    }
}

function initDomEventBindings() {
    const bindClick = (id, handler) => {
        const el = document.getElementById(id);
        if (el && typeof handler === 'function') {
            el.addEventListener('click', handler);
        }
    };

    bindClick('worksheetSelectToggleBtn', () => toggleWorksheetSelectMode());
    bindClick('clearHistoryBtn', () => clearHistory());
    bindClick('shareWorksheetBtn', () => shareHistoryWorksheet());
    bindClick('shareDualWorksheetBtn', () => shareDualHistoryWorksheet());
    bindClick('dualWorksheetEntryBtn', () => openDualWorksheetMode());
    bindClick('unitSwapBtn', () => swapUnitsUI());
    bindClick('unitConvertBtn', () => convertUnitsUI());
    bindClick('geoCalcBtn', () => calculateGeometry());
    bindClick('solverShareBtn', () => shareSolutionImage());
    bindClick('graphShareBtn', () => shareGraphImage());
    bindClick('checkUpdateBtn', () => checkAndroidReleaseUpdate());
    bindClick('resetDefaultsBtn', () => resetSettingsDefaults());
    bindClick('historyLabelBackdrop', () => closeHistoryLabelModal());
    bindClick('historyLabelCancelBtn', () => closeHistoryLabelModal());
    bindClick('historyLabelSaveBtn', () => saveHistoryLabelModal());

    const pctTypeEl = document.getElementById('pctType');
    if (pctTypeEl) pctTypeEl.addEventListener('change', () => updatePctInputs());

    document.querySelectorAll('input[name="seqType"]').forEach((radio) => {
        radio.addEventListener('change', () => updateSeqLabel());
    });

    const matrixSizeEl = document.getElementById('matrixSize');
    if (matrixSizeEl) matrixSizeEl.addEventListener('change', () => buildMatrixInputs());

    const matrixOpEl = document.getElementById('matrixOp');
    if (matrixOpEl) matrixOpEl.addEventListener('change', () => onMatrixOpChange());

    document.querySelectorAll('[data-geo-sym]').forEach((btn) => {
        btn.addEventListener('click', () => insertGeoSymbol(btn.dataset.geoSym));
    });

    document.querySelectorAll('[data-factor-sym]').forEach((btn) => {
        btn.addEventListener('click', () => insertFactorSymbol(btn.dataset.factorSym));
    });

    document.querySelectorAll('[data-graph-sym][data-graph-sub]').forEach((btn) => {
        btn.addEventListener('click', () => insertGraphingSymbol(btn.dataset.graphSub, btn.dataset.graphSym));
    });

    const actionHandlers = {
        solveQuadratic: () => solveQuadratic(),
        solveLinear2: () => solveLinear2(),
        solveLinear3: () => solveLinear3(),
        calcPercentage: () => calcPercentage(),
        calcSequence: () => calcSequence(),
        calcComplex: () => calcComplex(),
        solveInequalityUI: () => solveInequalityUI(),
        calcGeometricProg: () => calcGeometricProg(),
        solveFactorizationUI: () => solveFactorizationUI(),
        calcDerivative: () => calcDerivative(),
        calcIntegral: () => calcIntegral(),
        calcLimit: () => calcLimit(),
        plotFunction: () => plotFunction(),
        calcCoordinateMethod: () => calcCoordinateMethod(),
        calcPlaneVectors: () => calcPlaneVectors(),
        calcStatistics: () => calcStatistics(),
        calcPermutation: () => calcPermutation(),
        calcCombination: () => calcCombination(),
        calcMatrix: () => calcMatrix(),
        calcGcdLcm: () => calcGcdLcm(),
        calcFullPermutation: () => calcFullPermutation(),
        calcArrangement: () => calcArrangement(),
        calcFullCombination: () => calcFullCombination()
    };

    document.querySelectorAll('[data-action]').forEach((btn) => {
        const fn = actionHandlers[btn.dataset.action];
        if (fn) btn.addEventListener('click', fn);
    });
}

/* Track last focused input for Tarixçə / Ans injection */
let lastFocusedInput = null;
function initInputFocusTracking() {
    document.addEventListener('focusin', (e) => {
        if (e.target && e.target.matches('input[type="text"], input[type="number"]')) {
            lastFocusedInput = e.target;
        }
    });
}

/* ==========================================================
   1. SETTINGS HUB, AUTO THEME & BILINGUAL ENGINE
   ========================================================== */
let currentThemeSetting = 'auto'; // 'light' | 'dark' | 'auto'
let isHapticEnabled = true;
let isAmoledEnabled = false;
let currentPrecision = 10; // 2 | 4 | 6 | 10
let isThousandsEnabled = true;
let isSoundEnabled = false;
let clickAudioCtx = null;

function getLangDisplayName(lang) {
    const map = {
        az: 'Azərbaycan (AZ)',
        en: 'English (EN)',
        tr: 'Türkçe (TR)',
        ru: 'Русский (RU)',
        de: 'Deutsch (DE)',
        fr: 'Français (FR)',
        it: 'Italiano (IT)',
        pl: 'Polski (PL)',
        es: 'Español (ES)'
    };
    return map[lang] || 'Azərbaycan (AZ)';
}

function syncAmoledState() {
    const root = document.documentElement;
    const isDarkActive = !!(root && root.classList && typeof root.classList.contains === 'function' && root.classList.contains('dark'));
    if (isDarkActive && isAmoledEnabled) {
        if (root && typeof root.setAttribute === 'function') root.setAttribute('data-amoled', 'true');
    } else {
        if (root && typeof root.removeAttribute === 'function') root.removeAttribute('data-amoled');
    }
    try {
        const statusBar = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.StatusBar;
        if (statusBar && typeof statusBar.setBackgroundColor === 'function') {
            const bg = isDarkActive ? (isAmoledEnabled ? '#000000' : '#0B1220') : '#F4F6FB';
            const p = statusBar.setBackgroundColor({ color: bg });
            if (p && typeof p.catch === 'function') p.catch(() => {});
        }
    } catch (e) {}
}

function initSettings() {
    // 1. Initialize bilingual engine
    if (window.I18n && typeof I18n.init === 'function') {
        I18n.init();
    }

    // 2. Theme & AMOLED Setting
    const savedTheme = localStorage.getItem('math_engine_az_theme') || localStorage.getItem('calcTheme') || 'auto';
    currentThemeSetting = (savedTheme === 'light' || savedTheme === 'dark') ? savedTheme : 'auto';
    isAmoledEnabled = localStorage.getItem('math_engine_az_amoled') === '1';
    applyThemeSetting(currentThemeSetting);

    // Watch OS theme change when 'auto' is selected
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    if (darkQuery && typeof darkQuery.addEventListener === 'function') {
        darkQuery.addEventListener('change', e => {
            if (currentThemeSetting === 'auto') {
                applyTheme(e.matches);
            }
        });
    }

    // Theme Segmented Control
    const themeSegmented = document.getElementById('themeSegmented');
    if (themeSegmented) {
        themeSegmented.querySelectorAll('.seg-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.themeVal === currentThemeSetting);
            btn.addEventListener('click', () => {
                const val = btn.dataset.themeVal;
                currentThemeSetting = val;
                localStorage.setItem('math_engine_az_theme', val);
                themeSegmented.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
                applyThemeSetting(val);
            });
        });
    }

    const amoledToggle = document.getElementById('amoledToggle');
    if (amoledToggle) {
        amoledToggle.checked = isAmoledEnabled;
        amoledToggle.addEventListener('change', () => {
            isAmoledEnabled = amoledToggle.checked;
            localStorage.setItem('math_engine_az_amoled', isAmoledEnabled ? '1' : '0');
            syncAmoledState();
        });
    }

    // 2B. Calculation Settings (Angle Unit, Decimal Precision, Thousands Separator)
    const savedAngle = (localStorage.getItem('math_engine_az_angle') || 'DEG').toUpperCase();
    const initialAngle = (savedAngle === 'RAD' || savedAngle === 'GRAD') ? savedAngle : 'DEG';
    if (typeof window.setAngleMode === 'function') {
        window.setAngleMode(initialAngle, false);
    } else if (typeof calcState !== 'undefined') {
        calcState.angleMode = initialAngle;
        const ab = document.getElementById('angleModeBtn');
        if (ab) ab.textContent = initialAngle;
    }
    const angleSegmented = document.getElementById('angleSegmented');
    if (angleSegmented) {
        angleSegmented.querySelectorAll('[data-angle-val]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.angleVal === initialAngle);
            btn.addEventListener('click', () => {
                const mode = btn.dataset.angleVal;
                if (typeof window.setAngleMode === 'function') {
                    window.setAngleMode(mode, false);
                }
            });
        });
    }

    const savedPrecision = parseInt(localStorage.getItem('math_engine_az_precision') || '10', 10);
    currentPrecision = [2, 4, 6, 10].includes(savedPrecision) ? savedPrecision : 10;
    const precisionSegmented = document.getElementById('precisionSegmented');
    if (precisionSegmented) {
        precisionSegmented.querySelectorAll('[data-precision-val]').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.precisionVal, 10) === currentPrecision);
            btn.addEventListener('click', () => {
                const val = parseInt(btn.dataset.precisionVal, 10);
                if (![2, 4, 6, 10].includes(val)) return;
                currentPrecision = val;
                localStorage.setItem('math_engine_az_precision', String(val));
                precisionSegmented.querySelectorAll('[data-precision-val]').forEach(b => b.classList.toggle('active', b === btn));
                if (typeof calcState !== 'undefined' && calcState.justCalculated && calcState.expression.trim() && typeof evaluateCalc === 'function') {
                    evaluateCalc();
                }
            });
        });
    }

    const savedThousands = localStorage.getItem('math_engine_az_thousands');
    isThousandsEnabled = savedThousands !== '0' && savedThousands !== 'false';
    if (window.VisualMathEditor && typeof VisualMathEditor.setThousandsSeparator === 'function') {
        VisualMathEditor.setThousandsSeparator(isThousandsEnabled);
    }
    const thousandsToggle = document.getElementById('thousandsToggle');
    if (thousandsToggle) {
        thousandsToggle.checked = isThousandsEnabled;
        thousandsToggle.addEventListener('change', () => {
            isThousandsEnabled = thousandsToggle.checked;
            localStorage.setItem('math_engine_az_thousands', isThousandsEnabled ? '1' : '0');
            if (window.VisualMathEditor && typeof VisualMathEditor.setThousandsSeparator === 'function') {
                VisualMathEditor.setThousandsSeparator(isThousandsEnabled);
            }
            if (typeof updateCalcDisplay === 'function') {
                updateCalcDisplay(lastCalcIsError);
            }
        });
    }

    // 3. Language Selector & Dedicated Sub-View (9 languages)
    const settingsMainView = document.getElementById('settingsMainView');
    const settingsLangView = document.getElementById('settingsLangView');
    const openLangViewBtn = document.getElementById('openLangViewBtn');
    const langBackBtn = document.getElementById('langBackBtn');
    const currentLangSummary = document.getElementById('currentLangSummary');

    if (openLangViewBtn && settingsMainView && settingsLangView) {
        openLangViewBtn.addEventListener('click', () => {
            settingsMainView.classList.add('hidden');
            settingsLangView.classList.remove('hidden');
            lockScrollTop();
        });
    }
    if (langBackBtn && settingsMainView && settingsLangView) {
        langBackBtn.addEventListener('click', () => {
            settingsLangView.classList.add('hidden');
            settingsMainView.classList.remove('hidden');
            lockScrollTop();
        });
    }

    const langGrid = document.getElementById('langSelectorGrid');
    if (langGrid) {
        const curLang = window.I18n ? I18n.getLanguage() : 'az';
        if (currentLangSummary) currentLangSummary.textContent = getLangDisplayName(curLang);
        const langButtons = langGrid.querySelectorAll('[data-lang]');
        const syncLangButtons = (lang) => {
            langButtons.forEach(b => {
                const isActive = b.dataset.lang === lang;
                b.classList.toggle('active', isActive);
                b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                b.setAttribute('aria-checked', isActive ? 'true' : 'false');
            });
            if (currentLangSummary) currentLangSummary.textContent = getLangDisplayName(lang);
        };
        syncLangButtons(curLang);
        langButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const lang = btn.dataset.lang;
                if (!lang) return;
                localStorage.setItem('math_engine_az_lang', lang);
                if (window.I18n) {
                    I18n.setLanguage(lang);
                }
                if (window.MathCore && typeof MathCore.setLanguage === 'function') {
                    MathCore.setLanguage(lang);
                }
                syncLangButtons(lang);
                refreshLocalizedUI();
            });
        });
    }

    // 4. Haptic Feedback & Key Sound Settings
    const savedHaptic = localStorage.getItem('math_engine_az_haptic');
    isHapticEnabled = savedHaptic !== '0';
    const hapticToggle = document.getElementById('hapticToggle');
    if (hapticToggle) {
        hapticToggle.checked = isHapticEnabled;
        hapticToggle.addEventListener('change', () => {
            isHapticEnabled = hapticToggle.checked;
            localStorage.setItem('math_engine_az_haptic', isHapticEnabled ? '1' : '0');
        });
    }

    isSoundEnabled = localStorage.getItem('math_engine_az_sound') === '1';
    const soundToggle = document.getElementById('soundToggle');
    if (soundToggle) {
        soundToggle.checked = isSoundEnabled;
        soundToggle.addEventListener('change', () => {
            isSoundEnabled = soundToggle.checked;
            localStorage.setItem('math_engine_az_sound', isSoundEnabled ? '1' : '0');
            if (isSoundEnabled) triggerKeypadSound();
        });
    }

    // Expandable Advanced Features Accordion
    const labsToggleBtn = document.getElementById('labsToggleBtn');
    const labsPanelBody = document.getElementById('labsPanelBody');
    if (labsToggleBtn && labsPanelBody) {
        labsToggleBtn.addEventListener('click', () => {
            const expanded = labsToggleBtn.getAttribute('aria-expanded') === 'true';
            labsToggleBtn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
            labsPanelBody.classList.toggle('hidden', expanded);
        });
    }

    // 5. GuideBot is Always Enabled across the app in v1.7.0
    const guideContainer = document.getElementById('guideBotContainer');
    if (guideContainer) guideContainer.classList.remove('hidden');
    if (window.GuideBot && typeof GuideBot.setEnabled === 'function') {
        GuideBot.setEnabled(true);
    }
}

function applyThemeSetting(setting) {
    if (setting === 'auto') {
        const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        applyTheme(isDark);
    } else {
        applyTheme(setting === 'dark');
    }
}

let lastAppliedThemeDark = null;
function applyTheme(isDark) {
    isDark = !!isDark;
    try {
        if (document.documentElement && document.documentElement.style) {
            document.documentElement.style.backgroundColor = '';
        }
    } catch (e) {}
    if (lastAppliedThemeDark === isDark) {
        syncAmoledState();
        return;
    }
    lastAppliedThemeDark = isDark;
    if (isDark) {
        document.documentElement.classList.add('dark');
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark', 'dark-theme');
    } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark', 'dark-theme');
        document.body.classList.add('light-theme');
    }

    // Sync native Android StatusBar icon contrast & background
    try {
        const statusBar = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.StatusBar;
        if (statusBar && typeof statusBar.setStyle === 'function') {
            const p1 = statusBar.setStyle({ style: isDark ? 'DARK' : 'LIGHT' });
            if (p1 && typeof p1.catch === 'function') p1.catch(() => {});
        }
    } catch (e) {}
    syncAmoledState();
}

const CALC_KEYPAD_HAPTIC_MS = 12;
const CALC_KEYPAD_SELECTION_MS = 10;
let appToastTimer = null;

function showWebToast(message) {
    if (typeof document === 'undefined' || !document.body) return;
    let el = document.getElementById('appToast');
    if (!el && typeof document.createElement === 'function') {
        el = document.createElement('div');
        el.id = 'appToast';
        el.className = 'app-toast';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
    }
    if (!el) return;
    el.textContent = String(message || '');
    if (el.classList && typeof el.classList.add === 'function') {
        el.classList.add('is-visible');
    }
    if (appToastTimer) clearTimeout(appToastTimer);
    appToastTimer = setTimeout(() => {
        if (el.classList && typeof el.classList.remove === 'function') {
            el.classList.remove('is-visible');
        }
    }, 2200);
}

function showAppToast(message) {
    const msg = String(message || '').trim();
    if (!msg) return;
    try {
        const apkUpdater = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ApkUpdater;
        if (apkUpdater && typeof apkUpdater.showSystemToast === 'function') {
            const p = apkUpdater.showSystemToast({ message: msg });
            if (p && typeof p.catch === 'function') {
                p.catch(() => showWebToast(msg));
            }
            return;
        }
    } catch (e) {}
    showWebToast(msg);
}
if (typeof window !== 'undefined') window.showAppToast = showAppToast;

function showInvalidFormatToast() {
    const msg = window.I18n
        ? I18n.t('errInvalidFormat', ui('u159', 'Invalid format used', 'Yanlış format istifadə edildi', (typeof lang !== 'undefined' ? lang : undefined)))
        : (ui('u159', 'Invalid format used', 'Yanlış format istifadə edildi', (typeof lang !== 'undefined' ? lang : undefined)));
    showAppToast(msg);
}

function triggerKeypadSound() {
    if (!isSoundEnabled) return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!clickAudioCtx) {
            clickAudioCtx = new AudioCtx();
        }
        if (clickAudioCtx.state === 'suspended' && typeof clickAudioCtx.resume === 'function') {
            clickAudioCtx.resume().catch(() => {});
        }
        const now = clickAudioCtx.currentTime;
        const osc = clickAudioCtx.createOscillator();
        const gain = clickAudioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.008);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.008);
        osc.connect(gain);
        gain.connect(clickAudioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.009);
    } catch (e) {}
}

function triggerKeypadHaptic() {
    triggerKeypadSound();
    if (!isHapticEnabled) return;
    try {
        const apkUpdater = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ApkUpdater;
        if (apkUpdater && typeof apkUpdater.microTick === 'function') {
            const p = apkUpdater.microTick();
            if (p && typeof p.catch === 'function') p.catch(() => {});
            return;
        }
        const hapticsPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
        if (hapticsPlugin && typeof hapticsPlugin.impact === 'function') {
            const p = hapticsPlugin.impact({ style: 'LIGHT' });
            if (p && typeof p.catch === 'function') p.catch(() => {});
            return;
        }
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(CALC_KEYPAD_HAPTIC_MS);
        }
    } catch (e) {}
}

function triggerHaptic() {
    triggerKeypadHaptic();
}
if (typeof window !== 'undefined') window.triggerHaptic = triggerHaptic;

function triggerHapticSelection() {
    if (!isHapticEnabled) return;
    try {
        const apkUpdater = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ApkUpdater;
        if (apkUpdater && typeof apkUpdater.microTick === 'function') {
            const p = apkUpdater.microTick();
            if (p && typeof p.catch === 'function') p.catch(() => {});
            return;
        }
        const hapticsPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
        if (hapticsPlugin && typeof hapticsPlugin.selectionChanged === 'function') {
            const p = hapticsPlugin.selectionChanged();
            if (p && typeof p.catch === 'function') p.catch(() => {});
            return;
        }
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(CALC_KEYPAD_SELECTION_MS);
        }
    } catch (e) {}
}

/* ==========================================================
   2. MOBILE SIDEBAR DRAWER
   ========================================================== */
/* v1.9.7: Lock viewport/scroll containers at the top (Enter + language sub-view) */
/* Keeps the calculator panel the exact same height with or without the solver card (no jump on Enter). */
function initCalcFillHeight() {
    const mw = document.querySelector('.main-workspace');
    const bar = document.getElementById('workspaceTopBar');
    if (!mw) return;
    const update = () => {
        const cs = getComputedStyle(mw);
        const barCs = bar ? getComputedStyle(bar) : null;
        const barH = bar && barCs.display !== 'none'
            ? bar.offsetHeight + (parseFloat(barCs.marginBottom) || 0) : 0;
        const h = mw.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0) - barH;
        if (h > 200) document.documentElement.style.setProperty('--calc-fill-h', Math.round(h) + 'px');
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    if (window.ResizeObserver) {
        const ro = new ResizeObserver(update);
        ro.observe(mw);
        if (bar) ro.observe(bar);
    }
}

function lockScrollTop() {
    const reset = () => {
        try { window.scrollTo(0, 0); } catch (_) { /* noop */ }
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
        ['sec-settings', 'settingsMainView', 'settingsLangView', 'sec-calculator'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.scrollTop = 0;
        });
        const mainEl = document.querySelector('main.split-workspace-grid');
        if (mainEl) mainEl.scrollTop = 0;
        document.querySelectorAll('.main-workspace').forEach((ws) => {
            ws.classList.add('is-scroll-locking');
            ws.scrollTop = 0;
            setTimeout(() => ws.classList.remove('is-scroll-locking'), 120);
        });
        const active = document.activeElement;
        if (active && active.closest && active.closest('#langSelectorGrid') && typeof active.blur === 'function') active.blur();
    };
    reset();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(reset);
    setTimeout(reset, 60);
}

function bindDrawerButtonIsolation(rootEl) {
    if (!rootEl) return;
    const stopOnly = (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    };
    if (!rootEl.__drawerRootIsolated) {
        rootEl.__drawerRootIsolated = true;
        ['pointerdown', 'touchstart', 'click'].forEach((evt) => {
            rootEl.addEventListener(evt, stopOnly);
        });
    }
    if (typeof rootEl.querySelectorAll === 'function') {
        rootEl.querySelectorAll('button, [role="button"], select, .history-item-btn').forEach((btn) => {
            if (btn.__drawerBtnIsolated) return;
            if (btn.closest && btn.closest('#historyList')) return; // v1.9.7: history cards rely on #historyList delegation
            btn.__drawerBtnIsolated = true;
            ['pointerdown', 'touchstart', 'click'].forEach((evt) => {
                btn.addEventListener(evt, stopOnly);
            });
        });
    }
}

function initSidebarDrawer() {
    const sidebar = document.getElementById('appSidebar');
    const toggleBtn = document.getElementById('sidebarToggle');
    const backdrop = document.getElementById('sidebarBackdrop');

    if (!sidebar || !toggleBtn || !backdrop) return;

    toggleBtn.addEventListener('click', (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        sidebar.classList.toggle('open');
        backdrop.classList.toggle('open');
    });

    bindDrawerButtonIsolation(sidebar);
    backdrop.addEventListener('click', closeMobileSidebar);
}

function closeMobileSidebar() {
    const sidebar = document.getElementById('appSidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    if (sidebar) sidebar.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
}

/* ==========================================================
   3. TABS & VISUAL CARD INTEGRATION
   ========================================================== */
function isGraphingHubActive() {
    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (activeTab === 'graphing') return true;
    if (activeTab === 'analysis') {
        const sub = document.querySelector('#sec-analysis .sub-tab.active')?.dataset.subtab;
        return sub === 'functions';
    }
    return false;
}

function isUnitConverterActive() {
    const convPanel = document.getElementById('sec-converter');
    const calcSec = document.getElementById('sec-calculator');
    return Boolean(convPanel && !convPanel.classList.contains('hidden') && calcSec && calcSec.classList.contains('active'));
}

function setCalcConverterView(showConverter) {
    const mainPanel = document.getElementById('calcMainPanel');
    const convPanel = document.getElementById('sec-converter');
    const convBtn = document.getElementById('calcConverterToggleBtn');
    const splitGrid = document.querySelector('.split-workspace-grid');
    const rightCard = document.getElementById('rightWorkspaceCard');
    const show = Boolean(showConverter);

    if (mainPanel) mainPanel.classList.toggle('hidden', show);
    if (convPanel) convPanel.classList.toggle('hidden', !show);
    if (convBtn) {
        convBtn.classList.toggle('active', show);
        convBtn.setAttribute('aria-pressed', show ? 'true' : 'false');
    }

    if (show) {
        if (window.DiscoveryDots) window.DiscoveryDots.markSeen('converter');
        if (splitGrid) splitGrid.classList.remove('is-calc-full');
        if (rightCard) rightCard.classList.remove('hidden');
        updateVisualCard('converter');
    } else {
        updateVisualCard('calculator');
    }
}
window.setCalcConverterView = setCalcConverterView;

function resolveTabAlias(tabId, subtabId) {
    if (tabId === 'graphing') {
        return { tabId: 'analysis', subtabId: subtabId || 'functions', converter: false };
    }
    if (tabId === 'formulas') {
        return { tabId: 'algebra', subtabId: 'formulas', converter: false };
    }
    if (tabId === 'converter') {
        return { tabId: 'calculator', subtabId: null, converter: true };
    }
    return { tabId, subtabId: subtabId || null, converter: false };
}

function activateTab(rawTabId) {
    if (!rawTabId) return;
    const alias = resolveTabAlias(rawTabId, null);
    const tabId = alias.tabId;

    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId || b.dataset.tab === rawTabId));
    document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active', 'is-tab-entering'));
    const target = document.getElementById('sec-' + tabId);
    if (target) {
        // Trigger clean keyframe re-entry transition
        void target.offsetWidth;
        target.classList.add('active', 'is-tab-entering');
    }
    if (typeof closeCalcKeyPopover === 'function') closeCalcKeyPopover();
    const graphOptPop = document.getElementById('graphOptionsPopover');
    const graphOptBtn = document.getElementById('graphOptionsToggleBtn');
    if (graphOptPop) graphOptPop.classList.add('hidden');
    if (graphOptBtn) graphOptBtn.setAttribute('aria-expanded', 'false');

    const isSubpage = tabId !== 'calculator';
    document.body.classList.toggle('is-subpage', isSubpage);
    const mainWs = document.querySelector('.main-workspace');
    if (mainWs) mainWs.classList.toggle('is-subpage', isSubpage);
    const subTitleEl = document.getElementById('mobileSubpageTitle');
    if (subTitleEl) {
        if (isSubpage) {
            const activeBtn = document.querySelector(`.tab-btn[data-tab="${rawTabId}"]`) || document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
            const labelSpan = activeBtn ? (activeBtn.querySelector('span[data-i18n]') || activeBtn.querySelector('span:last-child')) : null;
            subTitleEl.textContent = labelSpan ? labelSpan.textContent.trim() : '';
        } else {
            subTitleEl.textContent = '';
        }
    }

    const splitGrid = document.querySelector('.split-workspace-grid');
    const rightCard = document.getElementById('rightWorkspaceCard');
    if (tabId !== 'calculator') {
        if (splitGrid) splitGrid.classList.remove('is-calc-full');
        if (rightCard) rightCard.classList.remove('hidden');
    }

    if (tabId === 'calculator') {
        setCalcConverterView(alias.converter);
        closeMobileSidebar();
        return;
    }

    if (alias.subtabId && target) {
        const aliasSubBtn = target.querySelector(`.sub-tab[data-subtab="${alias.subtabId}"]`);
        if (aliasSubBtn && !aliasSubBtn.classList.contains('active')) {
            aliasSubBtn.click();
            closeMobileSidebar();
            return;
        }
    }

    const activeSub = target?.querySelector('.sub-tab.active')?.dataset.subtab;
    if (tabId === 'algebra' && activeSub === 'formulas') {
        if (splitGrid) splitGrid.classList.add('is-calc-full');
        if (rightCard) rightCard.classList.add('hidden');
        if (window.FormulaHub && typeof FormulaHub.render === 'function') {
            FormulaHub.render();
        }
    }
    if (tabId === 'algebra' && activeSub === 'factorization' && window.DiscoveryDots) {
        window.DiscoveryDots.markSeen('factorization');
    }
    updateVisualCard(tabId, activeSub);
    const canvasContainerEl = document.getElementById('canvas-container');
    if (canvasContainerEl && canvasContainerEl.classList.contains('hidden') && typeof setGraphFullscreen === 'function') {
        setGraphFullscreen(false);
    }
    closeMobileSidebar();
}
window.activateTab = activateTab;

function initTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            activateTab(btn.dataset.tab);
        });
    });
}

function navigateToModule(rawTabId, rawSubtabId) {
    const alias = resolveTabAlias(rawTabId, rawSubtabId);
    activateTab(alias.converter ? 'converter' : alias.tabId);
    if (alias.subtabId) {
        const sec = document.getElementById(`sec-${alias.tabId}`);
        const subBtn = sec ? sec.querySelector(`.sub-tab[data-subtab="${alias.subtabId}"]`) : null;
        if (subBtn) subBtn.click();
    }
}
window.navigateToModule = navigateToModule;

function initSubTabs() {
    document.querySelectorAll('.sub-tabs').forEach(container => {
        container.querySelectorAll('.sub-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                const parent = btn.closest('.tab-section');
                parent.querySelectorAll('.sub-tab').forEach(b => b.classList.remove('active'));
                parent.querySelectorAll('.sub-content').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                const targetSub = parent.querySelector('#sub-' + btn.dataset.subtab);
                if (targetSub) {
                    void targetSub.offsetWidth;
                    targetSub.classList.add('active');
                }

                if (btn.dataset.discovery && window.DiscoveryDots) {
                    window.DiscoveryDots.markSeen(btn.dataset.discovery);
                }

                const splitGrid = document.querySelector('.split-workspace-grid');
                const rightCard = document.getElementById('rightWorkspaceCard');
                if (parent.id === 'sec-algebra' && btn.dataset.subtab === 'formulas') {
                    if (splitGrid) splitGrid.classList.add('is-calc-full');
                    if (rightCard) rightCard.classList.add('hidden');
                    if (window.FormulaHub && typeof FormulaHub.render === 'function') {
                        FormulaHub.render();
                    }
                    return;
                } else if (parent.id !== 'sec-calculator') {
                    if (splitGrid) splitGrid.classList.remove('is-calc-full');
                    if (rightCard) rightCard.classList.remove('hidden');
                }

                if (parent.id === 'sec-analysis') {
                    updateVisualCard('analysis', btn.dataset.subtab);
                } else if (parent.id === 'sec-algebra') {
                    updateVisualCard('algebra', btn.dataset.subtab);
                }
            });
        });
    });
}

function tryEvaluateCalcPreview(expr) {
    if (!expr || !String(expr).trim()) return '';
    const lang = getActiveLang();
    const kind = (window.MathCore && typeof MathCore.detectExpressionKind === 'function')
        ? MathCore.detectExpressionKind(expr)
        : 'numeric';

    if (kind === 'symbolic' && window.MathCore && typeof MathCore.simplifySymbolic === 'function') {
        try {
            const sim = MathCore.simplifySymbolic(expr, { angleMode: calcState.angleMode, lang });
            if (sim && sim.ok) {
                if (sim.isConstant && sim.finalResult !== undefined) {
                    return String(sim.finalResult);
                }
                if (!sim.hasVariables && sim.constValue !== undefined && isFinite(sim.constValue)) {
                    return formatNumber(sim.constValue);
                }
                if (Array.isArray(sim.appliedRules) && sim.appliedRules.length > 0 && sim.finalResult) {
                    return String(sim.finalResult);
                }
            }
        } catch {}
        return '';
    }
    if (kind === 'equation') return '';

    const preview = evalMathExpr(expr);
    if (preview !== null && isFinite(preview)) {
        return formatNumber(preview);
    }
    return '';
}

function refreshLocalizedUI() {
    // 1. Refresh calculator display & solver
    if (calcState && calcState.expression) {
        if (calcState.justCalculated) {
            try {
                const kind = (window.MathCore && typeof MathCore.detectExpressionKind === 'function')
                    ? MathCore.detectExpressionKind(calcState.expression)
                    : 'numeric';
                if ((kind === 'equation' || kind === 'symbolic') && window.StepSolver && typeof StepSolver.solve === 'function') {
                    const solved = StepSolver.solve(calcState.expression, calcState.angleMode);
                    if (solved && !solved.error) {
                        calcState.result = solved.finalResult || calcState.result;
                        updateCalcDisplay(false);
                    }
                } else {
                    const preview = evalMathExpr(calcState.expression);
                    if (preview !== null && isFinite(preview)) {
                        calcState.result = formatNumber(preview);
                        updateCalcDisplay(false);
                    }
                }
            } catch (err) {
                const errMsg = (err && err.message) || (window.I18n ? I18n.t('errorGeneric', 'Error') : 'Error');
                calcState.justCalculated = false;
                calcState.result = '';
                updateCalcDisplay(false);
                showAppToast(errMsg);
            }
        } else {
            calcState.result = '';
            updateCalcDisplay(false);
        }
        updateSolverOrGraph(calcState.expression);
    } else {
        updateCalcDisplay(false);
    }

    // 2. Refresh history list & section badges
    renderHistory();
    const curTabId = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (curTabId && curTabId !== 'calculator') {
        const subTitleEl = document.getElementById('mobileSubpageTitle');
        if (subTitleEl) {
            const activeBtn = document.querySelector(`.tab-btn[data-tab="${curTabId}"]`);
            const labelSpan = activeBtn ? (activeBtn.querySelector('span[data-i18n]') || activeBtn.querySelector('span:last-child')) : null;
            subTitleEl.textContent = labelSpan ? labelSpan.textContent.trim() : '';
        }
    }
    if (typeof updateWorksheetToolbarUI === 'function') {
        updateWorksheetToolbarUI();
    }
    if (window.FormulaHub && typeof FormulaHub.render === 'function') {
        FormulaHub.render();
    }

    // 3. Refresh Geometry dynamic inputs/modes while preserving entered values
    if (currentShape && shapes[currentShape]) {
        const prevVals = {};
        document.querySelectorAll('#shapeInputs input').forEach(inp => {
            prevVals[inp.id] = inp.value;
        });
        const modeSelect = document.getElementById('inputModeSelect');
        const prevMode = modeSelect ? modeSelect.value : currentMode;
        onShapeSelect(true);
        if (prevMode && document.getElementById('inputModeSelect')) {
            document.getElementById('inputModeSelect').value = prevMode;
            currentMode = prevMode;
            renderShapeInputs();
        }
        Object.keys(prevVals).forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = prevVals[id];
        });
        const geoRes = document.getElementById('geoResults');
        if (geoRes && geoRes.innerHTML.trim() !== '') {
            calculateGeometry();
        } else {
            updateGeometryDiagram();
        }
    }

    // 4. Refresh Percentage dynamic labels while preserving values
    const pctVal = document.getElementById('pctVal')?.value;
    const pctPct = document.getElementById('pctPct')?.value;
    const pctPart = document.getElementById('pctPart')?.value;
    const pctWhole = document.getElementById('pctWhole')?.value;
    updatePctInputs();
    if (pctVal !== undefined && document.getElementById('pctVal')) document.getElementById('pctVal').value = pctVal;
    if (pctPct !== undefined && document.getElementById('pctPct')) document.getElementById('pctPct').value = pctPct;
    if (pctPart !== undefined && document.getElementById('pctPart')) document.getElementById('pctPart').value = pctPart;
    if (pctWhole !== undefined && document.getElementById('pctWhole')) document.getElementById('pctWhole').value = pctWhole;

    // 5. Refresh Graphing Hub & Coordinate/Vector dynamic UI
    if (typeof renderGraphFunctionRows === 'function') {
        renderGraphFunctionRows();
    }
    const coordResEl = document.getElementById('coordResult');
    if (coordResEl && coordResEl.innerHTML.trim() !== '') {
        calcCoordinateMethod(true);
    }
    const vecResEl = document.getElementById('vectorResult');
    if (vecResEl && vecResEl.innerHTML.trim() !== '') {
        calcPlaneVectors(true);
    }

    // 5B. Refresh Unit Converter & Factorization localized labels/results
    if (typeof refreshUnitConverterLocalization === 'function') {
        refreshUnitConverterLocalization();
    }
    const factorResEl = document.getElementById('factorResult');
    if (factorResEl && factorResEl.innerHTML.trim() !== '' && typeof solveFactorizationUI === 'function') {
        solveFactorizationUI(undefined, true);
    }

    // 6. Refresh Right Visualization Card header & content for the active tab
    const activeTabBtn = document.querySelector('.tab-btn.active');
    const activeTab = activeTabBtn ? activeTabBtn.dataset.tab : 'calculator';
    const activeSec = document.getElementById('sec-' + activeTab);
    const activeSub = activeSec?.querySelector('.sub-tab.active')?.dataset.subtab;
    updateVisualCard(activeTab, activeSub);
}

function updateVisualCard(tabId, subtabId) {
    const visualTitle = document.getElementById('visual-title');
    const visualSubtitle = document.getElementById('visual-subtitle');
    const gridContainer = document.getElementById('visual-grid-container');
    const canvasContainer = document.getElementById('canvas-container');
    const solverContainer = document.getElementById('solver-container');
    const geoContainer = document.getElementById('geometry-diagram-container');
    const statsContainer = document.getElementById('stats-chart-container');
    const algebraContainer = document.getElementById('algebra-chart-container');
    const settingsContainer = document.getElementById('settings-info-container');
    const zoomControls = document.getElementById('graphZoomControls');
    const solverShareBtn = document.getElementById('solverShareBtn');
    if (solverShareBtn) solverShareBtn.classList.add('hidden');

    if (!visualTitle) return;

    // Hide all subpanels by default
    [gridContainer, canvasContainer, solverContainer, geoContainer, statsContainer, algebraContainer, settingsContainer].forEach(el => {
        if (el) el.classList.add('hidden');
    });

    if (tabId === 'calculator') {
        updateSolverOrGraph(calcState.expression);
        return;
    }

    if (tabId === 'analysis') {
        const sub = subtabId || document.querySelector('#sec-analysis .sub-tab.active')?.dataset.subtab || 'derivative';
        if (sub === 'coordinate') {
            visualTitle.textContent = window.I18n ? I18n.t('geoCoordinate', 'Koordinatlar Metodu') : 'Koordinatlar Metodu';
            visualSubtitle.textContent = window.I18n ? I18n.t('graphCoordSubtitle', '2D Koordinat Müstəvisi') : '2D Koordinat Müstəvisi';
            if (geoContainer) geoContainer.classList.remove('hidden');
            if (zoomControls) zoomControls.style.display = 'none';
            updateCoordinateDiagram();
        } else if (sub === 'vector') {
            visualTitle.textContent = window.I18n ? I18n.t('geoVector', 'Müstəvi Vektorları') : 'Müstəvi Vektorları';
            visualSubtitle.textContent = window.I18n ? I18n.t('graphVectorSubtitle', '2D Vektor Diaqramı') : '2D Vektor Diaqramı';
            if (geoContainer) geoContainer.classList.remove('hidden');
            if (zoomControls) zoomControls.style.display = 'none';
            updateVectorDiagram();
        } else if (sub === 'functions') {
            visualTitle.textContent = window.I18n ? I18n.t('secGraphingTitle', 'Qrafik Mühərriki') : 'Qrafik Mühərriki';
            visualSubtitle.textContent = window.I18n ? I18n.t('visualGraphSubtitle', '2D İnteraktiv Qrafik Müstəvisi') : '2D İnteraktiv Qrafik Müstəvisi';
            if (canvasContainer) canvasContainer.classList.remove('hidden');
            if (zoomControls) zoomControls.style.display = 'flex';
            plotGraphingHub(true);
        } else {
            visualTitle.textContent = window.I18n ? I18n.t('secAnalysisTitle', 'Riyazi Analiz') : 'Riyazi Analiz';
            visualSubtitle.textContent = window.I18n ? I18n.t('visualGraphSubtitle', '2D İnteraktiv Qrafik Müstəvisi') : '2D İnteraktiv Qrafik Müstəvisi';
            if (canvasContainer) canvasContainer.classList.remove('hidden');
            if (zoomControls) zoomControls.style.display = 'flex';
            if (solverShareBtn) solverShareBtn.classList.add('hidden');
            const limitExpr = document.getElementById('limitFunc')?.value.trim();
            const derivExpr = document.getElementById('derivFunc')?.value.trim();
            const intExpr = document.getElementById('intFunc')?.value.trim();
            const targetExpr = sub === 'limit' ? (limitExpr || '(x^2 - 4)/(x - 2)')
                : (sub === 'integral' ? (intExpr || 'x^2') : (derivExpr || 'x^2 + 3*x + 1'));
            plotFunction(targetExpr, true);
        }
    } else if (tabId === 'geometry') {
        visualTitle.textContent = window.I18n ? I18n.t('geoDiagramTitle', 'Vizual görünüş') : 'Vizual görünüş';
        visualSubtitle.textContent = window.I18n ? I18n.t('geoDiagramSubtitle', 'Dinamik ölçülər və bucaqlar') : 'Dinamik ölçülər və bucaqlar';
        if (geoContainer) geoContainer.classList.remove('hidden');
        if (zoomControls) zoomControls.style.display = 'none';
        updateGeometryDiagram();
    } else if (tabId === 'statistics') {
        visualTitle.textContent = window.I18n ? I18n.t('statsChartTitle', 'Statistik Paylanma Qrafiki') : 'Statistik Paylanma Qrafiki';
        visualSubtitle.textContent = window.I18n ? I18n.t('statsChartSubtitle', 'Verilənlər sütunları və Ədədi Orta (x̄)') : 'Verilənlər sütunları və Ədədi Orta (x̄)';
        if (statsContainer) statsContainer.classList.remove('hidden');
        if (zoomControls) zoomControls.style.display = 'none';
        updateStatisticsChart();
    } else if (tabId === 'converter') {
        visualTitle.textContent = window.I18n ? I18n.t('secUnitsTitle', 'Elmi Vahid Çeviricisi') : 'Elmi Vahid Çeviricisi';
        visualSubtitle.textContent = window.I18n ? I18n.t('solverSubtitle', 'Addım-addım riyazi izahat') : 'Addım-addım riyazi izahat';
        if (solverContainer) solverContainer.classList.remove('hidden');
        if (zoomControls) zoomControls.style.display = 'none';
        if (lastUnitConversionSolveData && !lastUnitConversionSolveData.empty && !lastUnitConversionSolveData.error) {
            renderSolutionSteps(lastUnitConversionSolveData);
            if (solverShareBtn) solverShareBtn.classList.remove('hidden');
        } else {
            renderSolutionSteps({ empty: true });
        }
    } else if (tabId === 'settings') {
        visualTitle.textContent = window.I18n ? I18n.t('sysInfoTitle', 'Sistem Məlumatı') : 'Sistem Məlumatı';
        visualSubtitle.textContent = window.I18n ? I18n.t('sysInfoSubtitle', 'Android mobil mühərriki və cihaz konfiqurasiyası') : 'Android mobil mühərriki və cihaz konfiqurasiyası';
        if (settingsContainer) settingsContainer.classList.remove('hidden');
        if (zoomControls) zoomControls.style.display = 'none';
    } else {
        // Algebra
        if (zoomControls) zoomControls.style.display = 'none';
        if (subtabId === 'factorization') {
            visualTitle.textContent = window.I18n ? I18n.t('algFactorTitle', 'Çoxhədlilərin Vuruqlara Ayrılması') : 'Çoxhədlilərin Vuruqlara Ayrılması';
            visualSubtitle.textContent = window.I18n ? I18n.t('solverSubtitle', 'Addım-addım riyazi izahat') : 'Addım-addım riyazi izahat';
            if (solverContainer) solverContainer.classList.remove('hidden');
            if (lastFactorSolveData && !lastFactorSolveData.empty && !lastFactorSolveData.error) {
                renderSolutionSteps(lastFactorSolveData);
                if (solverShareBtn) solverShareBtn.classList.remove('hidden');
            } else {
                renderSolutionSteps({ empty: true });
            }
        } else if (subtabId === 'complex' || subtabId === 'inequality' || subtabId === 'gp') {
            const titleKey = subtabId === 'complex' ? 'subTabComplex' : (subtabId === 'inequality' ? 'subTabInequality' : 'subTabGP');
            visualTitle.textContent = window.I18n ? I18n.t(titleKey, 'Cəbr') : 'Cəbr';
            visualSubtitle.textContent = window.I18n ? I18n.t('visualAlgebraSubtitle', 'Funksiya və Tənliklər Müstəvisi') : 'Funksiya və Tənliklər Müstəvisi';
            if (algebraContainer) {
                algebraContainer.classList.remove('hidden');
                if (!algebraContainer.innerHTML.trim()) {
                                    algebraContainer.innerHTML = `<div class="text-text-muted text-xs p-4 text-center">${ui('u160', 'Calculate to view interactive diagram', 'İnteraktiv diaqramı görmək üçün hesablayın', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
                }
            }
        } else {
            visualTitle.textContent = window.I18n ? I18n.t('secAlgebraTitle', 'Cəbr və Tənliklər') : 'Cəbr və Tənliklər';
            visualSubtitle.textContent = window.I18n ? I18n.t('visualAlgebraSubtitle', 'Funksiya və Tənliklər Müstəvisi') : 'Funksiya və Tənliklər Müstəvisi';
            if (gridContainer) gridContainer.classList.remove('hidden');
        }
    }
}

/**
 * Live 2D Geometry Diagram Rendering
 */
let currentGeoViewMode = '3d';

function updateGeometryDiagram() {
    const geoContainer = document.getElementById('geometry-diagram-container');
    if (!geoContainer || !window.VisualCharts) return;

    const lang = getActiveLang();

    if (!currentShape) {
        geoContainer.innerHTML = `<div class="text-text-muted text-xs p-4 text-center">${ui('u161', 'Please select a shape to view 2D diagram', '2D çertyoju görmək üçün fiqur seçin', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
        return;
    }

    const shape = shapes[currentShape];
    const mode = shape ? shape.modes.find(m => m.id === currentMode) : null;
    const vals = {};
    if (mode) {
        mode.inputs.forEach(inp => {
            const el = document.getElementById('geo_' + inp.id);
            if (el && el.value.trim()) {
                try {
                    vals[inp.id] = (window.MathCore && MathCore.evaluate)
                        ? MathCore.evaluate(el.value.trim())
                        : parseFloat(el.value.trim());
                } catch {
                    vals[inp.id] = parseFloat(el.value.trim());
                }
            }
        });
    }

    geoContainer.innerHTML = VisualCharts.renderGeometry(currentShape, currentMode, vals, lang, currentGeoViewMode);
    const canvas3d = geoContainer.querySelector('.geo-3d-canvas');
    if (canvas3d && typeof VisualCharts.mountInteractive3D === 'function') {
        VisualCharts.mountInteractive3D(canvas3d, currentShape, vals);
    }
    geoContainer.querySelectorAll('[data-geo-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            const nextView = btn.dataset.geoView === '2d' ? '2d' : '3d';
            if (nextView !== currentGeoViewMode) {
                currentGeoViewMode = nextView;
                updateGeometryDiagram();
            }
        });
    });
}

/**
 * Live Statistics Bar / Distribution Chart Rendering
 */
function updateStatisticsChart(dataArray, statsObj) {
    const statsContainer = document.getElementById('stats-chart-container');
    if (!statsContainer || !window.VisualCharts) return;

    const lang = getActiveLang();

    if (!dataArray || dataArray.length === 0) {
        const raw = document.getElementById('statData') ? document.getElementById('statData').value.trim() : '';
        dataArray = raw ? raw.split(/[,;\s]+/).map(Number).filter(n => !isNaN(n)) : [];
    }

    if (dataArray.length === 0) {
        statsContainer.innerHTML = `<div class="text-text-muted text-xs p-4 text-center">${ui('u162', 'Enter numbers to view statistical distribution chart', 'Statistik paylanma qrafikini görmək üçün ədədlər daxil edin', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
        return;
    }

    statsContainer.innerHTML = VisualCharts.renderStatistics(dataArray, statsObj || {}, lang);
}

let smartPlotController = null;

/**
 * Mount the interactive 2D plot inside the Smart Output Card.
 */
function mountSmartPlot(expr) {
    const host = document.getElementById('smartPlotHost');
    if (!host || !window.VisualCharts || typeof VisualCharts.mountInteractivePlot !== 'function') return;
    if (smartPlotController && typeof smartPlotController.destroy === 'function') {
        smartPlotController.destroy();
    }
    host.innerHTML = '';
    let plotExpr = String(expr || '').trim();
    if (window.MathCore && typeof MathCore.stripGraphLHS === 'function') {
        try { plotExpr = MathCore.stripGraphLHS(plotExpr); } catch (e) {}
    }
    smartPlotController = VisualCharts.mountInteractivePlot(host, {
        expression: plotExpr,
        angleMode: calcState.angleMode
    });
}

/**
 * Dynamically switches Right Workspace between f(x) Graph & Step-by-Step Solver
 */
function updateSolverOrGraph(expr) {
    const activeTab = document.querySelector('.tab-btn.active');
    const tabName = activeTab ? activeTab.dataset.tab : 'calculator';
    if (tabName !== 'calculator') return;

    const visualTitle = document.getElementById('visual-title');
    const visualSubtitle = document.getElementById('visual-subtitle');
    const gridContainer = document.getElementById('visual-grid-container');
    const canvasContainer = document.getElementById('canvas-container');
    const solverContainer = document.getElementById('solver-container');
    const geoContainer = document.getElementById('geometry-diagram-container');
    const statsContainer = document.getElementById('stats-chart-container');
    const algebraContainer = document.getElementById('algebra-chart-container');
    const settingsContainer = document.getElementById('settings-info-container');
    const zoomControls = document.getElementById('graphZoomControls');
    const solverShareBtn = document.getElementById('solverShareBtn');
    if (solverShareBtn) solverShareBtn.classList.add('hidden');

    [gridContainer, geoContainer, statsContainer, algebraContainer, settingsContainer].forEach(el => {
        if (el) el.classList.add('hidden');
    });

    const splitGrid = document.querySelector('.split-workspace-grid');
    const rightCard = document.getElementById('rightWorkspaceCard');

    const solveData = (window.StepSolver && typeof StepSolver.solve === 'function')
        ? StepSolver.solve(expr, calcState.angleMode)
        : { empty: !expr, hasVariable: false };

    if (solveData.hasVariable) {
        // Plot mode: f(x) dynamic graph + symbolic polynomial steps in the same Smart Output Card
        const viewportEl = document.getElementById('visualViewport');
        if (viewportEl) viewportEl.classList.add('is-graph-mode');
        if (splitGrid) splitGrid.classList.remove('is-calc-full');
        if (rightCard) rightCard.classList.remove('hidden');
        if (solverContainer) solverContainer.classList.remove('hidden');
        if (canvasContainer) canvasContainer.classList.remove('hidden');
        if (zoomControls) zoomControls.style.display = 'flex';
        if (solverShareBtn) solverShareBtn.classList.add('hidden');

        if (visualTitle) visualTitle.textContent = (window.I18n ? I18n.t('visualTitle') : 'Vizual Model və Qrafik');
        if (visualSubtitle) visualSubtitle.textContent = (window.I18n ? I18n.t('visualGraphSubtitle') : '2D İnteraktiv Qrafik Müstəvisi');

        plotFunction(solveData.expression || expr, true);
        mountSmartPlot(solveData.expression || expr);
        if (Array.isArray(solveData.steps) && solveData.steps.length) {
            renderSolutionSteps(solveData);
        }
    } else {
        // Conditional Solver mode: Keep "Həll Addımları" hidden until "=" evaluates a valid expression
        const viewportEl = document.getElementById('visualViewport');
        if (viewportEl) viewportEl.classList.remove('is-graph-mode');
        const shouldRevealSteps = Boolean(
            calcState.stepsRevealed &&
            expr &&
            String(expr).trim() &&
            solveData &&
            !solveData.empty &&
            !solveData.error
        );

        if (!shouldRevealSteps) {
            if (splitGrid) splitGrid.classList.add('is-calc-full');
            if (rightCard) rightCard.classList.add('hidden');
            if (canvasContainer) canvasContainer.classList.add('hidden');
            if (zoomControls) zoomControls.style.display = 'none';
            if (solverShareBtn) solverShareBtn.classList.add('hidden');
            renderSolutionSteps({ empty: true });
            return;
        }

        if (splitGrid) splitGrid.classList.remove('is-calc-full');
        if (rightCard) rightCard.classList.remove('hidden');
        if (canvasContainer) canvasContainer.classList.add('hidden');
        if (solverContainer) solverContainer.classList.remove('hidden');
        if (zoomControls) zoomControls.style.display = 'none';
        if (solverShareBtn) solverShareBtn.classList.remove('hidden');

        if (visualTitle) visualTitle.textContent = (window.I18n ? I18n.t('solverTitle') : 'Həll Addımları');
        if (visualSubtitle) visualSubtitle.textContent = (window.I18n ? I18n.t('solverSubtitle') : 'Addım-addım riyazi izahat');

        renderSolutionSteps(solveData);
    }
}

let lastSolvedSolutionData = null;

function renderSolutionSteps(data) {
    const emptyEl = document.getElementById('solver-empty');
    const contentEl = document.getElementById('solver-content');
    if (!emptyEl || !contentEl) return;

    if (!data || data.empty || (!data.steps && !data.error)) {
        lastSolvedSolutionData = null;
        emptyEl.classList.remove('hidden');
        contentEl.classList.add('hidden');
        contentEl.innerHTML = '';
        if (window.GuideBot && typeof GuideBot.updateContextBanner === 'function') {
            GuideBot.updateContextBanner('', '');
        }
        return;
    }

    lastSolvedSolutionData = data;
    if (window.GuideBot && typeof GuideBot.updateContextBanner === 'function') {
        const activeTabEl = document.querySelector('.tab-btn.active');
        const activeTabName = activeTabEl ? activeTabEl.dataset.tab : 'calculator';
        const useCalcState = activeTabName === 'calculator' && !isUnitConverterActive();
        const ctxExpr = useCalcState
            ? (calcState ? calcState.expression : '')
            : (data.expression || '');
        const ctxRes = useCalcState
            ? (calcState ? calcState.result : '')
            : (data.finalResult || '');
        GuideBot.updateContextBanner(ctxExpr, ctxRes);
    }
    emptyEl.classList.add('hidden');
    contentEl.classList.remove('hidden');

    let html = '';

    const lang = (window.I18n && typeof I18n.getLanguage === 'function')
        ? I18n.getLanguage()
        : ((typeof localStorage !== 'undefined' && localStorage.getItem('math_engine_az_lang')) || 'az');
    const errorBadgeText = I18n.t('errorBadge');
    const stepWord = I18n.t('stepWord');

    if (data.error) {
        html += `
            <div class="step-card">
                <div class="step-header">
                    <span class="step-badge" style="background: rgba(239, 68, 68, 0.15); color: #ef4444; border-color: rgba(239, 68, 68, 0.3);">${errorBadgeText}</span>
                </div>
                <div class="step-explanation" style="color: #ef4444;">${escHtml(data.error)}</div>
            </div>
        `;
        contentEl.innerHTML = html;
        return;
    }

    const deckCards = [];

    // Render Steps with Expandable Sub-steps Accordion into Stacked Card Deck
    if (Array.isArray(data.steps)) {
        data.steps.forEach((step, idx) => {
            const hasSubsteps = Array.isArray(step.substeps) && step.substeps.length > 0;
            const subStepsHtml = hasSubsteps ? `
                <div class="step-substeps-wrap">
                    <button class="substeps-toggle-btn" type="button">
                        <span class="substeps-toggle-label">${I18n.t('substepsShow')}</span>
                        <svg class="app-svg-icon substeps-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    </button>
                    <div class="substeps-body hidden">
                        ${step.substeps.map((sub, sIdx) => `
                            <div class="substep-row">
                                <span class="substep-bullet">${sIdx + 1}.</span>
                                <div class="substep-details">
                                    ${sub.formula ? `<div class="substep-formula">${sub.formula}</div>` : ''}
                                    ${sub.explanation ? `<div class="substep-exp">${escHtml(sub.explanation)}</div>` : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : '';

            deckCards.push(`
                <div class="step-card deck-card" data-deck-index="${deckCards.length}">
                    <div class="step-header">
                        <span class="step-badge">${stepWord} ${idx + 1}</span>
                        <span class="step-title">${escHtml(step.title || '')}</span>
                    </div>
                    ${step.formula ? `<div class="step-formula">${step.formula}</div>` : ''}
                    ${step.explanation ? `<div class="step-explanation">${escHtml(step.explanation)}</div>` : ''}
                    ${step.rule ? `<div class="step-rule"><svg class="app-svg-icon step-rule-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"></path></svg><span>${escHtml(step.rule)}</span></div>` : ''}
                    ${subStepsHtml}
                </div>
            `);
        });
    }

    // Render Alternative Forms (stacked fractions, mixed numbers, decimals) as final deck card
    if (data.altForms) {
        const alt = data.altForms;
        deckCards.push(`
            <div class="alt-forms-card deck-card" data-deck-index="${deckCards.length}">
                <div class="alt-forms-title">
                    <svg class="app-svg-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 2 21 6 17 10"></polyline><path d="M3 6h18"></path><polyline points="7 14 3 18 7 22"></polyline><path d="M21 18H3"></path></svg>
                    <span>${ui('u163', 'Alternative Forms', 'Alternativ Formlar', (typeof lang !== 'undefined' ? lang : undefined))}</span>
                </div>
                <div class="alt-forms-grid">
                    ${alt.improper ? `
                        <div class="alt-form-item" style="cursor: pointer;" data-alt-form="${escHtml(alt.improper)}" title="${ui('u164', 'Click to use', 'İstifadə etmək üçün klikləyin', (typeof lang !== 'undefined' ? lang : undefined))}">
                            <span class="alt-form-label">${ui('u165', 'Fraction', 'Düzgün/Qeyri-düzgün kəsr', (typeof lang !== 'undefined' ? lang : undefined))}</span>
                            <span class="alt-form-val">${alt.improperHtml || escHtml(alt.improper)}</span>
                        </div>
                    ` : ''}
                    ${alt.mixed ? `
                        <div class="alt-form-item" style="cursor: pointer;" data-alt-form="${escHtml(alt.mixed)}" title="${ui('u164', 'Click to use', 'İstifadə etmək üçün klikləyin', (typeof lang !== 'undefined' ? lang : undefined))}">
                            <span class="alt-form-label">${ui('u166', 'Mixed Number', 'Qarışıq kəsr', (typeof lang !== 'undefined' ? lang : undefined))}</span>
                            <span class="alt-form-val">${alt.mixedHtml || escHtml(alt.mixed)}</span>
                        </div>
                    ` : ''}
                    ${alt.decimal !== undefined ? `
                        <div class="alt-form-item" style="cursor: pointer;" data-alt-form="${escHtml(alt.decimal)}" title="${ui('u164', 'Click to use', 'İstifadə etmək üçün klikləyin', (typeof lang !== 'undefined' ? lang : undefined))}">
                            <span class="alt-form-label">${ui('u167', 'Decimal', 'Onluq kəsr', (typeof lang !== 'undefined' ? lang : undefined))}</span>
                            <span class="alt-form-val">${escHtml(alt.decimal)}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
        `);
    }

    if (deckCards.length === 0) {
        emptyEl.classList.remove('hidden');
        contentEl.classList.add('hidden');
        contentEl.innerHTML = '';
        return;
    }

    contentEl.innerHTML = `
        <div class="step-deck-wrapper" id="stepDeckWrapper">
            <div class="step-deck-stage" id="stepDeckStage">
                ${deckCards.join('')}
            </div>
            <div class="step-deck-controls">
                <button type="button" class="step-deck-nav-btn" id="stepDeckPrevBtn" aria-label="${ui('u168', 'Previous step', 'Əvvəlki addım', (typeof lang !== 'undefined' ? lang : undefined))}">《</button>
                <span class="step-deck-counter" id="stepDeckCounter">1 / ${deckCards.length}</span>
                <button type="button" class="step-deck-nav-btn" id="stepDeckNextBtn" aria-label="${ui('u169', 'Next step', 'Növbəti addım', (typeof lang !== 'undefined' ? lang : undefined))}">》</button>
            </div>
        </div>
    `;

    if (!contentEl.dataset.solverClickBound) {
        contentEl.dataset.solverClickBound = '1';
        contentEl.addEventListener('click', (event) => {
            const subBtn = event.target && event.target.closest ? event.target.closest('.substeps-toggle-btn') : null;
            if (subBtn) {
                toggleStepSubsteps(subBtn);
                return;
            }
            const altItem = event.target && event.target.closest ? event.target.closest('.alt-form-item[data-alt-form]') : null;
            if (altItem) {
                insertAltForm(altItem.dataset.altForm);
            }
        });
    }

    initStepDeckCarousel(deckCards.length);
}

let activeStepDeckIndex = 0;

function initStepDeckCarousel(totalCards) {
    const stage = document.getElementById('stepDeckStage');
    const prevBtn = document.getElementById('stepDeckPrevBtn');
    const nextBtn = document.getElementById('stepDeckNextBtn');
    const counterEl = document.getElementById('stepDeckCounter');
    if (!stage || totalCards <= 0) return;

    activeStepDeckIndex = 0;

    const updateDeckView = () => {
        const cards = stage.querySelectorAll('.deck-card');
        cards.forEach((card, idx) => {
            card.classList.remove('is-deck-active', 'is-deck-next', 'is-deck-behind', 'is-deck-passed');
            if (idx === activeStepDeckIndex) {
                card.classList.add('is-deck-active');
            } else if (idx === activeStepDeckIndex + 1) {
                card.classList.add('is-deck-next');
            } else if (idx > activeStepDeckIndex + 1) {
                card.classList.add('is-deck-behind');
            } else {
                card.classList.add('is-deck-passed');
            }
        });
        if (counterEl) {
            counterEl.textContent = `${activeStepDeckIndex + 1} / ${totalCards}`;
        }
        if (prevBtn) prevBtn.disabled = activeStepDeckIndex <= 0;
        if (nextBtn) nextBtn.disabled = activeStepDeckIndex >= totalCards - 1;
    };

    const goToStep = (nextIdx) => {
        const clamped = Math.max(0, Math.min(totalCards - 1, nextIdx));
        if (clamped !== activeStepDeckIndex) {
            activeStepDeckIndex = clamped;
            updateDeckView();
        }
    };

    if (prevBtn) {
        prevBtn.addEventListener('click', () => goToStep(activeStepDeckIndex - 1));
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => goToStep(activeStepDeckIndex + 1));
    }

    let swipeStart = null;
    stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button, a, .alt-form-item')) return;
        swipeStart = { x: e.clientX, y: e.clientY };
    });

    stage.addEventListener('pointerup', (e) => {
        if (!swipeStart) return;
        const dx = e.clientX - swipeStart.x;
        const dy = e.clientY - swipeStart.y;
        swipeStart = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) {
                goToStep(activeStepDeckIndex + 1);
            } else {
                goToStep(activeStepDeckIndex - 1);
            }
        }
    });

    stage.addEventListener('pointercancel', () => {
        swipeStart = null;
    });

    updateDeckView(false);
}

async function sharePngDataUrl(dataUrl, fileName, titleText) {
    if (!dataUrl) return;
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    const capPlugins = window.Capacitor && window.Capacitor.Plugins;

    if (capPlugins && capPlugins.Filesystem && typeof capPlugins.Filesystem.writeFile === 'function' &&
        capPlugins.Share && typeof capPlugins.Share.share === 'function') {
        try {
            await capPlugins.Filesystem.writeFile({
                path: fileName,
                data: base64,
                directory: 'CACHE'
            });
            let fileUri = null;
            if (typeof capPlugins.Filesystem.getUri === 'function') {
                const uriRes = await capPlugins.Filesystem.getUri({
                    path: fileName,
                    directory: 'CACHE'
                });
                fileUri = uriRes && uriRes.uri ? uriRes.uri : null;
            }
            if (fileUri) {
                await capPlugins.Share.share({
                    title: titleText,
                    text: titleText,
                    url: fileUri,
                    dialogTitle: titleText
                });
                return;
            }
        } catch (err) {
            console.warn('Capacitor Share fallback:', err);
        }
    }

    // Browser fallback: trigger PNG download
    if (typeof document !== 'undefined') {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
}

window.shareGraphImage = async function() {
    const canvas = document.getElementById('graphCanvas');
    if (!canvas || !graphRenderState) return;

    const isDark = document.body && document.body.classList.contains('dark-theme');
    const bg = isDark ? '#0B0F17' : '#FFFFFF';
    const cardBg = isDark ? '#162032' : '#F8FAFC';
    const textCol = isDark ? '#F8FAFC' : '#0F172A';
    const mutedCol = isDark ? '#94A3B8' : '#475569';
    const accentCol = '#4F46E5';

    const scale = 2;
    const srcW = canvas.clientWidth || graphRenderState.w || 400;
    const srcH = canvas.clientHeight || graphRenderState.h || 300;
    const headerH = 74;
    const footerH = 44;

    const out = document.createElement('canvas');
    out.width = srcW * scale;
    out.height = (srcH + headerH + footerH) * scale;
    const ctx = out.getContext('2d');
    ctx.scale(scale, scale);

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, srcW, srcH + headerH + footerH);

    // Header
    ctx.fillStyle = cardBg;
    ctx.fillRect(0, 0, srcW, headerH);
    ctx.fillStyle = accentCol;
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText(`Math EA · ${ui('u170', '2D Graph', '2D Qrafik', (typeof lang !== 'undefined' ? lang : undefined))}`, 16, 24);

    const fnLabels = (graphRenderState.curves || []).map(c => `${c.label} = ${c.expr}`).join('   |   ');
    ctx.fillStyle = textCol;
    ctx.font = '600 12px JetBrains Mono, monospace';
    ctx.fillText(fnLabels.slice(0, 62), 16, 46);

    const poiSummary = [];
    if (graphRenderState.roots && graphRenderState.roots.length > 0) {
        poiSummary.push(`${ui('u171', 'Roots', 'Köklər', (typeof lang !== 'undefined' ? lang : undefined))}: ${graphRenderState.roots.slice(0, 3).map(r => `(${formatAxis(r.x)},0)`).join(', ')}`);
    }
    if (graphRenderState.intersections && graphRenderState.intersections.length > 0) {
        poiSummary.push(`${ui('u172', 'Int', 'Kəs', (typeof lang !== 'undefined' ? lang : undefined))}: ${graphRenderState.intersections.slice(0, 2).map(p => `(${formatAxis(p.x)},${formatAxis(p.y)})`).join(', ')}`);
    }
    ctx.fillStyle = mutedCol;
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText(poiSummary.join('  •  ').slice(0, 68), 16, 64);

    // Graph Canvas
    ctx.drawImage(canvas, 0, headerH, srcW, srcH);

    // Footer
    ctx.fillStyle = cardBg;
    ctx.fillRect(0, headerH + srcH, srcW, footerH);
    ctx.fillStyle = mutedCol;
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(`Math EA Mobile v${APP_MOBILE_VERSION}`, 16, headerH + srcH + 26);

    await sharePngDataUrl(
        out.toDataURL('image/png'),
        'math-engine-graph.png',
        ui('u173', 'Math EA — Graph', 'Math EA — Qrafik', (typeof lang !== 'undefined' ? lang : undefined))
    );
};

function stripHtmlToUnicode(str) {
    return String(str || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

window.shareSolutionImage = async function() {
    if (!lastSolvedSolutionData) return;

    const isDark = document.body && document.body.classList.contains('dark-theme');
    const bg = isDark ? '#0B0F17' : '#F8FAFC';
    const cardBg = isDark ? '#162032' : '#FFFFFF';
    const borderCol = isDark ? '#334155' : '#E2E8F0';
    const textCol = isDark ? '#F8FAFC' : '#0F172A';
    const mutedCol = isDark ? '#94A3B8' : '#475569';
    const accentCol = '#4F46E5';

    const steps = Array.isArray(lastSolvedSolutionData.steps) ? lastSolvedSolutionData.steps : [];
    const W = 440;
    const stepH = 74;
    const H = 150 + steps.length * stepH + 64;
    const scale = 2;

    const out = document.createElement('canvas');
    out.width = W * scale;
    out.height = H * scale;
    const ctx = out.getContext('2d');
    ctx.scale(scale, scale);

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Branded Header
    ctx.fillStyle = accentCol;
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.fillText(`Math EA · ${ui('u174', 'Solution Steps', 'Həll Addımları', (typeof lang !== 'undefined' ? lang : undefined))}`, 20, 34);

    // Expression Box
    ctx.fillStyle = cardBg;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.fillRect(16, 72, W - 32, 54);
    ctx.strokeRect(16, 72, W - 32, 54);

    ctx.fillStyle = mutedCol;
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(ui('u175', 'EXPRESSION', 'İFADƏ', (typeof lang !== 'undefined' ? lang : undefined)), 28, 90);
    ctx.fillStyle = textCol;
    ctx.font = 'bold 15px JetBrains Mono, monospace';
    const exprText = String(lastSolvedSolutionData.expression || '').slice(0, 42);
    ctx.fillText(exprText, 28, 113);

    // Steps
    let y = 142;
    steps.forEach((step, idx) => {
        ctx.fillStyle = cardBg;
        ctx.strokeStyle = borderCol;
        ctx.fillRect(16, y, W - 32, stepH - 10);
        ctx.strokeRect(16, y, W - 32, stepH - 10);

        ctx.fillStyle = accentCol;
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.fillText(`${I18n.t('stepWord').toUpperCase()} ${idx + 1} · ${String(step.title || '').slice(0, 36)}`, 28, y + 20);

        ctx.fillStyle = textCol;
        ctx.font = '600 13px JetBrains Mono, monospace';
        const formula = stripHtmlToUnicode(step.formula || step.explanation || '').slice(0, 44);
        ctx.fillText(formula, 28, y + 44);

        y += stepH;
    });

    // Final Result Pill
    const resStr = lastSolvedSolutionData.finalResult !== undefined ? String(lastSolvedSolutionData.finalResult) : '';
    ctx.fillStyle = accentCol;
    ctx.fillRect(16, y + 4, W - 32, 42);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px JetBrains Mono, monospace';
    ctx.fillText(`${ui('u176', 'Result', 'Nəticə', (typeof lang !== 'undefined' ? lang : undefined))}: ${resStr}`, 28, y + 30);

    await sharePngDataUrl(
        out.toDataURL('image/png'),
        'math-engine-solution.png',
        ui('u177', 'Math EA — Solution', 'Math EA — Həll Addımları', (typeof lang !== 'undefined' ? lang : undefined))
    );
};

window.toggleStepSubsteps = function(btn) {
    if (!btn) return;
    const body = btn.nextElementSibling;
    if (!body) return;
    body.classList.toggle('hidden');
    btn.classList.toggle('is-expanded');
    const isExp = btn.classList.contains('is-expanded');
    const label = btn.querySelector('.substeps-toggle-label');
    if (label) {
        label.textContent = window.I18n
            ? I18n.t(isExp ? 'substepsHide' : 'substepsShow')
            : (isExp ? 'Hide detailed steps' : 'Show detailed steps');
    }
};

window.resetSettingsDefaults = function() {
    localStorage.removeItem('math_engine_az_theme');
    localStorage.removeItem('math_engine_az_lang');
    localStorage.removeItem('math_engine_az_haptic');
    localStorage.removeItem('math_engine_az_amoled');
    localStorage.removeItem('math_engine_az_angle');
    localStorage.removeItem('math_engine_az_precision');
    localStorage.removeItem('math_engine_az_thousands');
    localStorage.removeItem('math_engine_az_sound');
    localStorage.removeItem('math_engine_az_labs_guide');
    localStorage.removeItem('calcTheme');
    localStorage.removeItem('calcKeypadMode');

    currentThemeSetting = 'auto';
    isAmoledEnabled = false;
    isHapticEnabled = true;
    currentPrecision = 10;
    isThousandsEnabled = true;
    isSoundEnabled = false;
    if (window.VisualMathEditor && typeof VisualMathEditor.setThousandsSeparator === 'function') {
        VisualMathEditor.setThousandsSeparator(true);
    }
    applyThemeSetting('auto');
    if (typeof window.setAngleMode === 'function') {
        window.setAngleMode('DEG', false);
    }

    if (window.I18n) {
        I18n.setLanguage('az');
    }
    if (window.MathCore && typeof MathCore.setLanguage === 'function') {
        MathCore.setLanguage('az');
    }

    const themeSeg = document.getElementById('themeSegmented');
    if (themeSeg) {
        themeSeg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.themeVal === 'auto'));
    }
    const amoledToggle = document.getElementById('amoledToggle');
    if (amoledToggle) amoledToggle.checked = false;
    const precSeg = document.getElementById('precisionSegmented');
    if (precSeg) {
        precSeg.querySelectorAll('[data-precision-val]').forEach(b => b.classList.toggle('active', b.dataset.precisionVal === '10'));
    }
    const thousandsToggle = document.getElementById('thousandsToggle');
    if (thousandsToggle) thousandsToggle.checked = true;
    const soundToggle = document.getElementById('soundToggle');
    if (soundToggle) soundToggle.checked = false;
    const langGrid = document.getElementById('langSelectorGrid');
    if (langGrid) {
        langGrid.querySelectorAll('[data-lang]').forEach(b => {
            const isActive = b.dataset.lang === 'az';
            b.classList.toggle('active', isActive);
            b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            b.setAttribute('aria-checked', isActive ? 'true' : 'false');
        });
    }
    const currentLangSummary = document.getElementById('currentLangSummary');
    if (currentLangSummary) currentLangSummary.textContent = getLangDisplayName('az');
    const hapticToggle = document.getElementById('hapticToggle');
    if (hapticToggle) hapticToggle.checked = true;
    if (window.GuideBot) {
        if (typeof GuideBot.setEnabled === 'function') GuideBot.setEnabled(true);
        if (typeof GuideBot.setTriggerStyle === 'function') GuideBot.setTriggerStyle('edge_handle');
    }

    refreshLocalizedUI();
    alert(window.I18n ? I18n.t('resetSuccess', 'Ayarlar uğurla sıfırlandı!') : 'Ayarlar uğurla sıfırlandı!');
};

function parseSemverParts(tag) {
    const m = String(tag || '').match(/(\d+)\.(\d+)\.(\d+)/);
    if (!m) return null;
    return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
}

function compareSemver(aTag, bTag) {
    const a = parseSemverParts(aTag);
    const b = parseSemverParts(bTag);
    if (!a || !b) return 0;
    for (let i = 0; i < 3; i++) {
        if (a[i] > b[i]) return 1;
        if (a[i] < b[i]) return -1;
    }
    return 0;
}

function isRateLimitStatus(status) {
    return status === 403 || status === 429;
}

async function fetchReleaseJsonWeb(url) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), UPDATE_CHECK_TIMEOUT_MS) : null;
    try {
        const res = await fetch(url, {
            headers: GITHUB_API_HEADERS,
            cache: 'no-store',
            signal: controller ? controller.signal : undefined
        });
        let body = null;
        try {
            body = await res.json();
        } catch (parseErr) {
            body = null;
        }
        return { ok: res.ok, status: res.status, body };
    } finally {
        if (timer) clearTimeout(timer);
    }
}

async function fetchReleaseJsonNative(url) {
    const capPlugins = window.Capacitor && window.Capacitor.Plugins;
    const apkUpdater = capPlugins && capPlugins.ApkUpdater;
    if (!apkUpdater || typeof apkUpdater.fetchReleaseJson !== 'function') return null;
    try {
        const res = await apkUpdater.fetchReleaseJson({ url, timeoutMs: UPDATE_CHECK_TIMEOUT_MS });
        if (!res || typeof res.body !== 'string') return null;
        let body = null;
        try {
            body = JSON.parse(res.body);
        } catch (parseErr) {
            body = null;
        }
        return { ok: !!res.ok, status: Number(res.status) || 0, body };
    } catch (err) {
        return null;
    }
}

async function fetchReleaseJson(url) {
    let webResult = null;
    try {
        webResult = await fetchReleaseJsonWeb(url);
    } catch (err) {
        webResult = null;
    }
    if (webResult && webResult.status > 0) return webResult;
    const nativeResult = await fetchReleaseJsonNative(url);
    if (nativeResult) return nativeResult;
    return webResult || { ok: false, status: 0, body: null };
}

function pickNewestRelease(payload) {
    const list = Array.isArray(payload) ? payload : (payload && typeof payload === 'object' ? [payload] : []);
    const candidates = list.filter(r => r && typeof r === 'object' && r.draft !== true && (r.tag_name || r.name));
    if (!candidates.length) return null;
    let best = candidates[0];
    for (let i = 1; i < candidates.length; i++) {
        if (compareSemver(candidates[i].tag_name || candidates[i].name, best.tag_name || best.name) > 0) {
            best = candidates[i];
        }
    }
    return best;
}

async function fetchWebLatestRelease() {
    const capPlugins = window.Capacitor && window.Capacitor.Plugins;
    const apkUpdater = capPlugins && capPlugins.ApkUpdater;
    if (!apkUpdater || typeof apkUpdater.fetchWebRelease !== 'function') return null;
    try {
        const res = await apkUpdater.fetchWebRelease({ timeoutMs: UPDATE_CHECK_TIMEOUT_MS });
        if (!res || !res.ok || !res.tag) return null;
        const tag = String(res.tag).trim();
        let apkUrl = typeof res.apkUrl === 'string' ? res.apkUrl.trim() : '';
        if (apkUrl.startsWith('/')) {
            apkUrl = `https://github.com${apkUrl}`;
        }
        if (!apkUrl && tag) {
            apkUrl = `${TRUSTED_OTA_APK_PREFIX}${tag}/app-github-release.apk`;
        }
        const htmlUrl = typeof res.htmlUrl === 'string' && res.htmlUrl.startsWith(TRUSTED_OTA_RELEASE_URL_PREFIX)
            ? res.htmlUrl
            : `${GITHUB_RELEASES_URL}/tag/${tag}`;
        return {
            tag_name: tag,
            name: tag,
            html_url: htmlUrl,
            assets: apkUrl
                ? [{
                    name: apkUrl.split('/').pop() || 'app-github-release.apk',
                    browser_download_url: apkUrl,
                    size: 0
                }]
                : []
        };
    } catch (err) {
        return null;
    }
}

async function resolveLatestRelease() {
    const attempts = [];
    // Primary (No Rate Limit): Direct GitHub web release redirect + expanded_assets
    const webRelease = await fetchWebLatestRelease();
    if (webRelease && webRelease.tag_name) {
        attempts.push({ url: `${GITHUB_RELEASES_URL}/latest`, status: 200 });
        return { release: webRelease, attempts };
    }

    // Fallback: GitHub REST API (subject to 403/429 rate limits)
    const endpoints = [GITHUB_RELEASES_API, GITHUB_RELEASES_LIST_API];
    for (const url of endpoints) {
        const result = await fetchReleaseJson(url);
        attempts.push({ url, status: result.status });
        if (result.ok && result.body) {
            const release = pickNewestRelease(result.body);
            if (release) return { release, attempts };
        }
    }
    return { release: null, attempts };
}

window.checkAndroidReleaseUpdate = async function() {
    const btn = document.getElementById('checkUpdateBtn');
    const statusEl = document.getElementById('updateCheckStatus');
    if (!statusEl) return;

    const tr = (key, fb) => (window.I18n ? I18n.t(key, fb) : fb);

    if (!otaEnabled) {
        applyDistributionUI();
        return;
    }

    statusEl.classList.remove('hidden', 'is-success', 'is-update', 'is-error');

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        statusEl.classList.add('is-error');
        statusEl.textContent = tr('updateOffline', ui('u178', 'No internet connection (Offline).', 'Şəbəkə bağlantısı yoxdur (Oflayn).', (typeof lang !== 'undefined' ? lang : undefined)));
        return;
    }

    if (btn) btn.disabled = true;
    statusEl.textContent = tr('updateChecking', ui('u179', 'Checking...', 'Yoxlanılır...', (typeof lang !== 'undefined' ? lang : undefined)));

    try {
        const resolved = await resolveLatestRelease();
        const release = resolved.release;

        if (!release) {
            const statuses = resolved.attempts.map(a => a.status);
            const allNotFound = statuses.length > 0 && statuses.every(s => s === 404);
            if (allNotFound) {
                statusEl.classList.add('is-success');
                statusEl.textContent = tr('updateNoRelease', ui('u180', 'No GitHub .apk releases published yet — running Mobile v1.9.7', 'Hələ GitHub .apk buraxılışı dərc olunmayıb — Mobile v1.9.7 aktivdir.', (typeof lang !== 'undefined' ? lang : undefined)));
                return;
            }
            statusEl.classList.add('is-error');
            if (statuses.some(isRateLimitStatus)) {
                statusEl.textContent = tr('updateRateLimited', ui('u200', 'GitHub API rate limit reached. Please try again in a few minutes.', 'GitHub API limiti aşıldı. Bir neçə dəqiqə sonra yenidən cəhd edin.', (typeof lang !== 'undefined' ? lang : undefined)));
            } else {
                statusEl.textContent = tr('updateNetworkError', ui('u201', 'Network error: could not reach GitHub. Check your connection and try again.', 'Şəbəkə xətası: GitHub-a qoşulmaq mümkün olmadı. Bağlantını yoxlayıb yenidən cəhd edin.', (typeof lang !== 'undefined' ? lang : undefined)));
            }
            return;
        }

        const latestTag = String(release.tag_name || release.name || '').trim();
        const apkAsset = Array.isArray(release.assets)
            ? release.assets.find(a => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk') && typeof a.browser_download_url === 'string')
            : null;
        const cmp = compareSemver(latestTag, APP_MOBILE_VERSION);

        if (cmp > 0) {
            const safeHtmlUrl = (typeof release.html_url === 'string' && release.html_url.startsWith(TRUSTED_OTA_RELEASE_URL_PREFIX))
                ? release.html_url
                : GITHUB_RELEASES_URL;
            const label = tr('updateAvailable', ui('u181', 'New version available:', 'Yeni versiya mövcuddur:', (typeof lang !== 'undefined' ? lang : undefined)));
            const dlLabel = tr('updateDownloadApk', ui('u182', 'Update Now', 'İndi Yenilə', (typeof lang !== 'undefined' ? lang : undefined)));

            if (apkAsset && apkAsset.browser_download_url) {
                if (!isTrustedOtaApkUrl(apkAsset.browser_download_url)) {
                    statusEl.classList.add('is-error');
                    statusEl.textContent = tr('otaUntrustedUrl', ui('u183', 'Security warning: Untrusted download URL blocked.', 'Təhlükəsizlik xəbərdarlığı: Etibarsız endirmə ünvanı bloklandı.', (typeof lang !== 'undefined' ? lang : undefined)));
                    return;
                }
                statusEl.classList.add('is-update');
                statusEl.innerHTML = `
                    <span><strong>${escHtml(label)}</strong> ${escHtml(latestTag)}</span>
                    <button type="button" class="update-download-link" id="inAppUpdateDownloadBtn">${escHtml(dlLabel)}</button>
                `;
                const dlBtn = document.getElementById('inAppUpdateDownloadBtn');
                if (dlBtn) {
                    dlBtn.addEventListener('click', () => {
                        startInAppApkUpdate(apkAsset.browser_download_url, latestTag, apkAsset.size || 0);
                    });
                }
            } else {
                statusEl.classList.add('is-update');
                statusEl.innerHTML = `
                    <span><strong>${escHtml(label)}</strong> ${escHtml(latestTag)}</span>
                    <a class="update-download-link" href="${escHtml(safeHtmlUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(dlLabel)}</a>
                `;
            }
        } else {
            statusEl.classList.add('is-success');
            statusEl.textContent = tr('updateLatest', ui('u184', 'You are using the latest version (Mobile v1.9.7).', 'Ən son versiyadan istifadə edirsiniz (Mobile v1.9.7).', (typeof lang !== 'undefined' ? lang : undefined)));
        }
    } catch (err) {
        statusEl.classList.add('is-error');
        statusEl.textContent = tr('updateError', ui('u185', 'Could not check for updates. Please try again later.', 'Yeniləmə yoxlanıla bilmədi. Daha sonra yenidən cəhd edin.', (typeof lang !== 'undefined' ? lang : undefined)));
    } finally {
        if (btn) btn.disabled = false;
    }
};

function uint8ArrayToBase64(bytes) {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        const sub = bytes.subarray(i, i + chunkSize);
        binary += String.fromCharCode.apply(null, sub);
    }
    return btoa(binary);
}

window.startInAppApkUpdate = async function(downloadUrl, tagName = '', expectedSize = 0) {
    if (!otaEnabled) return false;
    const modal = document.getElementById('otaUpdateModal');
    const subEl = document.getElementById('otaUpdateSubtitle');
    const barEl = document.getElementById('otaProgressBar');
    const pctEl = document.getElementById('otaProgressPercent');
    const bytesEl = document.getElementById('otaProgressBytes');
    const statusTextEl = document.getElementById('otaUpdateStatusText');
    const cancelBtn = document.getElementById('otaCancelBtn');
    const checkStatusEl = document.getElementById('updateCheckStatus');
    const tr = (key, fb) => (window.I18n ? I18n.t(key, fb) : fb);

    if (!isTrustedOtaApkUrl(downloadUrl)) {
        const blockedMsg = tr('otaUntrustedUrl', ui('u183', 'Security warning: Untrusted download URL blocked.', 'Təhlükəsizlik xəbərdarlığı: Etibarsız endirmə ünvanı bloklandı.', (typeof lang !== 'undefined' ? lang : undefined)));
        if (checkStatusEl) {
            checkStatusEl.classList.remove('hidden', 'is-success', 'is-update');
            checkStatusEl.classList.add('is-error');
            checkStatusEl.textContent = blockedMsg;
        }
        if (statusTextEl) statusTextEl.textContent = blockedMsg;
        return false;
    }

    if (!modal) return false;

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let cancelled = false;
    let progressHandle = null;

    const closeModal = () => {
        if (progressHandle && typeof progressHandle.remove === 'function') {
            progressHandle.remove();
            progressHandle = null;
        }
        modal.classList.add('hidden');
    };

    const reportOtaFailure = (msg) => {
        if (progressHandle && typeof progressHandle.remove === 'function') {
            progressHandle.remove();
            progressHandle = null;
        }
        if (statusTextEl) statusTextEl.textContent = msg;
        if (checkStatusEl) {
            checkStatusEl.classList.remove('hidden', 'is-success', 'is-update');
            checkStatusEl.classList.add('is-error');
            checkStatusEl.textContent = msg;
        }
    };

    if (subEl) subEl.textContent = tagName ? `${ui('u186', 'Version', 'Versiya', (typeof lang !== 'undefined' ? lang : undefined))}: ${tagName}` : '';
    if (barEl) barEl.style.width = '0%';
    if (pctEl) pctEl.textContent = '0%';
    if (bytesEl) bytesEl.textContent = '0.00 MB';
    if (statusTextEl) statusTextEl.textContent = ui('u187', 'Downloading APK package...', 'APK paketi yüklənir...', (typeof lang !== 'undefined' ? lang : undefined));
    modal.classList.remove('hidden');

    const capPlugins = window.Capacitor && window.Capacitor.Plugins;
    const apkUpdater = capPlugins && capPlugins.ApkUpdater;

    if (cancelBtn) {
        cancelBtn.onclick = () => {
            cancelled = true;
            if (apkUpdater && typeof apkUpdater.cancelDownload === 'function') {
                apkUpdater.cancelDownload().catch(() => {});
            }
            if (controller) controller.abort();
            closeModal();
        };
    }

    // Native Android Zero-Browser OTA via ApkUpdaterPlugin.downloadAndInstall
    if (apkUpdater && typeof apkUpdater.downloadAndInstall === 'function') {
        try {
            if (typeof apkUpdater.addListener === 'function') {
                progressHandle = await apkUpdater.addListener('downloadProgress', (info) => {
                    if (cancelled || !info) return;
                    const pct = Math.min(100, Math.max(0, Number(info.percent) || 0));
                    const dlBytes = Number(info.downloadedBytes) || 0;
                    const totBytes = Number(info.totalBytes) || expectedSize || 0;
                    const mbLoaded = (dlBytes / (1024 * 1024)).toFixed(2);
                    const mbTotal = totBytes > 0 ? (totBytes / (1024 * 1024)).toFixed(2) : null;
                    if (barEl) barEl.style.width = `${pct}%`;
                    if (pctEl) pctEl.textContent = `${pct}%`;
                    if (bytesEl) bytesEl.textContent = mbTotal ? `${mbLoaded} / ${mbTotal} MB` : `${mbLoaded} MB`;
                });
            }

            const result = await apkUpdater.downloadAndInstall({
                url: downloadUrl,
                fileName: 'math-engine-update.apk',
                expectedSize: Number(expectedSize) || 0
            });

            if (cancelled) return;
            if (result && result.awaitingPermission) {
                if (statusTextEl) {
                    statusTextEl.textContent = ui('u188', 'Allow "Install unknown apps" permission; installation will resume automatically.', '"Naməlum tətbiqləri quraşdır" icazəsini aktiv edin; quraşdırma avtomatik davam edəcək.', (typeof lang !== 'undefined' ? lang : undefined));
                }
                return;
            }
            closeModal();
            return;
        } catch (err) {
            if (cancelled) return;
            reportOtaFailure(I18n.t('errUpdateFailed', { msg: (err && err.message) || I18n.t('errUnknownError') }));
            return;
        }
    }

    try {
        const res = await fetch(downloadUrl, { signal: controller ? controller.signal : undefined });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const contentLen = parseInt(res.headers.get('Content-Length') || '0', 10) || expectedSize || 0;
        const chunks = [];
        let received = 0;

        if (res.body && typeof res.body.getReader === 'function') {
            const reader = res.body.getReader();
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (cancelled) return;
                if (value) {
                    chunks.push(value);
                    received += value.length;
                    const mbLoaded = (received / (1024 * 1024)).toFixed(2);
                    const mbTotal = contentLen > 0 ? (contentLen / (1024 * 1024)).toFixed(2) : null;
                    if (bytesEl) {
                        bytesEl.textContent = mbTotal ? `${mbLoaded} / ${mbTotal} MB` : `${mbLoaded} MB`;
                    }
                    if (contentLen > 0) {
                        const pct = Math.min(100, Math.round((received / contentLen) * 100));
                        if (barEl) barEl.style.width = `${pct}%`;
                        if (pctEl) pctEl.textContent = `${pct}%`;
                    }
                }
            }
        } else {
            const buf = new Uint8Array(await res.arrayBuffer());
            chunks.push(buf);
            received = buf.length;
            if (barEl) barEl.style.width = '100%';
            if (pctEl) pctEl.textContent = '100%';
            if (bytesEl) bytesEl.textContent = `${(received / (1024 * 1024)).toFixed(2)} MB`;
        }

        if (cancelled) return;

        const merged = new Uint8Array(received);
        let offset = 0;
        for (const c of chunks) {
            merged.set(c, offset);
            offset += c.length;
        }

        const capPlugins = window.Capacitor && window.Capacitor.Plugins;
        if (capPlugins && capPlugins.Filesystem && typeof capPlugins.Filesystem.writeFile === 'function') {
            if (statusTextEl) statusTextEl.textContent = ui('u189', 'Preparing Android installer...', 'Android quraşdırıcısı hazırlanır...', (typeof lang !== 'undefined' ? lang : undefined));
            const base64Data = uint8ArrayToBase64(merged);
            const fileName = 'math-engine-update.apk';
            await capPlugins.Filesystem.writeFile({
                path: fileName,
                data: base64Data,
                directory: 'CACHE'
            });

            if (capPlugins.ApkInstaller && typeof capPlugins.ApkInstaller.installApk === 'function') {
                if (statusTextEl) statusTextEl.textContent = ui('u190', 'Launching Package Installer...', 'Paket quraşdırıcısı açılır...', (typeof lang !== 'undefined' ? lang : undefined));
                await capPlugins.ApkInstaller.installApk({ fileName });
                closeModal();
                return;
            }
        }

        // Browser fallback: download blob directly
        const blob = new Blob([merged], { type: 'application/vnd.android.package-archive' });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `math-engine-az-${tagName || 'update'}.apk`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
        closeModal();
    } catch (err) {
        if (cancelled || (err && err.name === 'AbortError')) return;
        reportOtaFailure(I18n.t('errDownloadFailed', { msg: (err && err.message) || I18n.t('errUnknownError') }));
    }
};

/* ==========================================================
   4. UNIFIED KEYPAD LAYERS (123 | f(x) | abc·αβγ)
   ========================================================== */
function initCalcKeypadLayers() {
    const bar = document.getElementById('calcLayerBar');
    const numberLayer = document.getElementById('keypad-besit');
    const fxLayer = document.getElementById('keypad-elmi');
    const abcLayer = document.getElementById('layer-abc');
    if (!bar || !numberLayer || !fxLayer || !abcLayer) return;

    const layers = { '123': numberLayer, fx: fxLayer, abc: abcLayer };

    function setLayer(layer) {
        const active = layers[layer] ? layer : '123';
        Object.keys(layers).forEach((key) => {
            layers[key].classList.toggle('hidden', key !== active);
        });
        bar.querySelectorAll('.calc-layer-btn').forEach(btn => {
            const isActive = btn.dataset.layer === active;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        try { localStorage.setItem('calcKeypadLayer', active); } catch (e) {}
    }

    bar.addEventListener('click', (event) => {
        const btn = event.target.closest('.calc-layer-btn');
        if (!btn) return;
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
        setLayer(btn.dataset.layer || '123');
    });

    let saved = '123';
    try { saved = localStorage.getItem('calcKeypadLayer') || '123'; } catch (e) {}
    setLayer(saved);

    window.setCalcKeypadLayer = setLayer;

    const convBtn = document.getElementById('calcConverterToggleBtn');
    if (convBtn) {
        convBtn.addEventListener('click', () => {
            setCalcConverterView(!isUnitConverterActive());
        });
    }
}

/* ==========================================================
   5. COPY RESULT ACTION
   ========================================================== */
function initCopyButton() {
    const copyBtn = document.getElementById('copy-btn');
    if (!copyBtn) return;

    copyBtn.addEventListener('click', () => {
        if (!calcState.result && !calcState.expression) return;
        const textToCopy = (calcState.result || calcState.expression || '').trim();
        if (!textToCopy) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(textToCopy).then(() => {
                showCopySuccess();
            }).catch(() => {
                fallbackCopy(textToCopy);
            });
        } else {
            fallbackCopy(textToCopy);
        }
    });

    const COPY_ICON_SVG = '<svg class="app-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
    const CHECK_ICON_SVG = '<svg class="app-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

    function showCopySuccess() {
        const icon = document.getElementById('copy-icon');
        if (icon) {
            icon.innerHTML = CHECK_ICON_SVG;
            setTimeout(() => {
                icon.innerHTML = COPY_ICON_SVG;
            }, 1500);
        }
    }

    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            showCopySuccess();
        } catch {}
        document.body.removeChild(ta);
    }
}

/* ==========================================================
   6. VISUAL CARD ZOOM CONTROLS
   ========================================================== */
function initVisualCardZoom() {
    const graphSvg = document.getElementById('graph-svg');
    const canvas = document.getElementById('graphCanvas');
    const zoomIn = document.getElementById('zoom-in-btn');
    const zoomOut = document.getElementById('zoom-out-btn');
    const zoomReset = document.getElementById('zoom-reset-btn');

    if (!zoomIn || !zoomOut || !zoomReset) return;

    let zoomLevel = 1;

    const zoomCanvasViewport = (factor) => {
        if (isGraphingHubActive() && typeof graphingState !== 'undefined') {
            const xMin = graphingState.options.xMin;
            const xMax = graphingState.options.xMax;
            const cx = (xMin + xMax) / 2;
            const halfX = ((xMax - xMin) / 2) * factor;
            graphingState.options.xMin = parseFloat((cx - halfX).toPrecision(5));
            graphingState.options.xMax = parseFloat((cx + halfX).toPrecision(5));
            const xMinEl = document.getElementById('graphXMin');
            const xMaxEl = document.getElementById('graphXMax');
            if (xMinEl) xMinEl.value = graphingState.options.xMin;
            if (xMaxEl) xMaxEl.value = graphingState.options.xMax;

            if (!graphingState.options.autoY) {
                const yMin = graphingState.options.yMin;
                const yMax = graphingState.options.yMax;
                const cy = (yMin + yMax) / 2;
                const halfY = ((yMax - yMin) / 2) * factor;
                graphingState.options.yMin = parseFloat((cy - halfY).toPrecision(5));
                graphingState.options.yMax = parseFloat((cy + halfY).toPrecision(5));
                const yMinEl = document.getElementById('graphYMin');
                const yMaxEl = document.getElementById('graphYMax');
                if (yMinEl) yMinEl.value = graphingState.options.yMin;
                if (yMaxEl) yMaxEl.value = graphingState.options.yMax;
            }
            plotGraphingHub(true);
            return;
        }
        if (graphRenderState) {
            const cx = (graphRenderState.xMin + graphRenderState.xMax) / 2;
            const halfX = ((graphRenderState.xMax - graphRenderState.xMin) / 2) * factor;
            const primary = graphRenderState.curves && graphRenderState.curves[0] ? graphRenderState.curves[0].rawExpr : graphRenderState.expr;
            plotFunction(primary, true, {
                xMin: cx - halfX,
                xMax: cx + halfX,
                limitMarker: graphRenderState.limitMarker
            });
        }
    };

    zoomIn.addEventListener('click', () => {
        if (canvas && !canvas.parentElement.classList.contains('hidden')) {
            zoomCanvasViewport(0.75);
            return;
        }
        zoomLevel = Math.min(2.5, zoomLevel + 0.2);
        applyZoom();
    });

    zoomOut.addEventListener('click', () => {
        if (canvas && !canvas.parentElement.classList.contains('hidden')) {
            zoomCanvasViewport(1.3333);
            return;
        }
        zoomLevel = Math.max(0.5, zoomLevel - 0.2);
        applyZoom();
    });

    zoomReset.addEventListener('click', () => {
        if (canvas && !canvas.parentElement.classList.contains('hidden')) {
            if (isGraphingHubActive() && typeof resetGraphOptionsBounds === 'function') {
                resetGraphOptionsBounds();
            } else if (graphRenderState) {
                const primary = graphRenderState.curves && graphRenderState.curves[0] ? graphRenderState.curves[0].rawExpr : graphRenderState.expr;
                plotFunction(primary, true, { xMin: -10, xMax: 10, limitMarker: graphRenderState.limitMarker });
            }
            return;
        }
        zoomLevel = 1;
        applyZoom();
    });

    function applyZoom() {
        if (graphSvg) graphSvg.style.transform = `scale(${zoomLevel})`;
        if (canvas) canvas.style.transform = '';
    }
}

/* ==========================================================
   7. PERSISTENT HISTORY, PINS, LABELS & WORKSHEET EXPORT
   ========================================================== */
let historyData = [];
let worksheetSelectMode = false;
const selectedWorksheetIds = new Set();
let editingHistoryLabelId = null;

function loadHistory() {
    if (window.MathCore && MathCore.HistoryStore) {
        historyData = MathCore.HistoryStore.getAll();
    } else {
        try {
            historyData = JSON.parse(localStorage.getItem('math_engine_az_history_v1') || '[]');
        } catch { historyData = []; }
    }
    renderHistory();
}

function addToHistory(type, expression, result) {
    if (window.MathCore && MathCore.HistoryStore) {
        MathCore.HistoryStore.add(type, expression, result);
        historyData = MathCore.HistoryStore.getAll();
    } else {
        historyData.unshift({
            id: Date.now() + '-' + Math.random().toString(36).substr(2, 5),
            type,
            expression,
            result: String(result),
            time: new Date().toLocaleTimeString('az'),
            pinned: false,
            label: ''
        });
        if (historyData.length > 100) historyData.pop();
        localStorage.setItem('math_engine_az_history_v1', JSON.stringify(historyData));
    }
    renderHistory();
}

function clearHistory() {
    if (window.MathCore && MathCore.HistoryStore) {
        MathCore.HistoryStore.clear();
    } else {
        localStorage.removeItem('math_engine_az_history_v1');
    }
    historyData = [];
    selectedWorksheetIds.clear();
    worksheetSelectMode = false;
    updateWorksheetToolbarUI();
    renderHistory();
}

window.toggleHistoryPin = function(id, event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    if (window.MathCore && MathCore.HistoryStore && typeof MathCore.HistoryStore.togglePin === 'function') {
        MathCore.HistoryStore.togglePin(id);
        historyData = MathCore.HistoryStore.getAll();
    } else {
        const idx = historyData.findIndex(item => String(item.id) === String(id));
        if (idx >= 0) {
            historyData[idx].pinned = !historyData[idx].pinned;
            historyData.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
            localStorage.setItem('math_engine_az_history_v1', JSON.stringify(historyData));
        }
    }
    renderHistory();
};

window.updateHistoryLabel = function(id, newLabel) {
    const clean = String(newLabel || '').trim();
    if (window.MathCore && MathCore.HistoryStore && typeof MathCore.HistoryStore.setLabel === 'function') {
        MathCore.HistoryStore.setLabel(id, clean);
        historyData = MathCore.HistoryStore.getAll();
    } else {
        const idx = historyData.findIndex(item => String(item.id) === String(id));
        if (idx >= 0) {
            historyData[idx].label = clean;
            localStorage.setItem('math_engine_az_history_v1', JSON.stringify(historyData));
        }
    }
    renderHistory();
};

window.openHistoryLabelModal = function(id, event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    const item = historyData.find(h => String(h.id) === String(id));
    if (!item) return;
    editingHistoryLabelId = String(id);
    const modal = document.getElementById('historyLabelModal');
    const preview = document.getElementById('historyLabelExprPreview');
    const inp = document.getElementById('historyLabelInput');
    if (preview) {
        preview.textContent = `${item.expression} = ${item.result}`;
    }
    if (inp) {
        inp.value = item.label || '';
    }
    if (modal) {
        modal.classList.remove('hidden');
        if (inp) setTimeout(() => inp.focus(), 40);
    }
};

window.closeHistoryLabelModal = function() {
    editingHistoryLabelId = null;
    const modal = document.getElementById('historyLabelModal');
    if (modal) modal.classList.add('hidden');
};

window.saveHistoryLabelModal = function() {
    if (!editingHistoryLabelId) {
        closeHistoryLabelModal();
        return;
    }
    const inp = document.getElementById('historyLabelInput');
    updateHistoryLabel(editingHistoryLabelId, inp ? inp.value : '');
    closeHistoryLabelModal();
};

const MAX_WORKSHEET_ITEMS = 8;
let dualWorksheetErrorTimer = null;

function showDualWorksheetError(msg) {
    const errEl = document.getElementById('dualWorksheetErrorMsg');
    if (!errEl) return;
    errEl.textContent = msg;
    errEl.classList.remove('hidden');
    if (dualWorksheetErrorTimer) clearTimeout(dualWorksheetErrorTimer);
    dualWorksheetErrorTimer = setTimeout(() => {
        if (errEl) errEl.classList.add('hidden');
    }, 4500);
}

function clearDualWorksheetError() {
    const errEl = document.getElementById('dualWorksheetErrorMsg');
    if (errEl) {
        errEl.textContent = '';
        errEl.classList.add('hidden');
    }
    if (dualWorksheetErrorTimer) {
        clearTimeout(dualWorksheetErrorTimer);
        dualWorksheetErrorTimer = null;
    }
}

function updateWorksheetToolbarUI() {
    const toggleBtn = document.getElementById('worksheetSelectToggleBtn');
    const bar = document.getElementById('historyWorksheetBar');
    const entryBtn = document.getElementById('dualWorksheetEntryBtn');
    const countInfo = document.getElementById('worksheetCountInfo');
    const shareBtn = document.getElementById('shareWorksheetBtn');
    const shareLbl = document.getElementById('shareWorksheetBtnLabel');
    const dualBtn = document.getElementById('shareDualWorksheetBtn');
    const dualLbl = document.getElementById('shareDualWorksheetBtnLabel');

    // Prune stale IDs not in historyData
    const validIds = new Set(historyData.map(h => String(h.id)));
    for (const id of Array.from(selectedWorksheetIds)) {
        if (!validIds.has(id)) selectedWorksheetIds.delete(id);
    }

    const n = selectedWorksheetIds.size;
    const isRangeValid = n >= 2 && n <= MAX_WORKSHEET_ITEMS;
    if (toggleBtn) toggleBtn.classList.toggle('is-active', worksheetSelectMode);
    if (bar) bar.classList.toggle('hidden', !worksheetSelectMode);
    if (entryBtn) entryBtn.classList.toggle('hidden', worksheetSelectMode);
    if (countInfo) countInfo.textContent = `${n} / ${MAX_WORKSHEET_ITEMS}`;
    if (shareBtn) shareBtn.disabled = !isRangeValid;
    if (shareLbl) {
        const base = window.I18n ? I18n.t('worksheetShareLabel', ui('u191', 'Share Worksheet', 'Konspekt Paylaş', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u191', 'Share Worksheet', 'Konspekt Paylaş', (typeof lang !== 'undefined' ? lang : undefined)));
        shareLbl.textContent = `${base} (${n})`;
    }
    if (dualBtn) {
        dualBtn.classList.toggle('is-not-ready', !isRangeValid);
    }
    if (dualLbl) {
        const dualBase = window.I18n ? I18n.t('dualWorksheetBtn', ui('u192', 'Share Dual Sheets', 'Dual Vərəq Paylaş', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u192', 'Share Dual Sheets', 'Dual Vərəq Paylaş', (typeof lang !== 'undefined' ? lang : undefined)));
        dualLbl.textContent = n > 0 ? `${dualBase} (${n})` : dualBase;
    }
    if (isRangeValid || !worksheetSelectMode) {
        clearDualWorksheetError();
    }
}

window.toggleWorksheetSelectMode = function() {
    worksheetSelectMode = !worksheetSelectMode;
    if (!worksheetSelectMode) {
        selectedWorksheetIds.clear();
        clearDualWorksheetError();
    }
    updateWorksheetToolbarUI();
    renderHistory();
};

window.openDualWorksheetMode = function(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    if (window.DiscoveryDots) window.DiscoveryDots.markSeen('dualWorksheet');
    if (!worksheetSelectMode) {
        worksheetSelectMode = true;
        updateWorksheetToolbarUI();
        renderHistory();
    }
    if (historyData.length < 2) {
            const msg = window.I18n
            ? I18n.t('dualWorksheetRangeError', ui('u193', 'Select 2–8 problems from history to export dual sheets.', 'Dual vərəq ixracı üçün tarixçədən 2–8 misal seçin.', (typeof lang !== 'undefined' ? lang : undefined)))
            : (ui('u193', 'Select 2–8 problems from history to export dual sheets.', 'Dual vərəq ixracı üçün tarixçədən 2–8 misal seçin.', (typeof lang !== 'undefined' ? lang : undefined)));
        showDualWorksheetError(msg);
    }
};

window.toggleWorksheetItemSelection = function(id) {
    const key = String(id);
    if (selectedWorksheetIds.has(key)) {
        selectedWorksheetIds.delete(key);
    } else if (selectedWorksheetIds.size < MAX_WORKSHEET_ITEMS) {
        selectedWorksheetIds.add(key);
    }
    updateWorksheetToolbarUI();
    renderHistory();
};

window.shareDualHistoryWorksheet = async function(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    if (window.DiscoveryDots) window.DiscoveryDots.markSeen('dualWorksheet');
    const selected = historyData.filter(h => selectedWorksheetIds.has(String(h.id)));
    if (selected.length < 2 || selected.length > MAX_WORKSHEET_ITEMS) {
        const msg = window.I18n
            ? I18n.t('dualWorksheetRangeError', ui('u193', 'Select 2–8 problems from history to export dual sheets.', 'Dual vərəq ixracı üçün tarixçədən 2–8 misal seçin.', (typeof lang !== 'undefined' ? lang : undefined)))
            : (ui('u193', 'Select 2–8 problems from history to export dual sheets.', 'Dual vərəq ixracı üçün tarixçədən 2–8 misal seçin.', (typeof lang !== 'undefined' ? lang : undefined)));
        showDualWorksheetError(msg);
        return;
    }
    clearDualWorksheetError();
    if (window.VisualCharts && typeof VisualCharts.shareTeacherDualSheets === 'function') {
        const isDark = document.body && document.body.classList.contains('dark-theme');
        await VisualCharts.shareTeacherDualSheets(selected, {
            lang: getActiveLang(),
            dark: isDark,
            angleMode: (typeof calcState !== 'undefined' && calcState.angleMode) ? calcState.angleMode : 'DEG',
            i18n: window.I18n,
            stepSolver: window.StepSolver,
            mathCore: window.MathCore,
            shareFn: sharePngDataUrl
        });
    }
};

function wrapCanvasText(ctx, text, maxWidth) {
    const raw = String(text || '');
    if (!raw) return [''];
    const words = raw.split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
        const candidate = current ? `${current} ${w}` : w;
        if (ctx.measureText(candidate).width <= maxWidth) {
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

window.shareHistoryWorksheet = async function() {
    const selected = historyData.filter(h => selectedWorksheetIds.has(String(h.id)));
    if (selected.length < 2 || selected.length > MAX_WORKSHEET_ITEMS) return;

    const isDark = document.body && document.body.classList.contains('dark-theme');
    const bg = isDark ? '#0B0F17' : '#F8FAFC';
    const cardBg = isDark ? '#162032' : '#FFFFFF';
    const borderCol = isDark ? '#334155' : '#E2E8F0';
    const textCol = isDark ? '#F8FAFC' : '#0F172A';
    const mutedCol = isDark ? '#94A3B8' : '#475569';
    const accentCol = '#4F46E5';

    const W = 520;
    const scale = 2;
    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    mctx.font = '600 13px JetBrains Mono, monospace';

    const cardsLayout = selected.map((item) => {
        const exprText = translateHistoryField(item.expression, getActiveLang());
        const resText = `= ${translateHistoryField(String(item.result), getActiveLang())}`;
        const exprLines = wrapCanvasText(mctx, exprText, W - 72).slice(0, 3);
        const hasLabel = Boolean(item.label && item.label.trim());
        const cardH = 56 + (hasLabel ? 22 : 0) + exprLines.length * 18;
        return { item, exprLines, resText, hasLabel, cardH };
    });

    const headerH = 74;
    const footerH = 44;
    const totalCardsH = cardsLayout.reduce((sum, c) => sum + c.cardH + 12, 0);
    const H = headerH + 16 + totalCardsH + footerH;

    const out = document.createElement('canvas');
    out.width = W * scale;
    out.height = H * scale;
    const ctx = out.getContext('2d');
    ctx.scale(scale, scale);

    // Background
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = accentCol;
    ctx.fillRect(0, 0, W, headerH);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.fillText(`Math EA · ${ui('u194', 'Study Worksheet', 'Riyaziyyat Konspekti', (typeof lang !== 'undefined' ? lang : undefined))}`, 20, 32);

    const dateStr = new Date().toLocaleDateString(ui('u49', 'en-US', 'az-AZ', (typeof lang !== 'undefined' ? lang : undefined)), {
        year: 'numeric', month: 'short', day: 'numeric'
    });
    ctx.fillStyle = '#E0E7FF';
    ctx.font = '500 12px Inter, sans-serif';
    ctx.fillText(`${selected.length} ${ui('u195', 'problems', 'tapşırıq', (typeof lang !== 'undefined' ? lang : undefined))}  •  ${dateStr}`, 20, 56);

    let y = headerH + 16;
    cardsLayout.forEach((layout, idx) => {
        const { item, exprLines, resText, hasLabel, cardH } = layout;
        ctx.fillStyle = cardBg;
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1;
        ctx.fillRect(16, y, W - 32, cardH);
        ctx.strokeRect(16, y, W - 32, cardH);

        // Top row: index + type + time
        ctx.fillStyle = accentCol;
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.fillText(`#${idx + 1}  ${translateHistoryField(item.type, getActiveLang()).toUpperCase()}`, 28, y + 20);

        ctx.fillStyle = mutedCol;
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText(String(item.time || ''), W - 82, y + 20);

        let textY = y + 38;
        if (hasLabel) {
            ctx.fillStyle = accentCol;
            ctx.font = 'bold 12px Inter, sans-serif';
            ctx.fillText(String(item.label).slice(0, 52), 28, textY);
            textY += 22;
        }

        ctx.fillStyle = textCol;
        ctx.font = '600 13px JetBrains Mono, monospace';
        exprLines.forEach((line) => {
            ctx.fillText(line, 28, textY);
            textY += 18;
        });

        ctx.fillStyle = accentCol;
        ctx.font = 'bold 14px JetBrains Mono, monospace';
        ctx.fillText(resText.slice(0, 56), 28, textY + 4);

        y += cardH + 12;
    });

    // Footer
    ctx.fillStyle = mutedCol;
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(`Math EA Mobile v${APP_MOBILE_VERSION}`, 20, H - 16);

    await sharePngDataUrl(
        out.toDataURL('image/png'),
        'math-engine-worksheet.png',
        ui('u196', 'Math EA — Study Worksheet', 'Math EA — Konspekt', (typeof lang !== 'undefined' ? lang : undefined))
    );
};

const HISTORY_LABEL_MAP = [
    ['Kalkulyator', 'Calculator'],
    ['Həndəsə', 'Geometry'],
    ['Cəbr', 'Algebra'],
    ['Analiz', 'Calculus'],
    ['Qrafik', 'Graphing'],
    ['Statistika', 'Statistics'],
    ['Matris', 'Matrix'],
    ['Tam səthi', 'Total Surface Area'],
    ['Yan səthi', 'Lateral Surface Area'],
    ['Oturacağın sahəsi', 'Base Area'],
    ['Üz diaqonalı', 'Face Diagonal'],
    ['Fəza diaqonalı', 'Space Diagonal'],
    ['Çəpər hündürlük', 'Slant Height'],
    ['Yarımperimetr', 'Semiperimeter'],
    ['Məchul katet', 'Unknown leg'],
    ['Bucaq α', 'Angle α'],
    ['Bucaq β', 'Angle β'],
    ['Perimetr', 'Perimeter'],
    ['Diaqonal', 'Diagonal'],
    ['Hipotenuz', 'Hypotenuse'],
    ['Sahə', 'Area'],
    ['Çevrə', 'Circumference'],
    ['Həcm', 'Volume'],
    ['Səthi', 'Surface Area'],
    ['2 məchullu sistem', '2-var system'],
    ['3 məchullu sistem', '3-var system'],
    ['toplama', 'addition'],
    ['çıxma', 'subtraction'],
    ['vurma', 'multiplication'],
    ['nəticə', 'result'],
    ['Ədədi', 'Arithmetic'],
    ['Həndəsi', 'Geometric'],
    ['ƏBOB', 'GCD'],
    ['ƏKOB', 'LCM'],
    ['Permutasiya', 'Permutation'],
    ['Aranjeman', 'Arrangement'],
    ['Kombinezon', 'Combination'],
    ['Daxili bucaqların cəmi', 'Sum of interior angles'],
    ['Bir daxili bucaq', 'Single interior angle'],
    ['Bir xarici bucaq', 'Single exterior angle'],
    ['Diaqonalların sayı', 'Number of diagonals'],
    ['Məsafə |AB|', 'Distance |AB|'],
    ['Orta nöqtə M', 'Midpoint M'],
    ['Bucaq əmsalı (k)', 'Slope (k)'],
    ['Düz xətt tənliyi', 'Line equation'],
    ['Skalyar hasil (u·v)', 'Dot product (u·v)'],
    ['Bucaq θ', 'Angle θ'],
    ['Kompleks', 'Complex'],
    ['Bərabərsizlik', 'Inequality'],
    ['Həndəsi silsilə', 'Geometric prog.'],
    ['Limit mövcud deyil', 'Does not exist'],
    ['Mövcud deyil', 'Does not converge'],
    ['Sol limit', 'Left-hand limit'],
    ['Sağ limit', 'Right-hand limit'],
    ['Vahid Çeviricisi', 'Unit Converter'],
    ['Vuruqlara ayırma', 'Factorization']
];

function translateHistoryField(str, lang) {
    let out = String(str || '');
    const toEn = getActiveLang(lang) !== 'az';
    for (const [az, en] of HISTORY_LABEL_MAP) {
        const from = toEn ? az : en;
        const to = toEn ? en : az;
        if (out.includes(from)) {
            out = out.split(from).join(to);
        }
    }
    return out;
}

function renderHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;
    updateWorksheetToolbarUI();
    if (historyData.length === 0) {
        const emptyText = window.I18n ? I18n.t('historyEmpty', ui('u197', 'No calculations yet', 'Hələ hesablama yoxdur', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u197', 'No calculations yet', 'Hələ hesablama yoxdur', (typeof lang !== 'undefined' ? lang : undefined)));
        list.innerHTML = `<p class="history-empty-msg" data-i18n="historyEmpty">${escHtml(emptyText)}</p>`;
        return;
    }
    const insertTitle = window.I18n ? I18n.t('historyInsertTitle', ui('u198', 'Click to insert result', 'Klikləyin: Nəticəni daxil edin', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u198', 'Click to insert result', 'Klikləyin: Nəticəni daxil edin', (typeof lang !== 'undefined' ? lang : undefined)));
    const pinTitle = window.I18n ? I18n.t('historyPinTitle', ui('u199', 'Pin / Unpin item', 'Bərkit / Bərkidilməni çıxar', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u199', 'Pin / Unpin item', 'Bərkit / Bərkidilməni çıxar', (typeof lang !== 'undefined' ? lang : undefined)));
    const labelTitle = window.I18n ? I18n.t('historyLabelTitle', ui('u200', 'Add note / label', 'Qeyd / başlıq əlavə et', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u200', 'Add note / label', 'Qeyd / başlıq əlavə et', (typeof lang !== 'undefined' ? lang : undefined)));

    const pinSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
    const editSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z"></path></svg>`;

    list.innerHTML = historyData.map((h, i) => {
        const idStr = String(h.id !== undefined ? h.id : i);
        const isPinned = Boolean(h.pinned);
        const isSelected = worksheetSelectMode && selectedWorksheetIds.has(idStr);
        const labelHtml = h.label ? `<div class="h-custom-label">${escHtml(h.label)}</div>` : '';
        const checkboxHtml = worksheetSelectMode
            ? `<span class="h-select-check${isSelected ? ' is-checked' : ''}" aria-hidden="true">${isSelected ? '✓' : ''}</span>`
            : '';

        return `
            <div class="history-item-btn history-item-card${isPinned ? ' is-pinned' : ''}${isSelected ? ' is-selected' : ''}" role="button" tabindex="0" data-history-index="${i}" data-history-id="${escHtml(idStr)}" title="${escHtml(insertTitle)} (${escHtml(String(h.result))})">
                <div class="h-top">
                    <span class="h-top-meta">${checkboxHtml}${escHtml(translateHistoryField(h.type, getActiveLang()))}</span>
                    <div class="h-top-right">
                        <span class="h-time">${escHtml(h.time || '')}</span>
                        <button type="button" class="h-row-icon-btn h-label-btn" title="${escHtml(labelTitle)}" data-label-id="${escHtml(idStr)}">${editSvg}</button>
                        <button type="button" class="h-row-icon-btn h-pin-btn${isPinned ? ' is-pinned' : ''}" title="${escHtml(pinTitle)}" data-pin-id="${escHtml(idStr)}">${pinSvg}</button>
                    </div>
                </div>
                ${labelHtml}
                <div class="h-expr">${escHtml(translateHistoryField(h.expression, getActiveLang()))}</div>
                <div class="h-res">= ${escHtml(translateHistoryField(String(h.result), getActiveLang()))}</div>
            </div>
        `;
    }).join('');
    if (!list.dataset.historyDelegated) {
        list.dataset.historyDelegated = '1';
        list.addEventListener('click', (event) => {
            const labelBtn = event.target && event.target.closest ? event.target.closest('.h-label-btn[data-label-id]') : null;
            if (labelBtn) {
                openHistoryLabelModal(labelBtn.dataset.labelId, event);
                return;
            }
            const pinBtn = event.target && event.target.closest ? event.target.closest('.h-pin-btn[data-pin-id]') : null;
            if (pinBtn) {
                toggleHistoryPin(pinBtn.dataset.pinId, event);
                return;
            }
            const card = event.target && event.target.closest ? event.target.closest('.history-item-card[data-history-index]') : null;
            if (!card) return;
            if (worksheetSelectMode) {
                toggleWorksheetItemSelection(card.dataset.historyId);
            } else {
                useHistoryItem(Number(card.dataset.historyIndex));
            }
        });
        list.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            const card = event.target && event.target.closest ? event.target.closest('.history-item-card[data-history-index]') : null;
            if (!card || event.target !== card) return;
            event.preventDefault();
            if (worksheetSelectMode) {
                toggleWorksheetItemSelection(card.dataset.historyId);
            } else {
                useHistoryItem(Number(card.dataset.historyIndex));
            }
        });
    }
    bindDrawerButtonIsolation(list);
}

function useHistoryItem(index) {
    const item = historyData[index];
    if (!item) return;
    closeMobileSidebar();

    const valToInsert = item.result;

    // If an input is currently active/focused elsewhere, insert value there
    if (lastFocusedInput && document.body.contains(lastFocusedInput) && lastFocusedInput.id !== 'calcExpression') {
        lastFocusedInput.value = valToInsert;
        lastFocusedInput.dispatchEvent(new Event('input', { bubbles: true }));
        lastFocusedInput.dispatchEvent(new Event('change', { bubbles: true }));
        lastFocusedInput.focus();
        return;
    }

    // Default to Calculator tab
    const calcTab = document.querySelector('[data-tab="calculator"]');
    if (calcTab) calcTab.click();

    if (window.VisualMathEditor) {
        if (calcState.justCalculated || VisualMathEditor.isEmpty()) {
            VisualMathEditor.setExpression(String(valToInsert));
            calcState.justCalculated = false;
        } else {
            VisualMathEditor.insertParsed(String(valToInsert));
        }
    } else {
        if (calcState.justCalculated || !calcState.expression.trim()) {
            calcState.expression = String(valToInsert);
            calcState.justCalculated = false;
        } else {
            calcState.expression += String(valToInsert);
        }
    }
    calcState.result = String(valToInsert);

    if (window.MathCore && MathCore.HistoryStore) {
        MathCore.HistoryStore.setAns(parseFloat(valToInsert) || 0);
    }

    updateCalcDisplay(false);
    updateSolverOrGraph(calcState.expression);
}

window.insertAltForm = function(val) {
    if (!val) return;

    if (lastFocusedInput && document.body.contains(lastFocusedInput) && lastFocusedInput.id !== 'calcExpression') {
        lastFocusedInput.value = val;
        lastFocusedInput.dispatchEvent(new Event('input', { bubbles: true }));
        lastFocusedInput.dispatchEvent(new Event('change', { bubbles: true }));
        lastFocusedInput.focus();
        return;
    }

    const calcTab = document.querySelector('[data-tab="calculator"]');
    if (calcTab) calcTab.click();

    if (window.VisualMathEditor) {
        VisualMathEditor.setExpression(String(val));
    } else {
        calcState.expression = String(val);
        calcState.justCalculated = false;
    }
    calcState.result = String(val);

    if (window.MathCore && MathCore.HistoryStore) {
        const numVal = parseFloat(val);
        if (isFinite(numVal)) {
            MathCore.HistoryStore.setAns(numVal);
        }
    }

    updateCalcDisplay(false);
    updateSolverOrGraph(calcState.expression);
};

function toggleHistory() {
    const p = document.getElementById('historyPanel');
    if (p) p.classList.toggle('open');
}

function escapeHtml(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
const escHtml = escapeHtml;
if (typeof window !== 'undefined') window.escapeHtml = escapeHtml;

/* ==========================================================
   4. SCIENTIFIC CALCULATOR
   ========================================================== */
const calcState = {
    expression: '',
    result: '',
    angleMode: 'DEG', // DEG or RAD
    justCalculated: false,
    stepsRevealed: false
};
if (typeof window !== 'undefined') window.calcState = calcState;

function initCalculator() {
    const exprEl = document.getElementById('calcExpression');
    if (window.VisualMathEditor && exprEl) {
        VisualMathEditor.init(exprEl, (serializedExpr) => {
            calcState.expression = serializedExpr;
            if (!calcState.justCalculated) {
                calcState.stepsRevealed = false;
                calcState.result = '';
            }
            if (!serializedExpr) {
                calcState.result = '';
                calcState.justCalculated = false;
                calcState.stepsRevealed = false;
                updateCalcDisplay(false);
                updateSolverOrGraph('');
                return;
            }
            updateCalcDisplay(false);
            updateSolverOrGraph(serializedExpr);
        });
    }

    const btns = document.getElementById('calcButtons');
    let pointerHapticBtn = null;
    if (btns) {
        btns.addEventListener('pointerdown', e => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            if (e.target.closest('#calcKeyPopover')) return;
            const btn = e.target.closest('.calc-key, .btn');
            if (!btn) return;
            if (btn.dataset.action === 'backspace' || btn.dataset.action === 'del') return;
            pointerHapticBtn = btn;
            triggerKeypadHaptic();
        });

        btns.addEventListener('click', e => {
            if (e.target.closest('#calcKeyPopover')) return;
            const btn = e.target.closest('.calc-key, .btn');
            if (!btn) return;
            if (suppressLongPressClickBtn === btn) {
                suppressLongPressClickBtn = null;
                pointerHapticBtn = null;
                return;
            }
            if (suppressBackspaceClickBtn === btn) {
                suppressBackspaceClickBtn = null;
                pointerHapticBtn = null;
                return;
            }
            closeCalcKeyPopover();
            if (pointerHapticBtn === btn) {
                pointerHapticBtn = null;
            } else {
                triggerKeypadHaptic();
            }
            handleCalcButton(btn.dataset.action, btn.dataset.value || btn.dataset.val);
        });
    }

    const angleBtn = document.getElementById('angleModeBtn');
    if (angleBtn) {
        angleBtn.addEventListener('click', () => {
            const order = ['DEG', 'RAD', 'GRAD'];
            const idx = order.indexOf(calcState.angleMode);
            const nextMode = order[(idx + 1) % order.length];
            setAngleMode(nextMode, false);
        });
    }

    function setAngleMode(mode, reEvaluate = false) {
        const up = String(mode || 'DEG').toUpperCase();
        calcState.angleMode = (up === 'RAD' || up === 'GRAD') ? up : 'DEG';
        try { localStorage.setItem('math_engine_az_angle', calcState.angleMode); } catch (e) {}
        const btn = document.getElementById('angleModeBtn');
        if (btn) btn.textContent = calcState.angleMode;
        const angleSeg = document.getElementById('angleSegmented');
        if (angleSeg) {
            angleSeg.querySelectorAll('[data-angle-val]').forEach(b => {
                b.classList.toggle('active', b.dataset.angleVal === calcState.angleMode);
            });
        }
        if (reEvaluate && calcState.expression.trim()) {
            evaluateCalc();
            return;
        }
        if (calcState.justCalculated && calcState.expression.trim()) {
            try {
                const previewText = tryEvaluateCalcPreview(calcState.expression);
                if (previewText) {
                    calcState.result = previewText;
                }
            } catch {}
        } else {
            calcState.result = '';
        }
        updateCalcDisplay(false);
        updateSolverOrGraph(calcState.expression);
    }
    window.setAngleMode = setAngleMode;

    // Keyboard support
    document.addEventListener('keydown', e => {
        const active = document.querySelector('.tab-section.active');
        if (!active || active.id !== 'sec-calculator') return;
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

        const key = e.key;
        if (/^[0-9]$/.test(key)) handleCalcButton('num', key);
        else if (key === '.') handleCalcButton('decimal');
        else if (key === '+') handleCalcButton('op', '+');
        else if (key === '-') handleCalcButton('op', '-');
        else if (key === '*') handleCalcButton('op', '*');
        else if (key === '/') { e.preventDefault(); handleCalcButton('op', '/'); }
        else if (key === '(') handleCalcButton('openParen');
        else if (key === ')') handleCalcButton('closeParen');
        else if (key === '^') handleCalcButton('pow');
        else if (key === '!') handleCalcButton('factorial');
        else if (key === 'Enter' || key === '=') { e.preventDefault(); handleCalcButton('equals'); }
        else if (key === 'Backspace') { e.preventDefault(); handleCalcButton('backspace'); }
        else if (key === 'Delete') { e.preventDefault(); handleCalcButton('del'); }
        else if (key === 'Escape' && !(typeof isGraphFullscreenOpen === 'function' && isGraphFullscreenOpen())) handleCalcButton('allClear');
        else if (key === '%') handleCalcButton('percent');
        else if (key === 'ArrowLeft') { e.preventDefault(); handleCalcButton('navLeft'); }
        else if (key === 'ArrowRight') { e.preventDefault(); handleCalcButton('navRight'); }
    });
}

let suppressLongPressClickBtn = null;

function closeCalcKeyPopover() {
    const popover = document.getElementById('calcKeyPopover');
    if (popover) {
        popover.classList.add('hidden');
        popover.innerHTML = '';
    }
}

function showCalcKeyPopover(anchorBtn, kind) {
    const wrap = document.getElementById('calcButtons');
    const popover = document.getElementById('calcKeyPopover');
    if (!wrap || !popover || !anchorBtn) return;

    const tr = (key, fb) => (window.I18n ? I18n.t(key, fb) : fb);

    if (kind === 'parens') {
        popover.innerHTML = `
            <button type="button" class="calc-popover-option" data-popover-action="openParen" title="(">(</button>
            <button type="button" class="calc-popover-option" data-popover-action="closeParen" title=")">)</button>
        `;
    } else if (kind === 'fraction') {
        popover.innerHTML = `
            <button type="button" class="calc-popover-option" data-popover-action="fraction" title="${escHtml(tr('btnSimpleFracShort', '□/□'))}">□/□</button>
            <button type="button" class="calc-popover-option" data-popover-action="mixedFraction" title="${escHtml(tr('btnMixedFracShort', '□ □/□'))}">□ □/□</button>
        `;
    } else if (kind === 'sqrt') {
        popover.innerHTML = `
            <button type="button" class="calc-popover-option" data-popover-action="sqrt" title="√">√</button>
            <button type="button" class="calc-popover-option" data-popover-action="cbrt" title="∛">∛</button>
            <button type="button" class="calc-popover-option" data-popover-action="nthroot" title="ⁿ√□">ⁿ√□</button>
        `;
    } else {
        return;
    }

    const wrapRect = wrap.getBoundingClientRect();
    const btnRect = anchorBtn.getBoundingClientRect();
    const centerX = btnRect.left - wrapRect.left + btnRect.width / 2;
    const topY = btnRect.top - wrapRect.top;

    // Clamp horizontally so popover never overflows left/right edges of keypad card
    const clampedX = Math.max(66, Math.min(wrapRect.width - 66, centerX));
    popover.style.left = `${clampedX}px`;
    popover.style.top = `${Math.max(48, topY)}px`;
    popover.classList.remove('hidden');
}

function initCalcLongPressPopovers() {
    const wrap = document.getElementById('calcButtons');
    const popover = document.getElementById('calcKeyPopover');
    if (!wrap || !popover) return;

    let timerId = null;
    let startX = 0;
    let startY = 0;
    let activeBtn = null;
    let isPopoverOpenFromHold = false;
    let hoveredOption = null;

    const clearHoverState = () => {
        if (hoveredOption) {
            hoveredOption.classList.remove('is-hovered');
            hoveredOption = null;
        }
    };

    const clearTimer = () => {
        if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
        }
        activeBtn = null;
    };

    const getOptionAtPoint = (x, y) => {
        if (typeof document.elementFromPoint !== 'function') return null;
        const el = document.elementFromPoint(x, y);
        return (el && typeof el.closest === 'function')
            ? el.closest('#calcKeyPopover [data-popover-action]')
            : null;
    };

    wrap.addEventListener('pointerdown', (e) => {
        if (e.target.closest('#calcKeyPopover')) return;
        const btn = e.target.closest('.calc-key.has-longpress');
        if (!btn) {
            closeCalcKeyPopover();
            isPopoverOpenFromHold = false;
            clearHoverState();
            return;
        }

        clearTimer();
        clearHoverState();
        isPopoverOpenFromHold = false;
        activeBtn = btn;
        startX = e.clientX;
        startY = e.clientY;
        const kind = btn.dataset.longpress;

        timerId = setTimeout(() => {
            if (!activeBtn) return;
            suppressLongPressClickBtn = activeBtn;
            showCalcKeyPopover(activeBtn, kind);
            isPopoverOpenFromHold = true;
            triggerKeypadHaptic();
            timerId = null;
            setTimeout(() => {
                if (suppressLongPressClickBtn === btn) {
                    suppressLongPressClickBtn = null;
                }
            }, 800);
        }, 350);
    });

    document.addEventListener('pointermove', (e) => {
        if (timerId !== null && !isPopoverOpenFromHold) {
            if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) {
                clearTimer();
            }
            return;
        }

        if (isPopoverOpenFromHold && !popover.classList.contains('hidden')) {
            const opt = getOptionAtPoint(e.clientX, e.clientY);
            if (opt !== hoveredOption) {
                clearHoverState();
                if (opt) {
                    hoveredOption = opt;
                    hoveredOption.classList.add('is-hovered');
                    triggerHapticSelection();
                }
            }
        }
    });

    document.addEventListener('pointerup', (e) => {
        clearTimer();
        if (!isPopoverOpenFromHold) return;
        const selectedOpt = getOptionAtPoint(e.clientX, e.clientY) || hoveredOption;
        isPopoverOpenFromHold = false;
        clearHoverState();

        if (selectedOpt && !popover.classList.contains('hidden')) {
            const action = selectedOpt.dataset.popoverAction;
            closeCalcKeyPopover();
            triggerKeypadHaptic();
            handleCalcButton(action);
        }
    });

    const cancelHold = () => {
        clearTimer();
        isPopoverOpenFromHold = false;
        clearHoverState();
    };
    wrap.addEventListener('pointercancel', cancelHold);
    document.addEventListener('pointercancel', cancelHold);

    wrap.addEventListener('contextmenu', (e) => {
        if (e.target.closest('.calc-key.has-longpress')) {
            e.preventDefault();
        }
    });

    popover.addEventListener('click', (e) => {
        const opt = e.target.closest('[data-popover-action]');
        if (!opt) return;
        e.stopPropagation();
        const action = opt.dataset.popoverAction;
        closeCalcKeyPopover();
        isPopoverOpenFromHold = false;
        clearHoverState();
        triggerKeypadHaptic();
        handleCalcButton(action);
    });

    document.addEventListener('pointerdown', (e) => {
        if (!popover.classList.contains('hidden') && !e.target.closest('#calcKeyPopover') && !e.target.closest('.calc-key.has-longpress')) {
            closeCalcKeyPopover();
            isPopoverOpenFromHold = false;
            clearHoverState();
        }
    });
}

function initCalcDisplaySwipe() {
    const displayEl = document.querySelector('.calc-display-chassis');
    if (!displayEl) return;

    const SWIPE_STEP_PX = 18;
    let swipeState = null;
    let suppressNextClick = false;

    displayEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target && typeof e.target.closest === 'function' && e.target.closest('button')) return;
        swipeState = {
            startX: e.clientX,
            startY: e.clientY,
            lastStepX: e.clientX,
            swiped: false
        };
    });

    const handleMove = (e) => {
        if (!swipeState) return;
        const dxTotal = e.clientX - swipeState.startX;
        const dyTotal = e.clientY - swipeState.startY;
        if (!swipeState.swiped && Math.abs(dyTotal) > Math.abs(dxTotal) && Math.abs(dyTotal) > 14) {
            swipeState = null;
            return;
        }

        let stepDx = e.clientX - swipeState.lastStepX;
        while (Math.abs(stepDx) >= SWIPE_STEP_PX) {
            swipeState.swiped = true;
            if (stepDx > 0) {
                if (window.VisualMathEditor && typeof VisualMathEditor.navigateRight === 'function') {
                    VisualMathEditor.navigateRight();
                }
                swipeState.lastStepX += SWIPE_STEP_PX;
                stepDx -= SWIPE_STEP_PX;
            } else {
                if (window.VisualMathEditor && typeof VisualMathEditor.navigateLeft === 'function') {
                    VisualMathEditor.navigateLeft();
                }
                swipeState.lastStepX -= SWIPE_STEP_PX;
                stepDx += SWIPE_STEP_PX;
            }
        }
    };

    const endSwipe = () => {
        if (!swipeState) return;
        if (swipeState.swiped) {
            suppressNextClick = true;
            setTimeout(() => { suppressNextClick = false; }, 80);
        }
        swipeState = null;
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', endSwipe);
    window.addEventListener('pointercancel', endSwipe);

    displayEl.addEventListener('click', (e) => {
        if (suppressNextClick) {
            e.preventDefault();
            e.stopPropagation();
            suppressNextClick = false;
        }
    }, true);
}

function handleCalcButton(action, value) {
    if (action !== 'equals' && action !== 'navLeft' && action !== 'navRight') {
        calcState.stepsRevealed = false;
    }
    if (window.VisualMathEditor) {
        switch (action) {
            case 'num':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertToken(value);
                break;
            case 'decimal':
                if (calcState.justCalculated) { VisualMathEditor.clear(); VisualMathEditor.insertToken('0'); calcState.justCalculated = false; }
                VisualMathEditor.insertToken('.');
                break;
            case 'op':
                calcState.justCalculated = false;
                if (!VisualMathEditor.insertToken(' ' + value + ' ')) {
                    showInvalidFormatToast();
                }
                break;
            case 'openParen':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertToken('(');
                break;
            case 'closeParen':
                calcState.justCalculated = false;
                VisualMathEditor.insertToken(')');
                break;
            case 'parens':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                if (typeof VisualMathEditor.insertSmartParen === 'function') {
                    VisualMathEditor.insertSmartParen();
                } else {
                    VisualMathEditor.insertToken('(');
                }
                break;
            case 'sin':
            case 'cos':
            case 'tan':
            case 'cot':
            case 'asin':
            case 'acos':
            case 'atan':
            case 'ln':
            case 'log':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertToken(action + '(');
                break;
            case 'sqrt':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertRadical();
                break;
            case 'cbrt':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                if (typeof VisualMathEditor.insertNthRoot === 'function') {
                    VisualMathEditor.insertNthRoot('3');
                } else {
                    VisualMathEditor.insertToken('cbrt(');
                }
                break;
            case 'nthroot':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                if (typeof VisualMathEditor.insertNthRoot === 'function') {
                    VisualMathEditor.insertNthRoot();
                } else {
                    VisualMathEditor.insertToken('nthRoot(');
                }
                break;
            case 'square':
                calcState.justCalculated = false;
                if (!VisualMathEditor.insertExponent('2')) {
                    showInvalidFormatToast();
                }
                break;
            case 'pow':
                calcState.justCalculated = false;
                if (!VisualMathEditor.insertExponent()) {
                    showInvalidFormatToast();
                }
                break;
            case 'fraction':
                calcState.justCalculated = false;
                VisualMathEditor.insertFraction();
                break;
            case 'mixedFraction':
                calcState.justCalculated = false;
                VisualMathEditor.insertMixedFraction();
                break;
            case 'factorial':
                calcState.justCalculated = false;
                VisualMathEditor.insertToken('!');
                break;
            case 'abs':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertToken('abs(');
                break;
            case 'pi':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertToken('pi');
                break;
            case 'e':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertToken('e');
                break;
            case 'ans':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertToken('ans');
                break;
            case 'percent':
                calcState.justCalculated = false;
                if (!VisualMathEditor.insertToken('%')) {
                    showInvalidFormatToast();
                }
                break;
            case 'var':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                VisualMathEditor.insertToken(String(value || ''));
                break;
            case 'eqChar':
                if (calcState.justCalculated) { VisualMathEditor.clear(); calcState.justCalculated = false; }
                if (typeof VisualMathEditor.insertEquals === 'function') {
                    VisualMathEditor.insertEquals();
                } else {
                    VisualMathEditor.insertToken(' = ');
                }
                break;
            case 'angleToggle':
                setAngleMode(calcState.angleMode === 'DEG' ? 'RAD' : 'DEG');
                break;
            case 'negate':
                calcState.justCalculated = false;
                VisualMathEditor.toggleSign();
                break;
            case 'navLeft':
                calcState.justCalculated = false;
                VisualMathEditor.navigateLeft();
                updateCalcDisplay(false);
                break;
            case 'navRight':
                calcState.justCalculated = false;
                VisualMathEditor.navigateRight();
                updateCalcDisplay(false);
                break;
            case 'del':
            case 'backspace':
                calcState.justCalculated = false;
                lastBackspaceDidDelete = VisualMathEditor.deleteAtomic();
                break;
            case 'ac':
            case 'clear':
            case 'allClear':
                VisualMathEditor.clear();
                calcState.expression = '';
                calcState.result = '';
                calcState.justCalculated = false;
                calcState.stepsRevealed = false;
                calcState.showingFraction = false;
                updateCalcDisplay(false);
                updateSolverOrGraph('');
                break;
            case 'equals':
                evaluateCalc();
                lockScrollTop();
                return;
        }
        return;
    }

    const exprEl = document.getElementById('calcExpression');
    const resEl = document.getElementById('calcResult');

    switch (action) {
        case 'num':
            if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
            calcState.expression += value;
            break;
        case 'decimal':
            if (calcState.justCalculated) { calcState.expression = '0'; calcState.justCalculated = false; }
            calcState.expression += '.';
            break;
        case 'op':
            calcState.justCalculated = false;
            calcState.expression += ' ' + value + ' ';
            break;
        case 'openParen':
            if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
            calcState.expression += '(';
            break;
        case 'closeParen':
            calcState.expression += ')';
            break;
        case 'parens': {
            if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
            let bal = 0;
            for (const ch of calcState.expression) {
                if (ch === '(') bal++;
                else if (ch === ')' && bal > 0) bal--;
            }
            const trimmed = calcState.expression.trimEnd();
            const lastCh = trimmed.slice(-1);
            const isOpOrOpen = !trimmed || ['(', '+', '-', '*', '/', '^', '×', '÷', '−', ','].includes(lastCh);
            calcState.expression += (bal > 0 && !isOpOrOpen) ? ')' : '(';
            break;
        }
        case 'sin': appendFunc('sin('); break;
        case 'cos': appendFunc('cos('); break;
        case 'tan': appendFunc('tan('); break;
        case 'cot': appendFunc('cot('); break;
        case 'ln':  appendFunc('ln('); break;
        case 'log': appendFunc('log('); break;
        case 'sqrt': appendFunc('sqrt('); break;
        case 'square':
            wrapNegativeBaseIfNeeded();
            calcState.expression += '^2';
            break;
        case 'pow':
            wrapNegativeBaseIfNeeded();
            calcState.expression += '^';
            break;
        case 'fraction':
            if (calcState.justCalculated) {
                // If result is shown, toggle or format result as fraction!
                const num = parseFloat(calcState.result);
                if (isFinite(num) && window.MathCore && MathCore.toFraction) {
                    const frac = MathCore.toFraction(num);
                    if (frac && frac.d > 1) {
                        if (calcState.showingFraction) {
                            calcState.result = String(frac.decimal);
                            calcState.showingFraction = false;
                        } else {
                            calcState.result = `${frac.n}/${frac.d}`;
                            calcState.showingFraction = true;
                        }
                        updateCalcDisplay(false);
                        updateSolverOrGraph(calcState.expression);
                        return;
                    }
                }
            } else {
                const matchNum = calcState.expression.match(/([0-9.]+)$/);
                if (matchNum) {
                    const n = matchNum[1];
                    calcState.expression = calcState.expression.slice(0, -n.length) + `(${n}/`;
                } else if (!calcState.expression || /[+*×÷/(\^-\s]$/.test(calcState.expression)) {
                    calcState.expression += '(';
                } else {
                    calcState.expression += '/';
                }
            }
            break;
        case 'factorial':
            calcState.expression += '!';
            break;
        case 'pi':
            if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
            calcState.expression += 'pi';
            break;
        case 'e':
            if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
            calcState.expression += 'e';
            break;
        case 'ans':
            if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
            calcState.expression += 'ans';
            break;
        case 'percent':
            calcState.expression += '%';
            break;
        case 'var':
            if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
            calcState.expression += String(value || '');
            break;
        case 'eqChar':
            if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
            if (!calcState.expression.includes('=')) {
                calcState.expression += ' = ';
            }
            break;
        case 'negate':
            toggleSign();
            break;
        case 'del':
        case 'backspace': {
            calcState.justCalculated = false;
            const prevExpr = calcState.expression;
            calcState.expression = calcState.expression.trimEnd();
            if (calcState.expression.endsWith(' ')) {
                calcState.expression = calcState.expression.slice(0, -3);
            } else {
                calcState.expression = calcState.expression.slice(0, -1);
            }
            lastBackspaceDidDelete = calcState.expression !== prevExpr;
            break;
        }
        case 'ac':
        case 'clear':
        case 'allClear':
            calcState.expression = '';
            calcState.result = '0';
            calcState.justCalculated = false;
            calcState.showingFraction = false;
            updateSolverOrGraph('');
            break;
        case 'equals':
            evaluateCalc();
            lockScrollTop();
            return;
    }

    if (action !== 'equals') {
        calcState.result = '';
        calcState.justCalculated = false;
        updateCalcDisplay(false);
        updateSolverOrGraph(calcState.expression);
    }
}

let suppressBackspaceClickBtn = null;
let lastBackspaceDidDelete = false;

function initBackspaceHoldRepeat() {
    const btns = document.getElementById('calcButtons');
    if (!btns) return;

    const HOLD_DELAY_MS = 400;
    const REPEAT_INTERVAL_MS = 75;
    let holdTimer = null;
    let repeatTimer = null;
    let activeBtn = null;

    const performAtomicDelete = () => {
        if (typeof closeCalcKeyPopover === 'function') closeCalcKeyPopover();
        lastBackspaceDidDelete = false;
        handleCalcButton('backspace');
        if (lastBackspaceDidDelete) {
            triggerKeypadHaptic();
            return true;
        }
        return false;
    };

    const stopHold = (targetBtn) => {
        if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
        }
        if (repeatTimer) {
            clearInterval(repeatTimer);
            repeatTimer = null;
        }
        const btnToClear = targetBtn || activeBtn;
        if (btnToClear) {
            btnToClear.classList.remove('is-repeating');
            setTimeout(() => {
                if (suppressBackspaceClickBtn === btnToClear) {
                    suppressBackspaceClickBtn = null;
                }
            }, 60);
        }
        activeBtn = null;
    };

    const backspaceButtons = btns.querySelectorAll('.calc-key[data-action="backspace"], .calc-key[data-action="del"]');
    backspaceButtons.forEach(btn => {
        btn.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;

            stopHold();
            activeBtn = btn;
            suppressBackspaceClickBtn = btn;

            // Instant single atomic delete on press; skip repeat timer if expression is already empty.
            if (!performAtomicDelete()) return;

            holdTimer = setTimeout(() => {
                holdTimer = null;
                if (activeBtn !== btn) return;
                btn.classList.add('is-repeating');
                if (!performAtomicDelete()) {
                    stopHold(btn);
                    return;
                }
                repeatTimer = setInterval(() => {
                    if (activeBtn !== btn || !document.body.contains(btn)) {
                        stopHold(btn);
                        return;
                    }
                    if (!performAtomicDelete()) {
                        stopHold(btn);
                    }
                }, REPEAT_INTERVAL_MS);
            }, HOLD_DELAY_MS);
        });

        ['pointerup', 'pointerleave', 'pointercancel'].forEach(evtName => {
            btn.addEventListener(evtName, () => {
                if (activeBtn === btn) {
                    stopHold(btn);
                }
            });
        });
    });

    window.addEventListener('pointerup', () => {
        if (activeBtn) stopHold(activeBtn);
    });
    window.addEventListener('pointercancel', () => {
        if (activeBtn) stopHold(activeBtn);
    });
    window.addEventListener('blur', () => stopHold());
}

/**
 * Automatically wrap negative base in parentheses when applying power (^ or ^2)
 * e.g. -3 followed by x² becomes (-3)^2 which evaluates to 9 instead of -9
 */
function wrapNegativeBaseIfNeeded() {
    if (calcState.justCalculated) {
        let res = String(calcState.result).trim();
        calcState.justCalculated = false;
        if (res.startsWith('-')) {
            calcState.expression = `(${res})`;
            return;
        }
    }

    let expr = calcState.expression.trimEnd();
    if (!expr) return;
    if (/\(-[0-9.]+\)$/.test(expr)) return;

    // Check if expression ends with unary negative number or variable
    const match = expr.match(/(^|[+*/(,]\s*)-\s*([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)$/);
    if (match) {
        const prefix = match[1] || '';
        const base = match[2];
        const beforeMatch = expr.slice(0, expr.length - match[0].length);
        calcState.expression = beforeMatch + prefix + `(-${base})`;
    }
}

/**
 * Cleanly toggle sign (±) between X and (-X), or -X and X
 */
function toggleSign() {
    if (calcState.justCalculated) {
        let val = String(calcState.result).trim();
        calcState.justCalculated = false;
        if (val.startsWith('-')) {
            calcState.expression = val.slice(1);
        } else if (val.startsWith('(-') && val.endsWith(')')) {
            calcState.expression = val.slice(2, -1);
        } else if (val !== '0') {
            calcState.expression = `(-${val})`;
        }
        calcState.result = calcState.expression;
        updateCalcDisplay(false);
        return;
    }

    let expr = calcState.expression.trim();
    if (!expr) {
        calcState.expression = '(-';
        return;
    }

    // If ends with (-number) -> unwrap to number
    if (/\(-([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)\)$/.test(expr)) {
        calcState.expression = expr.replace(/\(-([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)\)$/, '$1');
        return;
    }

    // If entire expression is -(...) -> unwrap to ...
    if (expr.startsWith('-(') && expr.endsWith(')')) {
        calcState.expression = expr.slice(2, -1);
        return;
    }

    // If expression ends with unary negative: -number -> toggle to number
    const negMatch = expr.match(/(^|[+*/(,]\s*)-\s*([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)$/);
    if (negMatch) {
        const prefix = negMatch[1] || '';
        const base = negMatch[2];
        const beforeMatch = expr.slice(0, expr.length - negMatch[0].length);
        calcState.expression = beforeMatch + prefix + base;
        return;
    }

    // If expression ends with a positive number/identifier:
    const posMatch = expr.match(/(^|[+*/(,]\s*)([0-9.]+(?:e[+-]?[0-9]+)?|[a-zA-Z_\u0370-\u03FF]+)$/);
    if (posMatch) {
        const prefix = posMatch[1] || '';
        const base = posMatch[2];
        const beforeMatch = expr.slice(0, expr.length - posMatch[0].length);
        calcState.expression = beforeMatch + prefix + `(-${base})`;
        return;
    }

    // Fallback: wrap whole expr
    calcState.expression = '-(' + expr + ')';
}

let lastCalcIsError = false;

/**
 * Update Calculator screen with dynamic font size, angle diagnostics, and error styling
 */
function updateCalcDisplay(isError = false) {
    lastCalcIsError = Boolean(isError);
    const resEl = document.getElementById('calcResult');
    const exprEl = document.getElementById('calcExpression');
    const angleWarnEl = document.getElementById('calcAngleWarning');
    const chassisEl = typeof document.querySelector === 'function' ? document.querySelector('.calc-display-chassis') : null;
    if (!resEl || !exprEl) return;

    if (!window.VisualMathEditor) {
        exprEl.textContent = formatExprDisplay(calcState.expression) || '\u00A0';
    }

    const lang = getActiveLang();

    if (angleWarnEl) {
        const diag = (calcState.expression && window.GuideBot && typeof GuideBot.diagnoseAngleMode === 'function')
            ? GuideBot.diagnoseAngleMode(calcState.expression, calcState.angleMode, '', lang)
            : null;
        if (diag) {
            angleWarnEl.classList.remove('hidden');
            angleWarnEl.innerHTML = `
                <span class="calc-angle-warn-text">${escHtml(diag.currentMode)} → ${escHtml(diag.suggestedMode)}?</span>
                <button type="button" class="calc-angle-switch-btn" data-suggested-mode="${escHtml(diag.suggestedMode)}">${escHtml(diag.buttonLabel)}</button>
            `;
            const switchBtn = angleWarnEl.querySelector('.calc-angle-switch-btn');
            if (switchBtn) {
                switchBtn.addEventListener('click', () => {
                    setAngleMode(switchBtn.dataset.suggestedMode || diag.suggestedMode, true);
                });
            }
        } else {
            angleWarnEl.classList.add('hidden');
            angleWarnEl.innerHTML = '';
        }
    }

    const isEmpty = (window.VisualMathEditor && typeof VisualMathEditor.isEmpty === 'function')
        ? VisualMathEditor.isEmpty()
        : !String(calcState.expression || '').trim();

    if (isEmpty && !isError) {
            const placeholderText = window.I18n
            ? I18n.t('calcPlaceholder', ui('u201', 'Enter a math expression...', 'Bir riyazi misal daxil edin...', (typeof lang !== 'undefined' ? lang : undefined)))
            : (ui('u201', 'Enter a math expression...', 'Bir riyazi misal daxil edin...', (typeof lang !== 'undefined' ? lang : undefined)));
        if (chassisEl) chassisEl.classList.remove('is-result-mode', 'is-error-mode');
        exprEl.classList.remove('hidden');
        resEl.classList.remove('hidden', 'is-error', 'text-medium', 'text-long');
        resEl.classList.add('is-placeholder');
        resEl.textContent = placeholderText;
        return;
    }

    resEl.classList.remove('is-placeholder');

    // Writing mode: until ↵ is pressed, show ONLY the expression with cursor and hide live/preliminary result
    if (!isError && !calcState.justCalculated) {
        if (chassisEl) chassisEl.classList.remove('is-result-mode', 'is-error-mode');
        exprEl.classList.remove('hidden');
        resEl.classList.remove('is-error', 'text-medium', 'text-long');
        resEl.classList.add('hidden');
        resEl.textContent = '';
        return;
    }

    if (isError) {
        if (chassisEl) {
            chassisEl.classList.remove('is-result-mode', 'is-error-mode');
        }
        exprEl.classList.remove('hidden');
        resEl.classList.remove('is-error', 'text-medium', 'text-long');
        resEl.classList.add('hidden');
        resEl.textContent = '';
        if (calcState.result) showAppToast(calcState.result);
        return;
    }

    // Result mode (after ↵): hide expression and show ONLY decimal/text result in large typography (never vulgar fraction)
    if (chassisEl) {
        chassisEl.classList.remove('is-error-mode');
        chassisEl.classList.add('is-result-mode');
    }
    exprEl.classList.add('hidden');
    resEl.classList.remove('hidden', 'is-error', 'text-medium', 'text-long');

    let plainResult = calcState.result || '';
    const fracOnlyMatch = plainResult.match(/^\s*([−-]?\s*\d+)\s*\/\s*(\d+)\s*$/);
    if (fracOnlyMatch) {
        const num = Number(fracOnlyMatch[1].replace('−', '-').replace(/\s+/g, ''));
        const den = Number(fracOnlyMatch[2]);
        if (isFinite(num) && isFinite(den) && den !== 0) {
            plainResult = formatNumber(num / den);
        }
    }
    const displayResult = isThousandsEnabled ? applyThousandsGrouping(plainResult) : plainResult;
    resEl.textContent = displayResult;

    const len = displayResult.length;
    if (len > 18) {
        resEl.classList.add('text-long');
    } else if (len > 10) {
        resEl.classList.add('text-medium');
    }
}

function applyThousandsGrouping(valStr) {
    const s = String(valStr || '');
    if (!/^[−-]?\d+(\.\d+)?$/.test(s)) return s;
    const sign = (s[0] === '−' || s[0] === '-') ? s[0] : '';
    const unsigned = sign ? s.slice(1) : s;
    const parts = unsigned.split('.');
    if (parts[0].length >= 4) {
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
    }
    return sign + parts.join('.');
}

function appendFunc(fn) {
    if (calcState.justCalculated) { calcState.expression = ''; calcState.justCalculated = false; }
    calcState.expression += fn;
}

function evaluateCalc() {
    if (!calcState.expression.trim()) return;
    const lang = (window.I18n && typeof I18n.getLanguage === 'function')
        ? I18n.getLanguage()
        : ((typeof localStorage !== 'undefined' && localStorage.getItem('math_engine_az_lang')) || 'az');
    try {
        const inputKind = (window.MathCore && typeof MathCore.detectExpressionKind === 'function')
            ? MathCore.detectExpressionKind(calcState.expression)
            : 'numeric';

        if (inputKind === 'equation' || inputKind === 'symbolic') {
            const solved = (window.StepSolver && typeof StepSolver.solve === 'function')
                ? StepSolver.solve(calcState.expression, calcState.angleMode)
                : null;
            if (!solved || solved.error) {
                throw new Error((solved && solved.error) || I18n.t('errCouldNotSolve'));
            }
            const summary = solved.finalResult || calcState.expression;
            addToHistory(window.I18n ? I18n.t('tabCalculator', 'Kalkulyator') : 'Kalkulyator', calcState.expression, summary);
            calcState.result = summary;
            calcState.justCalculated = true;
            calcState.stepsRevealed = true;
            calcState.showingFraction = false;
            updateCalcDisplay(false);
            updateSolverOrGraph(calcState.expression);
            return;
        }

        const result = evalMathExpr(calcState.expression);
        if (result === null || result === undefined || isNaN(result)) {
            throw new Error(window.I18n ? I18n.t('errInvalidSyntax') : (ui('u202', 'Evaluation failed', 'Hesablana bilmədi', (typeof lang !== 'undefined' ? lang : undefined))));
        }
        const display = formatNumber(result);
        addToHistory(window.I18n ? I18n.t('tabCalculator', 'Kalkulyator') : 'Kalkulyator', calcState.expression, display);
        if (window.MathCore && MathCore.HistoryStore) {
            MathCore.HistoryStore.setAns(result);
        }
        calcState.result = display;
        calcState.justCalculated = true;
        calcState.stepsRevealed = true;
        calcState.showingFraction = false;
        updateCalcDisplay(false);
        updateSolverOrGraph(calcState.expression);
    } catch (err) {
        const errMsg = (err && err.message) || (window.I18n ? I18n.t('errorGeneric') : (ui('u203', 'Error', 'Xəta', (typeof lang !== 'undefined' ? lang : undefined))));
        calcState.result = '';
        calcState.justCalculated = false;
        calcState.stepsRevealed = false;
        updateCalcDisplay(false);
        updateSolverOrGraph(calcState.expression);
        showAppToast(errMsg);
    }
}

function evalMathExpr(expr) {
    if (window.MathCore && typeof MathCore.evaluate === 'function') {
        const lang = (window.I18n && typeof I18n.getLanguage === 'function')
            ? I18n.getLanguage()
            : ((typeof localStorage !== 'undefined' && localStorage.getItem('math_engine_az_lang')) || 'az');
        return MathCore.evaluate(expr, {
            angleMode: calcState.angleMode,
            ans: (MathCore.HistoryStore && typeof MathCore.HistoryStore.getAns === 'function') ? MathCore.HistoryStore.getAns() : 0,
            lang: lang
        });
    }
    throw new Error(I18n.t('errMathCoreMissing'));
}

function formatNumber(n) {
    if (typeof n !== 'number') {
        const p = parseFloat(n);
        if (isNaN(p)) return String(n);
        n = p;
    }
    if (window.MathCore && typeof MathCore.cleanPrecision === 'function') {
        n = MathCore.cleanPrecision(n);
    }
    if (!isFinite(n)) return n > 0 ? '∞' : '-∞';
    if (Math.abs(n) < 1e-12) return '0';
    if (Number.isInteger(n) && Math.abs(n) < 1e15) return n.toString();

    if (Math.abs(n) > 1e15 || (Math.abs(n) < 1e-6 && n !== 0)) {
        return n.toExponential(Math.min(currentPrecision, 6)).replace(/\.?0+e/, 'e');
    }
    return n.toFixed(currentPrecision).replace(/\.?0+$/, '');
}

function formatExprDisplay(expr) {
    return expr
        .replace(/\*/g, '×')
        .replace(/\//g, '÷')
        .replace(/pi/g, 'π')
        .replace(/sqrt/g, '√')
        .replace(/log10/g, 'log₁₀');
}

/* ==========================================================
   5. GEOMETRY
   ========================================================== */
function locLabel(val) {
    if (val && typeof val === 'object') {
        const l = getActiveLang();
        return (l === 'az' ? (val.az || val.en) : (val[l] || val.en || val.az));
    }
    return String(val || '');
}

const shapes = {
    circle: {
        name: { az: 'Dairə', en: 'Circle' },
        modes: [
            { id: 'r', label: { az: 'Radius verilir', en: 'Given radius' }, inputs: [{id:'r', label:{ az: 'Radius (r)', en: 'Radius (r)' }}] }
        ]
    },
    square: {
        name: { az: 'Kvadrat', en: 'Square' },
        modes: [
            { id: 'a', label: { az: 'Tərəf verilir', en: 'Given side' }, inputs: [{id:'a', label:{ az: 'Tərəf (a)', en: 'Side (a)' }}] }
        ]
    },
    rectangle: {
        name: { az: 'Düzbucaqlı', en: 'Rectangle' },
        modes: [
            { id: 'ab', label: { az: 'Tərəflər verilir', en: 'Given sides' }, inputs: [{id:'a', label:{ az: 'Tərəf a', en: 'Side a' }}, {id:'b', label:{ az: 'Tərəf b', en: 'Side b' }}] }
        ]
    },
    triangle: {
        name: { az: 'Üçbucaq', en: 'Triangle' },
        modes: [
            { id: 'bh', label: { az: 'Əsas və hündürlük', en: 'Base & height' }, inputs: [{id:'base', label:{ az: 'Əsas (a)', en: 'Base (a)' }}, {id:'h', label:{ az: 'Hündürlük (h)', en: 'Height (h)' }}] },
            { id: 'heron', label: { az: '3 tərəf (Heron)', en: '3 sides (Heron)' }, inputs: [{id:'a', label:{ az: 'Tərəf a', en: 'Side a' }}, {id:'b', label:{ az: 'Tərəf b', en: 'Side b' }}, {id:'c', label:{ az: 'Tərəf c', en: 'Side c' }}] },
            { id: 'right', label: { az: 'Düzbucaqlı: 2 katet', en: 'Right: 2 legs' }, inputs: [{id:'a', label:{ az: 'Katet a', en: 'Leg a' }}, {id:'b', label:{ az: 'Katet b', en: 'Leg b' }}] },
            { id: 'right_hyp', label: { az: 'Düzbucaqlı: Katet və hipotenuz', en: 'Right: Leg & hypotenuse' }, inputs: [{id:'a', label:{ az: 'Katet (a)', en: 'Leg (a)' }}, {id:'c', label:{ az: 'Hipotenuz (c)', en: 'Hypotenuse (c)' }}] }
        ]
    },
    trapezoid: {
        name: { az: 'Trapesiya', en: 'Trapezoid' },
        modes: [
            { id: 'abh', label: { az: 'Əsaslar və hündürlük', en: 'Bases & height' }, inputs: [{id:'a', label:{ az: 'Üst əsas (a)', en: 'Top base (a)' }}, {id:'b', label:{ az: 'Alt əsas (b)', en: 'Bottom base (b)' }}, {id:'h', label:{ az: 'Hündürlük (h)', en: 'Height (h)' }}] }
        ]
    },
    cube: {
        name: { az: 'Kub', en: 'Cube' },
        modes: [
            { id: 'a', label: { az: 'Tərəf verilir', en: 'Given edge' }, inputs: [{id:'a', label:{ az: 'Til (a)', en: 'Edge (a)' }}] }
        ]
    },
    cuboid: {
        name: { az: 'Düzbucaqlı Paralelepiped', en: 'Rectangular Prism' },
        modes: [
            {
                id: 'abc',
                label: { az: 'Ölçülər (a, b, c)', en: 'Dimensions (a, b, c)' },
                inputs: [
                    { id: 'a', label: { az: 'Uzunluq (a)', en: 'Length (a)' } },
                    { id: 'b', label: { az: 'En (b)', en: 'Width (b)' } },
                    { id: 'c', label: { az: 'Hündürlük (c)', en: 'Height (c)' } }
                ]
            }
        ]
    },
    cylinder: {
        name: { az: 'Silindr', en: 'Cylinder' },
        modes: [
            { id: 'rh', label: { az: 'Radius və hündürlük', en: 'Radius & height' }, inputs: [{id:'r', label:{ az: 'Radius (r)', en: 'Radius (r)' }}, {id:'h', label:{ az: 'Hündürlük (h)', en: 'Height (h)' }}] }
        ]
    },
    sphere: {
        name: { az: 'Kürə', en: 'Sphere' },
        modes: [
            { id: 'r', label: { az: 'Radius verilir', en: 'Given radius' }, inputs: [{id:'r', label:{ az: 'Radius (r)', en: 'Radius (r)' }}] }
        ]
    },
    cone: {
        name: { az: 'Konus', en: 'Cone' },
        modes: [
            { id: 'rh', label: { az: 'Radius və hündürlük', en: 'Radius & height' }, inputs: [{id:'r', label:{ az: 'Radius (r)', en: 'Radius (r)' }}, {id:'h', label:{ az: 'Hündürlük (h)', en: 'Height (h)' }}] }
        ]
    },
    pyramid: {
        name: { az: 'Düzgün Dördbucaqlı Piramida', en: 'Square Pyramid' },
        modes: [
            {
                id: 'ah',
                label: { az: 'Oturacaq tərəfi və hündürlük', en: 'Base side & height' },
                inputs: [
                    { id: 'a', label: { az: 'Oturacağın tərəfi (a)', en: 'Base side (a)' } },
                    { id: 'h', label: { az: 'Hündürlük (h)', en: 'Height (h)' } }
                ]
            }
        ]
    },
    frustum: {
        name: { az: 'Kəsik Konus', en: 'Conical Frustum' },
        modes: [
            {
                id: 'Rrh',
                label: { az: 'Alt radius (R), üst radius (r) və hündürlük (h)', en: 'Bottom radius (R), top radius (r) & height (h)' },
                inputs: [
                    { id: 'R', label: { az: 'Alt radius (R)', en: 'Bottom radius (R)' } },
                    { id: 'r', label: { az: 'Üst radius (r)', en: 'Top radius (r)' } },
                    { id: 'h', label: { az: 'Hündürlük (h)', en: 'Height (h)' } }
                ]
            }
        ]
    },
    polygon: {
        name: { az: 'Düzgün Çoxbucaqlılar', en: 'Regular Polygons' },
        modes: [
            {
                id: 'na',
                label: { az: 'Tərəf sayı (n) və uzunluğu (a)', en: 'Sides (n) & side length (a)' },
                inputs: [
                    { id: 'n', label: { az: 'Tərəf sayı (n ≥ 3)', en: 'Number of sides (n ≥ 3)' }, isPolygonN: true },
                    { id: 'a', label: { az: 'Tərəf (a)', en: 'Side length (a)' } }
                ]
            }
        ]
    }
};

/* v1.9.7: attach 9-language geometry labels (tr/ru/de/fr/it/pl/es) from I18N table, keyed by English text */
(function localizeGeometryShapes() {
    const table = (typeof globalThis !== 'undefined' && globalThis.GEO_LABEL_I18N) ? globalThis.GEO_LABEL_I18N : null;
    if (!table) return;
    const apply = (obj) => {
        if (!obj || typeof obj.en !== 'string') return;
        const tr = table[obj.en];
        if (tr) Object.keys(tr).forEach((code) => { obj[code] = tr[code]; });
    };
    Object.keys(shapes).forEach((key) => {
        const shape = shapes[key];
        apply(shape.name);
        (shape.modes || []).forEach((mode) => {
            apply(mode.label);
            (mode.inputs || []).forEach((inp) => apply(inp.label));
        });
    });
})();

let currentShape = null;
let currentMode = null;

function initGeometry() {
    const shapeSelect = document.getElementById('shapeSelect');
    if (shapeSelect) {
        shapeSelect.addEventListener('change', () => onShapeSelect(false));
        if (!shapeSelect.value && shapeSelect.options && shapeSelect.options.length) shapeSelect.selectedIndex = 0;
        onShapeSelect(false);
    }
}

function onShapeSelect(preserveResults = false) {
    if (!preserveResults) {
        currentGeoViewMode = '3d';
    }
    const val = document.getElementById('shapeSelect').value;
    const modeDiv = document.getElementById('shapeInputMode');
    const inputsDiv = document.getElementById('shapeInputs');
    const calcBtn = document.getElementById('geoCalcBtn');
    const resultsDiv = document.getElementById('geoResults');

    if (!preserveResults) {
        resultsDiv.innerHTML = '';
    }

    if (!val || !shapes[val]) {
        modeDiv.style.display = 'none';
        inputsDiv.innerHTML = '';
        calcBtn.style.display = 'none';
        currentShape = null;
        updateGeometryDiagram();
        return;
    }

    currentShape = val;
    const shape = shapes[val];

    if (shape.modes.length > 1) {
        const modeLabel = window.I18n ? I18n.t('geoModeLabel', 'Hesablama üsulu:') : 'Hesablama üsulu:';
        modeDiv.style.display = 'block';
        modeDiv.innerHTML = `<label data-i18n="geoModeLabel">${escHtml(modeLabel)}</label>
            <select id="inputModeSelect">
                ${shape.modes.map(m => `<option value="${escHtml(m.id)}">${escHtml(locLabel(m.label))}</option>`).join('')}
            </select>`;
        const modeSelectEl = document.getElementById('inputModeSelect');
        if (modeSelectEl) modeSelectEl.addEventListener('change', onInputModeChange);
        currentMode = shape.modes[0].id;
    } else {
        modeDiv.style.display = 'none';
        currentMode = shape.modes[0].id;
    }

    renderShapeInputs();
    calcBtn.style.display = 'inline-flex';
    updateGeometryDiagram();
}

function onInputModeChange() {
    currentMode = document.getElementById('inputModeSelect').value;
    renderShapeInputs();
    document.getElementById('geoResults').innerHTML = '';
    updateGeometryDiagram();
}
window.onShapeSelect = onShapeSelect;
window.onInputModeChange = onInputModeChange;
window.updateGeometryDiagram = updateGeometryDiagram;

function renderShapeInputs() {
    const shape = shapes[currentShape];
    const mode = shape.modes.find(m => m.id === currentMode);
    if (!mode) return;

    const ph = window.I18n ? I18n.t('geoInputPlaceholder', ui('uGeoInputPlaceholder', 'Ex: 3, √3, 2√5, π/2', 'Məs: 3, √3, 2√5, π/2', (typeof lang !== 'undefined' ? lang : undefined))) : ui('uGeoInputPlaceholder', 'Ex: 3, √3, 2√5, π/2', 'Məs: 3, √3, 2√5, π/2', (typeof lang !== 'undefined' ? lang : undefined));

    document.getElementById('shapeInputs').innerHTML = mode.inputs.map(inp =>
        `<div class="input-group">
            <label>${escHtml(locLabel(inp.label))}</label>
            <input type="text" inputmode="text" autocomplete="off" id="geo_${inp.id}" placeholder="${escHtml(ph)}">
        </div>`
    ).join('');

    // Attach focus and input listeners so quick-symbol bar targets active input and 2D diagram updates live
    document.querySelectorAll('#shapeInputs input').forEach(input => {
        input.addEventListener('focus', () => {
            lastFocusedInput = input;
        });
        input.addEventListener('input', () => {
            updateGeometryDiagram();
        });
    });
    updateGeometryDiagram();
}

function insertGeoSymbol(sym) {
    let target = lastFocusedInput;
    const container = document.getElementById('shapeInputs');
    if (!target || !container || !container.contains(target)) {
        target = document.querySelector('#shapeInputs input');
    }
    if (!target) return;

    const start = target.selectionStart !== null ? target.selectionStart : target.value.length;
    const end = target.selectionEnd !== null ? target.selectionEnd : target.value.length;
    const val = target.value;
    target.value = val.substring(0, start) + sym + val.substring(end);
    target.selectionStart = target.selectionEnd = start + sym.length;
    target.focus();
    target.dispatchEvent(new Event('input', { bubbles: true }));
}

function calculateGeometry() {
    if (!currentShape) return;
    const shape = shapes[currentShape];
    const mode = shape.modes.find(m => m.id === currentMode);
    const vals = {};
    let valid = true;
    let errorMsg = '';

    const lang = getActiveLang();

    mode.inputs.forEach(inp => {
        const el = document.getElementById('geo_' + inp.id);
        const rawVal = el ? el.value.trim() : '';
        const lbl = locLabel(inp.label);
        if (!rawVal) {
            valid = false;
            errorMsg = ui('u204', 'Please fill in all fields.', 'Zəhmət olmasa bütün xanaları doldurun.', (typeof lang !== 'undefined' ? lang : undefined));
            return;
        }
        let v;
        try {
            v = (window.MathCore && typeof MathCore.evaluate === 'function')
                ? MathCore.evaluate(rawVal, { angleMode: 'DEG', lang })
                : parseFloat(rawVal);
        } catch (e) {
            valid = false;
            errorMsg = I18n.t('errorGeneric') + ' (' + lbl + '): ' + (e.message || I18n.t('errInvalidExpression'));
            return;
        }
        if (inp.isPolygonN) {
            if (isNaN(v) || !isFinite(v) || !Number.isInteger(v) || v < 3) {
                valid = false;
                errorMsg = lbl + (ui('u205', ' must be an integer ≥ 3.', ' ən azı 3 olan tam ədəd olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined)));
                return;
            }
        } else if (inp.allowZeroOrNeg) {
            if (isNaN(v) || !isFinite(v)) {
                valid = false;
                errorMsg = lbl + (ui('u206', ' must be a valid finite number or expression.', ' düzgün sonlu ədəd və ya riyazi ifadə olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined)));
                return;
            }
        } else if (isNaN(v) || !isFinite(v) || v <= 0) {
            valid = false;
            errorMsg = lbl + (ui('u207', ' must be a positive number or valid expression (> 0).', ' müsbət ədəd və ya düzgün riyazi ifadə olmalıdır (> 0).', (typeof lang !== 'undefined' ? lang : undefined)));
            return;
        }
        vals[inp.id] = v;
    });

    if (!valid) {
        showGeoResult(`<span class="error">${errorMsg || (ui('u208', 'Side length must be a positive number or valid expression.', 'Tərəfin uzunluğu müsbət ədəd və ya düzgün riyazi ifadə olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined)))}</span>`);
        return;
    }

    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : n => n;
    let results = [];
    const π = Math.PI;

    switch (currentShape) {
        case 'circle': {
            const r = vals.r;
            results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = π · r²', value: clean(π * r * r) });
            results.push({ label: ui('u210', 'Circumference', 'Çevrə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'C = 2 · π · r', value: clean(2 * π * r) });
            break;
        }
        case 'square': {
            const a = vals.a;
            results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = a²', value: clean(a * a) });
            results.push({ label: ui('u211', 'Perimeter', 'Perimetr', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'P = 4 · a', value: clean(4 * a) });
            results.push({ label: ui('u212', 'Diagonal', 'Diaqonal', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'd = a · √2', value: clean(a * Math.sqrt(2)) });
            break;
        }
        case 'rectangle': {
            const a = vals.a, b = vals.b;
            results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = a · b', value: clean(a * b) });
            results.push({ label: ui('u211', 'Perimeter', 'Perimetr', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'P = 2 · (a + b)', value: clean(2 * (a + b)) });
            results.push({ label: ui('u212', 'Diagonal', 'Diaqonal', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'd = √(a² + b²)', value: clean(Math.sqrt(a*a + b*b)) });
            break;
        }
        case 'triangle': {
            if (currentMode === 'bh') {
                const base = vals.base, h = vals.h;
                results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = (a · h) / 2', value: clean((base * h) / 2) });
            } else if (currentMode === 'heron') {
                const a = vals.a, b = vals.b, c = vals.c;
                if (a + b <= c || a + c <= b || b + c <= a) {
                    showGeoResult('<span class="error">' + (ui('u213', 'Cannot form a triangle with these sides (triangle inequality not satisfied).', 'Bu tərəflərlə üçbucaq qurmaq mümkün deyil (üçbucaq bərabərsizliyi ödənmir).', (typeof lang !== 'undefined' ? lang : undefined))) + '</span>');
                    return;
                }
                const s = (a + b + c) / 2;
                const area = Math.sqrt(s * (s-a) * (s-b) * (s-c));
                results.push({ label: ui('u214', 'Semiperimeter', 'Yarımperimetr', (typeof lang !== 'undefined' ? lang : undefined)), formula: 's = (a + b + c) / 2', value: clean(s) });
                results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = √(s·(s−a)·(s−b)·(s−c))', value: clean(area) });
                results.push({ label: ui('u211', 'Perimeter', 'Perimetr', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'P = a + b + c', value: clean(a + b + c) });
            } else if (currentMode === 'right') {
                const a = vals.a, b = vals.b;
                const hyp = Math.sqrt(a*a + b*b);
                results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = (a · b) / 2', value: clean((a * b) / 2) });
                results.push({ label: ui('u215', 'Hypotenuse', 'Hipotenuz', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'c = √(a² + b²)', value: clean(hyp) });
                results.push({ label: ui('u211', 'Perimeter', 'Perimetr', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'P = a + b + c', value: clean(a + b + hyp) });
            } else if (currentMode === 'right_hyp') {
                const a = vals.a, c = vals.c;
                if (a >= c) {
                    showGeoResult('<span class="error">' + I18n.t('errHypotenuse') + '</span>');
                    return;
                }
                const b = clean(Math.sqrt(c * c - a * a));
                const area = clean((a * b) / 2);
                const p = clean(a + b + c);
                const alpha = clean(Math.asin(a / c) * 180 / Math.PI);
                const beta = clean(90 - alpha);

                results.push({ label: ui('u216', 'Unknown leg (b)', 'Məchul katet (b)', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'b = √(c² − a²)', value: b });
                results.push({ label: ui('u211', 'Perimeter', 'Perimetr', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'P = a + b + c', value: p });
                results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = (a · b) / 2', value: area });
                results.push({ label: ui('u217', 'Angle α (opposite a)', 'Bucaq α (katet a qarşısı)', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'α = arcsin(a / c)', value: alpha, unit: '°' });
                results.push({ label: ui('u218', 'Angle β (opposite b)', 'Bucaq β (katet b qarşısı)', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'β = 90° − α', value: beta, unit: '°' });
            }
            break;
        }
        case 'trapezoid': {
            const a = vals.a, b = vals.b, h = vals.h;
            results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = ((a + b) · h) / 2', value: clean(((a + b) * h) / 2) });
            break;
        }
        case 'cube': {
            const res = MathCore.solidCube(vals.a);
            results.push({ label: ui('u219', 'Volume', 'Həcm', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'V = a³', value: res.volume });
            results.push({ label: ui('u220', 'Total Surface Area', 'Tam səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_tam = 6 · a²', value: res.totalArea });
            results.push({ label: ui('u221', 'Face Diagonal', 'Üz diaqonalı', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'd₁ = a · √2', value: res.faceDiagonal });
            results.push({ label: ui('u222', 'Space Diagonal', 'Fəza diaqonalı', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'd₂ = a · √3', value: res.spaceDiagonal });
            break;
        }
        case 'cuboid': {
            const res = MathCore.solidCuboid(vals.a, vals.b, vals.c);
            results.push({ label: ui('u219', 'Volume', 'Həcm', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'V = a · b · c', value: res.volume });
            results.push({ label: ui('u223', 'Lateral Surface Area', 'Yan səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_yan = 2 · (a + b) · c', value: res.lateralArea });
            results.push({ label: ui('u220', 'Total Surface Area', 'Tam səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_tam = 2 · (ab + bc + ac)', value: res.totalArea });
            results.push({ label: ui('u222', 'Space Diagonal', 'Fəza diaqonalı', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'd = √(a² + b² + c²)', value: res.spaceDiagonal });
            break;
        }
        case 'cylinder': {
            const res = MathCore.solidCylinder(vals.r, vals.h);
            results.push({ label: ui('u224', 'Base Area', 'Oturacağın sahəsi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_ot = π · r²', value: res.baseArea });
            results.push({ label: ui('u223', 'Lateral Surface Area', 'Yan səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_yan = 2 · π · r · h', value: res.lateralArea });
            results.push({ label: ui('u220', 'Total Surface Area', 'Tam səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_tam = 2 · π · r · (r + h)', value: res.totalArea });
            results.push({ label: ui('u219', 'Volume', 'Həcm', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'V = π · r² · h', value: res.volume });
            break;
        }
        case 'sphere': {
            const r = vals.r;
            results.push({ label: ui('u219', 'Volume', 'Həcm', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'V = (4/3) · π · r³', value: clean((4/3) * π * r * r * r) });
            results.push({ label: ui('u225', 'Surface Area', 'Səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = 4 · π · r²', value: clean(4 * π * r * r) });
            break;
        }
        case 'cone': {
            const res = MathCore.solidCone(vals.r, vals.h);
            results.push({ label: ui('u226', 'Slant Height', 'Çəpər hündürlük', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'l = √(r² + h²)', value: res.slantHeight });
            results.push({ label: ui('u224', 'Base Area', 'Oturacağın sahəsi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_ot = π · r²', value: res.baseArea });
            results.push({ label: ui('u223', 'Lateral Surface Area', 'Yan səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_yan = π · r · l', value: res.lateralArea });
            results.push({ label: ui('u220', 'Total Surface Area', 'Tam səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_tam = π · r · (r + l)', value: res.totalArea });
            results.push({ label: ui('u219', 'Volume', 'Həcm', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'V = (1/3) · π · r² · h', value: res.volume });
            break;
        }
        case 'pyramid': {
            const res = MathCore.solidPyramid(vals.a, vals.h);
            results.push({ label: ui('u226', 'Slant Height', 'Çəpər hündürlük', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'l = √(h² + (a/2)²)', value: res.slantHeight });
            results.push({ label: ui('u224', 'Base Area', 'Oturacağın sahəsi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_ot = a²', value: res.baseArea });
            results.push({ label: ui('u223', 'Lateral Surface Area', 'Yan səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_yan = 2 · a · l', value: res.lateralArea });
            results.push({ label: ui('u220', 'Total Surface Area', 'Tam səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_tam = a² + 2 · a · l', value: res.totalArea });
            results.push({ label: ui('u219', 'Volume', 'Həcm', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'V = (1/3) · a² · h', value: res.volume });
            break;
        }
        case 'frustum': {
            if (vals.R <= vals.r) {
                showGeoResult(`<span class="error">${ui('u227', 'Bottom radius (R) must be greater than top radius (r): R > r.', 'Alt radius (R) üst radiusdan (r) böyük olmalıdır: R > r.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`);
                return;
            }
            const res = MathCore.solidFrustum(vals.R, vals.r, vals.h);
            results.push({ label: ui('u226', 'Slant Height', 'Çəpər hündürlük', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'l = √(h² + (R − r)²)', value: res.slantHeight });
            results.push({ label: ui('u223', 'Lateral Surface Area', 'Yan səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_yan = π · (R + r) · l', value: res.lateralArea });
            results.push({ label: ui('u220', 'Total Surface Area', 'Tam səthi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S_tam = π · (R² + r² + (R + r) · l)', value: res.totalArea });
            results.push({ label: ui('u219', 'Volume', 'Həcm', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'V = (1/3) · π · h · (R² + Rr + r²)', value: res.volume });
            break;
        }
        case 'polygon': {
            const res = MathCore.regularPolygon(vals.n, vals.a);
            results.push({ label: ui('u228', 'Sum of interior angles', 'Daxili bucaqların cəmi', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'Σ = (n − 2) · 180°', value: res.interiorSum, unit: '°' });
            results.push({ label: ui('u229', 'Single interior angle', 'Bir daxili bucaq', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'α = (n − 2) · 180° / n', value: res.interiorAngle, unit: '°' });
            results.push({ label: ui('u230', 'Single exterior angle', 'Bir xarici bucaq', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'β = 360° / n', value: res.exteriorAngle, unit: '°' });
            results.push({ label: ui('u231', 'Number of diagonals', 'Diaqonalların sayı', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'D = n(n − 3) / 2', value: res.diagonals });
            results.push({ label: ui('u211', 'Perimeter', 'Perimetr', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'P = n · a', value: res.perimeter });
            results.push({ label: ui('u209', 'Area', 'Sahə', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'S = (n · a²) / (4 · tan(π / n))', value: res.area });
            break;
        }
    }

    const html = results.map(r =>
        `<div><span class="label">${escHtml(r.label)}:</span> <span class="value">${r.textValue !== undefined ? escHtml(r.textValue) : formatNumber(r.value)}${escHtml(r.unit || '')}</span></div>
         <span class="formula">${escHtml(r.formula)}</span>`
    ).join('');

    showGeoResult(html);
    updateGeometryDiagram();
    addToHistory(
        ui('u232', 'Geometry', 'Həndəsə', (typeof lang !== 'undefined' ? lang : undefined)),
        `${locLabel(shape.name)} (${locLabel(mode.label)})`,
        results.map(r => `${r.label} = ${r.textValue !== undefined ? r.textValue : formatNumber(r.value)}${r.unit || ''}`).join(', ')
    );
}

function showGeoResult(html) {
    document.getElementById('geoResults').innerHTML = html;
}

/* ==========================================================
   6. ALGEBRA — Quadratic, Linear Systems, Percent, Sequence
   ========================================================== */
function solveQuadratic() {
    const a = parseFloat(document.getElementById('qa').value);
    const b = parseFloat(document.getElementById('qb').value);
    const c = parseFloat(document.getElementById('qc').value);
    const out = document.getElementById('quadraticResult');

    if (isNaN(a) || isNaN(b) || isNaN(c)) {
        out.innerHTML = `<span class="error">${ui('u233', 'Please enter values for a, b, and c.', 'Zəhmət olmasa a, b, c qiymətlərini daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }
    if (a === 0) {
        out.innerHTML = `<span class="error">${ui('u234', 'a ≠ 0 is required (otherwise this is a linear equation).', 'a ≠ 0 olmalıdır (əks halda bu xətti tənlikdir).', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : n => n;
    const D = clean(b * b - 4 * a * c);
    let html = `<span class="formula">D = b² − 4ac = ${b}² − 4·${a}·${c} = ${formatNumber(D)}</span>`;
    const histBadge = ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined));

    if (D > 0) {
        const x1 = clean((-b + Math.sqrt(D)) / (2 * a));
        const x2 = clean((-b - Math.sqrt(D)) / (2 * a));
        html += `<div>${ui('u236', 'D &gt; 0 → two distinct real roots:', 'D &gt; 0 → iki fərqli həqiqi kök var:', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
        html += `<span class="formula">x₁ = (−b + √D) / 2a = ${formatNumber(x1)}</span>`;
        html += `<span class="formula">x₂ = (−b − √D) / 2a = ${formatNumber(x2)}</span>`;
        addToHistory(histBadge, `${a}x²+${b}x+${c}=0`, `x₁=${formatNumber(x1)}, x₂=${formatNumber(x2)}`);
    } else if (D === 0) {
        const x = clean(-b / (2 * a));
        html += `<div>${ui('u237', 'D = 0 → one repeated root:', 'D = 0 → bir kök (qoşa kök):', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
        html += `<span class="formula">x = −b / 2a = ${formatNumber(x)}</span>`;
        addToHistory(histBadge, `${a}x²+${b}x+${c}=0`, `x=${formatNumber(x)}`);
    } else {
        const real = clean(-b / (2 * a));
        const imag = clean(Math.sqrt(-D) / (2 * a));
        html += `<div>${ui('u238', 'D &lt; 0 → complex roots:', 'D &lt; 0 → kompleks köklər:', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
        html += `<span class="formula">x₁ = ${formatNumber(real)} + ${formatNumber(imag)}i</span>`;
        html += `<span class="formula">x₂ = ${formatNumber(real)} − ${formatNumber(imag)}i</span>`;
        addToHistory(histBadge, `${a}x²+${b}x+${c}=0`, `${formatNumber(real)}±${formatNumber(imag)}i`);
    }

    out.innerHTML = html;
}
window.solveQuadratic = solveQuadratic;
window.calculateGeometry = calculateGeometry;
window.evaluateCalc = evaluateCalc;

/* ---------- Linear 2x2 ---------- */
function solveLinear2() {
    const a1 = parseFloat(document.getElementById('l2a1').value);
    const b1 = parseFloat(document.getElementById('l2b1').value);
    const c1 = parseFloat(document.getElementById('l2c1').value);
    const a2 = parseFloat(document.getElementById('l2a2').value);
    const b2 = parseFloat(document.getElementById('l2b2').value);
    const c2 = parseFloat(document.getElementById('l2c2').value);
    const out = document.getElementById('linear2Result');

    if ([a1,b1,c1,a2,b2,c2].some(isNaN)) {
        out.innerHTML = `<span class="error">${ui('u239', 'Please enter all coefficients.', 'Bütün əmsalları daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : n => n;
    const D = clean(a1*b2 - a2*b1);
    const Dx = clean(c1*b2 - c2*b1);
    const Dy = clean(a1*c2 - a2*c1);

    let html = `<span class="formula">D = a₁·b₂ − a₂·b₁ = ${formatNumber(D)}</span>`;

    if (Math.abs(D) < 1e-12) {
        html += `<div class="error">${ui('u240', 'D = 0: The system has no unique solution (infinitely many or none).', 'D = 0: Sistemin yeganə həlli yoxdur (sonsuz sayda həll və ya həll yoxdur).', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
    } else {
        const x = clean(Dx / D);
        const y = clean(Dy / D);
        html += `<span class="formula">Dx = c₁·b₂ − c₂·b₁ = ${formatNumber(Dx)}</span>`;
        html += `<span class="formula">Dy = a₁·c₂ − a₂·c₁ = ${formatNumber(Dy)}</span>`;
        html += `<div><span class="label">x = </span><span class="value">${formatNumber(x)}</span></div>`;
        html += `<div><span class="label">y = </span><span class="value">${formatNumber(y)}</span></div>`;
        addToHistory(ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined)), ui('u241', '2-var system', '2 məchullu sistem', (typeof lang !== 'undefined' ? lang : undefined)), `x=${formatNumber(x)}, y=${formatNumber(y)}`);
    }
    out.innerHTML = html;
}

/* ---------- Linear 3x3 ---------- */
function det3(m) {
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : n => n;
    return clean(
        m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])
      - m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])
      + m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0])
    );
}

function solveLinear3() {
    const g = id => parseFloat(document.getElementById(id).value);
    const a = [[g('l3a1'),g('l3b1'),g('l3c1')],
               [g('l3a2'),g('l3b2'),g('l3c2')],
               [g('l3a3'),g('l3b3'),g('l3c3')]];
    const d = [g('l3d1'), g('l3d2'), g('l3d3')];
    const out = document.getElementById('linear3Result');

    if ([...a.flat(), ...d].some(isNaN)) {
        out.innerHTML = `<span class="error">${ui('u239', 'Please enter all coefficients.', 'Bütün əmsalları daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : n => n;
    const D = det3(a);
    let html = `<span class="formula">D = ${formatNumber(D)}</span>`;

    if (Math.abs(D) < 1e-12) {
        html += `<div class="error">${ui('u242', 'D = 0: The system has no unique solution.', 'D = 0: Sistemin yeganə həlli yoxdur.', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
    } else {
        const Dx = det3([[d[0],a[0][1],a[0][2]],[d[1],a[1][1],a[1][2]],[d[2],a[2][1],a[2][2]]]);
        const Dy = det3([[a[0][0],d[0],a[0][2]],[a[1][0],d[1],a[1][2]],[a[2][0],d[2],a[2][2]]]);
        const Dz = det3([[a[0][0],a[0][1],d[0]],[a[1][0],a[1][1],d[1]],[a[2][0],a[2][1],d[2]]]);
        const x = clean(Dx / D);
        const y = clean(Dy / D);
        const z = clean(Dz / D);
        html += `<div><span class="label">x = </span><span class="value">${formatNumber(x)}</span></div>`;
        html += `<div><span class="label">y = </span><span class="value">${formatNumber(y)}</span></div>`;
        html += `<div><span class="label">z = </span><span class="value">${formatNumber(z)}</span></div>`;
        addToHistory(ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined)), ui('u243', '3-var system', '3 məchullu sistem', (typeof lang !== 'undefined' ? lang : undefined)), `x=${formatNumber(x)}, y=${formatNumber(y)}, z=${formatNumber(z)}`);
    }
    out.innerHTML = html;
}

/* ---------- Percentage ---------- */
function initPercentage() {
    updatePctInputs();
}

function updatePctInputs() {
    const typeEl = document.getElementById('pctType');
    const div = document.getElementById('pctInputs');
    if (!typeEl || !div) return;
    const type = typeEl.value;
    document.getElementById('percentResult').innerHTML = '';

    const configs = {
        findPercent:  [{id:'pctVal', label: ui('u244', 'Number', 'Ədəd', (typeof lang !== 'undefined' ? lang : undefined))}, {id:'pctPct', label: ui('u245', 'Percent (%)', 'Faiz (%)', (typeof lang !== 'undefined' ? lang : undefined))}],
        whatPercent:  [{id:'pctPart', label: ui('u246', 'Part', 'Hissə', (typeof lang !== 'undefined' ? lang : undefined))}, {id:'pctWhole', label: ui('u247', 'Whole', 'Tam', (typeof lang !== 'undefined' ? lang : undefined))}],
        findWhole:    [{id:'pctPart', label: ui('u248', 'Part (X)', 'Hissə (X)', (typeof lang !== 'undefined' ? lang : undefined))}, {id:'pctPct', label: ui('u245', 'Percent (%)', 'Faiz (%)', (typeof lang !== 'undefined' ? lang : undefined))}],
        increase:     [{id:'pctVal', label: ui('u244', 'Number', 'Ədəd', (typeof lang !== 'undefined' ? lang : undefined))}, {id:'pctPct', label: ui('u245', 'Percent (%)', 'Faiz (%)', (typeof lang !== 'undefined' ? lang : undefined))}],
        decrease:     [{id:'pctVal', label: ui('u244', 'Number', 'Ədəd', (typeof lang !== 'undefined' ? lang : undefined))}, {id:'pctPct', label: ui('u245', 'Percent (%)', 'Faiz (%)', (typeof lang !== 'undefined' ? lang : undefined))}]
    };

    const inputs = configs[type] || [];
    div.innerHTML = inputs.map(inp =>
        `<div class="input-group"><label>${inp.label}</label><input type="number" id="${inp.id}" step="any"></div>`
    ).join('');
}

function calcPercentage() {
    const type = document.getElementById('pctType').value;
    const out = document.getElementById('percentResult');
    const g = id => { const el = document.getElementById(id); return el ? parseFloat(el.value) : NaN; };
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : n => n;

    let result, formula, label;

    switch(type) {
        case 'findPercent': {
            const val = g('pctVal'), pct = g('pctPct');
            if (isNaN(val) || isNaN(pct)) { out.innerHTML = `<span class="error">${ui('u249', 'Please enter values.', 'Qiymətləri daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }
            result = clean(val * pct / 100);
            formula = `${val} × ${pct}% = ${val} × ${pct}/100`;
            label = ui('u250', `${pct}% of ${val}`, `${val}-in ${pct}%-i`, (typeof lang !== 'undefined' ? lang : undefined));
            break;
        }
        case 'whatPercent': {
            const part = g('pctPart'), whole = g('pctWhole');
            if (isNaN(part) || isNaN(whole) || whole === 0) { out.innerHTML = `<span class="error">${ui('u251', 'Please enter values (whole ≠ 0).', 'Qiymətləri daxil edin (tam ≠ 0).', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }
            result = clean((part / whole) * 100);
            formula = `(${part} / ${whole}) × 100`;
            label = ui('u252', 'Percentage ratio', 'Faiz nisbəti', (typeof lang !== 'undefined' ? lang : undefined));
            break;
        }
        case 'findWhole': {
            const part = g('pctPart'), pct = g('pctPct');
            if (isNaN(part) || isNaN(pct) || pct === 0) { out.innerHTML = `<span class="error">${ui('u253', 'Please enter values (percent ≠ 0).', 'Qiymətləri daxil edin (faiz ≠ 0).', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }
            result = clean(part * 100 / pct);
            formula = `${part} × 100 / ${pct}`;
            label = ui('u254', 'Whole number', 'Tam ədəd', (typeof lang !== 'undefined' ? lang : undefined));
            break;
        }
        case 'increase': {
            const val = g('pctVal'), pct = g('pctPct');
            if (isNaN(val) || isNaN(pct)) { out.innerHTML = `<span class="error">${ui('u249', 'Please enter values.', 'Qiymətləri daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }
            result = clean(val * (1 + pct / 100));
            formula = `${val} × (1 + ${pct}/100)`;
            label = ui('u255', `Increased by ${pct}%`, `${pct}% artımla`, (typeof lang !== 'undefined' ? lang : undefined));
            break;
        }
        case 'decrease': {
            const val = g('pctVal'), pct = g('pctPct');
            if (isNaN(val) || isNaN(pct)) { out.innerHTML = `<span class="error">${ui('u249', 'Please enter values.', 'Qiymətləri daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }
            result = clean(val * (1 - pct / 100));
            formula = `${val} × (1 − ${pct}/100)`;
            label = ui('u256', `Decreased by ${pct}%`, `${pct}% azalma ilə`, (typeof lang !== 'undefined' ? lang : undefined));
            break;
        }
    }

    out.innerHTML = `<div><span class="label">${label}:</span> <span class="value">${formatNumber(result)}</span></div>
                     <span class="formula">${formula} = ${formatNumber(result)}</span>`;
    addToHistory(ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined)), label, formatNumber(result));
}

/* ---------- Sequence ---------- */
function updateSeqLabel() {
    const type = document.querySelector('input[name="seqType"]:checked').value;
    document.getElementById('seqDLabel').textContent = type === 'arithmetic' ? 'd =' : 'q =';
}

function calcSequence() {
    const type = document.querySelector('input[name="seqType"]:checked').value;
    const a1 = parseFloat(document.getElementById('seqA1').value);
    const d = parseFloat(document.getElementById('seqD').value);
    const n = parseInt(document.getElementById('seqN').value);
    const out = document.getElementById('sequenceResult');
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : n => n;

    if (isNaN(a1) || isNaN(d) || isNaN(n) || n < 1) {
        out.innerHTML = `<span class="error">${ui('u257', 'Please enter valid values (n ≥ 1).', 'Zəhmət olmasa düzgün qiymətlər daxil edin (n ≥ 1).', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    let html = '';
    const seqPrefix = ui('u258', 'Sequence:', 'Silsilə:', (typeof lang !== 'undefined' ? lang : undefined));
    const histBadge = ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined));
    if (type === 'arithmetic') {
        const an = clean(a1 + (n - 1) * d);
        const Sn = clean(n * (a1 + an) / 2);
        html += `<span class="formula">aₙ = a₁ + (n−1)·d = ${a1} + ${n-1}·${d} = ${formatNumber(an)}</span>`;
        html += `<span class="formula">Sₙ = n·(a₁ + aₙ)/2 = ${n}·(${a1} + ${formatNumber(an)})/2 = ${formatNumber(Sn)}</span>`;
        html += `<div><span class="label">aₙ = </span><span class="value">${formatNumber(an)}</span></div>`;
        html += `<div><span class="label">Sₙ = </span><span class="value">${formatNumber(Sn)}</span></div>`;

        const terms = [];
        for (let i = 0; i < Math.min(n, 8); i++) terms.push(formatNumber(clean(a1 + i * d)));
        if (n > 8) terms.push('...');
        html += `<div style="margin-top:.5rem;color:var(--text-sec)">${seqPrefix} ${terms.join(', ')}</div>`;
        addToHistory(histBadge, `${ui('u259', 'Arithmetic', 'Ədədi', (typeof lang !== 'undefined' ? lang : undefined))}: a₁=${a1}, d=${d}, n=${n}`, `aₙ=${formatNumber(an)}, Sₙ=${formatNumber(Sn)}`);
    } else {
        if (d === 0) { out.innerHTML = `<span class="error">${ui('u260', 'q ≠ 0 is required.', 'q ≠ 0 olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }
        const an = clean(a1 * Math.pow(d, n - 1));
        const Sn = clean(d === 1 ? a1 * n : a1 * (Math.pow(d, n) - 1) / (d - 1));
        html += `<span class="formula">aₙ = a₁ · qⁿ⁻¹ = ${a1} · ${d}^${n-1} = ${formatNumber(an)}</span>`;
        html += `<span class="formula">Sₙ = a₁·(qⁿ − 1)/(q − 1) = ${formatNumber(Sn)}</span>`;
        html += `<div><span class="label">aₙ = </span><span class="value">${formatNumber(an)}</span></div>`;
        html += `<div><span class="label">Sₙ = </span><span class="value">${formatNumber(Sn)}</span></div>`;

        const terms = [];
        for (let i = 0; i < Math.min(n, 8); i++) terms.push(formatNumber(clean(a1 * Math.pow(d, i))));
        if (n > 8) terms.push('...');
        html += `<div style="margin-top:.5rem;color:var(--text-sec)">${seqPrefix} ${terms.join(', ')}</div>`;
        addToHistory(histBadge, `${ui('u261', 'Geometric', 'Həndəsi', (typeof lang !== 'undefined' ? lang : undefined))}: a₁=${a1}, q=${d}, n=${n}`, `aₙ=${formatNumber(an)}, Sₙ=${formatNumber(Sn)}`);
    }
    out.innerHTML = html;
}

/* ---------- Complex Numbers (v3.4.0) ---------- */
function formatComplexNum(re, im) {
    const rStr = formatNumber(re);
    if (Math.abs(im) < 1e-12) return rStr;
    const absIm = formatNumber(Math.abs(im));
    const imPart = absIm === '1' ? 'i' : `${absIm}i`;
    if (Math.abs(re) < 1e-12) return im < 0 ? `-${imPart}` : imPart;
    return `${rStr} ${im < 0 ? '−' : '+'} ${imPart}`;
}

function showAlgebraChart(svgHtml) {
    const container = document.getElementById('algebra-chart-container');
    const grid = document.getElementById('visual-grid-container');
    if (grid) grid.classList.add('hidden');
    if (container) {
        container.classList.remove('hidden');
        container.innerHTML = svgHtml;
    }
}

function calcComplex() {
    const out = document.getElementById('complexResult');
    const lang = getActiveLang();
    const evalInput = id => {
        const raw = document.getElementById(id).value.trim();
        if (!raw) return NaN;
        return (window.MathCore && MathCore.evaluate) ? MathCore.evaluate(raw, { angleMode: 'DEG', lang }) : parseFloat(raw);
    };

    let a, b, c, d;
    try {
        a = evalInput('compA');
        b = evalInput('compB');
        c = evalInput('compC');
        d = evalInput('compD');
    } catch (e) {
        out.innerHTML = `<span class="error">${escHtml(e.message || (ui('u262', 'Invalid expression', 'Yanlış ifadə', (typeof lang !== 'undefined' ? lang : undefined))))}</span>`;
        return;
    }

    const res = MathCore.complexOps(a, b, c, d);
    if (!res) {
        out.innerHTML = `<span class="error">${ui('u263', 'Please enter valid numbers or expressions for a, b, c, d.', 'Zəhmət olmasa a, b, c, d üçün düzgün ədəd və ya ifadələr daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    const z1Str = formatComplexNum(a, b);
    const z2Str = formatComplexNum(c, d);
    const quotStr = res.quot ? formatComplexNum(res.quot.re, res.quot.im) : (ui('u264', 'Undefined (z₂ = 0)', 'Təyin olunmayıb (z₂ = 0)', (typeof lang !== 'undefined' ? lang : undefined)));
    const arg1Str = res.arg1Deg !== null ? `${formatNumber(res.arg1Deg)}° (${formatNumber(res.arg1Rad)} rad)` : '—';
    const arg2Str = res.arg2Deg !== null ? `${formatNumber(res.arg2Deg)}° (${formatNumber(res.arg2Rad)} rad)` : '—';

    out.innerHTML = `
        <div><span class="label">z₁ + z₂ = </span><span class="value">${escHtml(formatComplexNum(res.sum.re, res.sum.im))}</span></div>
        <div><span class="label">z₁ − z₂ = </span><span class="value">${escHtml(formatComplexNum(res.diff.re, res.diff.im))}</span></div>
        <div><span class="label">z₁ · z₂ = </span><span class="value">${escHtml(formatComplexNum(res.prod.re, res.prod.im))}</span></div>
        <div><span class="label">z₁ / z₂ = </span><span class="value">${escHtml(quotStr)}</span></div>
        <div><span class="label">|z₁|, |z₂| = </span><span class="value">${formatNumber(res.mod1)}, ${formatNumber(res.mod2)}</span></div>
        <div><span class="label">${ui('u265', 'Conjugates', 'Qoşmalar', (typeof lang !== 'undefined' ? lang : undefined))} (z̄₁, z̄₂) = </span><span class="value">${escHtml(formatComplexNum(res.conj1.re, res.conj1.im))}, ${escHtml(formatComplexNum(res.conj2.re, res.conj2.im))}</span></div>
        <div><span class="label">arg(z₁), arg(z₂) = </span><span class="value">${arg1Str}; ${arg2Str}</span></div>
    `;

    if (window.VisualCharts && VisualCharts.renderComplexArgand) {
        showAlgebraChart(VisualCharts.renderComplexArgand(a, b, c, d, lang));
    }
    addToHistory(ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined)), `${ui('u266', 'Complex', 'Kompleks', (typeof lang !== 'undefined' ? lang : undefined))}: (${z1Str}), (${z2Str})`, `z₁·z₂=${formatComplexNum(res.prod.re, res.prod.im)}`);
}

/* ---------- Quadratic & Linear Inequalities (v3.4.0) ---------- */
function solveInequalityUI() {
    const a = parseFloat(document.getElementById('ineqA').value);
    const b = parseFloat(document.getElementById('ineqB').value);
    const c = parseFloat(document.getElementById('ineqC').value);
    const op = document.getElementById('ineqOp').value;
    const out = document.getElementById('inequalityResult');
    const lang = getActiveLang();

    const sol = MathCore.solveInequality(a, b, c, op);
    if (!sol) {
        out.innerHTML = `<span class="error">${ui('u267', 'Please enter valid numeric coefficients a, b, c.', 'Zəhmət olmasa a, b, c üçün düzgün əmsallar daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    let html = '';
    if (!sol.isLinear) {
        html += `<div><span class="label">${ui('u268', 'Discriminant', 'Diskriminant', (typeof lang !== 'undefined' ? lang : undefined))} (D) = </span><span class="value">${formatNumber(sol.discriminant)}</span></div>`;
    }
    if (sol.roots.length > 0) {
        const rootStr = sol.roots.map((r, i) => `x${sol.roots.length > 1 ? (i === 0 ? '₁' : '₂') : '₀'} = ${formatNumber(r)}`).join(', ');
        html += `<div><span class="label">${ui('u171', 'Roots', 'Köklər', (typeof lang !== 'undefined' ? lang : undefined))}: </span><span class="value">${rootStr}</span></div>`;
    }
    html += `<div><span class="label">${ui('u269', 'Solution interval', 'Həll aralığı', (typeof lang !== 'undefined' ? lang : undefined))}: </span><span class="value">${escHtml(sol.intervalStr)}</span></div>`;
    out.innerHTML = html;

    if (window.VisualCharts && VisualCharts.renderInequalityGraph) {
        showAlgebraChart(VisualCharts.renderInequalityGraph(sol, lang));
    }
    addToHistory(ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined)), `${ui('u270', 'Inequality', 'Bərabərsizlik', (typeof lang !== 'undefined' ? lang : undefined))}: ${a}x²+${b}x+${c} ${op} 0`, sol.intervalStr);
}

/* ---------- Geometric Progression (v3.4.0) ---------- */
function calcGeometricProg() {
    const b1 = parseFloat(document.getElementById('gpB1').value);
    const q = parseFloat(document.getElementById('gpQ').value);
    const n = parseInt(document.getElementById('gpN').value, 10);
    const out = document.getElementById('gpResult');
    const lang = getActiveLang();

    const gp = MathCore.geometricProgression(b1, q, n);
    if (!gp) {
        out.innerHTML = `<span class="error">${ui('u271', 'Please enter valid b₁, q and integer n ≥ 1.', 'Zəhmət olmasa düzgün b₁, q və tam n ≥ 1 daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    const infText = gp.converges
        ? formatNumber(gp.infSum)
        : (ui('u272', 'Does not converge (|q| ≥ 1)', 'Mövcud deyil (|q| ≥ 1)', (typeof lang !== 'undefined' ? lang : undefined)));

    out.innerHTML = `
        <span class="formula">bₙ = b₁ · qⁿ⁻¹ = ${b1} · ${q}^${n - 1}</span>
        <div><span class="label">bₙ = </span><span class="value">${formatNumber(gp.bn)}</span></div>
        <span class="formula">Sₙ = ${Math.abs(q - 1) < 1e-12 ? 'n · b₁' : 'b₁ · (qⁿ − 1) / (q − 1)'}</span>
        <div><span class="label">Sₙ = </span><span class="value">${formatNumber(gp.Sn)}</span></div>
        <div><span class="label">${ui('u273', 'Infinite sum (S)', 'Sonsuz azalan cəm (S)', (typeof lang !== 'undefined' ? lang : undefined))}: </span><span class="value">${escHtml(infText)}</span></div>
    `;

    if (window.VisualCharts && VisualCharts.renderGeometricProgression) {
        showAlgebraChart(VisualCharts.renderGeometricProgression(gp, lang));
    }
    addToHistory(ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined)), `${ui('u274', 'Geometric prog.', 'Həndəsi silsilə', (typeof lang !== 'undefined' ? lang : undefined))}: b₁=${b1}, q=${q}, n=${n}`, `bₙ=${formatNumber(gp.bn)}, Sₙ=${formatNumber(gp.Sn)}`);
}

/* ==========================================================
   7. ANALYSIS — Derivative, Integral, Graph
   ========================================================== */
function calcDerivative() {
    const expr = document.getElementById('derivFunc').value.trim();
    const out = document.getElementById('derivativeResult');

    if (!expr) { out.innerHTML = `<span class="error">${ui('u275', 'Please enter a function.', 'Funksiya daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }

    try {
        let simplified;
        if (window.MathCore && typeof MathCore.derivative === 'function') {
            simplified = MathCore.derivative(expr, 'x');
        } else if (typeof math !== 'undefined' && math.derivative) {
            simplified = math.derivative(expr, 'x').toString();
        } else {
            throw new Error(I18n.t('errDerivativeEngine'));
        }

        out.innerHTML = `<div><span class="label">f(x) = </span>${escHtml(expr)}</div>
                         <div><span class="label">f′(x) = </span><span class="value">${escHtml(simplified)}</span></div>
                         <span class="formula">d/dx [${expr}] = ${escHtml(simplified)}</span>`;
        addToHistory(ui('u276', 'Calculus', 'Analiz', (typeof lang !== 'undefined' ? lang : undefined)), `d/dx [${expr}]`, simplified);
    } catch (err) {
        out.innerHTML = `<span class="error">${I18n.t('errorGeneric')}: ${escHtml(err.message)}</span>`;
    }
}

/* ---------- Integral (Simpson's Rule) ---------- */
function calcIntegral() {
    const expr = document.getElementById('intFunc').value.trim();
    const a = parseFloat(document.getElementById('intA').value);
    const b = parseFloat(document.getElementById('intB').value);
    const out = document.getElementById('integralResult');

    if (!expr) { out.innerHTML = `<span class="error">${ui('u275', 'Please enter a function.', 'Funksiya daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }
    if (isNaN(a) || isNaN(b)) { out.innerHTML = `<span class="error">${ui('u277', 'Please enter integration limits.', 'Hədləri daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }

    try {
        let result;
        if (window.MathCore && typeof MathCore.definiteIntegral === 'function') {
            result = MathCore.definiteIntegral(expr, a, b, 1000);
        } else {
            throw new Error(I18n.t('errIntegralEngine'));
        }

        out.innerHTML = `<div><span class="label">∫ f(x) dx = </span><span class="value">${formatNumber(result)}</span></div>
                         <span class="formula">∫[${a}, ${b}] (${expr}) dx ≈ ${formatNumber(result)}</span>
                         <div style="color:var(--text-muted);font-size:.82rem;margin-top:.4rem">${ui('u278', "Via Simpson's rule (n=1000)", 'Simpson qaydası ilə (n=1000)', (typeof lang !== 'undefined' ? lang : undefined))}</div>`;
        addToHistory(ui('u276', 'Calculus', 'Analiz', (typeof lang !== 'undefined' ? lang : undefined)), `∫[${a},${b}] ${expr} dx`, formatNumber(result));
    } catch (err) {
        out.innerHTML = `<span class="error">${I18n.t('errorGeneric')}: ${escHtml(err.message)}</span>`;
    }
}

/* ---------- Limit Calculator (v3.5.0) ---------- */
function formatLimitVal(val) {
    if (val === Infinity) return '+∞';
    if (val === -Infinity) return '−∞';
    if (val === null || val === undefined || isNaN(val)) {
        return ui('u279', 'Does not exist', 'Mövcud deyil', (typeof lang !== 'undefined' ? lang : undefined));
    }
    return formatNumber(val);
}

function formatOneSidedProbe(probe) {
    if (!probe || probe.kind === 'undefined') {
        return ui('u34', 'Undefined', 'Təyin olunmayıb', (typeof lang !== 'undefined' ? lang : undefined));
    }
    if (probe.kind === 'infinite') {
        return probe.value > 0 ? '+∞' : '−∞';
    }
    if (probe.kind === 'finite') {
        return formatNumber(probe.value);
    }
    return ui('u279', 'Does not exist', 'Mövcud deyil', (typeof lang !== 'undefined' ? lang : undefined));
}

function calcLimit() {
    const expr = document.getElementById('limitFunc')?.value.trim();
    const targetStr = document.getElementById('limitPoint')?.value.trim();
    const out = document.getElementById('limitResult');

    if (!expr) {
        if (out) out.innerHTML = `<span class="error">${ui('u275', 'Please enter a function.', 'Funksiya daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }
    if (!targetStr) {
        if (out) out.innerHTML = `<span class="error">${ui('u280', 'Please enter an approach point.', 'Yaxınlaşma nöqtəsini daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    try {
        if (!window.MathCore || typeof MathCore.computeLimit !== 'function') {
            throw new Error(I18n.t('errLimitEngine'));
        }
        const res = MathCore.computeLimit(expr, targetStr);
        const targetDisp = res.isInfinity ? (res.target > 0 ? '+∞' : '−∞') : formatNumber(res.target);
        const twoSidedStr = res.status === 'finite' || res.status === 'infinite'
            ? formatLimitVal(res.twoSided)
            : (ui('u279', 'Does not exist', 'Mövcud deyil', (typeof lang !== 'undefined' ? lang : undefined)));

        let note = '';
        if (res.discontinuity === 'removable') {
            note = window.I18n ? I18n.t('limitRemovableNote') : (ui('u281', 'Removable discontinuity', 'Aradan qaldırıla bilən kəsilmə', (typeof lang !== 'undefined' ? lang : undefined)));
        } else if (res.discontinuity === 'jump') {
            note = window.I18n ? I18n.t('limitJumpNote') : (ui('u282', 'Jump discontinuity', 'Sıçrayışlı kəsilmə', (typeof lang !== 'undefined' ? lang : undefined)));
        } else if (res.discontinuity === 'asymptotic') {
            note = window.I18n ? I18n.t('limitAsymptoteNote') : (ui('u283', 'Infinite discontinuity / vertical asymptote', 'Sonsuz kəsilmə / şaquli asimptot', (typeof lang !== 'undefined' ? lang : undefined)));
        } else if (res.discontinuity === 'boundary') {
            note = window.I18n ? I18n.t('limitOneSidedNote') : (ui('u284', 'Only one-sided approach is in domain', 'Yalnız birtərəfli yaxınlaşma mövcuddur', (typeof lang !== 'undefined' ? lang : undefined)));
        }

        let html = `<div><span class="label">${ui('u285', 'Two-sided limit:', 'İkitərəfli limit:', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${escHtml(twoSidedStr)}</span></div>`;
        html += `<span class="formula">lim (x → ${escHtml(targetDisp)}) [${escHtml(expr)}] = ${escHtml(twoSidedStr)}</span>`;

        if (!res.isInfinity) {
            const leftStr = formatOneSidedProbe(res.left);
            const rightStr = formatOneSidedProbe(res.right);
            html += `<div style="margin-top:.35rem"><span class="label">${ui('u286', 'Left-hand limit (x → a⁻):', 'Sol limit (x → a⁻):', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${escHtml(leftStr)}</span></div>`;
            html += `<div><span class="label">${ui('u287', 'Right-hand limit (x → a⁺):', 'Sağ limit (x → a⁺):', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${escHtml(rightStr)}</span></div>`;
        }
        if (note) {
            html += `<div style="color:var(--text-muted);font-size:.82rem;margin-top:.4rem">${escHtml(note)}</div>`;
        }
        if (out) out.innerHTML = html;

        const histRes = (res.status === 'finite' || res.status === 'infinite')
            ? twoSidedStr
            : (ui('u288', 'Does not exist', 'Limit mövcud deyil', (typeof lang !== 'undefined' ? lang : undefined)));
        addToHistory(ui('u276', 'Calculus', 'Analiz', (typeof lang !== 'undefined' ? lang : undefined)), `lim(x→${targetDisp}) ${expr}`, histRes);

        // Plot f(x) and mark the limit point on the right-hand coordinate plane
        const plotMin = res.isInfinity ? (res.target > 0 ? -2 : -20) : res.target - 5;
        const plotMax = res.isInfinity ? (res.target > 0 ? 20 : 2) : res.target + 5;
        const markerY = (res.status === 'finite') ? res.twoSided
            : (res.right && res.right.kind === 'finite' ? res.right.value
                : (res.left && res.left.kind === 'finite' ? res.left.value : null));

        plotFunction(expr, true, {
            xMin: plotMin,
            xMax: plotMax,
            skipSecondary: true,
            limitMarker: {
                x: res.target,
                y: markerY,
                isInfiniteTarget: res.isInfinity,
                isOpen: res.discontinuity === 'removable' || res.status !== 'finite',
                targetLabel: targetDisp,
                valueLabel: twoSidedStr
            }
        });
    } catch (err) {
        if (out) out.innerHTML = `<span class="error">${I18n.t('errorGeneric')}: ${escHtml(err.message)}</span>`;
    }
}

/* ---------- Dedicated Graphing Hub (Windows Calculator Style) + Coordinates & Vectors ---------- */
const GRAPH_PALETTE = ['#4F46E5', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6', '#EF4444', '#14B8A6'];
const SUBSCRIPT_DIGITS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

function toSubscriptIndex(num) {
    return String(num).split('').map(ch => SUBSCRIPT_DIGITS[parseInt(ch, 10)] || ch).join('');
}

const graphingState = {
    functions: [
        { id: 'fn_1', expr: 'x^2 - 4', visible: true, color: GRAPH_PALETTE[0] }
    ],
    nextFnSeq: 2,
    params: {}, // e.g. { k: { value: 1, min: -10, max: 10, step: 0.1 } }
    options: {
        xMin: -10,
        xMax: 10,
        yMin: -10,
        yMax: 10,
        autoY: false,
        angleMode: 'RAD',
        lineWidth: 2.5,
        axisZoomLock: 'XY'
    }
};

let graphRenderState = null;

function stripGraphExprLHS(raw) {
    if (window.MathCore && typeof MathCore.stripGraphLHS === 'function') {
        return MathCore.stripGraphLHS(raw);
    }
    const trimmed = String(raw || '').trim();
    const m = trimmed.match(/^\s*(?:y|[a-zA-Z_][a-zA-Z0-9₀-₉_]*\s*\(\s*x\s*\))\s*=\s*(.*)$/i);
    return m ? m[1].trim() : trimmed;
}

function getGraphParamContext() {
    const ctx = {};
    for (const key of Object.keys(graphingState.params)) {
        const val = Number(graphingState.params[key].value);
        if (isFinite(val)) ctx[key] = val;
    }
    return ctx;
}

function renderGraphFunctionRows(focusId) {
    const listEl = document.getElementById('graphFunctionsList');
    if (!listEl) return;

    const tr = (key, fb) => (window.I18n ? I18n.t(key, fb) : fb);
    const placeholder = tr('graphExprPlaceholder', ui('uGraphExprPlaceholder', 'Ex: x^2 - 4 or y = k*x', 'Məs: x^2 - 4 və ya y = k*x', (typeof lang !== 'undefined' ? lang : undefined)));
    const visTitle = tr('graphToggleVisibility', ui('uGraphToggleVisibility', 'Toggle visibility', 'Görünüşü dəyiş', (typeof lang !== 'undefined' ? lang : undefined)));
    const delTitle = tr('graphDeleteRow', ui('uGraphDeleteRow', 'Remove expression', 'Funksiyanı sil', (typeof lang !== 'undefined' ? lang : undefined)));

    listEl.innerHTML = graphingState.functions.map((fn, idx) => {
        const label = `f${toSubscriptIndex(idx + 1)}(x) =`;
        return `
            <div class="graph-fn-row ${fn.visible ? '' : 'is-hidden-curve'}" data-fn-id="${escHtml(fn.id)}">
                <span class="graph-fn-color" style="background-color: ${escHtml(fn.color)};"></span>
                <span class="graph-fn-prefix">${label}</span>
                <input
                    type="text"
                    class="graph-fn-input"
                    inputmode="text"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                    value="${escHtml(fn.expr)}"
                    placeholder="${escHtml(placeholder)}"
                    data-fn-input="${escHtml(fn.id)}"
                >
                <button type="button" class="graph-fn-icon-btn" data-fn-toggle="${escHtml(fn.id)}" title="${escHtml(visTitle)}" aria-label="${escHtml(visTitle)}">
                    ${fn.visible
                        ? '<svg class="app-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>'
                        : '<svg class="app-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>'
                    }
                </button>
                <button type="button" class="graph-fn-icon-btn is-delete" data-fn-delete="${escHtml(fn.id)}" title="${escHtml(delTitle)}" aria-label="${escHtml(delTitle)}">
                    <svg class="app-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
        `;
    }).join('');

    listEl.querySelectorAll('[data-fn-input]').forEach(inp => {
        inp.addEventListener('focus', () => {
            lastFocusedInput = inp;
        });
        inp.addEventListener('input', () => {
            const id = inp.dataset.fnInput;
            const fn = graphingState.functions.find(f => f.id === id);
            if (!fn) return;
            fn.expr = inp.value;
            syncGraphParameters();
            plotGraphingHub(true);
        });
        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                plotGraphingHub(false);
            }
        });
    });

    listEl.querySelectorAll('[data-fn-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
            toggleRowVisibility(btn.dataset.fnToggle);
        });
    });

    listEl.querySelectorAll('[data-fn-delete]').forEach(btn => {
        btn.addEventListener('click', () => {
            removeExpressionRow(btn.dataset.fnDelete);
        });
    });

    if (focusId) {
        const target = listEl.querySelector(`[data-fn-input="${focusId}"]`);
        if (target) target.focus();
    }
}

function addExpressionRow(initialExpr = '') {
    const idx = graphingState.functions.length;
    const id = `fn_${graphingState.nextFnSeq++}`;
    const color = GRAPH_PALETTE[idx % GRAPH_PALETTE.length];
    graphingState.functions.push({
        id,
        expr: initialExpr,
        visible: true,
        color
    });
    renderGraphFunctionRows(id);
    syncGraphParameters();
    return id;
}
window.addExpressionRow = addExpressionRow;
window.plotExpressionInGraphingHub = function(exprStr) {
    const cleanExpr = String(exprStr || '').trim();
    if (!cleanExpr) return;
    if (Array.isArray(graphingState.functions) && graphingState.functions.length > 0 && !String(graphingState.functions[0].expr || '').trim()) {
        graphingState.functions[0].expr = cleanExpr;
        graphingState.functions[0].visible = true;
        renderGraphFunctionRows(graphingState.functions[0].id);
        syncGraphParameters();
    } else {
        addExpressionRow(cleanExpr);
    }
    if (typeof plotGraphingHub === 'function') {
        plotGraphingHub(true);
    }
};

function toggleRowVisibility(id) {
    const fn = graphingState.functions.find(f => f.id === id);
    if (!fn) return;
    fn.visible = !fn.visible;
    renderGraphFunctionRows();
    plotGraphingHub(true);
}

function removeExpressionRow(id) {
    if (graphingState.functions.length <= 1) {
        graphingState.functions[0].expr = '';
        graphingState.functions[0].visible = true;
    } else {
        graphingState.functions = graphingState.functions.filter(f => f.id !== id);
    }
    renderGraphFunctionRows();
    syncGraphParameters();
    plotGraphingHub(true);
}

function syncGraphParameters() {
    const detected = [];
    for (const fn of graphingState.functions) {
        if (!fn.expr || !fn.expr.trim()) continue;
        const params = (window.MathCore && typeof MathCore.extractParameters === 'function')
            ? MathCore.extractParameters(fn.expr)
            : [];
        for (const p of params) {
            if (!detected.includes(p)) detected.push(p);
        }
    }

    const nextParams = {};
    for (const name of detected) {
        if (graphingState.params[name]) {
            nextParams[name] = graphingState.params[name];
        } else {
            nextParams[name] = { value: 1, min: -10, max: 10, step: 0.1 };
        }
    }
    graphingState.params = nextParams;
    renderGraphParameterSliders();
    return detected;
}

let graphSliderRafId = null;
function scheduleGraphPlotRAF() {
    if (typeof requestAnimationFrame !== 'function') {
        plotGraphingHub(true);
        return;
    }
    if (graphSliderRafId !== null) return;
    graphSliderRafId = requestAnimationFrame(() => {
        graphSliderRafId = null;
        plotGraphingHub(true);
    });
}

function renderGraphParameterSliders() {
    const panel = document.getElementById('graphParametersPanel');
    const list = document.getElementById('graphParametersList');
    if (!panel || !list) return;

    const names = Object.keys(graphingState.params);
    if (names.length === 0) {
        panel.classList.add('hidden');
        list.innerHTML = '';
        return;
    }

    panel.classList.remove('hidden');
    list.innerHTML = names.map(name => {
        const cfg = graphingState.params[name];
        return `
            <div class="graph-param-row" data-param-row="${escHtml(name)}">
                <div class="graph-param-top">
                    <span class="graph-param-name">${escHtml(name)} =</span>
                    <input type="number" class="graph-param-num" step="any" value="${cfg.value}" data-param-num="${escHtml(name)}">
                </div>
                <input type="range" class="graph-param-slider" min="${cfg.min}" max="${cfg.max}" step="${cfg.step}" value="${cfg.value}" data-param-slider="${escHtml(name)}">
            </div>
        `;
    }).join('');

    list.querySelectorAll('[data-param-slider]').forEach(slider => {
        slider.addEventListener('input', () => {
            const name = slider.dataset.paramSlider;
            const val = parseFloat(slider.value);
            if (!isFinite(val) || !graphingState.params[name]) return;
            graphingState.params[name].value = val;
            const numInp = list.querySelector(`[data-param-num="${name}"]`);
            if (numInp) numInp.value = val;
            scheduleGraphPlotRAF();
        });
    });

    list.querySelectorAll('[data-param-num]').forEach(numInp => {
        numInp.addEventListener('input', () => {
            const name = numInp.dataset.paramNum;
            const val = parseFloat(numInp.value);
            if (!isFinite(val) || !graphingState.params[name]) return;
            graphingState.params[name].value = val;
            if (val < graphingState.params[name].min) graphingState.params[name].min = val - 5;
            if (val > graphingState.params[name].max) graphingState.params[name].max = val + 5;
            const slider = list.querySelector(`[data-param-slider="${name}"]`);
            if (slider) {
                slider.min = graphingState.params[name].min;
                slider.max = graphingState.params[name].max;
                slider.value = val;
            }
            scheduleGraphPlotRAF();
        });
    });
}

function resetGraphOptionsBounds() {
    graphingState.options.xMin = -10;
    graphingState.options.xMax = 10;
    graphingState.options.yMin = -10;
    graphingState.options.yMax = 10;
    graphingState.options.autoY = true;
    graphingState.options.angleMode = 'RAD';
    graphingState.options.lineWidth = 2.5;

    const xMinEl = document.getElementById('graphXMin');
    const xMaxEl = document.getElementById('graphXMax');
    const yMinEl = document.getElementById('graphYMin');
    const yMaxEl = document.getElementById('graphYMax');
    const autoYEl = document.getElementById('graphAutoY');
    const lwEl = document.getElementById('graphLineWidthInput');
    const lwVal = document.getElementById('graphLineWidthVal');
    const angleSeg = document.getElementById('graphAngleSegmented');

    if (xMinEl) xMinEl.value = -10;
    if (xMaxEl) xMaxEl.value = 10;
    if (yMinEl) yMinEl.value = -10;
    if (yMaxEl) yMaxEl.value = 10;
    if (autoYEl) autoYEl.checked = true;
    if (lwEl) lwEl.value = 2.5;
    if (lwVal) lwVal.textContent = '2.5 px';
    if (angleSeg) {
        angleSeg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.graphAngle === 'RAD'));
    }

    plotGraphingHub(true);
}
window.resetGraphOptionsBounds = resetGraphOptionsBounds;

function initGraphingHub() {
    renderGraphFunctionRows();
    syncGraphParameters();

    const addBtn = document.getElementById('addGraphExprBtn');
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            addExpressionRow('');
        });
    }

    const optBtn = document.getElementById('graphOptionsToggleBtn');
    const optPop = document.getElementById('graphOptionsPopover');
    if (optBtn && optPop) {
        optBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isHidden = optPop.classList.toggle('hidden');
            optBtn.setAttribute('aria-expanded', !isHidden ? 'true' : 'false');
        });
        document.addEventListener('pointerdown', (e) => {
            if (!optPop.classList.contains('hidden') && !e.target.closest('#graphOptionsPopover') && !e.target.closest('#graphOptionsToggleBtn')) {
                optPop.classList.add('hidden');
                optBtn.setAttribute('aria-expanded', 'false');
            }
        });
    }

    const xMinEl = document.getElementById('graphXMin');
    const xMaxEl = document.getElementById('graphXMax');
    const yMinEl = document.getElementById('graphYMin');
    const yMaxEl = document.getElementById('graphYMax');
    const autoYEl = document.getElementById('graphAutoY');
    const angleSeg = document.getElementById('graphAngleSegmented');
    const lwEl = document.getElementById('graphLineWidthInput');
    const lwVal = document.getElementById('graphLineWidthVal');
    const resetBtn = document.getElementById('graphOptionsResetBtn');

    if (xMinEl) {
        xMinEl.addEventListener('input', () => {
            const v = parseFloat(xMinEl.value);
            if (isFinite(v)) { graphingState.options.xMin = v; plotGraphingHub(true); }
        });
    }
    if (xMaxEl) {
        xMaxEl.addEventListener('input', () => {
            const v = parseFloat(xMaxEl.value);
            if (isFinite(v)) { graphingState.options.xMax = v; plotGraphingHub(true); }
        });
    }
    const onYBoundEdit = () => {
        const yMinV = yMinEl ? parseFloat(yMinEl.value) : NaN;
        const yMaxV = yMaxEl ? parseFloat(yMaxEl.value) : NaN;
        if (isFinite(yMinV) && isFinite(yMaxV) && yMaxV > yMinV) {
            graphingState.options.yMin = yMinV;
            graphingState.options.yMax = yMaxV;
            graphingState.options.autoY = false;
            if (autoYEl) autoYEl.checked = false;
            plotGraphingHub(true);
        }
    };
    if (yMinEl) yMinEl.addEventListener('input', onYBoundEdit);
    if (yMaxEl) yMaxEl.addEventListener('input', onYBoundEdit);

    if (autoYEl) {
        autoYEl.addEventListener('change', () => {
            graphingState.options.autoY = autoYEl.checked;
            plotGraphingHub(true);
        });
    }
    if (angleSeg) {
        angleSeg.querySelectorAll('.seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                graphingState.options.angleMode = btn.dataset.graphAngle || 'RAD';
                angleSeg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
                plotGraphingHub(true);
            });
        });
    }
    const zoomLockSeg = document.getElementById('graphZoomLockSegmented');
    if (zoomLockSeg) {
        zoomLockSeg.querySelectorAll('.seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                graphingState.options.axisZoomLock = btn.dataset.zoomLock || 'XY';
                zoomLockSeg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
            });
        });
    }
    if (lwEl) {
        lwEl.addEventListener('input', () => {
            const v = parseFloat(lwEl.value) || 2.5;
            graphingState.options.lineWidth = v;
            if (lwVal) lwVal.textContent = `${v} px`;
            plotGraphingHub(true);
        });
    }
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            resetGraphOptionsBounds();
        });
    }

    // Live updates for Coordinate Method and Plane Vectors inside Graphing Hub
    ['coordX1', 'coordY1', 'coordX2', 'coordY2'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => updateCoordinateDiagram());
    });
    ['vecX1', 'vecY1', 'vecX2', 'vecY2'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => updateVectorDiagram());
    });
}

window.GraphingHub = {
    state: graphingState,
    addExpressionRow,
    removeExpressionRow,
    toggleRowVisibility,
    syncGraphParameters,
    plotGraphingHub,
    resetGraphOptionsBounds
};

function insertGraphingSymbol(subId, sym) {
    const container = document.getElementById(subId);
    if (!container) return;
    let target = lastFocusedInput;
    if (!target || !container.contains(target)) {
        target = container.querySelector('input[type="text"]');
    }
    if (!target) return;

    const start = target.selectionStart !== null ? target.selectionStart : target.value.length;
    const end = target.selectionEnd !== null ? target.selectionEnd : target.value.length;
    const val = target.value;
    target.value = val.substring(0, start) + sym + val.substring(end);
    target.selectionStart = target.selectionEnd = start + sym.length;
    target.focus();
    target.dispatchEvent(new Event('input', { bubbles: true }));
}
window.insertGraphingSymbol = insertGraphingSymbol;

function readNumericExprPair(ids, lang) {
    const out = {};
    for (const item of ids) {
        const el = document.getElementById(item.elId);
        const raw = el ? el.value.trim() : '';
        if (!raw) {
            return { error: ui('u204', 'Please fill in all fields.', 'Zəhmət olmasa bütün xanaları doldurun.', (typeof lang !== 'undefined' ? lang : undefined)) };
        }
        try {
            const val = (window.MathCore && typeof MathCore.evaluate === 'function')
                ? MathCore.evaluate(raw, { angleMode: 'DEG', lang })
                : parseFloat(raw);
            if (isNaN(val) || !isFinite(val)) {
                return { error: `${item.label} ${ui('u289', 'must be a valid finite number or expression.', 'düzgün sonlu ədəd və ya riyazi ifadə olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined))}` };
            }
            out[item.key] = val;
        } catch (e) {
            return { error: `${I18n.t('errorGeneric')} (${item.label}): ${e.message || I18n.t('errInvalidExpression')}` };
        }
    }
    return { vals: out };
}

function updateCoordinateDiagram() {
    const geoContainer = document.getElementById('geometry-diagram-container');
    if (!geoContainer || !window.VisualCharts) return;
    const lang = getActiveLang();
    const parseOpt = (id, fb) => {
        const raw = document.getElementById(id)?.value.trim();
        if (!raw) return fb;
        try {
            const v = MathCore.evaluate(raw, { angleMode: 'DEG', lang });
            return isFinite(v) ? v : fb;
        } catch { return fb; }
    };
    const vals = {
        x1: parseOpt('coordX1', -2),
        y1: parseOpt('coordY1', -1),
        x2: parseOpt('coordX2', 4),
        y2: parseOpt('coordY2', 3)
    };
    geoContainer.innerHTML = VisualCharts.renderGeometry('coordinate', 'pts', vals, lang);
}

function calcCoordinateMethod(skipHistory = false) {
    const out = document.getElementById('coordResult');
    if (!out) return;
    const lang = getActiveLang();
    const parsed = readNumericExprPair([
        { elId: 'coordX1', key: 'x1', label: 'x₁' },
        { elId: 'coordY1', key: 'y1', label: 'y₁' },
        { elId: 'coordX2', key: 'x2', label: 'x₂' },
        { elId: 'coordY2', key: 'y2', label: 'y₂' }
    ], lang);

    if (parsed.error) {
        out.innerHTML = `<span class="error">${escHtml(parsed.error)}</span>`;
        return;
    }

    const v = parsed.vals;
    const res = MathCore.coordinateGeometry(v.x1, v.y1, v.x2, v.y2);
    const items = [
        { label: ui('u290', 'Distance |AB|', 'Məsafə |AB|', (typeof lang !== 'undefined' ? lang : undefined)), formula: '|AB| = √((x₂ − x₁)² + (y₂ − y₁)²)', val: formatNumber(res.distance) },
        { label: ui('u291', 'Midpoint M', 'Orta nöqtə M', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'M((x₁ + x₂)/2, (y₁ + y₂)/2)', val: `(${formatNumber(res.midpoint.x)}, ${formatNumber(res.midpoint.y)})` },
        { label: ui('u292', 'Slope (k)', 'Bucaq əmsalı (k)', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'k = (y₂ − y₁) / (x₂ − x₁)', val: res.isVertical ? (ui('u293', 'Undefined (vertical line)', 'Təyin olunmayıb (şaquli xətt)', (typeof lang !== 'undefined' ? lang : undefined))) : formatNumber(res.slope) },
        { label: ui('u294', 'Line equation', 'Düz xətt tənliyi', (typeof lang !== 'undefined' ? lang : undefined)), formula: res.isVertical ? 'x = x₁' : 'y = kx + b', val: res.equation }
    ];

    out.innerHTML = items.map(r =>
        `<div><span class="label">${escHtml(r.label)}:</span> <span class="value">${escHtml(r.val)}</span></div>
         <span class="formula">${escHtml(r.formula)}</span>`
    ).join('');

    updateCoordinateDiagram();
    if (!skipHistory) {
        addToHistory(ui('u295', 'Graphing', 'Qrafik', (typeof lang !== 'undefined' ? lang : undefined)), `A(${v.x1},${v.y1}) B(${v.x2},${v.y2})`, `|AB|=${formatNumber(res.distance)}, ${res.equation}`);
    }
}
window.calcCoordinateMethod = calcCoordinateMethod;

function updateVectorDiagram() {
    const geoContainer = document.getElementById('geometry-diagram-container');
    if (!geoContainer || !window.VisualCharts) return;
    const lang = getActiveLang();
    const parseOpt = (id, fb) => {
        const raw = document.getElementById(id)?.value.trim();
        if (!raw) return fb;
        try {
            const v = MathCore.evaluate(raw, { angleMode: 'DEG', lang });
            return isFinite(v) ? v : fb;
        } catch { return fb; }
    };
    const vals = {
        x1: parseOpt('vecX1', 3),
        y1: parseOpt('vecY1', 1),
        x2: parseOpt('vecX2', 1),
        y2: parseOpt('vecY2', 3)
    };
    geoContainer.innerHTML = VisualCharts.renderGeometry('vector', 'uv', vals, lang);
}

function calcPlaneVectors(skipHistory = false) {
    const out = document.getElementById('vectorResult');
    if (!out) return;
    const lang = getActiveLang();
    const parsed = readNumericExprPair([
        { elId: 'vecX1', key: 'x1', label: 'x₁' },
        { elId: 'vecY1', key: 'y1', label: 'y₁' },
        { elId: 'vecX2', key: 'x2', label: 'x₂' },
        { elId: 'vecY2', key: 'y2', label: 'y₂' }
    ], lang);

    if (parsed.error) {
        out.innerHTML = `<span class="error">${escHtml(parsed.error)}</span>`;
        return;
    }

    const v = parsed.vals;
    const res = MathCore.planeVectors(v.x1, v.y1, v.x2, v.y2);
    const angleStr = res.angleDeg !== null
        ? `${formatNumber(res.angleDeg)}° (${formatNumber(res.angleRad)} rad)`
        : (ui('u296', 'Undefined (zero vector)', 'Təyin olunmayıb (sıfır vektor)', (typeof lang !== 'undefined' ? lang : undefined)));

    const items = [
        { label: 'u + v', formula: '(x₁ + x₂, y₁ + y₂)', val: `(${formatNumber(res.sum.x)}, ${formatNumber(res.sum.y)})` },
        { label: 'u − v', formula: '(x₁ − x₂, y₁ − y₂)', val: `(${formatNumber(res.diff.x)}, ${formatNumber(res.diff.y)})` },
        { label: '|u|', formula: '|u| = √(x₁² + y₁²)', val: formatNumber(res.magU) },
        { label: '|v|', formula: '|v| = √(x₂² + y₂²)', val: formatNumber(res.magV) },
        { label: ui('u297', 'Dot product (u·v)', 'Skalyar hasil (u·v)', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'u · v = x₁x₂ + y₁y₂', val: formatNumber(res.dot) },
        { label: ui('u298', 'Angle θ (DEG / RAD)', 'Bucaq θ (DEG / RAD)', (typeof lang !== 'undefined' ? lang : undefined)), formula: 'cos θ = (u · v) / (|u| · |v|)', val: angleStr }
    ];

    out.innerHTML = items.map(r =>
        `<div><span class="label">${escHtml(r.label)}:</span> <span class="value">${escHtml(r.val)}</span></div>
         <span class="formula">${escHtml(r.formula)}</span>`
    ).join('');

    updateVectorDiagram();
    if (!skipHistory) {
        addToHistory(ui('u295', 'Graphing', 'Qrafik', (typeof lang !== 'undefined' ? lang : undefined)), `u(${v.x1},${v.y1}) · v(${v.x2},${v.y2})`, `${formatNumber(res.dot)}, θ=${angleStr}`);
    }
}
window.calcPlaneVectors = calcPlaneVectors;

function isGraphFullscreenOpen() {
    const card = document.getElementById('rightWorkspaceCard');
    return Boolean(card && card.classList.contains('is-graph-fullscreen'));
}

function redrawGraphForViewport() {
    const canvasContainer = document.getElementById('canvas-container');
    if (!canvasContainer || canvasContainer.classList.contains('hidden')) return;
    if (graphRenderState) {
        const canvas = document.getElementById('graphCanvas');
        const wrapper = canvas ? canvas.parentElement : null;
        const w = (wrapper && wrapper.clientWidth > 50) ? wrapper.clientWidth : graphRenderState.w;
        const h = (wrapper && wrapper.clientHeight > 50) ? wrapper.clientHeight : graphRenderState.h;
        if (w > 0 && h > 0 && typeof graphingState !== 'undefined' && !graphingState.options.autoY && graphingState.options.axisZoomLock === 'XY') {
            const xSpan = graphRenderState.xMax - graphRenderState.xMin;
            const yCenter = (graphRenderState.yMin + graphRenderState.yMax) / 2;
            const targetYSpan = xSpan * (h / w);
            graphRenderState.yMin = yCenter - targetYSpan / 2;
            graphRenderState.yMax = yCenter + targetYSpan / 2;
        }
        drawGraphScene(graphRenderState, null);
    } else if (document.getElementById('sec-graphing')?.classList.contains('active')) {
        plotGraphingHub(true);
    }
}

function setGraphFullscreen(force) {
    const card = document.getElementById('rightWorkspaceCard');
    const btn = document.getElementById('graph-fullscreen-btn');
    if (!card) return false;

    const currentlyOpen = card.classList.contains('is-graph-fullscreen');
    const next = typeof force === 'boolean' ? force : !currentlyOpen;
    if (next === currentlyOpen) return next;

    card.classList.toggle('is-graph-fullscreen', next);
    document.body.classList.toggle('graph-fullscreen-open', next);

    if (btn) {
        btn.classList.toggle('is-active', next);
        btn.setAttribute('aria-expanded', next ? 'true' : 'false');
        const titleKey = next ? 'graphFullscreenExit' : 'graphFullscreenEnter';
        const fallbackTitle = next
            ? ui('uFullscreenExit', 'Exit fullscreen', 'Tam ekrandan çıx', (typeof lang !== 'undefined' ? lang : undefined))
            : ui('uFullscreenEnter', 'Fullscreen', 'Tam ekran', (typeof lang !== 'undefined' ? lang : undefined));
        const resolvedTitle = window.I18n ? I18n.t(titleKey, fallbackTitle) : fallbackTitle;
        btn.dataset.i18nTitle = titleKey;
        btn.title = resolvedTitle;
        btn.setAttribute('aria-label', resolvedTitle);
    }

    redrawGraphForViewport();
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(redrawGraphForViewport);
    }
    return next;
}

function initGraphFullscreen() {
    const btn = document.getElementById('graph-fullscreen-btn');
    if (btn) {
        btn.addEventListener('click', () => {
            setGraphFullscreen();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isGraphFullscreenOpen()) {
            e.preventDefault();
            e.stopPropagation();
            setGraphFullscreen(false);
        }
    }, true);

    window.addEventListener('resize', () => {
        if (isGraphFullscreenOpen()) {
            redrawGraphForViewport();
        }
    });
}

function applyGraphViewportBounds(newXMin, newXMax, newYMin, newYMax) {
    const xSpan = newXMax - newXMin;
    const ySpan = newYMax - newYMin;
    if (![newXMin, newXMax, newYMin, newYMax].every(isFinite)) return;
    if (xSpan < 1e-4 || xSpan > 1e6 || ySpan < 1e-4 || ySpan > 1e6) return;

    const formatBound = (n) => Number(n.toPrecision(6));
    const nxMin = formatBound(newXMin);
    const nxMax = formatBound(newXMax);
    const nyMin = formatBound(newYMin);
    const nyMax = formatBound(newYMax);

    if (isGraphingHubActive() && typeof graphingState !== 'undefined') {
        graphingState.options.xMin = nxMin;
        graphingState.options.xMax = nxMax;
        graphingState.options.yMin = nyMin;
        graphingState.options.yMax = nyMax;
        graphingState.options.autoY = false;

        const xMinEl = document.getElementById('graphXMin');
        const xMaxEl = document.getElementById('graphXMax');
        const yMinEl = document.getElementById('graphYMin');
        const yMaxEl = document.getElementById('graphYMax');
        const autoYEl = document.getElementById('graphAutoY');
        if (xMinEl) xMinEl.value = nxMin;
        if (xMaxEl) xMaxEl.value = nxMax;
        if (yMinEl) yMinEl.value = nyMin;
        if (yMaxEl) yMaxEl.value = nyMax;
        if (autoYEl) autoYEl.checked = false;

        plotGraphingHub(true);
    } else if (graphRenderState) {
        graphRenderState.xMin = nxMin;
        graphRenderState.xMax = nxMax;
        graphRenderState.yMin = nyMin;
        graphRenderState.yMax = nyMax;
        drawGraphScene(graphRenderState, null);
    }
}

function initGraphCrosshair() {
    const canvas = document.getElementById('graphCanvas');
    const badge = document.getElementById('graphCrosshairBadge');
    if (!canvas) return;

    let lastSnappedPoiKey = null;

    const getLocalizedPoiLabel = (kind) => {
            switch (kind) {
            case 'root': return ui('u299', 'Root', 'Kök', (typeof lang !== 'undefined' ? lang : undefined));
            case 'yIntercept': return ui('u300', 'Y-intercept', 'Y-kəsişmə', (typeof lang !== 'undefined' ? lang : undefined));
            case 'max': return ui('u301', 'Local Max', 'Maksimum', (typeof lang !== 'undefined' ? lang : undefined));
            case 'min': return ui('u302', 'Local Min', 'Minimum', (typeof lang !== 'undefined' ? lang : undefined));
            case 'intersection': return ui('u303', 'Intersection', 'Kəsişmə', (typeof lang !== 'undefined' ? lang : undefined));
            default: return ui('u304', 'Point', 'Nöqtə', (typeof lang !== 'undefined' ? lang : undefined));
        }
    };

    const handlePointer = (clientX, clientY) => {
        if (!graphRenderState) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        let px = clientX - rect.left;
        let py = clientY - rect.top;
        if (px < 0 || px > rect.width || py < 0 || py > rect.height) return;

        const { xMin, xMax, yMin, yMax, curves = [], params = {}, angleMode = 'RAD', pois = [] } = graphRenderState;
        const toCanvasX = x => ((x - xMin) / (xMax - xMin)) * rect.width;
        const toCanvasY = y => rect.height - ((y - yMin) / (yMax - yMin)) * rect.height;

        const snappedPoi = (window.VisualCharts && typeof VisualCharts.findSnappedPOI === 'function')
            ? VisualCharts.findSnappedPOI(pois, px, py, toCanvasX, toCanvasY, 24)
            : null;

        let xVal;
        let yVals;
        if (snappedPoi) {
            px = snappedPoi.cx;
            py = snappedPoi.cy;
            xVal = snappedPoi.x;
            yVals = curves.map(c => evalGraphExpr(c.expr, xVal, params, angleMode));
            const poiKey = `${snappedPoi.kind}:${snappedPoi.x}:${snappedPoi.y}:${snappedPoi.curveLabel}`;
            if (poiKey !== lastSnappedPoiKey) {
                lastSnappedPoiKey = poiKey;
            }
        } else {
            lastSnappedPoiKey = null;
            xVal = xMin + (px / rect.width) * (xMax - xMin);
            yVals = curves.map(c => evalGraphExpr(c.expr, xVal, params, angleMode));
        }

        drawGraphScene(graphRenderState, { px, py, x: xVal, yVals, snappedPoi });

        if (badge) {
            if (snappedPoi) {
                const poiTitle = getLocalizedPoiLabel(snappedPoi.kind);
                badge.textContent = `${poiTitle} (${snappedPoi.curveLabel}): (${formatAxis(snappedPoi.x)}, ${formatAxis(snappedPoi.y)})`;
            } else {
                const xStr = formatAxis(xVal);
                const parts = [`x: ${xStr}`];
                curves.forEach((c, idx) => {
                    const yv = yVals[idx];
                    const yStr = isFinite(yv) ? formatAxis(yv) : '—';
                    parts.push(`${c.label}: ${yStr}`);
                });
                badge.textContent = parts.join('  |  ');
            }
            badge.classList.remove('hidden');
        }
    };

    const clearPointer = () => {
        lastSnappedPoiKey = null;
        if (badge) badge.classList.add('hidden');
        if (graphRenderState) drawGraphScene(graphRenderState, null);
    };

    let mouseDragState = null;
    let touchState = null;

    const getBounds = () => graphRenderState ? ({
        xMin: graphRenderState.xMin,
        xMax: graphRenderState.xMax,
        yMin: graphRenderState.yMin,
        yMax: graphRenderState.yMax
    }) : null;

    const panFromDrag = (dxPx, dyPx, startBounds) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height || !startBounds) return;
        const xSpan = startBounds.xMax - startBounds.xMin;
        const ySpan = startBounds.yMax - startBounds.yMin;
        const mathDx = (dxPx / rect.width) * xSpan;
        const mathDy = (dyPx / rect.height) * ySpan;
        applyGraphViewportBounds(
            startBounds.xMin - mathDx,
            startBounds.xMax - mathDx,
            startBounds.yMin + mathDy,
            startBounds.yMax + mathDy
        );
    };

    const zoomAtPoint = (factor, clientX, clientY) => {
        const bounds = getBounds();
        if (!bounds) return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const rx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
        const ry = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
        const lock = (typeof graphingState !== 'undefined' && graphingState.options.axisZoomLock) || 'XY';
        const xFactor = lock === 'Y' ? 1 : factor;
        const yFactor = lock === 'X' ? 1 : factor;

        const xSpan = bounds.xMax - bounds.xMin;
        const ySpan = bounds.yMax - bounds.yMin;
        const anchorX = bounds.xMin + rx * xSpan;
        const anchorY = bounds.yMax - ry * ySpan;
        const newXSpan = xSpan * xFactor;
        const newYSpan = ySpan * yFactor;
        const newXMin = anchorX - rx * newXSpan;
        const newYMax = anchorY + ry * newYSpan;
        applyGraphViewportBounds(newXMin, newXMin + newXSpan, newYMax - newYSpan, newYMax);
    };

    canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        const bounds = getBounds();
        if (bounds) {
            mouseDragState = { startX: e.clientX, startY: e.clientY, moved: false, bounds };
        }
        handlePointer(e.clientX, e.clientY);
    });

    canvas.addEventListener('mousemove', (e) => {
        if (mouseDragState) return;
        handlePointer(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e) => {
        if (!mouseDragState) return;
        const dx = e.clientX - mouseDragState.startX;
        const dy = e.clientY - mouseDragState.startY;
        if (!mouseDragState.moved && Math.hypot(dx, dy) > 3) {
            mouseDragState.moved = true;
            canvas.style.cursor = 'grabbing';
            if (badge) badge.classList.add('hidden');
        }
        if (mouseDragState.moved) {
            panFromDrag(dx, dy, mouseDragState.bounds);
        }
    });

    window.addEventListener('mouseup', () => {
        if (!mouseDragState) return;
        const wasDragged = mouseDragState.moved;
        mouseDragState = null;
        canvas.style.cursor = '';
        if (wasDragged && badge) badge.classList.add('hidden');
    });

    canvas.addEventListener('mouseleave', () => {
        if (!mouseDragState) clearPointer();
    });

    canvas.addEventListener('wheel', (e) => {
        if (!graphRenderState) return;
        e.preventDefault();
        const delta = Math.max(-160, Math.min(160, e.deltaY));
        const factor = Math.pow(1.0018, delta);
        if (badge) badge.classList.add('hidden');
        zoomAtPoint(factor, e.clientX, e.clientY);
    }, { passive: false });

    canvas.addEventListener('touchstart', (e) => {
        const bounds = getBounds();
        if (!bounds || !e.touches) return;
        if (e.touches.length === 1) {
            const t = e.touches[0];
            touchState = { mode: 'one', startX: t.clientX, startY: t.clientY, moved: false, bounds };
            handlePointer(t.clientX, t.clientY);
        } else if (e.touches.length >= 2) {
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            if (badge) badge.classList.add('hidden');
            touchState = {
                mode: 'pinch',
                startDist: Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)),
                startMidX: (t1.clientX + t2.clientX) / 2,
                startMidY: (t1.clientY + t2.clientY) / 2,
                bounds
            };
        }
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
        if (!e.touches || !touchState) return;
        e.preventDefault();
        if (touchState.mode === 'one' && e.touches.length === 1) {
            const t = e.touches[0];
            const dx = t.clientX - touchState.startX;
            const dy = t.clientY - touchState.startY;
            if (!touchState.moved && Math.hypot(dx, dy) > 4) {
                touchState.moved = true;
                if (badge) badge.classList.add('hidden');
            }
            if (touchState.moved) {
                panFromDrag(dx, dy, touchState.bounds);
            } else {
                handlePointer(t.clientX, t.clientY);
            }
        } else if (touchState.mode === 'pinch' && e.touches.length >= 2) {
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const curDist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
            const midX = (t1.clientX + t2.clientX) / 2;
            const midY = (t1.clientY + t2.clientY) / 2;
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;

            const factor = touchState.startDist / curDist;
            const lock = (typeof graphingState !== 'undefined' && graphingState.options.axisZoomLock) || 'XY';
            const xFactor = lock === 'Y' ? 1 : factor;
            const yFactor = lock === 'X' ? 1 : factor;
            const b = touchState.bounds;
            const rx0 = (touchState.startMidX - rect.left) / rect.width;
            const ry0 = (touchState.startMidY - rect.top) / rect.height;
            const rx1 = (midX - rect.left) / rect.width;
            const ry1 = (midY - rect.top) / rect.height;

            const xSpan = b.xMax - b.xMin;
            const ySpan = b.yMax - b.yMin;
            const anchorX = b.xMin + rx0 * xSpan;
            const anchorY = b.yMax - ry0 * ySpan;
            const newXSpan = xSpan * xFactor;
            const newYSpan = ySpan * yFactor;
            const newXMin = anchorX - rx1 * newXSpan;
            const newYMax = anchorY + ry1 * newYSpan;
            applyGraphViewportBounds(newXMin, newXMin + newXSpan, newYMax - newYSpan, newYMax);
        }
    }, { passive: false });

    const endTouch = (e) => {
        if (!e.touches || e.touches.length === 0) {
            touchState = null;
            clearPointer();
        } else if (e.touches.length === 1) {
            const bounds = getBounds();
            const t = e.touches[0];
            touchState = bounds ? { mode: 'one', startX: t.clientX, startY: t.clientY, moved: true, bounds } : null;
        }
    };
    canvas.addEventListener('touchend', endTouch);
    canvas.addEventListener('touchcancel', endTouch);
}

function evalGraphExpr(expr, x, params = {}, angleMode = 'RAD') {
    try {
        if (window.MathCore && typeof MathCore.evaluate === 'function') {
            return MathCore.evaluate(expr, { ...params, x, angleMode });
        }
        return NaN;
    } catch { return NaN; }
}

function plotGraphingHub(skipHistory = false) {
    const canvas = document.getElementById('graphCanvas');
    if (!canvas) return;

    const opts = graphingState.options;
    const xMin = isFinite(opts.xMin) ? opts.xMin : -10;
    const xMax = isFinite(opts.xMax) ? opts.xMax : 10;
    if (xMax <= xMin) return;

    const params = getGraphParamContext();
    const angleMode = opts.angleMode || 'RAD';
    const lineWidth = opts.lineWidth || 2.5;

    const curves = graphingState.functions
        .map((fn, idx) => {
            const rhs = stripGraphExprLHS(fn.expr);
            return {
                id: fn.id,
                label: `f${toSubscriptIndex(idx + 1)}(x)`,
                rawExpr: fn.expr,
                expr: rhs,
                color: fn.color,
                visible: fn.visible
            };
        })
        .filter(c => c.visible && c.expr.length > 0);

    const wrapper = canvas.parentElement;
    const w = (wrapper && wrapper.clientWidth > 50) ? wrapper.clientWidth : 400;
    const h = (wrapper && wrapper.clientHeight > 50) ? wrapper.clientHeight : Math.min(w * 0.65, 450);

    let yMin = opts.yMin;
    let yMax = opts.yMax;

    if (opts.autoY) {
        const samples = [];
        const step = (xMax - xMin) / w;
        for (let px = 0; px <= w; px++) {
            const x = xMin + px * step;
            for (const c of curves) {
                const y = evalGraphExpr(c.expr, x, params, angleMode);
                if (isFinite(y) && Math.abs(y) < 1e6) samples.push(y);
            }
        }
        if (samples.length > 0) {
            yMin = Math.min(...samples);
            yMax = Math.max(...samples);
            const yPad = (yMax - yMin) * 0.12 || 2;
            yMin -= yPad;
            yMax += yPad;
        } else {
            const halfY = ((xMax - xMin) * (h / w)) / 2;
            yMin = -halfY;
            yMax = halfY;
        }
    } else if (opts.axisZoomLock !== 'X' && opts.axisZoomLock !== 'Y') {
        // Maintain 1:1 isotropic aspect ratio (1 unit on X === 1 unit on Y in pixels)
        const yCenter = (isFinite(yMin) && isFinite(yMax) && yMax > yMin) ? (yMin + yMax) / 2 : 0;
        const targetYSpan = (xMax - xMin) * (h / w);
        yMin = yCenter - targetYSpan / 2;
        yMax = yCenter + targetYSpan / 2;
    } else if (!isFinite(yMin) || !isFinite(yMax) || yMax <= yMin) {
        const halfY = ((xMax - xMin) * (h / w)) / 2;
        yMin = -halfY;
        yMax = halfY;
    }

    const poiResult = (window.VisualCharts && typeof VisualCharts.detectGraphPOIs === 'function')
        ? VisualCharts.detectGraphPOIs(curves, xMin, xMax, params, angleMode, window.MathCore)
        : { roots: [], yIntercepts: [], extrema: [], intersections: [], all: [] };

    const roots = poiResult.roots.length > 0
        ? poiResult.roots
        : (curves.length > 0 && window.MathCore && typeof MathCore.findRoots === 'function'
            ? MathCore.findRoots(curves[0].expr, xMin, xMax, 400, { ...params, angleMode })
            : []);

    const intersections = poiResult.intersections.length > 0
        ? poiResult.intersections
        : (curves.length >= 2 && window.MathCore && typeof MathCore.findIntersections === 'function'
            ? MathCore.findIntersections(curves[0].expr, curves[1].expr, xMin, xMax, 400, { ...params, angleMode })
            : []);

    graphRenderState = {
        curves,
        params,
        angleMode,
        lineWidth,
        xMin,
        xMax,
        yMin,
        yMax,
        w,
        h,
        roots,
        intersections,
        yIntercepts: poiResult.yIntercepts || [],
        extrema: poiResult.extrema || [],
        pois: poiResult.all || [],
        limitMarker: null
    };

    drawGraphScene(graphRenderState, null);

    const summaryEl = document.getElementById('graphAnalysisSummary');
    if (summaryEl) {
        if (curves.length === 0) {
            summaryEl.innerHTML = '';
        } else {
                    const noneTxt = ui('u305', 'None in visible range', 'Görünən diapazonda tapılmadı', (typeof lang !== 'undefined' ? lang : undefined));
            const rootsTxt = roots.length > 0
                ? roots.map(r => `(${formatNumber(r.x)}, 0)`).join(', ')
                : noneTxt;
            let sumHtml = `<div><span class="label">${escHtml(curves[0].label)} ${ui('u306', 'Roots (y = 0):', 'Köklər (y = 0):', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${escHtml(rootsTxt)}</span></div>`;
            if (curves.length >= 2) {
                const interTxt = intersections.length > 0
                    ? intersections.map(p => `(${formatNumber(p.x)}, ${formatNumber(p.y)})`).join(', ')
                    : noneTxt;
                sumHtml += `<div><span class="label">${ui('u307', 'Intersections', 'Kəsişmə nöqtələri', (typeof lang !== 'undefined' ? lang : undefined))} (${escHtml(curves[0].label)} = ${escHtml(curves[1].label)}):</span> <span class="value">${escHtml(interTxt)}</span></div>`;
            }
            summaryEl.innerHTML = sumHtml;
        }
    }

    if (!skipHistory && curves.length > 0) {
        const histExpr = curves.map(c => `${c.label}=${c.expr}`).join(', ');
        addToHistory(ui('uHistGraphing', 'Graphing', 'Qrafik', (typeof lang !== 'undefined' ? lang : undefined)), histExpr, `[${xMin}, ${xMax}]`);
    }
}

function plotFunction(customExpr, skipHistory = false, options = {}) {
    if (typeof customExpr !== 'string' || !customExpr.trim()) {
        plotGraphingHub(skipHistory);
        return;
    }

    const expr = stripGraphExprLHS(customExpr);
    const canvas = document.getElementById('graphCanvas');
    const xMin = (typeof options.xMin === 'number' && isFinite(options.xMin)) ? options.xMin : -10;
    const xMax = (typeof options.xMax === 'number' && isFinite(options.xMax)) ? options.xMax : 10;
    if (!canvas || !expr || xMax <= xMin) return;

    const wrapper = canvas.parentElement;
    const w = (wrapper && wrapper.clientWidth > 50) ? wrapper.clientWidth : 400;
    const h = (wrapper && wrapper.clientHeight > 50) ? wrapper.clientHeight : Math.min(w * 0.65, 450);

    const samples = [];
    const step = (xMax - xMin) / w;
    for (let px = 0; px <= w; px++) {
        const x = xMin + px * step;
        const y1 = evalGraphExpr(expr, x, {}, 'RAD');
        if (isFinite(y1) && Math.abs(y1) < 1e6) samples.push(y1);
    }

    if (options.limitMarker && isFinite(options.limitMarker.y)) {
        samples.push(options.limitMarker.y);
    }

    if (samples.length === 0) return;

    let yMin = Math.min(...samples);
    let yMax = Math.max(...samples);
    const yPad = (yMax - yMin) * 0.12 || 2;
    yMin -= yPad;
    yMax += yPad;

    const roots = (window.MathCore && typeof MathCore.findRoots === 'function')
        ? MathCore.findRoots(expr, xMin, xMax, 400, { angleMode: 'RAD' })
        : [];

    graphRenderState = {
        curves: [{
            id: 'single',
            label: 'f(x)',
            rawExpr: customExpr,
            expr,
            color: GRAPH_PALETTE[0],
            visible: true
        }],
        params: {},
        angleMode: 'RAD',
        lineWidth: 2.5,
        xMin,
        xMax,
        yMin,
        yMax,
        w,
        h,
        roots,
        intersections: [],
        limitMarker: options.limitMarker || null
    };

    drawGraphScene(graphRenderState, null);
}

function drawGraphScene(state, crosshair) {
    const canvas = document.getElementById('graphCanvas');
    if (!canvas || !state) return;

    const { curves = [], params = {}, angleMode = 'RAD', lineWidth = 2.5, xMin, xMax, yMin, yMax, roots, intersections, yIntercepts = [], extrema = [], limitMarker } = state;
    const wrapper = canvas.parentElement;
    const dpr = window.devicePixelRatio || 1;
    const w = (wrapper && wrapper.clientWidth > 50) ? wrapper.clientWidth : state.w;
    const h = (wrapper && wrapper.clientHeight > 50) ? wrapper.clientHeight : state.h;
    state.w = w;
    state.h = h;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const style = getComputedStyle(document.body);
    const bgColor = style.getPropertyValue('--bg-card').trim() || '#1a1a36';
    const gridColor = style.getPropertyValue('--graph-grid').trim() || '#2a2a4e';
    const axisColor = style.getPropertyValue('--graph-axis').trim() || '#64748b';
    const defaultLineColor = style.getPropertyValue('--graph-line').trim() || '#6366f1';
    const rootColor = '#f59e0b';
    const interColor = '#06b6d4';
    const limitColor = '#f43f5e';
    const textColor = style.getPropertyValue('--text-sec').trim() || '#94a3b8';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    const toCanvasX = x => ((x - xMin) / (xMax - xMin)) * w;
    const toCanvasY = y => h - ((y - yMin) / (yMax - yMin)) * h;
    const step = (xMax - xMin) / w;

    // Grid lines
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 0.5;
    ctx.font = '11px sans-serif';
    ctx.fillStyle = textColor;

    const xStep = niceStep(xMax - xMin, 8);
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
        const px = toCanvasX(x);
        ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
        ctx.fillText(formatAxis(x), px + 3, h - 5);
    }

    const pxPerUnitX = w / (xMax - xMin);
    const pxPerUnitY = h / (yMax - yMin);
    const isIsotropic = Math.abs(pxPerUnitX - pxPerUnitY) / Math.max(pxPerUnitX, pxPerUnitY) < 0.05;
    const yStep = isIsotropic ? xStep : niceStep(yMax - yMin, 8);
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
        const py = toCanvasY(y);
        ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke();
        ctx.fillText(formatAxis(y), 4, py - 4);
    }

    // Axes
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.5;
    if (yMin <= 0 && yMax >= 0) {
        const py = toCanvasY(0);
        ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke();
    }
    if (xMin <= 0 && xMax >= 0) {
        const px = toCanvasX(0);
        ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
    }

    const drawCurve = (fnExpr, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        let started = false;
        let prevCy = null;
        for (let px = 0; px <= w; px++) {
            const x = xMin + px * step;
            const y = evalGraphExpr(fnExpr, x, params, angleMode);
            const cy = toCanvasY(y);
            if (!isFinite(y) || cy < -h * 2 || cy > h * 3 || (prevCy !== null && Math.abs(cy - prevCy) > h * 1.2)) {
                started = false;
                prevCy = isFinite(y) ? cy : null;
                continue;
            }
            if (!started) {
                ctx.moveTo(px, cy);
                started = true;
            } else {
                ctx.lineTo(px, cy);
            }
            prevCy = cy;
        }
        ctx.stroke();
    };

    curves.forEach((c, idx) => {
        drawCurve(c.expr, c.color || (idx === 0 ? defaultLineColor : GRAPH_PALETTE[idx % GRAPH_PALETTE.length]));
    });

    // Root markers (y = 0)
    if (roots && roots.length > 0 && !limitMarker) {
        for (const r of roots.slice(0, 12)) {
            const rx = toCanvasX(r.x);
            const ry = toCanvasY(0);
            if (rx < 0 || rx > w || ry < 0 || ry > h) continue;
            ctx.beginPath();
            ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = rootColor;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = bgColor;
            ctx.stroke();
        }
    }

    // Y-intercept markers (0, f(0)) & Local Extrema (f'(x) = 0)
    if (!limitMarker) {
        if (yIntercepts && yIntercepts.length > 0) {
            for (const p of yIntercepts.slice(0, 8)) {
                const px = toCanvasX(p.x);
                const py = toCanvasY(p.y);
                if (px < 0 || px > w || py < 0 || py > h) continue;
                ctx.beginPath();
                ctx.arc(px, py, 4.5, 0, Math.PI * 2);
                ctx.fillStyle = '#10B981';
                ctx.fill();
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = bgColor;
                ctx.stroke();
            }
        }
        if (extrema && extrema.length > 0) {
            for (const p of extrema.slice(0, 12)) {
                const px = toCanvasX(p.x);
                const py = toCanvasY(p.y);
                if (px < 0 || px > w || py < 0 || py > h) continue;
                ctx.beginPath();
                ctx.arc(px, py, 5, 0, Math.PI * 2);
                ctx.fillStyle = '#a855f7';
                ctx.fill();
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = '#ffffff';
                ctx.stroke();
            }
        }
    }

    // Intersection markers (f1 = f2)
    if (intersections && intersections.length > 0 && !limitMarker) {
        for (const p of intersections.slice(0, 12)) {
            const ix = toCanvasX(p.x);
            const iy = toCanvasY(p.y);
            if (ix < 0 || ix > w || iy < 0 || iy > h) continue;
            ctx.beginPath();
            ctx.arc(ix, iy, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = interColor;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();
            ctx.fillStyle = interColor;
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.fillText(`(${formatAxis(p.x)}, ${formatAxis(p.y)})`, Math.min(ix + 8, w - 85), Math.max(iy - 8, 14));
        }
    }

    // Limit marker (a, L) or horizontal asymptote y = L
    if (limitMarker && isFinite(limitMarker.y)) {
        const ly = toCanvasY(limitMarker.y);
        if (limitMarker.isInfiniteTarget) {
            if (ly >= 0 && ly <= h) {
                ctx.save();
                ctx.setLineDash([6, 4]);
                ctx.strokeStyle = limitColor;
                ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke();
                ctx.restore();
                ctx.fillStyle = limitColor;
                ctx.font = 'bold 11px JetBrains Mono, monospace';
                ctx.fillText(`y = ${limitMarker.valueLabel}`, 10, Math.max(ly - 6, 14));
            }
        } else if (isFinite(limitMarker.x)) {
            const lx = toCanvasX(limitMarker.x);
            if (lx >= 0 && lx <= w && ly >= 0 && ly <= h) {
                ctx.save();
                ctx.setLineDash([4, 4]);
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
                ctx.fillText(`(${limitMarker.targetLabel}, ${limitMarker.valueLabel})`, Math.min(lx + 10, w - 95), Math.max(ly - 10, 16));
            }
        }
    }

    // Legend when multiple curves are plotted
    if (curves.length >= 2) {
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        let lx = 10;
        curves.slice(0, 6).forEach((c) => {
            ctx.fillStyle = c.color || defaultLineColor;
            const txt = `● ${c.label}`;
            ctx.fillText(txt, lx, 18);
            lx += Math.max(60, ctx.measureText(txt).width + 12);
        });
    }

    // Live crosshair overlay
    if (crosshair) {
        const { px, py, yVals = [], snappedPoi = null } = crosshair;
        const primaryY = yVals[0];
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = axisColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, 0); ctx.lineTo(px, h);
        const snapPy = snappedPoi ? snappedPoi.cy : (isFinite(primaryY) ? toCanvasY(primaryY) : py);
        if (snapPy >= 0 && snapPy <= h) {
            ctx.moveTo(0, snapPy); ctx.lineTo(w, snapPy);
        }
        ctx.stroke();
        ctx.restore();

        if (snappedPoi) {
            ctx.beginPath();
            ctx.arc(snappedPoi.cx, snappedPoi.cy, 9, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(79, 70, 229, 0.22)';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();
        } else {
            curves.forEach((c, idx) => {
                const yv = yVals[idx];
                if (isFinite(yv)) {
                    const cy = toCanvasY(yv);
                    if (cy >= -10 && cy <= h + 10) {
                        ctx.beginPath();
                        ctx.arc(px, cy, 4.5, 0, Math.PI * 2);
                        ctx.fillStyle = c.color || defaultLineColor;
                        ctx.fill();
                        ctx.lineWidth = 1.5;
                        ctx.strokeStyle = '#ffffff';
                        ctx.stroke();
                    }
                }
            });
        }
    }
}

function niceStep(range, maxTicks) {
    const rough = range / maxTicks;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
    const frac = rough / pow10;
    let nice;
    if (frac <= 1.5) nice = 1;
    else if (frac <= 3) nice = 2;
    else if (frac <= 7) nice = 5;
    else nice = 10;
    return nice * pow10;
}

function formatAxis(n) {
    if (Math.abs(n) < 1e-10) return '0';
    if (Math.abs(n) >= 1000 || (Math.abs(n) < 0.01 && n !== 0)) return n.toExponential(1);
    return parseFloat(n.toPrecision(4)).toString();
}

/* ==========================================================
   8. STATISTICS & PROBABILITY
   ========================================================== */
function calcStatistics() {
    const raw = document.getElementById('statData').value.trim();
    const out = document.getElementById('statsResult');
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : n => n;

    if (!raw) { out.innerHTML = `<span class="error">${ui('u308', 'Please enter numbers.', 'Ədədlər daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }

    const data = raw.split(/[,;\s]+/).map(Number).filter(n => !isNaN(n));
    if (data.length === 0) { out.innerHTML = `<span class="error">${ui('u309', 'No valid numbers found.', 'Düzgün ədədlər tapılmadı.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return; }

    const n = data.length;
    const sum = clean(data.reduce((a, b) => a + b, 0));
    const mean = clean(sum / n);

    // Median
    const sorted = [...data].sort((a, b) => a - b);
    const median = clean(n % 2 === 1 ? sorted[Math.floor(n/2)] : (sorted[n/2 - 1] + sorted[n/2]) / 2);

    // Mode
    const freq = {};
    data.forEach(v => freq[v] = (freq[v] || 0) + 1);
    const maxFreq = Math.max(...Object.values(freq));
    const modes = Object.keys(freq).filter(k => freq[k] === maxFreq).map(Number);
    const modeStr = maxFreq === 1
        ? (ui('u310', 'none (all values are unique)', 'yoxdur (bütün ədədlər fərqlidir)', (typeof lang !== 'undefined' ? lang : undefined)))
        : modes.join(', ');

    // Variance & Std deviation
    const variance = clean(data.reduce((s, v) => s + (v - mean) ** 2, 0) / n);
    const stdDev = clean(Math.sqrt(variance));
    const range = clean(sorted[n-1] - sorted[0]);

    let html = `
        <div><span class="label">${ui('u311', 'Count (n):', 'Ədəd sayı (n):', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${n}</span></div>
        <div><span class="label">${ui('u312', 'Sum:', 'Cəmi:', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${formatNumber(sum)}</span></div>
        <div><span class="label">${ui('u313', 'Mean (x̄):', 'Ədədi orta (x̄):', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${formatNumber(mean)}</span></div>
        <span class="formula">x̄ = Σxᵢ / n = ${formatNumber(sum)} / ${n} = ${formatNumber(mean)}</span>
        <div><span class="label">${ui('u314', 'Median:', 'Median:', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${formatNumber(median)}</span></div>
        <div><span class="label">${ui('u315', 'Mode:', 'Moda:', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${modeStr}</span></div>
        <div><span class="label">${ui('u316', 'Range:', 'Yayılma (Range):', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${formatNumber(range)}</span></div>
        <div><span class="label">${ui('u317', 'Variance (σ²):', 'Dispersiya (σ²):', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${formatNumber(variance)}</span></div>
        <div><span class="label">${ui('u318', 'Standard Deviation (σ):', 'Standart kənarlaşma (σ):', (typeof lang !== 'undefined' ? lang : undefined))}</span> <span class="value">${formatNumber(stdDev)}</span></div>
        <span class="formula">σ = √(Σ(xᵢ − x̄)² / n) = ${formatNumber(stdDev)}</span>
    `;
    out.innerHTML = html;
    updateStatisticsChart(data, { n, sum, mean, median, modes, variance, stdDev, range });
    addToHistory(ui('u319', 'Statistics', 'Statistika', (typeof lang !== 'undefined' ? lang : undefined)), `n=${n}`, `x̄=${formatNumber(mean)}, σ=${formatNumber(stdDev)}`);
}
window.calcStatistics = calcStatistics;

/* ---------- Permutation & Combination ---------- */
function factorial(n) {
    if (n < 0) return NaN;
    if (n <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
}

function calcPermutation() {
    const n = parseInt(document.getElementById('probN').value);
    const r = parseInt(document.getElementById('probR').value);
    const out = document.getElementById('probResult');
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : val => val;

    if (isNaN(n) || isNaN(r) || n < 0 || r < 0) {
        out.innerHTML = `<span class="error">${ui('u320', 'n and r must be non-negative integers.', 'n və r müsbət tam ədəd olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return;
    }
    if (r > n) {
        out.innerHTML = `<span class="error">${ui('u321', 'r ≤ n is required.', 'r ≤ n olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return;
    }

    const result = clean(factorial(n) / factorial(n - r));
    out.innerHTML = `<div><span class="label">P(${n}, ${r}) = </span><span class="value">${formatNumber(result)}</span></div>
                     <span class="formula">P(n, r) = n! / (n−r)! = ${n}! / ${n-r}! = ${formatNumber(result)}</span>`;
    addToHistory(ui('u319', 'Statistics', 'Statistika', (typeof lang !== 'undefined' ? lang : undefined)), `P(${n},${r})`, formatNumber(result));
}

function calcCombination() {
    const n = parseInt(document.getElementById('probN').value);
    const r = parseInt(document.getElementById('probR').value);
    const out = document.getElementById('probResult');
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : val => val;

    if (isNaN(n) || isNaN(r) || n < 0 || r < 0) {
        out.innerHTML = `<span class="error">${ui('u320', 'n and r must be non-negative integers.', 'n və r müsbət tam ədəd olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return;
    }
    if (r > n) {
        out.innerHTML = `<span class="error">${ui('u321', 'r ≤ n is required.', 'r ≤ n olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`; return;
    }

    const result = clean(factorial(n) / (factorial(r) * factorial(n - r)));
    out.innerHTML = `<div><span class="label">C(${n}, ${r}) = </span><span class="value">${formatNumber(result)}</span></div>
                     <span class="formula">C(n, r) = n! / (r! · (n−r)!) = ${n}! / (${r}! · ${n-r}!) = ${formatNumber(result)}</span>`;
    addToHistory(ui('u319', 'Statistics', 'Statistika', (typeof lang !== 'undefined' ? lang : undefined)), `C(${n},${r})`, formatNumber(result));
}

/* ==========================================================
   9. MATRICES
   ========================================================== */
function initMatrix() {
    buildMatrixInputs();
}

function buildMatrixInputs() {
    const size = parseInt(document.getElementById('matrixSize').value);
    buildGrid('matrixA', size);
    buildGrid('matrixB', size);
    onMatrixOpChange();
}

function buildGrid(containerId, size) {
    const container = document.getElementById(containerId);
    container.style.gridTemplateColumns = `repeat(${size}, 60px)`;
    container.innerHTML = '';
    for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
            const inp = document.createElement('input');
            inp.type = 'number';
            inp.step = 'any';
            inp.id = `${containerId}_${i}_${j}`;
            inp.value = '0';
            container.appendChild(inp);
        }
    }
}

function onMatrixOpChange() {
    const op = document.getElementById('matrixOp').value;
    const bBlock = document.getElementById('matrixBBlock');
    bBlock.style.display = op === 'detA' ? 'none' : '';
}

function getMatrix(containerId, size) {
    const m = [];
    for (let i = 0; i < size; i++) {
        const row = [];
        for (let j = 0; j < size; j++) {
            row.push(parseFloat(document.getElementById(`${containerId}_${i}_${j}`).value) || 0);
        }
        m.push(row);
    }
    return m;
}

function matToStr(m) {
    return m.map(row => '│ ' + row.map(v => formatNumber(v).padStart(8)).join('  ') + ' │').join('\n');
}

function calcMatrix() {
    const size = parseInt(document.getElementById('matrixSize').value);
    const op = document.getElementById('matrixOp').value;
    const A = getMatrix('matrixA', size);
    const out = document.getElementById('matrixResult');
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : val => val;
    const histBadge = ui('u322', 'Matrix', 'Matris', (typeof lang !== 'undefined' ? lang : undefined));
    const resWord = ui('u323', 'result', 'nəticə', (typeof lang !== 'undefined' ? lang : undefined));

    let html = '';

    if (op === 'detA') {
        const d = clean(size === 2 ? det2(A) : det3(A));
        html = `<div><span class="label">|A| = </span><span class="value">${formatNumber(d)}</span></div>`;
        if (size === 2) {
            html += `<span class="formula">|A| = a₁₁·a₂₂ − a₁₂·a₂₁ = ${A[0][0]}·${A[1][1]} − ${A[0][1]}·${A[1][0]}</span>`;
        }
        addToHistory(histBadge, `det ${size}×${size}`, formatNumber(d));
    } else {
        const B = getMatrix('matrixB', size);
        let result;

        if (op === 'add') {
            result = matAdd(A, B, size);
            html = `<div><span class="label">A + B =</span></div><pre style="color:var(--text);margin:.4rem 0">${matToStr(result)}</pre>`;
            addToHistory(histBadge, `${size}×${size} ${ui('u324', 'addition', 'toplama', (typeof lang !== 'undefined' ? lang : undefined))}`, resWord);
        } else if (op === 'subtract') {
            result = matSubtract(A, B, size);
            html = `<div><span class="label">A − B =</span></div><pre style="color:var(--text);margin:.4rem 0">${matToStr(result)}</pre>`;
            addToHistory(histBadge, `${size}×${size} ${ui('u325', 'subtraction', 'çıxma', (typeof lang !== 'undefined' ? lang : undefined))}`, resWord);
        } else if (op === 'multiply') {
            result = matMultiply(A, B, size);
            html = `<div><span class="label">A × B =</span></div><pre style="color:var(--text);margin:.4rem 0">${matToStr(result)}</pre>`;
            addToHistory(histBadge, `${size}×${size} ${ui('u326', 'multiplication', 'vurma', (typeof lang !== 'undefined' ? lang : undefined))}`, resWord);
        }
    }

    out.innerHTML = html;
}

function det2(m) {
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : val => val;
    return clean(m[0][0]*m[1][1] - m[0][1]*m[1][0]);
}

function matAdd(A, B, n) {
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : val => val;
    const R = [];
    for (let i = 0; i < n; i++) {
        R.push([]);
        for (let j = 0; j < n; j++) R[i].push(clean(A[i][j] + B[i][j]));
    }
    return R;
}

function matSubtract(A, B, n) {
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : val => val;
    const R = [];
    for (let i = 0; i < n; i++) {
        R.push([]);
        for (let j = 0; j < n; j++) R[i].push(clean(A[i][j] - B[i][j]));
    }
    return R;
}

function matMultiply(A, B, n) {
    const clean = (window.MathCore && MathCore.cleanPrecision) ? MathCore.cleanPrecision : val => val;
    const R = [];
    for (let i = 0; i < n; i++) {
        R.push([]);
        for (let j = 0; j < n; j++) {
            let sum = 0;
            for (let k = 0; k < n; k++) sum += A[i][k] * B[k][j];
            R[i].push(clean(sum));
        }
    }
    return R;
}

/* ==========================================================
   10. NUMBER THEORY & COMBINATORICS (v3.1.0)
   ========================================================== */
function toSuperscriptNum(n) {
    const map = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
    return String(n).split('').map(c => map[c] || c).join('');
}

function formatPrimeFactorization(n) {
    if (n === 1) return '1 = 1';
    const factors = (window.MathCore && MathCore.primeFactorize) ? MathCore.primeFactorize(n) : [];
    if (!factors.length) return `${n} = ${n}`;
    const rhs = factors.map(f => f.power > 1 ? `${f.prime}${toSuperscriptNum(f.power)}` : `${f.prime}`).join(' × ');
    return `${n} = ${rhs}`;
}

function calcGcdLcm() {
    const raw = document.getElementById('gcdLcmInput').value.trim();
    const out = document.getElementById('gcdLcmResult');

    if (!raw) {
        out.innerHTML = `<span class="error">${ui('u327', 'Please enter 2 or more positive integers.', 'Zəhmət olmasa 2 və ya daha çox müsbət tam ədəd daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    const parts = raw.split(',').map(s => s.trim()).filter(s => s !== '');
    if (parts.length < 2) {
        out.innerHTML = `<span class="error">${ui('u328', 'Please enter at least 2 comma-separated positive integers.', 'Vergüllə ayrılmış ən azı 2 müsbət tam ədəd daxil edin.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
        return;
    }

    const nums = [];
    for (const p of parts) {
        if (!/^\d+$/.test(p)) {
            out.innerHTML = `<span class="error">${ui('u329', 'All values must be positive integers.', 'Bütün qiymətlər müsbət tam ədəd olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
            return;
        }
        const val = parseInt(p, 10);
        if (val <= 0) {
            out.innerHTML = `<span class="error">${ui('u330', 'All integers must be greater than 0.', 'Bütün tam ədədlər 0-dan böyük olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined))}</span>`;
            return;
        }
        nums.push(val);
    }

    const gcdVal = MathCore.gcdMulti(nums);
    const lcmVal = MathCore.lcmMulti(nums);
    const gcdLabel = ui('u331', 'GCD', 'ƏBOB', (typeof lang !== 'undefined' ? lang : undefined));
    const lcmLabel = ui('u332', 'LCM', 'ƏKOB', (typeof lang !== 'undefined' ? lang : undefined));
    const primeLabel = ui('u333', 'Prime factorization:', 'Sadə vuruqlara ayırma:', (typeof lang !== 'undefined' ? lang : undefined));
    const factorLines = nums.map(n => `<div class="formula">${formatPrimeFactorization(n)}</div>`).join('');

    out.innerHTML = `
        <div><span class="label">${gcdLabel}(${nums.join(', ')}) = </span><span class="value">${formatNumber(gcdVal)}</span></div>
        <div><span class="label">${lcmLabel}(${nums.join(', ')}) = </span><span class="value">${formatNumber(lcmVal)}</span></div>
        <div class="mt-2"><span class="label">${primeLabel}</span></div>
        ${factorLines}
    `;

    addToHistory(
        ui('u319', 'Statistics', 'Statistika', (typeof lang !== 'undefined' ? lang : undefined)),
        `${gcdLabel}/${lcmLabel}(${nums.join(', ')})`,
        `${gcdLabel}=${formatNumber(gcdVal)}, ${lcmLabel}=${formatNumber(lcmVal)}`
    );
}
window.calcGcdLcm = calcGcdLcm;

function readNtCombInputs(requireK) {
    const nRaw = document.getElementById('ntCombN').value.trim();
    const kRaw = document.getElementById('ntCombK').value.trim();

    if (!/^\d+$/.test(nRaw)) {
        return { error: ui('u334', 'n must be a non-negative integer.', 'n mənfi olmayan tam ədəd olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined)) };
    }
    const n = parseInt(nRaw, 10);
    if (!requireK) {
        if (n > 170) return { error: ui('u335', 'n must be ≤ 170 to avoid overflow.', 'Daşmanın qarşısını almaq üçün n ≤ 170 olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined)) };
        return { n, k: 0 };
    }

    if (!/^\d+$/.test(kRaw)) {
        return { error: ui('u336', 'n and k must be non-negative integers.', 'n və k mənfi olmayan tam ədəd olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined)) };
    }
    const k = parseInt(kRaw, 10);
    if (k < 0 || k > n) {
        return { error: ui('u337', '0 ≤ k ≤ n is required.', '0 ≤ k ≤ n şərti ödənilməlidir.', (typeof lang !== 'undefined' ? lang : undefined)) };
    }
    if (n > 170) {
        return { error: ui('u335', 'n must be ≤ 170 to avoid overflow.', 'Daşmanın qarşısını almaq üçün n ≤ 170 olmalıdır.', (typeof lang !== 'undefined' ? lang : undefined)) };
    }
    return { n, k };
}

function calcFullPermutation() {
    const out = document.getElementById('ntCombResult');
    const parsed = readNtCombInputs(false);
    if (parsed.error) {
        out.innerHTML = `<span class="error">${escHtml(parsed.error)}</span>`;
        return;
    }
    const { n } = parsed;
    const res = MathCore.permutation(n);
    out.innerHTML = `
        <div><span class="label">${ui('u338', 'Permutation', 'Permutasiya', (typeof lang !== 'undefined' ? lang : undefined))} P(${n}) = </span><span class="value">${formatNumber(res)}</span></div>
        <span class="formula">Pₙ = n! = ${n}! = ${formatNumber(res)}</span>
    `;
    addToHistory(ui('u319', 'Statistics', 'Statistika', (typeof lang !== 'undefined' ? lang : undefined)), `P(${n})`, formatNumber(res));
}

function calcArrangement() {
    const out = document.getElementById('ntCombResult');
    const parsed = readNtCombInputs(true);
    if (parsed.error) {
        out.innerHTML = `<span class="error">${escHtml(parsed.error)}</span>`;
        return;
    }
    const { n, k } = parsed;
    const res = MathCore.arrangement(n, k);
    out.innerHTML = `
        <div><span class="label">${ui('u339', 'Arrangement', 'Aranjeman', (typeof lang !== 'undefined' ? lang : undefined))} A(${n}, ${k}) = </span><span class="value">${formatNumber(res)}</span></div>
        <span class="formula">Aₙᵏ = n! / (n − k)! = ${n}! / ${n - k}! = ${formatNumber(res)}</span>
    `;
    addToHistory(ui('u319', 'Statistics', 'Statistika', (typeof lang !== 'undefined' ? lang : undefined)), `A(${n},${k})`, formatNumber(res));
}

function calcFullCombination() {
    const out = document.getElementById('ntCombResult');
    const parsed = readNtCombInputs(true);
    if (parsed.error) {
        out.innerHTML = `<span class="error">${escHtml(parsed.error)}</span>`;
        return;
    }
    const { n, k } = parsed;
    const res = MathCore.combination(n, k);
    out.innerHTML = `
        <div><span class="label">${ui('u340', 'Combination', 'Kombinezon', (typeof lang !== 'undefined' ? lang : undefined))} C(${n}, ${k}) = </span><span class="value">${formatNumber(res)}</span></div>
        <span class="formula">Cₙᵏ = n! / (k!(n − k)!) = ${n}! / (${k}! · ${n - k}!) = ${formatNumber(res)}</span>
    `;
    addToHistory(ui('u319', 'Statistics', 'Statistika', (typeof lang !== 'undefined' ? lang : undefined)), `C(${n},${k})`, formatNumber(res));
}

/* ==========================================================
   12. DISCOVERY DOTS (Kəşf Nöqtələri)
   ========================================================== */
const DISCOVERY_STORAGE_KEY = 'math_engine_az_discovery_dots_v1';

function readDiscoveryMap() {
    try {
        if (typeof localStorage === 'undefined') return {};
        const raw = localStorage.getItem(DISCOVERY_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch (e) {
        return {};
    }
}

function writeDiscoveryMap(map) {
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(DISCOVERY_STORAGE_KEY, JSON.stringify(map));
        }
    } catch (e) {}
}

function syncDiscoveryDotsUI() {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
    const map = readDiscoveryMap();
    document.querySelectorAll('[data-discovery]').forEach((el) => {
        const key = el.dataset ? el.dataset.discovery : null;
        if (!key) return;
        const seen = Boolean(map[key]);
        el.classList.toggle('is-discovered', seen);
        el.setAttribute('data-discovery-seen', seen ? 'true' : 'false');
    });
}

function markDiscoverySeen(key) {
    if (!key) return false;
    const map = readDiscoveryMap();
    if (!map[key]) {
        map[key] = true;
        writeDiscoveryMap(map);
    }
    syncDiscoveryDotsUI();
    return true;
}

window.DiscoveryDots = {
    isSeen: (key) => Boolean(readDiscoveryMap()[key]),
    markSeen: markDiscoverySeen,
    sync: syncDiscoveryDotsUI,
    reset: () => {
        writeDiscoveryMap({});
        syncDiscoveryDotsUI();
    }
};

function initDiscoveryDots() {
    syncDiscoveryDotsUI();
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
    document.querySelectorAll('[data-discovery]').forEach((el) => {
        const key = el.dataset ? el.dataset.discovery : null;
        if (!key || el.__discoveryBound) return;
        el.__discoveryBound = true;
        const dismiss = (e) => {
            if (el.closest && el.closest('#appSidebar') && e && typeof e.stopPropagation === 'function') {
                e.stopPropagation();
            }
            markDiscoverySeen(key);
        };
        el.addEventListener('pointerdown', dismiss);
        el.addEventListener('click', dismiss);
    });
}

/* ==========================================================
   13. SCIENTIFIC UNIT CONVERTER (Vahid Çeviricisi)
   ========================================================== */
let lastUnitConversionSolveData = null;

const DEFAULT_UNIT_PAIRS = {
    angle: ['DEG', 'RAD'],
    length: ['km', 'm'],
    area: ['m2', 'cm2'],
    volume: ['l', 'ml'],
    mass: ['kg', 'g'],
    speed: ['kmh', 'mps'],
    energy: ['kWh', 'kJ'],
    pressure: ['atm', 'kPa']
};

function formatHumanMathSafe(text) {
    const raw = String(text ?? '');
    if (window.StepSolver && typeof StepSolver.formatHumanMath === 'function') {
        return StepSolver.formatHumanMath(raw);
    }
    return raw;
}

function getUnitListForCategory(categoryId, lang) {
    if (window.MathCore && typeof MathCore.getUnitsForCategory === 'function') {
        return MathCore.getUnitsForCategory(categoryId, lang);
    }
    return [];
}

function populateUnitSelects(categoryId, preferredFrom = null, preferredTo = null) {
    const fromSel = document.getElementById('unitFrom');
    const toSel = document.getElementById('unitTo');
    if (!fromSel || !toSel) return;

    const lang = getActiveLang();
    const units = getUnitListForCategory(categoryId, lang);
    if (!units.length) return;

    const defaults = DEFAULT_UNIT_PAIRS[categoryId] || [units[0].id, (units[1] || units[0]).id];
    const validIds = new Set(units.map(u => u.id));
    const nextFrom = (preferredFrom && validIds.has(preferredFrom)) ? preferredFrom : defaults[0];
    const nextTo = (preferredTo && validIds.has(preferredTo)) ? preferredTo : defaults[1];

    const optionsHtml = units.map((u) => {
        const label = u.id === 'DMS' ? u.name : `${u.name} (${u.symbol})`;
        return `<option value="${escHtml(u.id)}">${escHtml(label)}</option>`;
    }).join('');

    fromSel.innerHTML = optionsHtml;
    toSel.innerHTML = optionsHtml;
    fromSel.value = nextFrom;
    toSel.value = nextTo;

    syncUnitDmsFieldsVisibility();
}

function syncUnitDmsFieldsVisibility() {
    const catSel = document.getElementById('unitCategory');
    const fromSel = document.getElementById('unitFrom');
    const dmsBox = document.getElementById('unitDmsFields');
    const valInput = document.getElementById('unitValueInput');
    if (!fromSel || !dmsBox || !valInput) return;

    const isDmsSource = (catSel ? catSel.value === 'angle' : true) && fromSel.value === 'DMS';
    dmsBox.classList.toggle('hidden', !isDmsSource);

    if (isDmsSource) {
        valInput.placeholder = window.I18n
            ? I18n.t('unitDmsInputPlaceholder', 'Məs: 45° 30\' 15" və ya 45 30 15')
            : 'Məs: 45° 30\' 15" və ya 45 30 15';
        syncDmsInputsFromText();
    } else {
        valInput.placeholder = (catSel && catSel.value === 'angle') ? '180' : '1';
    }
}

function syncDmsInputsFromText() {
    const valInput = document.getElementById('unitValueInput');
    const degEl = document.getElementById('unitDmsDeg');
    const minEl = document.getElementById('unitDmsMin');
    const secEl = document.getElementById('unitDmsSec');
    if (!valInput || !degEl || !minEl || !secEl) return;
    if (!window.MathCore || typeof MathCore.dmsToDeg !== 'function') return;

    const raw = valInput.value.trim();
    if (!raw) {
        degEl.value = '';
        minEl.value = '';
        secEl.value = '';
        return;
    }
    const parsed = MathCore.dmsToDeg(raw);
    if (parsed && parsed.ok) {
        degEl.value = String(parsed.sign < 0 ? -parsed.deg : parsed.deg);
        minEl.value = String(parsed.min);
        secEl.value = String(parsed.sec);
    }
}

function syncTextFromDmsInputs() {
    const valInput = document.getElementById('unitValueInput');
    const degEl = document.getElementById('unitDmsDeg');
    const minEl = document.getElementById('unitDmsMin');
    const secEl = document.getElementById('unitDmsSec');
    if (!valInput || !degEl || !minEl || !secEl) return;

    const d = degEl.value.trim() || '0';
    const m = minEl.value.trim() || '0';
    const s = secEl.value.trim() || '0';
    valInput.value = `${d}° ${m}' ${s}"`;
    convertUnitsUI(true);
}

function refreshUnitConverterLocalization() {
    const catSel = document.getElementById('unitCategory');
    const fromSel = document.getElementById('unitFrom');
    const toSel = document.getElementById('unitTo');
    if (!catSel || !fromSel || !toSel) return;

    const cat = catSel.value || 'angle';
    const prevFrom = fromSel.value;
    const prevTo = toSel.value;
    populateUnitSelects(cat, prevFrom, prevTo);

    const out = document.getElementById('unitResult');
    if (out && out.innerHTML.trim() !== '') {
        convertUnitsUI(true);
    }
}

function initUnitConverter() {
    const catSel = document.getElementById('unitCategory');
    const fromSel = document.getElementById('unitFrom');
    const toSel = document.getElementById('unitTo');
    const valInput = document.getElementById('unitValueInput');
    const degEl = document.getElementById('unitDmsDeg');
    const minEl = document.getElementById('unitDmsMin');
    const secEl = document.getElementById('unitDmsSec');
    if (!catSel || !fromSel || !toSel) return;

    populateUnitSelects(catSel.value || 'angle');

    catSel.addEventListener('change', () => {
        populateUnitSelects(catSel.value);
        if (valInput && !valInput.value.trim()) {
            valInput.value = catSel.value === 'angle' ? '180' : '1';
        }
        convertUnitsUI(true);
    });

    fromSel.addEventListener('change', () => {
        syncUnitDmsFieldsVisibility();
        convertUnitsUI(true);
    });

    toSel.addEventListener('change', () => {
        convertUnitsUI(true);
    });

    if (valInput) {
        valInput.addEventListener('input', () => {
            if (fromSel.value === 'DMS') {
                syncDmsInputsFromText();
            }
            convertUnitsUI(true);
        });
        valInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                convertUnitsUI(false);
            }
        });
    }

    [degEl, minEl, secEl].forEach((el) => {
        if (!el) return;
        el.addEventListener('input', syncTextFromDmsInputs);
    });
}

window.swapUnitsUI = function() {
    const fromSel = document.getElementById('unitFrom');
    const toSel = document.getElementById('unitTo');
    if (!fromSel || !toSel) return;
    const prevFrom = fromSel.value;
    fromSel.value = toSel.value;
    toSel.value = prevFrom;
    syncUnitDmsFieldsVisibility();
    convertUnitsUI(true);
};

window.convertUnitsUI = function(skipHistory = false) {
    const catSel = document.getElementById('unitCategory');
    const fromSel = document.getElementById('unitFrom');
    const toSel = document.getElementById('unitTo');
    const valInput = document.getElementById('unitValueInput');
    const out = document.getElementById('unitResult');
    if (!catSel || !fromSel || !toSel || !valInput || !out) return;

    const lang = getActiveLang();
    const category = catSel.value || 'angle';
    const fromUnit = fromSel.value;
    const toUnit = toSel.value;
    const rawVal = valInput.value.trim();

    if (!rawVal) {
        out.innerHTML = '';
        lastUnitConversionSolveData = null;
        if (isUnitConverterActive()) {
            renderSolutionSteps({ empty: true });
            const shareBtn = document.getElementById('solverShareBtn');
            if (shareBtn) shareBtn.classList.add('hidden');
        }
        return;
    }

    if (!window.MathCore || typeof MathCore.convertUnit !== 'function') return;

    if (typeof MathCore.findUnit === 'function') {
        const fUnit = MathCore.findUnit(fromUnit);
        const tUnit = MathCore.findUnit(toUnit);
        if (fUnit && tUnit && fUnit.category.id !== tUnit.category.id) {
            const errMsg = window.I18n ? I18n.t('unitErrorIncompatible') : (ui('u341', 'Selected units belong to different categories.', 'Seçilən vahidlər eyni kateqoriyaya aid deyil.', (typeof lang !== 'undefined' ? lang : undefined)));
            out.innerHTML = `<span class="error">${escHtml(errMsg)}</span>`;
            return;
        }
    }

    const res = MathCore.convertUnit(rawVal, fromUnit, toUnit, category);
    if (!res || !res.ok) {
        const errMsg = window.I18n ? I18n.t('unitErrorInvalid') : (ui('u342', 'Please enter a valid value and compatible units.', 'Düzgün ədəd və ya uyğun vahidlər daxil edin.', (typeof lang !== 'undefined' ? lang : undefined)));
        out.innerHTML = `<span class="error">${escHtml(errMsg)}</span>`;
        lastUnitConversionSolveData = null;
        if (isUnitConverterActive()) {
            renderSolutionSteps({ empty: true });
            const shareBtn = document.getElementById('solverShareBtn');
            if (shareBtn) shareBtn.classList.add('hidden');
        }
        return;
    }

    const resultLbl = window.I18n ? I18n.t('unitResultLabel', ui('u343', 'Result:', 'Nəticə:', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u343', 'Result:', 'Nəticə:', (typeof lang !== 'undefined' ? lang : undefined)));
    const formulaLbl = window.I18n ? I18n.t('unitFormulaLabel', ui('u344', 'Conversion ratio:', 'Çevirmə əmsalı:', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u344', 'Conversion ratio:', 'Çevirmə əmsalı:', (typeof lang !== 'undefined' ? lang : undefined)));
    const fromDisp = res.fromUnit === 'DMS' ? String(res.value) : `${res.value} ${res.fromSymbol}`;
    const toDisp = res.toUnit === 'DMS' ? String(res.formattedResult) : `${res.formattedResult} ${res.toSymbol}`;
    const piNote = (res.angleSummary && res.angleSummary.piMultiple && res.toUnit === 'RAD')
        ? ` (${res.angleSummary.piMultiple})`
        : '';

    let angleSummaryHtml = '';
    if (res.angleSummary) {
        const dmsTxt = res.angleSummary.dms && res.angleSummary.dms.ok ? res.angleSummary.dms.formatted : '—';
        const radTxt = `${res.angleSummary.rad} rad${res.angleSummary.piMultiple ? ` (${res.angleSummary.piMultiple})` : ''}`;
        angleSummaryHtml = `
            <div class="unit-angle-summary">
                <div class="unit-summary-chip"><span class="unit-summary-chip-label">DEG</span><span class="unit-summary-chip-val">${escHtml(String(res.angleSummary.deg))}°</span></div>
                <div class="unit-summary-chip"><span class="unit-summary-chip-label">RAD</span><span class="unit-summary-chip-val">${escHtml(radTxt)}</span></div>
                <div class="unit-summary-chip"><span class="unit-summary-chip-label">GRAD</span><span class="unit-summary-chip-val">${escHtml(String(res.angleSummary.grad))} grad</span></div>
                <div class="unit-summary-chip"><span class="unit-summary-chip-label">DMS</span><span class="unit-summary-chip-val">${escHtml(dmsTxt)}</span></div>
            </div>
        `;
    }

    out.innerHTML = `
        <div><span class="label">${escHtml(resultLbl)} </span><span class="value">${escHtml(formatHumanMathSafe(toDisp + piNote))}</span></div>
        <span class="formula">${escHtml(formulaLbl)} ${escHtml(formatHumanMathSafe(res.formula || ''))}</span>
        ${angleSummaryHtml}
    `;

    const solved = (window.StepSolver && typeof StepSolver.solveUnitConversion === 'function')
        ? StepSolver.solveUnitConversion(rawVal, fromUnit, toUnit, category, lang)
        : null;
    lastUnitConversionSolveData = (solved && !solved.empty && !solved.error) ? solved : null;

    if (isUnitConverterActive()) {
        const solverContainer = document.getElementById('solver-container');
        const solverShareBtn = document.getElementById('solverShareBtn');
        if (solverContainer) solverContainer.classList.remove('hidden');
        if (lastUnitConversionSolveData) {
            renderSolutionSteps(lastUnitConversionSolveData);
            if (solverShareBtn) solverShareBtn.classList.remove('hidden');
        }
    }

    if (!skipHistory) {
        addToHistory(ui('u345', 'Unit Converter', 'Vahid Çeviricisi', (typeof lang !== 'undefined' ? lang : undefined)), fromDisp, toDisp);
    }
};

window.applyUnitConversionFromGuide = function(payload) {
    if (!payload) return;
    const catSel = document.getElementById('unitCategory');
    const valInput = document.getElementById('unitValueInput');
    const targetCat = payload.category || (catSel ? catSel.value : 'angle');
    if (catSel && targetCat) {
        catSel.value = targetCat;
    }
    populateUnitSelects(targetCat, payload.fromUnit, payload.toUnit);
    if (valInput && payload.value !== undefined && payload.value !== null) {
        valInput.value = String(payload.value);
    }
    syncUnitDmsFieldsVisibility();
    convertUnitsUI(true);
};

/* ==========================================================
   14. POLYNOMIAL FACTORIZATION (Vuruqlara Ayırma)
   ========================================================== */
let lastFactorSolveData = null;

const FACTOR_METHOD_KEYS = {
    common_factor: 'algFactorMethodCommon',
    diff_squares: 'algFactorMethodDiffSq',
    diff_squares_irrational: 'algFactorMethodDiffSq',
    diff_cubes: 'algFactorMethodDiffCubes',
    sum_cubes: 'algFactorMethodSumCubes',
    perfect_square: 'algFactorMethodPerfSq',
    quadratic: 'algFactorMethodQuadratic',
    quadratic_irrational: 'algFactorMethodQuadratic',
    grouping: 'algFactorMethodGrouping',
    prime_factorization: 'algFactorMethodPrime',
    irreducible: 'algFactorMethodIrreducible',
    prime_factorization: 'algFactorMethodPrime'
};

function getFactorMethodLabel(method, methodsUsed) {
    const mapKey = (m) => {
        const key = FACTOR_METHOD_KEYS[m];
        return key && window.I18n ? I18n.t(key, m) : m;
    };
    if (method === 'composite' && Array.isArray(methodsUsed) && methodsUsed.length > 0) {
        return methodsUsed.map(mapKey).join(' + ');
    }
    if (FACTOR_METHOD_KEYS[method]) {
        return mapKey(method);
    }
    if (Array.isArray(methodsUsed) && methodsUsed.length > 0) {
        return methodsUsed.map(mapKey).join(' + ');
    }
    return ui('u346', 'Polynomial factorization', 'Çoxhədlinin vuruqlara ayrılması', (typeof lang !== 'undefined' ? lang : undefined));
}

function initFactorization() {
    const inp = document.getElementById('factorExprInput');
    if (!inp) return;
    inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            solveFactorizationUI();
        }
    });
}

window.insertFactorSymbol = function(sym) {
    const inp = document.getElementById('factorExprInput');
    if (!inp) return;
    const start = typeof inp.selectionStart === 'number' ? inp.selectionStart : inp.value.length;
    const end = typeof inp.selectionEnd === 'number' ? inp.selectionEnd : inp.value.length;
    const before = inp.value.slice(0, start);
    const after = inp.value.slice(end);
    inp.value = before + sym + after;
    const nextPos = start + sym.length;
    if (typeof inp.setSelectionRange === 'function') {
        inp.setSelectionRange(nextPos, nextPos);
    }
    inp.focus();
};

window.solveFactorizationUI = function(explicitExpr, skipHistory = false) {
    const inp = document.getElementById('factorExprInput');
    const out = document.getElementById('factorResult');
    if (!inp || !out) return;

    if (typeof explicitExpr === 'string' && explicitExpr.trim()) {
        inp.value = explicitExpr.trim();
    }

    const expr = inp.value.trim();
    const lang = getActiveLang();

    if (!expr || !window.MathCore || typeof MathCore.factorPolynomial !== 'function') {
        const errMsg = window.I18n ? I18n.t('algFactorErrorInvalid') : (ui('u347', 'Please enter a valid polynomial expression.', 'Düzgün çoxhədli ifadəsi daxil edin.', (typeof lang !== 'undefined' ? lang : undefined)));
        out.innerHTML = `<span class="error">${escHtml(errMsg)}</span>`;
        lastFactorSolveData = null;
        return;
    }

    const res = MathCore.factorPolynomial(expr);
    if (!res || !res.ok) {
        const errMsg = window.I18n ? I18n.t('algFactorErrorInvalid') : (ui('u347', 'Please enter a valid polynomial expression.', 'Düzgün çoxhədli ifadəsi daxil edin.', (typeof lang !== 'undefined' ? lang : undefined)));
        out.innerHTML = `<span class="error">${escHtml(errMsg)}</span>`;
        lastFactorSolveData = null;
        const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
        const activeSub = document.querySelector('#sec-algebra .sub-tab.active')?.dataset.subtab;
        if (activeTab === 'algebra' && activeSub === 'factorization') {
            renderSolutionSteps({ empty: true });
            const shareBtn = document.getElementById('solverShareBtn');
            if (shareBtn) shareBtn.classList.add('hidden');
        }
        return;
    }

    const resLbl = window.I18n ? I18n.t('algFactorResultLabel', ui('u348', 'Factored form:', 'Vuruqlara ayrılış:', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u348', 'Factored form:', 'Vuruqlara ayrılış:', (typeof lang !== 'undefined' ? lang : undefined)));
    const methodLbl = window.I18n ? I18n.t('algFactorMethodLabel', ui('u349', 'Method:', 'Üsul:', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u349', 'Method:', 'Üsul:', (typeof lang !== 'undefined' ? lang : undefined)));
    const commonLbl = window.I18n ? I18n.t('algFactorCommonLabel', ui('u350', 'Common factor:', 'Ortaq vuruq:', (typeof lang !== 'undefined' ? lang : undefined))) : (ui('u350', 'Common factor:', 'Ortaq vuruq:', (typeof lang !== 'undefined' ? lang : undefined)));

    const methodText = getFactorMethodLabel(res.method, res.methodsUsed);
    const cleanNorm = formatHumanMathSafe(res.normalized);
    const cleanFactored = formatHumanMathSafe(res.factored);
    const commonHtml = res.commonFactor
        ? `<div><span class="label">${escHtml(commonLbl)} </span><span class="value">${escHtml(formatHumanMathSafe(res.commonFactor))}</span></div>`
        : '';

    out.innerHTML = `
        <div><span class="label">${escHtml(resLbl)} </span><span class="value">${escHtml(cleanFactored)}</span></div>
        <span class="formula">${escHtml(cleanNorm)} = ${escHtml(cleanFactored)}</span>
        <div><span class="label">${escHtml(methodLbl)} </span><span class="value">${escHtml(methodText)}</span></div>
        ${commonHtml}
    `;

    const solved = (window.StepSolver && typeof StepSolver.solveFactorization === 'function')
        ? StepSolver.solveFactorization(expr, lang)
        : null;
    lastFactorSolveData = (solved && !solved.empty && !solved.error) ? solved : null;

    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    const activeSub = document.querySelector('#sec-algebra .sub-tab.active')?.dataset.subtab;
    if (activeTab === 'algebra' && activeSub === 'factorization') {
        const solverContainer = document.getElementById('solver-container');
        const solverShareBtn = document.getElementById('solverShareBtn');
        if (solverContainer) solverContainer.classList.remove('hidden');
        if (lastFactorSolveData) {
            renderSolutionSteps(lastFactorSolveData);
            if (solverShareBtn) solverShareBtn.classList.remove('hidden');
        }
    }

    if (!skipHistory) {
        addToHistory(ui('u235', 'Algebra', 'Cəbr', (typeof lang !== 'undefined' ? lang : undefined)), `${ui('u351', 'Factorization', 'Vuruqlara ayırma', (typeof lang !== 'undefined' ? lang : undefined))}: ${cleanNorm}`, cleanFactored);
    }
};

