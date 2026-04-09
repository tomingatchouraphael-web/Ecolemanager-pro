/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Module Dashboard
 * Tableau de bord principal avec statistiques et graphiques
 * Version 1.0.0
 * ============================================================
 */

'use strict';

const DashboardModule = {
  title: 'Tableau de bord',
  charts: {},

  /**
   * Rend la page dashboard
   * @param {HTMLElement} container - Conteneur
   */
  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <!-- En-tête page -->
        <div class="page-header">
          <div>
            <h1 class="page-title">Tableau de bord</h1>
            <p class="page-subtitle" id="dashSubtitle">Chargement des données...</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost btn-sm" onclick="DashboardModule.refreshData()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="23 4 23 10 17 10"></polyline>
                <polyline points="1 20 1 14 7 14"></polyline>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              Actualiser
            </button>
            <button class="btn btn-primary btn-sm" onclick="Router.navigate('reports')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
              </svg>
              Rapports
            </button>
          </div>
        </div>

        <!-- Statistiques principales -->
        <div class="grid grid-4" id="statsGrid" style="margin-bottom: 24px;">
          ${this._renderStatSkeletons(8)}
        </div>

        <!-- Graphiques et tableaux -->
        <div class="grid grid-2" style="margin-bottom: 24px;">
          <!-- Évolution des moyennes -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Évolution des moyennes par séquence</h3>
              <select id="classFilterChart" class="form-control" style="width: auto; height: 32px; font-size: 0.8rem;"
                onchange="DashboardModule.updateAverageChart()">
                <option value="">Toutes les classes</option>
              </select>
            </div>
            <div class="card-body">
              <div class="chart-container" style="height: 260px;">
                <canvas id="averageEvolutionChart"></canvas>
              </div>
            </div>
          </div>

          <!-- Comparaison des classes -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Comparaison des classes</h3>
              <select id="sequenceFilterChart" class="form-control" style="width: auto; height: 32px; font-size: 0.8rem;"
                onchange="DashboardModule.updateClassComparisonChart()">
                ${AppConfig.SEQUENCES.map(s => `<option value="${s}">Séquence ${s}</option>`).join('')}
              </select>
            </div>
            <div class="card-body">
              <div class="chart-container" style="height: 260px;">
                <canvas id="classComparisonChart"></canvas>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-3" style="margin-bottom: 24px;">
          <!-- Matières les plus difficiles -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Matières les plus difficiles</h3>
            </div>
            <div class="card-body" style="padding: 0;">
              <div id="hardSubjectsList" style="max-height: 300px; overflow-y: auto;">
                <div class="empty-state">
                  <div class="skeleton skeleton-card" style="height: 200px;"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Taux de réussite -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Taux de réussite global</h3>
            </div>
            <div class="card-body" style="display: flex; flex-direction: column; align-items: center; justify-content: center;">
              <div class="chart-container" style="height: 220px; width: 100%;">
                <canvas id="successRateChart"></canvas>
              </div>
            </div>
          </div>

          <!-- Répartition par genre -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Répartition par genre</h3>
            </div>
            <div class="card-body" style="display: flex; flex-direction: column; align-items: center;">
              <div class="chart-container" style="height: 220px; width: 100%;">
                <canvas id="genderChart"></canvas>
              </div>
            </div>
          </div>
        </div>

        <!-- Tableaux récents -->
        <div class="grid grid-2">
          <!-- Derniers paiements -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Derniers paiements</h3>
              <button class="btn btn-ghost btn-sm" onclick="Router.navigate('payments')">Voir tout</button>
            </div>
            <div class="card-body" style="padding: 0;">
              <div id="recentPaymentsList">
                <div class="empty-state" style="padding: 24px;">
                  <div class="skeleton skeleton-text" style="width: 100%;"></div>
                  <div class="skeleton skeleton-text" style="width: 80%;"></div>
                  <div class="skeleton skeleton-text" style="width: 90%;"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Élèves en difficulté -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title" style="color: var(--danger);">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
                Élèves en difficulté
              </h3>
              <button class="btn btn-ghost btn-sm" onclick="Router.navigate('students', {filter: 'difficulty'})">Voir tout</button>
            </div>
            <div class="card-body" style="padding: 0;">
              <div id="difficultStudentsList">
                <div class="empty-state" style="padding: 24px;">
                  <div class="skeleton skeleton-text" style="width: 100%;"></div>
                  <div class="skeleton skeleton-text" style="width: 75%;"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Dernières absences + Notifications -->
        <div class="grid grid-2" style="margin-top: 24px;">
          <!-- Dernières absences -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Dernières absences</h3>
              <button class="btn btn-ghost btn-sm" onclick="Router.navigate('attendance')">Voir tout</button>
            </div>
            <div class="card-body" style="padding: 0;">
              <div id="recentAbsencesList">
                <div class="empty-state" style="padding: 24px 16px;">
                  <div class="empty-state-icon">📋</div>
                  <div class="empty-state-title">Aucune absence récente</div>
                  <div class="empty-state-text">Les absences enregistrées apparaîtront ici</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Notifications admin -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Notifications administratives</h3>
              <button class="btn btn-ghost btn-sm" onclick="DashboardModule.clearNotifications()">
                Tout lire
              </button>
            </div>
            <div class="card-body" style="padding: 0;">
              <div id="adminNotificationsList">
                <div class="empty-state" style="padding: 24px 16px;">
                  <div class="empty-state-icon">🔔</div>
                  <div class="empty-state-title">Aucune notification</div>
                  <div class="empty-state-text">Vos notifications apparaîtront ici</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Charger les données en parallèle
    await this.loadDashboardData();
  },

  /**
   * Génère des skeletons de chargement
   */
  _renderStatSkeletons(count) {
    return Array(count).fill(0).map(() => `
      <div class="card" style="padding: 20px;">
        <div class="skeleton skeleton-text" style="width: 40%; height: 12px; margin-bottom: 12px;"></div>
        <div class="skeleton" style="height: 36px; width: 60%; margin-bottom: 8px;"></div>
        <div class="skeleton skeleton-text" style="width: 70%;"></div>
      </div>
    `).join('');
  },

  /**
   * Charge toutes les données du dashboard
   */
  async loadDashboardData() {
    try {
      const [students, teachers, classes, payments, grades, attendance, subjects] = await Promise.all([
        SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
        SchoolDB.getAll(SchoolDB.STORES.TEACHERS),
        SchoolDB.getAll(SchoolDB.STORES.CLASSES),
        SchoolDB.getAll(SchoolDB.STORES.PAYMENTS),
        SchoolDB.getAll(SchoolDB.STORES.GRADES),
        SchoolDB.getAll(SchoolDB.STORES.ATTENDANCE),
        SchoolDB.getAll(SchoolDB.STORES.SUBJECTS),
      ]);

      // Filtrer par année active
      const yearId = AppState.activeYearId;
      const activeStudents = yearId ? students.filter(s => s.yearId === yearId || !s.yearId) : students;
      const activeClasses = yearId ? classes.filter(c => c.yearId === yearId || !c.yearId) : classes;
      const activeGrades = yearId ? grades.filter(g => g.yearId === yearId || !g.yearId) : grades;
      const activePayments = yearId ? payments.filter(p => p.yearId === yearId || !p.yearId) : payments;

      // Calculer les statistiques
      const stats = this._calculateStats(activeStudents, teachers, activeClasses, activePayments, activeGrades, attendance);

      // Afficher les stats
      this._renderStats(stats);

      // Mettre à jour le sous-titre
      const subtitle = document.getElementById('dashSubtitle');
      if (subtitle && AppState.activeYear) {
        subtitle.textContent = `Année scolaire ${AppState.activeYear.year} • ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`;
      }

      // Remplir le sélecteur de classes
      const classFilter = document.getElementById('classFilterChart');
      if (classFilter) {
        activeClasses.forEach(cls => {
          const opt = document.createElement('option');
          opt.value = cls.id;
          opt.textContent = cls.name;
          classFilter.appendChild(opt);
        });
      }

      // Initialiser les graphiques
      await this._initCharts(activeStudents, activeClasses, activeGrades, subjects);

      // Remplir les tableaux
      this._renderRecentPayments(activePayments, activeStudents);
      this._renderDifficultStudents(activeStudents, activeGrades, attendance);
      this._renderRecentAbsences(attendance, activeStudents, subjects);
      this._renderNotifications();

    } catch (error) {
      console.error('Erreur chargement dashboard:', error);
      UIUtils.showToast('Erreur', 'Impossible de charger les données', 'error');
    }
  },

  /**
   * Calcule les statistiques globales
   */
  _calculateStats(students, teachers, classes, payments, grades, attendance) {
    const totalStudents = students.filter(s => s.status === 'active' || !s.status).length;
    const totalTeachers = teachers.length;
    const totalClasses = classes.length;

    // Taux de paiement
    const unpaidStudents = students.filter(s => {
      const studentPayments = payments.filter(p => p.studentId === s.id);
      const totalPaid = studentPayments.filter(p => p.status === 'paid').reduce((sum, p) => sum + (p.amount || 0), 0);
      return totalPaid === 0 && (s.status === 'active' || !s.status);
    }).length;

    // Calculer les moyennes pour le taux de réussite
    const studentAverages = this._calculateStudentAverages(students, grades);
    const averageValues = Object.values(studentAverages).filter(a => a !== null);
    const passedCount = averageValues.filter(a => a >= 10).length;
    const successRate = averageValues.length > 0 ? Math.round((passedCount / averageValues.length) * 100) : 0;
    const schoolAverage = averageValues.length > 0 ?
      Math.round(averageValues.reduce((a, b) => a + b, 0) / averageValues.length * 100) / 100 : 0;

    // Élèves en difficulté
    const absenceCount = {};
    attendance.filter(a => a.status === 'absent').forEach(a => {
      absenceCount[a.studentId] = (absenceCount[a.studentId] || 0) + 1;
    });

    const difficultCount = students.filter(s => {
      if (s.status === 'inactive') return false;
      const avg = studentAverages[s.id];
      const absences = absenceCount[s.id] || 0;
      return AcademicUtils.isStudentInDifficulty(avg, absences);
    }).length;

    // Revenus totaux
    const totalRevenue = payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + (p.amount || 0), 0);

    return {
      totalStudents,
      totalTeachers,
      totalClasses,
      unpaidStudents,
      successRate,
      schoolAverage,
      difficultCount,
      totalRevenue,
    };
  },

  /**
   * Calcule les moyennes de tous les élèves
   */
  _calculateStudentAverages(students, grades) {
    const averages = {};
    students.forEach(student => {
      const studentGrades = grades.filter(g => g.studentId === student.id);
      if (studentGrades.length === 0) {
        averages[student.id] = null;
        return;
      }
      // Calculer moyenne annuelle
      const seqAverages = {};
      AppConfig.SEQUENCES.forEach(seq => {
        const seqGrades = studentGrades.filter(g => g.sequence === seq);
        if (seqGrades.length > 0) {
          seqAverages[seq] = AcademicUtils.calculateSequenceAverage(
            seqGrades.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 }))
          );
        }
      });

      const t1 = AcademicUtils.calculateTrimesterAverage(seqAverages[1], seqAverages[2]);
      const t2 = AcademicUtils.calculateTrimesterAverage(seqAverages[3], seqAverages[4]);
      const t3 = AcademicUtils.calculateTrimesterAverage(seqAverages[5], seqAverages[6]);
      averages[student.id] = AcademicUtils.calculateAnnualAverage(t1, t2, t3);
    });
    return averages;
  },

  /**
   * Affiche les cartes statistiques
   */
  _renderStats(stats) {
    const statsGrid = document.getElementById('statsGrid');
    if (!statsGrid) return;

    const cards = [
      {
        label: 'Total Élèves',
        value: stats.totalStudents,
        icon: '👨‍🎓',
        iconBg: 'background: var(--primary-100); color: var(--primary)',
        accent: 'var(--primary)',
        trend: null,
        link: 'students',
      },
      {
        label: 'Enseignants',
        value: stats.totalTeachers,
        icon: '👨‍🏫',
        iconBg: 'background: var(--secondary-100, #D5F5E3); color: var(--secondary)',
        accent: 'var(--secondary)',
        trend: null,
        link: 'teachers',
      },
      {
        label: 'Classes',
        value: stats.totalClasses,
        icon: '🏫',
        iconBg: 'background: var(--accent-50); color: var(--accent-600)',
        accent: 'var(--accent)',
        trend: null,
        link: 'classes',
      },
      {
        label: 'Taux de réussite',
        value: `${stats.successRate}%`,
        icon: '📈',
        iconBg: stats.successRate >= 60 ? 'background: var(--success-bg); color: var(--success)' : 'background: var(--warning-bg); color: var(--warning)',
        accent: stats.successRate >= 60 ? 'var(--success)' : 'var(--warning)',
        trend: null,
        link: 'reports',
      },
      {
        label: 'Moyenne École',
        value: stats.schoolAverage ? stats.schoolAverage.toFixed(2) + '/20' : 'N/A',
        icon: '📊',
        iconBg: 'background: var(--info-bg); color: var(--info)',
        accent: 'var(--info)',
        trend: null,
        link: 'grades',
      },
      {
        label: 'Élèves Insolvables',
        value: stats.unpaidStudents,
        icon: '💳',
        iconBg: 'background: var(--danger-bg); color: var(--danger)',
        accent: 'var(--danger)',
        trend: null,
        link: 'payments',
      },
      {
        label: 'En Difficulté',
        value: stats.difficultCount,
        icon: '⚠️',
        iconBg: 'background: var(--warning-bg); color: var(--warning)',
        accent: 'var(--warning)',
        trend: null,
        link: 'students',
      },
      {
        label: 'Revenus Totaux',
        value: UIUtils.formatMoney(stats.totalRevenue),
        icon: '💰',
        iconBg: 'background: var(--secondary-100, #D5F5E3); color: var(--secondary)',
        accent: 'var(--secondary)',
        trend: null,
        link: 'payments',
      },
    ];

    statsGrid.innerHTML = cards.map(card => `
      <div class="stat-card" style="--card-accent: ${card.accent}; cursor: pointer;"
           onclick="Router.navigate('${card.link}')">
        <div class="stat-card-header">
          <div class="stat-card-icon" style="${card.iconBg}">${card.icon}</div>
        </div>
        <div>
          <div class="stat-card-value">${card.value}</div>
          <div class="stat-card-label">${card.label}</div>
        </div>
      </div>
    `).join('');
  },

  /**
   * Initialise les graphiques Chart.js
   */
  async _initCharts(students, classes, grades, subjects) {
    // Détruire les graphiques existants
    Object.values(this.charts).forEach(chart => {
      if (chart) chart.destroy();
    });
    this.charts = {};

    const colors = {
      primary: 'rgba(27, 79, 114, 1)',
      primaryLight: 'rgba(27, 79, 114, 0.2)',
      secondary: 'rgba(30, 132, 73, 1)',
      secondaryLight: 'rgba(30, 132, 73, 0.2)',
      accent: 'rgba(230, 126, 34, 1)',
      danger: 'rgba(231, 76, 60, 1)',
      warning: 'rgba(243, 156, 18, 1)',
      info: 'rgba(46, 134, 193, 1)',
    };

    // 1. Graphique évolution des moyennes par séquence
    const avgCtx = document.getElementById('averageEvolutionChart');
    if (avgCtx) {
      const seqData = this._getSequenceAverages(grades, students);
      this.charts.averageEvolution = new Chart(avgCtx, {
        type: 'line',
        data: {
          labels: AppConfig.SEQUENCES.map(s => `Séq. ${s}`),
          datasets: [{
            label: 'Moyenne générale',
            data: seqData,
            borderColor: colors.primary,
            backgroundColor: colors.primaryLight,
            tension: 0.4,
            fill: true,
            pointBackgroundColor: colors.primary,
            pointRadius: 5,
            pointHoverRadius: 7,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => `Moyenne: ${ctx.parsed.y !== null ? ctx.parsed.y.toFixed(2) : 'N/A'}/20`
              }
            }
          },
          scales: {
            y: {
              min: 0,
              max: 20,
              ticks: { callback: (v) => v + '/20' },
              grid: { color: 'rgba(0,0,0,0.05)' }
            },
            x: { grid: { display: false } }
          }
        }
      });
    }

    // 2. Graphique comparaison classes
    const classCtx = document.getElementById('classComparisonChart');
    if (classCtx) {
      const classData = await this._getClassAveragesForSeq(classes, grades, students, 1);
      this.charts.classComparison = new Chart(classCtx, {
        type: 'bar',
        data: {
          labels: classData.labels,
          datasets: [{
            label: 'Moyenne',
            data: classData.values,
            backgroundColor: classData.values.map(v =>
              v === null ? 'rgba(203,213,225,0.6)' :
              v >= 14 ? 'rgba(30,132,73,0.7)' :
              v >= 10 ? 'rgba(46,134,193,0.7)' :
              'rgba(231,76,60,0.7)'
            ),
            borderRadius: 6,
            borderSkipped: false,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => `Moyenne: ${ctx.parsed.y !== null ? ctx.parsed.y.toFixed(2) : 'N/A'}/20`
              }
            }
          },
          scales: {
            y: { min: 0, max: 20, grid: { color: 'rgba(0,0,0,0.05)' } },
            x: { grid: { display: false }, ticks: { maxRotation: 45 } }
          }
        }
      });
    }

    // 3. Graphique taux de réussite (doughnut)
    const successCtx = document.getElementById('successRateChart');
    if (successCtx) {
      const studentAverages = this._calculateStudentAverages(students, grades);
      const valid = Object.values(studentAverages).filter(a => a !== null);
      const passed = valid.filter(a => a >= 10).length;
      const failed = valid.length - passed;
      const noGrades = students.length - valid.length;

      this.charts.successRate = new Chart(successCtx, {
        type: 'doughnut',
        data: {
          labels: ['Admis (≥10)', 'Non admis (<10)', 'Sans notes'],
          datasets: [{
            data: [passed, failed, noGrades],
            backgroundColor: [
              'rgba(30, 132, 73, 0.8)',
              'rgba(231, 76, 60, 0.8)',
              'rgba(148, 163, 184, 0.5)',
            ],
            borderWidth: 2,
            borderColor: '#fff',
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '65%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { font: { size: 11 }, boxWidth: 12 }
            },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                  const pct = total > 0 ? Math.round(ctx.raw / total * 100) : 0;
                  return `${ctx.label}: ${ctx.raw} (${pct}%)`;
                }
              }
            }
          }
        }
      });
    }

    // 4. Graphique répartition par genre
    const genderCtx = document.getElementById('genderChart');
    if (genderCtx) {
      const males = students.filter(s => s.gender === 'M').length;
      const females = students.filter(s => s.gender === 'F').length;
      const other = students.length - males - females;

      this.charts.gender = new Chart(genderCtx, {
        type: 'pie',
        data: {
          labels: ['Garçons', 'Filles', 'N/A'],
          datasets: [{
            data: [males, females, other],
            backgroundColor: [
              'rgba(46, 134, 193, 0.8)',
              'rgba(243, 156, 18, 0.8)',
              'rgba(148, 163, 184, 0.5)',
            ],
            borderWidth: 2,
            borderColor: '#fff',
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { font: { size: 11 }, boxWidth: 12 }
            },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                  const pct = total > 0 ? Math.round(ctx.raw / total * 100) : 0;
                  return `${ctx.label}: ${ctx.raw} élève(s) (${pct}%)`;
                }
              }
            }
          }
        }
      });
    }

    // Matières les plus difficiles
    this._renderHardSubjects(grades, subjects);
  },

  /**
   * Calcule les moyennes par séquence pour tous les élèves
   */
  _getSequenceAverages(grades, students) {
    return AppConfig.SEQUENCES.map(seq => {
      const seqGrades = grades.filter(g => g.sequence === seq);
      if (seqGrades.length === 0) return null;

      // Grouper par élève et calculer moyenne de chaque élève
      const studentGradeMap = {};
      seqGrades.forEach(g => {
        if (!studentGradeMap[g.studentId]) studentGradeMap[g.studentId] = [];
        studentGradeMap[g.studentId].push({ note: g.grade, coefficient: g.coefficient || 1 });
      });

      const studentAvgs = Object.values(studentGradeMap).map(g =>
        AcademicUtils.calculateSequenceAverage(g)
      ).filter(a => a !== null);

      if (studentAvgs.length === 0) return null;
      return Math.round(studentAvgs.reduce((a, b) => a + b, 0) / studentAvgs.length * 100) / 100;
    });
  },

  /**
   * Calcule les moyennes par classe pour une séquence
   */
  async _getClassAveragesForSeq(classes, grades, students, sequence) {
    const labels = [];
    const values = [];

    for (const cls of classes.slice(0, 12)) {
      labels.push(cls.name);
      const classStudents = students.filter(s => s.classId === cls.id);
      const classGrades = grades.filter(g =>
        g.sequence === sequence && classStudents.some(s => s.id === g.studentId)
      );

      if (classGrades.length === 0) {
        values.push(null);
        continue;
      }

      const studentAvgs = [];
      classStudents.forEach(student => {
        const sg = classGrades.filter(g => g.studentId === student.id);
        if (sg.length > 0) {
          const avg = AcademicUtils.calculateSequenceAverage(
            sg.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 }))
          );
          if (avg !== null) studentAvgs.push(avg);
        }
      });

      values.push(studentAvgs.length > 0 ?
        Math.round(studentAvgs.reduce((a, b) => a + b, 0) / studentAvgs.length * 100) / 100 : null
      );
    }

    return { labels, values };
  },

  /**
   * Met à jour le graphique d'évolution selon la classe sélectionnée
   */
  async updateAverageChart() {
    const classId = parseInt(document.getElementById('classFilterChart').value) || null;
    const [grades, students] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.GRADES),
      SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
    ]);

    const filteredStudents = classId ? students.filter(s => s.classId === classId) : students;
    const filteredGrades = classId ? grades.filter(g => filteredStudents.some(s => s.id === g.studentId)) : grades;
    const newData = this._getSequenceAverages(filteredGrades, filteredStudents);

    if (this.charts.averageEvolution) {
      this.charts.averageEvolution.data.datasets[0].data = newData;
      this.charts.averageEvolution.update();
    }
  },

  /**
   * Met à jour le graphique comparaison selon la séquence sélectionnée
   */
  async updateClassComparisonChart() {
    const sequence = parseInt(document.getElementById('sequenceFilterChart').value) || 1;
    const [grades, students, classes] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.GRADES),
      SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
      SchoolDB.getAll(SchoolDB.STORES.CLASSES),
    ]);

    const data = await this._getClassAveragesForSeq(classes, grades, students, sequence);

    if (this.charts.classComparison) {
      this.charts.classComparison.data.labels = data.labels;
      this.charts.classComparison.data.datasets[0].data = data.values;
      this.charts.classComparison.data.datasets[0].backgroundColor = data.values.map(v =>
        v === null ? 'rgba(203,213,225,0.6)' :
        v >= 14 ? 'rgba(30,132,73,0.7)' :
        v >= 10 ? 'rgba(46,134,193,0.7)' :
        'rgba(231,76,60,0.7)'
      );
      this.charts.classComparison.update();
    }
  },

  /**
   * Rend la liste des matières les plus difficiles
   */
  _renderHardSubjects(grades, subjects) {
    const container = document.getElementById('hardSubjectsList');
    if (!container) return;

    // Calculer la moyenne par matière
    const subjectStats = {};
    grades.forEach(g => {
      if (!subjectStats[g.subjectId]) subjectStats[g.subjectId] = { sum: 0, count: 0 };
      if (g.grade !== null && g.grade !== undefined) {
        subjectStats[g.subjectId].sum += parseFloat(g.grade);
        subjectStats[g.subjectId].count++;
      }
    });

    const subjectAverages = subjects
      .filter(s => subjectStats[s.id] && subjectStats[s.id].count > 0)
      .map(s => ({
        name: s.name,
        avg: Math.round(subjectStats[s.id].sum / subjectStats[s.id].count * 100) / 100,
        count: subjectStats[s.id].count,
      }))
      .sort((a, b) => a.avg - b.avg)
      .slice(0, 8);

    if (subjectAverages.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 32px 16px;">
          <div class="empty-state-icon">📚</div>
          <div class="empty-state-title">Pas encore de notes</div>
          <div class="empty-state-text">Les statistiques par matière apparaîtront ici</div>
        </div>
      `;
      return;
    }

    container.innerHTML = subjectAverages.map((subject, i) => {
      const pct = (subject.avg / 20) * 100;
      const colorClass = subject.avg >= 14 ? 'progress-success' :
                          subject.avg >= 10 ? '' : 'progress-danger';
      return `
        <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color);">
          <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
            <span style="font-size: 0.875rem; font-weight: 500;">${UIUtils.escapeHtml(subject.name)}</span>
            <span style="font-size: 0.875rem; font-weight: 700; color: ${subject.avg >= 10 ? 'var(--success)' : 'var(--danger)'}">
              ${subject.avg.toFixed(2)}/20
            </span>
          </div>
          <div class="progress ${colorClass}">
            <div class="progress-bar" style="width: ${pct}%"></div>
          </div>
          <div style="font-size: 0.7rem; color: var(--text-secondary); margin-top: 4px;">
            ${subject.count} note(s) saisie(s)
          </div>
        </div>
      `;
    }).join('');
  },

  /**
   * Rend la liste des derniers paiements
   */
  _renderRecentPayments(payments, students) {
    const container = document.getElementById('recentPaymentsList');
    if (!container) return;

    const recent = [...payments]
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
      .slice(0, 6);

    if (recent.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 24px 16px;">
          <div class="empty-state-icon">💳</div>
          <div class="empty-state-title">Aucun paiement</div>
          <div class="empty-state-text">Les paiements enregistrés apparaîtront ici</div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>Élève</th>
            <th>Montant</th>
            <th>Mode</th>
            <th>Date</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          ${recent.map(p => {
            const student = students.find(s => s.id === p.studentId);
            const statusConfig = AppConfig.PAYMENT_STATUS[p.status] || AppConfig.PAYMENT_STATUS.unpaid;
            return `
              <tr>
                <td>
                  <div style="font-weight: 500; font-size: 0.8rem;">
                    ${student ? UIUtils.escapeHtml(`${student.firstName} ${student.lastName}`) : 'Élève inconnu'}
                  </div>
                </td>
                <td style="font-weight: 700; color: var(--success);">
                  ${UIUtils.formatMoney(p.amount)}
                </td>
                <td>
                  <span class="badge badge-gray" style="font-size: 0.7rem;">
                    ${AppConfig.PAYMENT_MODES[p.mode] || p.mode || 'Espèces'}
                  </span>
                </td>
                <td style="font-size: 0.8rem; color: var(--text-secondary);">
                  ${UIUtils.formatDate(p.date)}
                </td>
                <td>${UIUtils.badge(statusConfig.label, statusConfig.badge)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  /**
   * Rend la liste des élèves en difficulté
   */
  _renderDifficultStudents(students, grades, attendance) {
    const container = document.getElementById('difficultStudentsList');
    if (!container) return;

    const studentAverages = this._calculateStudentAverages(students, grades);
    const absenceCount = {};
    attendance.filter(a => a.status === 'absent').forEach(a => {
      absenceCount[a.studentId] = (absenceCount[a.studentId] || 0) + 1;
    });

    const difficult = students
      .filter(s => s.status !== 'inactive')
      .filter(s => AcademicUtils.isStudentInDifficulty(studentAverages[s.id], absenceCount[s.id] || 0))
      .slice(0, 8);

    if (difficult.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 24px 16px;">
          <div class="empty-state-icon">🎉</div>
          <div class="empty-state-title">Aucun élève en difficulté</div>
          <div class="empty-state-text">Tous les élèves ont une bonne moyenne</div>
        </div>
      `;
      return;
    }

    container.innerHTML = difficult.map(student => {
      const avg = studentAverages[student.id];
      const absences = absenceCount[student.id] || 0;
      const reasons = [];
      if (avg !== null && avg < 10) reasons.push(`Moy: ${avg.toFixed(2)}/20`);
      if (absences >= 5) reasons.push(`${absences} absences`);

      return `
        <div style="display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--border-color);">
          <div class="avatar avatar-sm ${UIUtils.getAvatarColor(student.id)}">
            ${student.photo ?
              `<img src="${student.photo}" alt="${student.firstName}">` :
              UIUtils.getInitials(student.firstName, student.lastName)
            }
          </div>
          <div style="flex: 1;">
            <div style="font-size: 0.875rem; font-weight: 600;">
              ${UIUtils.escapeHtml(student.firstName)} ${UIUtils.escapeHtml(student.lastName)}
            </div>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">
              ${student.className || 'Classe inconnue'} • ${reasons.join(' • ')}
            </div>
          </div>
          <div style="display: flex; gap: 4px;">
            ${avg !== null && avg < 10 ? `<span class="badge badge-danger">Moy. basse</span>` : ''}
            ${absences >= 5 ? `<span class="badge badge-warning">Absent</span>` : ''}
          </div>
        </div>
      `;
    }).join('');
  },

  /**
   * Rend les dernières absences
   */
  _renderRecentAbsences(attendance, students, subjects) {
    const container = document.getElementById('recentAbsencesList');
    if (!container) return;

    const recentAbsences = [...attendance]
      .filter(a => a.status === 'absent' || a.status === 'late')
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 6);

    if (recentAbsences.length === 0) return;

    container.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>Élève</th>
            <th>Matière</th>
            <th>Date</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          ${recentAbsences.map(a => {
            const student = students.find(s => s.id === a.studentId);
            const subject = subjects.find(s => s.id === a.subjectId);
            const statusConfig = AppConfig.ATTENDANCE_STATUS[a.status];
            return `
              <tr>
                <td style="font-size: 0.875rem; font-weight: 500;">
                  ${student ? UIUtils.escapeHtml(`${student.firstName} ${student.lastName}`) : '?'}
                </td>
                <td style="font-size: 0.8rem; color: var(--text-secondary);">
                  ${subject ? UIUtils.escapeHtml(subject.name) : 'Toutes matières'}
                </td>
                <td style="font-size: 0.8rem;">${UIUtils.formatDate(a.date)}</td>
                <td>
                  <span class="badge badge-${statusConfig?.color || 'gray'}">
                    ${statusConfig?.label || a.status}
                  </span>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  /**
   * Rend les notifications admin
   */
  async _renderNotifications() {
    const container = document.getElementById('adminNotificationsList');
    if (!container) return;

    const notifications = await SchoolDB.getAll(SchoolDB.STORES.NOTIFICATIONS);
    const unread = notifications.filter(n => !n.read).slice(0, 6);

    if (unread.length === 0) return;

    container.innerHTML = unread.map(n => `
      <div style="display: flex; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--border-color); ${!n.read ? 'background: var(--primary-50);' : ''}"
           onclick="DashboardModule.markNotificationRead(${n.id})" style="cursor: pointer;">
        <div style="font-size: 1.25rem; flex-shrink: 0;">${n.icon || '🔔'}</div>
        <div>
          <div style="font-size: 0.875rem; font-weight: 600;">${UIUtils.escapeHtml(n.title || '')}</div>
          <div style="font-size: 0.8rem; color: var(--text-secondary);">${UIUtils.escapeHtml(n.message || '')}</div>
          <div style="font-size: 0.72rem; color: var(--text-secondary); margin-top: 2px;">${UIUtils.formatDate(n.date, true)}</div>
        </div>
      </div>
    `).join('');
  },

  async markNotificationRead(id) {
    const notif = await SchoolDB.get(SchoolDB.STORES.NOTIFICATIONS, id);
    if (notif) {
      await SchoolDB.put(SchoolDB.STORES.NOTIFICATIONS, { ...notif, read: true });
      this._renderNotifications();
    }
  },

  async clearNotifications() {
    const all = await SchoolDB.getAll(SchoolDB.STORES.NOTIFICATIONS);
    for (const n of all) {
      await SchoolDB.put(SchoolDB.STORES.NOTIFICATIONS, { ...n, read: true });
    }
    this._renderNotifications();
    UIUtils.showToast('Succès', 'Toutes les notifications ont été marquées comme lues', 'success');
  },

  async refreshData() {
    UIUtils.showToast('Actualisation', 'Rechargement des données...', 'info', 1500);
    await this.loadDashboardData();
  },

  _calculateStudentAverages: DashboardModule ? undefined : function(students, grades) {
    // Réutiliser la méthode ci-dessus
  },
};

// Corriger la référence circulaire
DashboardModule._calculateStudentAverages = function(students, grades) {
  const averages = {};
  students.forEach(student => {
    const studentGrades = grades.filter(g => g.studentId === student.id);
    if (studentGrades.length === 0) { averages[student.id] = null; return; }
    const seqAverages = {};
    AppConfig.SEQUENCES.forEach(seq => {
      const seqGrades = studentGrades.filter(g => g.sequence === seq);
      if (seqGrades.length > 0) {
        seqAverages[seq] = AcademicUtils.calculateSequenceAverage(
          seqGrades.map(g => ({ note: g.grade, coefficient: g.coefficient || 1 }))
        );
      }
    });
    const t1 = AcademicUtils.calculateTrimesterAverage(seqAverages[1], seqAverages[2]);
    const t2 = AcademicUtils.calculateTrimesterAverage(seqAverages[3], seqAverages[4]);
    const t3 = AcademicUtils.calculateTrimesterAverage(seqAverages[5], seqAverages[6]);
    averages[student.id] = AcademicUtils.calculateAnnualAverage(t1, t2, t3);
  });
  return averages;
};

// Enregistrer la page
window.DashboardModule = DashboardModule;
