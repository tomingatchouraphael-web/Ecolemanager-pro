/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Module Rapports & Bulletins PDF
 * Génération des bulletins, rapports scolaires, exports
 * Version 1.0.0
 * ============================================================
 */
'use strict';

// ============================================================
// MODULE BULLETINS
// ============================================================
const BulletinModule = {
  allAppreciations: [],

  async generate(studentId, sequenceOrTrimester = null, type = 'annual') {
    UIUtils.setLoading(true, 'Génération du bulletin...');
    try {
      const [student, grades, classes, subjects, school, appreciations, attendance] = await Promise.all([
        SchoolDB.get(SchoolDB.STORES.STUDENTS, studentId),
        SchoolDB.getByIndex(SchoolDB.STORES.GRADES, 'studentId', studentId),
        SchoolDB.getAll(SchoolDB.STORES.CLASSES),
        SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
        SchoolDB.get(SchoolDB.STORES.SCHOOL, 1),
        SchoolDB.getAll(SchoolDB.STORES.APPRECIATIONS),
        SchoolDB.getByIndex(SchoolDB.STORES.ATTENDANCE, 'studentId', studentId),
      ]);

      if (!student) { UIUtils.showToast('Erreur', 'Élève introuvable', 'error'); return; }

      this.allAppreciations = appreciations;
      const cls = classes.find(c => c.id === student.classId);
      const classSubjects = subjects.filter(s => s.classId === student.classId);
      const absences = attendance.filter(a => a.status === 'absent').length;

      // Choisir quoi afficher: séquence, trimestre, ou annuel
      const bulletinData = this._prepareBulletinData(student, grades, classSubjects, appreciations);

      // Afficher le modal de sélection
      await this.showBulletinModal(student, cls, school, bulletinData, classSubjects, absences);

    } catch (error) {
      console.error('Erreur génération bulletin:', error);
      UIUtils.showToast('Erreur', 'Impossible de générer le bulletin', 'error');
    } finally {
      UIUtils.setLoading(false);
    }
  },

  _prepareBulletinData(student, grades, subjects, appreciations) {
    const data = {
      sequences: {},
      trimesters: {},
      annual: null,
    };

    // Données par séquence
    AppConfig.SEQUENCES.forEach(seq => {
      const seqGrades = grades.filter(g => g.sequence === seq);
      const subjectGrades = subjects.map(subj => {
        const g = seqGrades.find(gr => gr.subjectId === subj.id);
        return {
          subject: subj,
          grade: g?.grade ?? null,
          coefficient: subj.coefficient || 1,
        };
      });
      const avg = AcademicUtils.calculateSequenceAverage(
        subjectGrades.filter(sg => sg.grade !== null).map(sg => ({ note: sg.grade, coefficient: sg.coefficient }))
      );
      data.sequences[seq] = { grades: subjectGrades, average: avg };
    });

    // Données par trimestre
    [1, 2, 3].forEach(t => {
      const seqs = AppConfig.TRIMESTERS[t].sequences;
      const avg1 = data.sequences[seqs[0]]?.average;
      const avg2 = data.sequences[seqs[1]]?.average;
      data.trimesters[t] = {
        average: AcademicUtils.calculateTrimesterAverage(avg1, avg2),
        seq1: avg1, seq2: avg2,
      };
    });

    // Moyenne annuelle
    data.annual = AcademicUtils.calculateAnnualAverage(
      data.trimesters[1].average,
      data.trimesters[2].average,
      data.trimesters[3].average
    );

    return data;
  },

  async showBulletinModal(student, cls, school, bulletinData, subjects, absences) {
    // Sélecteur de période
    UIUtils.createModal({
      id: 'bulletinSelectModal',
      title: `Bulletin de ${student.firstName} ${student.lastName}`,
      size: 'modal-sm',
      body: `
        <div class="form-group">
          <label class="form-label">Type de bulletin</label>
          <select id="bulletinType" class="form-control">
            ${AppConfig.SEQUENCES.map(s => `<option value="seq_${s}">Séquence ${s} (Trimestre ${AcademicUtils.getTrimestrFromSequence(s)})</option>`).join('')}
            <option value="t1">1er Trimestre</option>
            <option value="t2">2ème Trimestre</option>
            <option value="t3">3ème Trimestre</option>
            <option value="annual" selected>Annuel (Résultat final)</option>
          </select>
        </div>
        <div style="background:var(--primary-50);border-radius:8px;padding:12px;font-size:0.875rem;margin-top:8px;">
          <div style="font-weight:600;margin-bottom:4px;">📊 Résumé des moyennes</div>
          ${[1,2,3].map(t => `<div>Trimestre ${t}: <strong>${bulletinData.trimesters[t].average !== null ? bulletinData.trimesters[t].average.toFixed(2) + '/20' : 'En cours'}</strong></div>`).join('')}
          <div style="margin-top:4px;border-top:1px solid var(--primary-200);padding-top:4px;">
            Annuelle: <strong style="color:${bulletinData.annual >= 10 ? 'var(--success)' : bulletinData.annual !== null ? 'var(--danger)' : ''};">
              ${bulletinData.annual !== null ? bulletinData.annual.toFixed(2) + '/20' : 'En cours'}
            </strong>
          </div>
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('bulletinSelectModal')">Annuler</button>
        <button class="btn btn-primary" onclick="BulletinModule.generatePDF(${student.id}, document.getElementById('bulletinType').value)">
          📄 Générer PDF
        </button>
      `,
    });

    window._bulletinData = { student, cls, school, bulletinData, subjects, absences };
  },

  async generatePDF(studentId, bulletinType) {
    const ctx = window._bulletinData;
    if (!ctx) return;

    UIUtils.closeModal('bulletinSelectModal');
    UIUtils.setLoading(true, 'Génération du PDF...');

    try {
      // Vérifier si jsPDF est disponible
      if (typeof window.jspdf === 'undefined' && typeof window.jsPDF === 'undefined') {
        // Fallback: afficher le bulletin HTML avec option impression
        this._showPrintableBulletin(ctx, bulletinType);
        return;
      }

      const { jsPDF } = window.jspdf || window;
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      await this._buildPDFBulletin(doc, ctx, bulletinType);

      const filename = `bulletin_${ctx.student.lastName}_${ctx.student.firstName}_${bulletinType}.pdf`.replace(/\s+/g, '_');
      doc.save(filename);
      UIUtils.showToast('Succès', 'Bulletin téléchargé!', 'success');

    } catch (error) {
      console.error('Erreur PDF:', error);
      // Fallback HTML
      this._showPrintableBulletin(ctx, bulletinType);
    } finally {
      UIUtils.setLoading(false);
    }
  },

  _showPrintableBulletin(ctx, bulletinType) {
    const { student, cls, school, bulletinData, subjects, absences } = ctx;
    let periodLabel = '';
    let gradesData = [];
    let avgLabel = '';
    let average = null;

    if (bulletinType.startsWith('seq_')) {
      const seq = parseInt(bulletinType.replace('seq_', ''));
      periodLabel = `Séquence ${seq} — Trimestre ${AcademicUtils.getTrimestrFromSequence(seq)}`;
      gradesData = bulletinData.sequences[seq]?.grades || [];
      average = bulletinData.sequences[seq]?.average;
      avgLabel = `Moyenne Séquence ${seq}`;
    } else if (bulletinType.startsWith('t')) {
      const t = parseInt(bulletinType.replace('t', ''));
      periodLabel = `${AppConfig.TRIMESTERS[t].label}`;
      // Pour un bulletin trimestriel, combiner les séquences
      const seqs = AppConfig.TRIMESTERS[t].sequences;
      const subjectMap = {};
      subjects.forEach(subj => {
        const grades = seqs.map(seq => bulletinData.sequences[seq]?.grades.find(g => g.subject.id === subj.id));
        subjectMap[subj.id] = {
          subject: subj,
          grade1: grades[0]?.grade ?? null,
          grade2: grades[1]?.grade ?? null,
          average: AcademicUtils.calculateSequenceAverage(
            grades.filter(g => g?.grade !== null).map(g => ({ note: g.grade, coefficient: subj.coefficient }))
          ),
        };
      });
      gradesData = Object.values(subjectMap);
      average = bulletinData.trimesters[t]?.average;
      avgLabel = `Moyenne Trimestre`;
    } else {
      periodLabel = 'Résultat Annuel';
      gradesData = subjects.map(subj => ({
        subject: subj,
        t1: bulletinData.sequences[1]?.grades.find(g => g.subject.id === subj.id)?.grade,
        t2: bulletinData.sequences[3]?.grades.find(g => g.subject.id === subj.id)?.grade,
        t3: bulletinData.sequences[5]?.grades.find(g => g.subject.id === subj.id)?.grade,
      }));
      average = bulletinData.annual;
      avgLabel = 'Moyenne Annuelle';
    }

    const appr = average !== null ? AcademicUtils.getAppreciation(average, this.allAppreciations) : null;
    const admitted = average !== null && average >= 10;

    const bulletinHTML = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <title>Bulletin - ${student.lastName} ${student.firstName}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11px; color: #1a1a2e; background: white; }
          .bulletin { max-width: 800px; margin: 0 auto; padding: 20px; }
          .header { display: flex; align-items: center; padding: 16px; border: 3px solid #1B4F72; border-radius: 8px; margin-bottom: 14px; gap: 16px; }
          .school-info { flex: 1; text-align: center; }
          .school-name { font-size: 17px; font-weight: 800; color: #1B4F72; text-transform: uppercase; }
          .school-sub { font-size: 10px; color: #666; margin-top: 2px; }
          .period-badge { background: #1B4F72; color: white; padding: 6px 14px; border-radius: 20px; font-size: 11px; font-weight: 700; }
          .student-info { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; padding: 10px; background: #f8fafc; border-radius: 6px; margin-bottom: 12px; border: 1px solid #e2e8f0; }
          .info-item label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; display: block; }
          .info-item span { font-size: 11px; font-weight: 600; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
          th { background: #1B4F72; color: white; padding: 7px 8px; text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; }
          td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; font-size: 11px; }
          tr:nth-child(even) td { background: #f8fafc; }
          .grade { font-weight: 700; text-align: center; padding: 2px 8px; border-radius: 4px; }
          .grade-good { background: #d5f5e3; color: #1e8449; }
          .grade-avg { background: #d6eaf8; color: #1b4f72; }
          .grade-bad { background: #fdedec; color: #c0392b; }
          .summary { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; padding: 12px; background: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 12px; }
          .summary-item { text-align: center; }
          .summary-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; }
          .summary-value { font-size: 18px; font-weight: 800; margin-top: 2px; }
          .decision { text-align: center; padding: 10px; border-radius: 6px; font-weight: 700; font-size: 13px; margin-bottom: 12px; }
          .admitted { background: #d5f5e3; color: #1e8449; border: 2px solid #1e8449; }
          .refused { background: #fdedec; color: #c0392b; border: 2px solid #c0392b; }
          .signatures { display: flex; justify-content: space-around; margin-top: 20px; padding-top: 14px; border-top: 2px solid #1B4F72; }
          .sig { text-align: center; }
          .sig-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 30px; }
          .sig-line { border-top: 1px solid #666; padding-top: 4px; font-size: 10px; color: #666; }
          @media print { body { font-size: 10px; } .bulletin { padding: 10px; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="bulletin" id="bulletinContent">
          <!-- En-tête -->
          <div class="header">
            <div style="width:70px;height:70px;background:#1B4F72;border-radius:8px;display:flex;align-items:center;justify-content:center;color:white;font-size:24px;flex-shrink:0;">
              🏫
            </div>
            <div class="school-info">
              <div class="school-name">${UIUtils.escapeHtml(school?.name || 'Établissement Scolaire')}</div>
              <div class="school-sub">${UIUtils.escapeHtml(school?.address || '')} • ${UIUtils.escapeHtml(school?.phone || '')}</div>
              <div style="margin-top:6px;"><span class="period-badge">${periodLabel}</span></div>
            </div>
            <div style="width:70px;height:70px;border-radius:8px;overflow:hidden;border:2px solid #e2e8f0;flex-shrink:0;">
              ${student.photo ? `<img src="${student.photo}" style="width:100%;height:100%;object-fit:cover;">` : '<div style="width:100%;height:100%;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:28px;">👤</div>'}
            </div>
          </div>

          <!-- Infos élève -->
          <div class="student-info">
            <div class="info-item"><label>Nom & Prénom</label><span>${UIUtils.escapeHtml(student.lastName)} ${UIUtils.escapeHtml(student.firstName)}</span></div>
            <div class="info-item"><label>Matricule</label><span>${UIUtils.escapeHtml(student.matricule || '—')}</span></div>
            <div class="info-item"><label>Classe</label><span>${UIUtils.escapeHtml(cls?.name || '—')}</span></div>
            <div class="info-item"><label>Année scolaire</label><span>${UIUtils.escapeHtml(AppState.activeYear?.year || '—')}</span></div>
          </div>

          <!-- Tableau des notes -->
          <table>
            <thead>
              <tr>
                <th>Matière</th>
                <th style="text-align:center;">Coeff.</th>
                ${bulletinType.startsWith('seq_') ? `<th style="text-align:center;">Note /20</th>` : bulletinType.startsWith('t') ? `<th style="text-align:center;">Séq. ${AppConfig.TRIMESTERS[parseInt(bulletinType.replace('t',''))].sequences[0]}</th><th style="text-align:center;">Séq. ${AppConfig.TRIMESTERS[parseInt(bulletinType.replace('t',''))].sequences[1]}</th><th style="text-align:center;">Moy. Trim.</th>` : `<th style="text-align:center;">T1</th><th style="text-align:center;">T2</th><th style="text-align:center;">T3</th><th style="text-align:center;">Moy. Ann.</th>`}
                <th>Appréciation</th>
              </tr>
            </thead>
            <tbody>
              ${bulletinType.startsWith('seq_') ? gradesData.map(item => {
                const g = item.grade;
                const gradeAppr = g !== null ? AcademicUtils.getAppreciation(g, this.allAppreciations) : null;
                const cls2 = g === null ? '' : g >= 14 ? 'grade-good' : g >= 10 ? 'grade-avg' : 'grade-bad';
                return `<tr>
                  <td style="font-weight:500;">${UIUtils.escapeHtml(item.subject.name)}</td>
                  <td style="text-align:center;font-weight:700;">×${item.subject.coefficient}</td>
                  <td style="text-align:center;"><span class="grade ${cls2}">${g !== null ? g.toFixed(2) : '—'}</span></td>
                  <td>${gradeAppr ? `<span style="color:${gradeAppr.color};">${gradeAppr.emoji} ${gradeAppr.label}</span>` : '—'}</td>
                </tr>`;
              }).join('') : bulletinType.startsWith('t') ? gradesData.map(item => {
                const avg = item.average;
                const cls2 = avg === null ? '' : avg >= 14 ? 'grade-good' : avg >= 10 ? 'grade-avg' : 'grade-bad';
                const gradeAppr = avg !== null ? AcademicUtils.getAppreciation(avg, this.allAppreciations) : null;
                return `<tr>
                  <td style="font-weight:500;">${UIUtils.escapeHtml(item.subject.name)}</td>
                  <td style="text-align:center;">×${item.subject.coefficient}</td>
                  <td style="text-align:center;">${item.grade1 !== null && item.grade1 !== undefined ? item.grade1.toFixed(2) : '—'}</td>
                  <td style="text-align:center;">${item.grade2 !== null && item.grade2 !== undefined ? item.grade2.toFixed(2) : '—'}</td>
                  <td style="text-align:center;"><span class="grade ${cls2}">${avg !== null ? avg.toFixed(2) : '—'}</span></td>
                  <td>${gradeAppr ? `<span style="color:${gradeAppr.color};">${gradeAppr.emoji} ${gradeAppr.label}</span>` : '—'}</td>
                </tr>`;
              }).join('') : gradesData.map(item => {
                const t1g = bulletinData.sequences[1]?.grades.find(g => g.subject.id === item.subject.id)?.grade;
                const t2g = bulletinData.sequences[3]?.grades.find(g => g.subject.id === item.subject.id)?.grade;
                const t3g = bulletinData.sequences[5]?.grades.find(g => g.subject.id === item.subject.id)?.grade;
                const vals = [t1g, t2g, t3g].filter(v => v !== null && v !== undefined);
                const ann = vals.length > 0 ? vals.reduce((a,b) => a+b, 0) / vals.length : null;
                const cls2 = ann === null ? '' : ann >= 14 ? 'grade-good' : ann >= 10 ? 'grade-avg' : 'grade-bad';
                const gradeAppr = ann !== null ? AcademicUtils.getAppreciation(ann, this.allAppreciations) : null;
                return `<tr>
                  <td style="font-weight:500;">${UIUtils.escapeHtml(item.subject.name)}</td>
                  <td style="text-align:center;">×${item.subject.coefficient}</td>
                  <td style="text-align:center;">${t1g !== null && t1g !== undefined ? t1g.toFixed(2) : '—'}</td>
                  <td style="text-align:center;">${t2g !== null && t2g !== undefined ? t2g.toFixed(2) : '—'}</td>
                  <td style="text-align:center;">${t3g !== null && t3g !== undefined ? t3g.toFixed(2) : '—'}</td>
                  <td style="text-align:center;"><span class="grade ${cls2}">${ann !== null ? ann.toFixed(2) : '—'}</span></td>
                  <td>${gradeAppr ? `<span style="color:${gradeAppr.color};">${gradeAppr.emoji} ${gradeAppr.label}</span>` : '—'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>

          <!-- Résumé -->
          <div class="summary">
            <div class="summary-item">
              <div class="summary-label">${avgLabel}</div>
              <div class="summary-value" style="color:${average >= 10 ? '#1e8449' : average !== null ? '#c0392b' : '#94a3b8'};">
                ${average !== null ? average.toFixed(2) + '/20' : 'N/A'}
              </div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Absences</div>
              <div class="summary-value" style="color:${absences >= 5 ? '#c0392b' : '#1e8449'};">${absences}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Appréciation</div>
              <div style="font-size:12px;font-weight:700;margin-top:4px;color:${appr?.color || '#64748b'};">
                ${appr ? `${appr.emoji} ${appr.label}` : '—'}
              </div>
            </div>
          </div>

          ${average !== null ? `
            <div class="decision ${admitted ? 'admitted' : 'refused'}">
              ${admitted ? '✅ ADMIS(E) — Passage en classe supérieure autorisé' : '❌ NON ADMIS(E) — Redoublement recommandé'}
            </div>
          ` : ''}

          <!-- Signatures -->
          <div class="signatures">
            <div class="sig">
              <div class="sig-label">Le Directeur</div>
              <div class="sig-line">${UIUtils.escapeHtml(school?.director || 'Le Directeur')}</div>
            </div>
            <div class="sig">
              <div class="sig-label">Le Professeur Principal</div>
              <div class="sig-line">Signature</div>
            </div>
            <div class="sig">
              <div class="sig-label">Parent/Tuteur</div>
              <div class="sig-line">Signature & Date</div>
            </div>
          </div>
        </div>

        <!-- Boutons impression (no print) -->
        <div class="no-print" style="text-align:center;padding:20px;background:#f8fafc;border-top:1px solid #e2e8f0;">
          <button onclick="window.print()" style="padding:10px 24px;background:#1B4F72;color:white;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;margin-right:12px;">
            🖨️ Imprimer / Enregistrer PDF
          </button>
          <button onclick="window.close()" style="padding:10px 24px;background:#f1f5f9;color:#334155;border:1px solid #e2e8f0;border-radius:8px;font-size:14px;cursor:pointer;">
            Fermer
          </button>
        </div>
      </body>
      </html>
    `;

    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      win.document.write(bulletinHTML);
      win.document.close();
    } else {
      UIUtils.showToast('Info', 'Activez les popups pour afficher le bulletin', 'info');
    }
    UIUtils.setLoading(false);
  },
};

// ============================================================
// MODULE RAPPORTS
// ============================================================
const ReportsModule = {
  title: 'Rapports',

  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">Rapports Scolaires</h1>
            <p class="page-subtitle">Génération et export des rapports</p>
          </div>
        </div>

        <div class="grid grid-3" style="margin-bottom:24px;">
          <!-- Rapports élèves -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">👨‍🎓 Rapports Élèves</h3>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:10px;">
              <button class="btn btn-outline w-full" onclick="ReportsModule.generateReport('students_all')">
                📋 Liste complète des élèves
              </button>
              <button class="btn btn-outline w-full" onclick="ReportsModule.generateReport('students_by_class')">
                🏫 Élèves par classe
              </button>
              <button class="btn btn-outline w-full" onclick="ReportsModule.generateReport('students_insolvents')">
                💸 Élèves insolvables
              </button>
              <button class="btn btn-outline w-full" onclick="ReportsModule.generateReport('students_difficulty')">
                ⚠️ Élèves en difficulté
              </button>
            </div>
          </div>

          <!-- Rapports académiques -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">📊 Rapports Académiques</h3>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:10px;">
              <div class="form-group" style="margin-bottom:4px;">
                <select id="reportClassSelect" class="form-control">
                  <option value="">Sélectionner une classe</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom:4px;">
                <select id="reportSeqSelect" class="form-control">
                  ${AppConfig.SEQUENCES.map(s => `<option value="${s}">Séquence ${s}</option>`).join('')}
                  <option value="t1">Trimestre 1</option>
                  <option value="t2">Trimestre 2</option>
                  <option value="t3">Trimestre 3</option>
                  <option value="annual">Résultats annuels</option>
                </select>
              </div>
              <button class="btn btn-secondary w-full" onclick="ReportsModule.generateReport('class_results')">
                📈 Résultats de la classe
              </button>
              <button class="btn btn-secondary w-full" onclick="ReportsModule.generateReport('class_ranking')">
                🏆 Classement classe
              </button>
            </div>
          </div>

          <!-- Rapports enseignants -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">👨‍🏫 Rapports Enseignants</h3>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:10px;">
              <button class="btn btn-outline w-full" onclick="ReportsModule.generateReport('teachers_all')">
                📋 Liste des enseignants
              </button>
              <button class="btn btn-outline w-full" onclick="ReportsModule.generateReport('teachers_by_subject')">
                📚 Enseignants par matière
              </button>
              <button class="btn btn-outline w-full" onclick="ReportsModule.generateReport('payments_summary')">
                💰 Résumé des paiements
              </button>
              <button class="btn btn-outline w-full" onclick="ReportsModule.generateReport('attendance_summary')">
                📅 Résumé des absences
              </button>
            </div>
          </div>
        </div>

        <!-- Aperçu rapport -->
        <div id="reportPreview" style="display:none;">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title" id="reportTitle">Aperçu du rapport</h3>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-ghost btn-sm" onclick="ReportsModule.printReport()">🖨️ Imprimer</button>
                <button class="btn btn-primary btn-sm" onclick="ReportsModule.exportReportCSV()">📥 CSV</button>
                <button class="btn btn-ghost btn-sm" onclick="document.getElementById('reportPreview').style.display='none'">✕</button>
              </div>
            </div>
            <div class="card-body" style="padding:0;" id="reportContent"></div>
          </div>
        </div>
      </div>
    `;

    // Charger les classes pour le sélecteur
    const classes = await SchoolDB.getAll(SchoolDB.STORES.CLASSES);
    const select = document.getElementById('reportClassSelect');
    if (select) {
      classes.forEach(cls => {
        const opt = document.createElement('option');
        opt.value = cls.id;
        opt.textContent = cls.name;
        select.appendChild(opt);
      });
    }
  },

  async generateReport(type) {
    UIUtils.setLoading(true, 'Génération du rapport...');
    try {
      const [students, teachers, classes, subjects, grades, payments, attendance] = await Promise.all([
        SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
        SchoolDB.getAll(SchoolDB.STORES.TEACHERS),
        SchoolDB.getAll(SchoolDB.STORES.CLASSES),
        SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
        SchoolDB.getAll(SchoolDB.STORES.GRADES),
        SchoolDB.getAll(SchoolDB.STORES.PAYMENTS),
        SchoolDB.getAll(SchoolDB.STORES.ATTENDANCE),
      ]);

      let title = '';
      let content = '';
      let csvData = null;

      switch (type) {
        case 'students_all':
          title = `Liste complète des élèves (${students.length})`;
          csvData = students.map(s => ({
            'Matricule': s.matricule, 'Nom': s.lastName, 'Prénom': s.firstName,
            'Classe': classes.find(c => c.id === s.classId)?.name || '',
            'Genre': AppConfig.GENDERS[s.gender] || '', 'Statut': AppConfig.STUDENT_STATUS[s.status || 'active']?.label || '',
          }));
          content = this._renderStudentListReport(students, classes);
          break;

        case 'students_insolvents': {
          const insolvents = students.filter(s => {
            if (s.status === 'inactive') return false;
            const paid = payments.filter(p => p.studentId === s.id && p.status === 'paid').reduce((sum, p) => sum + (p.amount || 0), 0);
            return paid === 0;
          });
          title = `Élèves insolvables (${insolvents.length})`;
          csvData = insolvents.map(s => ({ 'Matricule': s.matricule, 'Nom': s.lastName, 'Prénom': s.firstName, 'Classe': classes.find(c => c.id === s.classId)?.name || '', 'Téléphone Parent': s.parentPhone }));
          content = this._renderStudentListReport(insolvents, classes);
          break;
        }

        case 'students_difficulty': {
          const appreciations = await SchoolDB.getAll(SchoolDB.STORES.APPRECIATIONS);
          const absenceCount = {};
          attendance.filter(a => a.status === 'absent').forEach(a => { absenceCount[a.studentId] = (absenceCount[a.studentId] || 0) + 1; });
          const difficult = students.filter(s => {
            if (s.status === 'inactive') return false;
            const sg = grades.filter(g => g.studentId === s.id);
            const seqAvgs = {};
            AppConfig.SEQUENCES.forEach(seq => {
              const sg2 = sg.filter(g => g.sequence === seq);
              if (sg2.length > 0) seqAvgs[seq] = AcademicUtils.calculateSequenceAverage(sg2.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 })));
            });
            const annual = AcademicUtils.calculateAnnualAverage(
              AcademicUtils.calculateTrimesterAverage(seqAvgs[1], seqAvgs[2]),
              AcademicUtils.calculateTrimesterAverage(seqAvgs[3], seqAvgs[4]),
              AcademicUtils.calculateTrimesterAverage(seqAvgs[5], seqAvgs[6])
            );
            return AcademicUtils.isStudentInDifficulty(annual, absenceCount[s.id] || 0);
          });
          title = `Élèves en difficulté (${difficult.length})`;
          content = this._renderStudentListReport(difficult, classes);
          break;
        }

        case 'teachers_all':
          title = `Liste des enseignants (${teachers.length})`;
          csvData = teachers.map(t => ({ 'Nom': t.lastName, 'Prénom': t.firstName, 'Spécialité': t.speciality, 'Téléphone': t.phone, 'Email': t.email }));
          content = this._renderTeacherListReport(teachers);
          break;

        case 'payments_summary': {
          const paid = payments.filter(p => p.status === 'paid');
          const total = paid.reduce((s, p) => s + (p.amount || 0), 0);
          title = `Résumé des paiements`;
          content = `
            <div style="padding:16px;">
              <div class="grid grid-3" style="gap:12px;margin-bottom:16px;">
                <div style="text-align:center;padding:16px;background:var(--success-bg);border-radius:10px;">
                  <div style="font-size:1.4rem;font-weight:700;color:var(--success);">${UIUtils.formatMoney(total)}</div>
                  <div style="font-size:0.75rem;color:var(--text-secondary);">Total encaissé</div>
                </div>
                <div style="text-align:center;padding:16px;background:var(--primary-50);border-radius:10px;">
                  <div style="font-size:1.4rem;font-weight:700;color:var(--primary);">${paid.length}</div>
                  <div style="font-size:0.75rem;color:var(--text-secondary);">Paiements reçus</div>
                </div>
                <div style="text-align:center;padding:16px;background:var(--danger-bg);border-radius:10px;">
                  <div style="font-size:1.4rem;font-weight:700;color:var(--danger);">${payments.filter(p => p.status === 'unpaid').length}</div>
                  <div style="font-size:0.75rem;color:var(--text-secondary);">Non payés</div>
                </div>
              </div>
              ${this._renderPaymentReport(payments, students, classes)}
            </div>
          `;
          break;
        }

        case 'class_results': {
          const classId = parseInt(document.getElementById('reportClassSelect')?.value) || null;
          const seq = document.getElementById('reportSeqSelect')?.value || '1';
          if (!classId) { UIUtils.showToast('', 'Sélectionnez une classe', 'warning'); UIUtils.setLoading(false); return; }
          const cls = classes.find(c => c.id === classId);
          title = `Résultats ${cls?.name} — ${seq.startsWith('t') ? `Trimestre ${seq.replace('t', '')}` : seq === 'annual' ? 'Annuel' : `Séquence ${seq}`}`;
          content = await this._renderClassResultsReport(classId, seq, students, grades, classes, subjects);
          break;
        }

        default:
          title = 'Rapport';
          content = '<div class="empty-state"><div class="empty-state-title">Rapport en construction</div></div>';
      }

      // Afficher le rapport
      const preview = document.getElementById('reportPreview');
      const titleEl = document.getElementById('reportTitle');
      const contentEl = document.getElementById('reportContent');
      if (preview) preview.style.display = 'block';
      if (titleEl) titleEl.textContent = title;
      if (contentEl) contentEl.innerHTML = content;
      window._currentReportCSV = csvData;
      window._currentReportTitle = title;

      preview?.scrollIntoView({ behavior: 'smooth' });

    } catch (e) {
      console.error('Erreur rapport:', e);
      UIUtils.showToast('Erreur', 'Impossible de générer le rapport', 'error');
    } finally {
      UIUtils.setLoading(false);
    }
  },

  _renderStudentListReport(students, classes) {
    return `
      <table class="table">
        <thead><tr><th>#</th><th>Matricule</th><th>Nom</th><th>Prénom</th><th>Classe</th><th>Genre</th><th>Statut</th></tr></thead>
        <tbody>
          ${students.map((s, i) => {
            const cls = classes.find(c => c.id === s.classId);
            return `<tr>
              <td>${i+1}</td>
              <td><code style="font-size:0.8rem;">${UIUtils.escapeHtml(s.matricule || '—')}</code></td>
              <td style="font-weight:600;">${UIUtils.escapeHtml(s.lastName)}</td>
              <td>${UIUtils.escapeHtml(s.firstName)}</td>
              <td>${cls ? `<span class="badge badge-info">${UIUtils.escapeHtml(cls.name)}</span>` : '—'}</td>
              <td>${s.gender === 'M' ? '♂' : s.gender === 'F' ? '♀' : '—'}</td>
              <td>${UIUtils.badge(AppConfig.STUDENT_STATUS[s.status || 'active']?.label || 'Actif', AppConfig.STUDENT_STATUS[s.status || 'active']?.badge || 'badge-success')}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  _renderTeacherListReport(teachers) {
    return `
      <table class="table">
        <thead><tr><th>#</th><th>Nom</th><th>Prénom</th><th>Spécialité</th><th>Téléphone</th><th>Email</th></tr></thead>
        <tbody>
          ${teachers.map((t, i) => `
            <tr>
              <td>${i+1}</td>
              <td style="font-weight:600;">${UIUtils.escapeHtml(t.lastName)}</td>
              <td>${UIUtils.escapeHtml(t.firstName)}</td>
              <td>${UIUtils.escapeHtml(t.speciality || '—')}</td>
              <td>${UIUtils.escapeHtml(t.phone || '—')}</td>
              <td>${UIUtils.escapeHtml(t.email || '—')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  },

  _renderPaymentReport(payments, students, classes) {
    const recent = payments.slice(0, 20);
    return `
      <table class="table">
        <thead><tr><th>Élève</th><th>Classe</th><th>Montant</th><th>Mode</th><th>Date</th><th>Statut</th></tr></thead>
        <tbody>
          ${recent.map(p => {
            const s = students.find(st => st.id === p.studentId);
            const cls = s ? classes.find(c => c.id === s.classId) : null;
            return `<tr>
              <td>${s ? `${UIUtils.escapeHtml(s.lastName)} ${UIUtils.escapeHtml(s.firstName)}` : '?'}</td>
              <td>${cls ? UIUtils.escapeHtml(cls.name) : '—'}</td>
              <td style="font-weight:700;color:var(--success);">${UIUtils.formatMoney(p.amount)}</td>
              <td>${AppConfig.PAYMENT_MODES[p.mode] || p.mode || '—'}</td>
              <td>${UIUtils.formatDate(p.date)}</td>
              <td>${UIUtils.badge(AppConfig.PAYMENT_STATUS[p.status]?.label || p.status, AppConfig.PAYMENT_STATUS[p.status]?.badge || 'badge-gray')}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  async _renderClassResultsReport(classId, period, students, grades, classes, subjects) {
    const cls = classes.find(c => c.id === classId);
    const classStudents = students.filter(s => s.classId === classId && (s.status === 'active' || !s.status));
    const appreciations = await SchoolDB.getAll(SchoolDB.STORES.APPRECIATIONS);

    const results = classStudents.map(student => {
      const sg = grades.filter(g => g.studentId === student.id);
      const seqAvgs = {};
      AppConfig.SEQUENCES.forEach(seq => {
        const seqGrades = sg.filter(g => g.sequence === seq);
        if (seqGrades.length > 0) seqAvgs[seq] = AcademicUtils.calculateSequenceAverage(seqGrades.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 })));
      });

      let displayAvg = null;
      if (!isNaN(parseInt(period))) {
        displayAvg = seqAvgs[parseInt(period)];
      } else if (period.startsWith('t')) {
        const t = parseInt(period.replace('t', ''));
        const seqs = AppConfig.TRIMESTERS[t].sequences;
        displayAvg = AcademicUtils.calculateTrimesterAverage(seqAvgs[seqs[0]], seqAvgs[seqs[1]]);
      } else {
        displayAvg = AcademicUtils.calculateAnnualAverage(
          AcademicUtils.calculateTrimesterAverage(seqAvgs[1], seqAvgs[2]),
          AcademicUtils.calculateTrimesterAverage(seqAvgs[3], seqAvgs[4]),
          AcademicUtils.calculateTrimesterAverage(seqAvgs[5], seqAvgs[6])
        );
      }
      return { student, avg: displayAvg };
    }).sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));

    return `
      <table class="table">
        <thead><tr><th>Rang</th><th>Élève</th><th>Moyenne</th><th>Mention</th><th>Décision</th></tr></thead>
        <tbody>
          ${results.map((item, i) => {
            const appr = item.avg !== null ? AcademicUtils.getAppreciation(item.avg, appreciations) : null;
            return `<tr style="${item.avg !== null && item.avg < 10 ? 'background:var(--danger-bg);' : ''}">
              <td style="font-weight:700;">${i+1}${i===0?' 🥇':i===1?' 🥈':i===2?' 🥉':''}</td>
              <td style="font-weight:600;">${UIUtils.escapeHtml(item.student.lastName)} ${UIUtils.escapeHtml(item.student.firstName)}</td>
              <td>${item.avg !== null ? UIUtils.formatGrade(item.avg) : '<span class="text-muted">—</span>'}</td>
              <td>${appr ? `<span style="color:${appr.color};font-size:0.8rem;">${appr.emoji} ${appr.label}</span>` : '—'}</td>
              <td>${item.avg !== null ? UIUtils.badge(item.avg >= 10 ? 'Admis' : 'Non admis', item.avg >= 10 ? 'badge-success' : 'badge-danger') : '—'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  printReport() { window.print(); },

  exportReportCSV() {
    if (window._currentReportCSV) {
      UIUtils.downloadCSV(window._currentReportCSV, `rapport_${new Date().toISOString().split('T')[0]}.csv`);
    } else {
      UIUtils.showToast('Info', 'Export CSV non disponible pour ce rapport', 'info');
    }
  },
};

// ============================================================
// MODULE PARAMÈTRES (Appréciations, École, Années)
// ============================================================
const SettingsModule = {
  title: 'Paramètres',

  async render(container) {
    const [school, appreciations, years] = await Promise.all([
      SchoolDB.get(SchoolDB.STORES.SCHOOL, 1),
      SchoolDB.getAll(SchoolDB.STORES.APPRECIATIONS),
      SchoolDB.getAll(SchoolDB.STORES.ACADEMIC_YEARS),
    ]);

    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <h1 class="page-title">Paramètres</h1>
        </div>

        <div class="grid grid-2" style="gap:24px;">
          <!-- Infos école -->
          <div class="card">
            <div class="card-header"><h3 class="card-title">🏫 Informations de l'école</h3></div>
            <div class="card-body">
              <form id="schoolForm" onsubmit="event.preventDefault()">
                ${[
                  { id: 'schoolName', label: 'Nom de l\'école', value: school?.name || '' },
                  { id: 'schoolShortName', label: 'Abréviation', value: school?.shortName || '' },
                  { id: 'schoolAddress', label: 'Adresse', value: school?.address || '' },
                  { id: 'schoolPhone', label: 'Téléphone', value: school?.phone || '' },
                  { id: 'schoolEmail', label: 'Email', value: school?.email || '' },
                  { id: 'schoolDirector', label: 'Directeur', value: school?.director || '' },
                  { id: 'schoolMotto', label: 'Devise', value: school?.motto || '' },
                  { id: 'schoolFee', label: 'Frais de scolarité (FCFA)', value: school?.schoolFee || '' },
                ].map(f => `
                  <!-- Logo école -->
          <div class="form-group" style="margin-bottom:16px;">
            <label class="form-label">Logo de l'école</label>
            <div style="display:flex;align-items:center;gap:16px;">
              <div id="logoPreview" style="width:80px;height:80px;border-radius:12px;
                border:2px dashed var(--border-color);background:var(--gray-50);
                display:flex;align-items:center;justify-content:center;
                font-size:2rem;overflow:hidden;flex-shrink:0;">
                ${school?.logo ? `<img src="${school.logo}" style="width:100%;height:100%;object-fit:contain;">` : '🏫'}
              </div>
              <div>
                <label class="btn btn-ghost btn-sm" style="cursor:pointer;margin:0 0 8px 0;display:inline-flex;">
                  📁 Choisir le logo
                  <input type="file" accept="image/*" style="display:none;"
                    onchange="SettingsModule.handleLogoUpload(event)">
                </label>
                <div style="font-size:0.72rem;color:var(--text-secondary);">
                  PNG, JPG ou SVG • Max 200KB recommandé<br>
                  Le logo apparaîtra sur les bulletins
                </div>
                ${school?.logo ? `<button class="btn btn-ghost btn-sm" style="color:var(--danger);margin-top:4px;"
                  onclick="SettingsModule.removeLogo()">🗑️ Supprimer</button>` : ''}
              </div>
            </div>
          </div>
                `).join('')}
                <button type="button" class="btn btn-primary" onclick="SettingsModule.saveSchool()">Enregistrer</button>
              </form>
            </div>
          </div>

          <!-- Appréciations -->
          <div>
            <div class="card" style="margin-bottom:16px;">
              <div class="card-header">
                <h3 class="card-title">⭐ Règles d'appréciation</h3>
                <button class="btn btn-primary btn-sm" onclick="SettingsModule.showAddApprModal()">+ Ajouter</button>
              </div>
              <div class="card-body" style="padding:0;" id="apprList">
                ${this._renderApprList(appreciations)}
              </div>
            </div>

            <!-- Années scolaires -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title">📅 Années scolaires</h3>
                <button class="btn btn-primary btn-sm" onclick="SettingsModule.showAddYearModal()">+ Nouvelle</button>
              </div>
              <div class="card-body" style="padding:0;" id="yearsList">
                ${years.map(y => `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-bottom:1px solid var(--border-color);">
                    <div>
                      <div style="font-weight:600;">${UIUtils.escapeHtml(y.year)}</div>
                      <div style="font-size:0.75rem;color:var(--text-secondary);">${UIUtils.formatDate(y.startDate)} → ${UIUtils.formatDate(y.endDate)}</div>
                    </div>
                    <div style="display:flex;gap:8px;align-items:center;">
                      ${y.active ? '<span class="badge badge-success">Active</span>' : ''}
                      ${!y.active ? `<button class="btn btn-ghost btn-sm" onclick="SettingsModule.activateYear(${y.id})">Activer</button>` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- Sauvegarde/Restauration -->
        <div class="card" style="margin-top:24px;">
          <div class="card-header"><h3 class="card-title">💾 Sauvegarde & Restauration</h3></div>
          <div class="card-body">
            <div style="display:flex;gap:12px;flex-wrap:wrap;">
              <button class="btn btn-secondary" onclick="SettingsModule.backupData()">📤 Exporter toutes les données</button>
              <label class="btn btn-ghost" style="cursor:pointer;margin:0;">
                📥 Importer une sauvegarde
                <input type="file" accept=".json" style="display:none;" onchange="SettingsModule.restoreData(event)">
              </label>
              <button class="btn btn-danger" onclick="SettingsModule.confirmReset()">⚠️ Réinitialiser</button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  _renderApprList(appreciations) {
    if (appreciations.length === 0) return '<div class="empty-state" style="padding:24px;"><div class="empty-state-title">Aucune règle d\'appréciation</div></div>';
    return appreciations.sort((a, b) => b.minGrade - a.minGrade).map(a => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-bottom:1px solid var(--border-color);">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:1.2rem;">${a.emoji || '⭐'}</span>
          <div>
            <div style="font-weight:600;font-size:0.875rem;">${UIUtils.escapeHtml(a.label)}</div>
            <div style="font-size:0.75rem;color:var(--text-secondary);">${a.minGrade} ≤ note${a.maxGrade < 20 ? ` < ${a.maxGrade + 0.01}` : ''}</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <span class="badge" style="background:${a.color}20;color:${a.color};">${a.minGrade}–${a.maxGrade}/20</span>
          <button class="btn btn-icon-sm btn-ghost" onclick="SettingsModule.deleteAppr(${a.id})" style="color:var(--danger);">🗑️</button>
        </div>
      </div>
    `).join('');
  },

  async handleLogoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      UIUtils.showToast('Fichier trop grand', 'Max 1MB recommandé', 'warning'); return;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
      const logoData = e.target.result;
      const preview = document.getElementById('logoPreview');
      if (preview) preview.innerHTML = `<img src="${logoData}" style="width:100%;height:100%;object-fit:contain;">`;
      // Sauvegarder immédiatement dans le store école
      const school = await SchoolDB.get(SchoolDB.STORES.SCHOOL, 1);
      if (school) {
        await SchoolDB.put(SchoolDB.STORES.SCHOOL, { ...school, logo: logoData });
        AppState.school = { ...school, logo: logoData };
        // Mettre à jour le logo dans la sidebar
        const sidebarLogo = document.querySelector('.sidebar-logo');
        if (sidebarLogo) sidebarLogo.innerHTML = `<img src="${logoData}" style="width:100%;height:100%;object-fit:contain;border-radius:8px;">`;
        UIUtils.showToast('✅ Logo mis à jour', 'Le logo sera affiché sur les bulletins', 'success');
      }
    };
    reader.readAsDataURL(file);
  },

  async removeLogo() {
    const school = await SchoolDB.get(SchoolDB.STORES.SCHOOL, 1);
    if (school) {
      await SchoolDB.put(SchoolDB.STORES.SCHOOL, { ...school, logo: null });
      AppState.school = { ...school, logo: null };
      const preview = document.getElementById('logoPreview');
      if (preview) preview.innerHTML = '🏫';
      UIUtils.showToast('Logo supprimé', '', 'success', 2000);
    }
  },
    const data = {
      id: 1,
      name: document.getElementById('schoolName')?.value?.trim() || '',
      shortName: document.getElementById('schoolShortName')?.value?.trim() || '',
      address: document.getElementById('schoolAddress')?.value?.trim() || '',
      phone: document.getElementById('schoolPhone')?.value?.trim() || '',
      email: document.getElementById('schoolEmail')?.value?.trim() || '',
      director: document.getElementById('schoolDirector')?.value?.trim() || '',
      motto: document.getElementById('schoolMotto')?.value?.trim() || '',
      schoolFee: parseFloat(document.getElementById('schoolFee')?.value) || 0,
    };
    await SchoolDB.put(SchoolDB.STORES.SCHOOL, data);
    AppState.school = data;
    UIUtils.showToast('Succès', 'Informations de l\'école sauvegardées', 'success');
  },

  async showAddApprModal() {
    UIUtils.createModal({
      id: 'apprModal',
      title: 'Nouvelle règle d\'appréciation',
      size: 'modal-sm',
      body: `
        <div class="form-row">
          <div class="form-group" style="margin:0;">
            <label class="form-label">Note min.</label>
            <input type="number" id="apprMin" class="form-control" min="0" max="20" step="0.5" value="10">
          </div>
          <div class="form-group" style="margin:0;">
            <label class="form-label">Note max.</label>
            <input type="number" id="apprMax" class="form-control" min="0" max="20" step="0.5" value="20">
          </div>
        </div>
        <div class="form-group" style="margin-top:12px;">
          <label class="form-label">Appréciation</label>
          <input type="text" id="apprLabel" class="form-control" placeholder="Ex: Excellent travail">
        </div>
        <div class="form-row" style="margin-top:12px;">
          <div class="form-group" style="margin:0;">
            <label class="form-label">Couleur</label>
            <input type="color" id="apprColor" class="form-control" value="#27AE60" style="height:40px;">
          </div>
          <div class="form-group" style="margin:0;">
            <label class="form-label">Emoji</label>
            <input type="text" id="apprEmoji" class="form-control" placeholder="⭐" maxlength="2">
          </div>
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('apprModal')">Annuler</button>
        <button class="btn btn-primary" onclick="SettingsModule.saveAppr()">Enregistrer</button>
      `,
    });
  },

  async saveAppr() {
    const data = {
      minGrade: parseFloat(document.getElementById('apprMin')?.value) || 0,
      maxGrade: parseFloat(document.getElementById('apprMax')?.value) || 20,
      label: document.getElementById('apprLabel')?.value?.trim() || '',
      color: document.getElementById('apprColor')?.value || '#27AE60',
      emoji: document.getElementById('apprEmoji')?.value || '⭐',
    };
    if (!data.label) { UIUtils.showToast('', 'L\'appréciation est requise', 'warning'); return; }
    await SchoolDB.add(SchoolDB.STORES.APPRECIATIONS, data);
    UIUtils.closeModal('apprModal');
    UIUtils.showToast('Succès', 'Règle ajoutée', 'success');
    const appreciations = await SchoolDB.getAll(SchoolDB.STORES.APPRECIATIONS);
    const list = document.getElementById('apprList');
    if (list) list.innerHTML = this._renderApprList(appreciations);
  },

  async deleteAppr(id) {
    await SchoolDB.delete(SchoolDB.STORES.APPRECIATIONS, id);
    const appreciations = await SchoolDB.getAll(SchoolDB.STORES.APPRECIATIONS);
    const list = document.getElementById('apprList');
    if (list) list.innerHTML = this._renderApprList(appreciations);
  },

  async showAddYearModal() {
    UIUtils.createModal({
      id: 'yearModal',
      title: 'Nouvelle année scolaire',
      size: 'modal-sm',
      body: `
        <div class="form-group">
          <label class="form-label">Année (ex: 2025-2026)</label>
          <input type="text" id="yearLabel" class="form-control" placeholder="2025-2026">
        </div>
        <div class="form-row" style="margin-top:12px;">
          <div class="form-group" style="margin:0;"><label class="form-label">Date début</label><input type="date" id="yearStart" class="form-control"></div>
          <div class="form-group" style="margin:0;"><label class="form-label">Date fin</label><input type="date" id="yearEnd" class="form-control"></div>
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('yearModal')">Annuler</button>
        <button class="btn btn-primary" onclick="SettingsModule.saveYear()">Créer</button>
      `,
    });
  },

  async saveYear() {
    const year = document.getElementById('yearLabel')?.value?.trim();
    if (!year) { UIUtils.showToast('', 'L\'année est requise', 'warning'); return; }
    await SchoolDB.add(SchoolDB.STORES.ACADEMIC_YEARS, {
      year, label: `Année scolaire ${year}`, active: false,
      startDate: document.getElementById('yearStart')?.value || '',
      endDate: document.getElementById('yearEnd')?.value || '',
    });
    UIUtils.closeModal('yearModal');
    UIUtils.showToast('Succès', 'Année créée', 'success');
    const years = await SchoolDB.getAll(SchoolDB.STORES.ACADEMIC_YEARS);
    const list = document.getElementById('yearsList');
    if (list) SettingsModule.render(list.closest('.page-content')?.parentElement || document.getElementById('mainContent'));
  },

  async activateYear(id) {
    const all = await SchoolDB.getAll(SchoolDB.STORES.ACADEMIC_YEARS);
    for (const y of all) await SchoolDB.put(SchoolDB.STORES.ACADEMIC_YEARS, { ...y, active: y.id === id });
    AppState.activeYearId = id;
    const year = await SchoolDB.get(SchoolDB.STORES.ACADEMIC_YEARS, id);
    AppState.activeYear = year;
    await SchoolDB.setSetting('activeYear', id);
    const label = document.getElementById('currentYearLabel');
    if (label && year) label.textContent = year.year;
    UIUtils.showToast('Succès', 'Année scolaire activée', 'success');
    await SettingsModule.render(document.getElementById('mainContent'));
  },

  async backupData() {
    UIUtils.setLoading(true, 'Export en cours...');
    try {
      const data = await SchoolDB.exportAll();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup_ecole_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
      UIUtils.showToast('Succès', 'Sauvegarde exportée', 'success');
    } catch (e) {
      UIUtils.showToast('Erreur', 'Impossible d\'exporter', 'error');
    } finally {
      UIUtils.setLoading(false);
    }
  },

  async restoreData(event) {
    const file = event.target.files[0];
    if (!file) return;
    UIUtils.showConfirm('Restaurer les données?',
      'Attention: toutes les données actuelles seront remplacées par la sauvegarde.',
      async () => {
        UIUtils.setLoading(true, 'Restauration...');
        try {
          const text = await file.text();
          const data = JSON.parse(text);
          await SchoolDB.importAll(data);
          UIUtils.showToast('Succès', 'Données restaurées. Rechargement...', 'success');
          setTimeout(() => window.location.reload(), 2000);
        } catch (e) {
          UIUtils.showToast('Erreur', 'Fichier invalide', 'error');
        } finally {
          UIUtils.setLoading(false);
        }
      }, 'Restaurer', 'danger'
    );
    event.target.value = '';
  },

  confirmReset() {
    UIUtils.showConfirm('Réinitialiser toutes les données?',
      '⚠️ ATTENTION: Cette action supprimera TOUTES les données (élèves, notes, paiements...). Cette action est irréversible!',
      async () => {
        UIUtils.setLoading(true, 'Réinitialisation...');
        for (const store of Object.values(SchoolDB.STORES)) await SchoolDB.clear(store);
        UIUtils.showToast('Réinitialisé', 'Toutes les données ont été supprimées. Rechargement...', 'info');
        setTimeout(() => window.location.reload(), 2000);
      }, '⚠️ Réinitialiser définitivement', 'danger'
    );
  },
};

window.BulletinModule = BulletinModule;
window.ReportsModule = ReportsModule;
window.SettingsModule = SettingsModule;
