/**
 * Builds the game and puts it on GitHub Pages.
 *
 *     node tools/publish.mjs             builds, checks and publishes
 *     node tools/publish.mjs <folder>    only builds and checks, into <folder>/a-hundred-years-of-night
 *
 * What is published is always the branch `main`, exactly as it is committed. A trial into a folder can be made from
 * any branch.
 *
 * Only the finished files are published, in a branch of their own that is replaced every time. The sources and the
 * documents do not go with them, and the author is GitHub's anonymous address of the account.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPOSITORY = 'WilliZilliW/a-hundred-years-of-night';
const NAME = REPOSITORY.split('/')[1];
const AUTHOR = ['WilliZilliW', '33025078+WilliZilliW@users.noreply.github.com'];
const BRANCH = 'gh-pages';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];
const source = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

if (!only) {
  const branch = source('branch', '--show-current');
  if (branch !== 'main') throw new Error(`Test versions are published from main, and this is ${branch || 'no branch'}`);
  const changed = source('status', '--porcelain');
  if (changed) throw new Error(`Commit these first, so that main is what gets published:\n${changed}`);
}

const build = spawnSync('npm', ['run', 'build'], { cwd: root, encoding: 'utf8' });
if (build.status !== 0) throw new Error(`Not built:\n${(build.stdout + build.stderr).slice(-3000)}`);

const work = only ? resolve(only) : mkdtempSync(join(tmpdir(), 'night-pages-'));
const site = join(work, NAME);
if (existsSync(site)) throw new Error(`${site} is there already`);
mkdirSync(site, { recursive: true });
cpSync(join(root, 'dist'), site, { recursive: true });
// Without this GitHub leaves out files that it takes for its own.
writeFileSync(join(site, '.nojekyll'), '');

const files = readdirSync(site, { recursive: true })
  .map((f) => join(site, f))
  .filter((f) => statSync(f).isFile());
/** Paths of this computer, and the names that must never be in the game. */
const PRIVATE = /\/Users\/|borderland|hodgson/i;
const leaks = files.filter((f) => /\.(html|js|css|json|txt|md|webmanifest|map)$/.test(f) && PRIVATE.test(readFileSync(f, 'utf8')));
if (leaks.length > 0) throw new Error(`Not for publishing:\n${leaks.join('\n')}`);
const size = files.reduce((sum, f) => sum + statSync(f).size, 0) / 1e6;
console.log(`${files.length} files, ${size.toFixed(0)} MB`);

if (!only) {
  const git = (...args) => execFileSync('git', args, { cwd: site, encoding: 'utf8' });
  const from = source('rev-parse', '--short', 'HEAD');
  git('init', '-q', '-b', BRANCH);
  git('config', 'user.name', AUTHOR[0]);
  git('config', 'user.email', AUTHOR[1]);
  git('add', '-A');
  git('commit', '-q', '-m', `The game as of main ${from}`);
  git('push', '-q', '--force', `git@github.com:${REPOSITORY}.git`, BRANCH);
  rmSync(work, { recursive: true, force: true });
  const [owner] = REPOSITORY.toLowerCase().split('/');
  console.log(`Published. In a minute or two at https://${owner}.github.io/${NAME}/`);
}
