// src/types/lecteur.types.ts

export interface CreateLecteurInput {
  nom: string;
  prenom: string;
  dateNaissance: Date | string;
  sexe: 'MASCULIN' | 'FEMININ';
  anneeAdhesion: number;
  niveauScolaire: string;
  detailsScolaire?: string;
  contact: string;
  contactUrgence: string;
  adresse: string;
  mauxParticuliers?: string;
  photo?: string;
  gradeId: string;
  vicariatId: string;
  paroisseId: string;
  statut?: 'ACTIF' | 'INACTIF' | 'SUSPENDU';
}

export interface UpdateLecteurInput {
  nom?: string;
  prenom?: string;
  dateNaissance?: Date | string;
  sexe?: 'MASCULIN' | 'FEMININ';
  adresse?: string;
  photo?: string;
  gradeId?: string;
  vicariatId?: string;
  paroisseId?: string;
  statut?: 'ACTIF' | 'INACTIF' | 'SUSPENDU';
}

export interface LecteurQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  vicariatId?: string;
  paroisseId?: string;
  gradeId?: string;
}
