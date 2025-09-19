#!/usr/bin/env node

/**
 * Script de test pour la création d'utilisateur avec vicariat et paroisse obligatoires
 * Usage: node test-user-creation.js
 */

const API_BASE_URL = 'http://localhost:3000/api';

// Test de création d'utilisateur avec vicariat et paroisse
async function testUserCreation() {
  console.log('🧪 Test de création d\'utilisateur avec vicariat et paroisse obligatoires\n');

  try {
    // 1. Test de récupération des options de création
    console.log('📋 1. Récupération des options de création...');
    const optionsResponse = await fetch(`${API_BASE_URL}/users/creation-options`, {
      headers: {
        'Authorization': 'Bearer YOUR_TOKEN_HERE', // Remplacer par un vrai token
        'Content-Type': 'application/json'
      }
    });

    if (optionsResponse.ok) {
      const options = await optionsResponse.json();
      console.log('✅ Options récupérées:', JSON.stringify(options, null, 2));
    } else {
      console.log('❌ Erreur lors de la récupération des options:', optionsResponse.status);
    }

    // 2. Test de création sans vicariat/paroisse (doit échouer)
    console.log('\n🚫 2. Test de création sans vicariat/paroisse (doit échouer)...');
    const invalidUserResponse = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer YOUR_TOKEN_HERE', // Remplacer par un vrai token
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nom: 'Test',
        prenom: 'User',
        email: 'test.user@example.com',
        password: 'password123',
        telephone: '22961123456',
        roles: ['PAROISSIAL']
        // vicariatId et paroisseId manquants intentionnellement
      })
    });

    const invalidResult = await invalidUserResponse.json();
    if (!invalidUserResponse.ok) {
      console.log('✅ Échec attendu:', invalidResult.error);
    } else {
      console.log('❌ La création aurait dû échouer');
    }

    // 3. Test de création avec des données valides
    console.log('\n✅ 3. Test de création avec vicariat/paroisse valides...');
    const validUserResponse = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer YOUR_TOKEN_HERE', // Remplacer par un vrai token
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nom: 'Dupont',
        prenom: 'Jean',
        email: 'jean.dupont@example.com',
        password: 'password123',
        telephone: '22961123456',
        roles: ['PAROISSIAL'],
        vicariatId: 'VICARIAT_ID_VALIDE', // Remplacer par un ID valide
        paroisseId: 'PAROISSE_ID_VALIDE'  // Remplacer par un ID valide
      })
    });

    const validResult = await validUserResponse.json();
    if (validUserResponse.ok) {
      console.log('✅ Utilisateur créé avec succès:', validResult.data.id);
    } else {
      console.log('❌ Échec de la création:', validResult.error);
    }

    // 4. Test avec paroisse qui n'appartient pas au vicariat
    console.log('\n🚫 4. Test avec paroisse incorrecte (doit échouer)...');
    const mismatchResponse = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer YOUR_TOKEN_HERE', // Remplacer par un vrai token
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nom: 'Martin',
        prenom: 'Paul',
        email: 'paul.martin@example.com',
        password: 'password123',
        telephone: '22961987654',
        roles: ['VICARIAL'],
        vicariatId: 'VICARIAT_ID_VALIDE',
        paroisseId: 'PAROISSE_ID_AUTRE_VICARIAT' // Paroisse d'un autre vicariat
      })
    });

    const mismatchResult = await mismatchResponse.json();
    if (!mismatchResponse.ok) {
      console.log('✅ Échec attendu pour paroisse incorrecte:', mismatchResult.error);
    } else {
      console.log('❌ La création aurait dû échouer');
    }

  } catch (error) {
    console.error('❌ Erreur pendant les tests:', error.message);
  }
}

// Instructions pour l'utilisation
console.log(`
📝 INSTRUCTIONS POUR UTILISER CE SCRIPT DE TEST:

1. Démarrer le serveur backend:
   npm run dev

2. Récupérer un token d'authentification valide
   (via POST /api/auth/login)

3. Remplacer dans ce script:
   - YOUR_TOKEN_HERE par votre token
   - VICARIAT_ID_VALIDE par un ID de vicariat existant
   - PAROISSE_ID_VALIDE par un ID de paroisse existant
   - PAROISSE_ID_AUTRE_VICARIAT par un ID de paroisse d'un autre vicariat

4. Exécuter le script:
   node test-user-creation.js

🎯 TESTS EFFECTUÉS:
   ✓ Récupération des options de création
   ✓ Échec attendu sans vicariat/paroisse
   ✓ Création réussie avec données valides
   ✓ Échec attendu avec paroisse incorrecte
`);

// Décommenter pour exécuter les tests
// testUserCreation();
