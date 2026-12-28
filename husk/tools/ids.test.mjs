// Every id used by the page and its screens must be unique: two elements sharing one is how the Tender went blank.
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), text = ['index.html', ...readdirSync(new URL('src/', root)).map(f => 'src/' + f)].map(f => readFileSync(new URL(f, root), 'utf8')).join('\n');
const ids = [...text.matchAll(/\sid="([\w-]+)"/g)].map(m => m[1]), twice = ids.filter((d, i) => ids.indexOf(d) !== i);
if (twice.length) { console.log('FAIL ids used twice:', twice.join(', ')); process.exit(1); } console.log('ok  ' + ids.length + ' ids, all different');
// The two stylesheets share one page, so a class styled on its own in both is two different things with one name.
const bare = f => new Set([...readFileSync(new URL(f, root), 'utf8').replace(/\/\*.*?\*\//gs, '').matchAll(/([^{}]+)\{/g)].flatMap(m => m[1].split(',')).map(q => q.trim().match(/^\.([\w-]+)$/)?.[1]).filter(Boolean));
const a = bare('style.css'), both = [...bare('tender.css')].filter(c => a.has(c));
if (both.length) { console.log('FAIL classes styled in both files:', both.join(', ')); process.exit(1); } console.log('ok  no class name means two things');
// A class styled for one half of the game and written by the other must be on this list: things both halves mean to share.
const SHARED = new Set('hot cost row arms nudge banner line roll n file alert hulls meet halves mini meter home now'.split(' '));   // home and now: only ever ordinary words in main.js
const words = f => new Set([...readFileSync(new URL(f, root), 'utf8').matchAll(/class="((?:\$\{(?:[^{}]|\{[^}]*\})*\}|[^"])*)"|className = ([^;]*)|\bc: '([^']*)'|(?:toggle|add)\('([^']*)'/g)].flatMap(m => (m[1] ?? m[2] ?? m[3] ?? m[4]).match(/[\w-]+/g) || []));
const stray = [['style.css', 'src/tender.js'], ['tender.css', 'src/main.js']].flatMap(([css, js]) => { const w = words(js); return [...bare(css)].filter(c => w.has(c) && !SHARED.has(c)).map(c => `.${c} (${css}, used in ${js})`); });
if (stray.length) { console.log('FAIL one class name, two uses? Rename it, or add it to SHARED if both mean the same thing:\n' + stray.join('\n')); process.exit(1); } console.log('ok  every shared class is shared on purpose');
