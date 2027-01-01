#!/usr/bin/env node
/**
 * Build a versioned release and publish it to the `gh-pages` branch.
 *
 * The release lands at https://<user>.github.io/aether-rising-idle/<version>/, and the
 * same build replaces https://<user>.github.io/aether-rising-idle/latest/. A fresh
 * index page at https://<user>.github.io/aether-rising-idle/ links to both.
 *
 * Usage:
 *   node scripts/deploy.mjs                # deploys GAME_VERSION from src
 *   node scripts/deploy.mjs 0.2.0          # deploys an explicit version
 *
 * Requires `gh` (GitHub CLI) to be authenticated, or git credentials that
 * can push to origin. The script never touches the `main` branch: it builds
 * from the current working tree, ships the `dist/` output to `gh-pages`, and
 * leaves your source branches alone.
 *
 * The version must be `major.minor.patch`. `latest/` is removed and rewritten
 * on every publish, an older version number included. Apart from the asset path
 * repair below, only the target version's folder and `latest/` change, so a
 * save (which records `gameVersion`) always has the build that wrote it under
 * its version number. All the folders share one origin, so they share one
 * browser save. Never hand-edit a built `index.html`. Every build renders
 * `CHANGELOG.md` to `changelog.html` (`scripts/changelogPage.mjs`), which About
 * & Credits links to. Pages must be enabled once in the GitHub UI (Settings ->
 * Pages -> Source: `gh-pages`); the deploy token cannot do it.
 *
 * What it does, in order:
 *   1. Read the version (argument, else GAME_VERSION from src).
 *   2. Run the full gate (`npm run check`) so a broken build never ships.
 *   3. `vite build` with `VITE_BASE=./`, so asset URLs are relative and one
 *      build runs from either folder.
 *   4. Fetch `gh-pages` (creating the orphan branch on the first run).
 *   5. Replace `gh-pages/<version>/` and `gh-pages/latest/` with the new
 *      build, keep every other version directory intact, and rewrite the root
 *      index landing page.
 *      Older releases also get their `/build-grow/<version>/` asset paths
 *      pointed at the current subpath; nothing else in them changes.
 *   6. Commit and push `gh-pages`: one commit, so `latest/` is never missing.
 */
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO = 'wyantb/aether-rising-idle';
const PAGES_SUBPATH = 'aether-rising-idle';
// Releases built with an absolute base carry this subpath in their files.
const OLD_PAGES_SUBPATH = 'build-grow';
const ROOT = resolve(import.meta.dirname, '..');

const sh = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', cwd: ROOT, ...opts });
const shCapture = (cmd) => execSync(cmd, { cwd: ROOT, encoding: 'utf8' }).trim();

const ghPages = resolve(ROOT, '.gh-pages-worktree');

function readGameVersion() {
  const src = readFileSync(resolve(ROOT, 'src/systems/gameVersion.ts'), 'utf8');
  const match = /GAME_VERSION\s*=\s*'([^']+)'/.exec(src);
  if (!match) {
    throw new Error('Could not find GAME_VERSION in src/systems/gameVersion.ts');
  }

  return match[1];
}

