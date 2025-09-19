// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('🌱 Début du seeding...');

    // Créer le Super Admin par défaut
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    
    const superAdmin = await prisma.user.upsert({
      where: { email: 'admin@cdlj.com' },
      update: {},
      create: {
        nom: 'Admin',
        prenom: 'Super',
        email: 'admin@cdlj.com',
        password: hashedPassword,
        telephone: '+229 00000000',
        adresse: 'Cotonou, Bénin',
        isActive: true,
        userRoles: {
          create: {
            role: 'SUPERADMIN'
          }
        }
      }
    });

    console.log('✅ Super Admin créé:', superAdmin.email);

    // Créer quelques grades par défaut
    const grades = [
      { nom: 'Aspirant', niveau: 1, abreviation: 'ASP' },
      { nom: 'Lecteur Junior', niveau: 2, abreviation: 'LJ' },
      { nom: 'Lecteur Senior', niveau: 3, abreviation: 'LS' },
      { nom: 'Lecteur Expert', niveau: 4, abreviation: 'LE' },
      { nom: 'Formateur', niveau: 5, abreviation: 'FOR' }
    ];

    for (const grade of grades) {
      await prisma.grade.upsert({
        where: { abreviation: grade.abreviation },
        update: {},
        create: grade
      });
    }

    console.log('✅ Grades créés');

    // Créer un vicariat de test
    const vicariat = await prisma.vicariat.upsert({
      where: { abreviation: 'VCT' },
      update: {},
      create: {
        nom: 'Vicariat de Cotonou',
        abreviation: 'VCT',
        aumonier: 'Père Jean Dupont'
      }
    });

    console.log('✅ Vicariat de test créé');

    // Créer une paroisse de test
    const paroisse = await prisma.paroisse.upsert({
      where: { 
        nom_vicariatId: {
          nom: 'Paroisse Saint Michel',
          vicariatId: vicariat.id
        }
      },
      update: {},
      create: {
        nom: 'Paroisse Saint Michel',
        cure: 'Père Pierre Martin',
        vicariatId: vicariat.id
      }
    });

    console.log('✅ Paroisse de test créée');

    // Créer un utilisateur diocésain
    const diocesainPassword = await bcrypt.hash('Diocesain@123', 10);
    
    await prisma.user.upsert({
      where: { email: 'diocesain@cdlj.com' },
      update: {},
      create: {
        nom: 'Diocésain',
        prenom: 'Responsable',
        email: 'diocesain@cdlj.com',
        password: diocesainPassword,
        telephone: '+229 11111111',
        adresse: 'Cotonou, Bénin',
        isActive: true,
        userRoles: {
          create: {
            role: 'DIOCESAIN'
          }
        }
      }
    });

    console.log('✅ Utilisateur diocésain créé');

    // Créer un utilisateur vicarial
    const vicarialPassword = await bcrypt.hash('Vicarial@123', 10);
    
    await prisma.user.upsert({
      where: { email: 'vicarial@cdlj.com' },
      update: {},
      create: {
        nom: 'Vicarial',
        prenom: 'Responsable',
        email: 'vicarial@cdlj.com',
        password: vicarialPassword,
        telephone: '+229 22222222',
        adresse: 'Cotonou, Bénin',
        vicariatId: vicariat.id,
        isActive: true,
        userRoles: {
          create: {
            role: 'VICARIAL'
          }
        }
      }
    });

    console.log('✅ Utilisateur vicarial créé');

    // Créer un utilisateur paroissial
    const paroissialPassword = await bcrypt.hash('Paroissial@123', 10);
    
    await prisma.user.upsert({
      where: { email: 'paroissial@cdlj.com' },
      update: {},
      create: {
        nom: 'Paroissial',
        prenom: 'Responsable',
        email: 'paroissial@cdlj.com',
        password: paroissialPassword,
        telephone: '+229 33333333',
        adresse: 'Cotonou, Bénin',
        vicariatId: vicariat.id,
        paroisseId: paroisse.id,
        isActive: true,
        userRoles: {
          create: {
            role: 'PAROISSIAL'
          }
        }
      }
    });

    console.log('✅ Utilisateur paroissial créé');

    console.log('🎉 Seeding terminé avec succès!');
    console.log('\n📝 Comptes créés:');
    console.log('- Super Admin: admin@cdlj.com / Admin@123');
    console.log('- Diocésain: diocesain@cdlj.com / Diocesain@123');
    console.log('- Vicarial: vicarial@cdlj.com / Vicarial@123');
    console.log('- Paroissial: paroissial@cdlj.com / Paroissial@123');

  } catch (error) {
    console.error('❌ Erreur lors du seeding:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });