"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationMessages = void 0;
exports.isValidEmail = isValidEmail;
exports.isValidPhoneNumber = isValidPhoneNumber;
exports.isValidPassword = isValidPassword;
exports.isValidDate = isValidDate;
exports.isMinimumAge = isMinimumAge;
exports.requiresVicariatAndParoisse = requiresVicariatAndParoisse;
exports.validateParoisseInVicariat = validateParoisseInVicariat;
exports.isValidRole = isValidRole;
exports.isValidAmount = isValidAmount;
exports.isValidYear = isValidYear;
exports.isValidDateRange = isValidDateRange;
exports.isValidFileSize = isValidFileSize;
exports.isValidFileType = isValidFileType;
exports.isValidMatricule = isValidMatricule;
exports.isValidCotisationReference = isValidCotisationReference;
// src/utils/validators.ts
const client_1 = require("@prisma/client");
// Validation des emails
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}
// Validation des numéros de téléphone (format Bénin)
function isValidPhoneNumber(phone) {
    // Format: +229 XX XX XX XX ou XX XX XX XX
    const phoneRegex = /^(\+229\s?)?(\d{2}\s?\d{2}\s?\d{2}\s?\d{2})$/;
    return phoneRegex.test(phone);
}
// Validation des mots de passe
function isValidPassword(password) {
    // Au moins 6 caractères, une majuscule, une minuscule, un chiffre
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
    return passwordRegex.test(password);
}
// Validation des dates
function isValidDate(date) {
    const d = new Date(date);
    return d instanceof Date && !isNaN(d.getTime());
}
// Validation de l'âge minimum (pour les lecteurs)
function isMinimumAge(dateOfBirth, minimumAge = 10) {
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
function requiresVicariatAndParoisse(roles) {
    // Tous les rôles sauf SUPERADMIN et DIOCESAIN nécessitent un vicariat et une paroisse
    const rolesRequiringLocation = [client_1.Role.VICARIAL, client_1.Role.PAROISSIAL];
    return roles.some(role => rolesRequiringLocation.includes(role));
}
// Validation que la paroisse appartient au vicariat
async function validateParoisseInVicariat(vicariatId, paroisseId, prisma) {
    try {
        const paroisse = await prisma.paroisse.findUnique({
            where: { id: paroisseId },
        });
        if (!paroisse) {
            return false;
        }
        return paroisse.vicariatId === vicariatId;
    }
    catch (error) {
        return false;
    }
}
// Validation des rôles
function isValidRole(role) {
    return Object.values(client_1.Role).includes(role);
}
// Validation des montants
function isValidAmount(amount) {
    return amount > 0 && Number.isFinite(amount);
}
// Validation des années
function isValidYear(year) {
    const currentYear = new Date().getFullYear();
    return year >= 2000 && year <= currentYear;
}
// Validation des périodes de dates
function isValidDateRange(startDate, endDate) {
    return new Date(startDate) < new Date(endDate);
}
// Validation des fichiers uploadés
function isValidFileSize(size, maxSize) {
    return size > 0 && size <= maxSize;
}
function isValidFileType(mimetype, allowedTypes) {
    return allowedTypes.includes(mimetype);
}
// Validation des matricules
function isValidMatricule(matricule) {
    // Format: ABCDEF123456 (3 lettres majuscules + 3 lettres + 6 chiffres)
    const matriculeRegex = /^[A-Z]{3}[A-Z]{3}\d{6}$/;
    return matriculeRegex.test(matricule);
}
// Validation des références de cotisation
function isValidCotisationReference(reference) {
    // Format: COT20240312345
    const referenceRegex = /^COT\d{11}$/;
    return referenceRegex.test(reference);
}
// Messages d'erreur
exports.ValidationMessages = {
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
};
