#!/usr/bin/env node
/* Separa la demo de la versión completa.
   node tools/armar_paquete.js              → eval/catalogo.js (títulos) y privado/paquete-es.json (casos pagos; no se sube)
   node tools/armar_paquete.js --recortar   → además QUITA los casos pagos de esta copia del repositorio */
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.resolve(__dirname, '..'), P = f => path.join(raiz, f);
const PAGOS = ['casos-m2','casos-m3','casos-m45','casos-m6','casos-m7','casos-m8'];
const w = {}, ctx = vm.createContext({window: w});
const correr = f => vm.runInContext(fs.readFileSync(P(f), 'utf8'), ctx);
if(PAGOS.some(f => !fs.existsSync(P(`eval/${f}.js`)))) throw new Error('Faltan los archivos de casos pagos: usar la copia privada.');
PAGOS.forEach(f => correr(`eval/${f}.js`)); correr('eval/sim-casos.js');
const casos = JSON.parse(JSON.stringify(w.EVAL.casos)), ids = new Set(casos.map(c => c.id));
const pagoSim = {}, libreSim = {};
for(const [k,s] of Object.entries(w.SIM_EVAL)) (ids.has(s.caso) ? pagoSim : libreSim)[k] = s;
for(const c of casos) for(const k of [c.sim, ...c.etapas.map(e => e.sim)].filter(Boolean)) if(!pagoSim[k]) throw new Error(`${c.id}: falta el escenario ${k}`);
const json = JSON.stringify({casos, sim: pagoSim});
if(Buffer.byteLength(json) > 1000000) throw new Error('El paquete supera el límite de 1 MB por documento de Firestore.');
fs.mkdirSync(P('privado'), {recursive: true}); fs.writeFileSync(P('privado/paquete-es.json'), json);
const cat = casos.map(c => ({id: c.id, mod: c.mod, mods: c.mods, nivel: c.nivel, titulo: c.titulo, sub: c.sub, et: c.etapas.length, nq: c.etapas.reduce((n,e) => n + e.q.length, 0)}));
fs.writeFileSync(P('eval/catalogo.js'), '/* Generado por tools/armar_paquete.js: solo títulos de la versión completa. */\nwindow.EVAL.cat=' + JSON.stringify(cat, null, 1) + ';\n');
console.log(`${casos.length} casos, ${cat.reduce((n,c) => n + c.nq, 0)} preguntas, ${Object.keys(pagoSim).length} escenarios, ${Math.round(Buffer.byteLength(json)/1024)} KB`);
if(process.argv.includes('--recortar')){
  fs.writeFileSync(P('eval/sim-casos.js'), '/* Escenarios de los casos libres. Los de la versión completa se cargan con licencia. */\nwindow.SIM_EVAL=' + JSON.stringify(libreSim, null, 1) + ';\n');
  let idx = fs.readFileSync(P('index.html'), 'utf8'), sw = fs.readFileSync(P('sw.js'), 'utf8');
  for(const f of PAGOS){
    fs.unlinkSync(P(`eval/${f}.js`));
    idx = idx.replace(new RegExp(`<script src="eval/${f}\\.js[^>]*></script>\\n`), ''); sw = sw.replace(` "./eval/${f}.js",`, '');
  }
  for(const f of fs.readdirSync(P('tools'))) if(/^opciones_m(?!1\.json)/.test(f)) fs.unlinkSync(P('tools/' + f));
  fs.writeFileSync(P('index.html'), idx); fs.writeFileSync(P('sw.js'), sw);
  console.log('Casos pagos quitados de esta copia.');
}
