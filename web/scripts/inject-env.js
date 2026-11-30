#!/usr/bin/env node

/**
 * Script d'injection des variables d'environnement au build Angular.
 * Génère un fichier environment.generated.ts pour la configuration de production
 * à partir de la variable d'environnement GOOGLE_CLIENT_ID_WEB.
 *
 * Règle de sécurité : la valeur de GOOGLE_CLIENT_ID_WEB ne doit jamais être journalisée.
 */

const fs = require('node:fs');
const path = require('node:path');

const targetDir = path.resolve(__dirname, '../src/environments');
const generatedFile = path.join(targetDir, 'environment.generated.ts');

const googleClientId = process.env.GOOGLE_CLIENT_ID_WEB?.trim() || '';

if (!googleClientId) {
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    console.error(
      'Erreur de build : la variable d\'environnement GOOGLE_CLIENT_ID_WEB est absente ou vide en production.',
    );
    process.exit(1);
  } else {
    console.warn(
      'Avertissement : GOOGLE_CLIENT_ID_WEB est absente. Le bouton Google restera masqué dans ce build.',
    );
  }
}

const content = `// Ce fichier est généré automatiquement par scripts/inject-env.js lors du build.
// Ne pas modifier directement ni committer dans Git.

export const environment = {
  production: true,
  apiUrl: 'https://rag-backend-tdi2.onrender.com',
  googleClientId: ${JSON.stringify(googleClientId)},
};
`;

try {
  fs.writeFileSync(generatedFile, content, 'utf-8');
  console.log('Environnement de build généré avec succès dans environment.generated.ts');
} catch (err) {
  console.error('Échec de la génération de environment.generated.ts :', err);
  process.exit(1);
}
