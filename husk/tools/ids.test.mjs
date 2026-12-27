// Every id used by the page and its screens must be unique: two elements sharing one is how the Tender went blank.
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), text = ['index.html', ...readdirSync(new URL('src/', root)).map(f => 'src/' + f)].map(f => readFileSync(new URL(f, root), 'utf8')).join('\n');
const ids = [...text.matchAll(/\sid="([\w-]+)"/g)].map(m => m[1]), twice = ids.filter((d, i) => ids.indexOf(d) !== i);
if (twice.length) { console.log('FAIL ids used twice:', twice.join(', ')); process.exit(1); } console.log('ok  ' + ids.length + ' ids, all different');
