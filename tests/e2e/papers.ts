import { readFileSync } from 'node:fs';
import type { Browser } from 'playwright';

/** The papers carry their own font. With the fonts of the machine, each machine would photograph a different paper. */
const FONT = readFileSync(new URL('../../node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2', import.meta.url)).toString('base64');

/** Invented papers, photographed as in a shop: at an angle, on a table, with a shadow. No real company, price or number. */
export interface Paper { from: string[]; to: string[]; title: string; head: [string, string][]; columns: [string, number, ('l' | 'r')?][]; rows: string[][]; totals: [string, string][]; end: string }

export const delivery: Paper = {
  from: ['FOURNISSEUR IMAGINAIRE NORD', '12 RUE INVENTEE', '1000 TUNIS', 'Tel : 70 000 111', 'MF : 0000001A/A/M/000'], to: ['QUINCAILLERIE TEST', 'AVENUE EXEMPLE', '0000002B/A/M/000'],
  title: '', head: [['B.L. N°', 'BL7001'], ['Date', '14/03/2026'], ['Client', '77']],
  columns: [['Référence', 14, 'l'], ['Désignation', 34, 'l'], ['Quantité', 12], ['P.U. HT', 13], ['% REM', 7], ['Montant HT', 15], ['TVA', 7]],
  rows: [['ZX0210', 'EVIER INOX MODELE A 100/50', '5,00', '120,500', '', '602,500', '19'], ['ZX0220', 'ROBINET MURAL MODELE B', '4,00', '32,250', '', '129,000', '19'], ['ZX0230', 'SIPHON PLASTIQUE 40 MM', '12,00', '3,750', '', '45,000', '19'], ['ZX0240', 'COLONNE MODELE C', '2,00', '210,400', '', '420,800', '19']],
  totals: [['Total HT', '1 197,300'], ['Total TVA', '227,487'], ['Total TTC', '1 424,787'], ['NET A PAYER', '1 424,787']], end: 'Arrêté le présent Bon De Livraison à la somme indiquée.',
};
export const supplierQuote: Paper = {
  from: ['FOURNISSEUR IMAGINAIRE SUD', '8 RUE INVENTEE', '3000 SFAX', 'Tel : 70 000 222'], to: ['QUINCAILLERIE TEST'], title: 'Devis', head: [['Numéro', '202600077'], ['Date', '02/04/2026'], ['Code client', '1500']],
  columns: [['Code article', 13, 'l'], ['Désignation article', 30, 'l'], ['Unité', 7, 'l'], ['Qté', 7], ['Prix Unit. HT', 11], ['Taux Remise', 9], ['Taux TVA', 8], ['PU net HT', 11], ['Total Net HT', 11]],
  rows: [['TR300', 'TRANSFORMATEUR 300VA', 'P', '2', '150,000', '20,00', '19,00', '120,000', '240,000'], ['PM010', 'PINCE DE MESURE', 'P', '1', '80,500', '20,00', '7,00', '64,400', '64,400']],
  totals: [['Brut HT', '380,500'], ['Remise', '76,100'], ['Net HT', '304,400'], ['Total TVA', '50,108'], ['Timbre', '1,000'], ['Total TTC', '355,508'], ['Total à payer', '355,508']], end: 'Ce présent document est arrêté à la somme indiquée.',
};
export const ownQuote: Paper = {
  from: ['QUINCAILLERIE TEST', 'Droguerie - Sanitaire', 'Tél: 70 000 333', 'محل أدوات'], to: ['Client imaginaire'], title: 'DEVIS', head: [['Numéro :', 'DE260012'], ['Date :', '20/05/2026'], ['Code Client :', 'C0001']],
  columns: [['Référence', 14, 'l'], ['Désignation', 36, 'l'], ['Qté', 9], ['P. U. HT', 13], ['P. U. TTC', 13], ['Montant TTC', 15]],
  rows: [['EXTUBE18', 'TUBE EXEMPLE 16X18', '15', '58,824', '70,000', '1050,000'], ['EXCARR40', 'CARRELAGE EXEMPLE 40/40', '88', '25,210', '30,000', '2640,000'], ['EXLAV120', 'LAVABO EXEMPLE 120', '12', '100,840', '120,000', '1440,000'], ['EXCIM050', 'CIMENT EXEMPLE 50 KG', '400', '11,765', '14,000', '5600,000']],
  totals: [['Total HT', '9 016,807'], ['Total TVA', '1 713,193'], ['Droit de Timbre', ''], ['NET A PAYER', '10 730,000']], end: 'Arrêtée la présente Devis à la somme indiquée.',
};

/** No table and nothing to calculate: the text is read, and a person says which rows are articles. */
export const letter: Paper = {
  from: ['FOURNISSEUR IMAGINAIRE NORD'], to: ['QUINCAILLERIE TEST'], title: 'Note', head: [['Date', '14/03/2026']], columns: [['Bonjour', 100, 'l']],
  rows: [['Un joint torique livré hier pour 12,500'], ['Merci de votre visite'], ['Collier 41,000 à reprendre la semaine prochaine']], totals: [], end: 'A bientôt.',
};

const html = (p: Paper, look: { turn: string; shadow: boolean }) => `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: Paper; font-weight: 100 900; src: url(data:font/woff2;base64,${FONT}); }
  body { margin: 0; width: 1080px; height: 1700px; background: linear-gradient(120deg, #7a5530, #a67c4d 40%, #6d4a28); overflow: hidden; font: 15px Paper, sans-serif; perspective: 2600px; }
  .p { position: absolute; left: 70px; top: 150px; width: 860px; height: 1240px; padding: 40px; background: #f4f4f2; transform: ${look.turn}; box-sizing: content-box; }
  .top { display: flex; justify-content: space-between; } .h { display: flex; gap: 40px; margin: 26px 0; } .h div { text-align: left; } .h b { display: block; border: 1px solid #333; padding: 4px 12px; margin-bottom: 6px; }
  table { border-collapse: collapse; width: 100%; } th { border: 1px solid #333; padding: 6px; font-size: 14px; } td { padding: 5px 6px; text-align: right; } .l { text-align: left; }
  .t { margin: 330px 0 0 auto; width: 360px; } .t td:first-child { text-align: left; font-weight: bold; } .s { position: absolute; inset: 0; background: linear-gradient(60deg, rgb(20 20 40 / .5) 38%, transparent 46%); }
</style><div class="p"><div class="top"><div>${p.from.join('<br>')}</div><div><b style="font-size:20px">${p.title}</b><br>${p.to.join('<br>')}</div></div>
<div class="h">${p.head.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div>
<table><tr>${p.columns.map(([t, w]) => `<th style="width:${w}%">${t}</th>`).join('')}</tr>${p.rows.map(r => `<tr>${r.map((c, i) => `<td class="${p.columns[i]![2] ?? 'r'}">${c}</td>`).join('')}</tr>`).join('')}</table>
<table class="t">${p.totals.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><p>${p.end}</p></div>${look.shadow ? '<div class="s"></div>' : ''}`;

export async function photograph(browser: Browser, paper: Paper, look = { turn: 'rotate(1.6deg) rotateX(9deg) rotateY(-4deg)', shadow: true }) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1700 }, deviceScaleFactor: 2 });
  try { await page.setContent(html(paper, look)); await page.evaluate(() => document.fonts.ready); return await page.screenshot({ type: 'jpeg', quality: 80 }); } finally { await page.close(); }
}
