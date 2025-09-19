"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleFileUpload = handleFileUpload;
exports.handleMultipleFilesUpload = handleMultipleFilesUpload;
exports.cleanupFile = cleanupFile;
const constants_1 = require("../config/constants");
const helpers_1 = require("../utils/helpers");
const path_1 = __importDefault(require("path"));
function handleFileUpload(options = {}) {
    return async function (request, reply) {
        try {
            const { maxFileSize = constants_1.FILE_SIZE_LIMITS.AVATAR, allowedTypes = constants_1.ALLOWED_FILE_TYPES.IMAGES, uploadPath = constants_1.UPLOAD_PATHS.AVATARS, fieldName = 'file' } = options;
            request.log.info('Upload middleware - START:', {
                url: request.url,
                method: request.method,
                headers: request.headers
            });
            // Vérifier si c'est bien du multipart/form-data
            if (!request.isMultipart()) {
                request.log.info('Upload middleware - Not multipart, skipping');
                return;
            }
            request.log.info('Upload middleware - Is multipart, processing...');
            const formData = {};
            let uploadedFile = null;
            let partsCount = 0;
            try {
                // Traiter toutes les parties du formulaire multipart
                for await (const part of request.parts()) {
                    partsCount++;
                    request.log.info(`Upload middleware - Processing part ${partsCount}:`, {
                        type: part.type,
                        fieldname: part.fieldname,
                        filename: part.type === 'file' ? part.filename : undefined,
                        mimetype: part.type === 'file' ? part.mimetype : undefined
                    });
                    if (part.type === 'file') {
                        // C'est un fichier
                        if (part.fieldname === fieldName) {
                            uploadedFile = part;
                            request.log.info(`Upload middleware - File found for field: ${fieldName}`);
                        }
                        else {
                            request.log.info(`Upload middleware - File ignored, field: ${part.fieldname}, expected: ${fieldName}`);
                            // Consume the file stream to avoid hanging
                            part.file.resume();
                        }
                    }
                    else {
                        // C'est un champ de formulaire
                        const value = part.value;
                        formData[part.fieldname] = value;
                        request.log.info(`Upload middleware - Field added:`, {
                            fieldname: part.fieldname,
                            value: value
                        });
                    }
                }
            }
            catch (partsError) {
                request.log.error('Upload middleware - Error processing parts:', partsError);
                throw partsError;
            }
            request.log.info('Upload middleware - Parts processed:', {
                partsCount,
                formData,
                hasUploadedFile: !!uploadedFile
            });
            // Ajouter les données du formulaire au body
            request.body = formData;
            // Si un fichier a été uploadé, le traiter
            if (uploadedFile) {
                request.log.info('Upload middleware - Processing uploaded file:', {
                    filename: uploadedFile.filename,
                    mimetype: uploadedFile.mimetype,
                    fieldname: uploadedFile.fieldname
                });
                // Vérifier le type de fichier
                if (!allowedTypes.includes(uploadedFile.mimetype)) {
                    request.log.error('Upload middleware - Invalid file type:', {
                        received: uploadedFile.mimetype,
                        allowed: allowedTypes
                    });
                    return reply.code(400).send({
                        success: false,
                        error: 'Type de fichier non autorisé',
                        message: `Types autorisés: ${allowedTypes.join(', ')}`
                    });
                }
                // Vérifier la taille du fichier
                const chunks = [];
                let totalSize = 0;
                request.log.info('Upload middleware - Reading file chunks...');
                for await (const chunk of uploadedFile.file) {
                    totalSize += chunk.length;
                    if (totalSize > maxFileSize) {
                        request.log.error('Upload middleware - File too large:', {
                            currentSize: totalSize,
                            maxSize: maxFileSize
                        });
                        return reply.code(400).send({
                            success: false,
                            error: 'Fichier trop volumineux',
                            message: `Taille maximale: ${maxFileSize / (1024 * 1024)}MB`
                        });
                    }
                    chunks.push(chunk);
                }
                request.log.info('Upload middleware - File chunks read:', {
                    totalChunks: chunks.length,
                    totalSize
                });
                // Sauvegarder le fichier
                const buffer = Buffer.concat(chunks);
                const uploadDir = path_1.default.join(process.cwd(), uploadPath);
                request.log.info('Upload middleware - Saving file to:', {
                    uploadDir,
                    filename: uploadedFile.filename,
                    bufferSize: buffer.length
                });
                try {
                    const filename = await (0, helpers_1.saveUploadedFile)(require('stream').Readable.from(buffer), uploadedFile.filename, uploadDir);
                    request.log.info('Upload middleware - File saved successfully:', {
                        originalFilename: uploadedFile.filename,
                        savedFilename: filename,
                        path: path_1.default.join(uploadDir, filename)
                    });
                    // Ajouter le nom du fichier au body
                    formData[fieldName] = filename;
                    formData[`${fieldName}Path`] = path_1.default.join(uploadPath, filename);
                    request.body = formData;
                    request.log.info('Upload middleware - Final form data with file:', formData);
                }
                catch (saveError) {
                    request.log.error('Upload middleware - Error saving file:', saveError);
                    return reply.code(500).send({
                        success: false,
                        error: 'Erreur lors de la sauvegarde du fichier'
                    });
                }
            }
            else {
                request.log.info('Upload middleware - No file uploaded, form data only:', formData);
            }
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de l\'upload du fichier'
            });
        }
    };
}
// Middleware pour gérer plusieurs fichiers
function handleMultipleFilesUpload(fields) {
    return async function (request, reply) {
        const uploadedFiles = {};
        const fields = {};
        try {
            const parts = request.parts();
            for await (const part of parts) {
                if (part.type === 'file') {
                    const fieldConfig = fields.find((f) => f.name === part.fieldname);
                    if (!fieldConfig)
                        continue;
                    const options = fieldConfig.options || {};
                    const { maxFileSize = constants_1.FILE_SIZE_LIMITS.AVATAR, allowedTypes = constants_1.ALLOWED_FILE_TYPES.IMAGES, uploadPath = constants_1.UPLOAD_PATHS.AVATARS, } = options;
                    // Vérifier le type de fichier
                    if (!allowedTypes.includes(part.mimetype)) {
                        return reply.code(400).send({
                            success: false,
                            error: `Type de fichier non autorisé pour ${part.fieldname}`,
                            message: `Types autorisés: ${allowedTypes.join(', ')}`
                        });
                    }
                    // Lire et vérifier la taille
                    const chunks = [];
                    let totalSize = 0;
                    for await (const chunk of part.file) {
                        totalSize += chunk.length;
                        if (totalSize > maxFileSize) {
                            return reply.code(400).send({
                                success: false,
                                error: `Fichier trop volumineux pour ${part.fieldname}`,
                                message: `Taille maximale: ${maxFileSize / (1024 * 1024)}MB`
                            });
                        }
                        chunks.push(chunk);
                    }
                    // Sauvegarder le fichier
                    const buffer = Buffer.concat(chunks);
                    const uploadDir = path_1.default.join(process.cwd(), uploadPath);
                    const filename = await (0, helpers_1.saveUploadedFile)(require('stream').Readable.from(buffer), part.filename, uploadDir);
                    uploadedFiles[part.fieldname] = filename;
                }
                else {
                    // C'est un champ normal
                    fields[part.fieldname] = part.value;
                }
            }
            // Ajouter les fichiers et champs à la requête
            request.body = {
                ...fields,
                ...uploadedFiles
            };
        }
        catch (error) {
            request.log.error(error);
            // Supprimer les fichiers déjà uploadés en cas d'erreur
            for (const filename of Object.values(uploadedFiles)) {
                await (0, helpers_1.deleteFile)(path_1.default.join(process.cwd(), filename));
            }
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de l\'upload des fichiers'
            });
        }
    };
}
// Middleware pour supprimer un fichier après utilisation
async function cleanupFile(filePath) {
    try {
        await (0, helpers_1.deleteFile)(filePath);
    }
    catch (error) {
        console.error('Erreur lors de la suppression du fichier:', error);
    }
}
