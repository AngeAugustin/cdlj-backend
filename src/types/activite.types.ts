// src/types/activite.types.ts

export interface CreateActiviteInput {
  nom: string;
  lieu: string;
  dateDebut: Date | string;
  dateFin: Date | string;
  montant: number;
  delaiPaiement: Date | string;
  image?: string;
  statut?: 'EN_COURS' | 'TERMINE';
}

export interface UpdateActiviteInput {
  nom?: string;
  lieu?: string;
  dateDebut?: Date | string;
  dateFin?: Date | string;
  montant?: number;
  delaiPaiement?: Date | string;
  image?: string;
  statut?: 'EN_COURS' | 'TERMINE';
}

export interface ParticipationInput {
  activiteId: string;
  lecteurIds: string[];
}

export interface ActiviteQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  statut?: 'EN_COURS' | 'TERMINE';
}
