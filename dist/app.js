"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
// src/app.ts
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const jwt_1 = __importDefault(require("@fastify/jwt"));
const cookie_1 = __importDefault(require("@fastify/cookie"));
const multipart_1 = __importDefault(require("@fastify/multipart"));
const static_1 = __importDefault(require("@fastify/static"));
const path_1 = __importDefault(require("path"));
const client_1 = require("@prisma/client");
const passport_1 = require("./config/passport");
const routes_1 = __importDefault(require("./routes"));
// Initialisation de Prisma
const prisma = new client_1.PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
});
// Création de l'instance Fastify
exports.app = (0, fastify_1.default)({
    logger: {
        transport: process.env.NODE_ENV !== 'production' ? {
            target: 'pino-pretty'
        } : undefined,
    },
});
// Décoration de l'instance avec Prisma
exports.app.decorate('prisma', prisma);
// Enregistrement des plugins
exports.app.register(cors_1.default, {
    origin: process.env.NODE_ENV === 'production'
        ? (process.env.FRONTEND_URL || 'http://localhost:5173')
        : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3001', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
});
exports.app.register(cookie_1.default);
exports.app.register(jwt_1.default, {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
    cookie: {
        cookieName: 'token',
        signed: false,
    },
});
exports.app.register(multipart_1.default, {
    limits: {
        fileSize: 3 * 1024 * 1024, // 3MB
    },
});
// Servir les fichiers statiques (uploads)
exports.app.register(static_1.default, {
    root: path_1.default.join(__dirname, '../uploads'),
    prefix: '/uploads/',
});
// Configuration de Passport
(0, passport_1.configurePassport)(exports.app);
// Middleware d'authentification
exports.app.decorate('authenticate', async function (request, reply) {
    try {
        await request.jwtVerify();
    }
    catch (err) {
        reply.send(err);
    }
});
// Routes de santé
exports.app.get('/health', async (request, reply) => {
    return { status: 'ok', timestamp: new Date().toISOString() };
});
// Enregistrement des routes
exports.app.register(routes_1.default, { prefix: '/api' });
// Gestion des erreurs
exports.app.setErrorHandler((error, request, reply) => {
    exports.app.log.error(error);
    if (error.validation) {
        reply.status(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Validation error',
            details: error.validation,
        });
        return;
    }
    const statusCode = error.statusCode || 500;
    reply.status(statusCode).send({
        statusCode,
        error: error.name || 'Internal Server Error',
        message: error.message || 'Something went wrong',
    });
});
// Hook de fermeture
exports.app.addHook('onClose', async () => {
    await prisma.$disconnect();
});
