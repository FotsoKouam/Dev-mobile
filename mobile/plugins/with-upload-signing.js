// Plugin Expo : signe le build release avec la clé d'envoi Google Play quand elle est
// configurée dans ~/.gradle/gradle.properties (CAMPUSIA_UPLOAD_*). Sinon, rien ne change
// (le release reste signé comme le prévoit le modèle Expo, ce que la CI GitHub adapte).
//
// Le bloc est ajouté à la fin de app/build.gradle, en dehors de `android { ... }`, pour
// survivre à `expo prebuild --clean` sans toucher aux blocs que la CI réécrit.
// Aucun chemin ni mot de passe n'est écrit dans le projet.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// @campusia/upload-signing';

const BLOCK = `
${MARKER}
def campusiaUploadProps = ['CAMPUSIA_UPLOAD_STORE_FILE', 'CAMPUSIA_UPLOAD_STORE_PASSWORD',
                           'CAMPUSIA_UPLOAD_KEY_ALIAS', 'CAMPUSIA_UPLOAD_KEY_PASSWORD']
if (campusiaUploadProps.every { findProperty(it) }) {
    android.signingConfigs.create('upload') {
        storeFile file(findProperty('CAMPUSIA_UPLOAD_STORE_FILE'))
        storePassword findProperty('CAMPUSIA_UPLOAD_STORE_PASSWORD')
        keyAlias findProperty('CAMPUSIA_UPLOAD_KEY_ALIAS')
        keyPassword findProperty('CAMPUSIA_UPLOAD_KEY_PASSWORD')
    }
    android.buildTypes.getByName('release').signingConfig = android.signingConfigs.getByName('upload')
}
`;

module.exports = function withUploadSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy' && !cfg.modResults.contents.includes(MARKER)) {
      cfg.modResults.contents += BLOCK;
    }
    return cfg;
  });
};
