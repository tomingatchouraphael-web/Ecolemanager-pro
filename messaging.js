/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Module Messagerie
 * Système de communication École ↔ Parents
 * Version 1.0.0
 * ============================================================
 */
'use strict';

const MessagingModule = {
  title: 'Messagerie',
  STORE: 'messaging',
  allMessages: [],
  allStudents: [],
  allClasses: [],
  allParents: [],
  currentTab: 'compose',

  async render(container) {
    container.innerHTML = `
      <div class="page-content fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">📨 Messagerie</h1>
            <p class="page-subtitle">Communication entre l'établissement et les parents</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-primary" onclick="MessagingModule.showComposeModal()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 20h9"></path>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
              </svg>
              Nouveau message
            </button>
          </div>
        </div>

        <!-- Onglets -->
        <div class="tabs" style="margin-bottom:0;">
          <button class="tab active" onclick="MessagingModule.switchTab('sent', this)">
            📤 Envoyés
          </button>
          <button class="tab" onclick="MessagingModule.switchTab('broadcast', this)">
            📢 Circulaires
          </button>
          <button class="tab" onclick="MessagingModule.switchTab('stats', this)">
            📊 Statistiques
          </button>
        </div>

        <!-- Contenu onglet -->
        <div id="messagingTabContent" style="margin-top:0;">
          <div class="card">
            <div class="empty-state" style="padding:40px;">
              <div class="loading-spinner" style="width:28px;height:28px;margin:0 auto 8px;"></div>
              Chargement...
            </div>
          </div>
        </div>
      </div>
    `;

    await this.loadData();
    this.switchTab('sent', document.querySelector('.tabs .tab'));
  },

  async loadData() {
    // Initialiser le store si nécessaire
    if (!SchoolDB.STORES.MESSAGING) SchoolDB.STORES.MESSAGING = 'messaging';

    try {
      const [students, classes, parents] = await Promise.all([
        SchoolDB.getAll(SchoolDB.STORES.STUDENTS),
        SchoolDB.getAll(SchoolDB.STORES.CLASSES),
        SchoolDB.getAll(SchoolDB.STORES.PARENTS),
      ]);
      this.allStudents = students;
      this.allClasses = classes;
      this.allParents = parents;

      try {
        this.allMessages = await SchoolDB.getAll(SchoolDB.STORES.MESSAGING);
      } catch (e) {
        this.allMessages = [];
      }
    } catch (e) {
      this.allMessages = [];
    }
  },

  switchTab(tab, btn) {
    this.currentTab = tab;
    document.querySelectorAll('.tabs .tab').forEach(t => t.classList.remove('active'));
    if (btn) btn.classList.add('active');

    const content = document.getElementById('messagingTabContent');
    if (!content) return;

    switch (tab) {
      case 'sent': this.renderSentMessages(content); break;
      case 'broadcast': this.renderBroadcast(content); break;
      case 'stats': this.renderStats(content); break;
    }
  },

  renderSentMessages(container) {
    const messages = [...this.allMessages]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = messages.length === 0 ? `
      <div class="card">
        <div class="empty-state" style="padding:48px;">
          <div class="empty-state-icon">📭</div>
          <div class="empty-state-title">Aucun message envoyé</div>
          <div class="empty-state-text">Commencez par envoyer un message aux parents</div>
          <button class="btn btn-primary" style="margin-top:16px;"
            onclick="MessagingModule.showComposeModal()">
            ✉️ Rédiger un message
          </button>
        </div>
      </div>
    ` : `
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${messages.map(msg => this._renderMessageCard(msg)).join('')}
      </div>
    `;
  },

  _renderMessageCard(msg) {
    const recipients = msg.recipientType === 'all' ? 'Tous les parents' :
      msg.recipientType === 'class' ? `Classe: ${this.allClasses.find(c=>c.id===msg.classId)?.name || '?'}` :
      msg.recipientType === 'individual' ? this._getStudentName(msg.studentId) :
      msg.recipientType === 'broadcast' ? '📢 Circulaire générale' : '?';

    const typeColors = {
      info: { bg: 'var(--info-bg)', color: 'var(--info)', label: 'ℹ️ Information', border: 'var(--info)' },
      warning: { bg: 'var(--warning-bg)', color: 'var(--warning)', label: '⚠️ Avertissement', border: 'var(--warning)' },
      urgent: { bg: 'var(--danger-bg)', color: 'var(--danger)', label: '🚨 Urgent', border: 'var(--danger)' },
      result: { bg: 'var(--success-bg)', color: 'var(--success)', label: '📊 Résultats', border: 'var(--success)' },
      payment: { bg: '#FEF9E7', color: '#D4AC0D', label: '💳 Paiement', border: '#D4AC0D' },
      general: { bg: 'var(--primary-50)', color: 'var(--primary)', label: '📌 Général', border: 'var(--primary)' },
    };
    const typeConfig = typeColors[msg.type] || typeColors.general;

    return `
      <div class="card" style="border-left: 4px solid ${typeConfig.border};">
        <div class="card-body" style="padding:16px;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px;">
            <div style="flex:1;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <span style="background:${typeConfig.bg};color:${typeConfig.color};
                  padding:3px 10px;border-radius:20px;font-size:0.72rem;font-weight:700;">
                  ${typeConfig.label}
                </span>
                <span style="font-size:0.75rem;color:var(--text-secondary);">
                  → ${recipients}
                </span>
              </div>
              <div style="font-weight:700;font-size:0.95rem;color:var(--text-primary);margin-bottom:6px;">
                ${UIUtils.escapeHtml(msg.subject)}
              </div>
              <div style="font-size:0.85rem;color:var(--text-secondary);line-height:1.5;
                display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                ${UIUtils.escapeHtml(msg.body)}
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div style="font-size:0.75rem;color:var(--text-secondary);">
                ${UIUtils.formatDate(msg.createdAt, true)}
              </div>
              <div style="margin-top:8px;display:flex;gap:4px;justify-content:flex-end;">
                <button class="btn btn-icon-sm btn-ghost"
                  onclick="MessagingModule.viewMessage(${msg.id})" title="Voir">👁️</button>
                <button class="btn btn-icon-sm btn-ghost"
                  onclick="MessagingModule.deleteMessage(${msg.id})"
                  style="color:var(--danger);" title="Supprimer">🗑️</button>
              </div>
            </div>
          </div>

          <!-- Infos de réception (simulée) -->
          <div style="display:flex;gap:12px;font-size:0.72rem;color:var(--text-secondary);
            padding-top:8px;border-top:1px solid var(--border-color);">
            <span>👥 ${msg.recipientCount || '?'} destinataire(s)</span>
            <span>📱 Via: ${msg.channel === 'sms' ? 'SMS' : msg.channel === 'both' ? 'App + SMS' : 'Application'}</span>
          </div>
        </div>
      </div>
    `;
  },

  renderBroadcast(container) {
    container.innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <h3 class="card-title">📢 Envoyer une circulaire</h3>
        </div>
        <div class="card-body">
          <p style="font-size:0.875rem;color:var(--text-secondary);margin-bottom:16px;">
            Une circulaire sera visible par tous les parents connectés sur l'application.
          </p>

          <div class="form-group">
            <label class="form-label">Titre de la circulaire <span class="required">*</span></label>
            <input type="text" id="bcSubject" class="form-control"
              placeholder="Ex: Réunion des parents d'élèves — 15 janvier">
          </div>

          <div class="form-group">
            <label class="form-label">Type</label>
            <select id="bcType" class="form-control">
              <option value="general">📌 Général</option>
              <option value="info">ℹ️ Information</option>
              <option value="urgent">🚨 Urgent</option>
              <option value="result">📊 Résultats scolaires</option>
              <option value="payment">💳 Frais scolaires</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Message <span class="required">*</span></label>
            <textarea id="bcBody" class="form-control" rows="5"
              placeholder="Rédigez votre message ici..."></textarea>
          </div>

          <button class="btn btn-primary w-full"
            onclick="MessagingModule.sendBroadcast()">
            📢 Envoyer à tous les parents
          </button>
        </div>
      </div>

      <!-- Circulaires précédentes -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Circulaires précédentes</h3>
        </div>
        <div id="bcList" style="padding:0;">
          ${this.allMessages.filter(m => m.recipientType === 'broadcast').length === 0 ?
            `<div class="empty-state" style="padding:32px;">
              <div class="empty-state-icon">📢</div>
              <div class="empty-state-title">Aucune circulaire</div>
            </div>` :
            this.allMessages
              .filter(m => m.recipientType === 'broadcast')
              .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
              .map(m => `
                <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);">
                  <div style="font-weight:600;font-size:0.875rem;">${UIUtils.escapeHtml(m.subject)}</div>
                  <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:2px;">
                    ${UIUtils.formatDate(m.createdAt, true)}
                  </div>
                </div>
              `).join('')
          }
        </div>
      </div>
    `;
  },

  renderStats(container) {
    const total = this.allMessages.length;
    const byType = {};
    this.allMessages.forEach(m => {
      byType[m.type || 'general'] = (byType[m.type || 'general'] || 0) + 1;
    });
    const totalRecipients = this.allMessages.reduce((s, m) => s + (m.recipientCount || 0), 0);
    const broadcasts = this.allMessages.filter(m => m.recipientType === 'broadcast').length;

    container.innerHTML = `
      <div class="grid grid-4" style="margin-bottom:20px;">
        ${[
          { label: 'Messages envoyés', value: total, icon: '📤', color: 'var(--primary)' },
          { label: 'Circulaires', value: broadcasts, icon: '📢', color: 'var(--secondary)' },
          { label: 'Total destinataires', value: totalRecipients, icon: '👥', color: 'var(--accent)' },
          { label: 'Comptes parents', value: this.allParents.length, icon: '👨‍👩‍👧', color: 'var(--success)' },
        ].map(s => `
          <div class="card" style="padding:16px;text-align:center;border-top:3px solid ${s.color};">
            <div style="font-size:1.5rem;margin-bottom:6px;">${s.icon}</div>
            <div style="font-size:1.4rem;font-weight:800;color:${s.color};">${s.value}</div>
            <div style="font-size:0.75rem;color:var(--text-secondary);">${s.label}</div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Messages par type</h3></div>
        <div class="card-body" style="padding:0;">
          ${Object.entries(byType).map(([type, count]) => {
            const labels = { info:'Information', warning:'Avertissement', urgent:'Urgent', result:'Résultats', payment:'Paiement', general:'Général', broadcast:'Circulaire' };
            const pct = total > 0 ? Math.round(count/total*100) : 0;
            return `
              <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);">
                <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                  <span style="font-size:0.875rem;font-weight:500;">${labels[type] || type}</span>
                  <span style="font-size:0.875rem;font-weight:700;">${count} (${pct}%)</span>
                </div>
                <div class="progress progress-sm">
                  <div class="progress-bar" style="width:${pct}%"></div>
                </div>
              </div>
            `;
          }).join('') || '<div class="empty-state" style="padding:24px;"><div class="empty-state-title">Aucune statistique</div></div>'}
        </div>
      </div>
    `;
  },

  showComposeModal() {
    UIUtils.createModal({
      id: 'composeModal',
      title: '✉️ Nouveau message',
      size: 'modal-lg',
      body: `
        <form onsubmit="event.preventDefault();">
          <!-- Destinataires -->
          <div class="form-group">
            <label class="form-label">Destinataires <span class="required">*</span></label>
            <select id="msgRecipientType" class="form-control"
              onchange="MessagingModule.onRecipientTypeChange(this.value)">
              <option value="all">👥 Tous les parents</option>
              <option value="class">🏫 Une classe spécifique</option>
              <option value="individual">👤 Un parent individuel</option>
              <option value="broadcast">📢 Circulaire officielle</option>
            </select>
          </div>

          <!-- Sélecteur classe (conditionnel) -->
          <div id="classSelector" style="display:none;" class="form-group">
            <label class="form-label">Classe</label>
            <select id="msgClassId" class="form-control">
              <option value="">Toutes les classes</option>
              ${this.allClasses.map(c => `<option value="${c.id}">${UIUtils.escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>

          <!-- Sélecteur élève individuel -->
          <div id="studentSelector" style="display:none;" class="form-group">
            <label class="form-label">Élève (parent destinataire)</label>
            <select id="msgStudentId" class="form-control">
              <option value="">Sélectionner un élève</option>
              ${this.allStudents.map(s => {
                const cls = this.allClasses.find(c => c.id === s.classId);
                return `<option value="${s.id}">${UIUtils.escapeHtml(s.lastName)} ${UIUtils.escapeHtml(s.firstName)} ${cls ? `(${cls.name})` : ''}</option>`;
              }).join('')}
            </select>
          </div>

          <!-- Type de message -->
          <div class="form-row">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Type de message</label>
              <select id="msgType" class="form-control">
                <option value="general">📌 Général</option>
                <option value="info">ℹ️ Information</option>
                <option value="result">📊 Résultats scolaires</option>
                <option value="payment">💳 Rappel de paiement</option>
                <option value="warning">⚠️ Avertissement</option>
                <option value="urgent">🚨 Urgent</option>
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Canal d'envoi</label>
              <select id="msgChannel" class="form-control">
                <option value="app">📱 Application uniquement</option>
                <option value="sms">💬 SMS uniquement</option>
                <option value="both">📱💬 Application + SMS</option>
              </select>
            </div>
          </div>

          <!-- Objet -->
          <div class="form-group" style="margin-top:12px;">
            <label class="form-label">Objet <span class="required">*</span></label>
            <input type="text" id="msgSubject" class="form-control"
              placeholder="Ex: Convocation — Réunion parents d'élèves">
          </div>

          <!-- Corps du message -->
          <div class="form-group">
            <label class="form-label">Message <span class="required">*</span></label>
            <textarea id="msgBody" class="form-control" rows="6"
              placeholder="Chers parents,&#10;&#10;Nous vous informons que..."></textarea>
            <div style="display:flex;justify-content:flex-end;margin-top:4px;">
              <span id="msgCharCount" style="font-size:0.72rem;color:var(--text-secondary);">0 caractère(s)</span>
            </div>
          </div>

          <!-- Modèles rapides -->
          <div style="margin-top:4px;">
            <div style="font-size:0.75rem;font-weight:700;color:var(--text-secondary);margin-bottom:6px;text-transform:uppercase;">
              Modèles rapides
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${[
                { label: 'Rappel paiement', body: 'Cher(e) Parent,\n\nNous vous rappelons que les frais de scolarité de votre enfant pour l\'année en cours sont toujours en attente de règlement.\n\nNous vous prions de bien vouloir régulariser votre situation dans les plus brefs délais en vous rapprochant du service de la scolarité.\n\nCordialement,\nLa Direction' },
                { label: 'Résultats disponibles', body: 'Cher(e) Parent,\n\nNous avons le plaisir de vous informer que les résultats de la dernière séquence de votre enfant sont disponibles sur l\'application.\n\nVous pouvez les consulter dans l\'espace parents avec votre code d\'accès.\n\nCordialement,\nLa Direction' },
                { label: 'Réunion parents', body: 'Cher(e) Parent,\n\nVous êtes cordialement invité(e) à la réunion de parents d\'élèves qui se tiendra le ______ à ______ heures dans la salle ______.\n\nVotre présence est vivement souhaitée.\n\nCordialement,\nLa Direction' },
                { label: 'Absence signalée', body: 'Cher(e) Parent,\n\nNous vous informons que votre enfant a été absent(e) le ______ sans justificatif.\n\nNous vous prions de bien vouloir nous faire parvenir un justificatif dans les 48 heures.\n\nCordialement,\nLa Direction' },
              ].map(t => `
                <button type="button" class="btn btn-ghost btn-sm"
                  style="font-size:0.72rem;"
                  onclick="MessagingModule.applyTemplate('${t.label}', \`${t.body.replace(/`/g, '')}\`)">
                  ${t.label}
                </button>
              `).join('')}
            </div>
          </div>
        </form>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('composeModal')">Annuler</button>
        <button class="btn btn-primary" onclick="MessagingModule.sendMessage()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
          Envoyer
        </button>
      `,
    });

    // Compteur de caractères
    const body = document.getElementById('msgBody');
    if (body) {
      body.addEventListener('input', () => {
        const count = document.getElementById('msgCharCount');
        if (count) count.textContent = `${body.value.length} caractère(s)`;
      });
    }
  },

  onRecipientTypeChange(type) {
    const classSelector = document.getElementById('classSelector');
    const studentSelector = document.getElementById('studentSelector');
    if (classSelector) classSelector.style.display = type === 'class' ? 'block' : 'none';
    if (studentSelector) studentSelector.style.display = type === 'individual' ? 'block' : 'none';
  },

  applyTemplate(subject, body) {
    const subjectEl = document.getElementById('msgSubject');
    const bodyEl = document.getElementById('msgBody');
    const countEl = document.getElementById('msgCharCount');
    if (subjectEl) subjectEl.value = subject;
    if (bodyEl) { bodyEl.value = body; if (countEl) countEl.textContent = `${body.length} caractère(s)`; }
  },

  async sendMessage() {
    const recipientType = document.getElementById('msgRecipientType')?.value || 'all';
    const classId = parseInt(document.getElementById('msgClassId')?.value) || null;
    const studentId = parseInt(document.getElementById('msgStudentId')?.value) || null;
    const type = document.getElementById('msgType')?.value || 'general';
    const channel = document.getElementById('msgChannel')?.value || 'app';
    const subject = document.getElementById('msgSubject')?.value?.trim() || '';
    const body = document.getElementById('msgBody')?.value?.trim() || '';

    if (!subject || !body) {
      UIUtils.showToast('Champs requis', 'L\'objet et le message sont obligatoires', 'warning');
      return;
    }

    // Calculer le nombre de destinataires
    let recipientCount = 0;
    if (recipientType === 'all') {
      recipientCount = this.allParents.length;
    } else if (recipientType === 'class' && classId) {
      const classStudentIds = this.allStudents.filter(s => s.classId === classId).map(s => s.id);
      recipientCount = this.allParents.filter(p => classStudentIds.includes(p.studentId)).length;
    } else if (recipientType === 'individual' && studentId) {
      recipientCount = this.allParents.filter(p => p.studentId === studentId).length;
    } else if (recipientType === 'broadcast') {
      recipientCount = this.allParents.length;
    }

    try {
      const msgData = {
        recipientType, classId, studentId, type, channel,
        subject, body, recipientCount,
        status: 'sent',
        sentBy: AppState.school?.name || 'Administration',
      };

      if (!SchoolDB.STORES.MESSAGING) SchoolDB.STORES.MESSAGING = 'messaging';
      await SchoolDB.add(SchoolDB.STORES.MESSAGING, msgData);

      this.allMessages = await SchoolDB.getAll(SchoolDB.STORES.MESSAGING);

      UIUtils.closeModal('composeModal');
      UIUtils.showToast('✅ Message envoyé', `Message envoyé à ${recipientCount} parent(s)`, 'success');

      // Rafraîchir la vue courante
      const content = document.getElementById('messagingTabContent');
      if (content) this.switchTab(this.currentTab, null);

    } catch (e) {
      console.error('Erreur envoi:', e);
      UIUtils.showToast('Erreur', 'Impossible d\'envoyer le message', 'error');
    }
  },

  async sendBroadcast() {
    const subject = document.getElementById('bcSubject')?.value?.trim() || '';
    const body = document.getElementById('bcBody')?.value?.trim() || '';
    const type = document.getElementById('bcType')?.value || 'general';

    if (!subject || !body) {
      UIUtils.showToast('', 'L\'objet et le message sont requis', 'warning');
      return;
    }

    try {
      if (!SchoolDB.STORES.MESSAGING) SchoolDB.STORES.MESSAGING = 'messaging';
      await SchoolDB.add(SchoolDB.STORES.MESSAGING, {
        recipientType: 'broadcast', type, subject, body,
        channel: 'app', recipientCount: this.allParents.length,
        status: 'sent', sentBy: AppState.school?.name || 'Administration',
      });

      this.allMessages = await SchoolDB.getAll(SchoolDB.STORES.MESSAGING);
      UIUtils.showToast('✅ Circulaire envoyée', `Visible par tous les ${this.allParents.length} parent(s)`, 'success');

      // Reset form
      if (document.getElementById('bcSubject')) document.getElementById('bcSubject').value = '';
      if (document.getElementById('bcBody')) document.getElementById('bcBody').value = '';

      this.renderBroadcast(document.getElementById('messagingTabContent'));
    } catch (e) {
      UIUtils.showToast('Erreur', 'Impossible d\'envoyer', 'error');
    }
  },

  async viewMessage(id) {
    const msg = this.allMessages.find(m => m.id === id);
    if (!msg) return;
    UIUtils.createModal({
      id: 'viewMsgModal',
      title: UIUtils.escapeHtml(msg.subject),
      size: 'modal-md',
      body: `
        <div style="background:var(--gray-50);border-radius:10px;padding:14px;margin-bottom:14px;">
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.8rem;color:var(--text-secondary);">
            <span>📅 ${UIUtils.formatDate(msg.createdAt, true)}</span>
            <span>👥 ${msg.recipientCount || 0} destinataire(s)</span>
            <span>📱 ${msg.channel === 'sms' ? 'SMS' : msg.channel === 'both' ? 'App + SMS' : 'Application'}</span>
          </div>
        </div>
        <div style="font-size:0.9rem;line-height:1.7;white-space:pre-wrap;color:var(--text-primary);">
          ${UIUtils.escapeHtml(msg.body)}
        </div>
      `,
      footer: `<button class="btn btn-ghost" onclick="UIUtils.closeModal('viewMsgModal')">Fermer</button>`,
    });
  },

  async deleteMessage(id) {
    UIUtils.showConfirm('Supprimer ce message?', 'Cette action est irréversible.',
      async () => {
        if (!SchoolDB.STORES.MESSAGING) SchoolDB.STORES.MESSAGING = 'messaging';
        await SchoolDB.delete(SchoolDB.STORES.MESSAGING, id);
        this.allMessages = this.allMessages.filter(m => m.id !== id);
        const content = document.getElementById('messagingTabContent');
        if (content) this.switchTab(this.currentTab, null);
        UIUtils.showToast('Supprimé', '', 'success', 2000);
      }, 'Supprimer', 'danger'
    );
  },

  _getStudentName(studentId) {
    const s = this.allStudents.find(st => st.id === studentId);
    return s ? `${s.lastName} ${s.firstName}` : 'Élève inconnu';
  },
};

// ============================================================
// MODULE GESTION DES COMPTES ENSEIGNANTS (dans Paramètres)
// ============================================================
const TeacherAccountsModule = {
  async renderInSettings(container) {
    const [teachers, accounts] = await Promise.all([
      SchoolDB.getAll(SchoolDB.STORES.TEACHERS),
      this._getAccounts(),
    ]);

    container.innerHTML = `
      <div class="card" style="margin-top:24px;">
        <div class="card-header">
          <h3 class="card-title">📱 Accès Mobile Enseignants</h3>
          <button class="btn btn-primary btn-sm" onclick="TeacherAccountsModule.showCreateModal()">
            + Créer accès
          </button>
        </div>
        <div class="card-body" style="padding:0;">
          <div style="padding:12px 16px;background:var(--info-bg);border-bottom:1px solid var(--border-color);">
            <div style="font-size:0.8rem;color:var(--info);">
              💡 Les enseignants accèdent à <strong>${window.location.origin}/enseignant.html</strong>
              avec leur identifiant et code PIN. Ils ne voient que leurs classes et matières.
            </div>
          </div>
          ${accounts.length === 0 ?
            `<div class="empty-state" style="padding:32px;">
              <div class="empty-state-icon">📱</div>
              <div class="empty-state-title">Aucun accès créé</div>
              <div class="empty-state-text">Créez des accès pour permettre aux enseignants de saisir les notes depuis leur mobile</div>
            </div>` :
            `<table class="table">
              <thead><tr><th>Enseignant</th><th>Identifiant</th><th>PIN</th><th>Statut</th><th>Actions</th></tr></thead>
              <tbody>
                ${accounts.map(a => {
                  const t = teachers.find(t => t.id === a.teacherId);
                  return `
                    <tr>
                      <td style="font-weight:500;">${t ? `${t.firstName} ${t.lastName}` : '?'}</td>
                      <td><code style="font-size:0.8rem;background:var(--gray-100);padding:2px 8px;border-radius:4px;">${UIUtils.escapeHtml(a.loginId)}</code></td>
                      <td><code style="font-size:0.8rem;background:var(--gray-100);padding:2px 8px;border-radius:4px;">${UIUtils.escapeHtml(a.pin)}</code></td>
                      <td>${UIUtils.badge(a.active ? 'Actif' : 'Inactif', a.active ? 'badge-success' : 'badge-gray')}</td>
                      <td>
                        <div style="display:flex;gap:4px;">
                          <button class="btn btn-ghost btn-sm"
                            onclick="TeacherAccountsModule.toggleAccount(${a.id}, ${!a.active})">
                            ${a.active ? '🔒 Désactiver' : '🔓 Activer'}
                          </button>
                          <button class="btn btn-ghost btn-sm" style="color:var(--danger);"
                            onclick="TeacherAccountsModule.deleteAccount(${a.id})">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>`
          }
        </div>
      </div>
    `;
  },

  async _getAccounts() {
    try {
      if (!SchoolDB.STORES.TEACHER_ACCOUNTS) SchoolDB.STORES.TEACHER_ACCOUNTS = 'teacher_accounts';
      return await SchoolDB.getAll(SchoolDB.STORES.TEACHER_ACCOUNTS);
    } catch (e) { return []; }
  },

  async showCreateModal() {
    const teachers = await SchoolDB.getAll(SchoolDB.STORES.TEACHERS);
    UIUtils.createModal({
      id: 'teacherAccModal',
      title: '📱 Créer accès enseignant',
      size: 'modal-sm',
      body: `
        <div class="form-group">
          <label class="form-label">Enseignant <span class="required">*</span></label>
          <select id="taTeacherId" class="form-control">
            <option value="">Sélectionner</option>
            ${teachers.map(t => `<option value="${t.id}">${t.firstName} ${t.lastName} — ${t.speciality || ''}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Identifiant de connexion <span class="required">*</span></label>
          <input type="text" id="taLoginId" class="form-control" placeholder="Ex: prof.maths01">
          <div class="form-hint">L'enseignant utilisera cet identifiant pour se connecter</div>
        </div>
        <div class="form-group">
          <label class="form-label">Code PIN <span class="required">*</span></label>
          <input type="text" id="taPin" class="form-control" placeholder="Ex: 1234" maxlength="8">
          <div class="form-hint">4 à 8 chiffres recommandés</div>
        </div>
        <div style="background:var(--info-bg);border-radius:8px;padding:12px;font-size:0.8rem;color:var(--info);margin-top:4px;">
          🔗 Lien d'accès: <strong>${window.location.origin}/enseignant.html</strong>
        </div>
      `,
      footer: `
        <button class="btn btn-ghost" onclick="UIUtils.closeModal('teacherAccModal')">Annuler</button>
        <button class="btn btn-primary" onclick="TeacherAccountsModule.createAccount()">Créer l'accès</button>
      `,
    });
  },

  async createAccount() {
    const teacherId = parseInt(document.getElementById('taTeacherId')?.value) || null;
    const loginId = document.getElementById('taLoginId')?.value?.trim() || '';
    const pin = document.getElementById('taPin')?.value?.trim() || '';

    if (!teacherId || !loginId || !pin) {
      UIUtils.showToast('', 'Tous les champs sont requis', 'warning'); return;
    }

    try {
      if (!SchoolDB.STORES.TEACHER_ACCOUNTS) SchoolDB.STORES.TEACHER_ACCOUNTS = 'teacher_accounts';
      await SchoolDB.add(SchoolDB.STORES.TEACHER_ACCOUNTS, { teacherId, loginId, pin, active: true });
      UIUtils.closeModal('teacherAccModal');
      UIUtils.showToast('✅ Accès créé', `L'enseignant peut maintenant se connecter sur /enseignant.html`, 'success');
      // Rafraîchir
      const container = document.getElementById('teacherAccountsSection');
      if (container) await this.renderInSettings(container);
    } catch (e) {
      if (e.name === 'ConstraintError') UIUtils.showToast('Identifiant existant', 'Cet identifiant est déjà utilisé', 'error');
      else UIUtils.showToast('Erreur', 'Impossible de créer l\'accès', 'error');
    }
  },

  async toggleAccount(id, newState) {
    try {
      if (!SchoolDB.STORES.TEACHER_ACCOUNTS) SchoolDB.STORES.TEACHER_ACCOUNTS = 'teacher_accounts';
      const acc = await SchoolDB.get(SchoolDB.STORES.TEACHER_ACCOUNTS, id);
      if (acc) await SchoolDB.put(SchoolDB.STORES.TEACHER_ACCOUNTS, { ...acc, active: newState });
      UIUtils.showToast('', `Accès ${newState ? 'activé' : 'désactivé'}`, 'success', 2000);
      const container = document.getElementById('teacherAccountsSection');
      if (container) await this.renderInSettings(container);
    } catch (e) { UIUtils.showToast('Erreur', '', 'error'); }
  },

  async deleteAccount(id) {
    UIUtils.showConfirm('Supprimer cet accès?', 'L\'enseignant ne pourra plus se connecter.',
      async () => {
        if (!SchoolDB.STORES.TEACHER_ACCOUNTS) SchoolDB.STORES.TEACHER_ACCOUNTS = 'teacher_accounts';
        await SchoolDB.delete(SchoolDB.STORES.TEACHER_ACCOUNTS, id);
        const container = document.getElementById('teacherAccountsSection');
        if (container) await this.renderInSettings(container);
      }, 'Supprimer', 'danger'
    );
  },
};

window.MessagingModule = MessagingModule;
window.TeacherAccountsModule = TeacherAccountsModule;
