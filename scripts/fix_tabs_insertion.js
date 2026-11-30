const fs = require('fs');
const path = require('path');

const indexPath = path.resolve('docs/index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// 1. INSERT TAB CONTENTS RIGHT AFTER projectMembersTabContent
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

// Check if already inserted or insert
if (!html.includes('id="projectProductivityTabContent"')) {
  // Normalize line endings to find match
  if (html.includes(oldMembersEnd)) {
    html = html.replace(oldMembersEnd, newTabsContents);
    console.log('Inserted tab contents cleanly.');
  } else {
    // Regex fallback
    html = html.replace(
      /(<div id="projectMembersListContainer">[\s\S]*?<\/div>\s*<\/div>)/,
      '$1\n' + newTabsContents.replace('          <!-- Container com Lista Dinâmica de Membros -->\n          <div id="projectMembersListContainer">\n            <!-- Renderizado via renderProjectMembersTab() -->\n          </div>\n        </div>', '')
    );
    console.log('Inserted tab contents via regex.');
  }
}

// 2. REMOVE THE OLD DUPLICATE switchProjectTab AT LINE ~11347
const oldSwitchRegex = /function switchProjectTab\(tab\)\s*\{[\s\S]*?updateProjectMembersCountBadge\(\);\s*\}/;
if (oldSwitchRegex.test(html)) {
  html = html.replace(oldSwitchRegex, '// switchProjectTab consolidated in SPRINT 3 EXTRA');
  console.log('Removed duplicate old switchProjectTab.');
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('Fix completed in docs/index.html!');
