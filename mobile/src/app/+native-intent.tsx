// Réécriture des liens système entrants avant qu'Expo Router ne les traite.
// Voir « Customizing links » (redirectSystemPath) dans la documentation Expo Router.
//
// Le retour OAuth Google (`com.campusia.app:/oauthredirect?...`) arrive dans l'application
// comme un lien profond. Ce lien est destiné à expo-web-browser (session d'authentification
// ouverte par promptAsync), pas au routeur : sans ce filtre, Expo Router tente de naviguer
// vers « /oauthredirect », qui n'existe pas, et affiche « Unmatched Route ».
//
// Aucune journalisation ici : l'URL contient le code d'autorisation.

const OAUTH_REDIRECT = /^(?:[a-z][a-z0-9+.-]*:)?\/*oauthredirect(?:[/?#]|$)/i;

export function isOAuthRedirect(path: string): boolean {
  return OAUTH_REDIRECT.test(path.trim());
}

export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): string | null {
  try {
    if (isOAuthRedirect(path)) {
      // App déjà ouverte : on reste sur l'écran courant (connexion), la session
      // d'authentification reçoit l'URL par son propre écouteur.
      // Démarrage à froid : la session est perdue, on revient à l'écran de connexion.
      return initial ? '/login' : null;
    }
    return path;
  } catch {
    // Ne jamais faire planter l'application ici.
    return initial ? '/' : null;
  }
}
