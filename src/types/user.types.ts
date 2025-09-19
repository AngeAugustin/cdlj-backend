// src/types/user.types.ts

export interface CreateUserInput {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  telephone?: string;
  roles: string[];
  vicariatId: string;
  paroisseId: string;
  statut?: 'ACTIF' | 'INACTIF' | 'SUSPENDU';
}

export interface UpdateUserInput {
  nom?: string;
  prenom?: string;
  email?: string;
  password?: string;
  telephone?: string;
  roles?: string[];
  vicariatId?: string;
  paroisseId?: string;
  statut?: 'ACTIF' | 'INACTIF' | 'SUSPENDU';
}

export interface UserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  vicariatId?: string;
  paroisseId?: string;
  role?: string;
}
