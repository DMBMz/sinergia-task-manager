const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('docs/index.html');
let content = fs.readFileSync(targetFile, 'utf8');

const anchor = `    function readTeamSettingsFromModalUI() {
      const aiEl = document.getElementById('newTeamPolicyAiToggle');
      const accEl = document.getElementById('newTeamPolicyAcceptToggle');
      const dagEl = document.getElementById('newTeamPolicyDagBlockToggle');
      const autoEl = document.getElementById('newTeamPolicyAutoUrgentToggle');
      return {
        description: (document.getElementById('newTeamDescInput')?.value || '').trim() || 'Projeto Sinergia',
        weeklyCapacityHours: parseInt(document.getElementById('newTeamWeeklyHoursSelect')?.value || '40', 10) || 40,
        sprintCycle: document.getElementById('newTeamSprintCycleSelect')?.value || 'BIWEEKLY',
        defaultInviteRole: document.getElementById('newTeamDefaultRoleSelect')?.value || 'EDIT',
        aiAutoAssign: aiEl ? Boolean(aiEl.checked) : false,
        requireAssignmentAccept: accEl ? Boolean(accEl.checked) : false,
        blockPendingDependencies: dagEl ? Boolean(dagEl.checked) : true,
        autoUrgentNotify: autoEl ? Boolean(autoEl.checked) : true
      };
    }`;

const functionsToAdd = `
    function syncTeamSettingsPoliciesAndAutomations(db, teamName, teamId, teamSettings) {
      if (!db || !teamSettings) return;
      savePersistentTeamSettings(teamName, teamId, teamSettings, db);
      currentInviteRole = teamSettings.defaultInviteRole || 'EDIT';

      const tKey = String(teamId || teamName || db.currentTeamId || db.currentTeam || 'default').trim().toLowerCase();
      const defaultRuleId = 'auto-default-' + tKey;
      if (!Array.isArray(db.automationRules)) db.automationRules = [];

      if (teamSettings.autoUrgentNotify === false) {
        db.automationRules = db.automationRules.filter(r => {
          if (!r) return false;
          const rId = String(r.id || '');
          if (rId === 'auto-001' || rId === defaultRuleId || r._isDefaultPreset) return false;
          return true;
        });
      } else {
        if (typeof ensureDefaultAutomationRules === 'function') {
          ensureDefaultAutomationRules(db);
        }
      }

      if (teamSettings.blockPendingDependencies === false && Array.isArray(db.tasks)) {
        db.tasks.forEach(t => {
          if (isTaskInCurrentTeam(t, db) && t.status === 'BLOCKED') {
            t.status = 'PENDING';
          }
        });
      }
    }

    function openEditCurrentTeamSettings() {
      const db = getDB();
      const teamName = db.currentTeam || 'Meu Time';
      const settings = getTeamSettings(db, teamName);
      editingTeamSettingsMode = true;

      const titleEl = document.getElementById('createTeamModalTitle');
      const subEl = document.getElementById('createTeamModalSubtitle');
      const btnEl = document.getElementById('btnSubmitCreateTeamModal');
      if (titleEl) titleEl.innerText = '⚙️ Configurações: ' + teamName;
      if (subEl) subEl.innerText = 'Ajuste a capacidade semanal, ciclo de Sprint e políticas da equipe:';
      if (btnEl) btnEl.innerText = 'Salvar Configurações da Equipe';

      const nameIn = document.getElementById('newTeamNameInput');
      if (nameIn) nameIn.value = teamName;
      const descIn = document.getElementById('newTeamDescInput');
      if (descIn) descIn.value = settings.description || '';
      const whSel = document.getElementById('newTeamWeeklyHoursSelect');
      if (whSel) whSel.value = String(settings.weeklyCapacityHours || 40);
      const scSel = document.getElementById('newTeamSprintCycleSelect');
      if (scSel) scSel.value = settings.sprintCycle || 'BIWEEKLY';
      const drSel = document.getElementById('newTeamDefaultRoleSelect');
      if (drSel) drSel.value = settings.defaultInviteRole || 'EDIT';

      const aiCb = document.getElementById('newTeamPolicyAiToggle');
      if (aiCb) aiCb.checked = Boolean(settings.aiAutoAssign);
      const accCb = document.getElementById('newTeamPolicyAcceptToggle');
      if (accCb) accCb.checked = Boolean(settings.requireAssignmentAccept);
      const dagCb = document.getElementById('newTeamPolicyDagBlockToggle');
      if (dagCb) dagCb.checked = Boolean(settings.blockPendingDependencies);
      const autoCb = document.getElementById('newTeamPolicyAutoUrgentToggle');
      if (autoCb) autoCb.checked = Boolean(settings.autoUrgentNotify);

      document.getElementById('modalCreateTeam').style.display = 'flex';
    }

    function openCreateTeamModal() {
      editingTeamSettingsMode = false;
      const titleEl = document.getElementById('createTeamModalTitle');
      const subEl = document.getElementById('createTeamModalSubtitle');
      const btnEl = document.getElementById('btnSubmitCreateTeamModal');
      if (titleEl) titleEl.innerText = 'Criar & Configurar Novo Time';
      if (subEl) subEl.innerText = 'Defina o nome e as configurações base do seu time ou projeto:';
      if (btnEl) btnEl.innerText = 'Criar e Começar';
      const nameIn = document.getElementById('newTeamNameInput');
      if (nameIn) nameIn.value = '';
      const descIn = document.getElementById('newTeamDescInput');
      if (descIn) descIn.value = '';
      const whSel = document.getElementById('newTeamWeeklyHoursSelect');
      if (whSel) whSel.value = '40';
      const scSel = document.getElementById('newTeamSprintCycleSelect');
      if (scSel) scSel.value = 'BIWEEKLY';
      const drSel = document.getElementById('newTeamDefaultRoleSelect');
      if (drSel) drSel.value = 'EDIT';
      ['newTeamPolicyAiToggle', 'newTeamPolicyAcceptToggle', 'newTeamPolicyDagBlockToggle', 'newTeamPolicyAutoUrgentToggle'].forEach(id => {
        const cb = document.getElementById(id);
        if (cb) cb.checked = true;
      });
      document.getElementById('modalCreateTeam').style.display = 'flex';
      const input = document.getElementById('newTeamNameInput');
      if (input) input.focus();
    }`;

