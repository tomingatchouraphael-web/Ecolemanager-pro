/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Module Principal
 * Point d'entrée de l'application, utilitaires globaux
 * Version 1.0.0
 * ============================================================
 */

'use strict';

// ============================================================
// APPLICATION STATE - État global de l'application
// ============================================================
const AppState = {
  currentUser: null,
  activeYear: null,
  activeYearId: null,
  school: null,
  theme: 'light',
  sidebarCollapsed: false,
  mobileOpen: false,
  online: navigator.onLine,
  loading: false,
  notifications: [],
  currentPage: 'dashboard',
};

// ============================================================
// APP CONFIG - Configuration de l'application
// ============================================================
const AppConfig = {
  APP_NAME: 'École Manager Pro',
  VERSION: '1.0.0',
  SEQUENCES: [1, 2, 3, 4, 5, 6],
  TRIMESTERS: {
    1: { sequences: [1, 2], label: '1er Trimestre' },
    2: { sequences: [3, 4], label: '2ème Trimestre' },
    3: { sequences: [5, 6], label: '3ème Trimestre' },
  },
  LEVELS: {
    college: ['6ème', '5ème', '4ème', '3ème'],
    lycee: ['2nde', '1ère', 'Terminale'],
  },
  GENDERS: { M: 'Masculin', F: 'Féminin' },
  PAYMENT_MODES: {
    cash: 'Espèces',
    mtn: 'MTN MoMo',
    orange: 'Orange Money',
    bank: 'Virement Bancaire',
  },
  ATTENDANCE_STATUS: {
    present: { label: 'Présent', color: 'success', icon: '✓' },
    absent: { label: 'Absent', color: 'danger', icon: '✗' },
    late: { label: 'En retard', color: 'warning', icon: '~' },
    excused: { label: 'Excusé', color: 'info', icon: 'E' },
  },
  STUDENT_STATUS: {
    active: { label: 'Actif', badge: 'badge-success' },
    inactive: { label: 'Inactif', badge: 'badge-gray' },
    transferred: { label: 'Transféré', badge: 'badge-warning' },
    excluded: { label: 'Exclu', badge: 'badge-danger' },
  },
  PAYMENT_STATUS: {
    paid: { label: 'Payé', badge: 'badge-success' },
    partial: { label: 'Partiel', badge: 'badge-warning' },
    unpaid: { label: 'Non payé', badge: 'badge-danger' },
  },
};

