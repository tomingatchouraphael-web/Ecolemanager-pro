/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Interface Mobile Enseignant
 * Accès restreint: saisie notes uniquement
 * Connexion via compte créé par l'admin
 * Version 1.0.0
 * ============================================================
 */
'use strict';

const TeacherPortal = {
  currentTeacher: null,
  currentSession: null,

  /**
   * Vérifie si un enseignant est connecté (session active)
   */
  checkSession() {
    try {
      const session = sessionStorage.getItem('teacherSession');
      if (session) {
        this.currentSession = JSON.parse(session);
        return true;
      }
    } catch (e) {}
    return false;
  },

  /**
   * Sauvegarde la session enseignant
   */
  saveSession(teacher, account) {
    const session = {
      teacherId: teacher.id,
      accountId: account.id,
      name: `${teacher.firstName} ${teacher.lastName}`,
      loginTime: new Date().toISOString(),
    };
    sessionStorage.setItem('teacherSession', JSON.stringify(session));
    this.currentSession = session;
  },

  /**
   * Déconnexion enseignant
   */
  logout() {
    sessionStorage.removeItem('teacherSession');
    this.currentSession = null;
    this.currentTeacher = null;
    this.renderLoginPage();
  },

  /**
   * Rend la page de connexion enseignant
   */
  renderLoginPage() {
    const app = document.getElementById('teacherPortalApp');
    if (!app) return;

    app.innerHTML = `
      <div style="min-height:100vh;background:linear-gradient(135deg,#1A6B3C 0%,#145A32 60%,#0D3B22 100%);
        display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;">

        <!-- Logo -->
        <div style="text-align:center;margin-bottom:32px;">
          <div id="schoolLogoLogin" style="width:80px;height:80px;background:linear-gradient(135deg,#D4AC0D,#F1C40F);
            border-radius:20px;display:flex;align-items:center;justify-content:center;
            font-size:40px;margin:0 auto 16px;box-shadow:0 8px 32px rgba(212,172,13,0.4);">
            🏫
          </div>
          <div id="schoolNameLogin" style="font-family:'Space Grotesk',sans-serif;font-size:1.3rem;
            font-weight:800;color:white;letter-spacing:-0.03em;">École Manager Pro</div>
          <div style="font-size:0.8rem;color:rgba(255,255,255,0.6);margin-top:4px;">
            Espace Enseignant
          </div>
        </div>

        <!-- Card connexion -->
        <div style="width:100%;max-width:380px;background:white;border-radius:20px;
          padding:28px;box-shadow:0 20px 60px rgba(0,0,0,0.3);">

          <h2 style="font-family:'Space Grotesk',sans-serif;font-size:1.2rem;
            font-weight:700;margin-bottom:6px;color:#1A6B3C;">Connexion Enseignant</h2>
          <p style="font-size:0.8rem;color:#64748b;margin-bottom:24px;">
            Utilisez les identifiants créés par votre administration
          </p>

          <!-- Champs -->
          <div style="margin-bottom:14px;">
            <label style="display:block;font-size:0.78rem;font-weight:700;
              color:#334155;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.05em;">
              Identifiant
            </label>
            <input type="text" id="teacherLoginId" placeholder="Votre identifiant"
              style="width:100%;height:46px;padding:0 14px;border:2px solid #e2e8f0;
              border-radius:10px;font-size:0.9rem;font-family:inherit;outline:none;
              transition:border-color 0.2s;"
              onfocus="this.style.borderColor='#1A6B3C'"
              onblur="this.style.borderColor='#e2e8f0'"
              onkeydown="if(event.key==='Enter')document.getElementById('teacherLoginPin').focus()">
          </div>

          <div style="margin-bottom:20px;">
            <label style="display:block;font-size:0.78rem;font-weight:700;
              color:#334155;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.05em;">
              Code PIN
            </label>
            <input type="password" id="teacherLoginPin" placeholder="••••••"
              maxlength="8"
              style="width:100%;height:46px;padding:0 14px;border:2px solid #e2e8f0;
              border-radius:10px;font-size:1.2rem;font-family:inherit;outline:none;
              letter-spacing:0.3em;transition:border-color 0.2s;"
              onfocus="this.style.borderColor='#1A6B3C'"
              onblur="this.style.borderColor='#e2e8f0'"
              onkeydown="if(event.key==='Enter')TeacherPortal.login()">
          </div>

          <div id="loginError" style="display:none;background:#fdedec;color:#c0392b;
            padding:10px 14px;border-radius:8px;font-size:0.82rem;
            margin-bottom:14px;border-left:3px solid #c0392b;">
          </div>

          <button onclick="TeacherPortal.login()"
            style="width:100%;height:48px;background:linear-gradient(135deg,#1A6B3C,#145A32);
            color:white;border:none;border-radius:12px;font-size:0.95rem;font-weight:700;
            font-family:inherit;cursor:pointer;transition:all 0.2s;
            box-shadow:0 4px 16px rgba(26,107,60,0.4);"
            onmouseenter="this.style.transform='translateY(-1px)'"
            onmouseleave="this.style.transform=''">
            Se connecter
          </button>

          <div style="text-align:center;margin-top:16px;">
            <a href="./index.html" style="font-size:0.78rem;color:#64748b;text-decoration:none;">
              ← Retour à l'application principale
            </a>
          </div>
        </div>

        <div style="margin-top:24px;font-size:0.75rem;color:rgba(255,255,255,0.4);text-align:center;">
          École Manager Pro • Accès Enseignant
        </div>
      </div>
    `;

    // Charger les infos école
    this.loadSchoolInfo();
  },

  async loadSchoolInfo() {
    try {
      await SchoolDB.init();
      const school = await SchoolDB.get(SchoolDB.STORES.SCHOOL, 1);
      if (school) {
        const nameEl = document.getElementById('schoolNameLogin');
        if (nameEl) nameEl.textContent = school.name || 'École Manager Pro';
        if (school.logo) {
          const logoEl = document.getElementById('schoolLogoLogin');
          if (logoEl) logoEl.innerHTML = `<img src="${school.logo}" style="width:100%;height:100%;object-fit:contain;border-radius:16px;">`;
        }
      }
    } catch (e) {}
  },

  async login() {
    const loginId = document.getElementById('teacherLoginId')?.value?.trim();
    const pin = document.getElementById('teacherLoginPin')?.value?.trim();
    const errorEl = document.getElementById('loginError');

    if (!loginId || !pin) {
      if (errorEl) { errorEl.style.display = 'block'; errorEl.textContent = 'Veuillez remplir tous les champs'; }
      return;
    }

    try {
      // Chercher le compte enseignant
      const accounts = await SchoolDB.getAll(SchoolDB.STORES.TEACHER_ACCOUNTS || 'teacher_accounts');
      const account = accounts.find(a => a.loginId === loginId && a.pin === pin && a.active);

      if (!account) {
        if (errorEl) { errorEl.style.display = 'block'; errorEl.textContent = 'Identifiant ou code PIN incorrect'; }
        return;
      }

      // Charger le profil enseignant
      const teacher = await SchoolDB.get(SchoolDB.STORES.TEACHERS, account.teacherId);
      if (!teacher) {
        if (errorEl) { errorEl.style.display = 'block'; errorEl.textContent = 'Compte enseignant introuvable'; }
        return;
      }

      this.currentTeacher = teacher;
      this.saveSession(teacher, account);
      await this.renderDashboard();

    } catch (e) {
      console.error('Erreur connexion:', e);
      if (errorEl) { errorEl.style.display = 'block'; errorEl.textContent = 'Erreur de connexion, réessayez'; }
    }
  },

  /**
   * Dashboard enseignant après connexion
   */
  async renderDashboard() {
    const app = document.getElementById('teacherPortalApp');
    if (!app) return;

    const teacher = this.currentTeacher;
    const [subjects, classes, students, grades, school] = await Promise.all([
      SchoolDB.getByIndex(SchoolDB.STORES.SUBJECTS, 'teacherId', teacher.id),
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
      SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
      SchoolDB.getAll(SchoolDB.STORES.GRADES),
      SchoolDB.get(SchoolDB.STORES.SCHOOL, 1),
    ]);

    // Classes de cet enseignant
    const teacherClassIds = [...new Set(subjects.map(s => s.classId))];
    const teacherClasses = classes.filter(c => teacherClassIds.includes(c.id));

    app.innerHTML = `
      <div style="min-height:100vh;background:#f8fafc;font-family:'Plus Jakarta Sans',sans-serif;">

        <!-- Header mobile -->
        <div style="background:linear-gradient(135deg,#1A6B3C,#145A32);padding:16px 20px;
          display:flex;align-items:center;justify-content:space-between;
          position:sticky;top:0;z-index:100;box-shadow:0 2px 12px rgba(0,0,0,0.15);">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="width:38px;height:38px;background:rgba(255,255,255,0.2);border-radius:10px;
              display:flex;align-items:center;justify-content:center;font-size:18px;">
              ${school?.logo ? `<img src="${school.logo}" style="width:100%;height:100%;object-fit:contain;border-radius:8px;">` : '🏫'}
            </div>
            <div>
              <div style="font-weight:700;font-size:0.9rem;color:white;">
                ${teacher.firstName} ${teacher.lastName}
              </div>
              <div style="font-size:0.72rem;color:rgba(255,255,255,0.7);">
                ${teacher.speciality || 'Enseignant'}
              </div>
            </div>
          </div>
          <button onclick="TeacherPortal.logout()"
            style="background:rgba(255,255,255,0.15);border:none;color:white;
            padding:8px 14px;border-radius:8px;font-size:0.78rem;font-weight:600;
            font-family:inherit;cursor:pointer;">
            Déconnexion
          </button>
        </div>

        <!-- Contenu -->
        <div style="padding:20px;">

          <!-- Stats rapides -->
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:20px;">
            ${[
              { label: 'Classes', value: teacherClasses.length, icon: '🏫', color: '#1A6B3C' },
              { label: 'Matières', value: subjects.length, icon: '📚', color: '#1A5276' },
              { label: 'Élèves', value: [...new Set(students.filter(s => teacherClassIds.includes(s.classId)).map(s => s.id))].length, icon: '👨‍🎓', color: '#D4AC0D' },
            ].map(s => `
              <div style="background:white;border-radius:12px;padding:14px 10px;text-align:center;
                box-shadow:0 2px 8px rgba(0,0,0,0.06);border-top:3px solid ${s.color};">
                <div style="font-size:1.4rem;margin-bottom:4px;">${s.icon}</div>
                <div style="font-size:1.2rem;font-weight:800;color:${s.color};">${s.value}</div>
                <div style="font-size:0.7rem;color:#64748b;font-weight:500;">${s.label}</div>
              </div>
            `).join('')}
          </div>

          <!-- Titre section -->
          <div style="font-family:'Space Grotesk',sans-serif;font-size:1rem;font-weight:700;
            color:#1e293b;margin-bottom:14px;">
            📝 Saisie des notes
          </div>

          <!-- Sélecteurs -->
          <div style="background:white;border-radius:14px;padding:16px;
            box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:16px;">

            <div style="margin-bottom:12px;">
              <label style="display:block;font-size:0.75rem;font-weight:700;color:#64748b;
                text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Classe</label>
              <select id="tpClassSelect" onchange="TeacherPortal.onClassChange(this.value)"
                style="width:100%;height:44px;padding:0 12px;border:2px solid #e2e8f0;
                border-radius:10px;font-size:0.9rem;font-family:inherit;background:white;
                outline:none;appearance:none;cursor:pointer;"
                onfocus="this.style.borderColor='#1A6B3C'"
                onblur="this.style.borderColor='#e2e8f0'">
                <option value="">-- Choisir une classe --</option>
                ${teacherClasses.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
              </select>
            </div>

            <div style="margin-bottom:12px;">
              <label style="display:block;font-size:0.75rem;font-weight:700;color:#64748b;
                text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Matière</label>
              <select id="tpSubjectSelect" disabled
                style="width:100%;height:44px;padding:0 12px;border:2px solid #e2e8f0;
                border-radius:10px;font-size:0.9rem;font-family:inherit;background:#f8fafc;
                outline:none;appearance:none;opacity:0.6;"
                onfocus="this.style.borderColor='#1A6B3C';this.style.opacity='1'"
                onblur="this.style.borderColor='#e2e8f0'">
                <option value="">-- Choisir une matière --</option>
              </select>
            </div>

            <div style="margin-bottom:16px;">
              <label style="display:block;font-size:0.75rem;font-weight:700;color:#64748b;
                text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Séquence</label>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;" id="tpSeqBtns">
                ${AppConfig.SEQUENCES.map(s => `
                  <button onclick="TeacherPortal.selectSequence(${s}, this)"
                    data-seq="${s}"
                    style="height:44px;border:2px solid #e2e8f0;border-radius:10px;
                    background:white;font-size:0.85rem;font-weight:600;font-family:inherit;
                    cursor:pointer;transition:all 0.15s;color:#64748b;">
                    Séq. ${s}
                    <span style="display:block;font-size:0.65rem;font-weight:400;color:#94a3b8;">
                      T${AcademicUtils.getTrimestrFromSequence(s)}
                    </span>
                  </button>
                `).join('')}
              </div>
            </div>

            <button onclick="TeacherPortal.loadGrades()"
              id="tpLoadBtn"
              style="width:100%;height:46px;background:linear-gradient(135deg,#1A6B3C,#145A32);
              color:white;border:none;border-radius:12px;font-size:0.95rem;font-weight:700;
              font-family:inherit;cursor:pointer;box-shadow:0 4px 12px rgba(26,107,60,0.3);
              display:flex;align-items:center;justify-content:center;gap:8px;">
              📋 Charger les élèves
            </button>
          </div>

          <!-- Zone de saisie des notes -->
          <div id="tpGradeArea"></div>

        </div>
      </div>
    `;

    // Stocker les données pour usage ultérieur
    window._tpSubjects = subjects;
    window._tpClasses = teacherClasses;
    window._tpStudents = students;
    window._tpGrades = grades;
    window._tpSelectedSeq = 1;
  },

  onClassChange(classId) {
    const subjectSelect = document.getElementById('tpSubjectSelect');
    if (!subjectSelect) return;

    if (!classId) {
      subjectSelect.disabled = true;
      subjectSelect.style.opacity = '0.6';
      subjectSelect.style.background = '#f8fafc';
      return;
    }

    // Filtrer les matières de cet enseignant pour cette classe
    const classSubjects = (window._tpSubjects || []).filter(s => s.classId == classId);
    subjectSelect.innerHTML = '<option value="">-- Choisir une matière --</option>' +
      classSubjects.map(s => `<option value="${s.id}">${s.name} (×${s.coefficient})</option>`).join('');
    subjectSelect.disabled = false;
    subjectSelect.style.opacity = '1';
    subjectSelect.style.background = 'white';
  },

  selectSequence(seq, btn) {
    window._tpSelectedSeq = seq;
    // Reset tous les boutons
    document.querySelectorAll('#tpSeqBtns button').forEach(b => {
      b.style.borderColor = '#e2e8f0';
      b.style.background = 'white';
      b.style.color = '#64748b';
    });
    // Activer le bouton sélectionné
    btn.style.borderColor = '#1A6B3C';
    btn.style.background = '#EAFAF1';
    btn.style.color = '#1A6B3C';
  },

  async loadGrades() {
    const classId = parseInt(document.getElementById('tpClassSelect')?.value) || null;
    const subjectId = parseInt(document.getElementById('tpSubjectSelect')?.value) || null;
    const sequence = window._tpSelectedSeq || 1;

    if (!classId || !subjectId) {
      UIUtils.showToast('', 'Sélectionnez une classe et une matière', 'warning');
      return;
    }

    const area = document.getElementById('tpGradeArea');
    if (!area) return;

    const subject = (window._tpSubjects || []).find(s => s.id === subjectId);
    const cls = (window._tpClasses || []).find(c => c.id === classId);
    const classStudents = (window._tpStudents || [])
      .filter(s => s.classId === classId && (s.status === 'active' || !s.status))
      .sort((a, b) => (a.lastName || '').localeCompare(b.lastName || ''));

    // Charger notes existantes
    const existingGrades = (window._tpGrades || []).filter(g =>
      g.subjectId === subjectId && g.sequence === sequence &&
      classStudents.some(s => s.id === g.studentId)
    );

    area.innerHTML = `
      <div style="background:white;border-radius:14px;overflow:hidden;
        box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:16px;">

        <!-- En-tête tableau -->
        <div style="background:linear-gradient(135deg,#1A6B3C,#145A32);padding:14px 16px;">
          <div style="color:white;font-weight:700;font-size:0.95rem;">
            ${cls?.name} — ${subject?.name}
          </div>
          <div style="color:rgba(255,255,255,0.75);font-size:0.78rem;margin-top:2px;">
            Séquence ${sequence} • Coefficient ×${subject?.coefficient || 1} • ${classStudents.length} élève(s)
          </div>
        </div>

        <!-- Liste élèves + saisie notes -->
        <div id="tpStudentList">
          ${classStudents.map((student, idx) => {
            const existing = existingGrades.find(g => g.studentId === student.id);
            const grade = existing?.grade ?? '';
            const initials = UIUtils.getInitials(student.firstName, student.lastName);

            return `
              <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;
                border-bottom:1px solid #f1f5f9;${idx % 2 === 0 ? '' : 'background:#fafbfc;'}"
                id="studentRow_${student.id}">

                <!-- Avatar + Nom -->
                <div style="flex:1;display:flex;align-items:center;gap:10px;">
                  <div style="width:36px;height:36px;border-radius:50%;flex-shrink:0;
                    display:flex;align-items:center;justify-content:center;
                    font-size:0.78rem;font-weight:700;color:white;
                    background:${['#1A6B3C','#1A5276','#7D6608','#6C3483','#1A5276'][idx%5]};">
                    ${student.photo ? `<img src="${student.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">` : initials}
                  </div>
                  <div>
                    <div style="font-weight:600;font-size:0.875rem;color:#1e293b;">
                      ${student.lastName} ${student.firstName}
                    </div>
                    <div style="font-size:0.7rem;color:#94a3b8;">${student.matricule || ''}</div>
                  </div>
                </div>

                <!-- Input note -->
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  <div style="position:relative;">
                    <input type="number"
                      id="tpGrade_${student.id}"
                      value="${grade}"
                      min="0" max="20" step="0.25"
                      placeholder="—"
                      inputmode="decimal"
                      style="width:72px;height:44px;text-align:center;font-size:1.1rem;
                      font-weight:700;border:2px solid ${grade !== '' && grade >= 10 ? '#1A6B3C' : grade !== '' ? '#e74c3c' : '#e2e8f0'};
                      border-radius:10px;font-family:inherit;outline:none;
                      color:${grade !== '' && grade >= 10 ? '#1A6B3C' : grade !== '' ? '#e74c3c' : '#334155'};
                      background:${grade !== '' ? (grade >= 10 ? '#eafaf1' : '#fdedec') : 'white'};
                      -webkit-appearance:none;"
                      onfocus="this.style.borderColor='#D4AC0D';this.select();"
                      onblur="TeacherPortal.onGradeBlur(${student.id}, this)"
                      onkeydown="TeacherPortal.handleKey(event,${student.id},${idx},${classStudents.length})">
                    <div style="position:absolute;right:-1px;top:50%;transform:translateY(-50%);
                      font-size:0.6rem;color:#94a3b8;pointer-events:none;">/20</div>
                  </div>

                  <!-- Indicateur saved -->
                  <div id="tpSaved_${student.id}"
                    style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;
                    font-size:0.9rem;">
                    ${existing ? '✅' : '⬜'}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Bouton enregistrer -->
        <div style="padding:16px;border-top:2px solid #f1f5f9;
          background:linear-gradient(to bottom, #fafbfc, white);">

          <!-- Stats live -->
          <div id="tpLiveStats" style="display:flex;gap:8px;flex-wrap:wrap;
            margin-bottom:12px;font-size:0.78rem;color:#64748b;">
            ${this._computeStats(classStudents, existingGrades)}
          </div>

          <button onclick="TeacherPortal.saveAllGrades(${classId}, ${subjectId}, ${sequence})"
            style="width:100%;height:52px;background:linear-gradient(135deg,#1A6B3C,#145A32);
            color:white;border:none;border-radius:14px;font-size:1rem;font-weight:700;
            font-family:inherit;cursor:pointer;box-shadow:0 4px 16px rgba(26,107,60,0.35);
            display:flex;align-items:center;justify-content:center;gap:10px;
            transition:all 0.2s;"
            onmouseenter="this.style.transform='translateY(-1px)'"
            onmouseleave="this.style.transform=''">
            💾 Enregistrer toutes les notes
          </button>
        </div>
      </div>

      <!-- Bouton retour -->
      <button onclick="TeacherPortal.renderDashboard()"
        style="width:100%;height:44px;background:white;border:2px solid #e2e8f0;
        color:#64748b;border-radius:12px;font-size:0.9rem;font-weight:600;
        font-family:inherit;cursor:pointer;margin-bottom:24px;">
        ← Retour
      </button>
    `;

    // Focus sur le premier input vide
    setTimeout(() => {
      const firstEmpty = classStudents.find(s => {
        const inp = document.getElementById(`tpGrade_${s.id}`);
        return inp && inp.value === '';
      });
      if (firstEmpty) document.getElementById(`tpGrade_${firstEmpty.id}`)?.focus();
    }, 100);

    // Stocker les données
    window._tpCurrentClass = classId;
    window._tpCurrentSubject = subjectId;
    window._tpCurrentSeq = sequence;
    window._tpCurrentStudents = classStudents;
    window._tpCurrentSubjectObj = subject;
  },

  onGradeBlur(studentId, input) {
    input.style.borderColor = '#e2e8f0';
    const val = input.value;
    if (val === '') {
      input.style.borderColor = '#e2e8f0';
      input.style.background = 'white';
      input.style.color = '#334155';
      document.getElementById(`tpSaved_${studentId}`).textContent = '⬜';
      return;
    }
    const grade = parseFloat(val);
    if (isNaN(grade) || grade < 0 || grade > 20) {
      input.value = '';
      input.style.borderColor = '#e74c3c';
      UIUtils.showToast('Note invalide', 'Entrez une note entre 0 et 20', 'warning', 2000);
      return;
    }
    // Arrondir à 0.25 près
    const rounded = Math.round(grade * 4) / 4;
    input.value = rounded;
    input.style.borderColor = rounded >= 10 ? '#1A6B3C' : '#e74c3c';
    input.style.background = rounded >= 10 ? '#eafaf1' : '#fdedec';
    input.style.color = rounded >= 10 ? '#1A6B3C' : '#e74c3c';
    document.getElementById(`tpSaved_${studentId}`).textContent = '✏️';
    this.updateLiveStats();
  },

  handleKey(event, studentId, idx, total) {
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      // Passer à l'élève suivant
      const students = window._tpCurrentStudents || [];
      const nextIdx = idx + 1;
      if (nextIdx < students.length) {
        const nextInput = document.getElementById(`tpGrade_${students[nextIdx].id}`);
        if (nextInput) { nextInput.focus(); nextInput.select(); }
      }
    }
    if (event.key === 'ArrowUp' && idx > 0) {
      event.preventDefault();
      const students = window._tpCurrentStudents || [];
      const prevInput = document.getElementById(`tpGrade_${students[idx-1].id}`);
      if (prevInput) { prevInput.focus(); prevInput.select(); }
    }
  },

  updateLiveStats() {
    const students = window._tpCurrentStudents || [];
    const fakeGrades = students.map(s => {
      const input = document.getElementById(`tpGrade_${s.id}`);
      const val = input?.value;
      return { studentId: s.id, grade: val !== '' && val !== undefined ? parseFloat(val) : null };
    }).filter(g => g.grade !== null);
    const statsEl = document.getElementById('tpLiveStats');
    if (statsEl) statsEl.innerHTML = this._computeStats(students, fakeGrades);
  },

  _computeStats(students, grades) {
    const values = grades
      .filter(g => g.grade !== null && g.grade !== undefined)
      .map(g => parseFloat(g.grade));
    if (values.length === 0) return `<span>Aucune note saisie</span>`;
    const avg = values.reduce((a,b) => a+b, 0) / values.length;
    const passed = values.filter(v => v >= 10).length;
    return `
      <span style="background:#eafaf1;color:#1A6B3C;padding:3px 8px;border-radius:6px;font-weight:600;">
        Moy: ${avg.toFixed(2)}/20
      </span>
      <span style="background:#d5f5e3;color:#1A6B3C;padding:3px 8px;border-radius:6px;font-weight:600;">
        ✅ ${passed}/${values.length} admis
      </span>
      <span style="background:#f1f5f9;color:#64748b;padding:3px 8px;border-radius:6px;">
        ${values.length}/${students.length} saisis
      </span>
    `;
  },

  async saveAllGrades(classId, subjectId, sequence) {
    const students = window._tpCurrentStudents || [];
    const subject = window._tpCurrentSubjectObj;
    let saved = 0;
    let errors = 0;

    const btn = document.querySelector('#tpGradeArea button[onclick*="saveAllGrades"]');
    if (btn) { btn.textContent = '⏳ Enregistrement...'; btn.disabled = true; }

    try {
      // Recharger les notes existantes
      const existingGrades = await SchoolDB.filter(SchoolDB.STORES.GRADES, g =>
        g.subjectId === subjectId && g.sequence === sequence
      );

      for (const student of students) {
        const input = document.getElementById(`tpGrade_${student.id}`);
        if (!input || input.value === '') continue;
        const gradeVal = parseFloat(input.value);
        if (isNaN(gradeVal) || gradeVal < 0 || gradeVal > 20) { errors++; continue; }

        const gradeData = {
          studentId: student.id, subjectId, classId, sequence,
          grade: gradeVal, coefficient: subject?.coefficient || 1,
          yearId: AppState.activeYearId, subjectName: subject?.name || '',
        };

        const existing = existingGrades.find(g => g.studentId === student.id);
        if (existing) {
          await SchoolDB.put(SchoolDB.STORES.GRADES, { ...existing, ...gradeData });
        } else {
          await SchoolDB.add(SchoolDB.STORES.GRADES, gradeData);
        }

        saved++;
        const savedIcon = document.getElementById(`tpSaved_${student.id}`);
        if (savedIcon) savedIcon.textContent = '✅';
      }

      // Rafraîchir les notes en mémoire
      window._tpGrades = await SchoolDB.getAll(SchoolDB.STORES.GRADES);

      UIUtils.showToast('✅ Succès', `${saved} note(s) enregistrée(s)`, 'success');

    } catch (e) {
      console.error('Erreur sauvegarde:', e);
      UIUtils.showToast('Erreur', 'Impossible de sauvegarder', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '💾 Enregistrer toutes les notes';
      }
    }
  },

  /**
   * Initialise le portail enseignant
   */
  async init() {
    // Initialiser la DB
    await SchoolDB.init();
    await SeedData.initialize();

    // Vérifier session existante
    if (this.checkSession()) {
      const teacher = await SchoolDB.get(SchoolDB.STORES.TEACHERS, this.currentSession.teacherId);
      if (teacher) {
        this.currentTeacher = teacher;
        await this.renderDashboard();
        return;
      }
    }
    this.renderLoginPage();
  },
};

window.TeacherPortal = TeacherPortal;
