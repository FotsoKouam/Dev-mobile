import { Logger } from '@nestjs/common';
import { SearchResultItemDto } from '../search/dto/search-response.dto.js';
import { NO_INFO_FALLBACK } from './prompt-builder.js';

export interface CitationItem {
  marker: number;
  chunkId: string;
  documentId: string;
  documentName: string;
  spaceName: string;
  pageNumber: number;
  versionNumber?: number;
  location: string;
  excerpt: string;
}

export interface ValidatedAnswer {
  answer: string;
  citations: CitationItem[];
}
import { passageLocation } from './passage-location.js';

const logger = new Logger('CitationValidator');
const EXCERPT_MAX_LENGTH = 500;

/**
 * Valide et filtre les citations de la réponse générée.
 *
 * Fonction pure :
 * 1. Extrait tous les marqueurs [n] présents dans le texte.
 * 2. Vérifie que n correspond à un passage réel (1 <= n <= passages.length).
 * 3. Supprime les marqueurs inventés (n invalide ou hors borne) du texte et logge l'anomalie.
 * 4. Si la réponse ne contient aucune citation valide ou si elle est vide/équivalente au fallback,
 *    la remplace par la réponse fixe "Je ne trouve pas cette information...".
 */
export function validateCitations(
  rawAnswer: string,
  passages: SearchResultItemDto[],
): ValidatedAnswer {
  if (!rawAnswer || passages.length === 0) {
    return {
      answer: NO_INFO_FALLBACK,
      citations: [],
    };
  }

  const trimmed = rawAnswer.trim();

  // Si le modèle a déjà répondu le message de repli
  if (trimmed === NO_INFO_FALLBACK) {
    return {
      answer: NO_INFO_FALLBACK,
      citations: [],
    };
  }

  // Expression régulière pour trouver tous les [n]
  const citationRegex = /\[(\d+)\]/g;
  const validIndices = new Set<number>();

  // Remplacer les marqueurs inventés et collecter les valides
  const cleanedAnswer = trimmed.replace(citationRegex, (fullMatch, numStr) => {
    const markerNum = Number.parseInt(numStr, 10);
    if (markerNum >= 1 && markerNum <= passages.length) {
      validIndices.add(markerNum);
      return fullMatch;
    }
    logger.warn(`Citation invalide détectée et supprimée : [${markerNum}] (passages disponibles : 1 à ${passages.length})`);
    return '';
  }).replace(/\s{2,}/g, ' ').trim();

  // Si aucune citation valide n'est présente
  if (validIndices.size === 0) {
    return {
      answer: NO_INFO_FALLBACK,
      citations: [],
    };
  }

  // Ordonner les citations par numéro de marqueur croissant
  const sortedMarkers = Array.from(validIndices).sort((a, b) => a - b);
  const citations: CitationItem[] = sortedMarkers.map((marker) => {
    const p = passages[marker - 1];
    return {
      marker,
      chunkId: p.chunkId,
      documentId: p.documentId,
      documentName: p.documentName,
      spaceName: p.spaceName,
      pageNumber: p.pageNumber,
      versionNumber: p.versionNumber,
      location: passageLocation(p.content, p.spaceName),
      excerpt: p.content.slice(0, EXCERPT_MAX_LENGTH),
    };
  });

  return {
    answer: cleanedAnswer,
    citations,
  };
}
