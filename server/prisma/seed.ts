import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.experiment.findUnique({ where: { slug: 'acid-base-titration' } });
  if (!existing) {
    await prisma.experiment.create({
      data: {
        slug: 'acid-base-titration',
        title: 'Acid–Base Titration',
        category: 'General Chemistry',
        difficulty: 'Beginner',
        durationMin: 30,
        objective:
          'Determine the concentration of an unknown HCl solution by titration against a standard 0.1000 mol/dm3 NaOH solution.',
        theory:
          'HCl + NaOH -> NaCl + H2O. At the equivalence point, moles of acid equal moles of base. Phenolphthalein is colourless below approximately pH 8 and pink above it, so the endpoint is the first permanent pink.',
        safetyNotes:
          'Wear safety goggles. Rinse the burette with titrant before filling it. Read the meniscus at eye level. Report spills immediately.',
        apparatus: ['Burette', 'Pipette (25 mL)', 'Conical flask', 'Retort stand', 'White tile'],
        chemicals: ['0.1000 M NaOH (titrant)', 'Unknown HCl (analyte)', 'Phenolphthalein indicator', 'Distilled water'],
        config: {
          titrantConcentration: 0.1,
          analyteVolumeMl: 25,
          trueValueRange: [0.08, 0.13],
          endpointPhLow: 7.6,
          endpointPhHigh: 8.6,
          overshootPh: 10.5,
        },
      },
    });
    console.log('Seeded experiment: acid-base-titration');
  }

  const teacherEmail = 'teacher@lab.local';
  const existingTeacher = await prisma.user.findUnique({ where: { email: teacherEmail } });
  if (!existingTeacher) {
    const passwordHash = await bcrypt.hash('password123', 10);
    await prisma.user.create({
      data: { name: 'Demo Teacher', email: teacherEmail, passwordHash, role: 'TEACHER' },
    });
    console.log('Seeded teacher account: teacher@lab.local / password123');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
