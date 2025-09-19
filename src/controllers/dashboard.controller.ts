// src/controllers/dashboard.controller.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { calculateAge } from '../utils/helpers';

export class DashboardController {
  static async getSuperAdminDashboard(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    try {
      const [
        totalUsers,
        totalVicariats,
        totalParoisses,
        totalLecteurs,
        totalActivites,
        activitesEnCours,
        totalAssemblees,
        assembleesEnCours,
        usersByRole,
        recentUsers,
        recentActivities
      ] = await Promise.all([
        // Totaux
        request.server.prisma.user.count(),
        request.server.prisma.vicariat.count(),
        request.server.prisma.paroisse.count(),
        request.server.prisma.lecteur.count(),
        request.server.prisma.activite.count(),
        request.server.prisma.activite.count({ where: { statut: 'EN_COURS' } }),
        request.server.prisma.assembleeGenerale.count(),
        request.server.prisma.assembleeGenerale.count({ where: { statut: 'EN_COURS' } }),
        
        // Utilisateurs par rôle
        request.server.prisma.userRole.groupBy({
          by: ['role'],
          _count: true
        }),
        
        // Utilisateurs récents
        request.server.prisma.user.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: { userRoles: true }
        }),
        
        // Activités récentes
        request.server.prisma.activite.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            _count: {
              select: { participations: true }
            }
          }
        })
      ]);

      // Formater les utilisateurs récents
    interface UserRole {
      role: string;
    }

    interface RecentUser {
      id: string;
      nom: string;
      prenom: string;
      email: string;
      password?: string;
      createdAt: Date;
      updatedAt: Date;
      userRoles: UserRole[];
      [key: string]: any;
    }

    interface FormattedRecentUser extends Omit<RecentUser, 'password' | 'userRoles'> {
      roles: string[];
    }

    const formattedRecentUsers: FormattedRecentUser[] = recentUsers.map((user: RecentUser) => {
      const roles: string[] = user.userRoles.map((ur: UserRole) => ur.role);
      const { password, userRoles, ...userData } = user;
      return { ...userData, roles };
    });

    interface UserByRole {
      role: string;
      _count: number;
    }

    interface RecentActivity {
      id: string;
      // Add other fields as needed
      createdAt: Date;
      _count: {
        participations: number;
      };
      [key: string]: any;
    }

    interface SuperAdminDashboardStatistics {
      totalUsers: number;
      totalVicariats: number;
      totalParoisses: number;
      totalLecteurs: number;
      totalActivites: number;
      activitesEnCours: number;
      totalAssemblees: number;
      assembleesEnCours: number;
      usersByRole: { role: string; count: number }[];
    }

    interface SuperAdminDashboardData {
      statistics: SuperAdminDashboardStatistics;
      recentUsers: FormattedRecentUser[];
      recentActivities: RecentActivity[];
    }

    return reply.send({
      success: true,
      data: {
        statistics: {
        totalUsers,
        totalVicariats,
        totalParoisses,
        totalLecteurs,
        totalActivites,
        activitesEnCours,
        totalAssemblees,
        assembleesEnCours,
        usersByRole: usersByRole.map((item: UserByRole) => ({
          role: item.role,
          count: item._count
        }))
        },
        recentUsers: formattedRecentUsers,
        recentActivities
      }
    });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des données du dashboard'
      });
    }
  }

  static async getDiocesainDashboard(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    try {
      const [
        totalVicariats,
        totalParoisses,
        totalLecteurs,
        totalActivites,
        activitesEnCours,
        totalAssemblees,
        lecteursParGrade,
        lecteursParVicariat,
        activitesRecentes,
        cotisationsRecentes
      ] = await Promise.all([
        // Totaux
        request.server.prisma.vicariat.count(),
        request.server.prisma.paroisse.count(),
        request.server.prisma.lecteur.count(),
        request.server.prisma.activite.count(),
        request.server.prisma.activite.count({ where: { statut: 'EN_COURS' } }),
        request.server.prisma.assembleeGenerale.count(),
        
        // Lecteurs par grade
        request.server.prisma.lecteur.groupBy({
          by: ['gradeId'],
          _count: true
        }),
        
        // Lecteurs par vicariat
        request.server.prisma.lecteur.groupBy({
          by: ['vicariatId'],
          _count: true
        }),
        
        // Activités récentes
        request.server.prisma.activite.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            _count: {
              select: { participations: true }
            }
          }
        }),
        
        // Cotisations récentes
        request.server.prisma.cotisation.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: { vicariat: true }
        })
      ]);

      // Récupérer les noms des grades et vicariats
      const [grades, vicariats] = await Promise.all([
        request.server.prisma.grade.findMany(),
        request.server.prisma.vicariat.findMany()
      ]);

      const gradeMap = new Map(grades.map((g: { id: any; nom: any; }) => [g.id, g.nom]));
    interface Vicariat {
      id: string;
      nom: string;
      [key: string]: any;
    }
    const vicariatMap: Map<string, string> = new Map((vicariats as Vicariat[]).map((v: Vicariat) => [v.id, v.nom]));

    interface LecteurParGrade {
      gradeId: string;
      _count: number;
    }

    interface LecteurParVicariat {
      vicariatId: string;
      _count: number;
    }

    interface ActiviteRecente {
      id: string;
      createdAt: Date;
      _count: {
        participations: number;
      };
      [key: string]: any;
    }

    interface CotisationRecente {
      id: string;
      montant: number;
      createdAt: Date;
      vicariat: Vicariat;
      [key: string]: any;
    }

    interface DiocesainDashboardStatistics {
      totalVicariats: number;
      totalParoisses: number;
      totalLecteurs: number;
      totalActivites: number;
      activitesEnCours: number;
      totalAssemblees: number;
      lecteursParGrade: { grade: string; count: number }[];
      lecteursParVicariat: { vicariat: string; count: number }[];
    }

    interface DiocesainDashboardData {
      statistics: DiocesainDashboardStatistics;
      activitesRecentes: ActiviteRecente[];
      cotisationsRecentes: CotisationRecente[];
    }

    return reply.send({
      success: true,
      data: {
        statistics: {
        totalVicariats,
        totalParoisses,
        totalLecteurs,
        totalActivites,
        activitesEnCours,
        totalAssemblees,
        lecteursParGrade: (lecteursParGrade as LecteurParGrade[]).map(item => ({
          grade: gradeMap.get(item.gradeId) || 'Inconnu',
          count: item._count
        })),
        lecteursParVicariat: (lecteursParVicariat as LecteurParVicariat[]).map(item => ({
          vicariat: vicariatMap.get(item.vicariatId) || 'Inconnu',
          count: item._count
        }))
        },
        activitesRecentes: activitesRecentes as ActiviteRecente[],
        cotisationsRecentes: cotisationsRecentes as CotisationRecente[]
      }
    });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des données du dashboard'
      });
    }
  }

  static async getVicarialDashboard(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    try {
      if (!request.user.vicariatId) {
        return reply.code(400).send({
          success: false,
          error: 'Utilisateur non associé à un vicariat'
        });
      }

      const [
        totalParoisses,
        totalLecteurs,
        activitesEnCours,
        assembleesEnCours,
        lecteursParGrade,
        lecteursParParoisse,
        participationsEnCours,
        cotisations,
        rapportsSoumis
      ] = await Promise.all([
        // Total paroisses du vicariat
        request.server.prisma.paroisse.count({
          where: { vicariatId: request.user.vicariatId }
        }),
        
        // Total lecteurs du vicariat
        request.server.prisma.lecteur.count({
          where: { vicariatId: request.user.vicariatId }
        }),
        
        // Activités en cours
        request.server.prisma.activite.count({
          where: { statut: 'EN_COURS' }
        }),
        
        // Assemblées en cours
        request.server.prisma.assembleeGenerale.count({
          where: { statut: 'EN_COURS' }
        }),
        
        // Lecteurs par grade
        request.server.prisma.lecteur.groupBy({
          by: ['gradeId'],
          where: { vicariatId: request.user.vicariatId },
          _count: true
        }),
        
        // Lecteurs par paroisse
        request.server.prisma.lecteur.groupBy({
          by: ['paroisseId'],
          where: { vicariatId: request.user.vicariatId },
          _count: true
        }),
        
        // Participations en cours
        request.server.prisma.participation.count({
          where: {
            lecteur: { vicariatId: request.user.vicariatId },
            activite: { statut: 'EN_COURS' }
          }
        }),
        
        // Cotisations du vicariat
        request.server.prisma.cotisation.findMany({
          where: { vicariatId: request.user.vicariatId },
          orderBy: { createdAt: 'desc' },
          take: 5
        }),
        
        // Rapports soumis
        request.server.prisma.rapport.count({
          where: { vicariatId: request.user.vicariatId }
        })
      ]);

      // Récupérer les noms
      const [grades, paroisses] = await Promise.all([
        request.server.prisma.grade.findMany(),
        request.server.prisma.paroisse.findMany({
          where: { vicariatId: request.user.vicariatId }
        })
      ]);

      const gradeMap = new Map(grades.map((g: { id: any; nom: any; }) => [g.id, g.nom]));
      const paroisseMap = new Map(paroisses.map((p: { id: any; nom: any; }) => [p.id, p.nom]));

      // Calculer le montant total des cotisations
      const montantTotalCotisations = cotisations.reduce((sum: any, c: { montant: any; }) => sum + c.montant, 0);

      return reply.send({
        success: true,
        data: {
          statistics: {
            totalParoisses,
            totalLecteurs,
            activitesEnCours,
            assembleesEnCours,
            participationsEnCours,
            rapportsSoumis,
            montantTotalCotisations,
            nombreCotisations: cotisations.length,
            lecteursParGrade: lecteursParGrade.map((item: { gradeId: unknown; _count: any; }) => ({
              grade: gradeMap.get(item.gradeId) || 'Inconnu',
              count: item._count
            })),
            lecteursParParoisse: lecteursParParoisse.map((item: { paroisseId: unknown; _count: any; }) => ({
              paroisse: paroisseMap.get(item.paroisseId) || 'Inconnu',
              count: item._count
            }))
          },
          cotisationsRecentes: cotisations
        }
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des données du dashboard'
      });
    }
  }

  static async getParoissialDashboard(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    try {
      if (!request.user.paroisseId) {
        return reply.code(400).send({
          success: false,
          error: 'Utilisateur non associé à une paroisse'
        });
      }

      const [
        totalLecteurs,
        lecteursParGrade,
        lecteursParSexe,
        activitesEnCours,
        participationsEnCours,
        lecteursRecents,
        participationsRecentes
      ] = await Promise.all([
        // Total lecteurs de la paroisse
        request.server.prisma.lecteur.count({
          where: { paroisseId: request.user.paroisseId }
        }),
        
        // Lecteurs par grade
        request.server.prisma.lecteur.groupBy({
          by: ['gradeId'],
          where: { paroisseId: request.user.paroisseId },
          _count: true
        }),
        
        // Lecteurs par sexe
        request.server.prisma.lecteur.groupBy({
          by: ['sexe'],
          where: { paroisseId: request.user.paroisseId },
          _count: true
        }),
        
        // Activités en cours
        request.server.prisma.activite.count({
          where: { statut: 'EN_COURS' }
        }),
        
        // Participations de la paroisse aux activités en cours
        request.server.prisma.participation.count({
          where: {
            lecteur: { paroisseId: request.user.paroisseId },
            activite: { statut: 'EN_COURS' },
            statutPaiement: 'PAYE'
          }
        }),
        
        // Lecteurs récemment ajoutés
        request.server.prisma.lecteur.findMany({
          where: { paroisseId: request.user.paroisseId },
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: { grade: true }
        }),
        
        // Participations récentes
        request.server.prisma.participation.findMany({
          where: {
            lecteur: { paroisseId: request.user.paroisseId },
            statutPaiement: 'PAYE'
          },
          take: 5,
          orderBy: { datePaiement: 'desc' },
          include: {
            lecteur: {
              include: { grade: true }
            },
            activite: true
          }
        })
      ]);

      // Récupérer les noms des grades
      const grades = await request.server.prisma.grade.findMany();
      const gradeMap = new Map(grades.map((g: { id: any; nom: any; }) => [g.id, g.nom]));

      // Ajouter l'âge aux lecteurs récents
      const lecteursRecentsAvecAge = lecteursRecents.map((lecteur: { dateNaissance: Date; }) => ({
        ...lecteur,
        age: calculateAge(lecteur.dateNaissance)
      }));

      // Calculer la moyenne d'âge
      const allLecteurs = await request.server.prisma.lecteur.findMany({
        where: { paroisseId: request.user.paroisseId },
        select: { dateNaissance: true }
      });
      
      const moyenneAge = allLecteurs.reduce((sum: number, l: { dateNaissance: Date; }) => sum + calculateAge(l.dateNaissance), 0) / (allLecteurs.length || 1);

      return reply.send({
        success: true,
        data: {
          statistics: {
            totalLecteurs,
            activitesEnCours,
            participationsEnCours,
            moyenneAge: Math.round(moyenneAge),
            lecteursParGrade: lecteursParGrade.map((item: { gradeId: unknown; _count: any; }) => ({
              grade: gradeMap.get(item.gradeId) || 'Inconnu',
              count: item._count
            })),
            lecteursParSexe: lecteursParSexe.map((item: { sexe: any; _count: any; }) => ({
              sexe: item.sexe,
              count: item._count
            }))
          },
          lecteursRecents: lecteursRecentsAvecAge,
          participationsRecentes
        }
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des données du dashboard'
      });
    }
  }

  static async getDashboard(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    // Rediriger vers le dashboard approprié selon le rôle principal
    const userRoles = request.user.roles;
    
    if (userRoles.includes('SUPERADMIN')) {
      return DashboardController.getSuperAdminDashboard(request, reply);
    } else if (userRoles.includes('DIOCESAIN')) {
      return DashboardController.getDiocesainDashboard(request, reply);
    } else if (userRoles.includes('VICARIAL')) {
      return DashboardController.getVicarialDashboard(request, reply);
    } else if (userRoles.includes('PAROISSIAL')) {
      return DashboardController.getParoissialDashboard(request, reply);
    } else {
      return reply.code(403).send({
        success: false,
        error: 'Aucun rôle valide trouvé'
      });
    }
  }

  static async getNotifications(
    request: AuthenticatedRequest & { 
      Querystring: { 
        limit?: number;
        unreadOnly?: boolean;
      } 
    },
    reply: FastifyReply
  ) {
    try {
      const { limit = 10, unreadOnly = false } = request.query as { limit?: number; unreadOnly?: boolean };

      const where: any = { userId: request.user.id };
      if (unreadOnly) {
        where.isRead = false;
      }

      const notifications = await request.server.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit
      });

      const unreadCount = await request.server.prisma.notification.count({
        where: {
          userId: request.user.id,
          isRead: false
        }
      });

      return reply.send({
        success: true,
        data: {
          notifications,
          unreadCount
        }
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des notifications'
      });
    }
  }

  static async markNotificationAsRead(
    request: AuthenticatedRequest & { Params: { id: string } },
    reply: FastifyReply
  ) {
    try {
      const { id } = (request.params as { id: string });

      const notification = await request.server.prisma.notification.findFirst({
        where: {
          id,
          userId: request.user.id
        }
      });

      if (!notification) {
        return reply.code(404).send({
          success: false,
          error: 'Notification non trouvée'
        });
      }

      await request.server.prisma.notification.update({
        where: { id },
        data: { isRead: true }
      });

      return reply.send({
        success: true,
        message: 'Notification marquée comme lue'
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la mise à jour de la notification'
      });
    }
  }

  static async markAllNotificationsAsRead(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    try {
      await request.server.prisma.notification.updateMany({
        where: {
          userId: request.user.id,
          isRead: false
        },
        data: { isRead: true }
      });

      return reply.send({
        success: true,
        message: 'Toutes les notifications ont été marquées comme lues'
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la mise à jour des notifications'
      });
    }
  }
}