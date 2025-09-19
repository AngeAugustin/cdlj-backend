// src/controllers/cotisation.controller.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { PaginationQuery } from '../types/global.types';
import { generateCotisationReference } from '../utils/helpers';

interface CreateCotisationInput {
  montant: number;
  moisDebut: Date;
  moisFin: Date;
}

export class CotisationController {
  static async create(
    request: AuthenticatedRequest & { body: CreateCotisationInput },
    reply: FastifyReply
  ) {
    try {
      const { montant, moisDebut, moisFin } = request.body;

      // Vérifier que l'utilisateur est VICARIAL
      if (!request.user.vicariatId) {
        return reply.code(400).send({
          success: false,
          error: 'Vous devez être associé à un vicariat pour payer une cotisation'
        });
      }

      // Vérifier les dates
      if (new Date(moisDebut) >= new Date(moisFin)) {
        return reply.code(400).send({
          success: false,
          error: 'La date de début doit être antérieure à la date de fin'
        });
      }

      // Vérifier qu'il n'y a pas de chevauchement avec une cotisation existante
      const existingCotisation = await request.server.prisma.cotisation.findFirst({
        where: {
          vicariatId: request.user.vicariatId,
          OR: [
            {
              AND: [
                { moisDebut: { lte: new Date(moisDebut) } },
                { moisFin: { gte: new Date(moisDebut) } }
              ]
            },
            {
              AND: [
                { moisDebut: { lte: new Date(moisFin) } },
                { moisFin: { gte: new Date(moisFin) } }
              ]
            },
            {
              AND: [
                { moisDebut: { gte: new Date(moisDebut) } },
                { moisFin: { lte: new Date(moisFin) } }
              ]
            }
          ]
        }
      });

      if (existingCotisation) {
        return reply.code(400).send({
          success: false,
          error: 'Une cotisation existe déjà pour cette période'
        });
      }

      // Générer une référence unique
      const reference = generateCotisationReference();

      // Créer la cotisation
      const cotisation = await request.server.prisma.cotisation.create({
        data: {
          vicariatId: request.user.vicariatId,
          montant,
          moisDebut: new Date(moisDebut),
          moisFin: new Date(moisFin),
          reference
        },
        include: {
          vicariat: true
        }
      });

      // Créer une notification
      await request.server.prisma.notification.create({
        data: {
          userId: request.user.id,
          titre: 'Cotisation enregistrée',
          message: `Cotisation ${reference} de ${montant} FCFA enregistrée avec succès`,
          type: 'COTISATION'
        }
      });

      return reply.code(201).send({
        success: true,
        data: cotisation
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la création de la cotisation'
      });
    }
  }

  static async findAll(
    request: AuthenticatedRequest & { 
      Querystring: PaginationQuery & { vicariatId?: string } 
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
        vicariatId
      } = request.Querystring;

      const skip = (page - 1) * limit;

      // Construire les conditions de recherche
      const where: any = {};
      
      if (search) {
        where.reference = { contains: search };
      }

      // Filtrer par vicariat si spécifié
      if (vicariatId && (request.user.roles.includes('DIOCESAIN') || request.user.roles.includes('SUPERADMIN'))) {
        where.vicariatId = vicariatId;
      } else if (request.user.roles.includes('VICARIAL')) {
        where.vicariatId = request.user.vicariatId;
      }

      // Récupérer les cotisations
      const [cotisations, total] = await Promise.all([
        request.server.prisma.cotisation.findMany({
          where,
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            vicariat: true
          }
        }),
        request.server.prisma.cotisation.count({ where })
      ]);

      return reply.send({
        success: true,
        data: {
          data: cotisations,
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
        error: 'Erreur lors de la récupération des cotisations'
      });
    }
  }

  static async findOne(
    request: AuthenticatedRequest & { Params: { id: string } },
    reply: FastifyReply
  ) {
    try {
      const { id } = request.Params;

      const cotisation = await request.server.prisma.cotisation.findUnique({
        where: { id },
        include: {
          vicariat: true
        }
      });

      if (!cotisation) {
        return reply.code(404).send({
          success: false,
          error: 'Cotisation non trouvée'
        });
      }

      // Vérifier l'accès
      if (request.user.roles.includes('VICARIAL') && 
          cotisation.vicariatId !== request.user.vicariatId) {
        return reply.code(403).send({
          success: false,
          error: 'Accès refusé'
        });
      }

      return reply.send({
        success: true,
        data: cotisation
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération de la cotisation'
      });
    }
  }

  static async getStatistics(
    request: AuthenticatedRequest & { 
      Querystring: { 
        year?: number;
        vicariatId?: string;
      } 
    },
    reply: FastifyReply
  ) {
    try {
      const { year, vicariatId } = request.Querystring;
      const currentYear = year || new Date().getFullYear();

      // Construire les conditions
      const where: any = {
        AND: [
          { moisDebut: { gte: new Date(`${currentYear}-01-01`) } },
          { moisFin: { lte: new Date(`${currentYear}-12-31`) } }
        ]
      };

      // Filtrer par vicariat
      if (vicariatId && (request.user.roles.includes('DIOCESAIN') || request.user.roles.includes('SUPERADMIN'))) {
        where.vicariatId = vicariatId;
      } else if (request.user.roles.includes('VICARIAL')) {
        where.vicariatId = request.user.vicariatId;
      }

      // Statistiques globales
      const cotisations = await request.server.prisma.cotisation.findMany({
        where,
        include: {
          vicariat: true
        }
      });

      // Calculer les statistiques
      interface CotisationStats {
        totalMontant: number;
        nombreCotisations: number;
        cotisationsParMois: CotisationParMois[];
      }

      interface CotisationParMois {
        mois: number;
        nombreCotisations: number;
        montantTotal: number;
      }

      const totalMontant: number = cotisations.reduce((sum: number, c: { montant: number }) => sum + c.montant, 0);
      const nombreCotisations = cotisations.length;

      // Statistiques par mois
      const cotisationsParMois = Array.from({ length: 12 }, (_, i) => {
        const mois = i + 1;
        interface CotisationWithDates {
          moisDebut: Date;
          moisFin: Date;
          montant: number;
        }

        const cotisationsMois: CotisationWithDates[] = cotisations.filter((c: CotisationWithDates) => {
          const debutMois: number = new Date(c.moisDebut).getMonth() + 1;
          const finMois: number = new Date(c.moisFin).getMonth() + 1;
          return debutMois <= mois && finMois >= mois;
        });

              return {
                mois,
                nombreCotisations: cotisationsMois.length,
                montantTotal: cotisationsMois.reduce((sum, c) => sum + c.montant, 0)
              };
            });
      
            const stats: CotisationStats = {
              totalMontant,
              nombreCotisations,
              cotisationsParMois
            };
      
            return reply.send({
              success: true,
              data: stats
            });
          } catch (error) {
            request.log.error(error);
            return reply.code(500).send({
              success: false,
              error: 'Erreur lors de la récupération des statistiques'
            });
          }
        }
      }