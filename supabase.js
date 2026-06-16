/*
  Código Matero - supabase.js
  ---------------------------
  Centraliza la conexión con Supabase.

  SUPABASE_URL identifica el proyecto.
  SUPABASE_ANON_KEY es la clave pública/publishable que puede usarse
  en el navegador siempre que Row Level Security esté bien configurado.

  No colocar aquí claves secretas, service_role keys ni contraseñas.
*/

const SUPABASE_URL = "https://rzzptazoaxkvgwmoghmb.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_OTeIHhudOeUL4-Ccn1l0DA_GIK2XE73";

let supabaseClient = null;

if (typeof supabase === "undefined") {
  console.warn("Supabase no está disponible. Se usarán los datos locales de respaldo.");
} else {
  supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  console.log("Supabase conectado correctamente.");
}
