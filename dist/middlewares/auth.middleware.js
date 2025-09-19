"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
exports.requirePermission = requirePermission;
exports.requireVicariatAccess = requireVicariatAccess;
exports.requireParoisseAccess = requireParoisseAccess;
const constants_1 = require("../config/constants");
// Middleware pour vérifier l'authentification JWT
async function requireAuth(request, reply) {
    try {
        const token = request.headers.authorization?.replace('Bearer ', '');
        if (!token) {
            reply.code(401).send({
                success: false,
                error: 'Non autorisé',
                message: 'Token manquant',
            });
            return;
        }
        const decoded = await request.server.jwt.verify(token);
        // Récupérer l'utilisateur depuis la base de données
        const user = await request.server.prisma.user.findUnique({
            where: { id: decoded.id },
            include: { userRoles: true },
        });
        if (!user || !user.isActive) {
            reply.code(401).send({
                success: false,
                error: 'Non autorisé',
                message: 'Utilisateur non trouvé ou désactivé',
            });
            return;
        }
        // Formater les rôles
        const roles = user.userRoles.map((ur) => ur.role);
        request.user = {
            id: user.id,
            email: user.email,
            roles,
            vicariatId: user.vicariatId || undefined,
            paroisseId: user.paroisseId || undefined,
        };
    }
    catch (error) {
        reply.code(401).send({
            success: false,
            error: 'Non autorisé',
            message: 'Token invalide',
        });
    }
}
// Middleware pour vérifier les rôles
function requireRole(...allowedRoles) {
    return async (request, reply) => {
        if (!request.user) {
            reply.code(401).send({
                success: false,
                error: 'Non autorisé',
                message: 'Utilisateur non authentifié',
            });
            return;
        }
        const hasRole = request.user.roles.some(role => allowedRoles.includes(role));
        if (!hasRole) {
            reply.code(403).send({
                success: false,
                error: 'Accès refusé',
                message: 'Rôle insuffisant pour cette action',
            });
            return;
        }
    };
}
// Middleware pour vérifier les permissions
function requirePermission(...requiredPermissions) {
    return async (request, reply) => {
        if (!request.user) {
            reply.code(401).send({
                success: false,
                error: 'Non autorisé',
                message: 'Utilisateur non authentifié',
            });
            return;
        }
        // Collecter toutes les permissions de l'utilisateur
        const userPermissions = new Set();
        request.user.roles.forEach(role => {
            const permissions = constants_1.ROLE_PERMISSIONS[role] || [];
            permissions.forEach(permission => userPermissions.add(permission));
        });
        // Vérifier si l'utilisateur a toutes les permissions requises
        const hasAllPermissions = requiredPermissions.every(permission => userPermissions.has(permission));
        if (!hasAllPermissions) {
            reply.code(403).send({
                success: false,
                error: 'Accès refusé',
                message: 'Permissions insuffisantes pour cette action',
            });
            return;
        }
    };
}
// Middleware pour vérifier l'appartenance à un vicariat
function requireVicariatAccess() {
    return async (request, reply) => {
        const params = request.params;
        const vicariatId = params.vicariatId || request.body?.vicariatId;
        if (!vicariatId) {
            return; // Pas de vérification si pas de vicariatId
        }
        // Les SuperAdmin et Diocésain ont accès à tous les vicariats
        if (request.user.roles.includes('SUPERADMIN') ||
            request.user.roles.includes('DIOCESAIN')) {
            return;
        }
        // Les Vicarial et Paroissial doivent appartenir au vicariat
        if (request.user.vicariatId !== vicariatId) {
            reply.code(403).send({
                success: false,
                error: 'Accès refusé',
                message: 'Vous n\'avez pas accès à ce vicariat',
            });
            return;
        }
    };
}
// Middleware pour vérifier l'appartenance à une paroisse
function requireParoisseAccess() {
    return async (request, reply) => {
        const params = request.params;
        const paroisseId = params.paroisseId || request.body?.paroisseId;
        if (!paroisseId) {
            return; // Pas de vérification si pas de paroisseId
        }
        // Les SuperAdmin et Diocésain ont accès à toutes les paroisses
        if (request.user.roles.includes('SUPERADMIN') ||
            request.user.roles.includes('DIOCESAIN')) {
            return;
        }
        // Les Vicarial ont accès aux paroisses de leur vicariat
        if (request.user.roles.includes('VICARIAL')) {
            const paroisse = await request.server.prisma.paroisse.findUnique({
                where: { id: paroisseId },
            });
            if (!paroisse || paroisse.vicariatId !== request.user.vicariatId) {
                reply.code(403).send({
                    success: false,
                    error: 'Accès refusé',
                    message: 'Vous n\'avez pas accès à cette paroisse',
                });
                return;
            }
        }
        // Les Paroissial doivent appartenir à la paroisse
        if (request.user.roles.includes('PAROISSIAL') &&
            request.user.paroisseId !== paroisseId) {
            reply.code(403).send({
                success: false,
                error: 'Accès refusé',
                message: 'Vous n\'avez pas accès à cette paroisse',
            });
            return;
        }
    };
}
