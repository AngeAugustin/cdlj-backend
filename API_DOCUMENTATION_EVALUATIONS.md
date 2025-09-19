# Documentation API - Module Évaluations

## Vue d'ensemble

Le module Évaluations permet de gérer les évaluations des lecteurs lors des activités. Chaque évaluation est liée à une activité spécifique et à un grade particulier, garantissant qu'il n'y a qu'une seule évaluation par grade par activité.

## Modèles de données

### Evaluation
```typescript
interface Evaluation {
  id: string;
  nom: string;
  gradeId: string;
  activiteId: string;
  createdAt: Date;
  updatedAt: Date;
  
  // Relations
  grade: Grade;
  activite: Activite;
  results: EvaluationResult[];
}
```

### EvaluationResult
```typescript
interface EvaluationResult {
  id: string;
  evaluationId: string;
  lecteurId: string;
  note: number | null;
  isValidated: boolean;
  createdAt: Date;
  updatedAt: Date;
  
  // Relations
  evaluation: Evaluation;
  lecteur: Lecteur;
}
```

## Relations importantes

- **Une évaluation = Un grade + Une activité** (contrainte d'unicité)
- **Une évaluation** peut avoir **plusieurs résultats** (un par lecteur participant)
- **Un lecteur** ne peut avoir **qu'un seul résultat** par évaluation
- Les résultats sont créés automatiquement pour tous les lecteurs du grade qui participent à l'activité

## Endpoints API

### 1. Créer une évaluation

**POST** `/evaluations`

**Permissions requises :** `SUPERADMIN` ou `DIOCESAIN`

**Body :**
```json
{
  "nom": "string",
  "gradeId": "string",
  "activiteId": "string"
}
```

**Réponse :**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "nom": "Évaluation de fin d'activité",
    "gradeId": "uuid",
    "activiteId": "uuid",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "grade": {
      "id": "uuid",
      "nom": "Lecteur",
      "niveau": 1,
      "abreviation": "LEC"
    },
    "activite": {
      "id": "uuid",
      "nom": "Formation des lecteurs",
      "statut": "EN_COURS"
    },
    "_count": {
      "results": 15
    }
  }
}
```

**Logique métier :**
- Vérifie que le grade existe
- Vérifie que l'activité existe et est en cours
- Vérifie qu'aucune évaluation n'existe déjà pour ce grade et cette activité
- Crée automatiquement des résultats pour tous les lecteurs du grade qui participent à l'activité (statut de paiement = PAYE)
- Envoie une notification

### 2. Lister les évaluations

**GET** `/evaluations`

**Query parameters :**
- `page` (number, default: 1) : Numéro de page
- `limit` (number, default: 10, max: 100) : Nombre d'éléments par page
- `search` (string) : Recherche par nom d'évaluation
- `sortBy` (string, default: 'createdAt') : Champ de tri
- `sortOrder` (string, default: 'desc') : Ordre de tri ('asc' ou 'desc')
- `gradeId` (string) : Filtrer par grade
- `activiteId` (string) : Filtrer par activité

**Réponse :**
```json
{
  "success": true,
  "data": {
    "data": [
      {
        "id": "uuid",
        "nom": "Évaluation de fin d'activité",
        "gradeId": "uuid",
        "activiteId": "uuid",
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z",
        "grade": {
          "id": "uuid",
          "nom": "Lecteur",
          "niveau": 1,
          "abreviation": "LEC"
        },
        "activite": {
          "id": "uuid",
          "nom": "Formation des lecteurs",
          "statut": "EN_COURS"
        },
        "_count": {
          "results": 15
        },
        "resultsValidated": 12
      }
    ],
    "total": 25,
    "page": 1,
    "limit": 10,
    "totalPages": 3
  }
}
```

### 3. Obtenir une évaluation

**GET** `/evaluations/:id`

**Réponse :**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "nom": "Évaluation de fin d'activité",
    "gradeId": "uuid",
    "activiteId": "uuid",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "grade": {
      "id": "uuid",
      "nom": "Lecteur",
      "niveau": 1,
      "abreviation": "LEC"
    },
    "activite": {
      "id": "uuid",
      "nom": "Formation des lecteurs",
      "statut": "EN_COURS"
    },
    "results": [
      {
        "id": "uuid",
        "note": 15.5,
        "isValidated": true,
        "lecteur": {
          "id": "uuid",
          "nom": "Dupont",
          "prenom": "Jean",
          "paroisse": {
            "id": "uuid",
            "nom": "Sainte Marie"
          },
          "vicariat": {
            "id": "uuid",
            "nom": "Vicariat Central"
          }
        }
      }
    ],
    "statistiques": {
      "totalResults": 15,
      "validatedResults": 12,
      "averageNote": 14.2
    }
  }
}
```

### 4. Mettre à jour une évaluation

**PUT** `/evaluations/:id`

**Permissions requises :** `SUPERADMIN` ou `DIOCESAIN`

**Body :**
```json
{
  "nom": "string",
  "gradeId": "string",
  "activiteId": "string"
}
```

