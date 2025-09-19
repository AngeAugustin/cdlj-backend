// test-lecteur-creation.js
// Script de test simple pour valider la création de lecteur

const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testCreateLecteur() {
  const formData = new FormData();
  
  // Données de test
  formData.append('nom', 'Test');
  formData.append('prenom', 'Lecteur');
  formData.append('dateNaissance', '1995-01-01');
  formData.append('sexe', 'MASCULIN');
  formData.append('anneeAdhesion', '2020');
  formData.append('niveauScolaire', 'BAC');
  formData.append('contact', '+237 670123456');
  formData.append('contactUrgence', '+237 680123456');
  formData.append('adresse', 'Adresse de test');
  formData.append('gradeId', 'uuid-grade');
  formData.append('vicariatId', 'uuid-vicariat');
  formData.append('paroisseId', 'uuid-paroisse');
  formData.append('email', 'test@example.com');
  formData.append('statut', 'ACTIF');
  
  // Headers
  const headers = {
    'Authorization': 'Bearer YOUR_JWT_TOKEN',
    ...formData.getHeaders()
  };
  
  console.log('FormData configuré pour test de création de lecteur');
  console.log('Headers:', headers);
  console.log('Champs ajoutés:', Object.keys(formData.getBuffer().toString().match(/name="([^"]+)"/g) || []).map(m => m.match(/name="([^"]+)"/)[1]));
  
  // Exemple de requête (nécessite un serveur en cours d'exécution)
  /*
  try {
    const response = await fetch('http://localhost:3000/api/lecteurs', {
      method: 'POST',
      headers,
      body: formData
    });
    
    const result = await response.json();
    console.log('Réponse:', result);
  } catch (error) {
    console.error('Erreur:', error);
  }
  */
}

testCreateLecteur();