function landingIndex(latestVersion, versions) {
  const items = versions
    .map((v) => {
      const tag = v === latestVersion ? ' <strong>(latest)</strong>' : '';

      return `<li><a href="${v}/index.html">v${v}</a>${tag}</li>`;
    })
    .join('\n');

  const latestLink = '<p><a href="latest/index.html">Newest release at a permanent evergreen link</a></p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Aether Rising Idle</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #1a1a1a; color: #ddd; margin: 0; padding: 2rem; }
    h1 { color: #4d9de0; }
    a { color: #4d9de0; }
    ul { line-height: 1.8; }
    .play { display: inline-block; margin-top: 1rem; padding: 0.6rem 1.2rem; background: #4d9de0; color: #1a1a1a; text-decoration: none; border-radius: 4px; font-weight: bold; }
  </style>
</head>
<body>
  <h1>Aether Rising Idle</h1>
  <p>An incremental civilization game.</p>
  <p><a class="play" href="${latestVersion}/index.html">Play v${latestVersion}</a></p>
  ${latestLink}
  <h2>All releases</h2>
  <ul>
${items}
  </ul>
</body>
</html>
`;
}

const version = process.argv[2] ?? readGameVersion();
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error(`Version "${version}" is not a valid major.minor.patch string.`);
}
const base = './';
console.info(`\n=== Deploying v${version} (base ${base}) ===\n`);

// 1. Gate: lint + typecheck + test + build. Stop if anything fails.
console.info('1) Running the full gate (npm run check)...');
sh('npm run check');

// 2. Release build.
console.info(`\n2) Building with VITE_BASE=${base} ...`);
sh(`VITE_BASE=${base} npm run build`, { stdio: 'inherit' });

// 3. Prepare the gh-pages worktree.
console.info('\n3) Preparing the gh-pages worktree...');
rmSync(ghPages, { recursive: true, force: true });

// Fetch the latest remote refs so the remote/gh-pages check is accurate.
// A shallow clone (the default for CI/agent environments) may not carry the
// gh-pages tree objects, in which case the worktree checkout below would
// materialise nothing and every prior release would be dropped from the new
// commit. Fetch the branch at full depth to be sure the trees are present.
try {
  execSync('git fetch origin +gh-pages:refs/remotes/origin/gh-pages', { cwd: ROOT, stdio: 'ignore' });
} catch {
  // No gh-pages yet, or offline; proceed against local state.
}
try {
  execSync('git fetch origin', { cwd: ROOT, stdio: 'ignore' });
} catch {
  // Offline or no remote; proceed against local state.
}

// Does the branch exist anywhere (local or remote)?
const allBranches = shCapture('git branch --list --all');
const branchExists = allBranches
  .split('\n')
  .some((line) => /(^|\s)(gh-pages|remotes\/origin\/gh-pages)\b/.test(line));

if (branchExists) {
  // Point the worktree at the existing branch. Use the remote ref if the
  // local one is missing, so a fresh clone can deploy.
  const ref = allBranches.includes('gh-pages') ? 'gh-pages' : 'origin/gh-pages';
  sh(`git worktree add --no-checkout ${ghPages} ${ref}`);
  // Materialise every tracked file from HEAD. `--no-checkout` leaves the
  // worktree empty and its index unpopulated, so `ls-files` would be empty
  // and a guard would skip this step — which silently drops every prior
  // release from the next commit. An orphan branch has no tree, so guard on
  // that instead.
  const headTree = shCapture(`git -C ${ghPages} rev-parse --verify -q HEAD^{tree} || true`);
  if (headTree) {
    execSync('git checkout HEAD -- .', { cwd: ghPages, stdio: 'inherit' });
  }
} else {
  // First deploy: create an orphan gh-pages branch straight in the worktree.
  console.info('   (no gh-pages branch yet; creating an orphan branch)');
  sh(`git worktree add --detach ${ghPages}`);
  execSync('git switch --orphan gh-pages', { cwd: ghPages, stdio: 'inherit' });
}

// 4. Replace this version's directory and `latest`, keep all others.
for (const name of [version, 'latest']) {
  const dir = resolve(ghPages, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  cpSync(resolve(ROOT, 'dist'), dir, { recursive: true });
  console.info(`   wrote ${name}/`);
}

/**
 * Point a release's absolute asset paths at the current Pages subpath. Files
 * are read and written as latin1, so every other byte is preserved.
 */
function repairAssetPaths(versionName) {
  const dir = resolve(ghPages, versionName);
  const oldPath = `/${OLD_PAGES_SUBPATH}/${versionName}/`;
  const newPath = `/${PAGES_SUBPATH}/${versionName}/`;
  let repaired = 0;
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(html|js|css)$/.test(entry.name)) {
      continue;
    }

    const file = resolve(entry.parentPath, entry.name);
    const text = readFileSync(file, 'latin1');
    if (text.includes(oldPath)) {
      writeFileSync(file, text.replaceAll(oldPath, newPath), 'latin1');
      repaired += 1;
    }
  }

  if (repaired > 0) {
    console.info(`   repaired asset paths in ${versionName}/ (${repaired} files)`);
  }
}

// 5. Rewrite the root landing page listing every release on disk.
const versions = readdirSync(ghPages, { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^\d+\.\d+\.\d+$/.test(e.name))
  .map((e) => e.name)
  .filter((v) => existsSync(resolve(ghPages, v, 'index.html')))
  .sort((a, b) => {
    const [aM, am, ap] = a.split('.').map(Number);
    const [bM, bm, bp] = b.split('.').map(Number);

    return aM - bM || am - bm || ap - bp;
  });
versions.forEach(repairAssetPaths);
writeFileSync(resolve(ghPages, 'index.html'), landingIndex(version, versions));
console.info('   rewrote root index.html (release list)');

// 6. Commit and push.
console.info('\n6) Committing and pushing gh-pages...');
execSync('git add -A', { cwd: ghPages, stdio: 'inherit' });
const hasChanges = execSync('git status --porcelain', { cwd: ghPages, encoding: 'utf8' }).trim().length > 0;
if (!hasChanges) {
  console.info('   nothing to deploy (gh-pages already up to date).');
} else {
  execSync(`git commit -m "Deploy v${version}"`, { cwd: ghPages, stdio: 'inherit' });
  execSync('git push origin gh-pages', { cwd: ghPages, stdio: 'inherit' });
  console.info(`\n=== Deployed v${version} to gh-pages ===`);
}

execSync('git worktree remove --force ' + ghPages, { cwd: ROOT, stdio: 'ignore' });

console.info(`\nLive at: https://${REPO.split('/')[0]}.github.io/${PAGES_SUBPATH}/${version}/index.html`);
console.info(`Latest:  https://${REPO.split('/')[0]}.github.io/${PAGES_SUBPATH}/latest/index.html`);
console.info(`Landing: https://${REPO.split('/')[0]}.github.io/${PAGES_SUBPATH}/`);
