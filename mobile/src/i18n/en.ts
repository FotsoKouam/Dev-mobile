import type { fr } from './fr';

// English UI strings. Must keep exactly the same keys as fr.ts (checked by TypeScript).
export const en: typeof fr = {
  // ── Splash ──────────────────────────────────────────────────────────────
  splashTitle: 'CampusIA',
  splashAppTagline: 'AI document assistant',
  splashHeading: 'Your documents,\nyour questions, our answers.',
  splashBody:
    "The AI that relies on your school's documents to give you reliable, verifiable answers.",
  splashButton: 'Get started',

  // ── Onboarding ──────────────────────────────────────────────────────────
  onboarding1Title: 'Ask your questions with confidence',
  onboarding1Desc: "The assistant relies only on the school's documents to answer your questions.",

  onboarding2Title: 'Sourced, verifiable answers',
  onboarding2Desc: 'Every answer comes with precise references: document, page and excerpt.',

  onboarding3Title: 'Even offline',
  onboarding3Desc: 'Access your already synced conversations and documents, even without a network.',

  onboarding4Title: 'One app for every profile',
  onboarding4Desc: 'Students, staff and technicians: a single app, with content suited to your needs.',

  nextButton: 'Next',

  // ── Login ────────────────────────────────────────────────────────────────
  loginAppTagline: 'AI document assistant',
  loginTitle: 'Ask your questions,\nget sourced answers',
  loginDemo: 'Demo mode (development)',
  loginDesc: 'Sign in to access your space\nand get started.',
  googleButton: 'Continue with Google',
  termsLink: 'Terms of use',
  legalLink: 'Legal notice',

  // ── Common ───────────────────────────────────────────────────────────────
  back: 'Back',
  cancel: 'Cancel',
  create: 'Create',
  close: 'Close',
  online: 'Online',
  offline: 'Offline',
  openMenu: 'Open menu',
  openProfile: 'Open settings',
  comingSoonTitle: 'Coming soon',
  comingSoonBody: 'This feature is coming soon.',

  // ── Tabs ─────────────────────────────────────────────────────────────────
  tabChat: 'Chat',
  tabConversations: 'Conversations',
  tabProfile: 'Profile',

  // ── Loading ──────────────────────────────────────────────────────────────
  loadingTitle: 'Loading…',
  loadingBody: 'Getting your space ready.',

  // ── Chat ─────────────────────────────────────────────────────────────────
  chatNewConversationTitle: 'New conversation',
  chatEmptyTitle: 'Ask your first question',
  chatEmptyBody: "The assistant will look for the answer in the selected space's documents.",
  chatInputPlaceholder: 'Ask your question…',
  chatSend: 'Send question',
  chatOfflineBanner: 'Offline — synced content available',
  chatPending: 'Waiting for connection…',
  chatSending: 'The assistant is writing its answer…',
  chatFailed: 'Not sent',
  chatRetry: 'Tap to retry',
  chatQuestionHint: 'The question must be between 3 and 500 characters.',
  referencesTitle: (n: number) => `References (${n})`,
  referenceOpenPassage: 'Open the passage in the document',
  referenceCitedPassage: 'Cited passage',
  referenceNoExcerpt: 'The text of this passage is not available.',
  referencesOpen: 'See references',
  referencePage: (p: number) => `p. ${p}`,

  // ── Conversations ────────────────────────────────────────────────────────
  conversationsTitle: 'My conversations',
  conversationsSearch: 'Search a conversation…',
  newConversation: 'New conversation',
  createFolder: 'Create a folder',
  foldersSection: 'Folders',
  recentSection: 'Most recent',
  lastWeekSection: 'Last week',
  olderSection: 'Older',
  folderCount: (n: number) => `${n} conversation${n > 1 ? 's' : ''}`,
  conversationsEmpty: 'No conversations yet.',
  conversationsNoResult: 'No conversation matches your search.',
  conversationMenu: (title: string) => `Options for conversation “${title}”`,
  moveToFolderTitle: 'Move to a folder',
  noFolder: 'No folder',
  moveOffline: 'A connection is required to move a conversation.',

  // ── Folder ───────────────────────────────────────────────────────────────
  folderNewConversation: 'New conversation in this folder',
  folderEmpty: 'No conversations in this folder.',
  folderNotFound: 'Folder not found.',
  folderCreateOffline: 'A connection is required to create a folder.',

  // ── Create a folder ──────────────────────────────────────────────────────
  folderNameLabel: 'Folder name',
  folderNamePlaceholder: 'E.g. Final exam revision 2025',
  folderDescriptionLabel: 'Description (optional)',
  folderDescriptionPlaceholder: 'E.g. Summary sheets and corrected past papers',
  folderColorLabel: 'Folder colour',
  folderNameRequired: 'The folder name is required.',
  folderPreviewName: 'New folder',
  folderColorA11y: (name: string) => `${name} colour`,
  folderColorNames: {
    navy: 'Navy',
    orange: 'Orange',
    green: 'Green',
    red: 'Red',
    light: 'Light blue',
  },

  // ── Drawer ───────────────────────────────────────────────────────────────
  drawerMyConversations: 'My conversations',
  drawerSettings: 'Settings',
  drawerHelp: 'Help',
  drawerClose: 'Close menu',

  // ── Documents ────────────────────────────────────────────────────────────
  tabDocuments: 'Documents',
  drawerDocuments: 'My documents',
  documentsTitle: 'Documents',
  documentsSearch: 'Search a document',
  documentsEmpty: 'No document available yet.',
  documentsNoResult: 'No document matches your search.',
  documentsStorage: 'Space used on this phone',
  documentsDownload: 'Download',
  documentsDownloading: 'Downloading',
  documentsDownloaded: 'Available offline',
  documentsUpdate: 'Update',
  documentsOutdated: 'New version available',
  documentsRemove: 'Remove from phone',
  documentsVersion: 'Version',
  documentsNeedsNetwork: 'A connection is required to download a document.',
  documentsNeedsDownload: 'Download this document to read it.',
  documentsOpenFailed: 'This document cannot be opened. Install a PDF reader app.',
  documentOpenLabel: (name: string) => `Open ${name}`,
  documentsDownloadFailed: 'The download failed. Please try again.',
  documentsDownloadIncomplete: 'The received file is incomplete. Please try again.',
  documentsRemovedNotice: 'Some documents are no longer accessible and were removed from this phone.',
  documentRowLabel: (name: string, state: string, size: string) => `${name}, ${state}, ${size}`,
  documentActionLabel: (action: string, name: string) => `${action}: ${name}`,
  searchTitle: 'Search',
  searchPlaceholder: 'Search in documents',
  searchHint: 'Type at least 3 characters then submit.',
  searchNoResult: 'No passage found.',
  searchOfflineNotice: 'Offline: search is limited to passages already viewed on this phone.',
  searchPassageMeta: (space: string, page: number | null) => (page != null ? `${space} · p. ${page}` : space),
  tabSearch: 'Search',
  savedAnswersTitle: 'Saved answers',
  savedAnswersEmpty: 'No saved answers. Tap the bookmark under an answer to keep it here.',
  savedAnswerOpen: (title: string) => `Open conversation ${title}`,
  drawerSaved: 'Saved answers',
  drawerSearch: 'Search',
  answerSave: 'Save answer',
  answerUnsave: 'Remove from saved answers',
  answerReport: 'Report as incorrect',
  answerReported: 'Answer reported',
  reportTitle: 'Why is this answer incorrect?',
  reportReasonWrong: 'The answer is wrong',
  reportReasonOutdated: 'Outdated information',
  reportReasonUnsupported: 'Not supported by the documents',
  reportReasonOther: 'Other problem',
  reportQueued: 'Report saved. It will be sent as soon as possible.',
  sizeBytes: 'B',
  sizeKilobytes: 'KB',
  sizeMegabytes: 'MB',

  // ── Settings ─────────────────────────────────────────────────────────────
  settingsTitle: 'Settings',
  settingsAppearance: 'Appearance',
  settingsAppearanceChoose: 'Choose appearance',
  appearanceNames: { light: 'Light', dark: 'Dark', system: 'System' },
  settingsLanguage: 'Language',
  settingsLanguageChoose: 'Choose language',
  languageNames: { fr: 'Français', en: 'English' },
  settingsHelp: 'Help & support',
  logout: 'Log out',

  // ── Help ─────────────────────────────────────────────────────────────────
  helpTitle: 'Help',
  helpGuide: 'Quick guide',
  helpFaq: 'FAQ',
  helpContact: 'Contact support',
  helpTerms: 'Terms of use',
  helpLegal: 'Legal notice',

  // ── Errors ───────────────────────────────────────────────────────────────
  error401: 'Invalid credentials. Please try again.',
  error403: 'Access denied. Your account is not authorised.',
  errorNetwork: 'Network problem. Check your connection.',
  errorServer: 'Server error. Please try again later.',
  sessionExpired: 'Your session has expired.',
  chatForbidden: 'Chat is reserved for user accounts.',
  chatUnavailable: 'The answer is temporarily unavailable.',
  conversationNotFound: 'Conversation not found.',
  errorConfig: 'The service is not configured. Contact support.',
  errorGoogleSignIn: 'Google sign-in failed. Please try again.',
};
