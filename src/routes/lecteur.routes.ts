// @ts-nocheck
// src/routes/lecteur.routes.ts
import { FastifyPluginAsync } from 'fastify';
import { LecteurController } from '../controllers/lecteur.controller';
import { requireAuth, requirePermission, requireParoisseAccess } from '../middlewares/auth.middleware';
import { handleFileUpload } from '../middlewares/upload.middleware';
import { PERMISSIONS, UPLOAD_PATHS, FILE_SIZE_LIMITS, ALLOWED_FILE_TYPES } from '../config/constants';

const lecteurRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
  // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
  fastify.addHook('onRequest', requireAuth as any);

  // Créer un lecteur
  fastify.post('/', {
    preHandler: [
      requirePermission(PERMISSIONS.CREATE_LECTEUR),
      handleFileUpload({
        fieldName: 'photo',
        maxFileSize: FILE_SIZE_LIMITS.AVATAR,
        allowedTypes: ALLOWED_FILE_TYPES.IMAGES,
        uploadPath: UPLOAD_PATHS.AVATARS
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
          gradeId: { type: 'string' },
          vicariatId: { type: 'string' },
          paroisseId: { type: 'string' },
          statut: { type: 'string', enum: ['ACTIF', 'INACTIF', 'SUSPENDU'], nullable: true }
        }
      }
    }
  }, LecteurController.create);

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
  }, LecteurController.findAll);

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
  }, LecteurController.findOne);

  // Mettre à jour un lecteur
  fastify.put('/:id', {
    preHandler: [
      requirePermission(PERMISSIONS.UPDATE_LECTEUR),
      handleFileUpload({
        fieldName: 'photo',
        maxFileSize: FILE_SIZE_LIMITS.AVATAR,
        allowedTypes: ALLOWED_FILE_TYPES.IMAGES,
        uploadPath: UPLOAD_PATHS.AVATARS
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
  }, LecteurController.update);

  // Supprimer un lecteur
  fastify.delete('/:id', {
    preHandler: [requirePermission(PERMISSIONS.DELETE_LECTEUR)],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, LecteurController.delete);

  // Obtenir les lecteurs d'une paroisse
  fastify.get('/paroisse/:paroisseId', {
    preHandler: [requireParoisseAccess()],
    schema: {
      params: {
        type: 'object',
        properties: {
          paroisseId: { type: 'string' }
        }
      }
    }
  }, LecteurController.getByParoisse);
};

export default lecteurRoutes;