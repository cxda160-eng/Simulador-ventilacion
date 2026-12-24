/* Cuenta, licencia y carga de los casos de la versión completa.
   El SDK de Firebase se descarga solo si la persona abre "Mi cuenta" o ya había ingresado: la demo no lo usa. */
import {FIREBASE_CONFIG, SDK, PAQUETE, DIAS_SIN_CONEXION, URL_COMPRA} from './firebase-config.js';
const E = window.EVAL, sim = window.__sim, ev = window.__eval;
const K = 'simvent_paquete_v1', KS = 'simvent_sesion';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ls = {get(k){try{return localStorage.getItem(k)}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,v)}catch(e){}}, del(k){try{localStorage.removeItem(k)}catch(e){}}};
let fb = null, usuario = null, estado = 'fuera', vence = null, puestos = {casos: [], sim: []}, msg = '', msgOk = false;

/* ---- casos en memoria ---- */
function poner(paq){
  quitar(false);
  for(const c of paq.casos) if(!E.casos.some(x => x.id === c.id)){E.casos.push(c); puestos.casos.push(c.id)}
  for(const [k,s] of Object.entries(paq.sim)) if(!sim.CASES[k]){sim.CASES[k] = s; puestos.sim.push(k)}
  sim.llenarCasos(); ev.refrescar();
  if(location.hash.startsWith('#casos/')) ev.route();
}
function quitar(pintar = true){
  E.casos = E.casos.filter(c => !puestos.casos.includes(c.id));
  const actual = puestos.sim.includes(sim.caso);
  puestos.sim.forEach(k => delete sim.CASES[k]);
  puestos = {casos: [], sim: []};
  if(pintar){sim.llenarCasos(); if(actual){document.getElementById('caseSel').value = 'libre'; sim.loadCase('libre')} ev.refrescar()}
}
function copiaLocal(){
  try{
    const g = JSON.parse(ls.get(K)); if(!g) return null;
    const dias = (Date.now() - g.t) / 864e5;
    if(dias < 0 || dias > DIAS_SIN_CONEXION || (g.vence && g.vence < Date.now())) return null;
    return g;
  }catch(e){return null}
}
function cerrarAcceso(){ls.del(K); quitar()}

/* ---- Firebase ---- */
async function cargar(){
  if(fb) return fb;
  const [a, au, fs] = await Promise.all(['app','auth','firestore'].map(m => import(`${SDK}firebase-${m}.js`)));
  const app = a.initializeApp(FIREBASE_CONFIG, 'simulador');
  fb = {au, fs, auth: au.getAuth(app), db: fs.getFirestore(app)};
  fb.auth.languageCode = 'es';
  await new Promise(ok => {let primera = true; au.onAuthStateChanged(fb.auth, async u => {
    usuario = u;
    if(u){ls.set(KS, '1'); await verificar()} else {estado = 'fuera'; if(!primera || ls.get(K)){ls.del(KS); cerrarAcceso()}}
    pintar(); if(primera){primera = false; ok()}
  })});
  return fb;
}
async function verificar(refrescarToken){
  const {fs, db} = fb, u = usuario; if(!u) return;
  try{
    if(refrescarToken){await u.reload(); await u.getIdToken(true)}
    if(!u.emailVerified){estado = 'sinverificar'; cerrarAcceso(); return}
    const l = await fs.getDoc(fs.doc(db, 'simLicencias', u.email.toLowerCase()));
    const d = l.exists() ? l.data() : null;
    vence = d && d.vence ? d.vence.toMillis() : null;
    if(!d || !d.activa || (vence && vence < Date.now())){estado = d && d.activa ? 'vencida' : 'sinlicencia'; cerrarAcceso(); return}
    const p = await fs.getDoc(fs.doc(db, 'simPaquetes', PAQUETE));
    if(!p.exists()){estado = 'activa'; throw new Error('sin paquete')}
    const paq = JSON.parse(p.data().json);
    ls.set(K, JSON.stringify({t: Date.now(), vence, paq}));
    estado = 'activa'; poner(paq);
  }catch(e){
    if(e && e.code === 'permission-denied'){estado = 'sinlicencia'; cerrarAcceso()}
    else {estado = copiaLocal() ? 'activa' : 'error'}
  }
}

