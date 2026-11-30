const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('docs/index.html');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Add isTaskAssignedToUser right after isTagInCurrentTeam
const tagSearch = 'window.isTagInCurrentTeam = isTagInCurrentTeam;';
const isTaskAssignedFunction = `window.isTagInCurrentTeam = isTagInCurrentTeam;

    function isTaskAssignedToUser(t, user) {
      if (!t) return false;
      if (!user) return true;

      const uName = String(user.name || '').trim().toLowerCase();
      const uId = String(user.id || '').trim().toLowerCase();
      const uEmail = String(user.email || '').trim().toLowerCase();

      const tAssignee = String(t.assignee || t.assigneeName || '').trim().toLowerCase();
      const tAssigneeId = String(t.assigneeId || '').trim().toLowerCase();

      if (uId && tAssigneeId && uId === tAssigneeId) return true;
      if (uName && tAssignee && (uName === tAssignee || tAssignee.includes(uName) || uName.includes(tAssignee))) return true;
      if (uEmail && (tAssignee === uEmail || tAssigneeId === uEmail)) return true;

      const tCreator = String(t.creatorName || t.createdBy || '').trim().toLowerCase();
      const tCreatorId = String(t.creatorId || '').trim().toLowerCase();
      if (!tAssignee && !tAssigneeId) {
        if (uId && tCreatorId && uId === tCreatorId) return true;
        if (uName && tCreator && (uName === tCreator || tCreator.includes(uName))) return true;
      }

      return false;
    }
    window.isTaskAssignedToUser = isTaskAssignedToUser;`;

if (!content.includes(tagSearch)) {
  console.error('isTagInCurrentTeam anchor not found!');
  process.exit(1);
}
content = content.replace(tagSearch, isTaskAssignedFunction);

// 2. Update renderTaskList to scope dynamic priority to currentUser
const oldDynamicSort = `      // Se a Priorização Dinâmica IA estiver ATIVA, reordena as tarefas pelo Índice de Complexidade Multivariável e Urgência
      if (isDynamicPriorityActive) {
        pendingTasks = [...pendingTasks].sort((a, b) => {
          if (a.isCritical && !b.isCritical) return -1;
          if (!a.isCritical && b.isCritical) return 1;
          const scoreA = (typeof calculateTaskComplexityScore === 'function') ? calculateTaskComplexityScore(a).score : 1;
          const scoreB = (typeof calculateTaskComplexityScore === 'function') ? calculateTaskComplexityScore(b).score : 1;
          if (scoreB !== scoreA) return scoreB - scoreA;
          const dueA = getTaskDueTimestamp(a) || Infinity;
          const dueB = getTaskDueTimestamp(b) || Infinity;
          return dueA - dueB;
        });
      }`;

const newDynamicSort = `      // Se a Priorização Dinâmica IA estiver ATIVA, filtra e reordena apenas as tarefas do usuário em questão
      if (isDynamicPriorityActive) {
        const curUser = db.currentUser;
        if (curUser) {
          pendingTasks = pendingTasks.filter(t => isTaskAssignedToUser(t, curUser));
        }
        pendingTasks = [...pendingTasks].sort((a, b) => {
          if (a.isCritical && !b.isCritical) return -1;
          if (!a.isCritical && b.isCritical) return 1;
          const scoreA = (typeof calculateTaskComplexityScore === 'function') ? calculateTaskComplexityScore(a).score : 1;
          const scoreB = (typeof calculateTaskComplexityScore === 'function') ? calculateTaskComplexityScore(b).score : 1;
          if (scoreB !== scoreA) return scoreB - scoreA;
          const dueA = getTaskDueTimestamp(a) || Infinity;
          const dueB = getTaskDueTimestamp(b) || Infinity;
          return dueA - dueB;
        });
      }`;

if (!content.includes(oldDynamicSort)) {
  console.error('oldDynamicSort not found!');
  process.exit(1);
}
content = content.replace(oldDynamicSort, newDynamicSort);

// 3. Update empty state when pendingTasks.length === 0 in renderTaskList
const oldEmptyPending = `      if (pendingTasks.length === 0) {
        if (allTeamTasks.length === 0) {`;

