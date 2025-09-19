// src/types/fastify.d.ts
import { PrismaClient } from '@prisma/client';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
  }

  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
      roles: string[];
      vicariatId?: string;
      paroisseId?: string;
    };
  }
}