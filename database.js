/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Module Base de Données IndexedDB
 * Gestion du stockage local offline-first
 * Version 1.0.0
 * ============================================================
 */

'use strict';

const DB_NAME = 'EcoleManagerPro';
const DB_VERSION = 1;

/**
 * SchoolDB - Gestionnaire principal de la base de données IndexedDB
 * Gère toutes les opérations CRUD pour l'application scolaire
 */
const SchoolDB = {
  db: null,

  /**
   * Stores (tables) de la base de données
   */
  STORES: {
    SETTINGS: 'settings',
    SCHOOL: 'school',
    CLASSES: 'classes',
    STUDENTS: 'students',
    TEACHERS: 'teachers',
    SUBJECTS: 'subjects',
    GRADES: 'grades',
    ATTENDANCE: 'attendance',
    PAYMENTS: 'payments',
    PARENTS: 'parents',
    MESSAGES: 'messages',
    ACADEMIC_YEARS: 'academic_years',
    NOTIFICATIONS: 'notifications',
    REPORTS: 'reports',
    APPRECIATIONS: 'appreciations',
  },

  /**
   * Initialise la connexion à la base de données IndexedDB
   * @returns {Promise} Résout avec l'instance de la DB
   */
  init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      // Création/mise à jour du schéma
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        console.log('📦 Mise à jour du schéma de la base de données...');

        // Store: settings - Configuration de l'application
        if (!db.objectStoreNames.contains(this.STORES.SETTINGS)) {
          db.createObjectStore(this.STORES.SETTINGS, { keyPath: 'key' });
        }

        // Store: school - Informations de l'école
        if (!db.objectStoreNames.contains(this.STORES.SCHOOL)) {
          db.createObjectStore(this.STORES.SCHOOL, { keyPath: 'id' });
        }

        // Store: academic_years - Années scolaires
        if (!db.objectStoreNames.contains(this.STORES.ACADEMIC_YEARS)) {
          const yearStore = db.createObjectStore(this.STORES.ACADEMIC_YEARS, {
            keyPath: 'id',
            autoIncrement: true
          });
          yearStore.createIndex('year', 'year', { unique: true });
          yearStore.createIndex('active', 'active', { unique: false });
        }

        // Store: classes - Classes scolaires
        if (!db.objectStoreNames.contains(this.STORES.CLASSES)) {
          const classStore = db.createObjectStore(this.STORES.CLASSES, {
            keyPath: 'id',
            autoIncrement: true
          });
          classStore.createIndex('name', 'name', { unique: false });
          classStore.createIndex('level', 'level', { unique: false });
          classStore.createIndex('yearId', 'yearId', { unique: false });
        }

        // Store: students - Élèves
        if (!db.objectStoreNames.contains(this.STORES.STUDENTS)) {
          const studentStore = db.createObjectStore(this.STORES.STUDENTS, {
            keyPath: 'id',
            autoIncrement: true
          });
          studentStore.createIndex('matricule', 'matricule', { unique: true });
          studentStore.createIndex('classId', 'classId', { unique: false });
          studentStore.createIndex('yearId', 'yearId', { unique: false });
          studentStore.createIndex('lastName', 'lastName', { unique: false });
          studentStore.createIndex('status', 'status', { unique: false });
          studentStore.createIndex('gender', 'gender', { unique: false });
        }

        // Store: teachers - Enseignants
        if (!db.objectStoreNames.contains(this.STORES.TEACHERS)) {
          const teacherStore = db.createObjectStore(this.STORES.TEACHERS, {
            keyPath: 'id',
            autoIncrement: true
          });
          teacherStore.createIndex('email', 'email', { unique: false });
          teacherStore.createIndex('lastName', 'lastName', { unique: false });
        }

        // Store: subjects - Matières
        if (!db.objectStoreNames.contains(this.STORES.SUBJECTS)) {
          const subjectStore = db.createObjectStore(this.STORES.SUBJECTS, {
            keyPath: 'id',
            autoIncrement: true
          });
          subjectStore.createIndex('classId', 'classId', { unique: false });
          subjectStore.createIndex('teacherId', 'teacherId', { unique: false });
          subjectStore.createIndex('name', 'name', { unique: false });
        }

        // Store: grades - Notes des élèves
        if (!db.objectStoreNames.contains(this.STORES.GRADES)) {
          const gradeStore = db.createObjectStore(this.STORES.GRADES, {
            keyPath: 'id',
            autoIncrement: true
          });
          gradeStore.createIndex('studentId', 'studentId', { unique: false });
          gradeStore.createIndex('subjectId', 'subjectId', { unique: false });
          gradeStore.createIndex('classId', 'classId', { unique: false });
          gradeStore.createIndex('sequence', 'sequence', { unique: false });
          gradeStore.createIndex('yearId', 'yearId', { unique: false });
          // Index composite pour récupérer notes par élève/matière/séquence
          gradeStore.createIndex('student_subject_seq', ['studentId', 'subjectId', 'sequence'], { unique: false });
        }

        // Store: attendance - Présences/Absences
        if (!db.objectStoreNames.contains(this.STORES.ATTENDANCE)) {
          const attendStore = db.createObjectStore(this.STORES.ATTENDANCE, {
            keyPath: 'id',
            autoIncrement: true
          });
          attendStore.createIndex('studentId', 'studentId', { unique: false });
          attendStore.createIndex('date', 'date', { unique: false });
          attendStore.createIndex('classId', 'classId', { unique: false });
          attendStore.createIndex('subjectId', 'subjectId', { unique: false });
        }

        // Store: payments - Paiements
        if (!db.objectStoreNames.contains(this.STORES.PAYMENTS)) {
          const payStore = db.createObjectStore(this.STORES.PAYMENTS, {
            keyPath: 'id',
            autoIncrement: true
          });
          payStore.createIndex('studentId', 'studentId', { unique: false });
          payStore.createIndex('date', 'date', { unique: false });
          payStore.createIndex('status', 'status', { unique: false });
          payStore.createIndex('yearId', 'yearId', { unique: false });
        }

        // Store: parents - Comptes parents
        if (!db.objectStoreNames.contains(this.STORES.PARENTS)) {
          const parentStore = db.createObjectStore(this.STORES.PARENTS, {
            keyPath: 'id',
            autoIncrement: true
          });
          parentStore.createIndex('studentId', 'studentId', { unique: false });
          parentStore.createIndex('code', 'code', { unique: true });
        }

        // Store: messages - Messages
        if (!db.objectStoreNames.contains(this.STORES.MESSAGES)) {
          const msgStore = db.createObjectStore(this.STORES.MESSAGES, {
            keyPath: 'id',
            autoIncrement: true
          });
          msgStore.createIndex('recipientId', 'recipientId', { unique: false });
          msgStore.createIndex('date', 'date', { unique: false });
          msgStore.createIndex('type', 'type', { unique: false });
        }

        // Store: notifications - Notifications système
        if (!db.objectStoreNames.contains(this.STORES.NOTIFICATIONS)) {
          const notifStore = db.createObjectStore(this.STORES.NOTIFICATIONS, {
            keyPath: 'id',
            autoIncrement: true
          });
          notifStore.createIndex('read', 'read', { unique: false });
          notifStore.createIndex('date', 'date', { unique: false });
        }

        // Store: appreciations - Règles d'appréciations
        if (!db.objectStoreNames.contains(this.STORES.APPRECIATIONS)) {
          db.createObjectStore(this.STORES.APPRECIATIONS, {
            keyPath: 'id',
            autoIncrement: true
          });
        }

        console.log('✅ Schéma de la base de données créé avec succès');
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        console.log('✅ Base de données IndexedDB initialisée');

        // Écouter les erreurs de version
        this.db.onerror = (err) => {
          console.error('❌ Erreur DB:', err);
        };

        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('❌ Erreur ouverture DB:', event.target.error);
        reject(event.target.error);
      };

      request.onblocked = () => {
        console.warn('⚠️ Base de données bloquée - fermez les autres onglets');
      };
    });
  },

  /**
   * Transaction helper - Effectue une transaction sur un ou plusieurs stores
   * @param {string|string[]} stores - Nom(s) du/des store(s)
   * @param {string} mode - 'readonly' ou 'readwrite'
   * @returns {IDBTransaction}
   */
  transaction(stores, mode = 'readonly') {
    if (!this.db) throw new Error('Base de données non initialisée');
    const storeNames = Array.isArray(stores) ? stores : [stores];
    return this.db.transaction(storeNames, mode);
  },

  /**
   * Ajoute un enregistrement dans un store
   * @param {string} storeName - Nom du store
   * @param {Object} data - Données à insérer
   * @returns {Promise<number>} L'ID de l'enregistrement créé
   */
  add(storeName, data) {
    return new Promise((resolve, reject) => {
      // Ajouter métadonnées de création
      const record = {
        ...data,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const tx = this.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.add(record);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Met à jour un enregistrement existant
   * @param {string} storeName - Nom du store
   * @param {Object} data - Données avec l'ID
   * @returns {Promise}
   */
  put(storeName, data) {
    return new Promise((resolve, reject) => {
      const record = {
        ...data,
        updatedAt: new Date().toISOString(),
      };

      const tx = this.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.put(record);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Récupère un enregistrement par son ID
   * @param {string} storeName - Nom du store
   * @param {number|string} id - ID de l'enregistrement
   * @returns {Promise<Object>}
   */
  get(storeName, id) {
    return new Promise((resolve, reject) => {
      const tx = this.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Récupère tous les enregistrements d'un store
   * @param {string} storeName - Nom du store
   * @returns {Promise<Array>}
   */
  getAll(storeName) {
    return new Promise((resolve, reject) => {
      const tx = this.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Récupère des enregistrements par index
   * @param {string} storeName - Nom du store
   * @param {string} indexName - Nom de l'index
   * @param {*} value - Valeur à rechercher
   * @returns {Promise<Array>}
   */
  getByIndex(storeName, indexName, value) {
    return new Promise((resolve, reject) => {
      const tx = this.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(value);

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Récupère le premier enregistrement par index
   * @param {string} storeName - Nom du store
   * @param {string} indexName - Nom de l'index
   * @param {*} value - Valeur à rechercher
   * @returns {Promise<Object>}
   */
  getOneByIndex(storeName, indexName, value) {
    return new Promise((resolve, reject) => {
      const tx = this.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.get(value);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Supprime un enregistrement par son ID
   * @param {string} storeName - Nom du store
   * @param {number|string} id - ID de l'enregistrement
   * @returns {Promise}
   */
  delete(storeName, id) {
    return new Promise((resolve, reject) => {
      const tx = this.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.delete(id);

      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Vide complètement un store
   * @param {string} storeName - Nom du store
   * @returns {Promise}
   */
  clear(storeName) {
    return new Promise((resolve, reject) => {
      const tx = this.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.clear();

      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Compte le nombre d'enregistrements dans un store
   * @param {string} storeName - Nom du store
   * @returns {Promise<number>}
   */
  count(storeName) {
    return new Promise((resolve, reject) => {
      const tx = this.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.count();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Recherche des enregistrements avec filtre
   * @param {string} storeName - Nom du store
   * @param {Function} filterFn - Fonction de filtre
   * @returns {Promise<Array>}
   */
  async filter(storeName, filterFn) {
    const all = await this.getAll(storeName);
    return all.filter(filterFn);
  },

  /**
   * Récupère une valeur de paramètre
   * @param {string} key - Clé du paramètre
   * @returns {Promise<*>}
   */
  async getSetting(key) {
    const setting = await this.get(this.STORES.SETTINGS, key);
    return setting ? setting.value : null;
  },

  /**
   * Sauvegarde une valeur de paramètre
   * @param {string} key - Clé du paramètre
   * @param {*} value - Valeur
   * @returns {Promise}
   */
  async setSetting(key, value) {
    return this.put(this.STORES.SETTINGS, { key, value });
  },

  /**
   * Exporte toutes les données de la DB (pour backup)
   * @returns {Promise<Object>}
   */
  async exportAll() {
    const data = {};
    for (const storeName of Object.values(this.STORES)) {
      data[storeName] = await this.getAll(storeName);
    }
    return data;
  },

  /**
   * Importe des données dans la DB
   * @param {Object} data - Données à importer
   * @returns {Promise}
   */
  async importAll(data) {
    for (const [storeName, records] of Object.entries(data)) {
      if (Object.values(this.STORES).includes(storeName)) {
        await this.clear(storeName);
        for (const record of records) {
          await this.put(storeName, record);
        }
      }
    }
  }
};

// ============================================================
// SEED DATA - Données initiales par défaut
// ============================================================
const SeedData = {
  /**
   * Initialise les données par défaut si la DB est vide
   */
  async initialize() {
    try {
      // Vérifier si déjà initialisé
      const initialized = await SchoolDB.getSetting('initialized');
      if (initialized) {
        console.log('ℹ️ Base de données déjà initialisée');
        return;
      }

      console.log('🌱 Initialisation des données par défaut...');

      // Créer l'année scolaire courante
      const currentYear = this.getCurrentAcademicYear();
      const yearId = await SchoolDB.add(SchoolDB.STORES.ACADEMIC_YEARS, {
        year: currentYear,
        label: `Année scolaire ${currentYear}`,
        active: true,
        startDate: `${currentYear.split('-')[0]}-09-01`,
        endDate: `${currentYear.split('-')[1]}-07-31`,
      });

      // Créer les informations de l'école
      await SchoolDB.put(SchoolDB.STORES.SCHOOL, {
        id: 1,
        name: 'Collège-Lycée Excellence Africaine',
        shortName: 'CLEA',
        address: 'Quartier Bastos, Yaoundé, Cameroun',
        phone: '+237 222 000 000',
        email: 'contact@clea.edu.cm',
        website: 'www.clea.edu.cm',
        director: 'M. Jean-Baptiste NKOMO',
        motto: 'L\'excellence au service du peuple',
        logo: null,
        region: 'Centre',
        city: 'Yaoundé',
        country: 'Cameroun',
        currency: 'FCFA',
        schoolFee: 150000,
      });

      // Créer les appréciations par défaut
      await this.createDefaultAppreciations();

      // Créer les classes par défaut
      const classIds = await this.createDefaultClasses(yearId);

      // Créer les matières par défaut
      await this.createDefaultSubjects(classIds, yearId);

      // Paramètre d'initialisation
      await SchoolDB.setSetting('initialized', true);
      await SchoolDB.setSetting('theme', 'light');
      await SchoolDB.setSetting('language', 'fr');
      await SchoolDB.setSetting('activeYear', yearId);
      await SchoolDB.setSetting('version', '1.0.0');

      console.log('✅ Données initiales créées avec succès');

    } catch (error) {
      console.error('❌ Erreur initialisation données:', error);
    }
  },

  /**
   * Calcule l'année scolaire courante
   * @returns {string} Ex: "2024-2025"
   */
  getCurrentAcademicYear() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1; // 1-12
    // L'année scolaire commence en septembre
    if (month >= 9) {
      return `${year}-${year + 1}`;
    } else {
      return `${year - 1}-${year}`;
    }
  },

  /**
   * Crée les appréciations par défaut
   */
  async createDefaultAppreciations() {
    const appreciations = [
      { minGrade: 18, maxGrade: 20, label: 'Exceptionnel', color: '#1E8449', emoji: '🏆' },
      { minGrade: 16, maxGrade: 17.99, label: 'Excellent travail', color: '#27AE60', emoji: '⭐' },
      { minGrade: 14, maxGrade: 15.99, label: 'Très bon travail', color: '#2E86C1', emoji: '👍' },
      { minGrade: 12, maxGrade: 13.99, label: 'Bon travail', color: '#1B4F72', emoji: '✅' },
      { minGrade: 10, maxGrade: 11.99, label: 'Travail satisfaisant', color: '#F39C12', emoji: '📚' },
      { minGrade: 8, maxGrade: 9.99, label: 'Travail insuffisant', color: '#E67E22', emoji: '⚠️' },
      { minGrade: 0, maxGrade: 7.99, label: 'Doit fournir plus d\'efforts', color: '#E74C3C', emoji: '❌' },
    ];

    for (const appr of appreciations) {
      await SchoolDB.add(SchoolDB.STORES.APPRECIATIONS, appr);
    }
  },

  /**
   * Crée les classes par défaut
   * @param {number} yearId - ID de l'année scolaire
   * @returns {Object} Map des IDs de classes créées
   */
  async createDefaultClasses(yearId) {
    const classes = [
      // Collège
      { name: '6ème A', level: '6ème', section: 'A', maxStudents: 45, order: 1 },
      { name: '6ème B', level: '6ème', section: 'B', maxStudents: 45, order: 2 },
      { name: '5ème A', level: '5ème', section: 'A', maxStudents: 45, order: 3 },
      { name: '5ème B', level: '5ème', section: 'B', maxStudents: 45, order: 4 },
      { name: '4ème A', level: '4ème', section: 'A', maxStudents: 45, order: 5 },
      { name: '4ème B', level: '4ème', section: 'B', maxStudents: 45, order: 6 },
      { name: '3ème A', level: '3ème', section: 'A', maxStudents: 45, order: 7 },
      { name: '3ème B', level: '3ème', section: 'B', maxStudents: 45, order: 8 },
      // Lycée
      { name: '2nde A', level: '2nde', section: 'A', maxStudents: 50, order: 9 },
      { name: '2nde B', level: '2nde', section: 'B', maxStudents: 50, order: 10 },
      { name: '1ère A', level: '1ère', section: 'A', maxStudents: 50, order: 11 },
      { name: '1ère B', level: '1ère', section: 'B', maxStudents: 50, order: 12 },
      { name: 'Tle A', level: 'Terminale', section: 'A', maxStudents: 50, order: 13 },
      { name: 'Tle B', level: 'Terminale', section: 'B', maxStudents: 50, order: 14 },
    ];

    const ids = {};
    for (const cls of classes) {
      const id = await SchoolDB.add(SchoolDB.STORES.CLASSES, { ...cls, yearId });
      ids[cls.name] = id;
    }
    return ids;
  },

  /**
   * Crée les matières par défaut selon les niveaux
   * @param {Object} classIds - Map des IDs de classes
   * @param {number} yearId - ID de l'année scolaire
   */
  async createDefaultSubjects(classIds, yearId) {
    // Matières du collège (6ème - 3ème)
    const collegeSubjects = [
      { name: 'Mathématiques', coefficient: 3, shortName: 'MATHS' },
      { name: 'Français', coefficient: 3, shortName: 'FR' },
      { name: 'Anglais', coefficient: 2, shortName: 'ANG' },
      { name: 'Sciences Naturelles', coefficient: 2, shortName: 'SVT' },
      { name: 'Physique-Chimie', coefficient: 2, shortName: 'PC' },
      { name: 'Histoire-Géographie', coefficient: 2, shortName: 'HG' },
      { name: 'Éducation Civique', coefficient: 1, shortName: 'EC' },
      { name: 'Éducation Physique', coefficient: 1, shortName: 'EPS' },
      { name: 'Arts Plastiques', coefficient: 1, shortName: 'ARTS' },
      { name: 'Informatique', coefficient: 1, shortName: 'INFO' },
    ];

    // Matières du lycée (2nde - Tle)
    const lyceeSubjects = [
      { name: 'Mathématiques', coefficient: 5, shortName: 'MATHS' },
      { name: 'Français', coefficient: 4, shortName: 'FR' },
      { name: 'Anglais', coefficient: 3, shortName: 'ANG' },
      { name: 'Sciences Naturelles', coefficient: 4, shortName: 'SVT' },
      { name: 'Physique-Chimie', coefficient: 4, shortName: 'PC' },
      { name: 'Histoire-Géographie', coefficient: 3, shortName: 'HG' },
      { name: 'Philosophie', coefficient: 2, shortName: 'PHILO' },
      { name: 'Éducation Physique', coefficient: 1, shortName: 'EPS' },
      { name: 'Informatique', coefficient: 2, shortName: 'INFO' },
    ];

    const collegeClasses = ['6ème A', '6ème B', '5ème A', '5ème B', '4ème A', '4ème B', '3ème A', '3ème B'];
    const lyceeClasses = ['2nde A', '2nde B', '1ère A', '1ère B', 'Tle A', 'Tle B'];

    // Ajouter matières collège
    for (const className of collegeClasses) {
      const classId = classIds[className];
      if (!classId) continue;
      for (const subject of collegeSubjects) {
        await SchoolDB.add(SchoolDB.STORES.SUBJECTS, {
          ...subject,
          classId,
          yearId,
          teacherId: null,
        });
      }
    }

    // Ajouter matières lycée
    for (const className of lyceeClasses) {
      const classId = classIds[className];
      if (!classId) continue;
      for (const subject of lyceeSubjects) {
        await SchoolDB.add(SchoolDB.STORES.SUBJECTS, {
          ...subject,
          classId,
          yearId,
          teacherId: null,
        });
      }
    }
  }
};

// Export global
window.SchoolDB = SchoolDB;
window.SeedData = SeedData;
