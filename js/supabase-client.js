// ============================================================
// Cliente Supabase (frontend, navegador). Fase 3.
// Sin build step: importa el SDK por ESM CDN.
// La ANON KEY es PÚBLICA por diseño (RLS protege los datos).
// No hay backend: toda la seguridad de datos vive en las RLS de Supabase.
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Config pública. Reemplazar con los valores reales del proyecto
// (Supabase → Project Settings → API). También se puede inyectar
// vía window.CLAM_CONFIG definido desde un config.js no versionado.
const SUPABASE_URL =
  (window.CLAM_CONFIG && window.CLAM_CONFIG.SUPABASE_URL) ||
  "https://apxkaoghuchgpkbilunr.supabase.co";
const SUPABASE_ANON_KEY =
  (window.CLAM_CONFIG && window.CLAM_CONFIG.SUPABASE_ANON_KEY) ||
  "sb_publishable_OJk2ov86mK6xHHnn-d8-WA_XYJ7-5AB";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});

// Helper rápido para saber si el usuario actual es admin
export async function isAdmin() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  return data?.role === "admin";
}
