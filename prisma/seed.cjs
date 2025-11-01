/* eslint-disable @typescript-eslint/no-var-requires */
const { PrismaClient } = require('../src/generated/prisma'); // matches your generator output
const bcrypt = require('bcryptjs');

const db = new PrismaClient();

async function main() {
  console.log('🌱 Seeding (minimal)…');

  const aliceHash = bcrypt.hashSync('password123', 12);
  const bobHash   = bcrypt.hashSync('password123', 12);

  // users (upsert avoids duplicates)
  const u1 = await db.user.upsert({
    where: { email: 'alice@example.com' },
    update: { role: 'admin', status: 'active' },
    create: {
      email: 'alice@example.com',
      name: 'Alice Johnson',
      passwordHash: aliceHash,
      role: 'admin',
      status: 'active',
    },
  });

  const u2 = await db.user.upsert({
    where: { email: 'bob@example.com' },
    update: { status: 'active' },
    create: {
      email: 'bob@example.com',
      name: 'Bob Smith',
      passwordHash: bobHash,
      role: 'user',
      status: 'active',
    },
  });

  console.log('✅ Seed completed!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await db.$disconnect(); });