// ============================================================
// ACADEMIC UTILS - Utilitaires académiques
// ============================================================
const AcademicUtils = {
  /**
   * Calcule la moyenne pondérée pour une séquence
   * @param {Array} grades - Tableau { note, coefficient }
   * @returns {number|null} Moyenne arrondie à 2 décimales
   */
  calculateSequenceAverage(grades) {
    if (!grades || grades.length === 0) return null;
    const validGrades = grades.filter(g => g.note !== null && g.note !== undefined && g.coefficient > 0);
    if (validGrades.length === 0) return null;
    const totalPoints = validGrades.reduce((sum, g) => sum + (parseFloat(g.note) * parseInt(g.coefficient)), 0);
    const totalCoeff = validGrades.reduce((sum, g) => sum + parseInt(g.coefficient), 0);
    if (totalCoeff === 0) return null;
    return Math.round((totalPoints / totalCoeff) * 100) / 100;
  },

  /**
   * Calcule la moyenne trimestrielle
   * @param {number} seq1 - Moyenne séquence 1
   * @param {number} seq2 - Moyenne séquence 2
   * @returns {number|null}
   */
  calculateTrimesterAverage(seq1, seq2) {
    if (seq1 === null && seq2 === null) return null;
    if (seq1 === null) return seq2;
    if (seq2 === null) return seq1;
    return Math.round(((seq1 + seq2) / 2) * 100) / 100;
  },

  /**
   * Calcule la moyenne annuelle
   * @param {number} t1 - Moyenne trimestre 1
   * @param {number} t2 - Moyenne trimestre 2
   * @param {number} t3 - Moyenne trimestre 3
   * @returns {number|null}
   */
  calculateAnnualAverage(t1, t2, t3) {
    const valid = [t1, t2, t3].filter(t => t !== null && t !== undefined);
    if (valid.length === 0) return null;
    const sum = valid.reduce((a, b) => a + b, 0);
    return Math.round((sum / valid.length) * 100) / 100;
  },

  /**
   * Détermine le trimestre d'une séquence
   * @param {number} sequence - Numéro de séquence (1-6)
   * @returns {number} Numéro du trimestre (1-3)
   */
  getTrimestrFromSequence(sequence) {
    if (sequence <= 2) return 1;
    if (sequence <= 4) return 2;
    return 3;
  },

  /**
   * Détermine les séquences d'un trimestre
   * @param {number} trimester - Numéro du trimestre
   * @returns {number[]} Liste des séquences
   */
  getSequencesFromTrimester(trimester) {
    return AppConfig.TRIMESTERS[trimester]?.sequences || [];
  },

  /**
   * Calcule le rang d'un élève dans sa classe
   * @param {number} average - Moyenne de l'élève
   * @param {Array} allAverages - Toutes les moyennes de la classe
   * @returns {number} Rang (1 = premier)
   */
  calculateRank(average, allAverages) {
    if (average === null || average === undefined) return null;
    const higher = allAverages.filter(a => a !== null && a > average).length;
    return higher + 1;
  },

  /**
   * Calcule l'appréciation selon la note
   * @param {number} grade - Note
   * @param {Array} appreciations - Règles d'appréciation
   * @returns {Object} Appréciation correspondante
   */
  getAppreciation(grade, appreciations) {
    if (grade === null || grade === undefined) return null;
    const sorted = [...appreciations].sort((a, b) => b.minGrade - a.minGrade);
    return sorted.find(a => grade >= a.minGrade) || sorted[sorted.length - 1];
  },

  /**
   * Détermine si un élève est en difficulté
   * @param {number} average - Moyenne de l'élève
   * @param {number} absences - Nombre d'absences
   * @param {number} threshold - Seuil de difficulté (défaut: 10)
   * @param {number} absenceThreshold - Seuil absences (défaut: 5)
   * @returns {boolean}
   */
  isStudentInDifficulty(average, absences = 0, threshold = 10, absenceThreshold = 5) {
    return (average !== null && average < threshold) || absences >= absenceThreshold;
  },

  /**
   * Calcule les statistiques d'une classe pour une séquence
   * @param {Array} averages - Tableau des moyennes
   * @returns {Object} Stats: min, max, mean, successRate, count
   */
  calculateClassStats(averages) {
    const valid = averages.filter(a => a !== null && a !== undefined);
    if (valid.length === 0) return { min: 0, max: 0, mean: 0, successRate: 0, count: 0 };
    const sum = valid.reduce((a, b) => a + b, 0);
    const passed = valid.filter(a => a >= 10).length;
    return {
      min: Math.min(...valid),
      max: Math.max(...valid),
      mean: Math.round((sum / valid.length) * 100) / 100,
      successRate: Math.round((passed / valid.length) * 100),
      count: valid.length,
    };
  },

  /**
   * Génère un matricule unique pour un élève
   * @param {number} yearId - ID année scolaire
   * @param {number} sequence - Numéro séquence
   * @returns {string}
   */
  generateMatricule(yearLabel, count) {
    const yearPart = yearLabel.replace('-', '').substring(2, 6);
    const num = String(count + 1).padStart(4, '0');
    return `EL${yearPart}${num}`;
  },
};

