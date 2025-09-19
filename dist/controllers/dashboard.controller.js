"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardController = void 0;
const helpers_1 = require("../utils/helpers");
class DashboardController {
    static async getSuperAdminDashboard(request, reply) {
        try {
            const [totalUsers, totalVicariats, totalParoisses, totalLecteurs, totalActivites, activitesEnCours, totalAssemblees, assembleesEnCours, usersByRole, recentUsers, recentActivities] = await Promise.all([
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
            const formattedRecentUsers = recentUsers.map((user) => {
                const roles = user.userRoles.map((ur) => ur.role);
                const { password, userRoles, ...userData } = user;
                return { ...userData, roles };
            });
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
                        usersByRole: usersByRole.map((item) => ({
                            role: item.role,
                            count: item._count
                        }))
                    },
                    recentUsers: formattedRecentUsers,
                    recentActivities
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des données du dashboard'
            });
        }
    }
    static async getDiocesainDashboard(request, reply) {
        try {
            const [totalVicariats, totalParoisses, totalLecteurs, totalActivites, activitesEnCours, totalAssemblees, lecteursParGrade, lecteursParVicariat, activitesRecentes, cotisationsRecentes] = await Promise.all([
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
            const gradeMap = new Map(grades.map((g) => [g.id, g.nom]));
            const vicariatMap = new Map(vicariats.map((v) => [v.id, v.nom]));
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
                        lecteursParGrade: lecteursParGrade.map(item => ({
                            grade: gradeMap.get(item.gradeId) || 'Inconnu',
                            count: item._count
                        })),
                        lecteursParVicariat: lecteursParVicariat.map(item => ({
                            vicariat: vicariatMap.get(item.vicariatId) || 'Inconnu',
                            count: item._count
                        }))
                    },
                    activitesRecentes: activitesRecentes,
                    cotisationsRecentes: cotisationsRecentes
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des données du dashboard'
            });
        }
    }
    static async getVicarialDashboard(request, reply) {
        try {
            if (!request.user.vicariatId) {
                return reply.code(400).send({
                    success: false,
                    error: 'Utilisateur non associé à un vicariat'
                });
            }
            const [totalParoisses, totalLecteurs, activitesEnCours, assembleesEnCours, lecteursParGrade, lecteursParParoisse, participationsEnCours, cotisations, rapportsSoumis] = await Promise.all([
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
            const gradeMap = new Map(grades.map((g) => [g.id, g.nom]));
            const paroisseMap = new Map(paroisses.map((p) => [p.id, p.nom]));
            // Calculer le montant total des cotisations
            const montantTotalCotisations = cotisations.reduce((sum, c) => sum + c.montant, 0);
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
                        lecteursParGrade: lecteursParGrade.map((item) => ({
                            grade: gradeMap.get(item.gradeId) || 'Inconnu',
                            count: item._count
                        })),
                        lecteursParParoisse: lecteursParParoisse.map((item) => ({
                            paroisse: paroisseMap.get(item.paroisseId) || 'Inconnu',
                            count: item._count
                        }))
                    },
                    cotisationsRecentes: cotisations
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des données du dashboard'
            });
        }
    }
    static async getParoissialDashboard(request, reply) {
        try {
            if (!request.user.paroisseId) {
                return reply.code(400).send({
                    success: false,
                    error: 'Utilisateur non associé à une paroisse'
                });
            }
            const [totalLecteurs, lecteursParGrade, lecteursParSexe, activitesEnCours, participationsEnCours, lecteursRecents, participationsRecentes] = await Promise.all([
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
            const gradeMap = new Map(grades.map((g) => [g.id, g.nom]));
            // Ajouter l'âge aux lecteurs récents
            const lecteursRecentsAvecAge = lecteursRecents.map((lecteur) => ({
                ...lecteur,
                age: (0, helpers_1.calculateAge)(lecteur.dateNaissance)
            }));
            // Calculer la moyenne d'âge
            const allLecteurs = await request.server.prisma.lecteur.findMany({
                where: { paroisseId: request.user.paroisseId },
                select: { dateNaissance: true }
            });
            const moyenneAge = allLecteurs.reduce((sum, l) => sum + (0, helpers_1.calculateAge)(l.dateNaissance), 0) / (allLecteurs.length || 1);
            return reply.send({
                success: true,
                data: {
                    statistics: {
                        totalLecteurs,
                        activitesEnCours,
                        participationsEnCours,
                        moyenneAge: Math.round(moyenneAge),
                        lecteursParGrade: lecteursParGrade.map((item) => ({
                            grade: gradeMap.get(item.gradeId) || 'Inconnu',
                            count: item._count
                        })),
                        lecteursParSexe: lecteursParSexe.map((item) => ({
                            sexe: item.sexe,
                            count: item._count
                        }))
                    },
                    lecteursRecents: lecteursRecentsAvecAge,
                    participationsRecentes
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des données du dashboard'
            });
        }
    }
    static async getDashboard(request, reply) {
        // Rediriger vers le dashboard approprié selon le rôle principal
        const userRoles = request.user.roles;
        if (userRoles.includes('SUPERADMIN')) {
            return DashboardController.getSuperAdminDashboard(request, reply);
        }
        else if (userRoles.includes('DIOCESAIN')) {
            return DashboardController.getDiocesainDashboard(request, reply);
        }
        else if (userRoles.includes('VICARIAL')) {
            return DashboardController.getVicarialDashboard(request, reply);
        }
        else if (userRoles.includes('PAROISSIAL')) {
            return DashboardController.getParoissialDashboard(request, reply);
        }
        else {
            return reply.code(403).send({
                success: false,
                error: 'Aucun rôle valide trouvé'
            });
        }
    }
    static async getNotifications(request, reply) {
        try {
            const { limit = 10, unreadOnly = false } = request.query;
            const where = { userId: request.user.id };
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
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des notifications'
            });
        }
    }
    static async markNotificationAsRead(request, reply) {
        try {
            const { id } = request.params;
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
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour de la notification'
            });
        }
    }
    static async markAllNotificationsAsRead(request, reply) {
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
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour des notifications'
            });
        }
    }
}
exports.DashboardController = DashboardController;
