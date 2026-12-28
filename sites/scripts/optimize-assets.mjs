import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const paper = '2776233bb2c874c1ea5c5195d0c832beca2c8410';
const pdfRef = 'ded52f84e30a01c0a3fb7f0344ea4a171ea53b60';
const brandV1 = '0983a0736241329b876b7d3d6a6c100dba1f134f';
const read = (path, rev = paper) => execFileSync('git', ['-C', process.cwd(), 'show', rev + ':' + path],
  { maxBuffer: 32 * 1024 * 1024 });
for (const dir of ['brand','figures','paper']) mkdirSync('public/' + dir, { recursive: true });
const preview = 'papers/01-manuscript-preview/';
writeFileSync('public/paper/openreins-v0.1.0-preview.pdf', read(preview + 'openreins.pdf', pdfRef));

const word = sharp(read('docs/assets/OpenReins-Logo-V2.png')).trim();
for (const width of [600,1200]) {
  const path = 'public/brand/logo-wordmark-' + width;
  await word.clone().resize(width).webp({quality: 93}).toFile(path + '.webp');
  if (width === 600) await word.clone().resize(width).png().toFile(path + '.png');
}
// V1 has the horse above the stacked wordmark. Crop in original pixels before trim.
const mark = await sharp(read('docs/assets/OpenReins-Logo-V1.png', brandV1))
  .extract({left:0,top:0,width:1254,height:945}).png().toBuffer();
const icon = (size, padding = 0) => sharp(mark).trim().resize(size-padding*2, size-padding*2,
  {fit:'contain', background:'#00000000'});
await icon(96).webp({lossless:true}).toFile('public/brand/mark-96.webp');
await icon(32).png().toFile('public/brand/favicon-32.png');
await sharp(await icon(180,12).png().toBuffer()).extend({top:12,bottom:12,left:12,right:12,background:'#FAF9F6'})
  .flatten({background:'#FAF9F6'}).png().toFile('public/brand/apple-touch-icon.png');
const overview = sharp(read(preview + 'figures/fig_overview_academic_v3.png', pdfRef));
await overview.clone().webp({quality:91}).toFile('public/figures/fig-overview.webp');
await overview.clone().avif({quality:76, chromaSubsampling:'4:4:4'}).toFile('public/figures/fig-overview.avif');
for (const name of ['fig1_teaser_cliff.svg','fig_motivation_academic_v3.svg']) {
  const svg = read('sources/01-manuscript-preview/figures/' + name).toString()
    .replace(/<!DOCTYPE[^>]*>|<metadata>[\s\S]*?<\/metadata>|<!--[\s\S]*?-->/g,'')
    .replace(/[ \t]+$/gm,'');
  if (/<(?:script|foreignObject|metadata|image)\b|\bon\w+\s*=|href=["'](?!#)|url\((?!#)/i.test(svg))
    throw Error('Unsafe SVG ' + name);
  execFileSync('python3', ['-c', 'import sys,xml.etree.ElementTree as ET; ET.parse(sys.stdin)'], {input:svg});
  writeFileSync('public/figures/' + name, svg);
}
console.log('Prepared brand, self-hosted paper and four figures.');
