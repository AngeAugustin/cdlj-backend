// src/app.ts
import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { configurePassport } from './config/passport';
import routes from './routes';

// Déclaration des types Fastify
declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
    authenticate: any;
  }
}

// Initialisation de Prisma
const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

// Création de l'instance Fastify
export const app = Fastify({
  logger: {
    transport: process.env.NODE_ENV !== 'production' ? {
      target: 'pino-pretty'
    } : undefined,
  },
});

// Décoration de l'instance avec Prisma
app.decorate('prisma', prisma);

// Enregistrement des plugins
app.register(cors, {
  origin: process.env.NODE_ENV === 'production' 
    ? (process.env.FRONTEND_URL || 'http://localhost:5173')
    : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3001', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
});

app.register(cookie);

app.register(jwt, {
  secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
  cookie: {
    cookieName: 'token',
    signed: false,
  },
});

app.register(multipart, {
  limits: {
    fileSize: 3 * 1024 * 1024, // 3MB
  },
});

// Servir les fichiers statiques (uploads)
app.register(fastifyStatic, {
  root: path.join(__dirname, '../uploads'),
  prefix: '/uploads/',
});

// Configuration de Passport
configurePassport(app);

// Middleware d'authentification
app.decorate('authenticate', async function (request: any, reply: any) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.send(err);
  }
});

// Routes de santé
app.get('/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Enregistrement des routes
app.register(routes, { prefix: '/api' });

// Gestion des erreurs
app.setErrorHandler((error, request, reply) => {
  app.log.error(error);
  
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
app.addHook('onClose', async () => {
  await prisma.$disconnect();
});