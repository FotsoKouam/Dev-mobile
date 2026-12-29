/** Document accessible à l'utilisateur (GET /api/me/documents). */
export interface UserDocument {
  id: string;
  name: string;
  fileType: string;
  spaceId: string;
  spaceName: string;
  versionId: string;
  versionNumber: number;
  mimeType: string;
  sizeBytes: number;
  checksumSha256: string;
  updatedAt: string;
}

/** Entrée de la liste légère (GET /api/me/documents/manifest). */
export interface ManifestItem {
  id: string;
  versionId: string;
  versionNumber: number;
  sizeBytes: number;
  checksumSha256: string;
}

/** Document dont le fichier est enregistré sur le téléphone. */
export interface DownloadedDocument extends UserDocument {
  localPath: string;
  downloadedAt: string;
}

/** Document de la liste locale : état du fichier sur le téléphone. */
export interface CachedDocument extends UserDocument {
  /** Le fichier est enregistré sur le téléphone. */
  downloaded: boolean;
  /** Une version plus récente existe sur le serveur que celle enregistrée. */
  outdated: boolean;
  localPath?: string;
}
