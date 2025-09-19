"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateLecteurMatricule = generateLecteurMatricule;
exports.generateCotisationReference = generateCotisationReference;
exports.ensureDirectoryExists = ensureDirectoryExists;
exports.generateUniqueFileName = generateUniqueFileName;
exports.saveUploadedFile = saveUploadedFile;
exports.deleteFile = deleteFile;
exports.formatDateFr = formatDateFr;
exports.calculateAge = calculateAge;
exports.paginate = paginate;
exports.isPastDate = isPastDate;
exports.isFutureDate = isFutureDate;
exports.sanitizeSearchString = sanitizeSearchString;
exports.getInitials = getInitials;
// @ts-nocheck
// src/utils/helpers.ts
const fs_1 = require("fs");
const fs_2 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
// Générer un identifiant unique pour un lecteur
function generateLecteurMatricule(vicariatAbreviation, paroisseNom) {
    // Extraire 3 lettres aléatoires du nom de la paroisse
    const cleanedParoisseName = paroisseNom.replace(/[^a-zA-Z]/g, '').toUpperCase();
    const letters = cleanedParoisseName.split('');
    let randomLetters = '';
    if (letters.length >= 3) {
        // Mélanger et prendre les 3 premières
        const shuffled = letters.sort(() => 0.5 - Math.random());
        randomLetters = shuffled.slice(0, 3).join('');
    }
    else {
        // Si moins de 3 lettres, répéter
        randomLetters = letters.join('').padEnd(3, letters[0] || 'X');
    }
    // Générer 6 chiffres aléatoires
    const randomNumbers = Math.floor(100000 + Math.random() * 900000);
    return `${vicariatAbreviation}${randomLetters}${randomNumbers}`;
}
// Générer une référence de cotisation
function generateCotisationReference() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(1000 + Math.random() * 9000);
    return `COT${year}${month}${random}`;
}
// Créer un dossier s'il n'existe pas
async function ensureDirectoryExists(dirPath) {
    try {
        await fs_1.promises.access(dirPath);
    }
    catch {
        await fs_1.promises.mkdir(dirPath, { recursive: true });
    }
}
// Générer un nom de fichier unique
function generateUniqueFileName(originalName) {
    const ext = path_1.default.extname(originalName);
    const name = path_1.default.basename(originalName, ext);
    const timestamp = Date.now();
    const random = crypto_1.default.randomBytes(4).toString('hex');
    return `${name}_${timestamp}_${random}${ext}`;
}
// Sauvegarder un fichier uploadé
async function saveUploadedFile(file, filename, uploadPath) {
    await ensureDirectoryExists(uploadPath);
    const uniqueFileName = generateUniqueFileName(filename);
    const filePath = path_1.default.join(uploadPath, uniqueFileName);
    const writeStream = fs_2.default.createWriteStream(filePath);
    return new Promise((resolve, reject) => {
        file.pipe(writeStream)
            .on('finish', () => resolve(uniqueFileName))
            .on('error', reject);
    });
}
// Supprimer un fichier
async function deleteFile(filePath) {
    try {
        await fs_1.promises.unlink(filePath);
    }
    catch (error) {
        console.error(`Erreur lors de la suppression du fichier ${filePath}:`, error);
    }
}
// Formater une date en français
function formatDateFr(date) {
    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    }).format(date);
}
// Calculer l'âge à partir de la date de naissance
function calculateAge(dateOfBirth) {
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
function paginate(data, page = 1, limit = 10) {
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
function isPastDate(date) {
    return new Date(date) < new Date();
}
// Vérifier si une date est dans le futur
function isFutureDate(date) {
    return new Date(date) > new Date();
}
// Nettoyer une chaîne pour la recherche
function sanitizeSearchString(str) {
    return str.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '');
}
// Extraire les initiales d'un nom
function getInitials(nom, prenom) {
    const nomInitial = nom.charAt(0).toUpperCase();
    const prenomInitial = prenom.charAt(0).toUpperCase();
    return `${nomInitial}${prenomInitial}`;
}