// Also improve submitCreateTeam with robust offline-first fallback
const oldSubmitStart = `      showToast('Criando time no PostgreSQL...');

      try {
        const res = await apiFetch('/teams', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name, ownerUserId: db.currentUser?.id })
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showToast(data.error || 'Erro ao criar time no banco.');
          return;
        }`;

const newSubmitStart = `      showToast('Criando time...');

      let teamData = null;
      try {
        const ownerUserId = db.currentUser?.id || 'user-admin';
        const res = await apiFetch('/teams', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name, description: teamSettings.description, ownerUserId })
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.success && data.team) {
            teamData = data.team;
          }
        }
      } catch (e) {
        console.warn('[Teams] Falha remota na criacao de time, criando localmente:', e);
      }

      if (!teamData) {
        teamData = {
          id: 'proj-local-' + Date.now(),
          name: name,
          description: teamSettings.description || '',
          role: 'ADMIN'
        };
      }`;

const oldSubmitRemainder = `        if (!db.teams) db.teams = [];
        if (!db.teams.includes(data.team.name)) {
          db.teams.push(data.team.name);
        }
        if (!db.userTeams) db.userTeams = [];
        if (!db.userTeams.some(t => t.id === data.team.id)) {
          db.userTeams.push(data.team);
        }
        db.currentTeam = data.team.name;
        db.currentTeamId = data.team.id;
        const newTeamKey = (data.team.id || data.team.name).toLowerCase().trim();
        const creatorOnlyList = db.currentUser ? [{
          id: db.currentUser.id || 'user-current',
          name: db.currentUser.name || 'Você',
          email: db.currentUser.email || '',
          role: 'ADMIN',
          avatarUrl: db.currentUser.avatar || db.currentUser.avatarUrl || DEFAULT_PLACEHOLDER_AVATAR
        }] : [];
        if (!db.teamMembersByTeam) db.teamMembersByTeam = {};
        db.teamMembersByTeam[data.team.name] = creatorOnlyList;
        db.teamMembersByTeam[newTeamKey] = creatorOnlyList;
        db.teamUsers = creatorOnlyList;
        db.allUsers = creatorOnlyList;
        projectMembersCache = [...creatorOnlyList];
        cachedAvailableUsers = [...creatorOnlyList];

        closeModal('modalCreateTeam');
        syncTeamSettingsPoliciesAndAutomations(db, data.team.name, data.team.id, teamSettings);
        saveDB(db, false);
        showToast(\`Time "\${data.team.name}" criado com sucesso (\${teamSettings.weeklyCapacityHours}h/sem)!\`);
        switchScreen('dashboard', null);
        setTimeout(() => syncWithBackend(true), 200);
      } catch (e) {
        console.error('[Teams Error]', e);
        showToast('Erro de conexão ao criar time no banco.');
      }`;

