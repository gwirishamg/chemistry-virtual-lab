import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthedRequest } from '../types';

export async function listStudents(_req: AuthedRequest, res: Response) {
  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    select: { id: true, name: true, email: true, createdAt: true },
    orderBy: { name: 'asc' },
  });
  res.json(students);
}

export async function listAttempts(req: AuthedRequest, res: Response) {
  const attempts = await prisma.experimentAttempt.findMany({
    where: { status: 'completed' },
    orderBy: { completedAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
      experiment: { select: { title: true, slug: true } },
      score: true,
    },
    take: 100,
  });
  res.json(attempts);
}
