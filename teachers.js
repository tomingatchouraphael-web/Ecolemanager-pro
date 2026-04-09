/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Module Gestion des Enseignants
 * Version 1.0.0
 * ============================================================
 */
'use strict';

const TeachersModule = {
  title: 'Enseignants',
  allTeachers: [],
  allSubjects: [],
  allClasses: [],
  searchQuery: '',
  currentPage: 1,
  itemsPerPage: 12,

  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">Gestion des Enseignants</h1>
            <p class="page-subtitle" id="teachersSubtitle">Chargement...</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" onclick="TeachersModule.exportCSV()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              Exporter
            </button>
            <button class="btn btn-primary" onclick="TeachersModule.showAddModal()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Nouvel Enseignant
            </button>
          </div>
        </div>

        <!-- Barre de recherche -->
        <div class="card" style="margin-bottom: 20px;">
          <div class="card-body" style="padding: 14px 16px;">
            <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
              <div class="search-bar" style="flex: 1; min-width: 200px;">
                <svg class="search-bar-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input type="text" placeholder="Rechercher un enseignant..."
                  oninput="TeachersModule.handleSearch(this.value)">
              </div>
              <span class="badge badge-primary" id="teacherCountBadge">0</span>
            </div>
          </div>
        </div>

        <!-- Grille enseignants -->
        <div class="grid grid-3" id="teachersGrid" style="margin-bottom: 20px;">
          ${Array(6).fill(0).map(() => `
            <div class="card" style="padding: 20px;">
              <div class="skeleton" style="width: 64px; height: 64px; border-radius: 50%; margin-bottom: 12px;"></div>
              <div class="skeleton skeleton-title"></div>
              <div class="skeleton skeleton-text"></div>
            </div>
          `).join('')}
        </div>
        <div id="teachersPagination"></div>
      </div>
    `;
    await this.loadData();
  },

  async loadData() {
    const [teachers, subjects, classes] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.TEACHERS),
      SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
    ]);
    this.allTeachers = teachers;
    this.allSubjects = subjects;
    this.allClasses = classes;
    this.renderGrid();
    const sub = document.getElementById('teachersSubtitle');
    if (sub) sub.textContent = `${teachers.length} enseignant(s) enregistré(s)`;
  },

  getFiltered() {
    let filtered = [...this.allTeachers];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter(t =>
        (t.lastName || '').toLowerCase().includes(q) ||
        (t.firstName || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        (t.speciality || '').toLowerCase().includes(q)
      );
    }
    return filtered;
  },

  renderGrid() {
    const filtered = this.getFiltered();
    const totalPages = Math.max(1, Math.ceil(filtered.length / this.itemsPerPage));
    this.currentPage = Math.min(this.currentPage, totalPages);
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const page = filtered.slice(start, start + this.itemsPerPage);

    const badge = document.getElementById('teacherCountBadge');
    if (badge) badge.textContent = `${filtered.length} enseignant(s)`;

    const grid = document.getElementById('teachersGrid');
    if (!grid) return;

    if (page.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1;">
          <div class="empty-state">
            <div class="empty-state-icon">👨‍🏫</div>
            <div class="empty-state-title">Aucun enseignant trouvé</div>
            <div class="empty-state-text">Commencez par ajouter des enseignants</div>
            <button class="btn btn-primary" style="margin-top: 16px;" onclick="TeachersModule.showAddModal()">
              Ajouter un enseignant
            </button>
          </div>
        </div>
      `;
      return;
    }

    grid.innerHTML = page.map(teacher => {
      // Trouver les matières enseignées
      const teacherSubjects = this.allSubjects.filter(s => s.teacherId === teacher.id);
      const uniqueSubjects = [...new Set(teacherSubjects.map(s => s.name))];
      const classes = [...new Set(teacherSubjects.map(s => {
        const cls = this.allClasses.find(c => c.id === s.classId);
        return cls?.name;
      }).filter(Boolean))];

      return `
        <div class="card" style="padding: 20px; transition: var(--transition-slow);"
          onmouseenter="this.style.transform='translateY(-3px)'"
          onmouseleave="this.style.transform=''">
          <div style="display: flex; align-items: flex-start; gap: 14px; margin-bottom: 14px;">
            <div class="avatar avatar-lg ${UIUtils.getAvatarColor(teacher.id)}">
              ${teacher.photo ? `<img src="${teacher.photo}" alt="">` : UIUtils.getInitials(teacher.firstName, teacher.lastName)}
            </div>
            <div style="flex: 1; min-width: 0;">
              <div style="font-weight: 700; font-size: 0.95rem; margin-bottom: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                ${UIUtils.escapeHtml(teacher.lastName || '')} ${UIUtils.escapeHtml(teacher.firstName || '')}
              </div>
              <div style="font-size: 0.8rem; color: var(--text-secondary);">
                ${UIUtils.escapeHtml(teacher.speciality || teacher.email || '—')}
              </div>
              ${teacher.phone ? `
                <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 2px;">
                  📞 ${UIUtils.escapeHtml(teacher.phone)}
                </div>
              ` : ''}
            </div>
          </div>

          <!-- Matières -->
          ${uniqueSubjects.length > 0 ? `
            <div style="margin-bottom: 10px;">
              <div style="font-size: 0.7rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 6px;">
                Matières (${uniqueSubjects.length})
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                ${uniqueSubjects.slice(0, 3).map(s => `
                  <span class="badge badge-primary" style="font-size: 0.7rem;">${UIUtils.escapeHtml(s)}</span>
                `).join('')}
                ${uniqueSubjects.length > 3 ? `<span class="badge badge-gray">+${uniqueSubjects.length - 3}</span>` : ''}
              </div>
            </div>
          ` : '<div style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 10px;">Aucune matière assignée</div>'}

          <!-- Classes -->
          ${classes.length > 0 ? `
            <div style="margin-bottom: 12px;">
              <div style="font-size: 0.7rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 6px;">
                Classes (${classes.length})
              </div>
              <div style="font-size: 0.8rem; color: var(--text-secondary);">
                ${classes.slice(0, 4).join(', ')}${classes.length > 4 ? '...' : ''}
              </div>
            </div>
          ` : ''}

          <!-- Actions -->
          <div style="display: flex; gap: 6px; border-top: 1px solid var(--border-color); padding-top: 12px; margin-top: 4px;">
            <button class="btn btn-ghost btn-sm" style="flex: 1;" onclick="TeachersModule.showEditModal(${teacher.id})">
              ✏️ Modifier
            </button>
            <button class="btn btn-ghost btn-sm" onclick="TeachersModule.confirmDelete(${teacher.id})" style="color: var(--danger);">
              🗑️
            </button>
          </div>
        </div>
      `;
    }).join('');

    const pagContainer = document.getElementById('teachersPagination');
    if (pagContainer && totalPages > 1) {
      pagContainer.innerHTML = UIUtils.renderPagination(this.currentPage, totalPages, 'TeachersModule.goToPage');
    }
  },

  async showAddModal(editId = null) {
    const classes = this.allClasses;
    let teacher = null;
    if (editId) teacher = await SchoolDB.get(SchoolDB.STORES.TEACHERS, editId);

    UIUtils.createModal({
      id: 'teacherModal',
      title: editId ? 'Modifier Enseignant' : 'Nouvel Enseignant',
      size: 'modal-lg',
      body: `
        <form onsubmit="event.preventDefault()">
          <div style="display: flex; gap: 20px; margin-bottom: 16px; align-items: flex-start;">
            <!-- Photo -->
            <div>
              <div class="form-label">Photo</div>
              <div class="photo-upload">
                <div class="photo-upload-preview" id="teacherPhotoPreview" onclick="document.getElementById('teacherPhotoInput').click()" style="width: 80px; height: 80px;">
                  ${teacher?.photo ?
                    `<img src="${teacher.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">` :
                    `<span style="color:var(--gray-400);font-size:0.7rem;text-align:center;padding:8px;">📷<br>Photo</span>`
                  }
                </div>
                <input type="file" id="teacherPhotoInput" accept="image/*" style="display:none;"
                  onchange="TeachersModule.handlePhoto(event)">
              </div>
            </div>
            <div style="flex: 1;">
              <div class="form-row">
                <div class="form-group" style="margin:0">
                  <label class="form-label">Nom <span class="required">*</span></label>
                  <input type="text" id="tLastName" class="form-control" placeholder="Nom" value="${teacher?.lastName || ''}">
                </div>
                <div class="form-group" style="margin:0">
                  <label class="form-label">Prénom <span class="required">*</span></label>
                  <input type="text" id="tFirstName" class="form-control" placeholder="Prénom" value="${teacher?.firstName || ''}">
                </div>
              </div>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group" style="margin:0">
              <label class="form-label">Spécialité / Matière principale</label>
              <input type="text" id="tSpeciality" class="form-control" placeholder="Ex: Mathématiques" value="${teacher?.speciality || ''}">
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Téléphone</label>
              <input type="tel" id="tPhone" class="form-control" placeholder="+237 000 000 000" value="${teacher?.phone || ''}">
            </div>
          </div>

          <div class="form-row" style="margin-top:12px">
            <div class="form-group" style="margin:0">
              <label class="form-label">Email</label>
              <input type="email" id="tEmail" class="form-control" placeholder="email@exemple.com" value="${teacher?.email || ''}">
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Qualification</label>
              <input type="text" id="tQualification" class="form-control" placeholder="Ex: Licencié, Master..." value="${teacher?.qualification || ''}">
            </div>
          </div>

          <div class="form-group" style="margin-top:12px">
            <label class="form-label">Adresse</label>
            <input type="text" id="tAddress" class="form-control" placeholder="Quartier, ville" value="${teacher?.address || ''}">
          </div>

          <div class="form-group" style="margin-top:8px">
            <label class="form-label">Notes</label>
            <textarea id="tNotes" class="form-control" rows="2">${teacher?.notes || ''}</textarea>
          </div>
        </form>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('teacherModal')">Annuler</button>
        <button class="btn btn-primary" onclick="TeachersModule.saveTeacher(${editId || 'null'})">
          Enregistrer
        </button>
      `,
    });
    window._teacherPhotoData = teacher?.photo || null;
  },

  handlePhoto(event) {
    const file = event.target.files[0];
    if (!file || file.size > 500 * 1024) {
      UIUtils.showToast('Photo trop volumineuse', 'Max 500KB', 'warning'); return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      window._teacherPhotoData = e.target.result;
      const preview = document.getElementById('teacherPhotoPreview');
      if (preview) preview.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">`;
    };
    reader.readAsDataURL(file);
  },

  async saveTeacher(editId = null) {
    const data = {
      lastName: document.getElementById('tLastName')?.value?.trim() || '',
      firstName: document.getElementById('tFirstName')?.value?.trim() || '',
      speciality: document.getElementById('tSpeciality')?.value?.trim() || '',
      phone: document.getElementById('tPhone')?.value?.trim() || '',
      email: document.getElementById('tEmail')?.value?.trim() || '',
      qualification: document.getElementById('tQualification')?.value?.trim() || '',
      address: document.getElementById('tAddress')?.value?.trim() || '',
      notes: document.getElementById('tNotes')?.value?.trim() || '',
      photo: window._teacherPhotoData || null,
    };
    if (!data.lastName || !data.firstName) {
      UIUtils.showToast('Champs requis', 'Nom et prénom sont obligatoires', 'warning'); return;
    }
    try {
      if (editId) {
        const existing = await SchoolDB.get(SchoolDB.STORES.TEACHERS, editId);
        await SchoolDB.put(SchoolDB.STORES.TEACHERS, { ...existing, ...data });
        UIUtils.showToast('Succès', 'Enseignant modifié', 'success');
      } else {
        await SchoolDB.add(SchoolDB.STORES.TEACHERS, data);
        UIUtils.showToast('Succès', 'Enseignant ajouté', 'success');
      }
      UIUtils.closeModal('teacherModal');
      await this.loadData();
    } catch (e) {
      UIUtils.showToast('Erreur', 'Impossible d\'enregistrer', 'error');
    }
  },

  async showEditModal(id) { this.showAddModal(id); },

  async confirmDelete(id) {
    const t = await SchoolDB.get(SchoolDB.STORES.TEACHERS, id);
    if (!t) return;
    UIUtils.showConfirm('Supprimer enseignant?',
      `Supprimer "${t.firstName} ${t.lastName}" ? Ses matières ne seront pas supprimées.`,
      async () => {
        await SchoolDB.delete(SchoolDB.STORES.TEACHERS, id);
        UIUtils.showToast('Succès', 'Enseignant supprimé', 'success');
        await this.loadData();
      }, 'Supprimer', 'danger'
    );
  },

  handleSearch(value) {
    clearTimeout(this._st);
    this._st = setTimeout(() => {
      this.searchQuery = value;
      this.currentPage = 1;
      this.renderGrid();
    }, 300);
  },

  goToPage(page) { TeachersModule.currentPage = page; TeachersModule.renderGrid(); },

  async exportCSV() {
    const data = this.allTeachers.map(t => ({
      'Nom': t.lastName, 'Prénom': t.firstName, 'Spécialité': t.speciality,
      'Téléphone': t.phone, 'Email': t.email, 'Qualification': t.qualification,
    }));
    UIUtils.downloadCSV(data, 'enseignants.csv');
  },
};

