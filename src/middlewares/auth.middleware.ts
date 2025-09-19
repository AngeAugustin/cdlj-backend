// src/middlewares/auth.middleware.ts
import { FastifyRequest, FastifyReply } from 'fastify';
// Define Role type since it's not exported by @prisma/client
export type Role = 'SUPERADMIN' | 'DIOCESAIN' | 'VICARIAL' | 'PAROISSIAL';
import { ROLE_PERMISSIONS, PERMISSIONS } from '../config/constants';

export interface AuthenticatedRequest extends FastifyRequest {
  user: {
    id: string;
    email: string;
    roles: Role[];
    vicariatId?: string;
    paroisseId?: string;
  };
}

// Middleware pour vérifier l'authentification JWT
export async function requireAuth(request: AuthenticatedRequest, reply: FastifyReply) {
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

    const decoded = await request.server.jwt.verify(token) as { id: string };
    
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
    const roles = user.userRoles.map((ur: { role: any; }) => ur.role);
    request.user = {
      id: user.id,
      email: user.email,
      roles,
      vicariatId: user.vicariatId || undefined,
      paroisseId: user.paroisseId || undefined,
    };
  } catch (error) {
    reply.code(401).send({
      success: false,
      error: 'Non autorisé',
      message: 'Token invalide',
    });
  }
}

// Middleware pour vérifier les rôles
export function requireRole(...allowedRoles: Role[]) {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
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
export function requirePermission(...requiredPermissions: string[]) {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    if (!request.user) {
      reply.code(401).send({
        success: false,
        error: 'Non autorisé',
        message: 'Utilisateur non authentifié',
      });
      return;
    }

    // Collecter toutes les permissions de l'utilisateur
    const userPermissions = new Set<string>();
    request.user.roles.forEach(role => {
      const permissions = ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS] || [];
      permissions.forEach(permission => userPermissions.add(permission));
    });

    // Vérifier si l'utilisateur a toutes les permissions requises
    const hasAllPermissions = requiredPermissions.every(permission => 
      userPermissions.has(permission)
    );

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
export function requireVicariatAccess() {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const params = request.params as Record<string, any>;
    const vicariatId = params.vicariatId || (request.body as any)?.vicariatId;
    
    if (!vicariatId) {
      return; // Pas de vérification si pas de vicariatId
    }

    // Les SuperAdmin et Diocésain ont accès à tous les vicariats
    if (request.user.roles.includes('SUPERADMIN' as Role) || 
        request.user.roles.includes('DIOCESAIN' as Role)) {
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
export function requireParoisseAccess() {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const params = request.params as Record<string, any>;
    const paroisseId = params.paroisseId || (request.body as any)?.paroisseId;
    
    if (!paroisseId) {
      return; // Pas de vérification si pas de paroisseId
    }

    // Les SuperAdmin et Diocésain ont accès à toutes les paroisses
    if (request.user.roles.includes('SUPERADMIN' as Role) || 
        request.user.roles.includes('DIOCESAIN' as Role)) {
      return;
    }

    // Les Vicarial ont accès aux paroisses de leur vicariat
    if (request.user.roles.includes('VICARIAL' as Role)) {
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
    if (request.user.roles.includes('PAROISSIAL' as Role) && 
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