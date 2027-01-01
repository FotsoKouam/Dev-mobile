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

export interface ManifestItem {
  id: string;
  versionId: string;
  versionNumber: number;
  sizeBytes: number;
  checksumSha256: string;
}

export interface DownloadedDocument extends UserDocument {
  localPath: string;
  downloadedAt: string;
}

export interface CachedDocument extends UserDocument {
  downloaded: boolean;
  outdated: boolean;
  localPath?: string;
}

export interface SearchPassage {
  chunkId: string;
  documentId: string;
  documentName: string;
  spaceId: string;
  spaceName: string;
  page: number | null;
  content: string;
}
