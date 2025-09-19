// src/utils/validators.ts
import { Role } from '@prisma/client';

// Validation des emails
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validation des numéros de téléphone (format Bénin)
export function isValidPhoneNumber(phone: string): boolean {
  // Format: +229 XX XX XX XX ou XX XX XX XX
  const phoneRegex = /^(\+229\s?)?(\d{2}\s?\d{2}\s?\d{2}\s?\d{2})$/;
  return phoneRegex.test(phone);
}

// Validation des mots de passe
export function isValidPassword(password: string): boolean {
  // Au moins 6 caractères, une majuscule, une minuscule, un chiffre
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
  return passwordRegex.test(password);
}

// Validation des dates
export function isValidDate(date: string | Date): boolean {
  const d = new Date(date);
  return d instanceof Date && !isNaN(d.getTime());
}

// Validation de l'âge minimum (pour les lecteurs)
export function isMinimumAge(dateOfBirth: Date, minimumAge: number = 10): boolean {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  const age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    return age - 1 >= minimumAge;
  }
  
  return age >= minimumAge;
}

// Validation des rôles qui nécessitent un vicariat et une paroisse
export function requiresVicariatAndParoisse(roles: string[]): boolean {
  // Tous les rôles sauf SUPERADMIN et DIOCESAIN nécessitent un vicariat et une paroisse
  const rolesRequiringLocation: Role[] = [Role.VICARIAL, Role.PAROISSIAL];
  return roles.some(role => rolesRequiringLocation.includes(role as Role));
}

// Validation que la paroisse appartient au vicariat
export async function validateParoisseInVicariat(
  vicariatId: string, 
  paroisseId: string, 
  prisma: any
): Promise<boolean> {
  try {
    const paroisse = await prisma.paroisse.findUnique({
      where: { id: paroisseId },
    });
    
    if (!paroisse) {
      return false;
    }
    
    return paroisse.vicariatId === vicariatId;
  } catch (error) {
    return false;
  }
}

// Validation des rôles
export function isValidRole(role: string): boolean {
  return Object.values(Role).includes(role as Role);
}

// Validation des montants
export function isValidAmount(amount: number): boolean {
  return amount > 0 && Number.isFinite(amount);
}

// Validation des années
export function isValidYear(year: number): boolean {
  const currentYear = new Date().getFullYear();
  return year >= 2000 && year <= currentYear;
}

// Validation des périodes de dates
export function isValidDateRange(startDate: Date, endDate: Date): boolean {
  return new Date(startDate) < new Date(endDate);
}

// Validation des fichiers uploadés
export function isValidFileSize(size: number, maxSize: number): boolean {
  return size > 0 && size <= maxSize;
}

export function isValidFileType(mimetype: string, allowedTypes: string[]): boolean {
  return allowedTypes.includes(mimetype);
}

// Validation des matricules
export function isValidMatricule(matricule: string): boolean {
  // Format: ABCDEF123456 (3 lettres majuscules + 3 lettres + 6 chiffres)
  const matriculeRegex = /^[A-Z]{3}[A-Z]{3}\d{6}$/;
  return matriculeRegex.test(matricule);
}

// Validation des références de cotisation
export function isValidCotisationReference(reference: string): boolean {
  // Format: COT20240312345
  const referenceRegex = /^COT\d{11}$/;
  return referenceRegex.test(reference);
}

// Messages d'erreur
export const ValidationMessages = {
  INVALID_EMAIL: 'Adresse email invalide',
  INVALID_PHONE: 'Numéro de téléphone invalide (format: +229 XX XX XX XX)',
  INVALID_PASSWORD: 'Le mot de passe doit contenir au moins 6 caractères, une majuscule, une minuscule et un chiffre',
  INVALID_DATE: 'Date invalide',
  INVALID_AGE: 'L\'âge minimum requis est de 10 ans',
  INVALID_ROLE: 'Rôle invalide',
  INVALID_AMOUNT: 'Montant invalide',
  INVALID_YEAR: 'Année invalide',
  INVALID_DATE_RANGE: 'La date de début doit être antérieure à la date de fin',
  INVALID_FILE_SIZE: 'Taille de fichier trop importante',
  INVALID_FILE_TYPE: 'Type de fichier non autorisé',
  INVALID_MATRICULE: 'Format de matricule invalide',
  INVALID_REFERENCE: 'Format de référence invalide'
} as const;