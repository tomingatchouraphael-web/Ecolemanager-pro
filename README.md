# 🏫 École Manager Pro

Application complète de gestion scolaire pour collèges et lycées africains (6ème → Terminale).

## ✨ Fonctionnalités

### 📊 Tableau de bord
- Statistiques en temps réel (élèves, enseignants, classes, taux de réussite)
- Graphiques interactifs (Chart.js) — évolution des moyennes, comparaison classes
- Élèves en difficulté, derniers paiements, absences récentes
- Notifications administratives

### 👨‍🎓 Gestion des Élèves
- CRUD complet avec photo
- Import/Export CSV
- Recherche et filtres avancés (classe, statut, genre)
- Pagination intelligente

### 👨‍🏫 Gestion des Enseignants
- Profils complets avec photo
- Assignation aux matières et classes

### 🏫 Gestion des Classes
- Collège (6ème → 3ème) et Lycée (2nde → Terminale)
- Vue détaillée: liste élèves, matières, taux de remplissage

### 📚 Gestion des Matières
- Coefficients personnalisables
- Assignation des enseignants

### 📝 Gestion des Notes
- Structure: 6 séquences → 3 trimestres → résultat annuel
- Calculs automatiques: moyennes pondérées, rang, appréciation
- Tableau de saisie rapide (navigation clavier)
- Vue résumé et classement

### 💳 Paiements Mobile Money
- MTN MoMo, Orange Money, Espèces, Virement
- Suivi insolvables, historique complet

### 📅 Gestion des Absences
- Marquage de présence en masse par classe
- Statuts: Présent, Absent, Retard, Excusé
- Statistiques et export

### 👨‍👩‍👧 Espace Parents
- Connexion par matricule + code parent
- Consultation des notes et bulletins
- Gestion des comptes (admin)

### 📄 Bulletins & Rapports
- Bulletins PDF professionnels (par séquence, trimestre, annuel)
- Rapports: liste élèves, insolvables, résultats, classements
- Export CSV universel

### ⚙️ Paramètres
- Informations école (nom, logo, directeur...)
- Règles d'appréciation dynamiques (modifiables)
- Années scolaires multiples
- Sauvegarde/Restauration JSON
- Thème clair/sombre

## 🏗 Structure Académique

```
Année Scolaire
├── Trimestre 1
│   ├── Séquence 1
│   └── Séquence 2
├── Trimestre 2
│   ├── Séquence 3
│   └── Séquence 4
└── Trimestre 3
    ├── Séquence 5
    └── Séquence 6
```

### Formules de calcul
- **Moy. Séquence** = Σ(note × coeff) / Σ(coefficients)
- **Moy. Trimestre** = (Moy. Séq.1 + Moy. Séq.2) / 2
- **Moy. Annuelle** = (T1 + T2 + T3) / 3

## 🛠 Technologies

| Technologie | Usage |
|---|---|
| HTML5 | Structure |
| CSS3 + Variables CSS | Styles (Tailwind-inspired) |
| JavaScript (ES6+) | Logique métier |
| IndexedDB | Stockage offline |
| Chart.js 4.x | Graphiques |
| jsPDF 2.x | Génération bulletins PDF |
| Service Worker | PWA / Offline |

## 📁 Structure du Projet

```
school-manager/
├── index.html              # Application SPA principale
├── vercel.json             # Config déploiement Vercel
├── css/
│   └── style.css           # Styles complets (~1500 lignes)
├── js/
│   ├── database.js         # IndexedDB + schéma + seed
│   ├── app.js              # Core: état, routeur, utilitaires
│   ├── dashboard.js        # Tableau de bord + graphiques
│   ├── students.js         # Gestion élèves
│   ├── teachers.js         # Enseignants + Classes + Matières
│   ├── grades.js           # Notes + calculs académiques
│   ├── payments.js         # Paiements + Absences + Parents
│   └── reports.js          # Bulletins PDF + Rapports + Paramètres
└── pwa/
    ├── manifest.json       # Config PWA
    └── service-worker.js   # Offline + cache
```

## 🚀 Déploiement Vercel

### Option 1: Via Vercel CLI
```bash
npm i -g vercel
cd school-manager
vercel --prod
```

### Option 2: Via GitHub
1. Pousser le projet sur GitHub
2. Importer dans Vercel
3. Framework: **Other** (pas de build)
4. Output Directory: `.`
5. Déployer!

### Option 3: Drag & Drop
1. Zipper le dossier `school-manager/`
2. Aller sur [vercel.com](https://vercel.com)
3. Glisser-déposer le zip

## 💻 Utilisation Locale

```bash
# Servir localement (Node.js)
npx serve school-manager

# Ou avec Python
cd school-manager
python -m http.server 8080

# Ouvrir http://localhost:8080
```

> ⚠️ Ne pas ouvrir `index.html` directement via `file://` — utiliser un serveur local pour IndexedDB et Service Worker.

## 📱 PWA - Installation Mobile

1. Ouvrir l'application dans Chrome/Safari mobile
2. Cliquer sur "Ajouter à l'écran d'accueil"
3. L'app s'installe comme une application native
4. Fonctionne **hors-ligne** grâce au Service Worker

## ⌨️ Raccourcis Clavier

| Raccourci | Action |
|---|---|
| `Ctrl + K` | Ouvrir la recherche globale |
| `Ctrl + 1` | Dashboard |
| `Ctrl + 2` | Élèves |
| `Ctrl + 3` | Enseignants |
| `Ctrl + 4` | Notes |
| `Ctrl + 5` | Paiements |

## 🔧 Configuration Initiale

Au premier lancement, l'application crée automatiquement:
- Une année scolaire courante
- 14 classes (6ème A/B → Terminale A/B)
- Les matières par niveau (avec coefficients)
- Les règles d'appréciation par défaut

## 🌐 Optimisation Connexion Faible

- Toutes les données stockées dans IndexedDB (local)
- Service Worker met en cache les ressources statiques
- Pas de dépendance réseau pour les opérations courantes
- Synchronisation silencieuse à la reconnexion

## 📊 Appréciations par Défaut

| Note | Appréciation |
|---|---|
| 18–20 | 🏆 Exceptionnel |
| 16–17.99 | ⭐ Excellent travail |
| 14–15.99 | 👍 Très bon travail |
| 12–13.99 | ✅ Bon travail |
| 10–11.99 | 📚 Travail satisfaisant |
| 8–9.99 | ⚠️ Travail insuffisant |
| 0–7.99 | ❌ Doit fournir plus d'efforts |

## 📝 Licence

MIT — Libre d'utilisation, modification et distribution.

---

*Développé pour les établissements scolaires africains • École Manager Pro v1.0.0*
