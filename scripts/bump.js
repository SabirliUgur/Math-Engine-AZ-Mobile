const fs = require('fs');

const [version, versionCode] = process.argv.slice(2);
if (!version || !versionCode || !/^\d+\.\d+\.\d+$/.test(version) || !/^\d+$/.test(versionCode)) {
  console.error('İstifadə: node scripts/bump.js <X.Y.Z> <versionCode> (məs: node scripts/bump.js 1.7.2 10)');
  process.exit(1);
}

const targets = [
  {
    file: 'android/app/build.gradle',
    rules: [
      [/versionCode\s+\d+/, `versionCode ${versionCode}`],
      [/versionName\s+"[^"]+"/, `versionName "${version}"`],
    ],
  },
  {
    file: 'package.json',
    rules: [
      [/"version":\s*"[^"]+"/, `"version": "${version}"`],
      [/Mobile v\d+\.\d+\.\d+/g, `Mobile v${version}`],
    ],
  },
  {
    file: 'sw.js',
    rules: [
      [/Mobile v\d+\.\d+\.\d+/g, `Mobile v${version}`],
      [/math-engine-az-mobile-v\d+\.\d+\.\d+/g, `math-engine-az-mobile-v${version}`],
      [/\?v=\d+\.\d+\.\d+/g, `?v=${version}`],
    ],
  },
  {
    file: 'index.html',
    rules: [
      [/Mobile v\d+\.\d+\.\d+/g, `Mobile v${version}`],
      [/(id="otaUpdateSubtitle"[^>]*>)v\d+\.\d+\.\d+(<)/, `$1v${version}$2`],
      [/\?v=\d+\.\d+\.\d+/g, `?v=${version}`],
    ],
  },
  {
    file: 'app.js',
    rules: [
      [/const APP_MOBILE_VERSION\s*=\s*['"][^'"]+['"]/, `const APP_MOBILE_VERSION = '${version}'`],
      [/Mobile v\d+\.\d+\.\d+/g, `Mobile v${version}`],
    ],
  },
  {
    file: 'js/i18n.js',
    rules: [
      [/Mobile v\d+\.\d+\.\d+/g, `Mobile v${version}`],
      [/latest version \(Mobile v\d+\.\d+\.\d+\)\./g, `latest version (Mobile v${version}).`],
    ],
  },
  {
    file: 'test_v300.js',
    rules: [
      [/(scripts with v=)\d+\.\d+\.\d+( query string)/g, `$1${version}$2`],
      [/(['"](?:style\.css|\.\/js\/[^'"]+|js\/[^'"]+|app\.js)\?v=)\d+\.\d+\.\d+(['"])/g, `$1${version}$2`],
      [/(CACHE_NAME = 'math-engine-az-mobile-v)\d+\.\d+\.\d+(')/g, `$1${version}$2`],
      [/(math-engine-az-mobile-v)\d+\.\d+\.\d+/g, `$1${version}`],
      [/(versions are set to Mobile v)\d+\.\d+\.\d+/g, `versions are set to Mobile v${version}`],
    ],
  },
  {
    file: 'test_mobile_v1.js',
    rules: [
      [/(match Mobile v)\d+\.\d+\.\d+( Android specs)/g, `$1${version}$2`],
      [/(reflects Mobile v)\d+\.\d+\.\d+( & Update Checker)/g, `$1${version}$2`],
      [/(html\.includes\('Mobile v)\d+\.\d+\.\d+('\))/g, `$1${version}$2`],
      [/(appVersionVal\.includes\('Mobile v)\d+\.\d+\.\d+('\))/g, `$1${version}$2`],
      [/pkg\.version,\s*['"]\d+\.\d+\.\d+['"]/g, `pkg.version, '${version}'`],
      [/versionCode \d+/g, `versionCode ${versionCode}`],
      [/versionName "\d+\.\d+\.\d+"/g, `versionName "${version}"`],
      [/const APP_MOBILE_VERSION = '[\d\.]+';?/g, `const APP_MOBILE_VERSION = '${version}'`],
      [/APP_MOBILE_VERSION must be [\d\.]+/g, `APP_MOBILE_VERSION must be ${version}`],
      [/latest version \(Mobile v\d+\.\d+\.\d+\)\./g, `latest version (Mobile v${version}).`],
    ],
  },
];

let totalReplacements = 0;
for (const { file, rules } of targets) {
  if (!fs.existsSync(file)) {
    console.warn(`[Xəbərdarlıq] Fayl tapılmadı: ${file}`);
    continue;
  }
  const original = fs.readFileSync(file, 'utf8');
  let updated = original;
  for (const [regex, replacement] of rules) {
    updated = updated.replace(regex, replacement);
  }
  if (updated !== original) {
    fs.writeFileSync(file, updated, 'utf8');
    console.log(`[OK] Yeniləndi: ${file}`);
    totalReplacements++;
  } else {
    console.log(`[=] Dəyişiklik yoxdur: ${file}`);
  }
}
console.log(`\nTamamlandı. Yenilənən fayl sayı: ${totalReplacements}`);
