// src/types/auth.types.ts
import { Role } from '@prisma/client';

export interface JwtPayload {
  id: string;
  email: string;
  roles: Role[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: {
    id: string;
    nom: string;
    prenom: string;
    email: string;
    roles: Role[];
    vicariatId?: string;
    paroisseId?: string;
  };
  token: string;
}