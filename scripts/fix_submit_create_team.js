const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('docs/index.html');
let content = fs.readFileSync(targetFile, 'utf8');

const startTag = '    async function submitCreateTeam() {';
const endTag = '    // --- FLUXO 2.1: ENTRAR EM TIME VIA CONVITE / QR CODE (US03) ---';

const startIndex = content.indexOf(startTag);
const endIndex = content.indexOf(endTag);

if (startIndex === -1 || endIndex === -1) {
  console.error('Indices not found!');
  process.exit(1);
}

const correctFunction = `    async function submitCreateTeam() {
      const name = document.getElementById('newTeamNameInput').value.trim();
      if (!name) {
        showToast('Digite um nome para o seu time.');
        return;
      }

      const db = getDB();
      const headers = { 'Content-Type': 'application/json' };
      if (db.authToken) {
        headers['Authorization'] = \`Bearer \${db.authToken}\`;
      }

      const teamSettings = readTeamSettingsFromModalUI();
      if (editingTeamSettingsMode) {
        const curTeam = db.currentTeam || name;
        syncTeamSettingsPoliciesAndAutomations(db, curTeam, db.currentTeamId, teamSettings);
        savePersistentTeamSettings(name, db.currentTeamId, teamSettings, db);
        saveDB(db, false);
        closeModal('modalCreateTeam');
        renderProjectMembersTab(false);
        renderTimeline();
        renderDashboard();
        showToast(\`Configurações da equipe "\${curTeam}" (\${teamSettings.weeklyCapacityHours}h/sem) salvas!\`);
        return;
      }

      showToast('Criando time...');

      try {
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
        }

        if (!db.teams) db.teams = [];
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
      }
    }

`;

content = content.slice(0, startIndex) + correctFunction + content.slice(endIndex);
fs.writeFileSync(targetFile, content, 'utf8');
console.log('Fixed submitCreateTeam successfully!');
