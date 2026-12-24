// French translations for mobile app UI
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
  loginDesc: 'Connecte-toi pour accéder à ton espace\net commencer.',
  googleButton: 'Continuer avec Google',
  termsLink: "Conditions d'utilisation",
  legalLink: 'Mentions légales',

  // ── Home placeholder ─────────────────────────────────────────────────────
  homeWelcome: 'Connecté en tant que',
  logoutButton: 'Se déconnecter',

  // ── Commun ───────────────────────────────────────────────────────────────
  back: 'Retour',
  cancel: 'Annuler',
  create: 'Créer',
  close: 'Fermer',
  online: 'En ligne',
  offline: 'Hors ligne',
  openMenu: 'Ouvrir le menu',
  openProfile: 'Ouvrir le profil',
  comingSoonTitle: 'Bientôt disponible',
  comingSoonBody: 'Cette fonctionnalité arrive prochainement.',

  // ── Onglets ──────────────────────────────────────────────────────────────
  tabChat: 'Chat',
  tabConversations: 'Conversations',
  tabDocuments: 'Documents',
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
  chatDismissBanner: 'Masquer le bandeau',
  chatPending: 'En attente de connexion…',
  chatSending: "L'assistant rédige sa réponse…",
  chatFailed: 'Non envoyé',
  chatQuestionHint: 'La question doit contenir entre 3 et 500 caractères.',
  referencesTitle: (n: number) => `Références (${n})`,
  referencesOpen: 'Voir les références',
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
  seeMoreFolders: 'Voir plus de dossiers',
  conversationsEmpty: 'Aucune conversation pour le moment.',
  conversationsNoResult: 'Aucune conversation ne correspond à la recherche.',

  // ── Créer un dossier ─────────────────────────────────────────────────────
  folderNameLabel: 'Nom du dossier',
  folderNamePlaceholder: 'Ex. Révisions Bac S 2025',
  folderDescriptionLabel: 'Description (optionnel)',
  folderDescriptionPlaceholder: 'Ex. Fiches de synthèse et annales corrigées',
  folderColorLabel: "Couleur de l'espace",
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
  drawerDocuments: 'Documents',
  drawerSettings: 'Paramètres',
  drawerHelp: 'Aide',
  drawerClose: 'Fermer le menu',

  // ── Documents ────────────────────────────────────────────────────────────
  documentsTitle: 'Documents',
  documentsSearch: 'Rechercher un document…',
  documentsEmpty: 'Aucun document trouvé.',

  // ── Paramètres ───────────────────────────────────────────────────────────
  settingsTitle: 'Paramètres',
  settingsAccount: 'Compte',
  settingsNotifications: 'Notifications',
  settingsAppearance: 'Apparence',
  settingsAppearanceValue: 'Système',
  settingsLanguage: 'Langue',
  settingsLanguageValue: 'Français',
  settingsStorage: 'Stockage',
  settingsHelp: 'Aide & support',
  logout: 'Déconnexion',

  // ── Profil ───────────────────────────────────────────────────────────────
  profileTitle: 'Mon profil',
  profileSpaces: 'Mes espaces',
  profileDownloads: 'Téléchargements',
  profilePreferences: 'Préférences',
  profileHelp: 'Aide',

  // ── Notifications ────────────────────────────────────────────────────────
  notificationsTitle: 'Notifications',
  notifNewAnswers: 'Nouvelles réponses',
  notifNewDocuments: 'Documents ajoutés',
  notifReminders: 'Rappels de révision',
  notifStudentLife: 'Vie étudiante',
  notifAdmin: 'Administratif',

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
