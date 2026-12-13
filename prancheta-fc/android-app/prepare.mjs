// Monta a pasta www a partir do jogo (../prancheta-fc.html), com fontes locais.
import fs from 'fs'; import path from 'path';
const raiz = path.resolve(import.meta.dirname, '..');
const www = path.resolve(import.meta.dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });

let html = fs.readFileSync(path.join(raiz, 'prancheta-fc.html'), 'utf8');

// 1) Fontes do Google -> fontes locais
const linkRe = /<link[^>]*fonts\.googleapis\.com[^>]*>\s*/g;
if ((html.match(linkRe) || []).length < 1) throw new Error('link das fontes do Google nao encontrado');
html = html.replace(linkRe, '<link rel="stylesheet" href="fonts/fonts.css">\n');
html = html.replace(/<link[^>]*rel="preconnect"[^>]*>\s*/g, '');
const fontes = [['barlow-condensed', 'Barlow Condensed', [600, 700, 800]], ['inter', 'Inter', [400, 500, 600, 700]]];
const faixas = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
};
let css = '';
for (const [pkg, fam, pesos] of fontes) for (const w of pesos) for (const sub of Object.keys(faixas)) {
  const nome = `${pkg}-${sub}-${w}-normal.woff2`;
  const src = path.resolve(import.meta.dirname, 'node_modules/@fontsource', pkg, 'files', nome);
  if (!fs.existsSync(src)) { if (sub === 'latin') throw new Error('fonte ausente: ' + nome); continue; }
  fs.copyFileSync(src, path.join(www, 'fonts', nome));
  css += `@font-face{font-family:'${fam}';font-style:normal;font-display:swap;font-weight:${w};src:url(${nome}) format('woff2');unicode-range:${faixas[sub]};}\n`;
}
fs.writeFileSync(path.join(www, 'fonts', 'fonts.css'), css);

// 2) Anuncios (AdMob) e compra "Remover anuncios": so no app Android.
//    ADMOB_INTERSTITIAL_ID vazio  -> anuncios DESLIGADOS (nada de AdMob, sem botoes de compra)
//    ADMOB_INTERSTITIAL_ID=TESTE  -> anuncios de teste do Google (so para verificar)
//    ADMOB_INTERSTITIAL_ID=ca-app-pub-.../... -> anuncio real
const idAd = process.env.ADMOB_INTERSTITIAL_ID || '';
const teste = idAd === 'TESTE';
const cfg = { ativo: !!idAd, teste, intersticial: teste ? 'ca-app-pub-3940256099942544/1033173712' : idAd, produto: process.env.IAP_PRODUCT_ID || 'remover_anuncios', apoio: process.env.IAP_SUPPORT_ID || 'apoiar_criador' };
if (!cfg.ativo) console.warn('AVISO: sem ADMOB_INTERSTITIAL_ID; anuncios desligados');
fs.writeFileSync(path.join(www, 'ads-config.js'), 'window.__ADS_CFG=' + JSON.stringify(cfg) + ';\n');
fs.copyFileSync(path.join(import.meta.dirname, 'ads.js'), path.join(www, 'ads.js'));
if (!html.includes('</body>')) throw new Error('</body> nao encontrado');
html = html.replace('</body>', '<script src="ads-config.js"></script>\n<script src="ads.js"></script>\n</body>');
fs.writeFileSync(path.join(www, 'index.html'), html);
console.log('www pronto:', (fs.statSync(path.join(www, 'index.html')).size / 1e6).toFixed(2), 'MB, fontes:', fs.readdirSync(path.join(www, 'fonts')).length);
