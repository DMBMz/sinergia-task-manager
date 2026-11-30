const fs = require('fs');
const path = require('path');

const indexPath = path.resolve('docs/index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// 1. UPDATE SEGMENTED TABS IN SCREEN-PROJECT-PLANNING
const oldSegmentedTabs = `        <!-- Segmented Tabs: Planejamento vs Membros do Time -->
        <div style="padding: 0 16px 12px 16px;">
          <div style="display: flex; background: #F1F5F9; border-radius: 12px; padding: 3px; gap: 4px; border: 1px solid var(--border);">
            <button type="button" id="tabBtnProjectPlanning" class="proj-tab-btn active" onclick="switchProjectTab('planning')" style="flex: 1; padding: 8px 6px; border: none; border-radius: 10px; font-size: 11.5px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;">
              <span><svg class="svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>Planejamento</span>
            </button>
            <button type="button" id="tabBtnProjectMembers" class="proj-tab-btn" onclick="switchProjectTab('members')" style="flex: 1; padding: 8px 6px; border: none; border-radius: 10px; font-size: 11.5px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
              <span><svg class="svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>Membros</span>
              <span id="projMembersCountBadge" style="background: #2563EB; color: #FFFFFF; font-size: 9px; font-weight: 800; padding: 1px 6px; border-radius: 9999px;">0</span>
            </button>
          </div>
        </div>`;

const newSegmentedTabs = `        <!-- Segmented Tabs: Planejamento, Membros, Produtividade & Financeiro (Restrito a Admin/Gerente) -->
        <div style="padding: 0 16px 12px 16px;">
          <div style="display: flex; background: #F1F5F9; border-radius: 12px; padding: 3px; gap: 3px; border: 1px solid var(--border); overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none;">
            <button type="button" id="tabBtnProjectPlanning" class="proj-tab-btn active" onclick="switchProjectTab('planning')" style="flex: 1; min-width: 82px; padding: 7px 5px; border: none; border-radius: 9px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap;">
              <span><svg class="svg-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 2px;"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>Plan</span>
            </button>
            <button type="button" id="tabBtnProjectMembers" class="proj-tab-btn" onclick="switchProjectTab('members')" style="flex: 1; min-width: 86px; padding: 7px 5px; border: none; border-radius: 9px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap;">
              <span><svg class="svg-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 2px;"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>Membros</span>
              <span id="projMembersCountBadge" style="background: #2563EB; color: #FFFFFF; font-size: 8.5px; font-weight: 800; padding: 1px 5px; border-radius: 9999px;">0</span>
            </button>
            <button type="button" id="tabBtnProjectProductivity" class="proj-tab-btn" onclick="switchProjectTab('productivity')" style="flex: 1; min-width: 96px; padding: 7px 5px; border: none; border-radius: 9px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap;">
              <span><svg class="svg-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 2px;"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>Produtividade</span>
            </button>
            <button type="button" id="tabBtnProjectFinances" class="proj-tab-btn" onclick="switchProjectTab('finances')" style="display: none; flex: 1; min-width: 90px; padding: 7px 5px; border: none; border-radius: 9px; font-size: 11px; font-weight: 700; cursor: pointer; align-items: center; justify-content: center; gap: 4px; white-space: nowrap; color: #047857;">
              <span><svg class="svg-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 2px;"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>Financeiro</span>
              <span style="font-size: 9px;" title="Acesso restrito a Gerente e Admin">🔒</span>
            </button>
          </div>
        </div>`;

if (html.includes(oldSegmentedTabs)) {
  html = html.replace(oldSegmentedTabs, newSegmentedTabs);
  console.log('Segmented tabs updated successfully!');
} else {
  console.warn('Could not find oldSegmentedTabs exactly, trying regex replace');
  html = html.replace(
    /<!-- Segmented Tabs: Planejamento vs Membros do Time -->[\s\S]*?<\/div>\s*<\/div>/,
    newSegmentedTabs
  );
  console.log('Segmented tabs updated via regex!');
}

// 2. ADD TAB CONTENTS FOR PRODUCTIVITY AND FINANCES
const oldMembersEnd = `          <!-- Container com Lista Dinâmica de Membros -->
          <div id="projectMembersListContainer">
            <!-- Renderizado via renderProjectMembersTab() -->
          </div>
        </div>`;

const newTabsContents = `          <!-- Container com Lista Dinâmica de Membros -->
          <div id="projectMembersListContainer">
            <!-- Renderizado via renderProjectMembersTab() -->
          </div>
        </div>

        <!-- ABA 3: RANKING DE PRODUTIVIDADE REAL DA EQUIPE -->
        <div id="projectProductivityTabContent" style="display: none; padding: 0 16px 85px 16px;">
          <!-- Card de Apresentação e Controle do Admin -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
              <div>
                <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; color: #2563EB;">Gamificação & Entregas</span>
                <h3 style="font-size: 15px; font-weight: 800; color: #0F172A; margin: 2px 0 0 0;">Ranking de Produtividade</h3>
                <span style="font-size: 10.5px; color: #64748B;">Pontuação calculada com base em tarefas no prazo e bônus de complexidade</span>
              </div>
              <span id="prodTeamSummaryBadge" style="background: #EFF6FF; color: #1D4ED8; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 8px;">0 membros</span>
            </div>

            <!-- Painel Exclusivo do Admin: Alternar entre Nomes Públicos ou Modo Anônimo para o Time -->
            <div id="adminProductivityPrivacyControl" style="display: none; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px 12px; margin-top: 8px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <strong style="font-size: 11.5px; color: #0F172A; display: block;">🛡️ Visibilidade do Ranking (Admin)</strong>
                  <span id="prodPrivacyStatusLabel" style="font-size: 10px; color: #64748B;">Nomes e fotos estão visíveis para toda a equipe</span>
                </div>
                <button type="button" onclick="toggleProductivityAnonymity()" id="btnToggleProdAnonymity" style="padding: 6px 12px; border: none; border-radius: 8px; font-size: 10.5px; font-weight: 700; cursor: pointer; background: #2563EB; color: #FFFFFF; transition: all 0.2s;">
                  Tornar Anônimo
                </button>
              </div>
            </div>

            <!-- Banner Informativo quando Modo Anônimo estiver ativo para membros comuns -->
            <div id="memberAnonNoticeBanner" style="display: none; margin-top: 8px; background: #FEF3C7; border: 1px solid #FDE68A; border-radius: 10px; padding: 8px 12px; font-size: 11px; color: #92400E; align-items: center; gap: 6px;">
              <span>🕵️</span>
              <span><strong>Modo Anônimo Ativado pelo Administrador:</strong> Os nomes dos colegas estão ocultados para preservar a privacidade do time. Você pode identificar sua própria posição pelo selo <strong>(Você)</strong>.</span>
            </div>
          </div>

          <!-- Cards de Métricas Gerais de Produtividade -->
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px;">
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 10px; padding: 10px; text-align: center;">
              <span style="font-size: 9.5px; color: #64748B; font-weight: 600; display: block;">Total Concluídas</span>
              <strong id="prodStatTotalCompleted" style="font-size: 15px; color: #10B981;">0</strong>
            </div>
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 10px; padding: 10px; text-align: center;">
              <span style="font-size: 9.5px; color: #64748B; font-weight: 600; display: block;">Entregas no Prazo</span>
              <strong id="prodStatOnTimeRate" style="font-size: 15px; color: #2563EB;">100%</strong>
            </div>
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 10px; padding: 10px; text-align: center;">
              <span style="font-size: 9.5px; color: #64748B; font-weight: 600; display: block;">Bônus Complexidade</span>
              <strong id="prodStatComplexityBonus" style="font-size: 15px; color: #8B5CF6;">+0 pts</strong>
            </div>
          </div>

          <!-- Lista do Ranking Dinâmico -->
          <div id="projectProductivityLeaderboardContainer" style="display: flex; flex-direction: column; gap: 8px;">
            <!-- Renderizado via renderProjectProductivityTab() -->
          </div>
        </div>

        <!-- ABA 4: GESTÃO FINANCEIRA & CUSTOS (Exclusivo Gerente & Admin) -->
        <div id="projectFinancesTabContent" style="display: none; padding: 0 16px 85px 16px;">
          <!-- Top Header com Título e Ação de Gerar PDF -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <div>
                <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; color: #047857;">Módulo Financeiro Executivo</span>
                <h3 style="font-size: 15px; font-weight: 800; color: #0F172A; margin: 2px 0 0 0;">Finanças do Projeto</h3>
                <span style="font-size: 10.5px; color: #64748B;">Acesso exclusivo: Administradores e Gerentes</span>
              </div>
              <!-- Botão Gerar Relatório PDF em destaque -->
              <button type="button" onclick="exportProjectFinancesPdf()" style="display: inline-flex; align-items: center; gap: 5px; background: #0F172A; color: #38BDF8; border: 1px solid #334155; border-radius: 10px; padding: 8px 12px; font-size: 11px; font-weight: 700; cursor: pointer; box-shadow: 0 2px 6px rgba(15,23,42,0.25);">
                <svg class="svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                <span>Gerar PDF</span>
              </button>
            </div>

            <!-- Resumo dos 4 KPIs Financeiros -->
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 10px;">
              <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <span style="font-size: 10px; color: #64748B; font-weight: 600;">Orçamento Total</span>
                  <button type="button" onclick="openSetProjectBudgetModal()" style="background: none; border: none; color: #2563EB; font-size: 10px; font-weight: 700; cursor: pointer; padding: 0;">Editar</button>
                </div>
                <strong id="financesKpiBudget" style="font-size: 16px; color: #0F172A; display: block; margin-top: 2px;">R$ 0,00</strong>
              </div>
              <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px;">
                <span style="font-size: 10px; color: #64748B; font-weight: 600; display: block;">Custo Total Realizado</span>
                <strong id="financesKpiActual" style="font-size: 16px; color: #047857; display: block; margin-top: 2px;">R$ 0,00</strong>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;">
              <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px;">
                <span style="font-size: 10px; color: #64748B; font-weight: 600; display: block;">Saldo Restante</span>
                <strong id="financesKpiBalance" style="font-size: 16px; color: #10B981; display: block; margin-top: 2px;">R$ 0,00</strong>
              </div>
              <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <span style="font-size: 10px; color: #64748B; font-weight: 600;">Burn Rate</span>
                  <span id="financesKpiBurnBadge" style="font-size: 9px; font-weight: 800; color: #10B981;">0%</span>
                </div>
                <div style="width: 100%; height: 6px; background: #E2E8F0; border-radius: 9999px; overflow: hidden; margin-top: 8px;">
                  <div id="financesKpiBurnBar" style="width: 0%; height: 100%; background: #10B981; transition: width 0.3s;"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- SEÇÃO 1: CUSTOS DOS FUNCIONÁRIOS (INCLUINDO GERENTE E ADMIN) -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <div>
                <strong style="font-size: 13px; color: #0F172A; display: block;">👥 Custos dos Colaboradores</strong>
                <span style="font-size: 10px; color: #64748B;">Remuneração por hora e horas alocadas (Admin, Gerente e Time)</span>
              </div>
              <span id="financesTotalTeamCostBadge" style="font-size: 11px; font-weight: 800; color: #047857; background: #ECFDF5; padding: 3px 8px; border-radius: 8px; border: 1px solid #A7F3D0;">Total: R$ 0,00</span>
            </div>
            <div id="financesEmployeesListContainer" style="display: flex; flex-direction: column; gap: 8px;">
              <!-- Renderizado via renderProjectFinancesTab() -->
            </div>
          </div>

          <!-- SEÇÃO 2: CUSTOS DAS TASKS DO PROJETO -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <div>
                <strong style="font-size: 13px; color: #0F172A; display: block;">📋 Custos das Tarefas</strong>
                <span style="font-size: 10px; color: #64748B;">Custo direto e horas de esforço por entrega</span>
              </div>
              <span id="financesTotalTasksCostBadge" style="font-size: 11px; font-weight: 800; color: #1D4ED8; background: #EFF6FF; padding: 3px 8px; border-radius: 8px; border: 1px solid #BFDBFE;">Total: R$ 0,00</span>
            </div>
            <div id="financesTasksListContainer" style="display: flex; flex-direction: column; gap: 8px;">
              <!-- Renderizado via renderProjectFinancesTab() -->
            </div>
          </div>

          <!-- SEÇÃO 3: CUSTOS FIXOS & OPERACIONAIS DO PROJETO -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <div>
                <strong style="font-size: 13px; color: #0F172A; display: block;">🏢 Custos do Projeto (Infra & Fixos)</strong>
                <span style="font-size: 10px; color: #64748B;">Licenças, servidores e despesas operacionais</span>
              </div>
              <button type="button" onclick="openAddFixedCostModal()" style="display: inline-flex; align-items: center; gap: 4px; background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; border-radius: 8px; padding: 4px 10px; font-size: 10.5px; font-weight: 700; cursor: pointer;">
                + Novo Custo
              </button>
            </div>
            <div id="financesFixedCostsListContainer" style="display: flex; flex-direction: column; gap: 6px;">
              <!-- Renderizado via renderProjectFinancesTab() -->
            </div>
          </div>
        </div>`;

if (html.includes(oldMembersEnd)) {
  html = html.replace(oldMembersEnd, newTabsContents);
  console.log('Tab contents for Productivity and Finances added successfully!');
} else {
  console.error('Could not find oldMembersEnd');
}

// 3. ADD MODALS FOR FINANCES (PDF PREVIEW, BUDGET, FIXED COST, MEMBER RATE, TASK COST)
const pdfAndFinanceModals = `
      <!-- MODAL PRÉVIA E IMPRESSÃO DO RELATÓRIO PDF FINANCEIRO -->
      <div id="modalFinancesPdfPreview" class="modal-overlay" style="display: none; z-index: 10050;">
        <div class="modal-card" style="max-width: 620px; width: 95%; max-height: 90vh; overflow-y: auto; padding: 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; padding-bottom: 8px; border-bottom: 1px solid #E2E8F0;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 18px;">📄</span>
              <h3 style="margin: 0; font-size: 15px; font-weight: 800; color: #0F172A;">Relatório Financeiro Executivo (PDF)</h3>
            </div>
            <button type="button" onclick="closeFinancesPdfModal()" style="background: none; border: none; font-size: 18px; cursor: pointer; color: #64748B;">✕</button>
          </div>

          <!-- Documento Formatado Pronto para Impressão -->
          <div id="financesPdfPrintableArea" style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 18px; color: #0F172A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
            <!-- Conteúdo gerado dinamicamente -->
          </div>

          <div style="display: flex; gap: 8px; justify-content: flex-end; margin-top: 14px; padding-top: 10px; border-top: 1px solid #E2E8F0;">
            <button type="button" onclick="triggerNativePrintPdf()" style="display: inline-flex; align-items: center; gap: 6px; padding: 9px 18px; background: #0F172A; color: #38BDF8; border: none; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; box-shadow: 0 2px 8px rgba(15,23,42,0.3);">
              🖨️ Imprimir / Salvar como PDF
            </button>
            <button type="button" onclick="closeFinancesPdfModal()" style="padding: 9px 16px; background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer;">
              Fechar
            </button>
          </div>
        </div>
      </div>

      <!-- MODAL DEFINIR ORÇAMENTO DO PROJETO -->
      <div id="modalSetProjectBudget" class="modal-overlay" style="display: none; z-index: 10060;">
        <div class="modal-card" style="max-width: 400px; padding: 18px;">
          <h3 style="margin: 0 0 4px 0; font-size: 15px; font-weight: 800; color: #0F172A;">Definir Orçamento do Projeto</h3>
          <p style="font-size: 11px; color: #64748B; margin: 0 0 14px 0;">Informe o montante total orçado para este projeto/time.</p>
          <div style="margin-bottom: 14px;">
            <label style="font-size: 11px; font-weight: 700; color: #1E293B; display: block; margin-bottom: 4px;">Valor do Orçamento (R$)</label>
            <input type="number" id="inputProjectBudgetValue" step="100" min="0" placeholder="Ex: 50000" style="width: 100%; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 13px;">
          </div>
          <div style="display: flex; gap: 8px; justify-content: flex-end;">
            <button type="button" onclick="closeSetProjectBudgetModal()" style="padding: 8px 14px; background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; border-radius: 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;">Cancelar</button>
            <button type="button" onclick="saveProjectBudgetModal()" style="padding: 8px 16px; background: #2563EB; color: #FFFFFF; border: none; border-radius: 8px; font-size: 11.5px; font-weight: 700; cursor: pointer;">Salvar Orçamento</button>
          </div>
        </div>
      </div>

      <!-- MODAL ADICIONAR CUSTO FIXO DO PROJETO -->
      <div id="modalAddFixedCost" class="modal-overlay" style="display: none; z-index: 10060;">
        <div class="modal-card" style="max-width: 420px; padding: 18px;">
          <h3 style="margin: 0 0 4px 0; font-size: 15px; font-weight: 800; color: #0F172A;">Novo Custo do Projeto</h3>
          <p style="font-size: 11px; color: #64748B; margin: 0 0 14px 0;">Cadastre um custo fixo, licença de software ou infraestrutura.</p>
          <div style="margin-bottom: 10px;">
            <label style="font-size: 11px; font-weight: 700; color: #1E293B; display: block; margin-bottom: 4px;">Descrição do Custo *</label>
            <input type="text" id="inputFixedCostTitle" placeholder="Ex: Servidores AWS / GCP" style="width: 100%; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 12px;">
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px;">
            <div>
              <label style="font-size: 11px; font-weight: 700; color: #1E293B; display: block; margin-bottom: 4px;">Categoria</label>
              <select id="inputFixedCostCategory" style="width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: 8px; font-size: 11.5px; background: #FFF;">
                <option value="Infraestrutura">Infraestrutura</option>
                <option value="Software/Licença">Software/Licença</option>
                <option value="Marketing">Marketing</option>
                <option value="Equipamentos">Equipamentos</option>
                <option value="Operacional">Operacional</option>
              </select>
            </div>
            <div>
              <label style="font-size: 11px; font-weight: 700; color: #1E293B; display: block; margin-bottom: 4px;">Valor (R$) *</label>
              <input type="number" id="inputFixedCostAmount" step="10" min="0" placeholder="Ex: 1200" style="width: 100%; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 12px;">
            </div>
          </div>
          <div style="display: flex; gap: 8px; justify-content: flex-end;">
            <button type="button" onclick="closeAddFixedCostModal()" style="padding: 8px 14px; background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; border-radius: 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;">Cancelar</button>
            <button type="button" onclick="saveAddFixedCostModal()" style="padding: 8px 16px; background: #2563EB; color: #FFFFFF; border: none; border-radius: 8px; font-size: 11.5px; font-weight: 700; cursor: pointer;">Adicionar Custo</button>
          </div>
        </div>
      </div>

      <!-- MODAL EDITAR TAXA / REMUNERAÇÃO DO FUNCIONÁRIO -->
      <div id="modalEditMemberRate" class="modal-overlay" style="display: none; z-index: 10060;">
        <div class="modal-card" style="max-width: 400px; padding: 18px;">
          <h3 style="margin: 0 0 4px 0; font-size: 15px; font-weight: 800; color: #0F172A;">Remuneração do Colaborador</h3>
          <p id="editMemberRateSubtitle" style="font-size: 11px; color: #64748B; margin: 0 0 14px 0;">Defina o custo hora para cálculo orçamentário.</p>
          <input type="hidden" id="editMemberRateTargetName">
          <div style="margin-bottom: 14px;">
            <label style="font-size: 11px; font-weight: 700; color: #1E293B; display: block; margin-bottom: 4px;">Taxa por Hora (R$/h) *</label>
            <input type="number" id="inputMemberHourlyRate" step="5" min="0" placeholder="Ex: 120" style="width: 100%; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 13px;">
          </div>
          <div style="display: flex; gap: 8px; justify-content: flex-end;">
            <button type="button" onclick="closeEditMemberRateModal()" style="padding: 8px 14px; background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; border-radius: 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;">Cancelar</button>
            <button type="button" onclick="saveEditMemberRateModal()" style="padding: 8px 16px; background: #2563EB; color: #FFFFFF; border: none; border-radius: 8px; font-size: 11.5px; font-weight: 700; cursor: pointer;">Salvar Remuneração</button>
          </div>
        </div>
      </div>

      <!-- MODAL DEFINIR / EDITAR CUSTO DIRETO DA TAREFA -->
      <div id="modalEditTaskCost" class="modal-overlay" style="display: none; z-index: 10060;">
        <div class="modal-card" style="max-width: 400px; padding: 18px;">
          <h3 style="margin: 0 0 4px 0; font-size: 15px; font-weight: 800; color: #0F172A;">Custo Direto da Tarefa</h3>
          <p id="editTaskCostSubtitle" style="font-size: 11px; color: #64748B; margin: 0 0 14px 0;">Defina despesas adicionais ou custo direto associado a esta task.</p>
          <input type="hidden" id="editTaskCostTargetId">
          <div style="margin-bottom: 14px;">
            <label style="font-size: 11px; font-weight: 700; color: #1E293B; display: block; margin-bottom: 4px;">Custo Direto da Task (R$)</label>
            <input type="number" id="inputTaskDirectCost" step="10" min="0" placeholder="Ex: 450" style="width: 100%; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 13px;">
          </div>
          <div style="display: flex; gap: 8px; justify-content: flex-end;">
            <button type="button" onclick="closeEditTaskCostModal()" style="padding: 8px 14px; background: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; border-radius: 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;">Cancelar</button>
            <button type="button" onclick="saveEditTaskCostModal()" style="padding: 8px 16px; background: #2563EB; color: #FFFFFF; border: none; border-radius: 8px; font-size: 11.5px; font-weight: 700; cursor: pointer;">Salvar Custo</button>
          </div>
        </div>
      </div>
`;

if (!html.includes('id="modalFinancesPdfPreview"')) {
  html = html.replace('<!-- SPRINT 3 MODAIS: FINANÇAS, PRODUTIVIDADE, AUDITORIA, ETC -->', pdfAndFinanceModals + '\n      <!-- SPRINT 3 MODAIS: FINANÇAS, PRODUTIVIDADE, AUDITORIA, ETC -->');
  console.log('Added finance modals successfully!');
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('DOM modifications saved to docs/index.html');
