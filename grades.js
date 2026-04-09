/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Module Gestion des Notes
 * Saisie, calcul des moyennes, classements
 * Version 1.0.0
 * ============================================================
 */
'use strict';

const GradesModule = {
  title: 'Notes',
  selectedClass: null,
  selectedSubject: null,
  selectedSequence: 1,
  allClasses: [],
  allSubjects: [],
  allStudents: [],
  allGrades: [],
  allAppreciations: [],
  viewMode: 'entry', // 'entry' | 'summary' | 'ranking'

  async render(container, params = {}) {
    if (params.classId) this.selectedClass = parseInt(params.classId);

    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">Gestion des Notes</h1>
            <p class="page-subtitle">Saisie et consultation des notes par séquence</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" onclick="GradesModule.exportGrades()">
              📥 Exporter
            </button>
            <button class="btn btn-secondary btn-sm" onclick="GradesModule.showRankingView()">
              🏆 Classements
            </button>
          </div>
        </div>

        <!-- Sélecteurs -->
        <div class="card" style="margin-bottom:20px;">
          <div class="card-body" style="padding:16px;">
            <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;">
              <!-- Classe -->
              <div class="form-group" style="margin:0;min-width:180px;flex:1;">
                <label class="form-label">Classe</label>
                <select class="form-control" id="gradeClassSelect" onchange="GradesModule.onClassChange(this.value)">
                  <option value="">-- Sélectionner une classe --</option>
                </select>
              </div>
              <!-- Matière -->
              <div class="form-group" style="margin:0;min-width:180px;flex:1;">
                <label class="form-label">Matière</label>
                <select class="form-control" id="gradeSubjectSelect" onchange="GradesModule.onSubjectChange(this.value)" disabled>
                  <option value="">-- Sélectionner une matière --</option>
                </select>
              </div>
              <!-- Séquence -->
              <div class="form-group" style="margin:0;">
                <label class="form-label">Séquence</label>
                <select class="form-control" id="gradeSequenceSelect" onchange="GradesModule.onSequenceChange(this.value)">
                  ${AppConfig.SEQUENCES.map(s => {
                    const trimestre = AcademicUtils.getTrimestrFromSequence(s);
                    return `<option value="${s}" ${s === this.selectedSequence ? 'selected' : ''}>Séquence ${s} (T${trimestre})</option>`;
                  }).join('')}
                </select>
              </div>
              <!-- Bouton charger -->
              <button class="btn btn-primary" onclick="GradesModule.loadGradeTable()" id="loadGradesBtn" disabled>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="9 11 12 14 22 4"></polyline>
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                </svg>
                Charger
              </button>
            </div>
          </div>
        </div>

        <!-- Info trimestre -->
        <div id="trimestreInfo" style="display:none; margin-bottom:16px;">
          <div style="background:var(--info-bg);border:1px solid var(--primary-200);border-radius:10px;padding:12px 16px;display:flex;gap:16px;flex-wrap:wrap;">
            <div>📅 <strong id="trimestreLabel"></strong></div>
            <div>📊 Coefficient total: <strong id="totalCoeff">—</strong></div>
            <div id="classStats" style="display:flex;gap:16px;flex-wrap:wrap;"></div>
          </div>
        </div>

        <!-- Tableau de saisie des notes -->
        <div id="gradeTableContainer">
          <div class="card">
            <div class="empty-state" style="padding:48px;">
              <div class="empty-state-icon">📊</div>
              <div class="empty-state-title">Sélectionnez une classe et une matière</div>
              <div class="empty-state-text">Choisissez les critères ci-dessus pour afficher ou saisir les notes</div>
            </div>
          </div>
        </div>
      </div>
    `;

    await this.loadData(params);
  },

  async loadData(params = {}) {
    const [classes, subjects, students, grades, appreciations] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
      SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
      SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
      SchoolDB.getAll(SchoolDB.STORES.GRADES),
      SchoolDB.getAll(SchoolDB.STORES.APPRECIATIONS),
    ]);

    this.allClasses = classes;
    this.allSubjects = subjects;
    this.allStudents = students;
    this.allGrades = grades;
    this.allAppreciations = appreciations;

    // Remplir le sélecteur de classes
    const classSelect = document.getElementById('gradeClassSelect');
    if (classSelect) {
      classSelect.innerHTML = '<option value="">-- Sélectionner une classe --</option>' +
        classes.map(c => `<option value="${c.id}" ${this.selectedClass === c.id ? 'selected' : ''}>${UIUtils.escapeHtml(c.name)}</option>`).join('');
    }

    // Si classe pré-sélectionnée (depuis params ou état précédent)
    if (this.selectedClass) {
      this.onClassChange(this.selectedClass, true);
    }
  },

  onClassChange(classId, silent = false) {
    this.selectedClass = classId ? parseInt(classId) : null;
    this.selectedSubject = null;

    const subjectSelect = document.getElementById('gradeSubjectSelect');
    const loadBtn = document.getElementById('loadGradesBtn');

    if (!this.selectedClass) {
      if (subjectSelect) { subjectSelect.innerHTML = '<option value="">-- Sélectionner une matière --</option>'; subjectSelect.disabled = true; }
      if (loadBtn) loadBtn.disabled = true;
      return;
    }

    // Remplir les matières de la classe
    const classSubjects = this.allSubjects.filter(s => s.classId === this.selectedClass);
    if (subjectSelect) {
      subjectSelect.disabled = false;
      subjectSelect.innerHTML = '<option value="">-- Toutes les matières (résumé) --</option>' +
        classSubjects.map(s => `<option value="${s.id}">${UIUtils.escapeHtml(s.name)} (×${s.coefficient})</option>`).join('');
    }
    if (loadBtn) loadBtn.disabled = false;

    if (!silent) this.loadGradeTable();
  },

  onSubjectChange(subjectId) {
    this.selectedSubject = subjectId ? parseInt(subjectId) : null;
  },

  onSequenceChange(seq) {
    this.selectedSequence = parseInt(seq);
    this.updateTrimestreInfo();
  },

  updateTrimestreInfo() {
    const trimestre = AcademicUtils.getTrimestrFromSequence(this.selectedSequence);
    const trimestreConfig = AppConfig.TRIMESTERS[trimestre];
    const info = document.getElementById('trimestreInfo');
    const label = document.getElementById('trimestreLabel');
    if (info) info.style.display = 'block';
    if (label) label.textContent = `${trimestreConfig.label} — Séquence ${this.selectedSequence}`;
  },

  async loadGradeTable() {
    if (!this.selectedClass) { UIUtils.showToast('', 'Sélectionnez une classe', 'warning'); return; }

    this.updateTrimestreInfo();
    const container = document.getElementById('gradeTableContainer');
    if (!container) return;

    // Si une matière est sélectionnée → saisie des notes pour cette matière
    if (this.selectedSubject) {
      await this.renderEntryTable(container);
    } else {
      // Résumé toutes matières
      await this.renderSummaryTable(container);
    }
  },

  /**
   * Tableau de saisie des notes pour une matière/séquence
   */
  async renderEntryTable(container) {
    const subject = this.allSubjects.find(s => s.id === this.selectedSubject);
    const classStudents = this.allStudents
      .filter(s => s.classId === this.selectedClass && (s.status === 'active' || !s.status))
      .sort((a, b) => (a.lastName || '').localeCompare(b.lastName || ''));

    // Charger les notes existantes pour cette matière/séquence
    const existingGrades = this.allGrades.filter(g =>
      g.subjectId === this.selectedSubject &&
      g.sequence === this.selectedSequence &&
      classStudents.some(s => s.id === g.studentId)
    );

    // Mettre à jour infos coefficient
    const totalCoeffEl = document.getElementById('totalCoeff');
    if (totalCoeffEl && subject) totalCoeffEl.textContent = `×${subject.coefficient}`;

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">
              ${UIUtils.escapeHtml(subject?.name || '—')} —
              Séquence ${this.selectedSequence} —
              ${this.allClasses.find(c => c.id === this.selectedClass)?.name || ''}
            </h3>
            <div style="font-size:0.8rem;color:var(--text-secondary);margin-top:2px;">
              ${classStudents.length} élève(s) • Coefficient: ${subject?.coefficient || 1}
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-ghost btn-sm" onclick="GradesModule.fillAllGrades()">
              Remplir tout
            </button>
            <button class="btn btn-secondary btn-sm" onclick="GradesModule.saveAllGrades()" id="saveAllBtn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                <polyline points="17 21 17 13 7 13 7 21"></polyline>
              </svg>
              Enregistrer tout
            </button>
          </div>
        </div>
        <div class="table-container">
          <table class="table" id="entryTable">
            <thead>
              <tr>
                <th style="width:40px;">#</th>
                <th>Élève</th>
                <th style="text-align:center;width:120px;">Note /20</th>
                <th style="text-align:center;">Appréciation</th>
                <th style="text-align:center;width:100px;">Actions</th>
              </tr>
            </thead>
            <tbody id="entryTableBody">
              ${classStudents.map((student, idx) => {
                const existing = existingGrades.find(g => g.studentId === student.id);
                const grade = existing?.grade;
                const appr = grade !== undefined && grade !== null ?
                  AcademicUtils.getAppreciation(grade, this.allAppreciations) : null;

                return `
                  <tr id="row_${student.id}">
                    <td class="text-muted text-sm">${idx + 1}</td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        <div class="avatar avatar-xs ${UIUtils.getAvatarColor(student.id)}">
                          ${student.photo ? `<img src="${student.photo}">` : UIUtils.getInitials(student.firstName, student.lastName)}
                        </div>
                        <span style="font-weight:500;font-size:0.875rem;">
                          ${UIUtils.escapeHtml(student.lastName)} ${UIUtils.escapeHtml(student.firstName)}
                        </span>
                      </div>
                    </td>
                    <td style="text-align:center;">
                      <input type="number"
                        id="grade_${student.id}"
                        class="form-control grade-input"
                        style="width:80px;margin:0 auto;text-align:center;font-weight:700;font-size:1rem;"
                        min="0" max="20" step="0.25"
                        value="${grade !== undefined && grade !== null ? grade : ''}"
                        placeholder="—"
                        onchange="GradesModule.onGradeChange(${student.id}, this.value)"
                        onkeydown="GradesModule.handleGradeKeyDown(event, ${student.id})">
                    </td>
                    <td style="text-align:center;" id="appr_${student.id}">
                      ${appr ? `<span class="badge" style="background:${appr.color}20;color:${appr.color};">${appr.emoji} ${appr.label}</span>` : '<span class="text-muted">—</span>'}
                    </td>
                    <td style="text-align:center;">
                      ${existing ?
                        `<span class="badge badge-success" style="font-size:0.7rem;">✓ Enr.</span>` :
                        `<span class="badge badge-gray" id="savedBadge_${student.id}" style="font-size:0.7rem;">Non saisi</span>`
                      }
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <!-- Stats en bas -->
        <div class="card-footer">
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.875rem;" id="gradeStats">
            ${this._computeEntryStats(classStudents, existingGrades)}
          </div>
        </div>
      </div>
    `;

    // Focus sur la première note
    const firstInput = document.querySelector('.grade-input');
    if (firstInput) firstInput.focus();
  },

  _computeEntryStats(students, grades) {
    const values = students.map(s => {
      const g = grades.find(gr => gr.studentId === s.id);
      return g?.grade !== undefined && g?.grade !== null ? parseFloat(g.grade) : null;
    }).filter(v => v !== null);

    if (values.length === 0) return '<span class="text-muted">Aucune note saisie</span>';

    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const passed = values.filter(v => v >= 10).length;
    return `
      <span>📊 <strong>Moyenne: ${avg.toFixed(2)}/20</strong></span>
      <span>✅ Admis: <strong>${passed}/${values.length}</strong> (${Math.round(passed/values.length*100)}%)</span>
      <span>📈 Max: <strong>${Math.max(...values).toFixed(2)}</strong></span>
      <span>📉 Min: <strong>${Math.min(...values).toFixed(2)}</strong></span>
      <span>📝 Notes saisies: <strong>${values.length}/${students.length}</strong></span>
    `;
  },

  onGradeChange(studentId, value) {
    const grade = value === '' ? null : parseFloat(value);

    // Validation
    if (grade !== null && (grade < 0 || grade > 20 || isNaN(grade))) {
      const input = document.getElementById(`grade_${studentId}`);
      if (input) { input.style.borderColor = 'var(--danger)'; input.value = ''; }
      return;
    }

    const input = document.getElementById(`grade_${studentId}`);
    if (input) input.style.borderColor = '';

    // Mettre à jour l'appréciation en temps réel
    const apprCell = document.getElementById(`appr_${studentId}`);
    if (apprCell) {
      if (grade !== null) {
        const appr = AcademicUtils.getAppreciation(grade, this.allAppreciations);
        apprCell.innerHTML = appr ?
          `<span class="badge" style="background:${appr.color}20;color:${appr.color};">${appr.emoji} ${appr.label}</span>` :
          '<span class="text-muted">—</span>';
        // Colorer l'input
        if (input) {
          input.style.color = grade >= 10 ? 'var(--success)' : 'var(--danger)';
          input.style.fontWeight = '700';
        }
      } else {
        apprCell.innerHTML = '<span class="text-muted">—</span>';
        if (input) input.style.color = '';
      }
    }

    // Marquer comme modifié (non encore enregistré)
    const badge = document.getElementById(`savedBadge_${studentId}`);
    if (badge && grade !== null) {
      badge.className = 'badge badge-warning';
      badge.textContent = '✏️ Modifié';
    }
  },

  handleGradeKeyDown(event, studentId) {
    // Permettre navigation avec Enter/Tab entre les notes
    if (event.key === 'Enter') {
      event.preventDefault();
      const inputs = [...document.querySelectorAll('.grade-input')];
      const currentIdx = inputs.findIndex(i => i.id === `grade_${studentId}`);
      if (currentIdx < inputs.length - 1) {
        inputs[currentIdx + 1].focus();
        inputs[currentIdx + 1].select();
      }
    }
  },

  fillAllGrades() {
    UIUtils.createModal({
      id: 'fillModal',
      title: 'Remplissage automatique',
      size: 'modal-sm',
      body: `
        <div class="form-group">
          <label class="form-label">Note à attribuer à tous les élèves</label>
          <input type="number" id="fillGrade" class="form-control" min="0" max="20" step="0.25" placeholder="Ex: 10">
          <div class="form-hint">Cette note sera appliquée uniquement aux cases vides</div>
        </div>
        <div class="form-check">
          <input type="checkbox" id="overwriteAll" class="form-check-input">
          <label class="form-check-label">Écraser les notes existantes</label>
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('fillModal')">Annuler</button>
        <button class="btn btn-primary" onclick="GradesModule.applyFill()">Appliquer</button>
      `,
    });
  },

  applyFill() {
    const grade = parseFloat(document.getElementById('fillGrade')?.value);
    const overwrite = document.getElementById('overwriteAll')?.checked;
    if (isNaN(grade) || grade < 0 || grade > 20) {
      UIUtils.showToast('Note invalide', 'Entrez une note entre 0 et 20', 'warning'); return;
    }
    document.querySelectorAll('.grade-input').forEach(input => {
      if (overwrite || !input.value) {
        input.value = grade;
        const studentId = parseInt(input.id.replace('grade_', ''));
        this.onGradeChange(studentId, grade);
      }
    });
    UIUtils.closeModal('fillModal');
    UIUtils.showToast('', 'Notes remplies', 'success', 2000);
  },

  async saveAllGrades() {
    if (!this.selectedClass || !this.selectedSubject) return;

    const subject = this.allSubjects.find(s => s.id === this.selectedSubject);
    const classStudents = this.allStudents.filter(s => s.classId === this.selectedClass && (s.status === 'active' || !s.status));

    UIUtils.setLoading(true, 'Enregistrement des notes...');

    try {
      let saved = 0;
      for (const student of classStudents) {
        const input = document.getElementById(`grade_${student.id}`);
        if (!input) continue;

        const gradeValue = input.value === '' ? null : parseFloat(input.value);
        if (gradeValue === null) continue;

        // Chercher si une note existe déjà
        const existing = this.allGrades.find(g =>
          g.studentId === student.id &&
          g.subjectId === this.selectedSubject &&
          g.sequence === this.selectedSequence
        );

        const gradeData = {
          studentId: student.id,
          subjectId: this.selectedSubject,
          classId: this.selectedClass,
          sequence: this.selectedSequence,
          grade: gradeValue,
          coefficient: subject?.coefficient || 1,
          yearId: AppState.activeYearId,
          subjectName: subject?.name || '',
        };

        if (existing) {
          await SchoolDB.put(SchoolDB.STORES.GRADES, { ...existing, ...gradeData });
        } else {
          await SchoolDB.add(SchoolDB.STORES.GRADES, gradeData);
        }
        saved++;

        // Mettre à jour badge
        const badge = document.getElementById(`savedBadge_${student.id}`);
        if (badge) { badge.className = 'badge badge-success'; badge.textContent = '✓ Enr.'; }
      }

      // Rafraîchir les données en mémoire
      this.allGrades = await SchoolDB.getAll(SchoolDB.STORES.GRADES);

      UIUtils.showToast('Succès', `${saved} note(s) enregistrée(s)`, 'success');

      // Mettre à jour les stats
      const statsEl = document.getElementById('gradeStats');
      if (statsEl) {
        const updatedGrades = this.allGrades.filter(g =>
          g.subjectId === this.selectedSubject && g.sequence === this.selectedSequence
        );
        statsEl.innerHTML = this._computeEntryStats(classStudents, updatedGrades);
      }

    } catch (error) {
      console.error('Erreur sauvegarde notes:', error);
      UIUtils.showToast('Erreur', 'Impossible de sauvegarder les notes', 'error');
    } finally {
      UIUtils.setLoading(false);
    }
  },

  /**
   * Tableau résumé toutes matières pour une séquence
   */
  async renderSummaryTable(container) {
    const cls = this.allClasses.find(c => c.id === this.selectedClass);
    const classStudents = this.allStudents
      .filter(s => s.classId === this.selectedClass && (s.status === 'active' || !s.status))
      .sort((a, b) => (a.lastName || '').localeCompare(b.lastName || ''));
    const classSubjects = this.allSubjects.filter(s => s.classId === this.selectedClass);
    const seqGrades = this.allGrades.filter(g =>
      g.sequence === this.selectedSequence &&
      classStudents.some(s => s.id === g.studentId)
    );

    // Calculer les moyennes par élève
    const studentAverages = classStudents.map(student => {
      const sg = seqGrades.filter(g => g.studentId === student.id);
      const avg = AcademicUtils.calculateSequenceAverage(
        sg.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 }))
      );
      return { student, avg, grades: sg };
    });

    // Trier par moyenne décroissante pour le classement
    const sorted = [...studentAverages].sort((a, b) =>
      (b.avg ?? -1) - (a.avg ?? -1)
    );

    const allAvgs = sorted.map(s => s.avg);
    const stats = AcademicUtils.calculateClassStats(allAvgs);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${UIUtils.escapeHtml(cls?.name || '')} — Séquence ${this.selectedSequence} — Résumé</h3>
            <div style="font-size:0.8rem;color:var(--text-secondary);">${classStudents.length} élève(s) • ${classSubjects.length} matière(s)</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-ghost btn-sm" onclick="GradesModule.printSequenceReport()">🖨️ Imprimer</button>
          </div>
        </div>

        <!-- Stats -->
        <div style="padding:16px 20px;background:var(--gray-50);border-bottom:1px solid var(--border-color);">
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.875rem;">
            <span>📊 Moy. classe: <strong style="color:${stats.mean >= 10 ? 'var(--success)' : 'var(--danger)'};">${stats.mean.toFixed(2)}/20</strong></span>
            <span>✅ Taux réussite: <strong>${stats.successRate}%</strong></span>
            <span>📈 Meilleure note: <strong>${stats.max.toFixed(2)}</strong></span>
            <span>📉 Note la plus basse: <strong>${stats.min.toFixed(2)}</strong></span>
            <span>👥 Élèves évalués: <strong>${stats.count}/${classStudents.length}</strong></span>
          </div>
        </div>

        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th style="width:50px;">Rang</th>
                <th>Élève</th>
                ${classSubjects.map(s => `<th style="text-align:center;min-width:70px;">${UIUtils.escapeHtml(s.shortName || s.name.substring(0,6))}<br><small style="font-weight:400;">×${s.coefficient}</small></th>`).join('')}
                <th style="text-align:center;">Moy. Séq.</th>
                <th>Appréciation</th>
              </tr>
            </thead>
            <tbody>
              ${sorted.map((item, idx) => {
                const appr = item.avg !== null ? AcademicUtils.getAppreciation(item.avg, this.allAppreciations) : null;
                return `
                  <tr style="${item.avg !== null && item.avg < 10 ? 'background:var(--danger-bg);' : ''}">
                    <td style="text-align:center;">
                      <span style="font-weight:700;color:${idx === 0 ? '#F39C12' : idx === 1 ? '#94A3B8' : idx === 2 ? '#CD7F32' : 'var(--text-secondary)'}">
                        ${idx + 1}${idx === 0 ? ' 🥇' : idx === 1 ? ' 🥈' : idx === 2 ? ' 🥉' : ''}
                      </span>
                    </td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        <div class="avatar avatar-xs ${UIUtils.getAvatarColor(item.student.id)}">
                          ${item.student.photo ? `<img src="${item.student.photo}">` : UIUtils.getInitials(item.student.firstName, item.student.lastName)}
                        </div>
                        <span style="font-weight:500;font-size:0.875rem;">${UIUtils.escapeHtml(item.student.lastName)} ${UIUtils.escapeHtml(item.student.firstName)}</span>
                      </div>
                    </td>
                    ${classSubjects.map(subj => {
                      const g = item.grades.find(gr => gr.subjectId === subj.id);
                      return `<td style="text-align:center;">${g?.grade !== undefined && g?.grade !== null ? UIUtils.formatGrade(g.grade) : '<span class="text-muted">—</span>'}</td>`;
                    }).join('')}
                    <td style="text-align:center;">
                      ${item.avg !== null ? UIUtils.formatGrade(item.avg) : '<span class="text-muted">—</span>'}
                    </td>
                    <td>
                      ${appr ? `<span style="font-size:0.8rem;color:${appr.color};">${appr.emoji} ${appr.label}</span>` : '<span class="text-muted">—</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async showRankingView() {
    if (!this.selectedClass) {
      UIUtils.showToast('', 'Sélectionnez d\'abord une classe', 'warning'); return;
    }
    await this.renderRankingView();
  },

  async renderRankingView() {
    const container = document.getElementById('gradeTableContainer');
    if (!container) return;

    const cls = this.allClasses.find(c => c.id === this.selectedClass);
    const classStudents = this.allStudents
      .filter(s => s.classId === this.selectedClass && (s.status === 'active' || !s.status))
      .sort((a, b) => (a.lastName || '').localeCompare(b.lastName || ''));

    // Calculer toutes les moyennes pour cet élève
    const studentStats = classStudents.map(student => {
      const sg = this.allGrades.filter(g => g.studentId === student.id);
      const seqAvgs = {};
      AppConfig.SEQUENCES.forEach(seq => {
        const seqGrades = sg.filter(g => g.sequence === seq);
        if (seqGrades.length > 0) {
          seqAvgs[seq] = AcademicUtils.calculateSequenceAverage(
            seqGrades.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 }))
          );
        }
      });

      const t1 = AcademicUtils.calculateTrimesterAverage(seqAvgs[1], seqAvgs[2]);
      const t2 = AcademicUtils.calculateTrimesterAverage(seqAvgs[3], seqAvgs[4]);
      const t3 = AcademicUtils.calculateTrimesterAverage(seqAvgs[5], seqAvgs[6]);
      const annual = AcademicUtils.calculateAnnualAverage(t1, t2, t3);

      return { student, seqAvgs, t1, t2, t3, annual };
    }).sort((a, b) => (b.annual ?? -1) - (a.annual ?? -1));

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🏆 Classement annuel — ${UIUtils.escapeHtml(cls?.name || '')}</h3>
          <button class="btn btn-ghost btn-sm" onclick="GradesModule.loadGradeTable()">← Retour</button>
        </div>
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Rang</th>
                <th>Élève</th>
                <th style="text-align:center;">Séq.1</th>
                <th style="text-align:center;">Séq.2</th>
                <th style="text-align:center;">T1</th>
                <th style="text-align:center;">Séq.3</th>
                <th style="text-align:center;">Séq.4</th>
                <th style="text-align:center;">T2</th>
                <th style="text-align:center;">Séq.5</th>
                <th style="text-align:center;">Séq.6</th>
                <th style="text-align:center;">T3</th>
                <th style="text-align:center;background:var(--primary-50);">Moy. Ann.</th>
                <th>Décision</th>
              </tr>
            </thead>
            <tbody>
              ${studentStats.map((item, idx) => {
                const admitted = item.annual !== null && item.annual >= 10;
                const appr = item.annual !== null ? AcademicUtils.getAppreciation(item.annual, this.allAppreciations) : null;
                return `
                  <tr style="${!admitted && item.annual !== null ? 'background:rgba(231,76,60,0.04);' : ''}">
                    <td>
                      <span style="font-weight:700;font-size:1rem;color:${idx===0?'#F39C12':idx===1?'#94A3B8':idx===2?'#CD7F32':'var(--text-secondary)'}">
                        ${idx + 1}${idx < 3 ? ['🥇','🥈','🥉'][idx] : ''}
                      </span>
                    </td>
                    <td>
                      <div style="font-weight:600;">${UIUtils.escapeHtml(item.student.lastName)} ${UIUtils.escapeHtml(item.student.firstName)}</div>
                      <div style="font-size:0.72rem;color:var(--text-secondary);">${UIUtils.escapeHtml(item.student.matricule || '')}</div>
                    </td>
                    ${[1,2].map(s => `<td style="text-align:center;">${item.seqAvgs[s] != null ? item.seqAvgs[s].toFixed(2) : '—'}</td>`).join('')}
                    <td style="text-align:center;font-weight:700;color:${item.t1 >= 10 ? 'var(--success)' : item.t1 != null ? 'var(--danger)' : ''};">${item.t1 != null ? item.t1.toFixed(2) : '—'}</td>
                    ${[3,4].map(s => `<td style="text-align:center;">${item.seqAvgs[s] != null ? item.seqAvgs[s].toFixed(2) : '—'}</td>`).join('')}
                    <td style="text-align:center;font-weight:700;color:${item.t2 >= 10 ? 'var(--success)' : item.t2 != null ? 'var(--danger)' : ''};">${item.t2 != null ? item.t2.toFixed(2) : '—'}</td>
                    ${[5,6].map(s => `<td style="text-align:center;">${item.seqAvgs[s] != null ? item.seqAvgs[s].toFixed(2) : '—'}</td>`).join('')}
                    <td style="text-align:center;font-weight:700;color:${item.t3 >= 10 ? 'var(--success)' : item.t3 != null ? 'var(--danger)' : ''};">${item.t3 != null ? item.t3.toFixed(2) : '—'}</td>
                    <td style="text-align:center;background:var(--primary-50);">${item.annual !== null ? UIUtils.formatGrade(item.annual) : '—'}</td>
                    <td>
                      ${item.annual !== null ?
                        `<span class="badge ${admitted ? 'badge-success' : 'badge-danger'}">${admitted ? '✅ Admis' : '❌ Refusé'}</span>` :
                        '<span class="badge badge-gray">En cours</span>'
                      }
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async exportGrades() {
    if (!this.selectedClass) { UIUtils.showToast('', 'Sélectionnez une classe', 'warning'); return; }
    const classStudents = this.allStudents.filter(s => s.classId === this.selectedClass);
    const data = classStudents.map(s => {
      const row = { 'Matricule': s.matricule, 'Nom': s.lastName, 'Prénom': s.firstName };
      AppConfig.SEQUENCES.forEach(seq => {
        const g = this.allGrades.find(gr => gr.studentId === s.id && gr.sequence === seq);
        row[`Seq${seq}`] = g?.grade ?? '';
      });
      return row;
    });
    UIUtils.downloadCSV(data, `notes_${this.allClasses.find(c=>c.id===this.selectedClass)?.name}_${new Date().toISOString().split('T')[0]}.csv`);
  },

  async printSequenceReport() {
    window.print();
  },
};

window.GradesModule = GradesModule;
