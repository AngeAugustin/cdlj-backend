"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const lecteur_controller_1 = require("../controllers/lecteur.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const constants_1 = require("../config/constants");
const lecteurRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
    // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Créer un lecteur
    fastify.post('/', {
        preHandler: [
            (0, auth_middleware_1.requirePermission)(constants_1.PERMISSIONS.CREATE_LECTEUR),
            (0, upload_middleware_1.handleFileUpload)({
                fieldName: 'photo',
                maxFileSize: constants_1.FILE_SIZE_LIMITS.AVATAR,
                allowedTypes: constants_1.ALLOWED_FILE_TYPES.IMAGES,
                uploadPath: constants_1.UPLOAD_PATHS.AVATARS
            })
        ],
        schema: {
            body: {
                type: 'object',
                required: ['nom', 'prenom', 'dateNaissance', 'sexe', 'anneeAdhesion',
                    'niveauScolaire', 'contact', 'contactUrgence', 'adresse',
                    'gradeId', 'vicariatId', 'paroisseId'],
                properties: {
                    nom: { type: 'string' },
                    prenom: { type: 'string' },
                    dateNaissance: { type: 'string', format: 'date' },
                    sexe: { type: 'string', enum: ['MASCULIN', 'FEMININ'] },
                    anneeAdhesion: { type: 'integer', minimum: 2000 },
                    niveauScolaire: { type: 'string' },
                    detailsScolaire: { type: 'string', nullable: true },
                    contact: { type: 'string' },
                    contactUrgence: { type: 'string' },
                    adresse: { type: 'string' },
                    mauxParticuliers: { type: 'string', nullable: true },
                    email: { type: 'string', nullable: true },
                    telephone: { type: 'string', nullable: true },
                    gradeId: { type: 'string' },
                    vicariatId: { type: 'string' },
                    paroisseId: { type: 'string' },
                    statut: { type: 'string', enum: ['ACTIF', 'INACTIF', 'SUSPENDU'], nullable: true }
                }
            }
        }
    }, lecteur_controller_1.LecteurController.create);
    // Lister les lecteurs
    fastify.get('/', {
        schema: {
            querystring: {
                type: 'object',
                properties: {
                    page: { type: 'integer', minimum: 1 },
                    limit: { type: 'integer', minimum: 1, maximum: 100 },
                    search: { type: 'string' },
                    sortBy: { type: 'string' },
                    sortOrder: { type: 'string', enum: ['asc', 'desc'] },
                    vicariatId: { type: 'string' },
                    paroisseId: { type: 'string' },
                    gradeId: { type: 'string' }
                }
            }
        }
    }, lecteur_controller_1.LecteurController.findAll);
    // Obtenir un lecteur
    fastify.get('/:id', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, lecteur_controller_1.LecteurController.findOne);
    // Mettre à jour un lecteur
    fastify.put('/:id', {
        preHandler: [
            (0, auth_middleware_1.requirePermission)(constants_1.PERMISSIONS.UPDATE_LECTEUR),
            (0, upload_middleware_1.handleFileUpload)({
                fieldName: 'photo',
                maxFileSize: constants_1.FILE_SIZE_LIMITS.AVATAR,
                allowedTypes: constants_1.ALLOWED_FILE_TYPES.IMAGES,
                uploadPath: constants_1.UPLOAD_PATHS.AVATARS
            })
        ],
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, lecteur_controller_1.LecteurController.update);
    // Supprimer un lecteur
    fastify.delete('/:id', {
        preHandler: [(0, auth_middleware_1.requirePermission)(constants_1.PERMISSIONS.DELETE_LECTEUR)],
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, lecteur_controller_1.LecteurController.delete);
    // Obtenir les lecteurs d'une paroisse
    fastify.get('/paroisse/:paroisseId', {
        preHandler: [(0, auth_middleware_1.requireParoisseAccess)()],
        schema: {
            params: {
                type: 'object',
                properties: {
                    paroisseId: { type: 'string' }
                }
            }
        }
    }, lecteur_controller_1.LecteurController.getByParoisse);
};
exports.default = lecteurRoutes;