const newSubmitRemainder = `        if (!db.teams) db.teams = [];
        if (!db.teams.includes(teamData.name)) {
          db.teams.push(teamData.name);
        }
        if (!db.userTeams) db.userTeams = [];
        if (!db.userTeams.some(t => t.id === teamData.id || t.name.toLowerCase() === teamData.name.toLowerCase())) {
          db.userTeams.push(teamData);
        }
        db.currentTeam = teamData.name;
        db.currentTeamId = teamData.id;
        const newTeamKey = (teamData.id || teamData.name).toLowerCase().trim();
        const creatorOnlyList = [{
          id: db.currentUser?.id || 'user-admin',
          name: db.currentUser?.name || 'Você',
          email: db.currentUser?.email || '',
          role: 'ADMIN',
          avatarUrl: db.currentUser?.avatar || db.currentUser?.avatarUrl || DEFAULT_PLACEHOLDER_AVATAR
        }];
        if (!db.teamMembersByTeam) db.teamMembersByTeam = {};
        db.teamMembersByTeam[teamData.name] = creatorOnlyList;
        db.teamMembersByTeam[newTeamKey] = creatorOnlyList;
        db.teamUsers = creatorOnlyList;
        db.allUsers = creatorOnlyList;
        projectMembersCache = [...creatorOnlyList];
        cachedAvailableUsers = [...creatorOnlyList];

        closeModal('modalCreateTeam');
        syncTeamSettingsPoliciesAndAutomations(db, teamData.name, teamData.id, teamSettings);
        saveDB(db, false);
        showToast(\`Time "\${teamData.name}" criado com sucesso!\`);
        switchScreen('dashboard', null);
        if (typeof renderDashboard === 'function') renderDashboard();
        setTimeout(() => syncWithBackend(true), 200);
      } catch (e) {
        console.error('[Teams Error]', e);
        showToast('Erro ao processar criação de time.');
      }`;

if (!content.includes(anchor)) {
  console.error('Anchor not found!');
  process.exit(1);
}

content = content.replace(anchor, anchor + '\n' + functionsToAdd);

if (!content.includes(oldSubmitStart)) {
  console.error('oldSubmitStart not found!');
  process.exit(1);
}
content = content.replace(oldSubmitStart, newSubmitStart);

if (!content.includes(oldSubmitRemainder)) {
  console.error('oldSubmitRemainder not found!');
  process.exit(1);
}
content = content.replace(oldSubmitRemainder, newSubmitRemainder);

fs.writeFileSync(targetFile, content, 'utf8');
console.log('Target file updated successfully!');
