// prisma/seed.cjs
/* eslint-disable @typescript-eslint/no-var-requires */
const { PrismaClient } = require('../src/generated/prisma'); // ← matches your generator output
const bcrypt = require('bcryptjs');

const db = new PrismaClient();

async function main() {
  console.log('🌱 Seeding (minimal)…');

  const aliceHash = bcrypt.hashSync('password123', 12);
  const bobHash   = bcrypt.hashSync('password123', 12);

  // users
  const u1 = await db.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: { email: 'alice@example.com', name: 'Alice Johnson', passwordHash: aliceHash },
  });

  const u2 = await db.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: { email: 'bob@example.com', name: 'Bob Smith', passwordHash: bobHash },
  });

  // employers
  const emp1 = await db.employer.upsert({
    where: { name: 'TechCorp Inc.' },
    update: {},
    create: { name: 'TechCorp Inc.', website: 'https://techcorp.com' },
  });

  const emp2 = await db.employer.upsert({
    where: { name: 'DataSoft Ltd.' },
    update: {},
    create: { name: 'DataSoft Ltd.', website: 'https://datasoft.io' },
  });

  // jobs
  const job1 = await db.jobPosting.create({
    data: {
      employer: { connect: { id: emp1.id } },
      title: 'Full Stack Developer',
      company: 'TechCorp Inc.',
      description: 'Build and maintain web apps using React and Node.js.',
      requirements: ['JavaScript', 'React', 'Node.js'],
      location: 'Remote',
      type: 'Full-time',
    },
  });

  const job2 = await db.jobPosting.create({
    data: {
      employer: { connect: { id: emp2.id } },
      title: 'Backend Engineer (Symfony)',
      company: 'DataSoft Ltd.',
      description: 'Develop scalable APIs using Symfony & PostgreSQL.',
      requirements: ['PHP', 'Symfony', 'PostgreSQL'],
      location: 'Berlin, Germany',
      type: 'Contract',
    },
  });

  console.log('✅ Seed completed!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await db.$disconnect(); });