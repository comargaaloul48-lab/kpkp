const bcrypt = require('bcryptjs');
const { User, Server, sequelize } = require('./models');

async function seedDatabase() {
  try {
    // --- Créer l'utilisateur admin ---
    const adminPassword = await bcrypt.hash('Admin123', 12);
    const [admin] = await User.findOrCreate({
      where: { username: 'medsalah.gaaloul' },
      defaults: {
        username: 'medsalah.gaaloul',
        email: 'medsalah.gaaloul',
        password: adminPassword,
        role: 'admin',
        phoneNumber: '58434532',   // <-- numéro ajouté
        permissions: {
          canMonitor: true,
          canRestart: true,
          canViewLogs: true,
          canManageServers: true,
          canManageUsers: true,
          canScheduleTasks: true
        },
        isActive: true
      }
    });

    // --- Créer les serveurs de démonstration ---
    const serversData = [
      {
        name: 'SiegeAssurnetFront',
        hostname: 'SiegeAssurnetFront',
        ipAddress: '192.168.1.10',
        port: 80,
        group: 'frontend',
        restartOrder: 1,
        description: 'Frontend server',
        scriptPath: '/path/to/script1.sh'
      },
      {
        name: 'droolslot2',
        hostname: 'droolslot2',
        ipAddress: '192.168.1.11',
        port: 80,
        group: 'frontend',
        restartOrder: 2,
        description: 'Drools server',
        scriptPath: '/path/to/script2.sh'
      },
      {
        name: 'siegeawf',
        hostname: 'siegeawf',
        ipAddress: '192.168.1.12',
        port: 80,
        group: 'middleware',
        restartOrder: 3,
        description: 'AWF server',
        scriptPath: '/path/to/script3.sh'
      },
      {
        name: 'siegeasdrools',
        hostname: 'siegeasdrools',
        ipAddress: '192.168.1.13',
        port: 8080,
        group: 'middleware',
        restartOrder: 4,
        description: 'AS Drools server',
        scriptPath: '/path/to/script4.sh'
      },
      {
        name: 'siegeaskeycloak',
        hostname: 'siegeaskeycloak',
        ipAddress: '192.168.1.14',
        port: 8080,
        group: 'auth',
        restartOrder: 5,
        description: 'Keycloak authentication server',
        scriptPath: '/path/to/script5.sh'
      },
      {
        name: 'siegeasbackend',
        hostname: 'siegeasbackend',
        ipAddress: '192.168.1.15',
        port: 7001,
        group: 'backend',
        restartOrder: 6,
        restartDelay: 650,
        description: 'Backend application server',
        scriptPath: '/path/to/script6.sh'
      },
      {
        name: 'assurnetprod',
        hostname: 'assurnetprod',
        ipAddress: '192.168.1.16',
        port: 80,
        group: 'production',
        restartOrder: 7,
        description: 'Production server',
        scriptPath: '/path/to/script7.sh'
      },
      {
        name: 'SiegeAssurnetDigitale',
        hostname: 'SiegeAssurnetDigitale',
        ipAddress: '172.30.7.89',
        port: 7002,
        group: 'backend',
        restartOrder: 6,
        description: 'Digital platform server',
        scriptPath: '/path/to/script8.sh'
      },
      {
        name: 'siegedbc',
        hostname: 'siegedbc',
        ipAddress: '192.168.1.18',
        port: 1521,
        group: 'database',
        restartOrder: 0,
        description: 'Database server (not restarted automatically)',
        scriptPath: '/path/to/script9.sh'
      }
    ];

    // On stocke les serveurs créés dans un tableau
    const servers = [];
    for (const serverData of serversData) {
      const [server] = await Server.findOrCreate({
        where: { hostname: serverData.hostname },
        defaults: serverData
      });
      servers.push(server);
    }

    // --- Associer tous les serveurs à l'admin ---
    await admin.setServers(servers.map(s => s.id));

    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

// --- Exporte la fonction pour usage externe ---
module.exports = { seedDatabase };

// --- Exécution directe si appelé via node seed.js ---
if (require.main === module) {
  sequelize.authenticate()
    .then(() => sequelize.sync({ alter: true })) // synchronise la base
    .then(() => seedDatabase())
    .then(() => process.exit(0))
    .catch(error => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}