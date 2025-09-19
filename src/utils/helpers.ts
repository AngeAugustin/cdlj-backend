// @ts-nocheck
// src/utils/helpers.ts
import { promises as fsPromises } from 'fs';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Générer un identifiant unique pour un lecteur
export function generateLecteurMatricule(
  vicariatAbreviation: string,
  paroisseNom: string
): string {
  // Extraire 3 lettres aléatoires du nom de la paroisse
  const cleanedParoisseName = paroisseNom.replace(/[^a-zA-Z]/g, '').toUpperCase();
  const letters = cleanedParoisseName.split('');
  
  let randomLetters = '';
  if (letters.length >= 3) {
    // Mélanger et prendre les 3 premières
    const shuffled = letters.sort(() => 0.5 - Math.random());
    randomLetters = shuffled.slice(0, 3).join('');
  } else {
    // Si moins de 3 lettres, répéter
    randomLetters = letters.join('').padEnd(3, letters[0] || 'X');
  }

  // Générer 6 chiffres aléatoires
  const randomNumbers = Math.floor(100000 + Math.random() * 900000);

  return `${vicariatAbreviation}${randomLetters}${randomNumbers}`;
}

// Générer une référence de cotisation
export function generateCotisationReference(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(1000 + Math.random() * 9000);
  
  return `COT${year}${month}${random}`;
}

// Créer un dossier s'il n'existe pas
export async function ensureDirectoryExists(dirPath: string): Promise<void> {
  try {
    await fsPromises.access(dirPath);
  } catch {
    await fsPromises.mkdir(dirPath, { recursive: true });
  }
}

// Générer un nom de fichier unique
export function generateUniqueFileName(originalName: string): string {
  const ext = path.extname(originalName);
  const name = path.basename(originalName, ext);
  const timestamp = Date.now();
  const random = crypto.randomBytes(4).toString('hex');
  
  return `${name}_${timestamp}_${random}${ext}`;
}

// Sauvegarder un fichier uploadé
export async function saveUploadedFile(
  file: NodeJS.ReadableStream,
  filename: string,
  uploadPath: string
): Promise<string> {
  await ensureDirectoryExists(uploadPath);
  
  const uniqueFileName = generateUniqueFileName(filename);
  const filePath = path.join(uploadPath, uniqueFileName);
  
  const writeStream = fs.createWriteStream(filePath);
  
  return new Promise((resolve, reject) => {
    file.pipe(writeStream)
      .on('finish', () => resolve(uniqueFileName))
      .on('error', reject);
  });
}

// Supprimer un fichier
export async function deleteFile(filePath: string): Promise<void> {
  try {
    await fsPromises.unlink(filePath);
  } catch (error) {
    console.error(`Erreur lors de la suppression du fichier ${filePath}:`, error);
  }
}

// Formater une date en français
export function formatDateFr(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

// Calculer l'âge à partir de la date de naissance
export function calculateAge(dateOfBirth: Date): number {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
}

// Paginer les résultats
export function paginate<T>(
  data: T[],
  page: number = 1,
  limit: number = 10
): {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const start = (page - 1) * limit;
  const end = start + limit;
  
  return {
    data: data.slice(start, end),
    total: data.length,
    page,
    limit,
    totalPages: Math.ceil(data.length / limit),
  };
}

// Vérifier si une date est passée
export function isPastDate(date: Date): boolean {
  return new Date(date) < new Date();
}

// Vérifier si une date est dans le futur
export function isFutureDate(date: Date): boolean {
  return new Date(date) > new Date();
}

// Nettoyer une chaîne pour la recherche
export function sanitizeSearchString(str: string): string {
  return str.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '');
}

// Extraire les initiales d'un nom
export function getInitials(nom: string, prenom: string): string {
  const nomInitial = nom.charAt(0).toUpperCase();
  const prenomInitial = prenom.charAt(0).toUpperCase();
  return `${nomInitial}${prenomInitial}`;
}