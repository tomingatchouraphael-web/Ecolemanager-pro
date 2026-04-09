/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Module Gestion des Élèves
 * CRUD, recherche, import CSV, gestion des photos
 * Version 1.0.0
 * ============================================================
 */

'use strict';

const StudentsModule = {
  title: 'Élèves',
  currentPage: 1,
  itemsPerPage: 15,
  searchQuery: '',
  filterClass: '',
  filterStatus: '',
  filterGender: '',
  sortBy: 'lastName',
  sortDir: 'asc',
  allStudents: [],
  allClasses: [],

  /**
   * Rend la page de gestion des élèves
   */
  async render(container, params = {}) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <!-- En-tête -->
        <div class="page-header">
          <div>
            <h1 class="page-title">Gestion des Élèves</h1>
            <p class="page-subtitle" id="studentsSubtitle">Chargement...</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" onclick="StudentsModule.exportCSV()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              Exporter CSV
            </button>
            <label class="btn btn-ghost btn-sm" style="cursor: pointer; margin: 0;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
              Importer CSV
              <input type="file" accept=".csv" style="display: none;" onchange="StudentsModule.importCSV(event)">
            </label>
            <button class="btn btn-primary" onclick="StudentsModule.showAddModal()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Nouvel Élève
            </button>
          </div>
        </div>

        <!-- Filtres -->
        <div class="card" style="margin-bottom: 20px;">
          <div class="card-body" style="padding: 16px;">
            <div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-end;">
              <!-- Recherche -->
              <div class="search-bar" style="flex: 1; min-width: 200px;">
                <svg class="search-bar-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input type="text" id="studentSearch" placeholder="Rechercher par nom, prénom, matricule..."
                  value="${this.searchQuery}"
                  oninput="StudentsModule.handleSearch(this.value)">
              </div>

              <!-- Filtre Classe -->
              <div class="form-group" style="margin: 0; min-width: 160px;">
                <select class="form-control" id="filterClass" onchange="StudentsModule.handleFilter('class', this.value)">
                  <option value="">Toutes les classes</option>
                </select>
              </div>

              <!-- Filtre Statut -->
              <div class="form-group" style="margin: 0;">
                <select class="form-control" id="filterStatus" onchange="StudentsModule.handleFilter('status', this.value)">
                  <option value="">Tous statuts</option>
                  ${Object.entries(AppConfig.STUDENT_STATUS).map(([k, v]) =>
                    `<option value="${k}" ${this.filterStatus === k ? 'selected' : ''}>${v.label}</option>`
                  ).join('')}
                </select>
              </div>

              <!-- Filtre Genre -->
              <div class="form-group" style="margin: 0;">
                <select class="form-control" id="filterGender" onchange="StudentsModule.handleFilter('gender', this.value)">
                  <option value="">Tous genres</option>
                  <option value="M">Garçons</option>
                  <option value="F">Filles</option>
                </select>
              </div>

              <!-- Reset filtres -->
              <button class="btn btn-ghost btn-sm" onclick="StudentsModule.resetFilters()">
                Réinitialiser
              </button>
            </div>
          </div>
        </div>

        <!-- Tableau des élèves -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title" id="tableTitle">Liste des élèves</h3>
            <div style="display: flex; gap: 8px; align-items: center;">
              <span class="badge badge-primary" id="totalBadge">0 élève(s)</span>
            </div>
          </div>
          <div class="table-container">
            <table class="table" id="studentsTable">
              <thead>
                <tr>
                  <th style="width: 50px;">#</th>
                  <th style="cursor: pointer;" onclick="StudentsModule.sortBy_('matricule')">
                    Matricule <span id="sort_matricule">↕</span>
                  </th>
                  <th style="cursor: pointer;" onclick="StudentsModule.sortBy_('lastName')">
                    Nom & Prénom <span id="sort_lastName">↓</span>
                  </th>
                  <th>Classe</th>
                  <th>Genre</th>
                  <th>Date Naiss.</th>
                  <th>Parent Tél.</th>
                  <th>Statut</th>
                  <th>Paiement</th>
                  <th style="width: 100px; text-align: right;">Actions</th>
                </tr>
              </thead>
              <tbody id="studentsTableBody">
                <tr>
                  <td colspan="10" style="text-align: center; padding: 40px;">
                    <div class="loading-spinner" style="width: 32px; height: 32px; margin: 0 auto 12px;"></div>
                    <div class="text-muted text-sm">Chargement des élèves...</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <!-- Pagination -->
          <div class="card-footer" id="paginationContainer" style="padding: 8px 16px;">
            <!-- La pagination sera rendue ici -->
          </div>
        </div>
      </div>
    `;

    // Charger les données
    await this.loadData(params);
  },

  /**
   * Charge toutes les données nécessaires
   */
  async loadData(params = {}) {
    try {
      const [students, classes] = await Promise.all([
        SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
        SchoolDB.getAll(SchoolDB.STORES.CLASSES),
      ]);

      this.allStudents = students;
      this.allClasses = classes;

      // Remplir les filtres de classes
      const classSelect = document.getElementById('filterClass');
      if (classSelect) {
        const existing = classSelect.innerHTML;
        classSelect.innerHTML = '<option value="">Toutes les classes</option>' +
          classes.map(c => `<option value="${c.id}" ${this.filterClass == c.id ? 'selected' : ''}>${UIUtils.escapeHtml(c.name)}</option>`).join('');
      }

      // Appliquer les filtres des paramètres
      if (params.search) {
        this.searchQuery = params.search;
        const searchInput = document.getElementById('studentSearch');
        if (searchInput) searchInput.value = params.search;
      }

      if (params.filter === 'difficulty') {
        // Mode élèves en difficulté - on affichera les indicateurs
      }

      this.renderTable();
      this.updateSubtitle();

    } catch (error) {
      console.error('Erreur chargement élèves:', error);
      UIUtils.showToast('Erreur', 'Impossible de charger les élèves', 'error');
    }
  },

  /**
   * Met à jour le sous-titre avec les statistiques
   */
  updateSubtitle() {
    const subtitle = document.getElementById('studentsSubtitle');
    if (!subtitle) return;
    const active = this.allStudents.filter(s => s.status === 'active' || !s.status).length;
    const boys = this.allStudents.filter(s => s.gender === 'M').length;
    const girls = this.allStudents.filter(s => s.gender === 'F').length;
    subtitle.textContent = `${active} élèves actifs • ${boys} garçons • ${girls} filles`;
  },

  /**
   * Filtre et trie les élèves
   */
  getFilteredStudents() {
    let filtered = [...this.allStudents];

    // Recherche textuelle
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter(s =>
        (s.lastName || '').toLowerCase().includes(q) ||
        (s.firstName || '').toLowerCase().includes(q) ||
        (s.matricule || '').toLowerCase().includes(q) ||
        (s.parentPhone || '').includes(q)
      );
    }

    // Filtre par classe
    if (this.filterClass) {
      filtered = filtered.filter(s => s.classId == this.filterClass);
    }

    // Filtre par statut
    if (this.filterStatus) {
      filtered = filtered.filter(s => (s.status || 'active') === this.filterStatus);
    }

    // Filtre par genre
    if (this.filterGender) {
      filtered = filtered.filter(s => s.gender === this.filterGender);
    }

    // Tri
    filtered.sort((a, b) => {
      let valA = a[this.sortBy] || '';
      let valB = b[this.sortBy] || '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      const cmp = valA < valB ? -1 : valA > valB ? 1 : 0;
      return this.sortDir === 'asc' ? cmp : -cmp;
    });

    return filtered;
  },

  /**
   * Rend le tableau des élèves
   */
  renderTable() {
    const filtered = this.getFilteredStudents();
    const totalPages = Math.max(1, Math.ceil(filtered.length / this.itemsPerPage));
    this.currentPage = Math.min(this.currentPage, totalPages);

    const start = (this.currentPage - 1) * this.itemsPerPage;
    const pageStudents = filtered.slice(start, start + this.itemsPerPage);

    // Mettre à jour le badge
    const badge = document.getElementById('totalBadge');
    if (badge) badge.textContent = `${filtered.length} élève(s)`;

    const tbody = document.getElementById('studentsTableBody');
    if (!tbody) return;

    if (pageStudents.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="10">
            <div class="empty-state">
              <div class="empty-state-icon">👨‍🎓</div>
              <div class="empty-state-title">Aucun élève trouvé</div>
              <div class="empty-state-text">
                ${this.searchQuery || this.filterClass || this.filterStatus ?
                  'Aucun résultat pour ces critères de recherche.' :
                  'Commencez par ajouter des élèves en cliquant sur "Nouvel Élève".'}
              </div>
              ${!this.searchQuery && !this.filterClass ? `
                <button class="btn btn-primary" style="margin-top: 16px;" onclick="StudentsModule.showAddModal()">
                  Ajouter le premier élève
                </button>
              ` : ''}
            </div>
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = pageStudents.map((student, idx) => {
        const cls = this.allClasses.find(c => c.id === student.classId);
        const statusConfig = AppConfig.STUDENT_STATUS[student.status || 'active'] || AppConfig.STUDENT_STATUS.active;
        const payStatus = student.paymentStatus || 'unpaid';
        const payConfig = AppConfig.PAYMENT_STATUS[payStatus] || AppConfig.PAYMENT_STATUS.unpaid;

        return `
          <tr>
            <td class="text-muted text-sm">${start + idx + 1}</td>
            <td>
              <span style="font-family: monospace; font-size: 0.8rem; background: var(--gray-100); padding: 2px 6px; border-radius: 4px;">
                ${UIUtils.escapeHtml(student.matricule || '—')}
              </span>
            </td>
            <td>
              <div style="display: flex; align-items: center; gap: 10px;">
                <div class="avatar avatar-sm ${UIUtils.getAvatarColor(student.id)}">
                  ${student.photo ?
                    `<img src="${student.photo}" alt="">` :
                    UIUtils.getInitials(student.firstName, student.lastName)
                  }
                </div>
                <div>
                  <div style="font-weight: 600; font-size: 0.875rem;">
                    ${UIUtils.escapeHtml(student.lastName || '')} ${UIUtils.escapeHtml(student.firstName || '')}
                  </div>
                </div>
              </div>
            </td>
            <td>
              ${cls ? `<span class="badge badge-info">${UIUtils.escapeHtml(cls.name)}</span>` : '<span class="text-muted">—</span>'}
            </td>
            <td>
              <span class="badge ${student.gender === 'M' ? 'badge-primary' : 'badge-accent'}">
                ${student.gender === 'M' ? '♂ Garçon' : student.gender === 'F' ? '♀ Fille' : '—'}
              </span>
            </td>
            <td class="text-sm">${UIUtils.formatDate(student.birthDate) || '—'}</td>
            <td class="text-sm">${UIUtils.escapeHtml(student.parentPhone || '—')}</td>
            <td>${UIUtils.badge(statusConfig.label, statusConfig.badge)}</td>
            <td>${UIUtils.badge(payConfig.label, payConfig.badge)}</td>
            <td>
              <div class="table-actions">
                <button class="btn btn-icon btn-sm btn-ghost"
                  onclick="StudentsModule.viewStudent(${student.id})"
                  title="Voir le profil">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </button>
                <button class="btn btn-icon btn-sm btn-ghost"
                  onclick="StudentsModule.showEditModal(${student.id})"
                  title="Modifier">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                  </svg>
                </button>
                <button class="btn btn-icon btn-sm btn-ghost"
                  onclick="StudentsModule.printBulletin(${student.id})"
                  title="Bulletin">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6 9 6 2 18 2 18 9"></polyline>
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                    <rect x="6" y="14" width="12" height="8"></rect>
                  </svg>
                </button>
                <button class="btn btn-icon btn-sm btn-ghost"
                  onclick="StudentsModule.confirmDelete(${student.id})"
                  title="Supprimer" style="color: var(--danger);">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                  </svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Rendre la pagination
    const pagContainer = document.getElementById('paginationContainer');
    if (pagContainer) {
      if (totalPages > 1) {
        pagContainer.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
            <div class="text-sm text-muted">
              Affichage ${Math.min(start + 1, filtered.length)}–${Math.min(start + this.itemsPerPage, filtered.length)} sur ${filtered.length}
            </div>
            ${UIUtils.renderPagination(this.currentPage, totalPages, 'StudentsModule.goToPage')}
          </div>
        `;
      } else {
        pagContainer.innerHTML = `<div class="text-sm text-muted">${filtered.length} élève(s) affiché(s)</div>`;
      }
    }
  },

  /**
   * Affiche le modal d'ajout d'élève
   */
  async showAddModal() {
    const classes = this.allClasses;
    const yearLabel = AppState.activeYear?.year || '2024-2025';

    UIUtils.createModal({
      id: 'studentModal',
      title: 'Nouvel Élève',
      size: 'modal-lg',
      body: `
        <form id="studentForm" onsubmit="event.preventDefault()">
          <div class="form-row" style="align-items: start;">
            <!-- Photo -->
            <div style="grid-column: span 2; display: flex; gap: 20px; align-items: flex-start;">
              <div>
                <div class="form-label">Photo</div>
                <div class="photo-upload">
                  <div class="photo-upload-preview" id="photoPreview" onclick="document.getElementById('photoInput').click()">
                    <span style="color: var(--gray-400); font-size: 0.75rem; text-align: center; padding: 8px;">
                      📷<br>Cliquer pour ajouter
                    </span>
                  </div>
                  <div class="photo-upload-overlay">Changer<br>la photo</div>
                  <input type="file" id="photoInput" accept="image/*" style="display:none;"
                    onchange="StudentsModule.handlePhotoChange(event)">
                </div>
              </div>
              <div style="flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                <div class="form-group" style="margin: 0;">
                  <label class="form-label">Matricule</label>
                  <input type="text" id="matricule" class="form-control"
                    placeholder="Ex: EL2024001" value="">
                  <div class="form-hint">Laissez vide pour générer automatiquement</div>
                </div>
                <div class="form-group" style="margin: 0;">
                  <label class="form-label">Classe <span class="required">*</span></label>
                  <select id="classId" class="form-control" required>
                    <option value="">Sélectionner une classe</option>
                    ${classes.map(c => `<option value="${c.id}">${UIUtils.escapeHtml(c.name)}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div style="height: 12px;"></div>

          <div class="form-row">
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Nom <span class="required">*</span></label>
              <input type="text" id="lastName" class="form-control" placeholder="Nom de famille" required>
            </div>
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Prénom <span class="required">*</span></label>
              <input type="text" id="firstName" class="form-control" placeholder="Prénom" required>
            </div>
          </div>

          <div class="form-row" style="margin-top: 12px;">
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Date de naissance</label>
              <input type="date" id="birthDate" class="form-control">
            </div>
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Genre</label>
              <select id="gender" class="form-control">
                <option value="">Non précisé</option>
                <option value="M">Masculin</option>
                <option value="F">Féminin</option>
              </select>
            </div>
          </div>

          <div class="form-row" style="margin-top: 12px;">
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Téléphone parent/tuteur</label>
              <input type="tel" id="parentPhone" class="form-control" placeholder="+237 000 000 000">
            </div>
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Nom du parent/tuteur</label>
              <input type="text" id="parentName" class="form-control" placeholder="Nom complet">
            </div>
          </div>

          <div class="form-row" style="margin-top: 12px;">
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Statut</label>
              <select id="studentStatus" class="form-control">
                ${Object.entries(AppConfig.STUDENT_STATUS).map(([k, v]) =>
                  `<option value="${k}" ${k === 'active' ? 'selected' : ''}>${v.label}</option>`
                ).join('')}
              </select>
            </div>
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Statut paiement</label>
              <select id="paymentStatus" class="form-control">
                ${Object.entries(AppConfig.PAYMENT_STATUS).map(([k, v]) =>
                  `<option value="${k}" ${k === 'unpaid' ? 'selected' : ''}>${v.label}</option>`
                ).join('')}
              </select>
            </div>
          </div>

          <div class="form-group" style="margin-top: 12px;">
            <label class="form-label">Adresse</label>
            <input type="text" id="address" class="form-control" placeholder="Quartier, ville...">
          </div>

          <div class="form-group" style="margin-top: 8px;">
            <label class="form-label">Notes / Observations</label>
            <textarea id="notes" class="form-control" rows="2" placeholder="Informations complémentaires..."></textarea>
          </div>
        </form>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('studentModal')">Annuler</button>
        <button class="btn btn-primary" onclick="StudentsModule.saveStudent()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
            <polyline points="17 21 17 13 7 13 7 21"></polyline>
            <polyline points="7 3 7 8 15 8"></polyline>
          </svg>
          Enregistrer
        </button>
      `,
    });

    // Stocker les données temporaires (photo en base64)
    window._studentPhotoData = null;
    window._studentEditId = null;
  },

  /**
   * Affiche le modal de modification
   */
  async showEditModal(studentId) {
    const student = await SchoolDB.get(SchoolDB.STORES.STUDENTS, studentId);
    if (!student) {
      UIUtils.showToast('Erreur', 'Élève non trouvé', 'error');
      return;
    }

    await this.showAddModal();
    window._studentEditId = studentId;

    // Remplir les champs
    const fields = {
      matricule: student.matricule,
      classId: student.classId,
      lastName: student.lastName,
      firstName: student.firstName,
      birthDate: student.birthDate,
      gender: student.gender,
      parentPhone: student.parentPhone,
      parentName: student.parentName,
      studentStatus: student.status || 'active',
      paymentStatus: student.paymentStatus || 'unpaid',
      address: student.address,
      notes: student.notes,
    };

    Object.entries(fields).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el && value !== null && value !== undefined) el.value = value;
    });

    // Afficher la photo si elle existe
    if (student.photo) {
      window._studentPhotoData = student.photo;
      const preview = document.getElementById('photoPreview');
      if (preview) {
        preview.innerHTML = `<img src="${student.photo}" style="width: 100%; height: 100%; object-fit: cover;">`;
      }
    }

    // Changer le titre du modal
    const title = document.querySelector('#studentModal .modal-title');
    if (title) title.textContent = `Modifier - ${student.firstName} ${student.lastName}`;
  },

  /**
   * Gère le changement de photo
   */
  handlePhotoChange(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Vérifier la taille (max 500KB)
    if (file.size > 500 * 1024) {
      UIUtils.showToast('Photo trop volumineuse', 'La photo doit faire moins de 500KB', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      window._studentPhotoData = e.target.result;
      const preview = document.getElementById('photoPreview');
      if (preview) {
        preview.innerHTML = `<img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">`;
      }
    };
    reader.readAsDataURL(file);
  },

  /**
   * Sauvegarde un élève (création ou modification)
   */
  async saveStudent() {
    const data = {
      matricule: document.getElementById('matricule')?.value?.trim(),
      classId: parseInt(document.getElementById('classId')?.value) || null,
      lastName: document.getElementById('lastName')?.value?.trim() || '',
      firstName: document.getElementById('firstName')?.value?.trim() || '',
      birthDate: document.getElementById('birthDate')?.value || null,
      gender: document.getElementById('gender')?.value || null,
      parentPhone: document.getElementById('parentPhone')?.value?.trim() || '',
      parentName: document.getElementById('parentName')?.value?.trim() || '',
      status: document.getElementById('studentStatus')?.value || 'active',
      paymentStatus: document.getElementById('paymentStatus')?.value || 'unpaid',
      address: document.getElementById('address')?.value?.trim() || '',
      notes: document.getElementById('notes')?.value?.trim() || '',
      photo: window._studentPhotoData || null,
      yearId: AppState.activeYearId,
    };

    // Validation
    const { valid, errors } = Validators.validateForm({
      lastName: [v => Validators.required(v, 'Le nom')],
      firstName: [v => Validators.required(v, 'Le prénom')],
      classId: [v => v ? null : 'La classe est requise'],
    }, data);

    if (!valid) {
      Validators.showFormErrors(errors);
      return;
    }

    try {
      const saveBtn = document.querySelector('#studentModal .btn-primary');
      if (saveBtn) saveBtn.classList.add('loading');

      // Générer le matricule si vide
      if (!data.matricule) {
        const count = this.allStudents.length;
        data.matricule = AcademicUtils.generateMatricule(AppState.activeYear?.year || '2024-2025', count);
      }

      // Ajouter le nom de la classe pour référence rapide
      const cls = this.allClasses.find(c => c.id === data.classId);
      if (cls) data.className = cls.name;

      if (window._studentEditId) {
        // Mise à jour
        const existing = await SchoolDB.get(SchoolDB.STORES.STUDENTS, window._studentEditId);
        await SchoolDB.put(SchoolDB.STORES.STUDENTS, { ...existing, ...data, id: window._studentEditId });
        UIUtils.showToast('Succès', 'Élève modifié avec succès', 'success');
      } else {
        // Création
        await SchoolDB.add(SchoolDB.STORES.STUDENTS, data);
        UIUtils.showToast('Succès', 'Élève ajouté avec succès', 'success');
      }

      UIUtils.closeModal('studentModal');
      await this.loadData();

    } catch (error) {
      console.error('Erreur sauvegarde élève:', error);
      if (error.name === 'ConstraintError') {
        UIUtils.showToast('Matricule existant', 'Ce matricule est déjà utilisé', 'error');
      } else {
        UIUtils.showToast('Erreur', 'Impossible d\'enregistrer l\'élève', 'error');
      }
    } finally {
      const saveBtn = document.querySelector('#studentModal .btn-primary');
      if (saveBtn) saveBtn.classList.remove('loading');
    }
  },

  /**
   * Affiche le profil complet d'un élève
   */
  async viewStudent(studentId) {
    const student = await SchoolDB.get(SchoolDB.STORES.STUDENTS, studentId);
    if (!student) return;

    const cls = this.allClasses.find(c => c.id === student.classId);
    const grades = await SchoolDB.getByIndex(SchoolDB.STORES.GRADES, 'studentId', studentId);
    const attendance = await SchoolDB.getByIndex(SchoolDB.STORES.ATTENDANCE, 'studentId', studentId);
    const payments = await SchoolDB.getByIndex(SchoolDB.STORES.PAYMENTS, 'studentId', studentId);

    // Calculer les statistiques de l'élève
    const absences = attendance.filter(a => a.status === 'absent').length;
    const totalPayments = payments.filter(p => p.status === 'paid').reduce((s, p) => s + (p.amount || 0), 0);

    // Calculer les moyennes
    const seqAverages = {};
    AppConfig.SEQUENCES.forEach(seq => {
      const seqGrades = grades.filter(g => g.sequence === seq);
      if (seqGrades.length > 0) {
        seqAverages[seq] = AcademicUtils.calculateSequenceAverage(
          seqGrades.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 }))
        );
      }
    });

    const t1 = AcademicUtils.calculateTrimesterAverage(seqAverages[1], seqAverages[2]);
    const t2 = AcademicUtils.calculateTrimesterAverage(seqAverages[3], seqAverages[4]);
    const t3 = AcademicUtils.calculateTrimesterAverage(seqAverages[5], seqAverages[6]);
    const annual = AcademicUtils.calculateAnnualAverage(t1, t2, t3);

    UIUtils.createModal({
      id: 'viewStudentModal',
      title: 'Profil Élève',
      size: 'modal-lg',
      body: `
        <div style="display: flex; gap: 20px; align-items: flex-start; margin-bottom: 20px;">
          <div class="avatar avatar-xl ${UIUtils.getAvatarColor(student.id)}">
            ${student.photo ?
              `<img src="${student.photo}" alt="${student.firstName}">` :
              UIUtils.getInitials(student.firstName, student.lastName)
            }
          </div>
          <div style="flex: 1;">
            <h2 style="font-size: 1.3rem; font-weight: 700; margin-bottom: 4px;">
              ${UIUtils.escapeHtml(student.lastName)} ${UIUtils.escapeHtml(student.firstName)}
            </h2>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px;">
              ${cls ? `<span class="badge badge-info">${UIUtils.escapeHtml(cls.name)}</span>` : ''}
              ${UIUtils.badge(AppConfig.STUDENT_STATUS[student.status || 'active']?.label || 'Actif',
                AppConfig.STUDENT_STATUS[student.status || 'active']?.badge || 'badge-success')}
            </div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">
              Matricule: <strong>${UIUtils.escapeHtml(student.matricule || '—')}</strong>
            </div>
          </div>
        </div>

        <!-- Statistiques rapides -->
        <div class="grid grid-4" style="margin-bottom: 20px;">
          ${[
            { label: 'Moy. Annuelle', value: annual ? annual.toFixed(2) + '/20' : 'N/A', color: annual >= 10 ? 'var(--success)' : annual ? 'var(--danger)' : 'var(--gray-400)' },
            { label: 'T1', value: t1 ? t1.toFixed(2) : 'N/A', color: 'var(--primary)' },
            { label: 'Absences', value: absences, color: absences >= 5 ? 'var(--danger)' : 'var(--success)' },
            { label: 'Total payé', value: UIUtils.formatMoney(totalPayments), color: 'var(--secondary)' },
          ].map(s => `
            <div style="text-align: center; padding: 14px; background: var(--gray-50); border-radius: 10px; border: 1px solid var(--border-color);">
              <div style="font-size: 1.2rem; font-weight: 700; color: ${s.color};">${s.value}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary);">${s.label}</div>
            </div>
          `).join('')}
        </div>

        <!-- Détails personnels -->
        <div class="grid grid-2" style="gap: 12px;">
          ${[
            { label: 'Date de naissance', value: UIUtils.formatDate(student.birthDate) },
            { label: 'Genre', value: AppConfig.GENDERS[student.gender] || '—' },
            { label: 'Téléphone parent', value: student.parentPhone || '—' },
            { label: 'Nom du parent', value: student.parentName || '—' },
            { label: 'Adresse', value: student.address || '—' },
            { label: 'Statut paiement', value: AppConfig.PAYMENT_STATUS[student.paymentStatus || 'unpaid']?.label },
          ].map(item => `
            <div style="background: var(--gray-50); padding: 12px; border-radius: 8px; border: 1px solid var(--border-color);">
              <div style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 4px;">
                ${item.label}
              </div>
              <div style="font-size: 0.875rem; font-weight: 500;">${UIUtils.escapeHtml(item.value || '—')}</div>
            </div>
          `).join('')}
        </div>

        ${student.notes ? `
          <div style="margin-top: 12px; padding: 12px; background: var(--warning-bg); border-radius: 8px; border-left: 3px solid var(--warning);">
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--warning); margin-bottom: 4px;">NOTES</div>
            <div style="font-size: 0.875rem;">${UIUtils.escapeHtml(student.notes)}</div>
          </div>
        ` : ''}
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('viewStudentModal')">Fermer</button>
        <button class="btn btn-primary" onclick="UIUtils.closeModal('viewStudentModal'); StudentsModule.showEditModal(${student.id})">
          Modifier
        </button>
        <button class="btn btn-secondary" onclick="UIUtils.closeModal('viewStudentModal'); BulletinModule.generate(${student.id})">
          Générer Bulletin
        </button>
      `,
    });
  },

  /**
   * Confirme la suppression d'un élève
   */
  async confirmDelete(studentId) {
    const student = await SchoolDB.get(SchoolDB.STORES.STUDENTS, studentId);
    if (!student) return;

    UIUtils.showConfirm(
      'Supprimer cet élève?',
      `Voulez-vous vraiment supprimer "${student.firstName} ${student.lastName}" ? Cette action supprimera également toutes ses notes, absences et paiements.`,
      async () => {
        await this.deleteStudent(studentId);
      },
      'Supprimer définitivement',
      'danger'
    );
  },

  /**
   * Supprime un élève et toutes ses données associées
   */
  async deleteStudent(studentId) {
    try {
      UIUtils.setLoading(true, 'Suppression en cours...');

      // Supprimer les données associées
      const [grades, attendance, payments] = await Promise.all([
        SchoolDB.getByIndex(SchoolDB.STORES.GRADES, 'studentId', studentId),
        SchoolDB.getByIndex(SchoolDB.STORES.ATTENDANCE, 'studentId', studentId),
        SchoolDB.getByIndex(SchoolDB.STORES.PAYMENTS, 'studentId', studentId),
      ]);

      for (const g of grades) await SchoolDB.delete(SchoolDB.STORES.GRADES, g.id);
      for (const a of attendance) await SchoolDB.delete(SchoolDB.STORES.ATTENDANCE, a.id);
      for (const p of payments) await SchoolDB.delete(SchoolDB.STORES.PAYMENTS, p.id);

      // Supprimer l'élève
      await SchoolDB.delete(SchoolDB.STORES.STUDENTS, studentId);

      UIUtils.showToast('Succès', 'Élève supprimé avec succès', 'success');
      await this.loadData();

    } catch (error) {
      console.error('Erreur suppression:', error);
      UIUtils.showToast('Erreur', 'Impossible de supprimer l\'élève', 'error');
    } finally {
      UIUtils.setLoading(false);
    }
  },

  /**
   * Lance la génération du bulletin
   */
  async printBulletin(studentId) {
    if (window.BulletinModule) {
      BulletinModule.generate(studentId);
    } else {
      Router.navigate('reports');
    }
  },

  /**
   * Gestion de la recherche
   */
  handleSearch: UIUtils ? UIUtils.debounce(function(value) {
    StudentsModule.searchQuery = value;
    StudentsModule.currentPage = 1;
    StudentsModule.renderTable();
  }, 300) : function(value) {
    this.searchQuery = value;
    this.currentPage = 1;
    this.renderTable();
  },

  /**
   * Gestion des filtres
   */
  handleFilter(type, value) {
    if (type === 'class') this.filterClass = value;
    else if (type === 'status') this.filterStatus = value;
    else if (type === 'gender') this.filterGender = value;
    this.currentPage = 1;
    this.renderTable();
  },

  /**
   * Réinitialise tous les filtres
   */
  resetFilters() {
    this.searchQuery = '';
    this.filterClass = '';
    this.filterStatus = '';
    this.filterGender = '';
    this.currentPage = 1;

    const fields = ['studentSearch', 'filterClass', 'filterStatus', 'filterGender'];
    fields.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    this.renderTable();
  },

  /**
   * Tri par colonne
   */
  sortBy_(column) {
    if (this.sortBy === column) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column;
      this.sortDir = 'asc';
    }

    // Mettre à jour les indicateurs de tri
    document.querySelectorAll('[id^="sort_"]').forEach(el => el.textContent = '↕');
    const indicator = document.getElementById(`sort_${column}`);
    if (indicator) indicator.textContent = this.sortDir === 'asc' ? '↓' : '↑';

    this.renderTable();
  },

  /**
   * Navigation paginations
   */
  goToPage(page) {
    StudentsModule.currentPage = page;
    StudentsModule.renderTable();
  },

  /**
   * Exporte les élèves en CSV
   */
  async exportCSV() {
    try {
      const filtered = this.getFilteredStudents();
      const data = filtered.map(s => ({
        'Matricule': s.matricule || '',
        'Nom': s.lastName || '',
        'Prénom': s.firstName || '',
        'Classe': this.allClasses.find(c => c.id === s.classId)?.name || '',
        'Genre': AppConfig.GENDERS[s.gender] || '',
        'Date Naissance': UIUtils.formatDate(s.birthDate) || '',
        'Téléphone Parent': s.parentPhone || '',
        'Nom Parent': s.parentName || '',
        'Statut': AppConfig.STUDENT_STATUS[s.status || 'active']?.label || '',
        'Paiement': AppConfig.PAYMENT_STATUS[s.paymentStatus || 'unpaid']?.label || '',
        'Adresse': s.address || '',
      }));
      UIUtils.downloadCSV(data, `eleves_${new Date().toISOString().split('T')[0]}.csv`);
      UIUtils.showToast('Export réussi', `${data.length} élève(s) exportés`, 'success');
    } catch (error) {
      UIUtils.showToast('Erreur', 'Impossible d\'exporter les données', 'error');
    }
  },

  /**
   * Importe les élèves depuis un CSV
   */
  async importCSV(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      UIUtils.setLoading(true, 'Import en cours...');
      const rows = await UIUtils.readCSV(file);

      if (rows.length === 0) {
        UIUtils.showToast('Fichier vide', 'Le fichier CSV ne contient aucune donnée', 'warning');
        return;
      }

      let imported = 0;
      let errors = 0;

      for (const row of rows) {
        try {
          // Mapper les colonnes CSV -> champs BD
          const student = {
            matricule: row['Matricule'] || row['matricule'] || '',
            lastName: row['Nom'] || row['nom'] || row['lastName'] || '',
            firstName: row['Prénom'] || row['prenom'] || row['firstName'] || '',
            gender: row['Genre'] === 'Masculin' ? 'M' : row['Genre'] === 'Féminin' ? 'F' : '',
            birthDate: row['Date Naissance'] || row['birthDate'] || '',
            parentPhone: row['Téléphone Parent'] || row['parentPhone'] || '',
            parentName: row['Nom Parent'] || row['parentName'] || '',
            status: 'active',
            paymentStatus: 'unpaid',
            yearId: AppState.activeYearId,
          };

          // Trouver la classe par son nom
          const className = row['Classe'] || row['classe'] || '';
          const cls = this.allClasses.find(c =>
            c.name.toLowerCase() === className.toLowerCase()
          );
          if (cls) {
            student.classId = cls.id;
            student.className = cls.name;
          }

          if (!student.lastName && !student.firstName) continue;

          // Générer matricule si absent
          if (!student.matricule) {
            student.matricule = AcademicUtils.generateMatricule(
              AppState.activeYear?.year || '2024-2025',
              this.allStudents.length + imported
            );
          }

          await SchoolDB.add(SchoolDB.STORES.STUDENTS, student);
          imported++;
        } catch (rowErr) {
          errors++;
        }
      }

      await this.loadData();
      UIUtils.showToast('Import terminé',
        `${imported} élève(s) importé(s)${errors > 0 ? `, ${errors} erreur(s)` : ''}`,
        errors > 0 ? 'warning' : 'success'
      );

    } catch (error) {
      console.error('Erreur import CSV:', error);
      UIUtils.showToast('Erreur import', 'Impossible de lire le fichier CSV', 'error');
    } finally {
      UIUtils.setLoading(false);
      event.target.value = '';
    }
  },
};

// Corriger le debounce après que UIUtils est disponible
StudentsModule.handleSearch = function(value) {
  clearTimeout(StudentsModule._searchTimer);
  StudentsModule._searchTimer = setTimeout(() => {
    StudentsModule.searchQuery = value;
    StudentsModule.currentPage = 1;
    StudentsModule.renderTable();
  }, 300);
};

window.StudentsModule = StudentsModule;
