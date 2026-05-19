const { User, Service, Categorie, Fournisseur } = require('../models');
const bcrypt = require('bcryptjs');

async function seedInitial() {
  console.log('=== Démarrage du seeding ===');

  // 1. Services (13 services)
  const servicesData = [
    { code: 'ADM', nom: 'Administration' },
    { code: 'PHAR', nom: 'Pharmacie Principale' },
    { code: 'MED', nom: 'Médecine Générale' },
    { code: 'URG', nom: 'Urgences' },
    { code: 'PED', nom: 'Pédiatrie' },
    { code: 'GYNO', nom: 'Gynécologie-Obstétrique' },
    { code: 'CHIR', nom: 'Chirurgie' },
    { code: 'ORTHO', nom: 'Orthopédie' },
    { code: 'NEURO', nom: 'Neurologie' },
    { code: 'CARDIO', nom: 'Cardiologie' },
    { code: 'ONCO', nom: 'Oncologie' },
    { code: 'INFEC', nom: 'Maladies Infectieuses' },
    { code: 'PSY', nom: 'Psychiatrie' }
  ];

  for (const s of servicesData) {
    await Service.findOrCreate({ where: { code: s.code }, defaults: s });
  }
  console.log('✓ Services créés');

  // 2. Catégories (22 catégories)
  const categoriesData = [
    { code: 'ANTIBIO', nom: 'Antibiotiques' },
    { code: 'ANTALG', nom: 'Antalgiques' },
    { code: 'ANTIINFL', nom: 'Anti-inflammatoires' },
    { code: 'ANTIPALU', nom: 'Antipaludéens' },
    { code: 'VITAMINE', nom: 'Vitamines et minéraux' },
    { code: 'HORMONE', nom: 'Hormones' },
    { code: 'CARDIOVASC', nom: 'Cardiovasculaires' },
    { code: 'DIGESTIF', nom: 'Digestifs' },
    { code: 'RESP', nom: 'Respiratoires' },
    { code: 'DERMATO', nom: 'Dermatologiques' },
    { code: 'OPHTALMO', nom: 'Ophtalmologiques' },
    { code: 'ORL', nom: 'ORL' },
    { code: 'PSYCHO', nom: 'Psychotropes' },
    { code: 'DIABETE', nom: 'Antidiabétiques' },
    { code: 'ALLERGIE', nom: 'Antiallergiques' },
    { code: 'SANG', nom: 'Hématologie' },
    { code: 'RENA', nom: 'Néphrologie' },
    { code: 'IMMUNO', nom: 'Immunosuppresseurs' },
    { code: 'ANTIVIRAL', nom: 'Antiviraux' },
    { code: 'ANTIFUNG', nom: 'Antifongiques' },
    { code: 'CONTRACEPT', nom: 'Contraceptifs' },
    { code: 'AUTRE', nom: 'Autres' }
  ];

  for (const c of categoriesData) {
    await Categorie.findOrCreate({ where: { code: c.code }, defaults: c });
  }
  console.log('✓ Catégories créées');

  // 3. Fournisseurs
  const fournisseursData = [
    { nom: 'PharmaDist Madagascar', adresse: 'Antananarivo', telephone: '+261 20 000 0001', email: 'contact@pharmadist.mg' },
    { nom: 'MedSupply International', adresse: 'Mahajanga', telephone: '+261 20 000 0002', email: 'info@medsupply.com' },
    { nom: 'Laboratoire Central', adresse: 'Toamasina', telephone: '+261 20 000 0003', email: 'ventes@labcentral.mg' }
  ];

  for (const f of fournisseursData) {
    await Fournisseur.findOrCreate({ where: { nom: f.nom }, defaults: f });
  }
  console.log('✓ Fournisseurs créés');

  // 4. Utilisateurs par défaut (7 comptes)
  const servicePharmacie = await Service.findOne({ where: { code: 'PHAR' } };
  const serviceMedecine = await Service.findOne({ where: { code: 'MED' } };
  const serviceUrgence = await Service.findOne({ where: { code: 'URG' } };

  const usersData = [
    { username: 'admin', password: 'Admin@2024!', firstName: 'Administrateur', lastName: 'Principal', role: 'admin', email: 'admin@chu-mahajanga.mg', telephone: '+261 34 00 000 01' },
    { username: 'gs001', password: 'GrandStock@2024!', firstName: 'Jean', lastName: 'RAKOTO', role: 'grand_stock', email: 'gs001@chu-mahajanga.mg', telephone: '+261 34 00 000 02', matricule: 'GS-001', serviceId: servicePharmacie?.id },
    { username: 'ps001', password: 'PetitStock@2024!', firstName: 'Marie', lastName: 'RABE', role: 'petit_stock', email: 'ps001@chu-mahajanga.mg', telephone: '+261 34 00 000 03', matricule: 'PS-001', serviceId: servicePharmacie?.id },
    { username: 'disp001', password: 'Dispensateur@2024!', firstName: 'Paul', lastName: 'ANDRY', role: 'dispensateur', email: 'disp001@chu-mahajanga.mg', telephone: '+261 34 00 000 04', matricule: 'DISP-001', serviceId: servicePharmacie?.id },
    { username: 'vendeur01', password: 'Vendeur@2024!', firstName: 'Claire', lastName: 'TSIRY', role: 'vendeur', email: 'vendeur01@chu-mahajanga.mg', telephone: '+261 34 00 000 05', matricule: 'VEN-001', serviceId: servicePharmacie?.id },
    { username: 'med001', password: 'Medecin@2024!', firstName: 'Sophie', lastName: 'RASOLOFO', role: 'prescripteur', email: 'med001@chu-mahajanga.mg', telephone: '+261 34 00 000 06', matricule: 'MED-001', serviceId: serviceMedecine?.id },
    { username: 'med002', password: 'Medecin@2024!', firstName: 'Marc', lastName: 'RANDRIA', role: 'prescripteur', email: 'med002@chu-mahajanga.mg', telephone: '+261 34 00 000 07', matricule: 'MED-002', serviceId: serviceUrgence?.id }
  ];

  for (const u of usersData) {
    const [user, created] = await User.findOrCreate({
      where: { username: u.username },
      defaults: {
        ...u,
        password: await bcrypt.hash(u.password, 10),
        actif: true
      }
    });
    if (created) console.log(`✓ Utilisateur créé: ${u.username}`);
  }

  console.log('=== Seeding terminé avec succès ===');
}

module.exports = seedInitial;
