export interface AssistanceProof {
  documentId: string;
  documentName: string;
  page?: number;
  excerpt?: string;
}

export interface AssistanceStep {
  title: string;
  instruction: string;
  warning?: string;
  proof?: AssistanceProof;
}

export interface AssistanceSheet {
  code: string;
  name: string;
  location?: string;
  description?: string;
  spaceName?: string;
  steps: AssistanceStep[];
  updatedAt: string;
}

export interface PhotoMarker {
  x: number;
  y: number;
}

export interface InterventionPhoto {
  id: string;
  stepIndex: number;
  uri: string;
  aspectRatio: number;
  markers: PhotoMarker[];
  note?: string;
  createdAt: string;
}

export interface Intervention {
  id: string;
  sheetCode: string;
  sheetName: string;
  stepTitles: string[];
  startedAt: string;
  finishedAt?: string;
}

export interface InterventionDetail extends Intervention {
  confirmedSteps: Record<number, string>;
  photos: InterventionPhoto[];
}

export interface InterventionSummary extends Intervention {
  confirmedCount: number;
  photoCount: number;
}
