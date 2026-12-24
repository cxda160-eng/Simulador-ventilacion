// Proyecto de Firebase del simulador. Estos datos no son secretos: identifican el proyecto.
// La protección está en las reglas (firebase/firestore.rules).
// Hoy usa el mismo proyecto que la Agenda de Guardias; para separarlos alcanza con cambiar este objeto.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBaFTOl4upXRvvnApDcjsSrK2ONevcYTxA",
  authDomain: "agenda-guardias-5f407.firebaseapp.com",
  projectId: "agenda-guardias-5f407",
  storageBucket: "agenda-guardias-5f407.firebasestorage.app",
  messagingSenderId: "740464770585",
  appId: "1:740464770585:web:889fb0207271164666b488"
};
export const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
export const PAQUETE = "es";          // documento simPaquetes/es
export const DIAS_SIN_CONEXION = 14;  // cuánto sirve la copia guardada sin volver a verificar la licencia
export const URL_COMPRA = "";         // enlace de Hotmart (vacío = no se muestra el botón)
