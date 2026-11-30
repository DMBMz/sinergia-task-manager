const fs = require('fs');
const path = require('path');

const indexPath = path.resolve('docs/index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const jsImplementation = `
    // =========================================================================
    // SPRINT 3 EXTRA: GESTÃO FINANCEIRA EXECUTIVA & PRODUTIVIDADE GAMIFICADA
    // =========================================================================

    function isUserAdminOrManager() {
      if (typeof getCurrentUserTeamRole !== 'function') return true;
      const role = getCurrentUserTeamRole();
      return role === 'ADMIN' || role === 'EDIT' || role === 'MANAGER';
    }

    function isUserAdmin() {
      if (typeof getCurrentUserTeamRole !== 'function') return true;
      return getCurrentUserTeamRole() === 'ADMIN';
    }

    function updateProjectFinancesTabVisibility() {
      const btn = document.getElementById('tabBtnProjectFinances');
      const isAllowed = isUserAdminOrManager();
      if (btn) {
        btn.style.display = isAllowed ? 'inline-flex' : 'none';
      }
    }

    // Atualização de Navegação entre as 4 Abas do Projeto
    function switchProjectTab(tab) {
      if (tab === 'finances' && !isUserAdminOrManager()) {
        showToast('Acesso restrito: Apenas Gerente e Administrador podem acessar a área Financeira.');
        tab = 'planning';
      }

      activeProjectTab = tab;

      const tabs = ['planning', 'members', 'productivity', 'finances'];
      tabs.forEach(t => {
        const btn = document.getElementById('tabBtnProject' + t.charAt(0).toUpperCase() + t.slice(1));
        const content = document.getElementById('project' + t.charAt(0).toUpperCase() + t.slice(1) + 'TabContent');
        if (btn) {
          if (t === tab) {
            btn.classList.add('active');
          } else {
            btn.classList.remove('active');
          }
        }
        if (content) {
          content.style.display = (t === tab) ? 'block' : 'none';
        }
      });

      if (tab === 'planning') {
        renderTimeline();
        if (typeof renderOnda3PlanningView === 'function') renderOnda3PlanningView();
        renderProjectWorkload();
      } else if (tab === 'members') {
        renderProjectMembersTab();
      } else if (tab === 'productivity') {
        renderProjectProductivityTab();
      } else if (tab === 'finances') {
        renderProjectFinancesTab();
      }

      updateProjectMembersCountBadge();
      updateProjectFinancesTabVisibility();
    }

    // -------------------------------------------------------------------------
    // MÓDULO FINANCEIRO: DADOS E CÁLCULOS
    // -------------------------------------------------------------------------
    function getTeamFinances(db, teamKey) {
      if (!db.teamFinances) db.teamFinances = {};
      const key = (teamKey || 'Meu Time').toLowerCase().trim();
      if (!db.teamFinances[key]) {
        db.teamFinances[key] = {
          budget: db.currentProjectBudget || 35000,
          fixedCosts: [
            { id: 'fc-1', title: 'Infraestrutura Cloud & Servidores', category: 'Infraestrutura', amount: 1500 },
            { id: 'fc-2', title: 'Licenças de Software & Ferramentas', category: 'Software/Licença', amount: 950 }
          ],
          memberRates: {},
          taskCosts: {}
        };
      }
      return db.teamFinances[key];
    }

    function getDefaultRateForRole(role) {
      const r = String(role || '').toUpperCase();
      if (r === 'ADMIN') return 140; // R$ 140/h Admin
      if (r === 'EDIT' || r === 'MANAGER') return 110; // R$ 110/h Gerente
      return 65; // R$ 65/h Membro padrão
    }

    function renderProjectFinancesTab() {
      if (!isUserAdminOrManager()) {
        showToast('Acesso restrito ao Financeiro.');
        switchProjectTab('planning');
        return;
      }

      const db = getDB();
      const teamName = db.currentTeam || 'Meu Time';
      const teamKey = teamName.toLowerCase().trim();
      const finances = getTeamFinances(db, teamKey);
      const tasks = (db.tasks || []).filter(t => isTaskInCurrentTeam(t, db));

      // 1. Obter lista de colaboradores reais do time
      let members = (typeof projectMembersCache !== 'undefined' && Array.isArray(projectMembersCache) && projectMembersCache.length > 0)
        ? [...projectMembersCache]
        : (typeof getTeamMembersList === 'function' ? getTeamMembersList(db) : []);

      if (members.length === 0 && db.currentUser) {
        members.push({
          name: db.currentUser.name || 'Você',
          role: getCurrentUserTeamRole() || 'ADMIN',
          avatar: db.currentUser.avatar
        });
      }

      // 2. Mapear horas alocadas por membro
      const memberHoursMap = {};
      tasks.forEach(t => {
        const hrs = parseFloat(t.effortHours) || 2;
        const assignee = String(t.assignee || t.assigneeName || 'Equipe').trim();
        memberHoursMap[assignee] = (memberHoursMap[assignee] || 0) + hrs;
      });

      // 3. Calcular custos por colaborador
      let totalTeamLaborCost = 0;
      const employeesContainer = document.getElementById('financesEmployeesListContainer');
      if (employeesContainer) {
        employeesContainer.innerHTML = members.map(m => {
          const mName = m.name || 'Colaborador';
          const mRole = m.role || 'VIEW';
          const configuredRate = (finances.memberRates && finances.memberRates[mName] && finances.memberRates[mName].hourlyRate)
            ? parseFloat(finances.memberRates[mName].hourlyRate)
            : getDefaultRateForRole(mRole);

          const hrs = memberHoursMap[mName] || 0;
          const cost = hrs * configuredRate;
          totalTeamLaborCost += cost;

          const isAdm = mRole === 'ADMIN';
          const isMgr = mRole === 'EDIT' || mRole === 'MANAGER';
          const roleBadgeColor = isAdm ? '#2563EB' : (isMgr ? '#8B5CF6' : '#64748B');
          const roleLabel = isAdm ? 'Administrador' : (isMgr ? 'Gerente' : 'Membro');
          const avatarSrc = resolveUserPhoto(mName, m.avatar || m.avatarUrl);

          return \`
            <div style="display: flex; justify-content: space-between; align-items: center; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px 12px; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1;">
                <img src="\${avatarSrc}" style="width: 38px; height: 38px; border-radius: 50%; object-fit: cover; border: 1.5px solid \${roleBadgeColor}; flex-shrink: 0;">
                <div style="min-width: 0;">
                  <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <strong style="font-size: 12.5px; color: #0F172A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${escapeHtml(mName)}</strong>
                    <span style="font-size: 9px; font-weight: 700; color: #FFFFFF; background: \${roleBadgeColor}; padding: 1px 6px; border-radius: 9999px;">\${roleLabel}</span>
                  </div>
                  <span style="font-size: 10.5px; color: #64748B;">Taxa: <strong>R$ \${configuredRate.toFixed(2)}/h</strong> • \${hrs}h alocadas</span>
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <div style="text-align: right;">
                  <strong style="font-size: 13.5px; color: #047857;">R$ \${cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                  <span style="font-size: 9px; color: #64748B; display: block;">custo total</span>
                </div>
                <button type="button" onclick="openEditMemberRateModal('\${escapeHtml(mName)}', \${configuredRate}, '\${mRole}')" title="Editar remuneração/taxa" style="background: #EFF6FF; border: 1px solid #BFDBFE; color: #1D4ED8; border-radius: 6px; padding: 4px 8px; font-size: 10px; font-weight: 700; cursor: pointer;">
                  ✏️ Taxa
                </button>
              </div>
            </div>
          \`;
        }).join('');
      }

      const totalTeamCostBadge = document.getElementById('financesTotalTeamCostBadge');
      if (totalTeamCostBadge) {
        totalTeamCostBadge.innerText = \`Total: R$ \${totalTeamLaborCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\`;
      }

      // 4. Calcular custos das Tasks
      let totalTasksDirectCost = 0;
      const tasksContainer = document.getElementById('financesTasksListContainer');
      if (tasksContainer) {
        if (tasks.length === 0) {
          tasksContainer.innerHTML = '<div style="text-align: center; padding: 16px; font-size: 11px; color: #64748B;">Nenhuma tarefa cadastrada para o time atual.</div>';
        } else {
          tasksContainer.innerHTML = tasks.slice(0, 15).map(t => {
            const taskId = t.id;
            const directCost = (finances.taskCosts && finances.taskCosts[taskId] !== undefined)
              ? parseFloat(finances.taskCosts[taskId])
              : (parseFloat(t.cost) || 0);

            totalTasksDirectCost += directCost;
            const effort = parseFloat(t.effortHours) || 2;
            const assigneeName = String(t.assignee || t.assigneeName || 'Equipe').trim();
            const memberRate = (finances.memberRates && finances.memberRates[assigneeName] && finances.memberRates[assigneeName].hourlyRate)
              ? parseFloat(finances.memberRates[assigneeName].hourlyRate)
              : 65;
            const laborCost = effort * memberRate;
            const taskTotal = directCost + laborCost;

            return \`
              <div style="display: flex; justify-content: space-between; align-items: center; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 8px 12px; gap: 8px;">
                <div style="min-width: 0; flex: 1;">
                  <strong style="font-size: 12px; color: #0F172A; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${escapeHtml(t.title)}</strong>
                  <span style="font-size: 10px; color: #64748B;">\${escapeHtml(assigneeName)} • \${effort}h • Direto: R$ \${directCost.toFixed(2)}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                  <div style="text-align: right;">
                    <strong style="font-size: 12.5px; color: #1E293B;">R$ \${taskTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                    <span style="font-size: 9px; color: #64748B; display: block;">total task</span>
                  </div>
                  <button type="button" onclick="openEditTaskCostModal('\${escapeHtml(taskId)}', '\${escapeHtml(t.title)}', \${directCost})" title="Definir custo direto da tarefa" style="background: #EFF6FF; border: 1px solid #BFDBFE; color: #1D4ED8; border-radius: 6px; padding: 4px 7px; font-size: 10px; font-weight: 700; cursor: pointer;">
                    ✏️ Custo
                  </button>
                </div>
              </div>
            \`;
          }).join('');
        }
      }

      const totalTasksBadge = document.getElementById('financesTotalTasksCostBadge');
      if (totalTasksBadge) {
        totalTasksBadge.innerText = \`Total Direto: R$ \${totalTasksDirectCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\`;
      }

      // 5. Custos Fixos do Projeto
      let totalFixedCosts = 0;
      const fixedContainer = document.getElementById('financesFixedCostsListContainer');
      if (fixedContainer) {
        const list = Array.isArray(finances.fixedCosts) ? finances.fixedCosts : [];
        if (list.length === 0) {
          fixedContainer.innerHTML = '<div style="text-align: center; padding: 12px; font-size: 11px; color: #64748B;">Nenhum custo fixo registrado. Toque em "+ Novo Custo".</div>';
        } else {
          fixedContainer.innerHTML = list.map(item => {
            const amt = parseFloat(item.amount) || 0;
            totalFixedCosts += amt;
            return \`
              <div style="display: flex; justify-content: space-between; align-items: center; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 7px 10px;">
                <div>
                  <strong style="font-size: 11.5px; color: #0F172A;">\${escapeHtml(item.title)}</strong>
                  <span style="font-size: 9.5px; color: #64748B; display: block;">\${escapeHtml(item.category || 'Geral')}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <strong style="font-size: 12px; color: #B45309;">R$ \${amt.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                  <button type="button" onclick="deleteFixedCost('\${item.id}')" title="Excluir" style="background: none; border: none; color: #EF4444; font-size: 13px; cursor: pointer; padding: 2px;">✕</button>
                </div>
              </div>
            \`;
          }).join('');
        }
      }

      // 6. Atualização Consolidada dos KPIs
      const budget = parseFloat(finances.budget) || 35000;
      const grandTotalCost = totalTeamLaborCost + totalTasksDirectCost + totalFixedCosts;
      const balance = budget - grandTotalCost;
      const burnRate = budget > 0 ? Math.round((grandTotalCost / budget) * 100) : 0;

      const kpiBudget = document.getElementById('financesKpiBudget');
      const kpiActual = document.getElementById('financesKpiActual');
      const kpiBalance = document.getElementById('financesKpiBalance');
      const kpiBurnBadge = document.getElementById('financesKpiBurnBadge');
      const kpiBurnBar = document.getElementById('financesKpiBurnBar');

      if (kpiBudget) kpiBudget.innerText = \`R$ \${budget.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\`;
      if (kpiActual) kpiActual.innerText = \`R$ \${grandTotalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\`;
      if (kpiBalance) {
        kpiBalance.innerText = \`R$ \${balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\`;
        kpiBalance.style.color = balance >= 0 ? '#10B981' : '#EF4444';
      }
      if (kpiBurnBadge) {
        kpiBurnBadge.innerText = \`\${burnRate}%\`;
        kpiBurnBadge.style.color = burnRate > 100 ? '#EF4444' : (burnRate > 80 ? '#F59E0B' : '#10B981');
      }
      if (kpiBurnBar) {
        kpiBurnBar.style.width = \`\${Math.min(100, burnRate)}%\`;
        kpiBurnBar.style.background = burnRate > 100 ? '#EF4444' : (burnRate > 80 ? '#F59E0B' : '#10B981');
      }
    }

    // CRUD DE ORÇAMENTO E CUSTOS
    function openSetProjectBudgetModal() {
      const db = getDB();
      const teamKey = (db.currentTeam || 'Meu Time').toLowerCase().trim();
      const finances = getTeamFinances(db, teamKey);
      const input = document.getElementById('inputProjectBudgetValue');
      if (input) input.value = finances.budget || 35000;
      const modal = document.getElementById('modalSetProjectBudget');
      if (modal) modal.style.display = 'flex';
    }

    function closeSetProjectBudgetModal() {
      const modal = document.getElementById('modalSetProjectBudget');
      if (modal) modal.style.display = 'none';
    }

    function saveProjectBudgetModal() {
      const input = document.getElementById('inputProjectBudgetValue');
      const val = parseFloat(input?.value);
      if (isNaN(val) || val < 0) {
        showToast('Informe um valor de orçamento válido.');
        return;
      }
      const db = getDB();
      const teamKey = (db.currentTeam || 'Meu Time').toLowerCase().trim();
      const finances = getTeamFinances(db, teamKey);
      finances.budget = val;
      db.currentProjectBudget = val;
      saveDB(db, false);
      closeSetProjectBudgetModal();
      renderProjectFinancesTab();
      showToast('Orçamento do projeto atualizado com sucesso!');
    }

    function openAddFixedCostModal() {
      const titleInput = document.getElementById('inputFixedCostTitle');
      const amountInput = document.getElementById('inputFixedCostAmount');
      if (titleInput) titleInput.value = '';
      if (amountInput) amountInput.value = '';
      const modal = document.getElementById('modalAddFixedCost');
      if (modal) modal.style.display = 'flex';
    }

    function closeAddFixedCostModal() {
      const modal = document.getElementById('modalAddFixedCost');
      if (modal) modal.style.display = 'none';
    }

    function saveAddFixedCostModal() {
      const title = document.getElementById('inputFixedCostTitle')?.value.trim();
      const category = document.getElementById('inputFixedCostCategory')?.value || 'Operacional';
      const amount = parseFloat(document.getElementById('inputFixedCostAmount')?.value);

      if (!title) {
        showToast('Informe a descrição do custo.');
        return;
      }
      if (isNaN(amount) || amount <= 0) {
        showToast('Informe um valor positivo para o custo.');
        return;
      }

      const db = getDB();
      const teamKey = (db.currentTeam || 'Meu Time').toLowerCase().trim();
      const finances = getTeamFinances(db, teamKey);
      if (!Array.isArray(finances.fixedCosts)) finances.fixedCosts = [];

      finances.fixedCosts.push({
        id: 'fc-' + Date.now(),
        title,
        category,
        amount,
        createdAt: new Date().toISOString()
      });

      saveDB(db, false);
      closeAddFixedCostModal();
      renderProjectFinancesTab();
      showToast('Custo do projeto adicionado com sucesso!');
    }

    function deleteFixedCost(costId) {
      if (!confirm('Deseja remover este custo do projeto?')) return;
      const db = getDB();
      const teamKey = (db.currentTeam || 'Meu Time').toLowerCase().trim();
      const finances = getTeamFinances(db, teamKey);
      if (Array.isArray(finances.fixedCosts)) {
        finances.fixedCosts = finances.fixedCosts.filter(c => c.id !== costId);
        saveDB(db, false);
        renderProjectFinancesTab();
        showToast('Custo removido com sucesso.');
      }
    }

    function openEditMemberRateModal(memberName, currentRate, role) {
      const targetInput = document.getElementById('editMemberRateTargetName');
      const rateInput = document.getElementById('inputMemberHourlyRate');
      const sub = document.getElementById('editMemberRateSubtitle');

      if (targetInput) targetInput.value = memberName;
      if (rateInput) rateInput.value = currentRate;
      if (sub) sub.innerText = \`Definir remuneração/hora para \${memberName} (\${role || 'Membro'})\`;

      const modal = document.getElementById('modalEditMemberRate');
      if (modal) modal.style.display = 'flex';
    }

    function closeEditMemberRateModal() {
      const modal = document.getElementById('modalEditMemberRate');
      if (modal) modal.style.display = 'none';
    }

    function saveEditMemberRateModal() {
      const memberName = document.getElementById('editMemberRateTargetName')?.value;
      const rate = parseFloat(document.getElementById('inputMemberHourlyRate')?.value);

      if (!memberName || isNaN(rate) || rate < 0) {
        showToast('Informe uma taxa por hora válida.');
        return;
      }

      const db = getDB();
      const teamKey = (db.currentTeam || 'Meu Time').toLowerCase().trim();
      const finances = getTeamFinances(db, teamKey);
      if (!finances.memberRates) finances.memberRates = {};
      finances.memberRates[memberName] = {
        hourlyRate: rate,
        updatedAt: new Date().toISOString()
      };

      saveDB(db, false);
      closeEditMemberRateModal();
      renderProjectFinancesTab();
      showToast(\`Remuneração de \${memberName} atualizada para R$ \${rate.toFixed(2)}/h!\`);
    }

    function openEditTaskCostModal(taskId, taskTitle, currentCost) {
      const targetInput = document.getElementById('editTaskCostTargetId');
      const costInput = document.getElementById('inputTaskDirectCost');
      const sub = document.getElementById('editTaskCostSubtitle');

      if (targetInput) targetInput.value = taskId;
      if (costInput) costInput.value = currentCost || 0;
      if (sub) sub.innerText = \`Definir despesas diretas para a tarefa: "\${taskTitle}"\`;

      const modal = document.getElementById('modalEditTaskCost');
      if (modal) modal.style.display = 'flex';
    }

    function closeEditTaskCostModal() {
      const modal = document.getElementById('modalEditTaskCost');
      if (modal) modal.style.display = 'none';
    }

    function saveEditTaskCostModal() {
      const taskId = document.getElementById('editTaskCostTargetId')?.value;
      const cost = parseFloat(document.getElementById('inputTaskDirectCost')?.value);

      if (!taskId || isNaN(cost) || cost < 0) {
        showToast('Informe um custo direto válido.');
        return;
      }

      const db = getDB();
      const teamKey = (db.currentTeam || 'Meu Time').toLowerCase().trim();
      const finances = getTeamFinances(db, teamKey);
      if (!finances.taskCosts) finances.taskCosts = {};
      finances.taskCosts[taskId] = cost;

      // Também grava na task se ela estiver no array
      if (Array.isArray(db.tasks)) {
        const t = db.tasks.find(x => x.id === taskId);
        if (t) t.cost = cost;
      }

      saveDB(db, false);
      closeEditTaskCostModal();
      renderProjectFinancesTab();
      showToast('Custo da tarefa atualizado com sucesso!');
    }

    // GERAÇÃO DE RELATÓRIO PDF FINANCEIRO
    function exportProjectFinancesPdf() {
      if (!isUserAdminOrManager()) {
        showToast('Acesso restrito ao relatório financeiro.');
        return;
      }

      const db = getDB();
      const teamName = db.currentTeam || 'Meu Time';
      const teamKey = teamName.toLowerCase().trim();
      const finances = getTeamFinances(db, teamKey);
      const tasks = (db.tasks || []).filter(t => isTaskInCurrentTeam(t, db));
      const curUser = db.currentUser || { name: 'Gestor' };

      // Dados de membros
      let members = (typeof projectMembersCache !== 'undefined' && Array.isArray(projectMembersCache) && projectMembersCache.length > 0)
        ? [...projectMembersCache]
        : (typeof getTeamMembersList === 'function' ? getTeamMembersList(db) : []);

      const memberHoursMap = {};
      tasks.forEach(t => {
        const hrs = parseFloat(t.effortHours) || 2;
        const assignee = String(t.assignee || t.assigneeName || 'Equipe').trim();
        memberHoursMap[assignee] = (memberHoursMap[assignee] || 0) + hrs;
      });

      let totalTeamCost = 0;
      const memberRows = members.map(m => {
        const mName = m.name || 'Colaborador';
        const mRole = m.role || 'VIEW';
        const rate = (finances.memberRates && finances.memberRates[mName] && finances.memberRates[mName].hourlyRate)
          ? parseFloat(finances.memberRates[mName].hourlyRate)
          : getDefaultRateForRole(mRole);
        const hrs = memberHoursMap[mName] || 0;
        const cost = hrs * rate;
        totalTeamCost += cost;
        const roleLabel = mRole === 'ADMIN' ? 'Administrador' : ((mRole === 'EDIT' || mRole === 'MANAGER') ? 'Gerente' : 'Membro');
        return \`
          <tr>
            <td><strong>\${escapeHtml(mName)}</strong></td>
            <td><span style="background:#E2E8F0;padding:2px 6px;border-radius:4px;font-size:10px;">\${roleLabel}</span></td>
            <td>\${hrs}h</td>
            <td>R$ \${rate.toFixed(2)}/h</td>
            <td style="font-weight:bold;color:#047857;">R$ \${cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
          </tr>
        \`;
      }).join('');

      let totalTasksCost = 0;
      const taskRows = tasks.map(t => {
        const direct = (finances.taskCosts && finances.taskCosts[t.id] !== undefined)
          ? parseFloat(finances.taskCosts[t.id])
          : (parseFloat(t.cost) || 0);
        totalTasksCost += direct;
        const hrs = parseFloat(t.effortHours) || 2;
        const aName = String(t.assignee || t.assigneeName || 'Equipe').trim();
        const rate = (finances.memberRates && finances.memberRates[aName] && finances.memberRates[aName].hourlyRate)
          ? parseFloat(finances.memberRates[aName].hourlyRate)
          : 65;
        const total = direct + (hrs * rate);
        return \`
          <tr>
            <td><strong>\${escapeHtml(t.title)}</strong></td>
            <td>\${escapeHtml(aName)}</td>
            <td>\${hrs}h</td>
            <td>R$ \${direct.toFixed(2)}</td>
            <td style="font-weight:bold;">R$ \${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
          </tr>
        \`;
      }).join('');

      let totalFixed = 0;
      const fixedRows = (finances.fixedCosts || []).map(f => {
        const amt = parseFloat(f.amount) || 0;
        totalFixed += amt;
        return \`
          <tr>
            <td><strong>\${escapeHtml(f.title)}</strong></td>
            <td>\${escapeHtml(f.category || 'Geral')}</td>
            <td style="font-weight:bold;color:#B45309;">R$ \${amt.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
          </tr>
        \`;
      }).join('');

      const budget = parseFloat(finances.budget) || 35000;
      const grandTotal = totalTeamCost + totalTasksCost + totalFixed;
      const balance = budget - grandTotal;
      const burn = budget > 0 ? Math.round((grandTotal / budget) * 100) : 0;

      const printableHtml = \`
        <div style="padding: 10px 4px;">
          <!-- Header do PDF -->
          <div style="border-bottom: 2px solid #0F172A; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
              <h2 style="font-size: 20px; font-weight: 900; color: #0F172A; margin: 0;">Sinergia Task Manager</h2>
              <h4 style="font-size: 13px; font-weight: 700; color: #2563EB; margin: 2px 0 0 0;">Relatório Financeiro Executivo do Projeto</h4>
              <span style="font-size: 11px; color: #64748B;">Equipe / Projeto: <strong>\${escapeHtml(teamName)}</strong></span>
            </div>
            <div style="text-align: right; font-size: 10.5px; color: #64748B;">
              <div>Data: <strong>\${new Date().toLocaleDateString('pt-BR')}</strong></div>
              <div>Gerado por: <strong>\${escapeHtml(curUser.name)} (\${getCurrentUserTeamRole()})</strong></div>
            </div>
          </div>

          <!-- Cards de Resumo -->
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px;">
            <div style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; text-align: center;">
              <span style="font-size: 10px; color: #64748B; text-transform: uppercase; font-weight: 700; display: block;">Orçamento Total</span>
              <strong style="font-size: 15px; color: #0F172A;">R$ \${budget.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; text-align: center;">
              <span style="font-size: 10px; color: #64748B; text-transform: uppercase; font-weight: 700; display: block;">Custo Total</span>
              <strong style="font-size: 15px; color: #047857;">R$ \${grandTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; text-align: center;">
              <span style="font-size: 10px; color: #64748B; text-transform: uppercase; font-weight: 700; display: block;">Saldo Restante</span>
              <strong style="font-size: 15px; color: \${balance >= 0 ? '#10B981' : '#EF4444'};">R$ \${balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; text-align: center;">
              <span style="font-size: 10px; color: #64748B; text-transform: uppercase; font-weight: 700; display: block;">Consumo (Burn)</span>
              <strong style="font-size: 15px; color: #2563EB;">\${burn}%</strong>
            </div>
          </div>

          <!-- Tabela 1: Equipe e Remuneração -->
          <h4 style="font-size: 12.5px; font-weight: 800; color: #0F172A; margin: 14px 0 6px 0;">1. Custos de Mão de Obra (Gerente, Admin e Membros)</h4>
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px;">
            <thead>
              <tr style="background: #F1F5F9; border-bottom: 2px solid #CBD5E1; text-align: left;">
                <th style="padding: 6px;">Colaborador</th>
                <th style="padding: 6px;">Papel</th>
                <th style="padding: 6px;">Horas</th>
                <th style="padding: 6px;">Taxa Horária</th>
                <th style="padding: 6px;">Total</th>
              </tr>
            </thead>
            <tbody>
              \${memberRows}
              <tr style="background: #F8FAFC; font-weight: bold; border-top: 1.5px solid #CBD5E1;">
                <td colspan="4" style="padding: 6px; text-align: right;">Subtotal Equipe:</td>
                <td style="padding: 6px; color: #047857;">R$ \${totalTeamCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
              </tr>
            </tbody>
          </table>

          <!-- Tabela 2: Tarefas -->
          <h4 style="font-size: 12.5px; font-weight: 800; color: #0F172A; margin: 14px 0 6px 0;">2. Custos Alocados nas Tarefas</h4>
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px;">
            <thead>
              <tr style="background: #F1F5F9; border-bottom: 2px solid #CBD5E1; text-align: left;">
                <th style="padding: 6px;">Tarefa</th>
                <th style="padding: 6px;">Responsável</th>
                <th style="padding: 6px;">Esforço</th>
                <th style="padding: 6px;">Custo Direto</th>
                <th style="padding: 6px;">Custo Total</th>
              </tr>
            </thead>
            <tbody>
              \${taskRows || '<tr><td colspan="5" style="padding:6px;text-align:center;">Nenhuma tarefa cadastrada.</td></tr>'}
            </tbody>
          </table>

          <!-- Tabela 3: Custos Fixos -->
          <h4 style="font-size: 12.5px; font-weight: 800; color: #0F172A; margin: 14px 0 6px 0;">3. Custos Fixos e Operacionais do Projeto</h4>
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 18px;">
            <thead>
              <tr style="background: #F1F5F9; border-bottom: 2px solid #CBD5E1; text-align: left;">
                <th style="padding: 6px;">Descrição</th>
                <th style="padding: 6px;">Categoria</th>
                <th style="padding: 6px;">Valor</th>
              </tr>
            </thead>
            <tbody>
              \${fixedRows || '<tr><td colspan="3" style="padding:6px;text-align:center;">Nenhum custo fixo registrado.</td></tr>'}
              <tr style="background: #F8FAFC; font-weight: bold; border-top: 1.5px solid #CBD5E1;">
                <td colspan="2" style="padding: 6px; text-align: right;">Subtotal Fixos:</td>
                <td style="padding: 6px; color: #B45309;">R$ \${totalFixed.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
              </tr>
            </tbody>
          </table>

          <!-- Assinaturas -->
          <div style="display: flex; justify-content: space-between; margin-top: 36px; padding-top: 12px;">
            <div style="border-top: 1px solid #64748B; width: 42%; text-align: center; font-size: 10.5px; color: #334155; padding-top: 4px;">
              <strong>Gerente / Administrador Responsável</strong><br>
              \${escapeHtml(curUser.name)}
            </div>
            <div style="border-top: 1px solid #64748B; width: 42%; text-align: center; font-size: 10.5px; color: #334155; padding-top: 4px;">
              <strong>Validação da Diretoria / PMO</strong><br>
              Sinergia Enterprise Governance
            </div>
          </div>
        </div>
      \`;

      const area = document.getElementById('financesPdfPrintableArea');
      if (area) area.innerHTML = printableHtml;

      const modal = document.getElementById('modalFinancesPdfPreview');
      if (modal) modal.style.display = 'flex';
    }

    function closeFinancesPdfModal() {
      const modal = document.getElementById('modalFinancesPdfPreview');
      if (modal) modal.style.display = 'none';
    }

    function triggerNativePrintPdf() {
      const area = document.getElementById('financesPdfPrintableArea');
      if (!area) return;

      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(\`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Relatório Financeiro Executivo - Sinergia</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #0F172A; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #E2E8F0; padding: 6px 8px; font-size: 11px; }
              @media print {
                body { padding: 0; }
                button { display: none !important; }
              }
            </style>
          </head>
          <body>
            \${area.innerHTML}
            <script>
              window.onload = function() { window.print(); };
            <\/script>
          </body>
          </html>
        \`);
        printWindow.document.close();
      } else {
        window.print();
      }
    }

    // -------------------------------------------------------------------------
    // MÓDULO PRODUTIVIDADE: USUÁRIOS REAIS, GAMIFICAÇÃO & ANONIMATO CONFIGURÁVEL
    // -------------------------------------------------------------------------
    function getTeamProductivitySettings(db, teamKey) {
      if (!db.teamProductivitySettings) db.teamProductivitySettings = {};
      const key = (teamKey || 'Meu Time').toLowerCase().trim();
      if (!db.teamProductivitySettings[key]) {
        db.teamProductivitySettings[key] = {
          isAnonymous: false
        };
      }
      return db.teamProductivitySettings[key];
    }

    function toggleProductivityAnonymity() {
      if (!isUserAdmin()) {
        showToast('Apenas o Administrador pode alternar a visibilidade pública/anônima do ranking.');
        return;
      }
      const db = getDB();
      const teamKey = (db.currentTeam || 'Meu Time').toLowerCase().trim();
      const settings = getTeamProductivitySettings(db, teamKey);
      settings.isAnonymous = !settings.isAnonymous;
      saveDB(db, false);
      renderProjectProductivityTab();
      showToast(settings.isAnonymous
        ? 'Modo Anônimo ativado para o time! Os nomes estão protegidos.'
        : 'Modo Público ativado! Nomes e avatares visíveis para o time.');
    }

    function renderProjectProductivityTab() {
      const db = getDB();
      const teamName = db.currentTeam || 'Meu Time';
      const teamKey = teamName.toLowerCase().trim();
      const settings = getTeamProductivitySettings(db, teamKey);
      const isAnon = !!settings.isAnonymous;
      const amIAdmin = isUserAdmin();
      const curUserName = (db.currentUser?.name) || 'Você';

      // 1. Atualizar painel de controle do Admin
      const adminControl = document.getElementById('adminProductivityPrivacyControl');
      const privacyLabel = document.getElementById('prodPrivacyStatusLabel');
      const btnToggle = document.getElementById('btnToggleProdAnonymity');
      const anonNotice = document.getElementById('memberAnonNoticeBanner');

      if (adminControl) adminControl.style.display = amIAdmin ? 'block' : 'none';
      if (anonNotice) anonNotice.style.display = (!amIAdmin && isAnon) ? 'flex' : 'none';

      if (privacyLabel && btnToggle) {
        if (isAnon) {
          privacyLabel.innerHTML = '<span style="color:#D97706;font-weight:700;">Modo Anônimo ativo:</span> Nomes e fotos protegidos para o time.';
          btnToggle.innerText = 'Tornar Público';
          btnToggle.style.background = '#10B981';
        } else {
          privacyLabel.innerHTML = '<span style="color:#2563EB;font-weight:700;">Modo Público ativo:</span> Nomes visíveis para toda a equipe.';
          btnToggle.innerText = 'Tornar Anônimo';
          btnToggle.style.background = '#2563EB';
        }
      }

      // 2. Obter membros reais do time
      let members = (typeof projectMembersCache !== 'undefined' && Array.isArray(projectMembersCache) && projectMembersCache.length > 0)
        ? [...projectMembersCache]
        : (typeof getTeamMembersList === 'function' ? getTeamMembersList(db) : []);

      if (members.length === 0 && db.currentUser) {
        members.push({
          name: db.currentUser.name || 'Você',
          role: getCurrentUserTeamRole() || 'ADMIN',
          avatar: db.currentUser.avatar
        });
      }

      const teamBadge = document.getElementById('prodTeamSummaryBadge');
      if (teamBadge) teamBadge.innerText = \`\${members.length} colaboradores\`;

      // 3. Obter tarefas do time
      const tasks = (db.tasks || []).filter(t => isTaskInCurrentTeam(t, db));

      // 4. Calcular métricas individuais por membro
      let globalCompleted = 0;
      let globalOnTime = 0;
      let globalComplexityBonus = 0;

      const scoredMembers = members.map(m => {
        const mName = m.name || 'Membro';
        const userTasks = tasks.filter(t => isTaskAssignedToUser(t, { name: mName }));
        const completedTasks = userTasks.filter(t => t.status === 'COMPLETED' || t.status === 'DONE' || t.completed);

        let onTimeCount = 0;
        let lateCount = 0;
        let complexityBonus = 0;

        completedTasks.forEach(t => {
          // Verifica se foi concluída no prazo
          const isLate = !!t.isLate;
          if (!isLate) {
            onTimeCount++;
          } else {
            lateCount++;
          }

          // Bônus por complexidade
          const p = String(t.priority || '').toUpperCase();
          if (p.includes('URG') || p === 'CRITICAL' || p === 'URGENTE') {
            complexityBonus += 35;
          } else if (p.includes('ALT') || p === 'HIGH' || p === 'ALTA') {
            complexityBonus += 25;
          } else if (p.includes('MÉD') || p.includes('MED') || p === 'MEDIUM') {
            complexityBonus += 15;
          } else {
            complexityBonus += 5;
          }

          // Bônus por horas de esforço entregues
          const effort = parseFloat(t.effortHours) || 2;
          complexityBonus += Math.round(effort * 3);
        });

        globalCompleted += completedTasks.length;
        globalOnTime += onTimeCount;
        globalComplexityBonus += complexityBonus;

        // Pontuação: 50 pts por tarefa no prazo, 20 pts se concluída com atraso + bônus de complexidade
        const totalPoints = (onTimeCount * 50) + (lateCount * 20) + complexityBonus;
        const onTimeRate = completedTasks.length > 0 ? Math.round((onTimeCount / completedTasks.length) * 100) : 100;

        return {
          member: m,
          name: mName,
          role: m.role || 'VIEW',
          completedCount: completedTasks.length,
          onTimeCount,
          lateCount,
          complexityBonus,
          totalPoints,
          onTimeRate
        };
      });

      // 5. Ordenar por pontuação decrescente
      scoredMembers.sort((a, b) => b.totalPoints - a.totalPoints);

      // 6. Atualizar estatísticas globais
      const statCompleted = document.getElementById('prodStatTotalCompleted');
      const statOnTime = document.getElementById('prodStatOnTimeRate');
      const statBonus = document.getElementById('prodStatComplexityBonus');

      if (statCompleted) statCompleted.innerText = globalCompleted;
      if (statOnTime) {
        const rate = globalCompleted > 0 ? Math.round((globalOnTime / globalCompleted) * 100) : 100;
        statOnTime.innerText = \`\${rate}%\`;
      }
      if (statBonus) statBonus.innerText = \`+\${globalComplexityBonus} pts\`;

      // 7. Renderizar cards do Ranking
      const container = document.getElementById('projectProductivityLeaderboardContainer');
      if (!container) return;

      if (scoredMembers.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 24px; color: #64748B;">Nenhum membro ativo no time.</div>';
        return;
      }

      const medals = ['🥇', '🥈', '🥉'];
      const maxScore = scoredMembers[0].totalPoints || 100;

      container.innerHTML = scoredMembers.map((item, idx) => {
        const isSelf = (item.name.toLowerCase() === curUserName.toLowerCase());
        const medal = idx < 3 ? medals[idx] : \`#\${idx + 1}\`;

        let displayName = item.name;
        let avatarSrc = resolveUserPhoto(item.name, item.member.avatar || item.member.avatarUrl);

        if (isAnon && !amIAdmin) {
          displayName = isSelf ? \`Colaborador #\${idx + 1} (Você)\` : \`Colaborador #\${idx + 1}\`;
          avatarSrc = \`data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'%3E%3Crect width='128' height='128' rx='64' fill='%2364748B'/%3E%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='44' fill='%23FFFFFF'%3E#\${idx + 1}%3C/text%3E%3C/svg%3E\`;
        }

        const barWidth = maxScore > 0 ? Math.min(100, Math.round((item.totalPoints / maxScore) * 100)) : 10;
        const roleLabel = item.role === 'ADMIN' ? 'Admin' : ((item.role === 'EDIT' || item.role === 'MANAGER') ? 'Gerente' : 'Membro');

        return \`
          <div style="background: #FFFFFF; border: 1.5px solid \${isSelf ? '#2563EB' : '#E2E8F0'}; border-radius: 12px; padding: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); \${isSelf ? 'background: #F8FAFC;' : ''}">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                <span style="font-size: 22px; width: 28px; text-align: center; flex-shrink: 0;">\${medal}</span>
                <img src="\${avatarSrc}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 1.5px solid #2563EB; flex-shrink: 0;">
                <div style="min-width: 0;">
                  <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <strong style="font-size: 13px; color: #0F172A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${escapeHtml(displayName)}</strong>
                    \${(!isAnon || amIAdmin) ? \`<span style="font-size: 9px; font-weight: 700; color: #475569; background: #E2E8F0; padding: 1px 5px; border-radius: 4px;">\${roleLabel}</span>\` : ''}
                    \${isSelf && !isAnon ? '<span style="font-size: 9px; font-weight: 800; color: #2563EB; background: #EFF6FF; padding: 1px 6px; border-radius: 9999px;">Você</span>' : ''}
                  </div>
                  <span style="font-size: 10.5px; color: #64748B;">\${item.completedCount} concluídas • \${item.onTimeCount} no prazo (\${item.onTimeRate}%)</span>
                </div>
              </div>
              <div style="text-align: right; flex-shrink: 0;">
                <strong style="font-size: 16px; color: #2563EB; display: block;">\${item.totalPoints} pts</strong>
                <span style="font-size: 9.5px; color: #8B5CF6; font-weight: 700;">+\${item.complexityBonus} bônus</span>
              </div>
            </div>

            <!-- Barra de Progresso Visual de Produtividade -->
            <div style="width: 100%; height: 5px; background: #F1F5F9; border-radius: 9999px; overflow: hidden;">
              <div style="width: \${barWidth}%; height: 100%; background: linear-gradient(90deg, #3B82F6, #10B981); border-radius: 9999px;"></div>
            </div>
          </div>
        \`;
      }).join('');
    }

    // Redirecionamento amigável das funções antigas de toolbar
    function openFinancesModal() {
      if (!isUserAdminOrManager()) {
        showToast('Acesso restrito: Apenas Gerente e Administrador podem ver o Financeiro.');
        return;
      }
      switchProjectTab('finances');
    }

    function openProductivityModal() {
      switchProjectTab('productivity');
    }
`;

// Insert the JS implementation right above </script>
html = html.replace('</body>', `<script>${jsImplementation}</script>\n</body>`);

// Also update switchScreen('project-planning') to ensure permissions and visibility are updated
const oldSwitchProjCall = `if (typeof renderProjectWorkload === 'function') renderProjectWorkload();`;
const newSwitchProjCall = `if (typeof renderProjectWorkload === 'function') renderProjectWorkload();
      if (typeof updateProjectFinancesTabVisibility === 'function') updateProjectFinancesTabVisibility();`;

if (html.includes(oldSwitchProjCall)) {
  html = html.replace(oldSwitchProjCall, newSwitchProjCall);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('JavaScript for Finances and Productivity injected into docs/index.html successfully!');
