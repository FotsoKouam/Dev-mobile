// Textes français de l'application (référence : en.ts doit avoir exactement les mêmes clés).
export const fr = {
  // ── Splash ──────────────────────────────────────────────────────────────
  splashTitle: 'CampusIA',
  splashAppTagline: 'Assistant documentaire IA',
  splashHeading: 'Vos documents,\nvos questions, nos réponses.',
  splashBody:
    "L'IA qui s'appuie sur les documents de votre établissement pour vous fournir des réponses fiables et vérifiables.",
  splashButton: 'Commencer',

  // ── Onboarding ──────────────────────────────────────────────────────────
  onboarding1Title: 'Posez vos questions en toute confiance',
  onboarding1Desc:
    "L'assistant s'appuie uniquement sur les documents de l'école pour répondre à vos questions.",

  onboarding2Title: 'Des réponses sourcées et vérifiables',
  onboarding2Desc:
    'Chaque réponse est accompagnée de références précises : document, page et extrait.',

  onboarding3Title: 'Même hors ligne',
  onboarding3Desc:
    'Accédez à vos conversations et documents déjà synchronisés, même sans réseau.',

  onboarding4Title: 'Une application pour tous les profils',
  onboarding4Desc:
    'Étudiants, personnels et techniciens : une seule application, des contenus adaptés à vos besoins.',

  nextButton: 'Suivant',

  // ── Login ────────────────────────────────────────────────────────────────
  loginAppTagline: 'Assistant documentaire IA',
  loginTitle: 'Pose tes questions,\nobtiens des réponses sourcées',
  loginDemo: 'Mode démo (développement)',
  loginDesc: 'Connecte-toi pour accéder à ton espace\net commencer.',
  googleButton: 'Continuer avec Google',
  termsLink: "Conditions d'utilisation",
  legalLink: 'Mentions légales',

  // ── Commun ───────────────────────────────────────────────────────────────
  back: 'Retour',
  cancel: 'Annuler',
  create: 'Créer',
  close: 'Fermer',
  online: 'En ligne',
  offline: 'Hors ligne',
  openMenu: 'Ouvrir le menu',
  openProfile: 'Ouvrir les paramètres',
  comingSoonTitle: 'Bientôt disponible',
  comingSoonBody: 'Cette fonctionnalité arrive prochainement.',

  // ── Onglets ──────────────────────────────────────────────────────────────
  tabChat: 'Chat',
  tabConversations: 'Conversations',
  tabProfile: 'Profil',

  // ── Chargement ───────────────────────────────────────────────────────────
  loadingTitle: 'Chargement…',
  loadingBody: 'On prépare votre espace.',

  // ── Chat ─────────────────────────────────────────────────────────────────
  chatNewConversationTitle: 'Nouvelle conversation',
  chatEmptyTitle: 'Pose ta première question',
  chatEmptyBody: "L'assistant va chercher la réponse dans les documents de l'espace sélectionné.",
  chatInputPlaceholder: 'Pose ta question…',
  chatSend: 'Envoyer la question',
  chatOfflineBanner: 'Hors ligne — contenu synchronisé disponible',
  chatPending: 'En attente de connexion…',
  chatSending: "L'assistant rédige sa réponse…",
  chatFailed: 'Non envoyé',
  chatRetry: 'Toucher pour réessayer',
  chatQuestionHint: 'La question doit contenir entre 3 et 500 caractères.',
  referencesTitle: (n: number) => `Références (${n})`,
  referencesOpen: 'Voir les références',
  referenceOpenPassage: 'Ouvrir le passage dans le document',
  referenceCitedPassage: 'Passage cité',
  referenceNoExcerpt: "Le texte de ce passage n'est pas disponible.",
  referencePage: (p: number) => `p. ${p}`,

  // ── Conversations ────────────────────────────────────────────────────────
  conversationsTitle: 'Mes conversations',
  conversationsSearch: 'Rechercher une conversation…',
  newConversation: 'Nouvelle conversation',
  createFolder: 'Créer un dossier',
  foldersSection: 'Dossiers',
  recentSection: 'Plus récent',
  lastWeekSection: 'Semaine dernière',
  olderSection: 'Plus ancien',
  folderCount: (n: number) => `${n} conversation${n > 1 ? 's' : ''}`,
  conversationsEmpty: 'Aucune conversation pour le moment.',
  conversationsNoResult: 'Aucune conversation ne correspond à la recherche.',
  conversationMenu: (title: string) => `Options de la conversation « ${title} »`,
  moveToFolderTitle: 'Déplacer vers un dossier',
  noFolder: 'Sans dossier',
  ok: 'OK',
  deleteAction: 'Supprimer',
  deleteConversation: 'Supprimer la conversation',
  deleteConversationTitle: 'Supprimer cette conversation ?',
  deleteConversationBody: 'Elle disparaîtra de votre liste. Cette action est définitive.',
  deleteOffline: 'Connexion requise pour supprimer une conversation.',
  removeDocumentTitle: 'Supprimer ce document du téléphone ?',
  removeDocumentBody: (name: string) => `« ${name} » ne sera plus disponible hors ligne. Vous pourrez le télécharger de nouveau.`,
  documentUnavailableTitle: 'Document indisponible',
  documentUnavailableBody: 'Vous devez télécharger ce document, avec une connexion, pour le consulter hors ligne.',
  reportCancelled: 'Signalement annulé.',
  moveOffline: 'Connexion requise pour déplacer une conversation.',

  // ── Dossier ──────────────────────────────────────────────────────────────
  folderNewConversation: 'Nouvelle conversation dans ce dossier',
  folderEmpty: 'Aucune conversation dans ce dossier.',
  folderNotFound: 'Dossier introuvable.',
  folderCreateOffline: 'Connexion requise pour créer un dossier.',

  // ── Créer un dossier ─────────────────────────────────────────────────────
  folderNameLabel: 'Nom du dossier',
  folderNamePlaceholder: 'Ex. Révisions Bac S 2025',
  folderDescriptionLabel: 'Description (optionnel)',
  folderDescriptionPlaceholder: 'Ex. Fiches de synthèse et annales corrigées',
  folderColorLabel: 'Couleur du dossier',
  folderNameRequired: 'Le nom du dossier est obligatoire.',
  folderPreviewName: 'Nouveau dossier',
  folderColorA11y: (name: string) => `Couleur ${name}`,
  folderColorNames: {
    navy: 'bleu marine',
    orange: 'orange',
    green: 'vert',
    red: 'rouge',
    light: 'bleu clair',
  },

  // ── Tiroir ───────────────────────────────────────────────────────────────
  drawerMyConversations: 'Mes conversations',
  drawerSettings: 'Paramètres',
  drawerHelp: 'Aide',
  drawerClose: 'Fermer le menu',

  // ── Documents ────────────────────────────────────────────────────────────
  tabDocuments: 'Documents',
  drawerDocuments: 'Mes documents',
  documentsTitle: 'Documents',
  documentsSearch: 'Rechercher un document',
  documentsEmpty: 'Aucun document disponible pour le moment.',
  documentsNoResult: 'Aucun document ne correspond à votre recherche.',
  documentsStorage: 'Espace occupé sur ce téléphone',
  documentsDownload: 'Télécharger',
  documentsDownloading: 'Téléchargement en cours',
  documentsDownloaded: 'Disponible hors ligne',
  documentsUpdate: 'Mettre à jour',
  documentsOutdated: 'Nouvelle version disponible',
  documentsRemove: 'Supprimer du téléphone',
  documentsVersion: 'Version',
  documentsNeedsNetwork: 'Connexion requise pour télécharger un document.',
  documentsOpenFailed: "Impossible d'ouvrir ce document. Installez une application de lecture PDF.",
  documentOpenLabel: (name: string) => `Consulter ${name}`,
  documentsDownloadFailed: 'Le téléchargement a échoué. Réessayez.',
  documentsDownloadIncomplete: 'Le fichier reçu est incomplet. Réessayez.',
  documentsRemovedNotice: 'Certains documents ne sont plus accessibles et ont été retirés de ce téléphone.',
  documentRowLabel: (name: string, state: string, size: string) => `${name}, ${state}, ${size}`,
  documentActionLabel: (action: string, name: string) => `${action} : ${name}`,
  searchTitle: 'Recherche',
  searchPlaceholder: 'Rechercher dans les documents',
  searchHint: 'Saisissez au moins 3 caractères puis validez.',
  searchNoResult: 'Aucun passage trouvé.',
  searchOfflineNotice: 'Hors ligne : recherche limitée aux passages déjà consultés sur ce téléphone.',
  searchPassageMeta: (space: string, page: number | null) => (page != null ? `${space} · p. ${page}` : space),
  tabSearch: 'Recherche',
  savedAnswersTitle: 'Réponses enregistrées',
  savedAnswersEmpty: 'Aucune réponse enregistrée. Touchez le repère sous une réponse pour la garder ici.',
  savedAnswerOpen: (title: string) => `Ouvrir la conversation ${title}`,
  drawerSaved: 'Réponses enregistrées',
  drawerSearch: 'Recherche',
  answerSave: 'Enregistrer la réponse',
  answerUnsave: 'Retirer des réponses enregistrées',
  answerReport: 'Signaler comme incorrecte',
  answerReportCancel: 'Annuler le signalement',
  answerReported: 'Réponse signalée',
  reportTitle: 'Pourquoi cette réponse est-elle incorrecte ?',
  reportReasonWrong: 'La réponse est fausse',
  reportReasonOutdated: 'Information périmée',
  reportReasonUnsupported: 'Non appuyée par les documents',
  reportReasonOther: 'Autre problème',
  reportQueued: 'Signalement enregistré. Il sera envoyé dès que possible.',
  sizeBytes: 'o',
  sizeKilobytes: 'Ko',
  sizeMegabytes: 'Mo',

  // ── Paramètres ───────────────────────────────────────────────────────────
  settingsTitle: 'Paramètres',
  settingsAppearance: 'Apparence',
  settingsAppearanceChoose: "Choisir l'apparence",
  appearanceNames: { light: 'Clair', dark: 'Sombre', system: 'Système' },
  settingsLanguage: 'Langue',
  settingsLanguageChoose: 'Choisir la langue',
  languageNames: { fr: 'Français', en: 'English' },
  settingsNotifications: 'Notifications',
  settingsHelp: 'Aide & support',
  logout: 'Déconnexion',

  // ── Notifications ────────────────────────────────────────────────────────
  notificationsTitle: 'Notifications',
  notificationsAnswers: 'Réponses de l’assistant',
  notificationsDocuments: 'Nouveaux documents',
  notificationsReminders: 'Rappels',

  // ── Aide ─────────────────────────────────────────────────────────────────
  helpTitle: 'Aide',
  helpGuide: 'Guide rapide',
  helpFaq: 'FAQ',
  helpContact: 'Contacter le support',
  helpTerms: "Conditions d'utilisation",
  helpLegal: 'Mentions légales',

  // ── Errors ───────────────────────────────────────────────────────────────
  error401: 'Identifiants invalides. Veuillez réessayer.',
  error403: "Accès refusé. Votre compte n'est pas autorisé.",
  errorNetwork: 'Problème réseau. Vérifiez votre connexion.',
  errorServer: 'Erreur serveur. Veuillez réessayer plus tard.',
  sessionExpired: 'Votre session a expiré.',
  chatForbidden: 'Le chat est réservé aux comptes utilisateurs.',
  chatUnavailable: 'La réponse est temporairement indisponible.',
  conversationNotFound: 'Conversation introuvable.',
  errorConfig: "Le service n'est pas configuré. Contactez le support.",
  errorGoogleSignIn: 'La connexion avec Google a échoué. Veuillez réessayer.',
};