**Réponse :**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "nom": "Évaluation mise à jour",
    "gradeId": "uuid",
    "activiteId": "uuid",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T12:00:00.000Z",
    "grade": {
      "id": "uuid",
      "nom": "Lecteur",
      "niveau": 1,
      "abreviation": "LEC"
    },
    "activite": {
      "id": "uuid",
      "nom": "Formation des lecteurs",
      "statut": "EN_COURS"
    }
  }
}
```

### 5. Supprimer une évaluation

**DELETE** `/evaluations/:id`

**Permissions requises :** `SUPERADMIN` ou `DIOCESAIN`

**Réponse :**
```json
{
  "success": true,
  "message": "Évaluation supprimée avec succès"
}
```

### 6. Valider un résultat d'évaluation

**POST** `/evaluations/validate`

**Permissions requises :** Permission `VALIDATE_EVALUATION`

**Body :**
```json
{
  "evaluationResultId": "string",
  "note": 15.5
}
```

**Réponse :**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "evaluationId": "uuid",
    "lecteurId": "uuid",
    "note": 15.5,
    "isValidated": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T12:00:00.000Z"
  },
  "message": "Note de 15.5 validée pour Dupont Jean"
}
```

### 7. Obtenir les résultats d'une évaluation

**GET** `/evaluations/:id/results`

**Query parameters :**
- `vicariatId` (string) : Filtrer par vicariat
- `paroisseId` (string) : Filtrer par paroisse
- `validated` (boolean) : Filtrer par statut de validation

**Réponse :**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "evaluationId": "uuid",
      "lecteurId": "uuid",
      "note": 15.5,
      "isValidated": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T12:00:00.000Z",
      "lecteur": {
        "id": "uuid",
        "nom": "Dupont",
        "prenom": "Jean",
        "paroisse": {
          "id": "uuid",
          "nom": "Sainte Marie"
        },
        "vicariat": {
          "id": "uuid",
          "nom": "Vicariat Central"
        }
      }
    }
  ]
}
```

## Règles métier

### Création d'évaluation
1. **Contrainte d'unicité** : Une seule évaluation par grade par activité
2. **Activité en cours** : L'activité doit être en statut `EN_COURS`
3. **Création automatique des résultats** : Des résultats sont créés pour tous les lecteurs du grade qui participent à l'activité avec un paiement validé
4. **Notification** : Une notification est envoyée lors de la création

### Validation des résultats
1. **Note obligatoire** : La note doit être comprise entre 0 et 20
2. **Validation unique** : Un résultat ne peut être validé qu'une seule fois
3. **Statut de validation** : Le champ `isValidated` passe à `true` lors de la validation

### Filtrage et tri
1. **Tri par défaut** : Les résultats sont triés par vicariat, puis paroisse, puis nom du lecteur
2. **Filtrage par statut** : Possibilité de filtrer les résultats validés/non validés
3. **Filtrage géographique** : Possibilité de filtrer par vicariat ou paroisse

## Codes d'erreur

| Code | Message | Description |
|------|---------|-------------|
| 400 | Grade non trouvé | Le grade spécifié n'existe pas |
| 400 | Activité non trouvée | L'activité spécifiée n'existe pas |
| 400 | L'activité doit être en cours pour créer une évaluation | L'activité n'est pas en statut EN_COURS |
| 400 | Une évaluation existe déjà pour ce grade et cette activité | Violation de la contrainte d'unicité |
| 400 | Une évaluation existe déjà pour ce grade et cette activité | Tentative de modification vers une combinaison existante |
| 404 | Évaluation non trouvée | L'évaluation spécifiée n'existe pas |
| 404 | Résultat d'évaluation non trouvé | Le résultat spécifié n'existe pas |
| 500 | Erreur lors de la création de l'évaluation | Erreur serveur |
| 500 | Erreur lors de la récupération des évaluations | Erreur serveur |
| 500 | Erreur lors de la récupération de l'évaluation | Erreur serveur |
| 500 | Erreur lors de la mise à jour de l'évaluation | Erreur serveur |
| 500 | Erreur lors de la suppression de l'évaluation | Erreur serveur |
| 500 | Erreur lors de la validation du résultat | Erreur serveur |
| 500 | Erreur lors de la récupération des résultats | Erreur serveur |

## Exemples d'utilisation

### Créer une évaluation pour un grade spécifique
```bash
curl -X POST http://localhost:3000/evaluations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "nom": "Évaluation finale - Formation lecteurs",
    "gradeId": "grade-uuid-1",
    "activiteId": "activite-uuid-1"
  }'
```

### Valider les résultats d'une évaluation
```bash
curl -X POST http://localhost:3000/evaluations/validate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "evaluationResultId": "result-uuid-1",
    "note": 16.5
  }'
```

### Obtenir les résultats non validés d'une évaluation
```bash
curl -X GET "http://localhost:3000/evaluations/evaluation-uuid-1/results?validated=false" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Intégration avec d'autres modules

### Module Activités
- Les évaluations sont liées aux activités
- Seules les activités en cours peuvent avoir des évaluations
- Les participants payés sont automatiquement inclus dans les évaluations

### Module Grades
- Chaque évaluation est spécifique à un grade
- Les lecteurs du grade concerné sont automatiquement inclus
- Contrainte d'unicité par grade par activité

### Module Lecteurs
- Les résultats d'évaluation sont liés aux lecteurs
- Les informations de paroisse et vicariat sont incluses dans les résultats
- Tri automatique par hiérarchie géographique

### Module Notifications
- Notification automatique lors de la création d'évaluation
- Type de notification : `EVALUATION`
