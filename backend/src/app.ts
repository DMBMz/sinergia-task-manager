import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { TasksController } from './modules/tasks/tasks.controller';
import { SyncController } from './modules/sync/sync.controller';
import { InvitesController } from './modules/invites/invites.controller';
import { CommentsController } from './modules/comments/comments.controller';
import { StorageController } from './modules/storage/storage.controller';
import { NotificationsController } from './modules/notifications/notifications.controller';
import { AuthController } from './modules/auth/auth.controller';
import { authMiddleware, optionalAuthMiddleware } from './modules/auth/auth.middleware';
import { repository } from './database/repository';
import { prisma } from './database/prisma';
import { planningController } from './modules/planning/planning.controller';
import { capacityController } from './modules/capacity/capacity.controller';
import { automationsController } from './modules/automations/automation.controller';
import { analyticsController } from './modules/analytics/analytics.controller';
import { projectsController } from './modules/projects/projects.controller';

export function createApp() {
  const app = express();
  const upload = multer({ limits: { fileSize: 25 * 1024 * 1024 } }); // 25MB max

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  const tasksController = new TasksController();
  const syncController = new SyncController();
  const invitesController = new InvitesController();
  const commentsController = new CommentsController();
  const storageController = new StorageController();
  const notificationsController = new NotificationsController();
  const authController = new AuthController();

  // Health Check
  app.get('/api/v1/health', (req, res) => {
    return res.json({ status: 'ok', timestamp: new Date(), project: 'Sinergia Task Manager' });
  });

  // US01, US05, US06: Tasks, Subtasks & Lock Otimista / Bloqueio Simultâneo
  app.get('/api/v1/tasks', (req, res) => tasksController.list(req, res));
  app.get('/api/v1/tasks/:id', (req, res) => tasksController.getById(req, res));
  app.post('/api/v1/tasks', (req, res) => tasksController.create(req, res));
  app.put('/api/v1/tasks/:id', (req, res) => tasksController.update(req, res));
  app.post('/api/v1/tasks/:id/lock', (req, res) => tasksController.lock(req, res));
  app.post('/api/v1/tasks/:id/unlock', (req, res) => tasksController.unlock(req, res));
  app.delete('/api/v1/tasks/:id', (req, res) => tasksController.remove(req, res));

  // US10: Dependencies (DB-10.1 / BE-10.2)
  app.post('/api/v1/tasks/:id/dependencies', (req, res) => tasksController.addDependency(req, res));
  app.delete('/api/v1/tasks/:id/dependencies/:depId', (req, res) => tasksController.removeDependency(req, res));

  // US21: Checklist & Clone (DB-21.1 / BE-21.2)
  app.post('/api/v1/tasks/:id/checklist', (req, res) => tasksController.addChecklistItem(req, res));
  app.patch('/api/v1/tasks/:id/checklist/:itemId', (req, res) => tasksController.updateChecklistItem(req, res));
  app.delete('/api/v1/tasks/:id/checklist/:itemId', (req, res) => tasksController.deleteChecklistItem(req, res));
  app.post('/api/v1/tasks/:id/clone', (req, res) => tasksController.clone(req, res));

  // US22: Aceite / Recusa de atribuição de tarefas (DB-22.1 / BE-22.2)
  app.post('/api/v1/tasks/:id/assignment', (req, res) => tasksController.respondAssignment(req, res));

  // Sprint 2 Onda 2: Algoritmos de Grafos, DAG, CPM e Planning Poker (US11, US23, US14)
  app.get('/api/v1/planning/dag/:projectId?', (req, res) => planningController.getTopologicalSort(req, res));
  app.get('/api/v1/planning/cpm/:projectId?', (req, res) => planningController.getCriticalPath(req, res));
  app.get('/api/v1/planning/gantt/:projectId?', (req, res) => planningController.getGanttData(req, res));
  app.get('/api/v1/planning/external-dependencies/:projectId?', (req, res) => planningController.getExternalDependencies(req, res));
  app.post('/api/v1/planning/poker/:id/vote', (req, res) => planningController.votePoker(req, res));
  app.post('/api/v1/planning/poker/:id/reveal', (req, res) => planningController.revealPokerVotes(req, res));
  app.get('/api/v1/planning/poker/:id/results', (req, res) => planningController.getPokerSummary(req, res));
  app.post('/api/v1/planning/poker/:id/apply', (req, res) => planningController.applyPokerConsensus(req, res));

  // Sprint 2 Onda 2: Capacidade da Equipe, Ausências e Alocação Inteligente (US09, US22, US12)
  app.get('/api/v1/capacity/member/:userId', (req, res) => capacityController.getMemberWorkload(req, res));
  app.get('/api/v1/capacity/team', (req, res) => capacityController.getTeamWorkload(req, res));
  app.post('/api/v1/capacity/suggest', (req, res) => capacityController.suggestAssignee(req, res));
  app.post('/api/v1/capacity/absences', (req, res) => capacityController.addAbsence(req, res));
  app.get('/api/v1/capacity/absences/:userId', (req, res) => capacityController.getMemberAbsences(req, res));

  // Sprint 2 Onda 4: Engine de Automação JSON "Se / Então" (US15 / BE-15.2)
  app.get('/api/v1/automations', (req, res) => automationsController.list(req, res));
  app.post('/api/v1/automations', (req, res) => automationsController.create(req, res));
  app.patch('/api/v1/automations/:id/toggle', (req, res) => automationsController.toggle(req, res));
  app.delete('/api/v1/automations/:id', (req, res) => automationsController.remove(req, res));
  app.post('/api/v1/automations/evaluate', (req, res) => automationsController.evaluate(req, res));

  // ==========================================
  // SPRINT 3 ONDA 2: MOTORES ANALÍTICOS, GESTÃO E INTELIGÊNCIA
  // ==========================================
  // US36 (BE-36.1): Índice de Complexidade Multivariável da Tarefa
  app.get('/api/v1/analytics/complexity/:taskId', (req, res) => analyticsController.getTaskComplexity(req, res));

  // US25 (BE-25.2): Cálculo Financeiro e Orçamento do Projeto
  app.get('/api/v1/analytics/finances/:projectId?', (req, res) => analyticsController.getProjectFinances(req, res));

  // US28 (BE-28.1): Métricas de Produtividade e Ranking Anônimo com Opt-Out
  app.get('/api/v1/analytics/productivity/:projectId?', (req, res) => analyticsController.getProductivity(req, res));

  // US29 (BE-29.2): Detecção de Fadiga e Alertas de Burnout
  app.get('/api/v1/analytics/fatigue/:userId', (req, res) => analyticsController.getFatigue(req, res));

  // US30 (BE-30.1): Priorização Dinâmica Reativa da Lista
  app.get('/api/v1/analytics/prioritized/:projectId?', (req, res) => analyticsController.getDynamicPrioritized(req, res));

  // US31 (BE-31.1): Previsão Runway e Recursos Necessários
  app.get('/api/v1/analytics/runway/:projectId?', (req, res) => analyticsController.getRunway(req, res));

  // US24 (BE-24.2): Modelos de Projetos e Presets de Tarefas Rápidas
  app.get('/api/v1/projects/templates', (req, res) => projectsController.listTemplates(req, res));
  app.post('/api/v1/projects/templates', (req, res) => projectsController.createTemplate(req, res));
  app.post('/api/v1/projects/templates/:templateId/instantiate', (req, res) => projectsController.instantiateTemplate(req, res));
  app.get('/api/v1/projects/presets', (req, res) => projectsController.listPresets(req, res));
  app.post('/api/v1/projects/presets', (req, res) => projectsController.createPreset(req, res));

  // US26 (BE-26.2): Status Customizados e Arquivamento de Tarefas
  app.get('/api/v1/projects/custom-statuses', (req, res) => projectsController.listCustomStatuses(req, res));
  app.post('/api/v1/projects/custom-statuses', (req, res) => projectsController.createCustomStatus(req, res));
  app.delete('/api/v1/projects/custom-statuses/:id', (req, res) => projectsController.deleteCustomStatus(req, res));
  app.post('/api/v1/tasks/:taskId/archive', (req, res) => projectsController.archiveTask(req, res));
  app.get('/api/v1/projects/archived', (req, res) => projectsController.listArchivedTasks(req, res));

  // US27 (BE-27.2): Feed de Atividades e Logs de Auditoria
  app.get('/api/v1/projects/activity-feed/:projectId?', (req, res) => projectsController.getActivityFeed(req, res));
  app.post('/api/v1/projects/activity-log', (req, res) => projectsController.createActivityLog(req, res));
  app.get('/api/v1/audit/logs', (req, res) => projectsController.getAuditLogs(req, res));

  // US29 (BE-29.2): Metas Pessoais
  app.get('/api/v1/users/:userId/goals', (req, res) => projectsController.getUserGoals(req, res));
  app.post('/api/v1/users/goals', (req, res) => projectsController.setUserGoal(req, res));

  // US34 (BE-34.2): Condições Externas e Sugestão de Duração de Reunião
  app.get('/api/v1/tasks/:taskId/conditions', (req, res) => projectsController.getExternalConditions(req, res));
  app.post('/api/v1/tasks/:taskId/conditions', (req, res) => projectsController.addExternalCondition(req, res));
  app.patch('/api/v1/conditions/:id/toggle', (req, res) => projectsController.toggleExternalCondition(req, res));
  app.post('/api/v1/planning/meetings/suggest-duration', (req, res) => projectsController.suggestMeetingDuration(req, res));

  // US35 (BE-35.2): QuickNotes e Conversão para Tarefa
  app.get('/api/v1/quick-notes', (req, res) => projectsController.getQuickNotes(req, res));
  app.post('/api/v1/quick-notes', (req, res) => projectsController.createQuickNote(req, res));
  app.post('/api/v1/quick-notes/:id/convert', (req, res) => projectsController.convertQuickNote(req, res));

  // US02: WatermelonDB Offline Delta Sync
  app.get('/api/v1/sync/pull', (req, res) => syncController.pull(req, res));
  app.post('/api/v1/sync/push', (req, res) => syncController.push(req, res));

  // US03: QR Code & Link Invites with ACL
  app.post('/api/v1/invites', (req, res) => invitesController.create(req, res));
  app.post('/api/v1/invites/accept', (req, res) => invitesController.accept(req, res));

  // US04: Comments & Mentions
  app.get('/api/v1/tasks/:id/comments', (req, res) => commentsController.list(req, res));
  app.post('/api/v1/tasks/:id/comments', (req, res) => commentsController.create(req, res));

  // US04: MinIO Attachments & Profile Avatars
  app.post('/api/v1/tasks/:id/attachments', upload.single('file'), (req, res) => storageController.uploadAttachment(req, res));
  app.get('/api/v1/attachments/file/:key(*)', (req, res) => storageController.getFile(req, res));
  app.get('/api/v1/storage/file/:key(*)', (req, res) => storageController.getFile(req, res));
  app.post('/api/v1/users/avatar', optionalAuthMiddleware, upload.single('avatar'), (req, res) => storageController.uploadAvatar(req, res));
  app.post('/api/v1/users/:id/avatar', optionalAuthMiddleware, upload.single('avatar'), (req, res) => storageController.uploadAvatar(req, res));
  app.post('/api/v1/profile/avatar', optionalAuthMiddleware, upload.single('avatar'), (req, res) => storageController.uploadAvatar(req, res));

  // US07: Firebase Progressive Deadlines
  app.get('/api/v1/notifications/deadlines', (req, res) => notificationsController.checkDeadlines(req, res));
  app.get('/api/v1/notifications/history', (req, res) => notificationsController.getHistory(req, res));

  // Users, Profiles & Auth endpoints com PostgreSQL
  app.get('/api/v1/users', async (req, res) => {
    try {
      const teamId = (req.query?.teamId || req.query?.projectId) as string;
      const teamName = req.query?.team as string;
      let users: any[] = [];

      if (teamId || teamName) {
        let projectId = teamId;
        if (!projectId && teamName) {
          const prj = await prisma.project.findFirst({
            where: { name: { equals: teamName, mode: 'insensitive' as any } }
          });
          if (prj) projectId = prj.id;
        }

        if (projectId) {
          const members = await prisma.projectMember.findMany({
            where: { projectId },
            include: { user: true }
          });
          users = members.map((m: any) => ({
            id: m.user.id,
            name: m.user.name,
            email: m.user.email,
            avatarUrl: m.user.avatarUrl,
            role: m.role
          }));
        }

        // Se projectId não retornou membros mas temos teamName, tenta encontrar por nome no Prisma
        if (users.length === 0 && teamName) {
          const prj = await prisma.project.findFirst({
            where: { name: { equals: teamName, mode: 'insensitive' as any } }
          });
          if (prj) {
            const members = await prisma.projectMember.findMany({
              where: { projectId: prj.id },
              include: { user: true }
            });
            users = members.map((m: any) => ({
              id: m.user.id,
              name: m.user.name,
              email: m.user.email,
              avatarUrl: m.user.avatarUrl,
              role: m.role
            }));
          }
        }

        // Fallback em memória (para testes e modo offline/dev)
        if (users.length === 0) {
          const isDefaultTeam = teamName === 'Meu Time' || teamName === 'Sinergia Mobile App' || teamId === 'proj-sinergia-001';
          const mems = Array.from(repository.projectMembers.values()).filter(pm =>
            (projectId && pm.projectId === projectId) ||
            (teamName && repository.projects.get(pm.projectId)?.name.toLowerCase() === teamName.toLowerCase()) ||
            (teamId && repository.projects.get(pm.projectId)?.name.toLowerCase() === teamId.toLowerCase()) ||
            (isDefaultTeam && pm.projectId === 'proj-sinergia-001')
          );
          if (mems.length > 0) {
            users = mems.map(m => {
              const u = repository.users.get(m.userId);
              return u ? { id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl, role: m.role } : null;
            }).filter(Boolean);
          }
        }

        // Retorna ESTRITAMENTE os membros pertencentes ao time solicitado
        return res.json({ success: true, data: users });
      }

      users = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          createdAt: true
        },
        orderBy: { name: 'asc' }
      });
      return res.json({ success: true, data: users });
    } catch (err: any) {
      console.error('[Get Users Error]', err);
      return res.json({ success: true, data: Array.from(repository.users.values()) });
    }
  });

  app.post('/api/v1/auth/register', (req, res) => authController.register(req, res));
  app.post('/api/v1/auth/login', (req, res) => authController.login(req, res));
  app.get('/api/v1/users/me', (req: any, res: any, next: any) => authMiddleware(req, res, () => authController.me(req, res)));

  // Teams endpoints com isolamento no PostgreSQL
  app.get('/api/v1/teams', optionalAuthMiddleware, (req: any, res: any) => authController.listUserTeams(req, res));
  app.post('/api/v1/teams', optionalAuthMiddleware, (req: any, res: any) => authController.createTeam(req, res));
  app.post('/api/v1/teams/join', optionalAuthMiddleware, (req: any, res: any) => authController.joinTeam(req, res));

  // US24: Gestão de Membros do Time (Alterar Função e Remover Membro)
  app.patch('/api/v1/teams/:projectId/members/:userId', async (req, res) => {
    try {
      const { projectId, userId } = req.params;
      const { role } = req.body;
      if (!role) {
        return res.status(400).json({ success: false, error: 'O papel (role) é obrigatório.' });
      }

      repository.updateProjectMemberRole(projectId, userId, role);

      try {
        await prisma.projectMember.updateMany({
          where: {
            OR: [
              { projectId, userId },
              { project: { name: projectId }, user: { name: userId } }
            ]
          },
          data: { role: role as any }
        });
      } catch (dbErr) {
        console.warn('[Prisma Update Member Role Warning]', dbErr);
      }

      return res.json({ success: true, message: `Papel do membro alterado para ${role} com sucesso.` });
    } catch (err: any) {
      console.error('[Update Member Role Error]', err);
      return res.status(500).json({ success: false, error: 'Erro ao atualizar papel do membro.' });
    }
  });

  app.delete('/api/v1/teams/:projectId/members/:userId', async (req, res) => {
    try {
      const { projectId, userId } = req.params;
      repository.removeProjectMember(projectId, userId);

      try {
        await prisma.projectMember.deleteMany({
          where: {
            OR: [
              { projectId, userId },
              { project: { name: projectId }, user: { name: userId } }
            ]
          }
        });
      } catch (dbErr) {
        console.warn('[Prisma Delete Member Warning]', dbErr);
      }

      return res.json({ success: true, message: 'Membro removido do time com sucesso.' });
    } catch (err: any) {
      console.error('[Delete Member Error]', err);
      return res.status(500).json({ success: false, error: 'Erro ao remover membro do time.' });
    }
  });

  app.post('/api/v1/teams/:projectId/members', async (req, res) => {
    try {
      const { projectId } = req.params;
      const { name, email, role } = req.body;
      if (!name || !email) {
        return res.status(400).json({ success: false, error: 'Nome e e-mail são obrigatórios.' });
      }
      const memberRole = (role || 'VIEW') as any;
      const result = repository.addProjectMemberDirect(projectId, { name, email }, memberRole);

      try {
        let dbUser = await prisma.user.findUnique({ where: { email } });
        if (!dbUser) {
          dbUser = await prisma.user.create({
            data: {
              name,
              email,
              avatarUrl: result.user.avatarUrl,
              passwordHash: 'sinergia_direct_member'
            }
          });
        }
        let dbProj = await prisma.project.findFirst({
          where: {
            OR: [
              { id: projectId },
              { name: { equals: projectId, mode: 'insensitive' as any } }
            ]
          }
        });
        if (dbProj && dbUser) {
          await prisma.projectMember.upsert({
            where: {
              projectId_userId: { projectId: dbProj.id, userId: dbUser.id }
            },
            create: {
              projectId: dbProj.id,
              userId: dbUser.id,
              role: memberRole
            },
            update: {
              role: memberRole
            }
          });
        }
      } catch (dbErr) {
        console.warn('[Prisma Add Direct Member Warning]', dbErr);
      }

      return res.json({
        success: true,
        message: `Membro ${name} adicionado ao time com sucesso!`,
        data: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          avatarUrl: result.user.avatarUrl,
          role: result.member.role
        }
      });
    } catch (err: any) {
      console.error('[Add Direct Member Error]', err);
      return res.status(500).json({ success: false, error: 'Erro ao adicionar membro ao time.' });
    }
  });

    // =========================================================================
  // TEAM CALLS, MEETINGS & CROSS-DEVICE NOTIFICATIONS (US18 / Sprint 3)
  // =========================================================================
  app.get('/api/v1/team/meetings', (req, res) => {
    const team = (req.query.team as string) || '';
    const meetings = repository.getTeamMeetings(team);
    return res.json({ success: true, meetings });
  });

  app.post('/api/v1/team/meetings', (req, res) => {
    const meeting = repository.createTeamMeeting(req.body);
    return res.status(201).json({ success: true, meeting });
  });

  app.delete('/api/v1/team/meetings/:id', (req, res) => {
    const success = repository.deleteTeamMeeting(req.params.id);
    return res.json({ success });
  });

    app.get('/api/v1/team/call/status', (req, res) => {
    const team = (req.query.team as string) || '';
    const user = (req.query.userName as string) || (req.query.user as string) || '';
    const call = repository.getActiveTeamCall(team, user);
    return res.json({ isLive: !!call, call: call || null });
  });

  app.post('/api/v1/team/call/start', (req, res) => {
    const call = repository.startTeamCall(req.body);
    return res.status(201).json({ success: true, call });
  });

  app.post('/api/v1/team/call/join', (req, res) => {
    const { team, userName, userAvatar } = req.body;
    const call = repository.joinTeamCall(team, userName, userAvatar);
    return res.json({ success: !!call && !call.error, call });
  });

  app.post('/api/v1/team/call/leave', (req, res) => {
    const { team, userName, callId } = req.body;
    const result = repository.leaveTeamCall(team, userName, callId);
    return res.json(result);
  });

  app.post('/api/v1/team/call/kick', (req, res) => {
    const { team, targetName, requestedBy } = req.body;
    const success = repository.kickParticipant(team, targetName, requestedBy);
    return res.json({ success });
  });

  app.post('/api/v1/team/call/mute', (req, res) => {
    const { team, targetName, requestedBy, isMuted } = req.body;
    const success = repository.muteParticipant(team, targetName, requestedBy, isMuted);
    return res.json({ success });
  });

  app.post('/api/v1/team/call/speaking', (req, res) => {
    const { team, userName, isSpeaking } = req.body;
    const success = repository.updateParticipantSpeaking(team, userName, isSpeaking);
    return res.json({ success });
  });

  app.post('/api/v1/team/call/signal', (req, res) => {
    const { team, signal } = req.body;
    const success = repository.sendCallSignal(team, signal);
    return res.json({ success });
  });

  app.get('/api/v1/team/call/signals', (req, res) => {
    const team = (req.query.team as string) || '';
    const forUser = (req.query.forUser as string) || '';
    const signals = repository.getCallSignals(team, forUser);
    return res.json({ success: true, signals });
  });

  app.post('/api/v1/team/call/end', (req, res) => {
    const team = req.body.team || (req.query.team as string);
    const success = repository.endTeamCall(team);
    return res.json({ success });
  });

  // Chat e Anexos da Chamada em Tempo Real
  app.post('/api/v1/team/call/chat', (req, res) => {
    const team = req.body.team || (req.query.team as string) || '';
    const message = repository.addCallChatMessage(team, req.body);
    return res.status(201).json({ success: true, message });
  });

  app.get('/api/v1/team/call/chat', (req, res) => {
    const team = (req.query.team as string) || '';
    const callId = (req.query.callId as string) || undefined;
    const messages = repository.getCallChatMessages(team, callId);
    return res.json({ success: true, messages });
  });

  // Histórico de Reuniões e Chamadas Concluídas
  app.get('/api/v1/team/call/history', (req, res) => {
    const team = (req.query.team as string) || undefined;
    const history = repository.getTeamCallHistory(team);
    return res.json({ success: true, history });
  });

  app.get('/api/v1/team/call/history/:id', (req, res) => {
    const detail = repository.getTeamCallHistoryDetail(req.params.id);
    if (!detail) return res.status(404).json({ success: false, error: 'Reunião não encontrada' });
    return res.json({ success: true, call: detail });
  });

  app.get('/api/v1/team/notifications', (req, res) => {
    const team = (req.query.team as string) || '';
    const notifications = repository.getTeamNotifications(team);
    return res.json({ success: true, notifications });
  });

  // US17: Download Oficial de Arquivo de Calendário .ics RFC 5545 (Compatível com Android DownloadManager)
  const icsDownloadMap = new Map<string, { content: string; filename: string; expiresAt: number }>();

  app.post('/api/v1/calendar/export-ics', (req, res) => {
    const { icsContent, filename = 'sinergia-minhas-tarefas.ics' } = req.body;
    if (!icsContent) return res.status(400).json({ success: false, error: 'Conteúdo ICS ausente.' });
    const downloadId = Math.random().toString(36).substring(2, 10);
    const safeFilename = String(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    icsDownloadMap.set(downloadId, {
      content: String(icsContent),
      filename: safeFilename,
      expiresAt: Date.now() + 15 * 60 * 1000 // 15 minutos
    });
    const now = Date.now();
    for (const [key, val] of icsDownloadMap.entries()) {
      if (val.expiresAt < now) icsDownloadMap.delete(key);
    }
    return res.json({
      success: true,
      downloadUrl: `/api/v1/calendar/download/${downloadId}/${safeFilename}`
    });
  });

  app.get('/api/v1/calendar/download/:id/:filename?', (req, res) => {
    const item = icsDownloadMap.get(req.params.id);
    if (!item) {
      return res.status(404).send('Arquivo expirado ou não encontrado. Por favor, exporte novamente pelo aplicativo.');
    }
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${item.filename}"`);
    return res.send(item.content);
  });

  return app;
}
