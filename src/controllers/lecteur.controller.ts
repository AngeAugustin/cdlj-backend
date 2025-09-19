// src/controllers/lecteur.controller.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { CreateLecteurInput, UpdateLecteurInput } from '../types/lecteur.types';
import { PaginationQuery } from '../types/global.types';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { generateLecteurMatricule, calculateAge, deleteFile } from '../utils/helpers';
import { UPLOAD_PATHS } from '../config/constants';
import path from 'path';

export class LecteurController {
  static async create(
    request: AuthenticatedRequest & { Body: CreateLecteurInput },
    reply: FastifyReply
  ) {
    try {
      const data = request.body as CreateLecteurInput;

      // Récupérer les informations du vicariat et de la paroisse
      const [vicariat, paroisse] = await Promise.all([
        request.server.prisma.vicariat.findUnique({
          where: { id: data.vicariatId }
        }),
        request.server.prisma.paroisse.findUnique({
          where: { id: data.paroisseId }
        })
      ]);

      if (!vicariat || !paroisse) {
        return reply.code(400).send({
          success: false,
          error: 'Vicariat ou paroisse introuvable'
        });
      }

      // Générer le matricule unique
      const matricule = generateLecteurMatricule(vicariat.abreviation, paroisse.nom);

      // Convertir la date de naissance en objet Date
      const dateNaissance = typeof data.dateNaissance === 'string' 
        ? new Date(data.dateNaissance) 
        : data.dateNaissance;

      // Créer le lecteur
      const lecteur = await request.server.prisma.lecteur.create({
        data: {
          matricule,
          nom: data.nom,
          prenom: data.prenom,
          dateNaissance,
          sexe: data.sexe,
          anneeAdhesion: data.anneeAdhesion,
          niveauScolaire: data.niveauScolaire,
          detailsScolaire: data.detailsScolaire,
          contact: data.contact,
          contactUrgence: data.contactUrgence,
          adresse: data.adresse,
          mauxParticuliers: data.mauxParticuliers,
          photo: typeof data.photo === 'string' && data.photo.trim() ? data.photo : null,
          gradeId: data.gradeId,
          vicariatId: data.vicariatId,
          paroisseId: data.paroisseId,
          //statut: data.statut || 'ACTIF'
        },
        include: {
          grade: true,
          vicariat: true,
          paroisse: true,
        }
      });

      // Créer une notification
      await request.server.prisma.notification.create({
        data: {
          userId: request.user.id,
          titre: 'Nouveau lecteur enregistré',
          message: `${lecteur.nom} ${lecteur.prenom} a été enregistré avec succès`,
          type: 'LECTEUR'
        }
      });

      return reply.code(201).send({
        success: true,
        data: lecteur
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la création du lecteur'
      });
    }
  }