const newEmptyPending = `      if (pendingTasks.length === 0) {
        if (isDynamicPriorityActive) {
          container.innerHTML = \`
            <div style="text-align: center; padding: 24px 16px; background: #FFFFFF; border: 1px dashed #BFDBFE; border-radius: 14px; margin: 0 16px 8px 16px;">
              <div style="display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 50%; background: #EFF6FF; color: #2563EB; margin-bottom: 8px;">
                \${ICONS.zap(22, '#2563EB')}
              </div>
              <strong style="font-size: 13px; color: #1E293B; display: block;">Nenhuma tarefa atribuída a \${escapeHtml(db.currentUser?.name || 'você')}</strong>
              <p style="font-size: 11px; color: #64748B; margin-top: 4px;">A Priorização Dinâmica IA está considerando exclusivamente o seu usuário. Atribua tarefas para você para ver o ranking!</p>
            </div>
          \`;
        } else if (allTeamTasks.length === 0) {`;

if (!content.includes(oldEmptyPending)) {
  console.error('oldEmptyPending not found!');
  process.exit(1);
}
content = content.replace(oldEmptyPending, newEmptyPending);

// 4. Update dynamicScoreBadge in createTaskCardElement
const oldBadgeBlock = `      let dynamicScoreBadge = '';
      if (isDynamicPriorityActive && !isCompleted && typeof calculateTaskComplexityScore === 'function') {
        const cScore = calculateTaskComplexityScore(task);
        dynamicScoreBadge = \`<span class="badge" style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; font-size: 8.5px; font-weight: 800; padding: 1px 6px; border-radius: 9999px;" title="\${cScore.details}">\${ICONS.zap(10, '#2563EB')} Score IA \${cScore.score}</span>\`;
      }`;

const newBadgeBlock = `      let dynamicScoreBadge = '';
      if (isDynamicPriorityActive && !isCompleted && typeof calculateTaskComplexityScore === 'function') {
        const isMine = typeof isTaskAssignedToUser === 'function' ? isTaskAssignedToUser(task, db.currentUser) : true;
        if (isMine) {
          const cScore = calculateTaskComplexityScore(task);
          dynamicScoreBadge = \`<span class="badge" style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; font-size: 8.5px; font-weight: 800; padding: 1px 6px; border-radius: 9999px;" title="\${cScore.details}">\${ICONS.zap(10, '#2563EB')} Score IA \${cScore.score}</span>\`;
        }
      }`;

if (!content.includes(oldBadgeBlock)) {
  console.error('oldBadgeBlock not found!');
  process.exit(1);
}
content = content.replace(oldBadgeBlock, newBadgeBlock);

// 5. Update openNightlyDigestModal to scope to currentUser
const oldNightlyStart = `      const db = getDB();
      const allTeamTasks = (db.tasks || []).filter(t => isTaskInCurrentTeam(t, db));
      const completedTodayList = allTeamTasks.filter(t => t.status === 'COMPLETED');
      const completedToday = completedTodayList.length;

      const pendingList = allTeamTasks.filter(t => t.status !== 'COMPLETED');
      const pendingTomorrow = pendingList.length;`;

const newNightlyStart = `      const db = getDB();
      const allTeamTasks = (db.tasks || []).filter(t => isTaskInCurrentTeam(t, db));
      const curUser = db.currentUser;
      const userTasks = curUser ? allTeamTasks.filter(t => isTaskAssignedToUser(t, curUser)) : allTeamTasks;
      const completedTodayList = userTasks.filter(t => t.status === 'COMPLETED');
      const completedToday = completedTodayList.length;

      const pendingList = userTasks.filter(t => t.status !== 'COMPLETED');
      const pendingTomorrow = pendingList.length;`;

if (!content.includes(oldNightlyStart)) {
  console.error('oldNightlyStart not found!');
  process.exit(1);
}
content = content.replace(oldNightlyStart, newNightlyStart);

// 6. Update toast in toggleDynamicPrioritization
const oldToast = `showToast(isDynamicPriorityActive ? ' Priorização Dinâmica IA Ativada!' : 'Priorização padrão reativada.');`;
const newToast = `showToast(isDynamicPriorityActive ? '⚡ Priorização Dinâmica IA Ativada (Suas Tarefas)!' : 'Priorização padrão reativada.');`;
if (content.includes(oldToast)) {
  content = content.replace(oldToast, newToast);
}

fs.writeFileSync(targetFile, content, 'utf8');
console.log('Successfully updated docs/index.html with user-specific dynamic prioritization!');