/* ---- pantalla ---- */
const dlg = document.createElement('dialog'); dlg.id = 'dlgCuenta'; document.body.appendChild(dlg);
const ERR = {'auth/invalid-credential':'El email o la contraseña no coinciden.','auth/wrong-password':'El email o la contraseña no coinciden.','auth/user-not-found':'El email o la contraseña no coinciden.','auth/email-already-in-use':'Ese email ya tiene cuenta: usá «Ingresar».','auth/weak-password':'La contraseña debe tener al menos 6 caracteres.','auth/invalid-email':'Revisá el email.','auth/too-many-requests':'Demasiados intentos. Esperá unos minutos.','auth/popup-blocked':'El navegador bloqueó la ventana de Google. Permitila e intentá de nuevo.','auth/network-request-failed':'Sin conexión.','auth/unauthorized-domain':'Este sitio todavía no está autorizado en Firebase.','auth/operation-not-allowed':'Este método de ingreso todavía no está habilitado en Firebase.'};
const comprar = () => URL_COMPRA ? `<a class="btn" style="display:block;text-align:center;text-decoration:none;box-sizing:border-box" href="${esc(URL_COMPRA)}" target="_blank" rel="noopener">Comprar la versión completa</a>` : '';
function pintar(){
  document.getElementById('bCuenta').classList.toggle('on', estado === 'activa');
  const n = (E.cat || []).length;
  let h = '';
  if(!usuario) h = `<h2>Versión completa</h2><p>${n} casos evaluables más, con sus escenarios en el simulador. Ingresá con el mismo email de tu compra.</p>
    <button class="btn2" data-a="google">Continuar con Google</button>
    <form><input name="email" type="email" placeholder="Email" autocomplete="email" required><input name="clave" type="password" placeholder="Contraseña" autocomplete="current-password" minlength="6" required>
    <button class="btn" data-a="entrar">Ingresar</button><button class="btn2" data-a="crear">Crear cuenta</button></form>
    <div class="fila"><button class="lnk" data-a="olvide">Olvidé mi contraseña</button></div>${comprar()}`;
  else {
    const quien = `<p>Cuenta: <b>${esc(usuario.email)}</b></p>`;
    if(estado === 'sinverificar') h = `<h2>Confirmá tu email</h2>${quien}<p>Te enviamos un mensaje con un enlace. Abrilo y después tocá «Ya lo confirmé». Si no aparece, revisá el correo no deseado.</p><button class="btn" data-a="reverificar">Ya lo confirmé</button><button class="btn2" data-a="reenviar">Reenviar el mensaje</button>`;
    else if(estado === 'activa') h = `<h2>Versión completa activa</h2>${quien}<p>${vence ? 'Vence el ' + new Date(vence).toLocaleDateString('es-AR') + '.' : 'Sin vencimiento.'} Sin conexión, los casos quedan disponibles ${DIAS_SIN_CONEXION} días.</p>`;
    else if(estado === 'error') h = `<h2>No se pudo verificar la licencia</h2>${quien}<p>Revisá la conexión e intentá de nuevo.</p><button class="btn" data-a="reverificar">Reintentar</button>`;
    else h = `<h2>${estado === 'vencida' ? 'Licencia vencida' : 'Todavía no hay una licencia activa'}</h2>${quien}<p>${estado === 'vencida' ? 'Renovala para volver a ver los casos.' : 'Si ya compraste con este email, la activación se hace a mano y puede demorar.'}</p><button class="btn" data-a="reverificar">Volver a comprobar</button>${comprar()}`;
    h += `<div class="fila"><button class="lnk" data-a="salir">Cerrar sesión</button></div>`;
  }
  dlg.innerHTML = h + `<p class="msg ${msgOk ? 'ok' : ''}" role="status">${esc(msg)}</p><button class="btn2" data-a="cerrar">Cerrar</button>`;
  dlg.querySelectorAll('[data-a]').forEach(b => b.onclick = e => {e.preventDefault(); accion(b.dataset.a, b)});
}
async function accion(a, b){
  if(a === 'cerrar'){msg = ''; dlg.close(); return}
  const f = dlg.querySelector('form'), email = f && f.email.value.trim(), clave = f && f.clave.value;
  if((a === 'entrar' || a === 'crear') && !f.reportValidity()) return;
  if(a === 'olvide' && !f.email.reportValidity()) return;
  msg = ''; msgOk = false; b.disabled = true;
  try{
    const {au, auth} = await cargar();
    if(a === 'google') await au.signInWithPopup(auth, new au.GoogleAuthProvider());
    if(a === 'entrar') await au.signInWithEmailAndPassword(auth, email, clave);
    if(a === 'crear'){const c = await au.createUserWithEmailAndPassword(auth, email, clave); await au.sendEmailVerification(c.user)}
    if(a === 'olvide'){await au.sendPasswordResetEmail(auth, email); msg = 'Si ese email tiene cuenta, recibirá un enlace para cambiar la contraseña.'; msgOk = true}
    if(a === 'reenviar'){await au.sendEmailVerification(usuario); msg = 'Mensaje enviado.'; msgOk = true}
    if(a === 'reverificar') await verificar(true);
    if(a === 'salir') await au.signOut(auth);
  }catch(e){
    if(e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') msg = ERR[e.code] || 'No se pudo completar. Revisá la conexión e intentá de nuevo.';
  }
  const v = email; pintar(); const f2 = dlg.querySelector('form'); if(f2 && v) f2.email.value = v;
}
function abrir(){msg = ''; pintar(); if(!dlg.open) dlg.showModal(); cargar().catch(() => {msg = 'Sin conexión con el servidor de cuentas.'; pintar()})}
document.getElementById('bCuenta').onclick = abrir;
window.__lic = {abrir, get estado(){return estado}};

/* ---- inicio: primero la copia guardada, después se verifica en línea ---- */
if(ls.get(KS)){
  const g = copiaLocal();
  if(g){vence = g.vence; estado = 'activa'; poner(g.paq); document.getElementById('bCuenta').classList.add('on')} else ls.del(K);
  cargar().catch(() => {});
}
