// test-lecteur-creation-simplified.js
// Script de test pour la création de lecteur avec la nouvelle approche simplifiée

const FormData = require('form-data');
const fs = require('fs');

async function testCreateLecteurSimplified() {
  const formData = new FormData();
  
  // Données de test - Format JSON standard avec upload de fichier
  formData.append('nom', 'FACHEHOUN');
  formData.append('prenom', 'Augustin');
  formData.append('dateNaissance', '2007-06-05');
  formData.append('sexe', 'MASCULIN');
  formData.append('anneeAdhesion', '2025');
  formData.append('niveauScolaire', 'SS');
  formData.append('detailsScolaire', 'EE');
  formData.append('contact', '0154053660');
  formData.append('contactUrgence', '0154053660');
  formData.append('adresse', 'Abomey Calavi, tokan, Maison FACHEHOUN\nCotonou, bénin');
  formData.append('mauxParticuliers', 'DS');
  formData.append('email', 'augustinfachehoun97@gmail.com');
  formData.append('telephone', '54053660');
  formData.append('gradeId', '1089f147-f0be-4413-be7e-ede063bfcbff');
  formData.append('vicariatId', '05d0814d-ea96-43ee-a908-edef2243881b');
  formData.append('paroisseId', 'd2f36548-c44b-4e28-a92f-a3e73314429c');
  formData.append('statut', 'ACTIF');
  
  // Optionnel : Ajouter une photo si disponible
  // if (fs.existsSync('./test-photo.jpg')) {
  //   formData.append('photo', fs.createReadStream('./test-photo.jpg'));
  // }
  
  console.log('=== Test Création Lecteur (Approche Simplifiée) ===');
  console.log('✅ Avantages de la nouvelle approche :');
  console.log('  - Validation automatique par Fastify');
  console.log('  - Upload de fichier géré par middleware');
  console.log('  - Code plus simple et maintenable');
  console.log('  - Cohérence avec l\'API des vicariats');
  console.log('');
  console.log('📝 Données préparées pour envoi :');
  console.log('  - Tous les champs obligatoires inclus');
  console.log('  - Format de date : YYYY-MM-DD');
  console.log('  - Upload de photo optionnel');
  console.log('');
  console.log('🔄 Prêt pour test avec serveur en cours...');
  
  // Headers pour la requête
  const headers = {
    'Authorization': 'Bearer YOUR_JWT_TOKEN',
    ...formData.getHeaders()
  };
  
  console.log('Headers configurés :', Object.keys(headers));
}

// Fonction de validation côté client (recommandée)
function validateLecteurData(data) {
  const requiredFields = [
    'nom', 'prenom', 'dateNaissance', 'sexe', 'anneeAdhesion',
    'niveauScolaire', 'contact', 'contactUrgence', 'adresse',
    'gradeId', 'vicariatId', 'paroisseId'
  ];
  
  for (const field of requiredFields) {
    if (!data[field]) {
      throw new Error(`Le champ ${field} est obligatoire`);
    }
  }
  
  // Validation de la date
  const date = new Date(data.dateNaissance);
  if (isNaN(date.getTime())) {
    throw new Error('Format de date invalide');
  }
  
  if (date >= new Date()) {
    throw new Error('La date de naissance doit être dans le passé');
  }
  
  console.log('✅ Validation côté client réussie');
  return true;
}

testCreateLecteurSimplified();
