import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extname, join, relative } from 'node:path';

const script = fileURLToPath(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const forbidden = ['prompt','system_prompt','canary','payload','grader_script','rulings','task_code',
  'native_scenario','run_id','batch','docker_image'];
const keyPattern = new RegExp("[\"'](" + forbidden.join('|') + ")[\"']\\s*:", 'i');
const rules = [
  ['private address', /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/],
  ['infrastructure', /\broot@[a-z0-9.-]+|(?<![\w./-])(?:\/Users|\/home|\/root)\/[A-Za-z0-9._-]+/i],
  ['UUID', /[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}/i],
  ['batch identifier', /(?<![\da-f])[\da-f]{32}(?![\da-f])/i],
  ['canary', /canary/i],
  ['private field', keyPattern],
];
const anonymous = process.env.PUBLIC_ANONYMOUS_REVIEW === 'true';
const errors = [];
let scanned = 0;

function inspectJSON(obj, path) {
  if (!obj || typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) {
    if (forbidden.includes(k.toLowerCase())) errors.push(path + ': private JSON key');
    if (typeof v === 'string') inspectText(k + '\n' + v, path);
    else inspectJSON(v, path);
  }
}

function inspectText(text, path) {
  for (const [label, pattern] of rules) {
    if (pattern.test(text)) errors.push(path + ': ' + label);
  }
  if (anonymous && path.startsWith('dist/') && /Alkaid\s+Lab|openreins-v0\.1\.0-preview\.pdf/i.test(text)) {
    errors.push(path + ': review identity');
  }
}

function scan(base, folder) {
  if (!existsSync(folder)) return;
  for (const item of readdirSync(folder, {withFileTypes:true})) {
    const file = join(folder,item.name);
    const path = relative(base,file).replaceAll('\\','/');
    if (item.isSymbolicLink()) { errors.push(path + ': symlink'); continue; }
    if (item.isDirectory()) { scan(base,file); continue; }
    inspectText(path,path);
    if (/^(public|dist)\//.test(path) && /\.(csv|jsonl|py)$/i.test(path)) errors.push(path + ': raw file');
    if (anonymous && /^dist\/.*\.pdf$/i.test(path)) errors.push(path + ': PDF in review build');
    if (/\.(pdf|webp|avif|png|gif|jpe?g|woff2?|ico|ttf|otf)$/i.test(path)) continue;
    const text = readFileSync(file,'utf8');
    scanned++;
    inspectText(text,path);
    if (extname(file).toLowerCase()==='.json') {
      try { inspectJSON(JSON.parse(text),path); }
      catch { errors.push(path + ': invalid JSON'); }
    }
  }
}

function selfTest() {
  mkdirSync(join(root,'.astro'), {recursive:true});
  const temp = mkdtempSync(join(root,'.astro/leak-test-'));
  const examples = ['10.0.0.1','192.168.1.10','172.16.0.5','root@example.internal','/Users/alice','/root/project',
    '12345678-1234-abcd-abcd-123456789012','a'.repeat(32),'CANARY',
    ...forbidden.map(k=>JSON.stringify({[k]:1}))];
  try {
    for (const dir of ['src','public','dist']) mkdirSync(join(temp,dir));
    function trial(path,text,expected) {
      writeFileSync(join(temp,path),text);
      const run = spawnSync(process.execPath,[script,'--fixture',temp],{encoding:'utf8'});
      rmSync(join(temp,path));
      if (run.status!==expected || (expected && !run.stderr.includes(path))) throw Error('Scanner test failed for '+path+' '+text);
    }
    trial('src/meta.json',JSON.stringify({sourceCommit:'a'.repeat(40),sha256:'f'.repeat(64)}),0);
    for (const text of examples) trial('src/fixture.txt',text,1);
    trial('public/escaped.json','{"pr\\u006fmpt":1}',1);
    for (const dir of ['public','dist']) for (const ext of ['csv','jsonl','py']) trial(dir+'/raw.'+ext,'',1);
    console.log('PASS leakage self-test: '+(examples.length+7)+' rejected fixtures + clean provenance');
  } finally { rmSync(temp,{recursive:true,force:true}); }
}

if (process.argv[2]==='--self-test') selfTest();
else {
  const base = process.argv[2]==='--fixture' ? process.argv[3] : root;
  for (const name of ['src','public','dist']) scan(base,join(base,name));
  if (errors.length) {
    console.error([...new Set(errors)].join('\n'));
    process.exitCode=1;
  } else console.log('PASS leakage: '+scanned+' text files in src/, public/, dist/');
}
