#!/usr/bin/env node
// Construit l'APK Android signé de Coaching Board.
//   npm run android:apk               build web + cap sync + gradle assembleRelease
//   npm run android:apk -- --skip-web réutilise dist/
// Résultat : release/CoachingBoard-<version>.apk
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ANDROID = join(ROOT, 'android');
const IS_WIN = process.platform === 'win32';
const SKIP_WEB = process.argv.includes('--skip-web');

const step = (m) => console.log(`\n\x1b[1;33m▶ ${m}\x1b[0m`);
const fail = (m) => {
  console.error(`\n\x1b[1;31m✖ ${m}\x1b[0m`);
  process.exit(1);
};
function run(cmd, args, opts = {}) {
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const quoted = [cmd, ...args].map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ');
  const r = spawnSync(quoted, { stdio: 'inherit', shell: true, cwd: ROOT, ...opts });
  if (r.status !== 0) fail(`Échec de « ${cmd} ${args.join(' ')} »`);
}
const first = (list) => list.find((p) => p && existsSync(p));

const javaHome = first([
  process.env.COACHING_JAVA_HOME,
  IS_WIN && 'C:/Program Files/Android/Android Studio/jbr',
  IS_WIN && process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Programs', 'Android Studio', 'jbr'),
  process.env.JAVA_HOME,
]);
const androidHome = first([process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, IS_WIN && process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Android', 'Sdk')]);
if (!javaHome) fail('Aucun JDK trouvé (installez Android Studio).');
if (!androidHome) fail('SDK Android introuvable (ANDROID_HOME).');

const localProps = join(ANDROID, 'local.properties');
if (!existsSync(localProps)) writeFileSync(localProps, `sdk.dir=${androidHome.split(String.fromCharCode(92)).join('/')}\n`);
if (!existsSync(join(ANDROID, 'keystore.properties'))) console.warn('⚠ android/keystore.properties absent : APK NON signé.');

if (!SKIP_WEB) {
  step('Build web');
  run('npm', ['run', 'build']);
}
step('Synchronisation Capacitor');
run('npx', ['cap', 'sync', 'android']);
step('Compilation Gradle (assembleRelease)');
run(join(ANDROID, IS_WIN ? 'gradlew.bat' : 'gradlew'), ['assembleRelease', '--console=plain'], {
  cwd: ANDROID,
  env: { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: androidHome, ANDROID_SDK_ROOT: androidHome },
});

const out = join(ANDROID, 'app', 'build', 'outputs', 'apk', 'release');
const apk = first([join(out, 'app-release.apk'), join(out, 'app-release-unsigned.apk')]);
if (!apk) fail('Aucun APK produit.');
const version = readFileSync(join(ANDROID, 'app', 'build.gradle'), 'utf8').match(/versionName\s+"([^"]+)"/)?.[1] ?? '0';
mkdirSync(join(ROOT, 'release'), { recursive: true });
const signed = apk.endsWith('app-release.apk');
const final = join(ROOT, 'release', `CoachingBoard-${version}${signed ? '' : '-unsigned'}.apk`);
copyFileSync(apk, final);
step('Terminé');
console.log(`APK ${signed ? 'signé' : 'NON SIGNÉ'} : ${final} (${(statSync(final).size / 1048576).toFixed(1)} Mio)`);
