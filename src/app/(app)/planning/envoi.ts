// Envoi d'une action du Planning, avec le motif du refus (16/12).
//
// Douze gestes du Planning faisaient `await fetch(...)` puis rafraîchissaient sans lire la
// réponse. Un refus du serveur — 409 « période engagée dans une mise en relation », 409 « votre
// propre ligne ne peut pas être supprimée », 422 « la fin est avant le début » — donnait un
// rafraîchissement sans changement ni message : « le clic ne fait rien ». Le serveur disait
// pourtant quoi faire ; l'écran ne le montrait pas.
//
// Renvoie null si l'action a réussi, sinon le message à afficher (celui du serveur s'il en donne
// un lisible, sinon `repli`).
export async function envoyer(url: string, init: RequestInit, repli: string): Promise<string | null> {
  try {
    const res = await fetch(url, init);
    if (res.ok) return null;
    const d = await res.json().catch(() => ({}));
    return typeof d?.error === "string" ? d.error : repli;
  } catch {
    return "Connexion impossible. Vérifiez votre réseau et réessayez.";
  }
}

export const JSON_HEADERS = { "Content-Type": "application/json" };