// ============================================================
// MODULE CLASSES
// ============================================================
const ClassesModule = {
  title: 'Classes',
  allClasses: [],
  allStudents: [],
  allSubjects: [],
  allTeachers: [],

  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">Gestion des Classes</h1>
            <p class="page-subtitle" id="classesSubtitle">Chargement...</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" onclick="ClassesModule.showAddModal()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Nouvelle Classe
            </button>
          </div>
        </div>

        <!-- Collège -->
        <div style="margin-bottom: 24px;">
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 14px;">
            <div style="background: var(--primary); color: white; padding: 4px 14px; border-radius: 20px; font-size: 0.8rem; font-weight: 700;">
              🏫 COLLÈGE
            </div>
            <div style="flex: 1; height: 1px; background: var(--border-color);"></div>
          </div>
          <div class="grid grid-4" id="collegeGrid">
            <div class="skeleton skeleton-card" style="height: 140px;"></div>
          </div>
        </div>

        <!-- Lycée -->
        <div>
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 14px;">
            <div style="background: var(--secondary); color: white; padding: 4px 14px; border-radius: 20px; font-size: 0.8rem; font-weight: 700;">
              🎓 LYCÉE
            </div>
            <div style="flex: 1; height: 1px; background: var(--border-color);"></div>
          </div>
          <div class="grid grid-4" id="lyceeGrid">
            <div class="skeleton skeleton-card" style="height: 140px;"></div>
          </div>
        </div>
      </div>
    `;
    await this.loadData();
  },

  async loadData() {
    const [classes, students, subjects, teachers] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
      SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
      SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
      SchoolDB.getAll(SchoolDB.STORES.TEACHERS),
    ]);
    this.allClasses = classes;
    this.allStudents = students;
    this.allSubjects = subjects;
    this.allTeachers = teachers;
    this.renderGrids();

    const sub = document.getElementById('classesSubtitle');
    if (sub) sub.textContent = `${classes.length} classe(s) • ${students.filter(s => !s.status || s.status === 'active').length} élèves actifs`;
  },

  renderGrids() {
    const collegeLevels = AppConfig.LEVELS.college;
    const lyceeLevels = AppConfig.LEVELS.lycee;

    const collegeClasses = this.allClasses.filter(c => collegeLevels.includes(c.level));
    const lyceeClasses = this.allClasses.filter(c => lyceeLevels.includes(c.level));

    document.getElementById('collegeGrid').innerHTML = this._renderClassCards(collegeClasses) || '<div class="text-muted text-sm">Aucune classe collège</div>';
    document.getElementById('lyceeGrid').innerHTML = this._renderClassCards(lyceeClasses) || '<div class="text-muted text-sm">Aucune classe lycée</div>';
  },

  _renderClassCards(classes) {
    return classes.sort((a, b) => (a.order || 0) - (b.order || 0)).map(cls => {
      const studentCount = this.allStudents.filter(s => s.classId === cls.id && (s.status === 'active' || !s.status)).length;
      const subjectCount = this.allSubjects.filter(s => s.classId === cls.id).length;
      const fillPct = cls.maxStudents ? Math.min(100, Math.round(studentCount / cls.maxStudents * 100)) : 0;
      const isCollege = AppConfig.LEVELS.college.includes(cls.level);

      return `
        <div class="card" style="cursor: pointer; transition: var(--transition-slow);"
          onmouseenter="this.style.transform='translateY(-2px)'"
          onmouseleave="this.style.transform=''">
          <div style="padding: 16px 16px 12px; border-bottom: 3px solid ${isCollege ? 'var(--primary)' : 'var(--secondary)'};">
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
              <div>
                <div style="font-family: var(--font-display); font-size: 1.1rem; font-weight: 700;">${UIUtils.escapeHtml(cls.name)}</div>
                <div style="font-size: 0.75rem; color: var(--text-secondary);">Niveau: ${UIUtils.escapeHtml(cls.level)}</div>
              </div>
              <span class="badge ${isCollege ? 'badge-primary' : 'badge-success'}">${isCollege ? 'Collège' : 'Lycée'}</span>
            </div>
          </div>
          <div style="padding: 12px 16px;">
            <div style="display: flex; justify-content: space-around; text-align: center; margin-bottom: 12px;">
              <div>
                <div style="font-size: 1.3rem; font-weight: 700; color: var(--primary);">${studentCount}</div>
                <div style="font-size: 0.7rem; color: var(--text-secondary);">Élèves</div>
              </div>
              <div>
                <div style="font-size: 1.3rem; font-weight: 700; color: var(--secondary);">${subjectCount}</div>
                <div style="font-size: 0.7rem; color: var(--text-secondary);">Matières</div>
              </div>
              ${cls.maxStudents ? `
              <div>
                <div style="font-size: 1.3rem; font-weight: 700; color: ${fillPct >= 90 ? 'var(--danger)' : 'var(--accent)'};">${fillPct}%</div>
                <div style="font-size: 0.7rem; color: var(--text-secondary);">Remplissage</div>
              </div>
              ` : ''}
            </div>
            ${cls.maxStudents ? `
              <div class="progress progress-sm" style="margin-bottom: 10px;">
                <div class="progress-bar" style="width: ${fillPct}%; background: ${fillPct >= 90 ? 'var(--danger)' : fillPct >= 70 ? 'var(--warning)' : 'var(--primary)'}"></div>
              </div>
            ` : ''}
            <div style="display: flex; gap: 6px;">
              <button class="btn btn-ghost btn-sm" style="flex:1;" onclick="ClassesModule.viewClass(${cls.id})">
                Voir détails
              </button>
              <button class="btn btn-ghost btn-sm" onclick="ClassesModule.showEditModal(${cls.id})">✏️</button>
              <button class="btn btn-ghost btn-sm" onclick="ClassesModule.confirmDelete(${cls.id})" style="color:var(--danger);">🗑️</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  async showAddModal(editId = null) {
    let cls = null;
    if (editId) cls = await SchoolDB.get(SchoolDB.STORES.CLASSES, editId);

    const levels = [...AppConfig.LEVELS.college, ...AppConfig.LEVELS.lycee];
    UIUtils.createModal({
      id: 'classModal',
      title: editId ? 'Modifier Classe' : 'Nouvelle Classe',
      size: 'modal-md',
      body: `
        <form onsubmit="event.preventDefault()">
          <div class="form-row">
            <div class="form-group" style="margin:0">
              <label class="form-label">Nom de la classe <span class="required">*</span></label>
              <input type="text" id="cName" class="form-control" placeholder="Ex: 6ème A" value="${cls?.name || ''}">
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Niveau <span class="required">*</span></label>
              <select id="cLevel" class="form-control">
                <option value="">Sélectionner</option>
                ${levels.map(l => `<option value="${l}" ${cls?.level === l ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row" style="margin-top:12px">
            <div class="form-group" style="margin:0">
              <label class="form-label">Section</label>
              <input type="text" id="cSection" class="form-control" placeholder="A, B, C..." value="${cls?.section || ''}">
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Effectif maximum</label>
              <input type="number" id="cMaxStudents" class="form-control" min="1" max="100" placeholder="45" value="${cls?.maxStudents || ''}">
            </div>
          </div>
          <div class="form-group" style="margin-top:12px">
            <label class="form-label">Salle de classe</label>
            <input type="text" id="cRoom" class="form-control" placeholder="Ex: Salle B12" value="${cls?.room || ''}">
          </div>
        </form>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('classModal')">Annuler</button>
        <button class="btn btn-primary" onclick="ClassesModule.saveClass(${editId || 'null'})">Enregistrer</button>
      `,
    });
  },

  async saveClass(editId = null) {
    const data = {
      name: document.getElementById('cName')?.value?.trim() || '',
      level: document.getElementById('cLevel')?.value || '',
      section: document.getElementById('cSection')?.value?.trim() || '',
      maxStudents: parseInt(document.getElementById('cMaxStudents')?.value) || null,
      room: document.getElementById('cRoom')?.value?.trim() || '',
      yearId: AppState.activeYearId,
    };
    if (!data.name || !data.level) {
      UIUtils.showToast('Champs requis', 'Le nom et le niveau sont obligatoires', 'warning'); return;
    }
    try {
      if (editId) {
        const existing = await SchoolDB.get(SchoolDB.STORES.CLASSES, editId);
        await SchoolDB.put(SchoolDB.STORES.CLASSES, { ...existing, ...data });
        UIUtils.showToast('Succès', 'Classe modifiée', 'success');
      } else {
        await SchoolDB.add(SchoolDB.STORES.CLASSES, data);
        UIUtils.showToast('Succès', 'Classe ajoutée', 'success');
      }
      UIUtils.closeModal('classModal');
      await this.loadData();
    } catch (e) {
      UIUtils.showToast('Erreur', 'Impossible d\'enregistrer', 'error');
    }
  },

  async showEditModal(id) { this.showAddModal(id); },

  async viewClass(classId) {
    const cls = this.allClasses.find(c => c.id === classId);
    if (!cls) return;
    const students = this.allStudents.filter(s => s.classId === classId);
    const subjects = this.allSubjects.filter(s => s.classId === classId);

    UIUtils.createModal({
      id: 'viewClassModal',
      title: `Classe: ${cls.name}`,
      size: 'modal-lg',
      body: `
        <div class="grid grid-3" style="margin-bottom: 16px;">
          ${[
            { label: 'Élèves', value: students.length, icon: '👨‍🎓', color: 'var(--primary)' },
            { label: 'Matières', value: subjects.length, icon: '📚', color: 'var(--secondary)' },
            { label: 'Capacité', value: cls.maxStudents || '∞', icon: '🏫', color: 'var(--accent)' },
          ].map(s => `
            <div style="text-align:center; padding:14px; background:var(--gray-50); border-radius:10px; border:1px solid var(--border-color);">
              <div style="font-size:1.5rem; margin-bottom:4px;">${s.icon}</div>
              <div style="font-size:1.4rem; font-weight:700; color:${s.color};">${s.value}</div>
              <div style="font-size:0.75rem; color:var(--text-secondary);">${s.label}</div>
            </div>
          `).join('')}
        </div>

        <div class="tabs" id="classDetailTabs">
          <button class="tab active" onclick="ClassesModule.switchTab('students', this)">Élèves</button>
          <button class="tab" onclick="ClassesModule.switchTab('subjects', this)">Matières</button>
        </div>

        <div id="classTabContent">
          ${this._renderStudentsTab(students)}
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('viewClassModal')">Fermer</button>
        <button class="btn btn-primary" onclick="UIUtils.closeModal('viewClassModal'); Router.navigate('grades', {classId: ${classId}})">
          Saisir notes
        </button>
      `,
    });
    // Stocker le contexte pour le switch de tab
    window._viewClassId = classId;
    window._viewClassStudents = students;
    window._viewClassSubjects = subjects;
  },

  switchTab(tab, btn) {
    document.querySelectorAll('#classDetailTabs .tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    const content = document.getElementById('classTabContent');
    if (!content) return;
    if (tab === 'students') {
      content.innerHTML = this._renderStudentsTab(window._viewClassStudents || []);
    } else {
      content.innerHTML = this._renderSubjectsTab(window._viewClassSubjects || []);
    }
  },

  _renderStudentsTab(students) {
    if (students.length === 0) return '<div class="empty-state" style="padding:24px"><div class="empty-state-icon">👨‍🎓</div><div class="empty-state-title">Aucun élève dans cette classe</div></div>';
    return `
      <table class="table">
        <thead><tr><th>#</th><th>Élève</th><th>Genre</th><th>Matricule</th><th>Statut</th></tr></thead>
        <tbody>
          ${students.map((s, i) => `
            <tr>
              <td class="text-muted text-sm">${i + 1}</td>
              <td>
                <div style="display:flex;align-items:center;gap:8px;">
                  <div class="avatar avatar-sm ${UIUtils.getAvatarColor(s.id)}">
                    ${s.photo ? `<img src="${s.photo}">` : UIUtils.getInitials(s.firstName, s.lastName)}
                  </div>
                  <span style="font-weight:500;">${UIUtils.escapeHtml(s.lastName)} ${UIUtils.escapeHtml(s.firstName)}</span>
                </div>
              </td>
              <td>${s.gender === 'M' ? '♂' : s.gender === 'F' ? '♀' : '—'}</td>
              <td><code style="font-size:0.8rem;">${UIUtils.escapeHtml(s.matricule || '—')}</code></td>
              <td>${UIUtils.badge(AppConfig.STUDENT_STATUS[s.status || 'active']?.label || 'Actif', AppConfig.STUDENT_STATUS[s.status || 'active']?.badge || 'badge-success')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  },

  _renderSubjectsTab(subjects) {
    if (subjects.length === 0) return '<div class="empty-state" style="padding:24px"><div class="empty-state-icon">📚</div><div class="empty-state-title">Aucune matière assignée</div></div>';
    return `
      <table class="table">
        <thead><tr><th>Matière</th><th>Coeff.</th><th>Enseignant</th></tr></thead>
        <tbody>
          ${subjects.map(s => {
            const teacher = ClassesModule.allTeachers.find(t => t.id === s.teacherId);
            return `
              <tr>
                <td style="font-weight:500;">${UIUtils.escapeHtml(s.name)}</td>
                <td><span class="badge badge-primary">${s.coefficient}</span></td>
                <td>${teacher ? `${UIUtils.escapeHtml(teacher.firstName)} ${UIUtils.escapeHtml(teacher.lastName)}` : '<span class="text-muted">Non assigné</span>'}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  async confirmDelete(id) {
    const cls = await SchoolDB.get(SchoolDB.STORES.CLASSES, id);
    if (!cls) return;
    const count = this.allStudents.filter(s => s.classId === id).length;
    UIUtils.showConfirm('Supprimer cette classe?',
      `Supprimer "${cls.name}" ? ${count > 0 ? `Attention: ${count} élève(s) sont dans cette classe.` : ''}`,
      async () => {
        await SchoolDB.delete(SchoolDB.STORES.CLASSES, id);
        UIUtils.showToast('Succès', 'Classe supprimée', 'success');
        await this.loadData();
      }, 'Supprimer', 'danger'
    );
  },
};

// ============================================================
// MODULE MATIÈRES
// ============================================================
const SubjectsModule = {
  title: 'Matières',
  allSubjects: [],
  allClasses: [],
  allTeachers: [],
  filterClass: '',

  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">Gestion des Matières</h1>
            <p class="page-subtitle" id="subjectsSubtitle">Chargement...</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" onclick="SubjectsModule.showAddModal()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Nouvelle Matière
            </button>
          </div>
        </div>

        <!-- Filtre -->
        <div class="card" style="margin-bottom:20px;">
          <div class="card-body" style="padding:14px 16px;">
            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
              <div class="form-group" style="margin:0;min-width:200px;">
                <select class="form-control" id="subjectClassFilter" onchange="SubjectsModule.handleFilter(this.value)">
                  <option value="">Toutes les classes</option>
                </select>
              </div>
              <span class="badge badge-primary" id="subjectCountBadge">0</span>
            </div>
          </div>
        </div>

        <!-- Tableau matières -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Liste des matières</h3>
          </div>
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Matière</th>
                  <th>Abrévi.</th>
                  <th>Coefficient</th>
                  <th>Classe</th>
                  <th>Enseignant</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody id="subjectsTableBody">
                <tr><td colspan="6" style="text-align:center;padding:40px;">
                  <div class="loading-spinner" style="width:28px;height:28px;margin:0 auto 8px;"></div>
                  Chargement...
                </td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    await this.loadData();
  },

  async loadData() {
    const [subjects, classes, teachers] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
      SchoolDB.getAll(SchoolDB.STORES.TEACHERS),
    ]);
    this.allSubjects = subjects;
    this.allClasses = classes;
    this.allTeachers = teachers;

    const sel = document.getElementById('subjectClassFilter');
    if (sel) {
      sel.innerHTML = '<option value="">Toutes les classes</option>' +
        classes.map(c => `<option value="${c.id}" ${this.filterClass == c.id ? 'selected' : ''}>${UIUtils.escapeHtml(c.name)}</option>`).join('');
    }
    this.renderTable();

    const sub = document.getElementById('subjectsSubtitle');
    if (sub) sub.textContent = `${subjects.length} matière(s) au total`;
  },

  getFiltered() {
    return this.filterClass ?
      this.allSubjects.filter(s => s.classId == this.filterClass) :
      this.allSubjects;
  },

  renderTable() {
    const filtered = this.getFiltered();
    const badge = document.getElementById('subjectCountBadge');
    if (badge) badge.textContent = `${filtered.length} matière(s)`;

    const tbody = document.getElementById('subjectsTableBody');
    if (!tbody) return;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">
        <div class="empty-state-icon">📚</div>
        <div class="empty-state-title">Aucune matière trouvée</div>
        <button class="btn btn-primary" style="margin-top:16px;" onclick="SubjectsModule.showAddModal()">Ajouter une matière</button>
      </div></td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(s => {
      const cls = this.allClasses.find(c => c.id === s.classId);
      const teacher = this.allTeachers.find(t => t.id === s.teacherId);
      return `
        <tr>
          <td style="font-weight:600;">${UIUtils.escapeHtml(s.name)}</td>
          <td><code style="font-size:0.8rem;background:var(--gray-100);padding:2px 6px;border-radius:4px;">${UIUtils.escapeHtml(s.shortName || '—')}</code></td>
          <td>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="badge badge-accent" style="min-width:30px;justify-content:center;">×${s.coefficient || 1}</span>
            </div>
          </td>
          <td>${cls ? `<span class="badge badge-info">${UIUtils.escapeHtml(cls.name)}</span>` : '<span class="text-muted">—</span>'}</td>
          <td>
            ${teacher ?
              `<div style="display:flex;align-items:center;gap:8px;">
                <div class="avatar avatar-xs ${UIUtils.getAvatarColor(teacher.id)}">${UIUtils.getInitials(teacher.firstName, teacher.lastName)}</div>
                <span style="font-size:0.875rem;">${UIUtils.escapeHtml(teacher.firstName)} ${UIUtils.escapeHtml(teacher.lastName)}</span>
              </div>` :
              '<span class="badge badge-gray">Non assigné</span>'
            }
          </td>
          <td>
            <div class="table-actions">
              <button class="btn btn-icon btn-sm btn-ghost" onclick="SubjectsModule.showEditModal(${s.id})" title="Modifier">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button class="btn btn-icon btn-sm btn-ghost" onclick="SubjectsModule.confirmDelete(${s.id})" title="Supprimer" style="color:var(--danger);">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  async showAddModal(editId = null) {
    let subj = null;
    if (editId) subj = await SchoolDB.get(SchoolDB.STORES.SUBJECTS, editId);

    UIUtils.createModal({
      id: 'subjectModal',
      title: editId ? 'Modifier Matière' : 'Nouvelle Matière',
      size: 'modal-md',
      body: `
        <form onsubmit="event.preventDefault()">
          <div class="form-row">
            <div class="form-group" style="margin:0">
              <label class="form-label">Nom de la matière <span class="required">*</span></label>
              <input type="text" id="sName" class="form-control" placeholder="Ex: Mathématiques" value="${subj?.name || ''}">
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Abréviation</label>
              <input type="text" id="sShortName" class="form-control" placeholder="Ex: MATHS" maxlength="8" value="${subj?.shortName || ''}">
            </div>
          </div>
          <div class="form-row" style="margin-top:12px">
            <div class="form-group" style="margin:0">
              <label class="form-label">Coefficient <span class="required">*</span></label>
              <input type="number" id="sCoefficient" class="form-control" min="1" max="10" value="${subj?.coefficient || 1}">
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Classe <span class="required">*</span></label>
              <select id="sClassId" class="form-control">
                <option value="">Sélectionner une classe</option>
                ${this.allClasses.map(c => `<option value="${c.id}" ${subj?.classId === c.id ? 'selected' : ''}>${UIUtils.escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-top:12px">
            <label class="form-label">Enseignant assigné</label>
            <select id="sTeacherId" class="form-control">
              <option value="">Aucun enseignant</option>
              ${this.allTeachers.map(t => `<option value="${t.id}" ${subj?.teacherId === t.id ? 'selected' : ''}>${UIUtils.escapeHtml(t.firstName)} ${UIUtils.escapeHtml(t.lastName)}</option>`).join('')}
            </select>
          </div>
        </form>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('subjectModal')">Annuler</button>
        <button class="btn btn-primary" onclick="SubjectsModule.saveSubject(${editId || 'null'})">Enregistrer</button>
      `,
    });
  },

  async saveSubject(editId = null) {
    const data = {
      name: document.getElementById('sName')?.value?.trim() || '',
      shortName: document.getElementById('sShortName')?.value?.trim().toUpperCase() || '',
      coefficient: parseInt(document.getElementById('sCoefficient')?.value) || 1,
      classId: parseInt(document.getElementById('sClassId')?.value) || null,
      teacherId: parseInt(document.getElementById('sTeacherId')?.value) || null,
      yearId: AppState.activeYearId,
    };
    if (!data.name || !data.classId) {
      UIUtils.showToast('Champs requis', 'Nom et classe sont obligatoires', 'warning'); return;
    }
    try {
      if (editId) {
        const existing = await SchoolDB.get(SchoolDB.STORES.SUBJECTS, editId);
        await SchoolDB.put(SchoolDB.STORES.SUBJECTS, { ...existing, ...data });
        UIUtils.showToast('Succès', 'Matière modifiée', 'success');
      } else {
        await SchoolDB.add(SchoolDB.STORES.SUBJECTS, data);
        UIUtils.showToast('Succès', 'Matière ajoutée', 'success');
      }
      UIUtils.closeModal('subjectModal');
      await this.loadData();
    } catch (e) {
      UIUtils.showToast('Erreur', 'Impossible d\'enregistrer', 'error');
    }
  },

  async showEditModal(id) { this.showAddModal(id); },

  async confirmDelete(id) {
    const s = await SchoolDB.get(SchoolDB.STORES.SUBJECTS, id);
    if (!s) return;
    UIUtils.showConfirm('Supprimer cette matière?',
      `Supprimer "${s.name}" ? Les notes associées ne seront pas supprimées.`,
      async () => {
        await SchoolDB.delete(SchoolDB.STORES.SUBJECTS, id);
        UIUtils.showToast('Succès', 'Matière supprimée', 'success');
        await this.loadData();
      }, 'Supprimer', 'danger'
    );
  },

  handleFilter(classId) {
    this.filterClass = classId;
    this.renderTable();
  },
};

window.TeachersModule = TeachersModule;
window.ClassesModule = ClassesModule;
window.SubjectsModule = SubjectsModule;