// ============================================================
// UI UTILS - Utilitaires d'interface
// ============================================================
const UIUtils = {
  /**
   * Affiche un toast de notification
   * @param {string} title - Titre
   * @param {string} message - Message
   * @param {string} type - success|warning|error|info
   * @param {number} duration - Durée en ms
   */
  showToast(title, message = '', type = 'info', duration = 4000) {
    const container = document.getElementById('toastContainer') ||
      this._createToastContainer();

    const icons = {
      success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
      warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
        <line x1="12" y1="9" x2="12" y2="13"></line>
        <line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
      error: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="15" y1="9" x2="9" y2="15"></line>
        <line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
      info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`,
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <div class="toast-icon">${icons[type] || icons.info}</div>
      <div class="toast-content">
        <div class="toast-title">${this.escapeHtml(title)}</div>
        ${message ? `<div class="toast-message">${this.escapeHtml(message)}</div>` : ''}
      </div>
      <button class="toast-close" onclick="UIUtils.removeToast(this.parentElement)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    `;

    container.appendChild(toast);

    // Auto-suppression
    if (duration > 0) {
      setTimeout(() => this.removeToast(toast), duration);
    }

    return toast;
  },

  /**
   * Supprime un toast avec animation
   */
  removeToast(toast) {
    if (!toast || !toast.parentElement) return;
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  },

  /**
   * Crée le conteneur de toasts
   */
  _createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
  },

  /**
   * Affiche un modal de confirmation
   * @param {string} title - Titre
   * @param {string} message - Message
   * @param {Function} onConfirm - Callback de confirmation
   * @param {string} confirmText - Texte du bouton de confirmation
   * @param {string} type - Type (danger|warning|info)
   */
  showConfirm(title, message, onConfirm, confirmText = 'Confirmer', type = 'danger') {
    const btnClass = type === 'danger' ? 'btn-danger' : type === 'warning' ? 'btn-accent' : 'btn-primary';
    const modal = this.createModal({
      id: 'confirmModal',
      title,
      size: 'modal-sm',
      body: `
        <div class="text-center" style="padding: 8px 0 16px">
          <div style="font-size: 2.5rem; margin-bottom: 12px;">
            ${type === 'danger' ? '⚠️' : type === 'warning' ? '❓' : 'ℹ️'}
          </div>
          <p style="color: var(--text-secondary);">${this.escapeHtml(message)}</p>
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('confirmModal')">Annuler</button>
        <button class="btn ${btnClass}" id="confirmBtn">${confirmText}</button>
      `,
    });

    document.getElementById('confirmBtn').addEventListener('click', () => {
      this.closeModal('confirmModal');
      onConfirm();
    });
  },

  /**
   * Crée et affiche un modal
   * @param {Object} options - { id, title, size, body, footer }
   */
  createModal({ id, title, size = 'modal-md', body, footer }) {
    // Supprimer modal existant
    this.closeModal(id);

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = `backdrop_${id}`;
    backdrop.innerHTML = `
      <div class="modal ${size}" id="${id}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3 class="modal-title">${title}</h3>
          <button class="modal-close" onclick="UIUtils.closeModal('${id}')" aria-label="Fermer">✕</button>
        </div>
        <div class="modal-body">${body}</div>
        ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
      </div>
    `;

    document.body.appendChild(backdrop);

    // Fermer au clic sur backdrop
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeModal(id);
    });

    // Fermer avec Escape
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        this.closeModal(id);
        document.removeEventListener('keydown', handleEsc);
      }
    };
    document.addEventListener('keydown', handleEsc);

    // Afficher avec animation
    requestAnimationFrame(() => {
      requestAnimationFrame(() => backdrop.classList.add('show'));
    });

    return document.getElementById(id);
  },

  /**
   * Ferme un modal
   * @param {string} id - ID du modal
   */
  closeModal(id) {
    const backdrop = document.getElementById(`backdrop_${id}`);
    if (backdrop) {
      backdrop.classList.remove('show');
      setTimeout(() => backdrop.remove(), 200);
    }
  },

  /**
   * Échappe les caractères HTML
   * @param {string} str - Chaîne à échapper
   * @returns {string}
   */
  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  /**
   * Formate une date en français
   * @param {string|Date} date - Date à formater
   * @param {boolean} withTime - Inclure l'heure
   * @returns {string}
   */
  formatDate(date, withTime = false) {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const options = {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      ...(withTime && { hour: '2-digit', minute: '2-digit' }),
    };
    return d.toLocaleDateString('fr-FR', options);
  },

  /**
   * Formate un montant en FCFA
   * @param {number} amount - Montant
   * @returns {string}
   */
  formatMoney(amount) {
    if (amount === null || amount === undefined) return '0 FCFA';
    return new Intl.NumberFormat('fr-FR').format(amount) + ' FCFA';
  },

  /**
   * Formate une note avec coloration
   * @param {number} grade - Note
   * @returns {string} HTML avec classe CSS
   */
  formatGrade(grade) {
    if (grade === null || grade === undefined || grade === '') return '<span class="text-muted">—</span>';
    const g = parseFloat(grade);
    let cls = 'grade-insuffisant';
    if (g >= 16) cls = 'grade-excellent';
    else if (g >= 14) cls = 'grade-tres-bien';
    else if (g >= 12) cls = 'grade-bien';
    else if (g >= 10) cls = 'grade-satisfaisant';
    return `<span class="grade ${cls}">${g.toFixed(2)}</span>`;
  },

  /**
   * Génère les initiales d'un nom complet
   * @param {string} firstName - Prénom
   * @param {string} lastName - Nom
   * @returns {string}
   */
  getInitials(firstName, lastName) {
    const f = (firstName || '').charAt(0).toUpperCase();
    const l = (lastName || '').charAt(0).toUpperCase();
    return (f + l) || '?';
  },

  /**
   * Génère une couleur aléatoire mais cohérente pour un ID
   * @param {number} id
   * @returns {string}
   */
  getAvatarColor(id) {
    const colors = [
      'avatar-primary', 'avatar-success', 'avatar-warning',
      'avatar-danger', 'avatar-accent'
    ];
    return colors[id % colors.length];
  },

  /**
   * Debounce une fonction
   * @param {Function} fn
   * @param {number} delay
   * @returns {Function}
   */
  debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  },

  /**
   * Affiche/cache un spinner de chargement
   * @param {boolean} show
   * @param {string} message
   */
  setLoading(show, message = 'Chargement...') {
    let overlay = document.getElementById('loadingOverlay');
    if (show) {
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'loadingOverlay';
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
          <div class="loading-spinner"></div>
          <div class="loading-text">${message}</div>
        `;
        document.body.appendChild(overlay);
      }
    } else {
      if (overlay) overlay.remove();
    }
  },

  /**
   * Copie un texte dans le presse-papier
   * @param {string} text
   */
  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      this.showToast('Copié!', 'Texte copié dans le presse-papier', 'success', 2000);
    } catch {
      this.showToast('Erreur', 'Impossible de copier', 'error');
    }
  },

  /**
   * Crée un badge HTML
   */
  badge(text, cls = 'badge-primary') {
    return `<span class="badge ${cls}">${this.escapeHtml(text)}</span>`;
  },

  /**
   * Télécharge des données en CSV
   * @param {Array} data - Données
   * @param {string} filename - Nom du fichier
   */
  downloadCSV(data, filename = 'export.csv') {
    if (!data || data.length === 0) return;
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(';'),
      ...data.map(row => headers.map(h => {
        const val = row[h] ?? '';
        return String(val).includes(';') ? `"${val}"` : val;
      }).join(';'))
    ].join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Lit un fichier CSV
   * @param {File} file
   * @returns {Promise<Array>}
   */
  readCSV(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target.result;
          const lines = text.split('\n').filter(l => l.trim());
          if (lines.length < 2) { resolve([]); return; }
          const headers = lines[0].split(/[;,]/).map(h => h.trim().replace(/"/g, ''));
          const rows = lines.slice(1).map(line => {
            const values = line.split(/[;,]/).map(v => v.trim().replace(/"/g, ''));
            return Object.fromEntries(headers.map((h, i) => [h, values[i] || '']));
          });
          resolve(rows);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Erreur lecture fichier'));
      reader.readAsText(file, 'UTF-8');
    });
  },

  /**
   * Render pagination HTML
   */
  renderPagination(currentPage, totalPages, onPageChange) {
    if (totalPages <= 1) return '';
    let pages = [];

    // Toujours afficher première page
    pages.push(1);

    // Pages autour de la page courante
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      pages.push(i);
    }

    // Toujours afficher dernière page
    if (totalPages > 1) pages.push(totalPages);

    // Dédupliquer et trier
    pages = [...new Set(pages)].sort((a, b) => a - b);

    let html = `<div class="pagination">`;
    html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="${onPageChange}(${currentPage - 1})">‹</button>`;

    let lastPage = 0;
    for (const page of pages) {
      if (lastPage && page - lastPage > 1) {
        html += `<span style="padding: 0 6px; color: var(--text-secondary);">...</span>`;
      }
      html += `<button class="page-btn ${page === currentPage ? 'active' : ''}" onclick="${onPageChange}(${page})">${page}</button>`;
      lastPage = page;
    }

    html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="${onPageChange}(${currentPage + 1})">›</button>`;
    html += `</div>`;
    return html;
  },
};

// ============================================================
// APP ROUTER - Navigation entre pages
// ============================================================
const Router = {
  pages: {},

  /**
   * Enregistre une page/vue
   * @param {string} name - Nom de la page
   * @param {Object} page - Module de la page
   */
  register(name, page) {
    this.pages[name] = page;
  },

  /**
   * Navigue vers une page
   * @param {string} name - Nom de la page
   * @param {Object} params - Paramètres optionnels
   */
  navigate(name, params = {}) {
    const page = this.pages[name];
    if (!page) {
      console.warn(`Page "${name}" non trouvée`);
      return;
    }

    // Mettre à jour l'état
    AppState.currentPage = name;

    // Mettre à jour la navigation
    this._updateNav(name);

    // Rendre la page
    const content = document.getElementById('mainContent');
    if (content && page.render) {
      content.innerHTML = '';
      page.render(content, params);
    }

    // Mettre à jour le titre
    if (page.title) {
      document.title = `${page.title} - ${AppConfig.APP_NAME}`;
    }

    // Scroll en haut
    if (content) content.scrollTop = 0;
  },

  /**
   * Met à jour les liens actifs dans la sidebar
   */
  _updateNav(pageName) {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === pageName);
    });
  }
};

// ============================================================
// APP INIT - Initialisation de l'application
// ============================================================
const App = {
  /**
   * Démarre l'application
   */
  async start() {
    try {
      console.log(`🚀 Démarrage de ${AppConfig.APP_NAME} v${AppConfig.VERSION}...`);

      // Initialiser la base de données
      await SchoolDB.init();
      await SeedData.initialize();

      // Charger la configuration
      await this.loadConfig();

      // Initialiser l'interface
      this.initUI();

      // Charger le dashboard par défaut
      Router.navigate('dashboard');

      // Écouter les changements de connexion
      this.initConnectivity();

      // Initialiser le service worker PWA
      this.initPWA();

      console.log('✅ Application démarrée avec succès');

    } catch (error) {
      console.error('❌ Erreur démarrage application:', error);
      UIUtils.showToast('Erreur', 'Impossible de démarrer l\'application. Veuillez recharger la page.', 'error', 0);
    }
  },

  /**
   * Charge la configuration depuis la DB
   */
  async loadConfig() {
    // Charger le thème
    const theme = await SchoolDB.getSetting('theme') || 'light';
    this.applyTheme(theme);
    AppState.theme = theme;

    // Charger l'année active
    const yearId = await SchoolDB.getSetting('activeYear');
    if (yearId) {
      AppState.activeYearId = yearId;
      const year = await SchoolDB.get(SchoolDB.STORES.ACADEMIC_YEARS, yearId);
      AppState.activeYear = year;
    }

    // Charger les infos de l'école
    AppState.school = await SchoolDB.get(SchoolDB.STORES.SCHOOL, 1);

    // Mettre à jour l'affichage de l'année scolaire dans le header
    if (AppState.activeYear) {
      const yearLabel = document.getElementById('currentYearLabel');
      if (yearLabel) yearLabel.textContent = AppState.activeYear.year;
    }
  },

  /**
   * Initialise l'interface utilisateur
   */
  initUI() {
    // Gestion de la sidebar
    const toggleBtn = document.getElementById('sidebarToggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', this.toggleSidebar.bind(this));
    }

    // Gestion mobile
    const mobileToggle = document.getElementById('mobileSidebarToggle');
    if (mobileToggle) {
      mobileToggle.addEventListener('click', this.toggleMobileSidebar.bind(this));
    }

    const overlay = document.getElementById('mobileOverlay');
    if (overlay) {
      overlay.addEventListener('click', this.closeMobileSidebar.bind(this));
    }

    // Navigation
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.addEventListener('click', () => {
        const page = item.dataset.page;
        if (page) {
          Router.navigate(page);
          this.closeMobileSidebar();
        }
      });
    });

    // Bouton thème
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', this.toggleTheme.bind(this));
    }

    // Recherche globale
    const searchInput = document.getElementById('globalSearch');
    if (searchInput) {
      searchInput.addEventListener('input', UIUtils.debounce(this.globalSearch.bind(this), 400));
    }
  },

  /**
   * Toggle sidebar (collapse/expand)
   */
  toggleSidebar() {
    AppState.sidebarCollapsed = !AppState.sidebarCollapsed;
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    const wrapper = document.querySelector('.main-content');

    if (sidebar) sidebar.classList.toggle('collapsed', AppState.sidebarCollapsed);
    if (wrapper) wrapper.classList.toggle('sidebar-collapsed', AppState.sidebarCollapsed);
  },

  /**
   * Toggle mobile sidebar
   */
  toggleMobileSidebar() {
    AppState.mobileOpen = !AppState.mobileOpen;
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('mobileOverlay');
    if (sidebar) sidebar.classList.toggle('mobile-open', AppState.mobileOpen);
    if (overlay) overlay.classList.toggle('show', AppState.mobileOpen);
  },

  /**
   * Ferme la sidebar mobile
   */
  closeMobileSidebar() {
    AppState.mobileOpen = false;
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('mobileOverlay');
    if (sidebar) sidebar.classList.remove('mobile-open');
    if (overlay) overlay.classList.remove('show');
  },

  /**
   * Toggle thème clair/sombre
   */
  async toggleTheme() {
    const newTheme = AppState.theme === 'light' ? 'dark' : 'light';
    AppState.theme = newTheme;
    this.applyTheme(newTheme);
    await SchoolDB.setSetting('theme', newTheme);
  },

  /**
   * Applique un thème
   */
  applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const icon = document.getElementById('themeIcon');
    if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
  },

  /**
   * Initialise la gestion de connectivité
   */
  initConnectivity() {
    const updateStatus = (online) => {
      AppState.online = online;
      const status = document.getElementById('connectionStatus');
      if (online) {
        if (status) {
          status.className = 'connection-status online';
          status.innerHTML = '<div class="connection-status-dot"></div>Connexion rétablie';
          setTimeout(() => status.remove(), 3000);
        }
        UIUtils.showToast('Connexion rétablie', 'Synchronisation en cours...', 'success');
      } else {
        let el = document.getElementById('connectionStatus');
        if (!el) {
          el = document.createElement('div');
          el.id = 'connectionStatus';
          document.body.appendChild(el);
        }
        el.className = 'connection-status offline';
        el.innerHTML = '<div class="connection-status-dot"></div>Mode hors ligne';
        UIUtils.showToast('Mode hors ligne', 'Les modifications seront synchronisées à la reconnexion', 'warning');
      }
    };

    window.addEventListener('online', () => updateStatus(true));
    window.addEventListener('offline', () => updateStatus(false));
  },

  /**
   * Initialise le Service Worker PWA
   */
  async initPWA() {
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.register('./pwa/service-worker.js');
        console.log('✅ Service Worker enregistré:', reg.scope);
      } catch (err) {
        console.warn('⚠️ Service Worker non disponible:', err.message);
      }
    }
  },

  /**
   * Recherche globale
   */
  globalSearch(e) {
    const query = e.target.value.trim().toLowerCase();
    if (query.length < 2) return;
    // La recherche globale redirige vers la page appropriée
    // Pour l'instant, naviguer vers les élèves avec filtre
    Router.navigate('students', { search: query });
  },
};

// ============================================================
// VALIDATORS - Validation des données
// ============================================================
const Validators = {
  required(value, fieldName = 'Ce champ') {
    if (!value || String(value).trim() === '') {
      return `${fieldName} est requis`;
    }
    return null;
  },

  minLength(value, min, fieldName = 'Ce champ') {
    if (value && String(value).length < min) {
      return `${fieldName} doit contenir au moins ${min} caractères`;
    }
    return null;
  },

  maxLength(value, max, fieldName = 'Ce champ') {
    if (value && String(value).length > max) {
      return `${fieldName} ne peut pas dépasser ${max} caractères`;
    }
    return null;
  },

  email(value) {
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'Email invalide';
    }
    return null;
  },

  phone(value) {
    if (value && !/^\+?[\d\s\-]{8,15}$/.test(value)) {
      return 'Numéro de téléphone invalide';
    }
    return null;
  },

  grade(value) {
    const g = parseFloat(value);
    if (isNaN(g) || g < 0 || g > 20) {
      return 'La note doit être entre 0 et 20';
    }
    return null;
  },

  positiveNumber(value, fieldName = 'Ce champ') {
    const n = parseFloat(value);
    if (isNaN(n) || n < 0) {
      return `${fieldName} doit être un nombre positif`;
    }
    return null;
  },

  /**
   * Valide un formulaire entier
   * @param {Object} rules - { fieldName: [validatorFn, ...] }
   * @param {Object} data - Données à valider
   * @returns {Object} { valid, errors }
   */
  validateForm(rules, data) {
    const errors = {};
    let valid = true;

    for (const [field, validators] of Object.entries(rules)) {
      for (const validator of validators) {
        const error = validator(data[field]);
        if (error) {
          errors[field] = error;
          valid = false;
          break;
        }
      }
    }

    return { valid, errors };
  },

  /**
   * Affiche les erreurs dans un formulaire
   */
  showFormErrors(errors) {
    // Effacer les erreurs existantes
    document.querySelectorAll('.form-error').forEach(el => el.remove());
    document.querySelectorAll('.form-control').forEach(el => {
      el.style.borderColor = '';
    });

    // Afficher les nouvelles erreurs
    for (const [field, error] of Object.entries(errors)) {
      const input = document.getElementById(field) || document.querySelector(`[name="${field}"]`);
      if (input) {
        input.style.borderColor = 'var(--danger)';
        const errorEl = document.createElement('div');
        errorEl.className = 'form-error';
        errorEl.innerHTML = `<span>⚠️</span> ${error}`;
        input.parentElement.appendChild(errorEl);
      }
    }
  }
};

// ============================================================
// EXPORT GLOBAL
// ============================================================
window.AppState = AppState;
window.AppConfig = AppConfig;
window.AcademicUtils = AcademicUtils;
window.UIUtils = UIUtils;
window.Router = Router;
window.App = App;
window.Validators = Validators;

// Démarrer l'application quand le DOM est prêt
document.addEventListener('DOMContentLoaded', () => {
  App.start();
});
