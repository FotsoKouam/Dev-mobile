/**
 * Documents de démonstration de plusieurs pages (mode développement seulement).
 * Le passage cité par une réponse se trouve en profondeur dans le document, pas en première page :
 * c'est ce qui permet de vérifier que l'ouverture d'une référence défile jusqu'au bon endroit.
 */
export const DEMO_PAGE_COUNT = 5;
export const PAGE_MARKER = /^--- Page (\d+) ---$/;

const SENTENCES: Record<string, string[]> = {
  algo: [
    'Un algorithme est une suite finie d’instructions qui résout un problème.',
    'On mesure son coût en comptant les opérations en fonction de la taille n des données.',
    'La notation O(n) donne une borne supérieure du temps d’exécution.',
    'Un tableau permet d’accéder à un élément par son indice en temps constant.',
    'Une liste chaînée facilite l’insertion mais ralentit l’accès à un élément.',
    'La récursivité ramène un problème à des problèmes plus petits de même nature.',
    'Une pile retire toujours le dernier élément ajouté ; une file retire le premier.',
    'Choisir la bonne structure de données est souvent plus important que l’optimisation du code.',
  ],
  bdd: [
    'Une base de données organise l’information en tables composées de lignes et de colonnes.',
    'Le modèle relationnel décrit les liens entre les tables grâce aux clés.',
    'Une requête SELECT lit des données sans jamais les modifier.',
    'Une jointure combine les lignes de deux tables qui partagent une valeur commune.',
    'La normalisation évite de répéter la même information à plusieurs endroits.',
    'Une transaction regroupe plusieurs opérations qui réussissent ou échouent ensemble.',
    'Un index accélère la recherche, au prix d’un peu d’espace et d’écritures plus lentes.',
    'Les sauvegardes régulières protègent contre la perte de données.',
  ],
  reseaux: [
    'Un réseau relie des machines pour qu’elles échangent des données.',
    'Le modèle en couches sépare le rôle de chaque protocole.',
    'Une adresse IP identifie une machine sur le réseau.',
    'Le routeur décide par quel chemin envoyer chaque paquet.',
    'Le protocole UDP envoie vite mais sans garantir l’arrivée des données.',
    'Le DNS traduit un nom de site en adresse IP.',
    'Un pare-feu filtre le trafic selon des règles de sécurité.',
    'La latence mesure le délai d’un échange, le débit la quantité de données par seconde.',
  ],
};

export interface DemoPassage {
  pageNumber: number;
  content: string;
}

/** Document de DEMO_PAGE_COUNT pages ; chaque passage cité est placé tel quel à sa page. */
export function buildDemoDocument(title: string, topic: keyof typeof SENTENCES, passages: DemoPassage[]): string {
  const sentences = SENTENCES[topic];
  const lines: string[] = [title, ''];
  for (let page = 1; page <= DEMO_PAGE_COUNT; page += 1) {
    lines.push(`--- Page ${page} ---`, '');
    const paragraphs: string[] = [];
    for (let k = 0; k < 3; k += 1) {
      const start = (page * 3 + k * 2) % sentences.length;
      paragraphs.push(`${sentences[start]} ${sentences[(start + 1) % sentences.length]}`);
    }
    for (const p of passages) if (p.pageNumber === page) paragraphs.splice(1, 0, p.content);
    for (const p of paragraphs) lines.push(p, '');
  }
  return lines.join('\n');
}