  static async findAll(
    request: AuthenticatedRequest & { 
      Querystring: PaginationQuery & { 
        vicariatId?: string;
        paroisseId?: string;
        gradeId?: string;
      } 
    },
    reply: FastifyReply
  ) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search, 
        sortBy = 'createdAt', 
        sortOrder = 'desc',
        vicariatId,
        paroisseId,
        gradeId
      } = request.query as PaginationQuery & { vicariatId?: string; paroisseId?: string; gradeId?: string; };

      const skip = (page - 1) * limit;

      // Construire les conditions de recherche
      const where: any = {};

      // Filtrer selon le rôle de l'utilisateur
      if (request.user.roles.includes('PAROISSIAL')) {
        where.paroisseId = request.user.paroisseId;
      } else if (request.user.roles.includes('VICARIAL')) {
        where.vicariatId = request.user.vicariatId;
      }

      // Appliquer les filtres supplémentaires
      if (vicariatId) where.vicariatId = vicariatId;
      if (paroisseId) where.paroisseId = paroisseId;
      if (gradeId) where.gradeId = gradeId;

      if (search) {
        where.OR = [
          { nom: { contains: search } },
          { prenom: { contains: search } },
          { matricule: { contains: search } },
          { contact: { contains: search } }
        ];
      }

      // Récupérer les lecteurs
      const [lecteurs, total] = await Promise.all([
        request.server.prisma.lecteur.findMany({
          where,
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            grade: true,
            vicariat: true,
            paroisse: true,
            _count: {
              select: {
                participations: true,
                evaluationResults: true
              }
            }
          }
        }),
        request.server.prisma.lecteur.count({ where })
      ]);

      // Ajouter l'âge calculé
      const lecteursWithAge = lecteurs.map((lecteur: { dateNaissance: Date; }) => ({
        ...lecteur,
        age: calculateAge(lecteur.dateNaissance)
      }));

      return reply.send({
        success: true,
        data: {
          data: lecteursWithAge,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des lecteurs'
      });
    }
  }

  static async findOne(
    request: AuthenticatedRequest & { Params: { id: string } },
    reply: FastifyReply
  ) {
    try {
      const { id } = (request.params as { id: string });

      const lecteur = await request.server.prisma.lecteur.findUnique({
        where: { id },
        include: {
          grade: true,
          vicariat: true,
          paroisse: true,
          participations: {
            include: {
              activite: true
            },
            orderBy: { createdAt: 'desc' }
          },
          evaluationResults: {
            include: {
              evaluation: {
                include: {
                  grade: true,
                  activite: true
                }
              }
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!lecteur) {
        return reply.code(404).send({
          success: false,
          error: 'Lecteur non trouvé'
        });
      }

      // Vérifier l'accès selon le rôle
      if (request.user.roles.includes('PAROISSIAL') && 
          lecteur.paroisseId !== request.user.paroisseId) {
        return reply.code(403).send({
          success: false,
          error: 'Accès refusé'
        });
      }

      if (request.user.roles.includes('VICARIAL') && 
          lecteur.vicariatId !== request.user.vicariatId) {
        return reply.code(403).send({
          success: false,
          error: 'Accès refusé'
        });
      }

      const lecteurWithAge = {
        ...lecteur,
        age: calculateAge(lecteur.dateNaissance)
      };

      return reply.send({
        success: true,
        data: lecteurWithAge
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération du lecteur'
      });
    }
  }

  static async update(
    request: AuthenticatedRequest & { 
      Params: { id: string }; 
      Body: Partial<CreateLecteurInput> 
    },
    reply: FastifyReply
  ) {
    try {
      const { id } = request.params as { id: string };
      const updateData = request.body as Partial<CreateLecteurInput>;

      // Vérifier que le lecteur existe
      const existingLecteur = await request.server.prisma.lecteur.findUnique({
        where: { id }
      });

      if (!existingLecteur) {
        return reply.code(404).send({
          success: false,
          error: 'Lecteur non trouvé'
        });
      }

      // Vérifier l'accès
      if (request.user.roles.includes('PAROISSIAL') && 
          existingLecteur.paroisseId !== request.user.paroisseId) {
        return reply.code(403).send({
          success: false,
          error: 'Accès refusé'
        });
      }

      // Si une nouvelle photo est uploadée, supprimer l'ancienne
      if (updateData.photo && existingLecteur.photo) {
        const oldPhotoPath = path.join(process.cwd(), UPLOAD_PATHS.AVATARS, existingLecteur.photo);
        await deleteFile(oldPhotoPath);
      }

      // Mettre à jour le lecteur
      const updatedLecteur = await request.server.prisma.lecteur.update({
        where: { id },
        data: updateData,
        include: {
          grade: true,
          vicariat: true,
          paroisse: true
        }
      });

      return reply.send({
        success: true,
        data: updatedLecteur
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la mise à jour du lecteur'
      });
    }
  }

  static async delete(
    request: AuthenticatedRequest & { Params: { id: string } },
    reply: FastifyReply
  ) {
    try {
      const { id } = request.params as { id: string };

      const lecteur = await request.server.prisma.lecteur.findUnique({
        where: { id }
      });

      if (!lecteur) {
        return reply.code(404).send({
          success: false,
          error: 'Lecteur non trouvé'
        });
      }

      // Vérifier l'accès
      if (request.user.roles.includes('PAROISSIAL') && 
          lecteur.paroisseId !== request.user.paroisseId) {
        return reply.code(403).send({
          success: false,
          error: 'Accès refusé'
        });
      }

      // Supprimer la photo si elle existe
      if (lecteur.photo) {
        const photoPath = path.join(process.cwd(), UPLOAD_PATHS.AVATARS, lecteur.photo);
        await deleteFile(photoPath);
      }

      // Supprimer le lecteur
      await request.server.prisma.lecteur.delete({
        where: { id }
      });

      return reply.send({
        success: true,
        message: 'Lecteur supprimé avec succès'
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la suppression du lecteur'
      });
    }
  }

  static async getByParoisse(
    request: AuthenticatedRequest & { Params: { paroisseId: string } },
    reply: FastifyReply
  ) {
    try {
      const { paroisseId } = request.params as { paroisseId: string };

      // Vérifier l'accès à la paroisse
      if (request.user.roles.includes('PAROISSIAL') && 
          request.user.paroisseId !== paroisseId) {
        return reply.code(403).send({
          success: false,
          error: 'Accès refusé'
        });
      }

      const lecteurs = await request.server.prisma.lecteur.findMany({
        where: { paroisseId },
        include: {
          grade: true,
          _count: {
            select: {
              participations: true
            }
          }
        },
        orderBy: { nom: 'asc' }
      });

      const lecteursWithAge = lecteurs.map((lecteur: { dateNaissance: Date; }) => ({
        ...lecteur,
        age: calculateAge(lecteur.dateNaissance)
      }));

      return reply.send({
        success: true,
        data: lecteursWithAge
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des lecteurs'
      });
    }
  }
}