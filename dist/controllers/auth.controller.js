"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
class AuthController {
    static async login(request, reply) {
        try {
            const { email, password } = request.body;
            // Vérifier l'utilisateur
            const user = await request.server.prisma.user.findUnique({
                where: { email },
                include: {
                    userRoles: true,
                    vicariat: true,
                    paroisse: true,
                },
            });
            if (!user) {
                return reply.code(401).send({
                    success: false,
                    error: 'Identifiants invalides',
                });
            }
            if (!user.isActive) {
                return reply.code(401).send({
                    success: false,
                    error: 'Compte désactivé',
                });
            }
            // Vérifier le mot de passe
            const isPasswordValid = await bcrypt_1.default.compare(password, user.password);
            if (!isPasswordValid) {
                return reply.code(401).send({
                    success: false,
                    error: 'Identifiants invalides',
                });
            }
            const roles = user.userRoles.map((ur) => ur.role);
            // Créer le token JWT
            const token = request.server.jwt.sign({
                id: user.id,
                email: user.email,
                roles,
            });
            // Préparer la réponse
            const response = {
                user: {
                    id: user.id,
                    nom: user.nom,
                    prenom: user.prenom,
                    email: user.email,
                    roles,
                    vicariatId: user.vicariatId || undefined,
                    paroisseId: user.paroisseId || undefined,
                },
                token,
            };
            // Créer une notification de connexion
            await request.server.prisma.notification.create({
                data: {
                    userId: user.id,
                    titre: 'Connexion réussie',
                    message: `Connexion depuis ${request.ip}`,
                    type: 'AUTH',
                },
            });
            return reply.send({
                success: true,
                data: response,
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la connexion',
            });
        }
    }
    static async logout(request, reply) {
        try {
            // Ici on pourrait implémenter une blacklist de tokens si nécessaire
            return reply.send({
                success: true,
                message: 'Déconnexion réussie',
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la déconnexion',
            });
        }
    }
    static async me(request, reply) {
        try {
            const user = await request.server.prisma.user.findUnique({
                where: { id: request.user.id },
                include: {
                    userRoles: true,
                    vicariat: true,
                    paroisse: true,
                    notifications: {
                        where: { isRead: false },
                        orderBy: { createdAt: 'desc' },
                        take: 10,
                    },
                },
            });
            if (!user) {
                return reply.code(404).send({
                    success: false,
                    error: 'Utilisateur non trouvé',
                });
            }
            const roles = user.userRoles.map((ur) => ur.role);
            const userData = {
                id: user.id,
                nom: user.nom,
                prenom: user.prenom,
                email: user.email,
                telephone: user.telephone,
                adresse: user.adresse,
                roles,
                vicariat: user.vicariat,
                paroisse: user.paroisse,
                unreadNotifications: user.notifications.length,
                notifications: user.notifications,
            };
            return reply.send({
                success: true,
                data: userData,
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération du profil',
            });
        }
    }
    static async changePassword(request, reply) {
        try {
            const { oldPassword, newPassword } = request.body;
            // Récupérer l'utilisateur avec le mot de passe
            const user = await request.server.prisma.user.findUnique({
                where: { id: request.user.id },
            });
            if (!user) {
                return reply.code(404).send({
                    success: false,
                    error: 'Utilisateur non trouvé',
                });
            }
            // Vérifier l'ancien mot de passe
            const isOldPasswordValid = await bcrypt_1.default.compare(oldPassword, user.password);
            if (!isOldPasswordValid) {
                return reply.code(400).send({
                    success: false,
                    error: 'Ancien mot de passe incorrect',
                });
            }
            // Hasher le nouveau mot de passe
            const hashedPassword = await bcrypt_1.default.hash(newPassword, 10);
            // Mettre à jour le mot de passe
            await request.server.prisma.user.update({
                where: { id: request.user.id },
                data: { password: hashedPassword },
            });
            // Créer une notification
            await request.server.prisma.notification.create({
                data: {
                    userId: user.id,
                    titre: 'Mot de passe modifié',
                    message: 'Votre mot de passe a été modifié avec succès',
                    type: 'SECURITY',
                },
            });
            return reply.send({
                success: true,
                message: 'Mot de passe modifié avec succès',
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors du changement de mot de passe',
            });
        }
    }
}
exports.AuthController = AuthController;
