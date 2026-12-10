/**
 * Captura las previews de los proyectos que salen en projects.html.
 *
 *   npm i -D playwright && npx playwright install chromium
 *   node scripts/capturar-previews.mjs
 *
 * Escribe JPEG en assets/previews/. La captura es alta (hasta MAX px):
 * la tarjeta la muestra como ventana de navegador y la recorre al pasar
 * el mouse, así que conviene incluir varias secciones del sitio.
 *
 * Para capturar otro sitio sin tocar este archivo:
 *   node scripts/capturar-previews.mjs sorteosccm.jpg=https://ejemplo.com
 */

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ    = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = resolve(RAIZ, 'assets/previews');

const ANCHO   = 1280;
const ALTO    = 800;
const MAX     = 2600;
const CALIDAD = 72;

const OBJETIVOS = {
  'gestek.jpg':      'https://gestekeventost.dpdns.org/',
  'consultorio.jpg': 'https://dravanessamedina.com/',
  'sorteosccm.jpg':  'https://caballoscolombianosymas.com/',
};

/* Argumentos archivo=url sobrescriben o añaden objetivos */
for (const arg of process.argv.slice(2)) {
  const i = arg.indexOf('=');
  if (i > 0) OBJETIVOS[arg.slice(0, i)] = arg.slice(i + 1);
}

await mkdir(DESTINO, { recursive: true });

const navegador = await chromium.launch();
const contexto  = await navegador.newContext({
  viewport: { width: ANCHO, height: ALTO },
  /* Sin deviceScaleFactor: el viewport ya va al doble */
});

let fallos = 0;

for (const [archivo, url] of Object.entries(OBJETIVOS)) {
  const pagina = await contexto.newPage();
  try {
    await pagina.goto(url, { waitUntil: 'networkidle', timeout: 45000 });

    /* Deja que terminen las animaciones de entrada y las fuentes */
    await pagina.evaluate(() => document.fonts?.ready).catch(() => {});
    await pagina.waitForTimeout(2500);

    /* Cierra banners de cookies que tapen el hero */
    await pagina.evaluate(() => {
      const patron = /acept|accept|entendido|got it|de acuerdo|permitir/i;
      for (const b of document.querySelectorAll('button, a[role="button"]')) {
        if (patron.test(b.textContent || '')) { b.click(); break; }
      }
    }).catch(() => {});
    await pagina.waitForTimeout(600);

    /* Recorre la página para disparar lazy-load y animaciones de scroll */
    await pagina.evaluate(async max => {
      for (let y = 0; y < max; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 180)); }
      scrollTo(0, 0);
    }, MAX);
    await pagina.waitForTimeout(1200);

    const alto = Math.min(MAX, await pagina.evaluate(() => document.documentElement.scrollHeight));
    const salida = resolve(DESTINO, archivo);
    await pagina.screenshot({
      path: salida, type: 'jpeg', quality: CALIDAD,
      fullPage: true, clip: { x: 0, y: 0, width: ANCHO, height: alto },
    });
    console.log(`  ok   ${archivo.padEnd(18)} ${url}`);
  } catch (e) {
    fallos++;
    console.error(`  FALLO ${archivo.padEnd(18)} ${url}\n        ${e.message.split('\n')[0]}`);
  } finally {
    await pagina.close();
  }
}

await navegador.close();

console.log(
  fallos
    ? `\n${fallos} captura(s) fallaron. Las tarjetas correspondientes caen a thum.io.`
    : `\nListo. ${Object.keys(OBJETIVOS).length} capturas en assets/previews/.`
);
process.exit(fallos ? 1 : 0);
