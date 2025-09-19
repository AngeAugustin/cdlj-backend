"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GradeController = void 0;
class GradeController {
    static async create(request, reply) {
        try {
            const { nom, niveau, abreviation } = request.body;
            // Vérifier l'unicité
            const existing = await request.server.prisma.grade.findFirst({
                where: {
                    OR: [
                        { nom },
                        { abreviation },
                        { niveau }
                    ]
                }
            });
            if (existing) {
                return reply.code(400).send({
                    success: false,
                    error: 'Un grade avec ce nom, cette abréviation ou ce niveau existe déjà'
                });
            }
            // Créer le grade
            const grade = await request.server.prisma.grade.create({
                data: {
                    nom,
                    niveau,
                    abreviation: abreviation.toUpperCase()
                }
            });
            return reply.code(201).send({
                success: true,
                data: grade
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la création du grade'
            });
        }
    }
    static async findAll(request, reply) {
        try {
            const grades = await request.server.prisma.grade.findMany({
                orderBy: { niveau: 'asc' },
                include: {
                    _count: {
                        select: {
                            lecteurs: true,
                            evaluations: true
                        }
                    }
                }
            });
            return reply.send({
                success: true,
                data: grades
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des grades'
            });
        }
    }
    static async findOne(request, reply) {
        try {
            const { id } = request.params;
            const grade = await request.server.prisma.grade.findUnique({
                where: { id },
                include: {
                    lecteurs: {
                        include: {
                            paroisse: true,
                            vicariat: true
                        },
                        orderBy: { nom: 'asc' }
                    },
                    evaluations: {
                        include: {
                            activite: true
                        }
                    },
                    _count: {
                        select: {
                            lecteurs: true,
                            evaluations: true
                        }
                    }
                }
            });
            if (!grade) {
                return reply.code(404).send({
                    success: false,
                    error: 'Grade non trouvé'
                });
            }
            return reply.send({
                success: true,
                data: grade
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération du grade'
            });
        }
    }
    static async update(request, reply) {
        try {
            const { id } = request.params;
            const updateData = request.body;
            // Vérifier que le grade existe
            const existingGrade = await request.server.prisma.grade.findUnique({
                where: { id }
            });
            if (!existingGrade) {
                return reply.code(404).send({
                    success: false,
                    error: 'Grade non trouvé'
                });
            }
            // Vérifier l'unicité si modification
            if (updateData.nom || updateData.abreviation || updateData.niveau !== undefined) {
                const duplicate = await request.server.prisma.grade.findFirst({
                    where: {
                        AND: [
                            { id: { not: id } },
                            {
                                OR: [
                                    updateData.nom ? { nom: updateData.nom } : {},
                                    updateData.abreviation ? { abreviation: updateData.abreviation } : {},
                                    updateData.niveau !== undefined ? { niveau: updateData.niveau } : {}
                                ]
                            }
                        ]
                    }
                });
                if (duplicate) {
                    return reply.code(400).send({
                        success: false,
                        error: 'Un grade avec ces caractéristiques existe déjà'
                    });
                }
            }
            // Mettre à jour le grade
            const updatedGrade = await request.server.prisma.grade.update({
                where: { id },
                data: {
                    ...updateData,
                    abreviation: updateData.abreviation?.toUpperCase()
                }
            });
            return reply.send({
                success: true,
                data: updatedGrade
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour du grade'
            });
        }
    }
    static async delete(request, reply) {
        try {
            const { id } = request.params;
            const grade = await request.server.prisma.grade.findUnique({
                where: { id },
                include: {
                    _count: {
                        select: {
                            lecteurs: true,
                            evaluations: true
                        }
                    }
                }
            });
            if (!grade) {
                return reply.code(404).send({
                    success: false,
                    error: 'Grade non trouvé'
                });
            }
            // Vérifier qu'il n'y a pas de données liées
            if (grade._count.lecteurs > 0 || grade._count.evaluations > 0) {
                return reply.code(400).send({
                    success: false,
                    error: 'Impossible de supprimer ce grade car il est utilisé'
                });
            }
            // Supprimer le grade
            await request.server.prisma.grade.delete({
                where: { id }
            });
            return reply.send({
                success: true,
                message: 'Grade supprimé avec succès'
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la suppression du grade'
            });
        }
    }
    static async getStatistics(request, reply) {
        try {
            const { id } = request.params;
            const grade = await request.server.prisma.grade.findUnique({
                where: { id }
            });
            if (!grade) {
                return reply.code(404).send({
                    success: false,
                    error: 'Grade non trouvé'
                });
            }
            const lecteursByVicariat = await request.server.prisma.lecteur.groupBy({
                by: ['vicariatId'],
                where: { gradeId: id },
                _count: true
            });
            const lecteursBySexe = await request.server.prisma.lecteur.groupBy({
                by: ['sexe'],
                where: { gradeId: id },
                _count: true
            });
            const vicariatIds = lecteursByVicariat.map((item) => item.vicariatId);
            const vicariats = await request.server.prisma.vicariat.findMany({
                where: { id: { in: vicariatIds } }
            });
            const vicariatMap = new Map(vicariats.map((v) => [v.id, v.nom]));
            const statistics = {
                totalLecteurs: lecteursByVicariat.reduce((sum, item) => sum + item._count, 0),
                lecteursByVicariat: lecteursByVicariat.map(item => ({
                    vicariat: item.vicariatId ? (vicariatMap.get(item.vicariatId) || 'Inconnu') : 'Inconnu',
                    count: item._count
                })),
                lecteursBySexe: lecteursBySexe.map(item => ({
                    sexe: item.sexe,
                    count: item._count
                }))
            };
            return reply.send({
                success: true,
                data: statistics
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des statistiques'
            });
        }
    }
}
exports.GradeController = GradeController;
