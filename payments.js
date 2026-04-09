/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Modules Paiements, Absences, Parents, Rapports
 * Version 1.0.0
 * ============================================================
 */
'use strict';

// ============================================================
// MODULE PAIEMENTS
// ============================================================
const PaymentsModule = {
  title: 'Paiements',
  allPayments: [],
  allStudents: [],
  allClasses: [],
  filterStatus: '',
  filterClass: '',
  searchQuery: '',
  currentPage: 1,
  itemsPerPage: 15,

  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">Gestion des Paiements</h1>
            <p class="page-subtitle" id="paySubtitle">Chargement...</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" onclick="PaymentsModule.exportCSV()">📥 Exporter</button>
            <button class="btn btn-ghost btn-sm" onclick="PaymentsModule.showInsolvents()">💸 Insolvables</button>
            <button class="btn btn-primary" onclick="PaymentsModule.showAddModal()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Nouveau Paiement
            </button>
          </div>
        </div>

        <!-- Stats paiements -->
        <div class="grid grid-4" id="payStatsGrid" style="margin-bottom:20px;">
          ${Array(4).fill(0).map(() => `<div class="card" style="padding:20px;"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text"></div></div>`).join('')}
        </div>

        <!-- Filtres -->
        <div class="card" style="margin-bottom:16px;">
          <div class="card-body" style="padding:14px 16px;">
            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
              <div class="search-bar" style="flex:1;min-width:180px;">
                <svg class="search-bar-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input type="text" placeholder="Rechercher un élève..." oninput="PaymentsModule.handleSearch(this.value)">
              </div>
              <select class="form-control" style="width:auto;" onchange="PaymentsModule.filterStatus=this.value;PaymentsModule.currentPage=1;PaymentsModule.renderTable()">
                <option value="">Tous statuts</option>
                ${Object.entries(AppConfig.PAYMENT_STATUS).map(([k,v]) => `<option value="${k}">${v.label}</option>`).join('')}
              </select>
              <select class="form-control" style="width:auto;" id="payClassFilter" onchange="PaymentsModule.filterClass=this.value;PaymentsModule.currentPage=1;PaymentsModule.renderTable()">
                <option value="">Toutes les classes</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Tableau -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Historique des paiements</h3>
            <span class="badge badge-primary" id="payCountBadge">0</span>
          </div>
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Classe</th>
                  <th>Montant</th>
                  <th>Mode</th>
                  <th>Date</th>
                  <th>Référence</th>
                  <th>Statut</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody id="payTableBody">
                <tr><td colspan="8" style="text-align:center;padding:40px;"><div class="loading-spinner" style="width:28px;height:28px;margin:0 auto 8px;"></div>Chargement...</td></tr>
              </tbody>
            </table>
          </div>
          <div class="card-footer" id="payPagination"></div>
        </div>
      </div>
    `;
    await this.loadData();
  },

  async loadData() {
    const [payments, students, classes] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.PAYMENTS),
      SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
    ]);
    this.allPayments = payments;
    this.allStudents = students;
    this.allClasses = classes;

    const classFilter = document.getElementById('payClassFilter');
    if (classFilter) {
      classFilter.innerHTML = '<option value="">Toutes les classes</option>' +
        classes.map(c => `<option value="${c.id}">${UIUtils.escapeHtml(c.name)}</option>`).join('');
    }

    this.renderStats();
    this.renderTable();

    const sub = document.getElementById('paySubtitle');
    const total = payments.filter(p => p.status === 'paid').reduce((s, p) => s + (p.amount || 0), 0);
    if (sub) sub.textContent = `${payments.length} paiement(s) • Total encaissé: ${UIUtils.formatMoney(total)}`;
  },

  renderStats() {
    const grid = document.getElementById('payStatsGrid');
    if (!grid) return;
    const yearId = AppState.activeYearId;
    const yearPays = yearId ? this.allPayments.filter(p => p.yearId === yearId || !p.yearId) : this.allPayments;
    const paid = yearPays.filter(p => p.status === 'paid');
    const pending = yearPays.filter(p => p.status === 'partial');
    const unpaid = this.allStudents.filter(s => {
      const sp = yearPays.filter(p => p.studentId === s.id && p.status === 'paid');
      return sp.reduce((sum, p) => sum + (p.amount || 0), 0) === 0 && (s.status === 'active' || !s.status);
    });

    const totalCollected = paid.reduce((s, p) => s + (p.amount || 0), 0);
    const stats = [
      { label: 'Total Encaissé', value: UIUtils.formatMoney(totalCollected), icon: '💰', color: 'var(--success)', bg: 'var(--success-bg)' },
      { label: 'Paiements Complets', value: paid.length, icon: '✅', color: 'var(--primary)', bg: 'var(--primary-50)' },
      { label: 'Paiements Partiels', value: pending.length, icon: '⏳', color: 'var(--warning)', bg: 'var(--warning-bg)' },
      { label: 'Élèves Insolvables', value: unpaid.length, icon: '❌', color: 'var(--danger)', bg: 'var(--danger-bg)' },
    ];
    grid.innerHTML = stats.map(s => `
      <div class="card" style="padding:16px;border-left:4px solid ${s.color};">
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="width:40px;height:40px;background:${s.bg};border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.2rem;flex-shrink:0;">${s.icon}</div>
          <div>
            <div style="font-family:var(--font-display);font-size:1.1rem;font-weight:700;color:${s.color};">${s.value}</div>
            <div style="font-size:0.75rem;color:var(--text-secondary);">${s.label}</div>
          </div>
        </div>
      </div>
    `).join('');
  },

  getFiltered() {
    let filtered = [...this.allPayments];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter(p => {
        const s = this.allStudents.find(st => st.id === p.studentId);
        return s && ((s.lastName || '').toLowerCase().includes(q) || (s.firstName || '').toLowerCase().includes(q));
      });
    }
    if (this.filterStatus) filtered = filtered.filter(p => p.status === this.filterStatus);
    if (this.filterClass) {
      const classStudentIds = this.allStudents.filter(s => s.classId == this.filterClass).map(s => s.id);
      filtered = filtered.filter(p => classStudentIds.includes(p.studentId));
    }
    return filtered.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
  },

  renderTable() {
    const filtered = this.getFiltered();
    const totalPages = Math.max(1, Math.ceil(filtered.length / this.itemsPerPage));
    this.currentPage = Math.min(this.currentPage, totalPages);
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const page = filtered.slice(start, start + this.itemsPerPage);

    const badge = document.getElementById('payCountBadge');
    if (badge) badge.textContent = `${filtered.length}`;

    const tbody = document.getElementById('payTableBody');
    if (!tbody) return;

    if (page.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state" style="padding:40px;">
        <div class="empty-state-icon">💳</div>
        <div class="empty-state-title">Aucun paiement trouvé</div>
        <button class="btn btn-primary" style="margin-top:12px;" onclick="PaymentsModule.showAddModal()">Enregistrer un paiement</button>
      </div></td></tr>`;
      return;
    }

    tbody.innerHTML = page.map(p => {
      const student = this.allStudents.find(s => s.id === p.studentId);
      const cls = student ? this.allClasses.find(c => c.id === student.classId) : null;
      const statusConfig = AppConfig.PAYMENT_STATUS[p.status] || AppConfig.PAYMENT_STATUS.unpaid;
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:8px;">
              <div class="avatar avatar-xs ${UIUtils.getAvatarColor(student?.id || 0)}">
                ${student?.photo ? `<img src="${student.photo}">` : UIUtils.getInitials(student?.firstName, student?.lastName)}
              </div>
              <span style="font-weight:500;font-size:0.875rem;">${student ? `${UIUtils.escapeHtml(student.lastName)} ${UIUtils.escapeHtml(student.firstName)}` : '?'}</span>
            </div>
          </td>
          <td>${cls ? `<span class="badge badge-info">${UIUtils.escapeHtml(cls.name)}</span>` : '—'}</td>
          <td style="font-weight:700;color:var(--success);">${UIUtils.formatMoney(p.amount)}</td>
          <td><span class="badge badge-gray">${AppConfig.PAYMENT_MODES[p.mode] || p.mode || '—'}</span></td>
          <td class="text-sm">${UIUtils.formatDate(p.date)}</td>
          <td><code style="font-size:0.75rem;">${UIUtils.escapeHtml(p.reference || '—')}</code></td>
          <td>${UIUtils.badge(statusConfig.label, statusConfig.badge)}</td>
          <td>
            <div class="table-actions">
              <button class="btn btn-icon-sm btn-ghost" onclick="PaymentsModule.showEditModal(${p.id})">✏️</button>
              <button class="btn btn-icon-sm btn-ghost" onclick="PaymentsModule.confirmDelete(${p.id})" style="color:var(--danger);">🗑️</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    const pagEl = document.getElementById('payPagination');
    if (pagEl) {
      pagEl.innerHTML = totalPages > 1 ?
        UIUtils.renderPagination(this.currentPage, totalPages, 'PaymentsModule.goToPage') :
        `<div class="text-sm text-muted">${filtered.length} paiement(s)</div>`;
    }
  },

  async showAddModal(editId = null) {
    let pay = null;
    if (editId) pay = await SchoolDB.get(SchoolDB.STORES.PAYMENTS, editId);

    UIUtils.createModal({
      id: 'payModal',
      title: editId ? 'Modifier Paiement' : 'Nouveau Paiement',
      size: 'modal-md',
      body: `
        <form onsubmit="event.preventDefault()">
          <div class="form-group">
            <label class="form-label">Élève <span class="required">*</span></label>
            <select id="pStudentId" class="form-control" required>
              <option value="">Sélectionner un élève</option>
              ${this.allStudents.map(s => {
                const cls = this.allClasses.find(c => c.id === s.classId);
                return `<option value="${s.id}" ${pay?.studentId === s.id ? 'selected' : ''}>${UIUtils.escapeHtml(s.lastName)} ${UIUtils.escapeHtml(s.firstName)} ${cls ? `(${cls.name})` : ''}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="form-row" style="margin-top:12px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Montant (FCFA) <span class="required">*</span></label>
              <input type="number" id="pAmount" class="form-control" min="0" step="100" placeholder="Ex: 50000" value="${pay?.amount || ''}">
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Mode de paiement</label>
              <select id="pMode" class="form-control">
                ${Object.entries(AppConfig.PAYMENT_MODES).map(([k,v]) => `<option value="${k}" ${pay?.mode === k ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row" style="margin-top:12px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Date <span class="required">*</span></label>
              <input type="date" id="pDate" class="form-control" value="${pay?.date || new Date().toISOString().split('T')[0]}">
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Statut</label>
              <select id="pStatus" class="form-control">
                ${Object.entries(AppConfig.PAYMENT_STATUS).map(([k,v]) => `<option value="${k}" ${(pay?.status || 'paid') === k ? 'selected' : ''}>${v.label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-top:12px;">
            <label class="form-label">Référence / N° Transaction</label>
            <input type="text" id="pReference" class="form-control" placeholder="Ex: TXN123456789" value="${pay?.reference || ''}">
          </div>
          <div class="form-group" style="margin-top:8px;">
            <label class="form-label">Notes</label>
            <textarea id="pNotes" class="form-control" rows="2" placeholder="Observations...">${pay?.notes || ''}</textarea>
          </div>
        </form>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('payModal')">Annuler</button>
        <button class="btn btn-primary" onclick="PaymentsModule.savePayment(${editId || 'null'})">Enregistrer</button>
      `,
    });
  },

  async savePayment(editId = null) {
    const data = {
      studentId: parseInt(document.getElementById('pStudentId')?.value) || null,
      amount: parseFloat(document.getElementById('pAmount')?.value) || 0,
      mode: document.getElementById('pMode')?.value || 'cash',
      date: document.getElementById('pDate')?.value || new Date().toISOString().split('T')[0],
      status: document.getElementById('pStatus')?.value || 'paid',
      reference: document.getElementById('pReference')?.value?.trim() || '',
      notes: document.getElementById('pNotes')?.value?.trim() || '',
      yearId: AppState.activeYearId,
    };
    if (!data.studentId || !data.amount) {
      UIUtils.showToast('Champs requis', 'Élève et montant sont obligatoires', 'warning'); return;
    }
    try {
      if (editId) {
        const existing = await SchoolDB.get(SchoolDB.STORES.PAYMENTS, editId);
        await SchoolDB.put(SchoolDB.STORES.PAYMENTS, { ...existing, ...data });
        UIUtils.showToast('Succès', 'Paiement modifié', 'success');
      } else {
        await SchoolDB.add(SchoolDB.STORES.PAYMENTS, data);
        // Mettre à jour le statut paiement de l'élève
        const student = await SchoolDB.get(SchoolDB.STORES.STUDENTS, data.studentId);
        if (student) await SchoolDB.put(SchoolDB.STORES.STUDENTS, { ...student, paymentStatus: data.status });
        UIUtils.showToast('Succès', `Paiement de ${UIUtils.formatMoney(data.amount)} enregistré`, 'success');
      }
      UIUtils.closeModal('payModal');
      await this.loadData();
    } catch (e) {
      UIUtils.showToast('Erreur', 'Impossible d\'enregistrer', 'error');
    }
  },

  async showEditModal(id) { this.showAddModal(id); },

  async confirmDelete(id) {
    UIUtils.showConfirm('Supprimer paiement?', 'Cette action est irréversible.',
      async () => { await SchoolDB.delete(SchoolDB.STORES.PAYMENTS, id); UIUtils.showToast('Succès', 'Paiement supprimé', 'success'); await this.loadData(); },
      'Supprimer', 'danger'
    );
  },

  async showInsolvents() {
    const yearId = AppState.activeYearId;
    const yearPays = yearId ? this.allPayments.filter(p => p.yearId === yearId || !p.yearId) : this.allPayments;
    const insolvents = this.allStudents.filter(s => {
      if (s.status === 'inactive') return false;
      const paid = yearPays.filter(p => p.studentId === s.id && p.status === 'paid').reduce((sum, p) => sum + (p.amount || 0), 0);
      return paid === 0;
    });

    UIUtils.createModal({
      id: 'insolventModal',
      title: `💸 Élèves Insolvables (${insolvents.length})`,
      size: 'modal-lg',
      body: insolvents.length === 0 ?
        `<div class="empty-state"><div class="empty-state-icon">🎉</div><div class="empty-state-title">Aucun élève insolvable!</div></div>` :
        `<div class="table-container">
          <table class="table">
            <thead><tr><th>#</th><th>Élève</th><th>Classe</th><th>Téléphone Parent</th><th>Actions</th></tr></thead>
            <tbody>
              ${insolvents.map((s, i) => {
                const cls = this.allClasses.find(c => c.id === s.classId);
                return `
                  <tr>
                    <td>${i+1}</td>
                    <td><div style="display:flex;align-items:center;gap:8px;">
                      <div class="avatar avatar-xs ${UIUtils.getAvatarColor(s.id)}">${UIUtils.getInitials(s.firstName, s.lastName)}</div>
                      <span>${UIUtils.escapeHtml(s.lastName)} ${UIUtils.escapeHtml(s.firstName)}</span>
                    </div></td>
                    <td>${cls ? UIUtils.escapeHtml(cls.name) : '—'}</td>
                    <td>${UIUtils.escapeHtml(s.parentPhone || '—')}</td>
                    <td>
                      <button class="btn btn-primary btn-sm" onclick="UIUtils.closeModal('insolventModal');PaymentsModule.showAddModal();setTimeout(()=>{const el=document.getElementById('pStudentId');if(el)el.value=${s.id};},100);">
                        + Paiement
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>`,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('insolventModal')">Fermer</button>
        <button class="btn btn-primary" onclick="PaymentsModule.exportInsolvents()">📥 Exporter liste</button>
      `,
    });
  },

  async exportInsolvents() {
    const yearPays = this.allPayments;
    const data = this.allStudents.filter(s => {
      if (s.status === 'inactive') return false;
      const paid = yearPays.filter(p => p.studentId === s.id && p.status === 'paid').reduce((sum, p) => sum + (p.amount || 0), 0);
      return paid === 0;
    }).map(s => ({
      'Matricule': s.matricule, 'Nom': s.lastName, 'Prénom': s.firstName,
      'Classe': this.allClasses.find(c => c.id === s.classId)?.name || '',
      'Téléphone Parent': s.parentPhone, 'Nom Parent': s.parentName,
    }));
    UIUtils.downloadCSV(data, 'eleves_insolvables.csv');
    UIUtils.closeModal('insolventModal');
  },

  handleSearch(value) {
    clearTimeout(this._st);
    this._st = setTimeout(() => { this.searchQuery = value; this.currentPage = 1; this.renderTable(); }, 300);
  },
  goToPage(p) { PaymentsModule.currentPage = p; PaymentsModule.renderTable(); },
  async exportCSV() {
    const data = this.allPayments.map(p => {
      const s = this.allStudents.find(st => st.id === p.studentId);
      const cls = s ? this.allClasses.find(c => c.id === s.classId) : null;
      return { 'Élève': s ? `${s.lastName} ${s.firstName}` : '?', 'Classe': cls?.name || '', 'Montant': p.amount, 'Mode': AppConfig.PAYMENT_MODES[p.mode] || p.mode, 'Date': p.date, 'Statut': AppConfig.PAYMENT_STATUS[p.status]?.label || p.status, 'Référence': p.reference };
    });
    UIUtils.downloadCSV(data, 'paiements.csv');
  },
};

// ============================================================
// MODULE ABSENCES
// ============================================================
const AttendanceModule = {
  title: 'Absences',
  allAttendance: [],
  allStudents: [],
  allClasses: [],
  allSubjects: [],
  filterClass: '',
  filterStatus: '',
  selectedDate: new Date().toISOString().split('T')[0],
  currentPage: 1,
  itemsPerPage: 20,

  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">Gestion des Absences</h1>
            <p class="page-subtitle" id="attSubtitle">Chargement...</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" onclick="AttendanceModule.exportCSV()">📥 Exporter</button>
            <button class="btn btn-primary" onclick="AttendanceModule.showMarkModal()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Marquer présences
            </button>
          </div>
        </div>

        <!-- Stats absences -->
        <div class="grid grid-4" style="margin-bottom:20px;" id="attStatsGrid">
          ${Array(4).fill(0).map(() => `<div class="card" style="padding:16px;"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text"></div></div>`).join('')}
        </div>

        <!-- Filtres -->
        <div class="card" style="margin-bottom:16px;">
          <div class="card-body" style="padding:14px 16px;">
            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
              <input type="date" id="attDateFilter" class="form-control" style="width:auto;" value="${this.selectedDate}"
                onchange="AttendanceModule.selectedDate=this.value;AttendanceModule.renderTable()">
              <select class="form-control" style="width:auto;" id="attClassFilter"
                onchange="AttendanceModule.filterClass=this.value;AttendanceModule.currentPage=1;AttendanceModule.renderTable()">
                <option value="">Toutes les classes</option>
              </select>
              <select class="form-control" style="width:auto;"
                onchange="AttendanceModule.filterStatus=this.value;AttendanceModule.currentPage=1;AttendanceModule.renderTable()">
                <option value="">Tous statuts</option>
                ${Object.entries(AppConfig.ATTENDANCE_STATUS).map(([k,v]) => `<option value="${k}">${v.label}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <!-- Tableau -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Registre des absences</h3>
            <span class="badge badge-danger" id="attCountBadge">0 absences</span>
          </div>
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Classe</th>
                  <th>Matière</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th>Motif</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody id="attTableBody">
                <tr><td colspan="7" style="text-align:center;padding:40px;">Chargement...</td></tr>
              </tbody>
            </table>
          </div>
          <div class="card-footer" id="attPagination"></div>
        </div>
      </div>
    `;
    await this.loadData();
  },

  async loadData() {
    const [attendance, students, classes, subjects] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.ATTENDANCE),
      SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
      SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
    ]);
    this.allAttendance = attendance;
    this.allStudents = students;
    this.allClasses = classes;
    this.allSubjects = subjects;

    const classFilter = document.getElementById('attClassFilter');
    if (classFilter) {
      classFilter.innerHTML = '<option value="">Toutes les classes</option>' +
        classes.map(c => `<option value="${c.id}">${UIUtils.escapeHtml(c.name)}</option>`).join('');
    }

    this.renderStats();
    this.renderTable();

    const sub = document.getElementById('attSubtitle');
    const absences = attendance.filter(a => a.status === 'absent').length;
    if (sub) sub.textContent = `${absences} absence(s) enregistrée(s)`;
  },

  renderStats() {
    const grid = document.getElementById('attStatsGrid');
    if (!grid) return;
    const absences = this.allAttendance.filter(a => a.status === 'absent').length;
    const lates = this.allAttendance.filter(a => a.status === 'late').length;
    const excused = this.allAttendance.filter(a => a.status === 'excused').length;
    const today = this.allAttendance.filter(a => a.date === new Date().toISOString().split('T')[0]).length;

    grid.innerHTML = [
      { label: 'Total Absences', value: absences, icon: '❌', color: 'var(--danger)', bg: 'var(--danger-bg)' },
      { label: 'Retards', value: lates, icon: '⏰', color: 'var(--warning)', bg: 'var(--warning-bg)' },
      { label: 'Excusées', value: excused, icon: '📋', color: 'var(--info)', bg: 'var(--info-bg)' },
      { label: "Aujourd'hui", value: today, icon: '📅', color: 'var(--primary)', bg: 'var(--primary-50)' },
    ].map(s => `
      <div class="card" style="padding:16px;border-left:4px solid ${s.color};">
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="width:40px;height:40px;background:${s.bg};border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.2rem;">${s.icon}</div>
          <div>
            <div style="font-size:1.3rem;font-weight:700;color:${s.color};">${s.value}</div>
            <div style="font-size:0.75rem;color:var(--text-secondary);">${s.label}</div>
          </div>
        </div>
      </div>
    `).join('');
  },

  getFiltered() {
    let filtered = [...this.allAttendance];
    if (this.filterStatus) filtered = filtered.filter(a => a.status === this.filterStatus);
    if (this.filterClass) {
      const ids = this.allStudents.filter(s => s.classId == this.filterClass).map(s => s.id);
      filtered = filtered.filter(a => ids.includes(a.studentId));
    }
    return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  renderTable() {
    const filtered = this.getFiltered();
    const totalPages = Math.max(1, Math.ceil(filtered.length / this.itemsPerPage));
    this.currentPage = Math.min(this.currentPage, totalPages);
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const page = filtered.slice(start, start + this.itemsPerPage);

    const badge = document.getElementById('attCountBadge');
    const absCount = filtered.filter(a => a.status === 'absent').length;
    if (badge) badge.textContent = `${absCount} absence(s)`;

    const tbody = document.getElementById('attTableBody');
    if (!tbody) return;

    if (page.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state" style="padding:40px;">
        <div class="empty-state-icon">📋</div>
        <div class="empty-state-title">Aucune absence enregistrée</div>
        <button class="btn btn-primary" style="margin-top:12px;" onclick="AttendanceModule.showMarkModal()">Marquer les présences</button>
      </div></td></tr>`;
      return;
    }

    tbody.innerHTML = page.map(a => {
      const student = this.allStudents.find(s => s.id === a.studentId);
      const cls = student ? this.allClasses.find(c => c.id === student.classId) : null;
      const subject = this.allSubjects.find(s => s.id === a.subjectId);
      const statusConfig = AppConfig.ATTENDANCE_STATUS[a.status] || AppConfig.ATTENDANCE_STATUS.absent;
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:8px;">
              <div class="avatar avatar-xs ${UIUtils.getAvatarColor(student?.id || 0)}">
                ${student?.photo ? `<img src="${student.photo}">` : UIUtils.getInitials(student?.firstName, student?.lastName)}
              </div>
              <span style="font-weight:500;">${student ? `${UIUtils.escapeHtml(student.lastName)} ${UIUtils.escapeHtml(student.firstName)}` : '?'}</span>
            </div>
          </td>
          <td>${cls ? `<span class="badge badge-info">${UIUtils.escapeHtml(cls.name)}</span>` : '—'}</td>
          <td>${subject ? UIUtils.escapeHtml(subject.name) : '<span class="text-muted">Toutes</span>'}</td>
          <td class="text-sm">${UIUtils.formatDate(a.date)}</td>
          <td><span class="badge badge-${statusConfig.color}">${statusConfig.label}</span></td>
          <td class="text-sm text-muted">${UIUtils.escapeHtml(a.reason || '—')}</td>
          <td>
            <div class="table-actions">
              <button class="btn btn-icon-sm btn-ghost" onclick="AttendanceModule.confirmDelete(${a.id})" style="color:var(--danger);">🗑️</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    const pagEl = document.getElementById('attPagination');
    if (pagEl) pagEl.innerHTML = totalPages > 1 ? UIUtils.renderPagination(this.currentPage, totalPages, 'AttendanceModule.goToPage') : '';
  },

  async showMarkModal() {
    const classes = this.allClasses;
    UIUtils.createModal({
      id: 'markAttModal',
      title: 'Marquer les présences',
      size: 'modal-lg',
      body: `
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
          <div class="form-group" style="margin:0;flex:1;">
            <label class="form-label">Classe <span class="required">*</span></label>
            <select id="markClass" class="form-control" onchange="AttendanceModule.loadMarkList()">
              <option value="">Sélectionner une classe</option>
              ${classes.map(c => `<option value="${c.id}">${UIUtils.escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label class="form-label">Date</label>
            <input type="date" id="markDate" class="form-control" value="${new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-group" style="margin:0;flex:1;">
            <label class="form-label">Matière (optionnel)</label>
            <select id="markSubject" class="form-control">
              <option value="">Toutes les matières</option>
            </select>
          </div>
        </div>
        <div id="markListContainer">
          <div class="empty-state" style="padding:24px;">
            <div class="empty-state-icon">👨‍🎓</div>
            <div class="empty-state-title">Sélectionnez une classe</div>
          </div>
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('markAttModal')">Annuler</button>
        <button class="btn btn-primary" onclick="AttendanceModule.saveMarkList()">Enregistrer</button>
      `,
    });
  },

  async loadMarkList() {
    const classId = parseInt(document.getElementById('markClass')?.value) || null;
    if (!classId) return;

    const classStudents = this.allStudents.filter(s => s.classId === classId && (s.status === 'active' || !s.status));
    const classSubjects = this.allSubjects.filter(s => s.classId === classId);

    const subjectSelect = document.getElementById('markSubject');
    if (subjectSelect) {
      subjectSelect.innerHTML = '<option value="">Toutes les matières</option>' +
        classSubjects.map(s => `<option value="${s.id}">${UIUtils.escapeHtml(s.name)}</option>`).join('');
    }

    const container = document.getElementById('markListContainer');
    if (!container) return;

    container.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <button class="btn btn-ghost btn-sm" onclick="AttendanceModule.markAll('present')">✓ Tous présents</button>
        <button class="btn btn-ghost btn-sm" onclick="AttendanceModule.markAll('absent')">✗ Tous absents</button>
      </div>
      <table class="table">
        <thead><tr><th>Élève</th><th style="text-align:center;">Présent</th><th style="text-align:center;">Absent</th><th style="text-align:center;">Retard</th><th>Motif</th></tr></thead>
        <tbody>
          ${classStudents.map(s => `
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:8px;">
                  <div class="avatar avatar-xs ${UIUtils.getAvatarColor(s.id)}">${UIUtils.getInitials(s.firstName, s.lastName)}</div>
                  <span style="font-size:0.875rem;font-weight:500;">${UIUtils.escapeHtml(s.lastName)} ${UIUtils.escapeHtml(s.firstName)}</span>
                </div>
              </td>
              <td style="text-align:center;"><input type="radio" name="att_${s.id}" value="present" checked></td>
              <td style="text-align:center;"><input type="radio" name="att_${s.id}" value="absent"></td>
              <td style="text-align:center;"><input type="radio" name="att_${s.id}" value="late"></td>
              <td><input type="text" placeholder="Motif..." style="border:none;background:transparent;width:100%;font-size:0.8rem;" id="reason_${s.id}"></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    window._markStudents = classStudents;
  },

  markAll(status) {
    (window._markStudents || []).forEach(s => {
      const radio = document.querySelector(`input[name="att_${s.id}"][value="${status}"]`);
      if (radio) radio.checked = true;
    });
  },

  async saveMarkList() {
    const classId = parseInt(document.getElementById('markClass')?.value) || null;
    const date = document.getElementById('markDate')?.value || new Date().toISOString().split('T')[0];
    const subjectId = parseInt(document.getElementById('markSubject')?.value) || null;
    const students = window._markStudents || [];

    if (!classId || students.length === 0) {
      UIUtils.showToast('', 'Sélectionnez une classe', 'warning'); return;
    }

    UIUtils.setLoading(true, 'Enregistrement...');
    try {
      let saved = 0;
      for (const student of students) {
        const status = document.querySelector(`input[name="att_${student.id}"]:checked`)?.value || 'present';
        if (status === 'present') continue; // Ne pas enregistrer les présences
        const reason = document.getElementById(`reason_${student.id}`)?.value?.trim() || '';
        await SchoolDB.add(SchoolDB.STORES.ATTENDANCE, {
          studentId: student.id, classId, subjectId, date, status, reason,
        });
        saved++;
      }
      UIUtils.closeModal('markAttModal');
      UIUtils.showToast('Succès', `${saved} absence(s)/retard(s) enregistré(s)`, 'success');
      await this.loadData();
    } catch (e) {
      UIUtils.showToast('Erreur', 'Impossible d\'enregistrer', 'error');
    } finally {
      UIUtils.setLoading(false);
    }
  },

  async confirmDelete(id) {
    UIUtils.showConfirm('Supprimer cette entrée?', 'Supprimer cet enregistrement de présence?',
      async () => { await SchoolDB.delete(SchoolDB.STORES.ATTENDANCE, id); await this.loadData(); },
      'Supprimer', 'danger'
    );
  },

  goToPage(p) { AttendanceModule.currentPage = p; AttendanceModule.renderTable(); },
  async exportCSV() {
    const data = this.allAttendance.map(a => {
      const s = this.allStudents.find(st => st.id === a.studentId);
      const cls = s ? this.allClasses.find(c => c.id === s.classId) : null;
      const subj = this.allSubjects.find(su => su.id === a.subjectId);
      return { 'Élève': s ? `${s.lastName} ${s.firstName}` : '?', 'Classe': cls?.name || '', 'Matière': subj?.name || 'Toutes', 'Date': a.date, 'Statut': AppConfig.ATTENDANCE_STATUS[a.status]?.label || a.status, 'Motif': a.reason };
    });
    UIUtils.downloadCSV(data, 'absences.csv');
  },
};

// ============================================================
// MODULE PARENTS
// ============================================================
const ParentsModule = {
  title: 'Espace Parents',
  currentStudent: null,

  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">Espace Parents</h1>
            <p class="page-subtitle">Consultation des résultats et communications</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" onclick="ParentsModule.showCreateAccountModal()">
              Créer compte parent
            </button>
          </div>
        </div>

        <!-- Connexion parent -->
        <div class="grid grid-2" style="gap:24px;">
          <!-- Formulaire connexion -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">🔐 Connexion Parent</h3>
            </div>
            <div class="card-body">
              <div class="form-group">
                <label class="form-label">Matricule de l'élève</label>
                <input type="text" id="parentMatricule" class="form-control" placeholder="Ex: EL20240001">
              </div>
              <div class="form-group">
                <label class="form-label">Code parent</label>
                <input type="password" id="parentCode" class="form-control" placeholder="Code confidentiel">
              </div>
              <button class="btn btn-primary w-full" onclick="ParentsModule.login()">
                Se connecter
              </button>
            </div>
          </div>

          <!-- Résultats -->
          <div id="parentResults">
            <div class="card">
              <div class="empty-state">
                <div class="empty-state-icon">👨‍👩‍👧</div>
                <div class="empty-state-title">Espace Parent</div>
                <div class="empty-state-text">Connectez-vous avec les identifiants de votre enfant pour consulter ses résultats</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Gestion des comptes parents (admin) -->
        <div class="card" style="margin-top:24px;">
          <div class="card-header">
            <h3 class="card-title">⚙️ Gestion des comptes parents</h3>
          </div>
          <div class="card-body" style="padding:0;">
            <div id="parentAccountsList">
              <div class="empty-state" style="padding:32px;">
                <div class="empty-state-icon">📱</div>
                <div class="empty-state-title">Comptes parents</div>
                <div class="empty-state-text">Créez des comptes pour permettre aux parents de consulter les notes</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    await this.loadParentAccounts();
  },

  async login() {
    const matricule = document.getElementById('parentMatricule')?.value?.trim();
    const code = document.getElementById('parentCode')?.value?.trim();

    if (!matricule || !code) {
      UIUtils.showToast('', 'Entrez le matricule et le code', 'warning'); return;
    }

    try {
      // Trouver l'élève
      const student = await SchoolDB.getOneByIndex(SchoolDB.STORES.STUDENTS, 'matricule', matricule);
      if (!student) {
        UIUtils.showToast('Introuvable', 'Aucun élève avec ce matricule', 'error'); return;
      }

      // Vérifier le code parent
      const parentAccounts = await SchoolDB.getByIndex(SchoolDB.STORES.PARENTS, 'studentId', student.id);
      const account = parentAccounts.find(p => p.code === code);
      if (!account) {
        UIUtils.showToast('Code incorrect', 'Le code parent est invalide', 'error'); return;
      }

      this.currentStudent = student;
      await this.showStudentResults(student);

    } catch (e) {
      UIUtils.showToast('Erreur', 'Connexion impossible', 'error');
    }
  },

  async showStudentResults(student) {
    const [grades, attendance, payments, classes, subjects, appreciations] = await Promise.all([
      SchoolDB.getByIndex(SchoolDB.STORES.GRADES, 'studentId', student.id),
      SchoolDB.getByIndex(SchoolDB.STORES.ATTENDANCE, 'studentId', student.id),
      SchoolDB.getByIndex(SchoolDB.STORES.PAYMENTS, 'studentId', student.id),
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
      SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
      SchoolDB.getAll(SchoolDB.STORES.APPRECIATIONS),
    ]);

    const cls = classes.find(c => c.id === student.classId);
    const absences = attendance.filter(a => a.status === 'absent').length;
    const totalPaid = payments.filter(p => p.status === 'paid').reduce((s, p) => s + (p.amount || 0), 0);

    // Calculer moyennes
    const seqAvgs = {};
    AppConfig.SEQUENCES.forEach(seq => {
      const sg = grades.filter(g => g.sequence === seq);
      if (sg.length > 0) seqAvgs[seq] = AcademicUtils.calculateSequenceAverage(sg.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 })));
    });
    const t1 = AcademicUtils.calculateTrimesterAverage(seqAvgs[1], seqAvgs[2]);
    const t2 = AcademicUtils.calculateTrimesterAverage(seqAvgs[3], seqAvgs[4]);
    const t3 = AcademicUtils.calculateTrimesterAverage(seqAvgs[5], seqAvgs[6]);
    const annual = AcademicUtils.calculateAnnualAverage(t1, t2, t3);

    const container = document.getElementById('parentResults');
    if (!container) return;

    container.innerHTML = `
      <div class="card fade-in">
        <div style="padding:16px;background:var(--primary);color:white;border-radius:12px 12px 0 0;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div class="avatar avatar-lg" style="background:rgba(255,255,255,0.2);">
              ${student.photo ? `<img src="${student.photo}">` : UIUtils.getInitials(student.firstName, student.lastName)}
            </div>
            <div>
              <div style="font-weight:700;font-size:1.1rem;">${UIUtils.escapeHtml(student.lastName)} ${UIUtils.escapeHtml(student.firstName)}</div>
              <div style="opacity:0.85;font-size:0.875rem;">${cls?.name || '—'} • ${UIUtils.escapeHtml(student.matricule || '')}</div>
            </div>
          </div>
        </div>
        <div style="padding:16px;">
          <div class="grid grid-3" style="gap:10px;margin-bottom:14px;">
            ${[
              { label: 'Moy. annuelle', value: annual !== null ? `${annual.toFixed(2)}/20` : 'En cours', color: annual >= 10 ? 'var(--success)' : annual !== null ? 'var(--danger)' : 'var(--primary)' },
              { label: 'Absences', value: absences, color: absences >= 5 ? 'var(--danger)' : 'var(--success)' },
              { label: 'Payé', value: UIUtils.formatMoney(totalPaid), color: 'var(--secondary)' },
            ].map(s => `
              <div style="text-align:center;padding:12px;background:var(--gray-50);border-radius:8px;">
                <div style="font-weight:700;font-size:1.1rem;color:${s.color};">${s.value}</div>
                <div style="font-size:0.72rem;color:var(--text-secondary);">${s.label}</div>
              </div>
            `).join('')}
          </div>

          <!-- Moyennes par trimestre -->
          <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--text-secondary);margin-bottom:8px;">Moyennes par trimestre</div>
          <div class="grid grid-3" style="gap:8px;margin-bottom:14px;">
            ${[1,2,3].map(t => {
              const avg = [t1, t2, t3][t-1];
              return `
                <div style="text-align:center;padding:10px;border:1px solid var(--border-color);border-radius:8px;">
                  <div style="font-size:0.7rem;color:var(--text-secondary);margin-bottom:4px;">Trimestre ${t}</div>
                  <div style="font-size:1.1rem;font-weight:700;color:${avg >= 10 ? 'var(--success)' : avg !== null ? 'var(--danger)' : 'var(--gray-400)'};">
                    ${avg !== null ? avg.toFixed(2) : 'N/A'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Bouton bulletin -->
          <button class="btn btn-primary w-full" onclick="BulletinModule.generate(${student.id})">
            📄 Télécharger le bulletin
          </button>
        </div>
      </div>
    `;
  },

  async showCreateAccountModal() {
    const students = await SchoolDB.getAll(SchoolDB.STORES.STUDENTS);
    UIUtils.createModal({
      id: 'parentAccModal',
      title: 'Créer compte parent',
      size: 'modal-md',
      body: `
        <div class="form-group">
          <label class="form-label">Élève <span class="required">*</span></label>
          <select id="parentStudentId" class="form-control">
            <option value="">Sélectionner un élève</option>
            ${students.map(s => `<option value="${s.id}">${UIUtils.escapeHtml(s.lastName)} ${UIUtils.escapeHtml(s.firstName)} (${s.matricule || ''})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Code parent (4-6 chiffres) <span class="required">*</span></label>
          <input type="text" id="parentAccCode" class="form-control" maxlength="6" placeholder="Ex: 1234">
          <div class="form-hint">Ce code sera partagé avec le parent pour qu'il se connecte</div>
        </div>
        <div class="form-group">
          <label class="form-label">Nom du parent</label>
          <input type="text" id="parentAccName" class="form-control" placeholder="Nom complet">
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('parentAccModal')">Annuler</button>
        <button class="btn btn-primary" onclick="ParentsModule.createAccount()">Créer le compte</button>
      `,
    });
  },

  async createAccount() {
    const studentId = parseInt(document.getElementById('parentStudentId')?.value) || null;
    const code = document.getElementById('parentAccCode')?.value?.trim();
    const name = document.getElementById('parentAccName')?.value?.trim();
    if (!studentId || !code) {
      UIUtils.showToast('', 'Élève et code sont requis', 'warning'); return;
    }
    try {
      await SchoolDB.add(SchoolDB.STORES.PARENTS, { studentId, code, name: name || '' });
      UIUtils.showToast('Succès', 'Compte parent créé', 'success');
      UIUtils.closeModal('parentAccModal');
      await this.loadParentAccounts();
    } catch (e) {
      if (e.name === 'ConstraintError') UIUtils.showToast('Code existant', 'Ce code est déjà utilisé', 'error');
      else UIUtils.showToast('Erreur', 'Impossible de créer le compte', 'error');
    }
  },

  async loadParentAccounts() {
    const [accounts, students] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.PARENTS),
      SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
    ]);
    const container = document.getElementById('parentAccountsList');
    if (!container) return;
    if (accounts.length === 0) return;

    container.innerHTML = `
      <table class="table">
        <thead><tr><th>Élève</th><th>Nom Parent</th><th>Code</th><th>Actions</th></tr></thead>
        <tbody>
          ${accounts.map(a => {
            const s = students.find(st => st.id === a.studentId);
            return `
              <tr>
                <td>${s ? `${UIUtils.escapeHtml(s.lastName)} ${UIUtils.escapeHtml(s.firstName)}` : '?'}</td>
                <td>${UIUtils.escapeHtml(a.name || '—')}</td>
                <td><code style="background:var(--gray-100);padding:2px 8px;border-radius:4px;">${UIUtils.escapeHtml(a.code)}</code></td>
                <td>
                  <button class="btn btn-icon-sm btn-ghost" onclick="ParentsModule.deleteAccount(${a.id})" style="color:var(--danger);">🗑️</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  async deleteAccount(id) {
    UIUtils.showConfirm('Supprimer compte?', 'Le parent ne pourra plus se connecter.',
      async () => { await SchoolDB.delete(SchoolDB.STORES.PARENTS, id); await this.loadParentAccounts(); },
      'Supprimer', 'danger'
    );
  },
};

window.PaymentsModule = PaymentsModule;
window.AttendanceModule = AttendanceModule;
window.ParentsModule = ParentsModule;
