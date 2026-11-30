import {
  User, Project, ProjectMember, Task, Tag, Comment, Attachment, InviteToken,
  Role, Priority, TaskStatus,
  TaskDependency, TaskChecklistItem, UserAbsence, AutomationRule,
  DependencyType, AbsenceType, AssignmentStatus, RecurrenceInterval, AutomationTrigger,
  ApprovalStatus, CostType, ConditionType, AuditAccessType, ActivityActionType, GoalPeriod, ReviewStatus,
  ProjectTemplate, TaskPreset, CustomStatus, ActivityLog, AccessAuditLog,
  UserGoal, PeerReview, Retrospective, ExternalCondition, EstimationAccuracyLog, QuickNote
} from './types';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from './prisma';

export function normalizePriority(p?: any): Priority {
  if (!p) return 'MEDIUM';
  const s = String(p).trim().toUpperCase();
  if (s === 'LOW' || s.startsWith('BAIX')) return 'LOW';
  if (s === 'HIGH' || s.startsWith('ALT')) return 'HIGH';
  if (s === 'URGENT' || s.startsWith('URG')) return 'URGENT';
  if (s === 'MEDIUM' || s.startsWith('MED')) return 'MEDIUM';
  return 'MEDIUM';
}

export class AppRepository {
  users: Map<string, User> = new Map();
  projects: Map<string, Project> = new Map();
  projectMembers: Map<string, ProjectMember> = new Map();
  tasks: Map<string, Task> = new Map();
  tags: Map<string, Tag> = new Map();
  taskTags: Array<{ taskId: string; tagId: string }> = [];
  comments: Map<string, Comment> = new Map();
  attachments: Map<string, Attachment> = new Map();
  inviteTokens: Map<string, InviteToken> = new Map();
  taskDependencies: Map<string, TaskDependency> = new Map();
  taskChecklists: Map<string, TaskChecklistItem> = new Map();
  userAbsences: Map<string, UserAbsence> = new Map();
  automationRules: Map<string, AutomationRule> = new Map();

  // Sprint 3 collections
  projectTemplates: Map<string, ProjectTemplate> = new Map();
  taskPresets: Map<string, TaskPreset> = new Map();
  customStatuses: Map<string, CustomStatus> = new Map();
  activityLogs: Map<string, ActivityLog> = new Map();
  accessAuditLogs: Map<string, AccessAuditLog> = new Map();
  userGoals: Map<string, UserGoal> = new Map();
  peerReviews: Map<string, PeerReview> = new Map();
  retrospectives: Map<string, Retrospective> = new Map();
  externalConditions: Map<string, ExternalCondition> = new Map();
  estimationAccuracyLogs: Map<string, EstimationAccuracyLog> = new Map();
  quickNotes: Map<string, QuickNote> = new Map();
  teamMeetings: Map<string, any> = new Map();
  activeTeamCalls: Map<string, any> = new Map();
  teamCallHistory: Array<any> = [];
  teamNotifications: Array<any> = [];
  callSignals: Map<string, Array<{ from: string; to?: string; type: string; payload: any; timestamp: number; deliveredTo?: string[] }>> = new Map();

  // Change log for delta sync
  changeLogs: Array<{
    table: string;
    recordId: string;
    action: 'created' | 'updated' | 'deleted';
    timestamp: Date;
  }> = [];

  constructor() {
    this.seedInitialData();
    this.syncFromPrisma();
  }

  async syncFromPrisma() {
    try {
      const dbProjects = await prisma.project.findMany();
      for (const p of dbProjects) {
        if (!this.projects.has(p.id)) {
          this.projects.set(p.id, {
            id: p.id,
            name: p.name,
            description: p.description,
            color: p.color,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
            deletedAt: p.deletedAt
          });
        }
      }
      const dbTasks = await prisma.task.findMany({ 
        where: { deletedAt: null },
        include: { assignee: true }
      });
      for (const t of dbTasks) {
        if (!this.tasks.has(t.id)) {
          const proj = this.projects.get(t.projectId);
          this.tasks.set(t.id, {
            id: t.id,
            title: t.title,
            description: t.description,
            priority: t.priority as any,
            status: t.status as any,
            effortHours: t.effortHours,
            startDate: t.startDate,
            dueDate: t.dueDate,
            projectId: t.projectId,
            team: proj?.name || 'Meu Time',
            assigneeId: t.assigneeId,
            assigneeName: (t as any).assignee?.name || null,
            assigneeAvatar: (t as any).assignee?.avatarUrl || null,
            createdById: (t as any).createdById || null,
            creatorName: (t as any).creator?.name || null,
            creatorAvatar: (t as any).creator?.avatarUrl || null,
            creator: (t as any).creator ? { id: (t as any).creator.id, name: (t as any).creator.name, avatarUrl: (t as any).creator.avatarUrl } : null,
            parentTaskId: t.parentTaskId,
            version: t.version,
            createdAt: t.createdAt,
            updatedAt: t.updatedAt,
            deletedAt: t.deletedAt
          });
        }
      }
    } catch (err) {
      console.warn('[Repository syncFromPrisma warning]', err);
    }
  }

  seedInitialData() {
    const user1: User = {
      id: 'user-davi-001',
      name: 'Davi Marinho',
      email: 'davi@sinergia.com',
      avatarUrl: null,
      fcmToken: 'fcm-token-davi',
      quietUntil: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const user2: User = {
      id: 'user-ana-002',
      name: 'Ana Silva',
      email: 'ana@sinergia.com',
      avatarUrl: null,
      fcmToken: 'fcm-token-ana',
      quietUntil: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set(user1.id, user1);
    this.users.set(user2.id, user2);

    const project1: Project = {
      id: 'proj-sinergia-001',
      name: 'Sinergia Mobile App',
      description: 'Gestão Inteligente de Tarefas e Equipes',
      color: '#3B82F6',
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    };
    this.projects.set(project1.id, project1);

    this.projectMembers.set('pm-1', {
      id: 'pm-1',
      projectId: project1.id,
      userId: user1.id,
      role: 'ADMIN',
      createdAt: new Date()
    });
    this.projectMembers.set('pm-2', {
      id: 'pm-2',
      projectId: project1.id,
      userId: user2.id,
      role: 'EDIT',
      createdAt: new Date()
    });

    const tag1: Tag = { id: 'tag-1', name: 'Sprint 1', color: '#10B981', projectId: project1.id };
    const tag2: Tag = { id: 'tag-2', name: 'Mobile', color: '#6366F1', projectId: project1.id };
    this.tags.set(tag1.id, tag1);
    this.tags.set(tag2.id, tag2);

    const task1: Task = {
      id: 'task-root-001',
      title: 'Estruturação da Arquitetura Mobile e Backend',
      description: 'Definição dos schemas Prisma, WatermelonDB e rotas da Sprint 1.',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      effortHours: 12,
      startDate: new Date(),
      dueDate: new Date(Date.now() + 86400000 * 2), // 2 dias
      projectId: project1.id,
      assigneeId: user1.id,
      assigneeName: user1.name,
      createdById: user1.id,
      creatorName: user1.name,
      creatorAvatar: user1.avatarUrl,
      parentTaskId: null,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    };
    this.tasks.set(task1.id, task1);
    this.taskTags.push({ taskId: task1.id, tagId: tag1.id });
    this.taskTags.push({ taskId: task1.id, tagId: tag2.id });

    // Subtarefa aninhada
    const subtask1: Task = {
      id: 'subtask-001',
      title: 'Configurar Sync Bidirecional e Modo Offline',
      description: 'Testar protocolo WatermelonDB com pull/push.',
      priority: 'HIGH',
      status: 'PENDING',
      effortHours: 6,
      startDate: new Date(),
      dueDate: new Date(Date.now() + 86400000 * 1), // 1 dia
      projectId: project1.id,
      assigneeId: user2.id,
      assigneeName: user2.name,
      createdById: user1.id,
      creatorName: user1.name,
      creatorAvatar: user1.avatarUrl,
      parentTaskId: task1.id,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    };
    this.tasks.set(subtask1.id, subtask1);

    // Initial Sprint 2 seeds: Checklist, Dependency, Absence, Automation
    const clItem1: TaskChecklistItem = {
      id: 'chk-001',
      taskId: task1.id,
      title: 'Validar migrações do Prisma com banco Neon',
      isCompleted: true,
      completedAt: new Date(),
      assigneeId: user1.id,
      assigneeName: user1.name,
      orderIndex: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const clItem2: TaskChecklistItem = {
      id: 'chk-002',
      taskId: task1.id,
      title: 'Integrar Drawer de filtros avançados no mobile',
      isCompleted: false,
      completedAt: null,
      assigneeId: user2.id,
      assigneeName: user2.name,
      orderIndex: 1,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.taskChecklists.set(clItem1.id, clItem1);
    this.taskChecklists.set(clItem2.id, clItem2);

    const dep1: TaskDependency = {
      id: 'dep-001',
      taskId: subtask1.id,
      dependsOnTaskId: task1.id,
      dependencyType: 'FINISH_TO_START',
      createdAt: new Date()
    };
    this.taskDependencies.set(dep1.id, dep1);

    const abs1: UserAbsence = {
      id: 'abs-001',
      userId: user2.id,
      type: 'VACATION',
      startDate: new Date(Date.now() + 86400000 * 20),
      endDate: new Date(Date.now() + 86400000 * 30),
      reason: 'Férias programadas de final de ano',
      createdAt: new Date()
    };
    this.userAbsences.set(abs1.id, abs1);

    const auto1: AutomationRule = {
      id: 'auto-001',
      projectId: project1.id,
      name: 'Se Prioridade URGENTE, Notificar Gestor Imediatamente',
      trigger: 'TASK_CREATED',
      conditionsJson: JSON.stringify({ field: 'priority', operator: 'EQUALS', value: 'URGENT' }),
      actionsJson: JSON.stringify([{ action: 'SEND_NOTIFICATION', targetRole: 'ADMIN' }]),
      isActive: true,
      createdById: user1.id,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.automationRules.set(auto1.id, auto1);

    // --- Sprint 3 Seed Data ---
    // Task Presets (US24)
    const preset1: TaskPreset = {
      id: 'preset-001',
      title: 'Reunião de Alinhamento / Daily',
      description: 'Reunião rápida de alinhamento com a equipe (15 a 30 minutos)',
      defaultEffort: 0.5,
      category: 'Reunião',
      icon: 'video',
      createdAt: new Date()
    };
    const preset2: TaskPreset = {
      id: 'preset-002',
      title: 'Revisão de Código (Code Review)',
      description: 'Inspeção técnica de Pull Request e boas práticas de arquitetura',
      defaultEffort: 1.5,
      category: 'Qualidade',
      icon: 'code',
      createdAt: new Date()
    };
    const preset3: TaskPreset = {
      id: 'preset-003',
      title: 'Entrega de Relatório Executivo',
      description: 'Elaboração e conferência de métricas e status report',
      defaultEffort: 3.0,
      category: 'Relatório',
      icon: 'file-text',
      createdAt: new Date()
    };
    this.taskPresets.set(preset1.id, preset1);
    this.taskPresets.set(preset2.id, preset2);
    this.taskPresets.set(preset3.id, preset3);

    // Project Templates (US24)
    const tpl1: ProjectTemplate = {
      id: 'tpl-001',
      name: 'Template Ágil / Sprint Scrum',
      description: 'Estrutura padrão com planejamento, desenvolvimento, code review e retrospectiva',
      category: 'Desenvolvimento de Software',
      tasksJson: JSON.stringify([
        { title: 'Planejamento da Sprint', effortHours: 4, priority: 'HIGH' },
        { title: 'Desenvolvimento das User Stories', effortHours: 16, priority: 'MEDIUM' },
        { title: 'Revisão por Pares & Testes', effortHours: 6, priority: 'HIGH' },
        { title: 'Retrospectiva do Projeto', effortHours: 2, priority: 'LOW' }
      ]),
      createdById: user1.id,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.projectTemplates.set(tpl1.id, tpl1);

    // Custom Statuses (US26)
    const cs1: CustomStatus = {
      id: 'cs-001',
      projectId: project1.id,
      name: 'Em Revisão',
      color: '#8B5CF6',
      icon: 'eye',
      orderIndex: 3,
      isCompletedType: false,
      createdAt: new Date()
    };
    const cs2: CustomStatus = {
      id: 'cs-002',
      projectId: project1.id,
      name: 'Aguardando Insumo',
      color: '#F59E0B',
      icon: 'pause-circle',
      orderIndex: 4,
      isCompletedType: false,
      createdAt: new Date()
    };
    this.customStatuses.set(cs1.id, cs1);
    this.customStatuses.set(cs2.id, cs2);

    // Quick Note (US35)
    const note1: QuickNote = {
      id: 'note-001',
      userId: user1.id,
      projectId: project1.id,
      content: 'Verificar latência das chamadas WebRTC na rede móvel 4G',
      isConverted: false,
      convertedTaskId: null,
      createdAt: new Date()
    };
    this.quickNotes.set(note1.id, note1);

    // User Goal (US29)
    const goal1: UserGoal = {
      id: 'goal-001',
      userId: user1.id,
      projectId: project1.id,
      period: 'DAILY',
      targetCompletedTasks: 5,
      targetHours: 8.0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.userGoals.set(goal1.id, goal1);

    // External Condition (US34)
    const extCond1: ExternalCondition = {
      id: 'cond-001',
      taskId: task1.id,
      description: 'Liberação de credenciais de API do cliente corporativo',
      conditionType: 'CLIENT',
      isMet: false,
      dueDate: new Date(Date.now() + 86400000 * 3),
      metAt: null,
      createdAt: new Date()
    };
    this.externalConditions.set(extCond1.id, extCond1);

    // Activity Log inicial (US27)
    const actLog1: ActivityLog = {
      id: 'act-001',
      projectId: project1.id,
      taskId: task1.id,
      userId: user1.id,
      userName: user1.name,
      userAvatar: user1.avatarUrl,
      actionType: 'CREATE',
      detailsJson: JSON.stringify({ message: 'Projeto e tarefas iniciais criados com sucesso' }),
      createdAt: new Date()
    };
    this.activityLogs.set(actLog1.id, actLog1);
  }

  logChange(table: string, recordId: string, action: 'created' | 'updated' | 'deleted') {
    this.changeLogs.push({
      table,
      recordId,
      action,
      timestamp: new Date()
    });
  }

  // --- Tag Operations ---
  setTaskTags(taskId: string, projectId: string, tags?: any[]) {
    if (!Array.isArray(tags)) return;
    this.taskTags = this.taskTags.filter(tt => tt.taskId !== taskId);
    for (const tNameOrId of tags) {
      if (!tNameOrId) continue;
      let tagName = '';
      if (typeof tNameOrId === 'string') {
        tagName = tNameOrId.trim();
      } else if (typeof tNameOrId === 'object' && tNameOrId !== null) {
        tagName = (tNameOrId.name || tNameOrId.title || tNameOrId.id || '').trim();
      }
      if (!tagName || tagName === '[object Object]') continue;

      const targetProjId = projectId || 'proj-sinergia-001';
      let foundTag = Array.from(this.tags.values()).find(
        t => t.projectId === targetProjId && t.name.toLowerCase() === tagName.toLowerCase()
      );
      if (!foundTag) {
        const newTagId = 'tag-' + uuidv4().slice(0, 8);
        foundTag = {
          id: newTagId,
          name: tagName,
          color: '#3B82F6',
          projectId: targetProjId
        };
        this.tags.set(newTagId, foundTag);
      }
      this.taskTags.push({ taskId, tagId: foundTag.id });
    }
  }

  // --- Task Operations ---
  createTask(data: Partial<Task> & { team?: string; subtasks?: any[]; assignee?: any; tags?: any[] }): Task {
    const id = data.id || uuidv4();
    let projectId = data.projectId;
    if (!projectId && data.team) {
      const proj = Array.from(this.projects.values()).find(p => p.name.toLowerCase() === data.team!.toLowerCase());
      if (proj) projectId = proj.id;
    }
    if (!projectId) {
      projectId = 'proj-sinergia-001';
    }

    let parsedDue: Date | null = null;
    const rawDue = (data as any).dueDateIso || data.dueDate;
    if (rawDue) {
      if (rawDue instanceof Date) {
        parsedDue = isNaN(rawDue.getTime()) ? null : rawDue;
      } else if (typeof rawDue === 'string') {
        const d = new Date(rawDue);
        if (!isNaN(d.getTime())) {
          parsedDue = d;
        } else {
          const monthsMap: Record<string, number> = {
            jan: 0, fev: 1, mar: 2, abr: 3, mai: 4, jun: 5,
            jul: 6, ago: 7, set: 8, out: 9, nov: 10, dez: 11
          };
          const match = rawDue.match(/(\d{1,2})\s+de\s+([a-zA-Z]{3})(?:\s+às\s+(\d{1,2}):(\d{2}))?/i);
          if (match) {
            const day = parseInt(match[1], 10);
            const mStr = match[2].toLowerCase();
            const month = monthsMap[mStr] !== undefined ? monthsMap[mStr] : new Date().getMonth();
            const hour = match[3] ? parseInt(match[3], 10) : 18;
            const min = match[4] ? parseInt(match[4], 10) : 0;
            const year = new Date().getFullYear();
            const parsed = new Date(year, month, day, hour, min, 0);
            if (!isNaN(parsed.getTime())) parsedDue = parsed;
          }
        }
      }
    }

    const preservedDueIso = (typeof rawDue === 'string' && rawDue.includes('T'))
      ? rawDue.trim().replace(/\.\d+Z$/i, '').replace(/Z$/i, '')
      : null;

    const task: Task = {
      id,
      title: data.title || 'Nova Tarefa',
      description: data.description || '',
      priority: normalizePriority(data.priority),
      status: data.status || 'PENDING',
      effortHours: data.effortHours || 0,
      startDate: data.startDate ? new Date(data.startDate) : null,
      dueDate: parsedDue,
      ...(preservedDueIso ? { dueDateIso: preservedDueIso } : {}),
      projectId,
      team: data.team || this.projects.get(projectId)?.name || 'Meu Time',
      assigneeId: data.assigneeId || null,
      assigneeName: data.assigneeName || (typeof (data as any).assignee === 'string' ? (data as any).assignee : null),
      createdById: (data as any).createdById || ((data as any).creator ? (data as any).creator.id : null) || 'user-unknown',
      creatorName: (data as any).creatorName || ((data as any).creator ? (data as any).creator.name : null) || 'Criador',
      creatorAvatar: (data as any).creatorAvatar || ((data as any).creator ? (data as any).creator.avatarUrl : null) || null,
      assigneeAvatar: (data as any).assigneeAvatar || (data as any).avatar || null,
      avatar: (data as any).avatar || (data as any).assigneeAvatar || null,
      parentTaskId: data.parentTaskId || null,
      subtasks: Array.isArray(data.subtasks) ? data.subtasks : [],
      assignmentStatus: data.assignmentStatus || 'ACCEPTED',
      declinedReason: data.declinedReason || null,
      isRecurring: Boolean(data.isRecurring),
      recurrenceInterval: data.recurrenceInterval || null,
      recurrenceEnd: data.recurrenceEnd ? new Date(data.recurrenceEnd) : null,
      maxOccurrences: data.maxOccurrences !== undefined ? data.maxOccurrences : null,
      currentOccurrence: data.currentOccurrence || 1,
      rotationUserIds: Array.isArray(data.rotationUserIds) ? data.rotationUserIds : [],
      currentRotationIndex: data.currentRotationIndex || 0,
      version: data.version || 1,
      lockedBy: data.lockedBy || null,
      lockedAt: data.lockedAt ? new Date(data.lockedAt) : null,
      createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
      updatedAt: data.updatedAt ? new Date(data.updatedAt) : new Date(),
      deletedAt: null
    };
    if (Array.isArray((data as any).comments)) {
      (task as any).comments = (data as any).comments;
    }
    if (Array.isArray((data as any).attachments)) {
      (task as any).attachments = (data as any).attachments;
    }
    this.tasks.set(task.id, task);
    if (data.tags) {
      this.setTaskTags(task.id, task.projectId, data.tags);
    }
    this.logChange('tasks', task.id, 'created');

    // Sincroniza em segundo plano no PostgreSQL via Prisma
    prisma.project.findFirst({ where: { OR: [{ id: task.projectId }, { name: task.team || '' }] } })
      .then(async (proj) => {
        let actualProjectId = proj ? proj.id : null;
        if (!actualProjectId) {
          const newProj = await prisma.project.create({
            data: {
              name: task.team || 'Equipe Sinergia',
              description: 'Time sincronizado via mobile',
              color: '#2563EB'
            }
          });
          actualProjectId = newProj.id;
          this.projects.set(newProj.id, newProj);
        }
        await prisma.task.upsert({
          where: { id: task.id },
          update: {
            title: task.title,
            description: task.description,
            priority: task.priority as any,
            status: task.status as any,
            effortHours: task.effortHours,
            dueDate: task.dueDate,
            version: task.version,
            updatedAt: task.updatedAt
          },
          create: {
            id: task.id,
            title: task.title,
            description: task.description,
            priority: task.priority as any,
            status: task.status as any,
            effortHours: task.effortHours,
            dueDate: task.dueDate,
            projectId: actualProjectId,
            version: task.version,
            createdAt: task.createdAt,
            updatedAt: task.updatedAt
          }
        });
      }).catch(err => console.warn('[Prisma Task Sync Warning]', err.message));

    return task;
  }

  getTask(id: string): Task | undefined {
    const task = this.tasks.get(id);
    return task && !task.deletedAt ? task : undefined;
  }

  getTaskById(id: string): Task | undefined {
    return this.getTask(id);
  }

  getUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  createTag(name: string, color: string = '#2563EB', projectId: string = 'proj-1'): Tag {
    const id = 'tag-' + uuidv4().slice(0, 8);
    const tag: Tag = { id, name, color, projectId };
    this.tags.set(id, tag);
    return tag;
  }

  getTaskWithDetails(id: string) {
    const task = this.getTask(id);
    if (!task) return null;

    const subTasks = Array.from(this.tasks.values()).filter(t => t.parentTaskId === id && !t.deletedAt);
    const tagIds = this.taskTags.filter(tt => tt.taskId === id).map(tt => tt.tagId);
    const tags = tagIds.map(tid => this.tags.get(tid)).filter(Boolean) as Tag[];
    const repoComments = Array.from(this.comments.values()).filter(c => c.taskId === id);
    const taskComments = (task as any).comments || [];
    const combinedComments = [...taskComments];
    for (const rc of repoComments) {
      if (!combinedComments.some(tc => tc.id === rc.id || (tc.text === rc.content && tc.timestamp))) {
        combinedComments.push({
          id: rc.id,
          author: rc.authorId,
          text: rc.content,
          attachment: null,
          time: new Date(rc.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          timestamp: new Date(rc.createdAt).getTime(),
          mentions: rc.mentions
        });
      }
    }

    const repoAttachments = Array.from(this.attachments.values()).filter(a => a.taskId === id);
    const taskAttachments = (task as any).attachments || [];
    const combinedAttachments = [...taskAttachments, ...repoAttachments];

    const assignee = task.assigneeId ? this.users.get(task.assigneeId) : (task.assigneeName ? Array.from(this.users.values()).find(u => u.name.toLowerCase() === task.assigneeName!.toLowerCase()) : null);
    const creatorUser = (task as any).createdById ? this.users.get((task as any).createdById) : null;
    const creatorName = (task as any).creatorName || creatorUser?.name || 'Criador';
    const creatorAvatar = (task as any).creatorAvatar || creatorUser?.avatarUrl || null;
    const creator = creatorUser ? { id: creatorUser.id, name: creatorUser.name, avatarUrl: creatorUser.avatarUrl } : { id: (task as any).createdById || 'user-unknown', name: creatorName, avatarUrl: creatorAvatar };

    const project = this.projects.get(task.projectId);
    const team = task.team || project?.name || 'Meu Time';

    const rawIsoDue = (task as any).dueDateIso || (task.dueDate ? (task.dueDate instanceof Date ? (isNaN(task.dueDate.getTime()) ? null : task.dueDate.toISOString()) : String(task.dueDate)) : null);
    const isoDue = typeof rawIsoDue === 'string' ? rawIsoDue.replace(/\.\d+Z$/i, '').replace(/Z$/i, '') : rawIsoDue;

    return {
      ...task,
      dueDate: isoDue || (task as any).dueDate || null,
      dueDateIso: isoDue || (task as any).dueDateIso || null,
      team,
      createdById: (task as any).createdById || (creatorUser ? creatorUser.id : 'user-unknown'),
      creatorName,
      creatorAvatar,
      creator,
      updatedById: (task as any).updatedById || null,
      updatedByName: (task as any).updatedByName || null,
      updatedByAvatar: (task as any).updatedByAvatar || null,
      avatar: (((task as any).avatar && !(task as any).avatar.includes('api.dicebear.com/7.x/avataaars')) || (task.assigneeAvatar && !task.assigneeAvatar.includes('api.dicebear.com/7.x/avataaars')))
        ? ((task as any).avatar || task.assigneeAvatar)
        : ((assignee?.avatarUrl && !assignee.avatarUrl.includes('api.dicebear.com/7.x/avataaars')) ? assignee.avatarUrl : ((task as any).avatar || task.assigneeAvatar || assignee?.avatarUrl || null)),
      assigneeAvatar: (((task as any).avatar && !(task as any).avatar.includes('api.dicebear.com/7.x/avataaars')) || (task.assigneeAvatar && !task.assigneeAvatar.includes('api.dicebear.com/7.x/avataaars')))
        ? ((task as any).avatar || task.assigneeAvatar)
        : ((assignee?.avatarUrl && !assignee.avatarUrl.includes('api.dicebear.com/7.x/avataaars')) ? assignee.avatarUrl : (task.assigneeAvatar || (task as any).avatar || assignee?.avatarUrl || null)),
      assignee: assignee ? { id: assignee.id, name: assignee.name, email: assignee.email, avatarUrl: ((task as any).avatar || task.assigneeAvatar || assignee.avatarUrl) } : (task.assigneeName ? { id: task.assigneeId || 'assigned', name: task.assigneeName, avatarUrl: ((task as any).avatar || task.assigneeAvatar || null) } : null),
      subTasks: (task.subtasks && task.subtasks.length > 0) ? task.subtasks : subTasks,
      subtasks: (task.subtasks && task.subtasks.length > 0) ? task.subtasks : subTasks,
      tags,
      comments: combinedComments,
      attachments: combinedAttachments,
      dependencies: Array.from(this.taskDependencies.values()).filter(d => d.taskId === id),
      prerequisites: Array.from(this.taskDependencies.values()).filter(d => d.dependsOnTaskId === id),
      checklist: Array.from(this.taskChecklists.values())
        .filter(c => c.taskId === id)
        .sort((a, b) => a.orderIndex - b.orderIndex),
      assignmentStatus: task.assignmentStatus || 'ACCEPTED',
      declinedReason: task.declinedReason || null,
      isRecurring: task.isRecurring || false,
      recurrenceInterval: task.recurrenceInterval || null,
      recurrenceEnd: task.recurrenceEnd || null,
      maxOccurrences: task.maxOccurrences || null,
      currentOccurrence: task.currentOccurrence || 1,
      rotationUserIds: task.rotationUserIds || [],
      currentRotationIndex: task.currentRotationIndex || 0
    };
  }

  getAllTasks(filter?: {
    projectId?: string;
    team?: string;
    tag?: string;
    tags?: string | string[];
    status?: TaskStatus;
    statuses?: TaskStatus[];
    priority?: Priority;
    priorities?: Priority[];
    assigneeId?: string;
    scope?: 'all' | 'root_only' | 'subtasks_only';
    dueDateStart?: string | Date;
    dueDateEnd?: string | Date;
    overdue?: boolean | string;
    query?: string;
  }): any[] {
    let result = Array.from(this.tasks.values()).filter(t => !t.deletedAt);

    if (filter?.projectId) {
      result = result.filter(t => t.projectId === filter.projectId || t.team === filter.projectId);
    }
    if (filter?.team) {
      result = result.filter(t => t.team?.toLowerCase() === filter.team?.toLowerCase());
    }
    if (filter?.status) {
      result = result.filter(t => t.status === filter.status);
    }
    if (filter?.statuses && filter.statuses.length > 0) {
      result = result.filter(t => filter.statuses!.includes(t.status));
    }
    if (filter?.priority) {
      result = result.filter(t => t.priority === filter.priority);
    }
    if (filter?.priorities && filter.priorities.length > 0) {
      result = result.filter(t => filter.priorities!.includes(t.priority));
    }

    // 1. Escopo (Root vs Subtasks) - BE-05.1
    if (filter?.scope === 'root_only') {
      result = result.filter(t => !t.parentTaskId);
    } else if (filter?.scope === 'subtasks_only') {
      result = result.filter(t => !!t.parentTaskId);
    }

    // 2. Responsável - BE-05.1
    if (filter?.assigneeId) {
      result = result.filter(t => t.assigneeId === filter.assigneeId);
    }

    // 3. Múltiplas Tags ou Tag única - BE-05.1
    const rawTags = filter?.tags !== undefined ? filter.tags : filter?.tag;
    if (rawTags) {
      const requestedTags = (Array.isArray(rawTags) ? rawTags : rawTags.split(',')).map(s => s.trim().toLowerCase()).filter(Boolean);
      if (requestedTags.length > 0) {
        result = result.filter(t => {
          const taskTagIds = this.taskTags.filter(tt => tt.taskId === t.id).map(tt => tt.tagId);
          return taskTagIds.some(tid => {
            const tagObj = this.tags.get(tid);
            return tagObj && (requestedTags.includes(tagObj.id.toLowerCase()) || requestedTags.includes(tagObj.name.toLowerCase()));
          });
        });
      }
    }

    // 4. Overdue (tarefas atrasadas não concluídas) - BE-05.1
    if (filter?.overdue === true || filter?.overdue === 'true') {
      const now = new Date();
      result = result.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== 'COMPLETED');
    }

    // 5. Intervalo de Vencimento - BE-05.1
    if (filter?.dueDateStart) {
      const start = new Date(filter.dueDateStart);
      result = result.filter(t => t.dueDate && new Date(t.dueDate) >= start);
    }
    if (filter?.dueDateEnd) {
      const end = new Date(filter.dueDateEnd);
      result = result.filter(t => t.dueDate && new Date(t.dueDate) <= end);
    }

    // 6. Busca por texto
    if (filter?.query) {
      const q = filter.query.toLowerCase();
      result = result.filter(t => 
        t.title.toLowerCase().includes(q) || 
        (t.description && t.description.toLowerCase().includes(q))
      );
    }

    return result.map(t => this.getTaskWithDetails(t.id));
  }

  // US06: Bloqueio de Edição Simultânea
  lockTask(id: string, user: { id: string; name: string; avatarUrl?: string }): { success: boolean; task?: any; lockedBy?: any; isSelf?: boolean } {
    const task = this.tasks.get(id);
    if (!task || task.deletedAt) return { success: false };

    const now = new Date();
    if (task.lockedBy && task.lockedBy.id !== user.id && task.lockedAt) {
      const diffMs = now.getTime() - new Date(task.lockedAt).getTime();
      if (diffMs < 5 * 60 * 1000) {
        return { success: false, lockedBy: task.lockedBy, task: this.getTaskWithDetails(id) };
      }
    }

    task.lockedBy = user;
    task.lockedAt = now;
    task.updatedAt = now;
    this.tasks.set(id, task);
    this.logChange('tasks', id, 'updated');
    return { success: true, task: this.getTaskWithDetails(id), isSelf: true };
  }

  unlockTask(id: string, userId?: string): { success: boolean; task?: any } {
    const task = this.tasks.get(id);
    if (!task) return { success: false };

    if (userId && task.lockedBy && task.lockedBy.id !== userId) {
      const diffMs = new Date().getTime() - new Date(task.lockedAt || 0).getTime();
      if (diffMs < 5 * 60 * 1000) {
        return { success: false, task: this.getTaskWithDetails(id) };
      }
    }

    task.lockedBy = null;
    task.lockedAt = null;
    task.updatedAt = new Date();
    this.tasks.set(id, task);
    this.logChange('tasks', id, 'updated');
    return { success: true, task: this.getTaskWithDetails(id) };
  }

  updateTask(id: string, expectedVersion: number, data: Partial<Task> & { userId?: string }): { task?: Task; conflict?: boolean; locked?: boolean; lockedBy?: any; currentVersion?: number } {
    const existing = this.tasks.get(id);
    if (!existing || existing.deletedAt) {
      return { conflict: false };
    }

    // US06: Bloqueio de Edição Simultânea por outro usuário
    if (data.userId && existing.lockedBy && existing.lockedBy.id !== data.userId) {
      const diffMs = new Date().getTime() - new Date(existing.lockedAt || 0).getTime();
      if (diffMs < 5 * 60 * 1000) {
        return {
          conflict: true,
          locked: true,
          lockedBy: existing.lockedBy,
          currentVersion: existing.version,
          task: existing
        };
      }
    }

    // US06: Lock Otimista - verifica se versão informada pelo cliente bate com a versão no banco
    if (expectedVersion !== undefined && existing.version !== expectedVersion) {
      return {
        conflict: true,
        currentVersion: existing.version,
        task: existing
      };
    }

    const { userId, tags, ...cleanData } = data as any;

    if (Array.isArray(tags)) {
      this.setTaskTags(id, existing.projectId, tags);
    }

    let parsedDue: Date | null | undefined = undefined;
    if ((data as any).dueDateIso !== undefined || (data as any).dueDate !== undefined) {
      const rawDue = (data as any).dueDateIso !== undefined ? (data as any).dueDateIso : (data as any).dueDate;
      if (!rawDue) {
        parsedDue = null;
      } else if (rawDue instanceof Date) {
        parsedDue = isNaN(rawDue.getTime()) ? null : rawDue;
      } else if (typeof rawDue === 'string') {
        const d = new Date(rawDue);
        if (!isNaN(d.getTime())) {
          parsedDue = d;
        } else {
          const monthsMap: Record<string, number> = {
            jan: 0, fev: 1, mar: 2, abr: 3, mai: 4, jun: 5,
            jul: 6, ago: 7, set: 8, out: 9, nov: 10, dez: 11
          };
          const match = rawDue.match(/(\d{1,2})\s+de\s+([a-zA-Z]{3})(?:\s+às\s+(\d{1,2}):(\d{2}))?/i);
          if (match) {
            const day = parseInt(match[1], 10);
            const mStr = match[2].toLowerCase();
            const month = monthsMap[mStr] !== undefined ? monthsMap[mStr] : new Date().getMonth();
            const hour = match[3] ? parseInt(match[3], 10) : 18;
            const min = match[4] ? parseInt(match[4], 10) : 0;
            const year = new Date().getFullYear();
            const parsed = new Date(year, month, day, hour, min, 0);
            if (!isNaN(parsed.getTime())) parsedDue = parsed;
          }
        }
      }
    }

    const cleanAvatar = (cleanData as any).avatar || (cleanData as any).assigneeAvatar || (cleanData.assigneeName && cleanData.assigneeName !== existing.assigneeName ? null : ((existing as any).avatar || existing.assigneeAvatar)) || null;
    const cleanAssigneeAvatar = (cleanData as any).assigneeAvatar || (cleanData as any).avatar || (cleanData.assigneeName && cleanData.assigneeName !== existing.assigneeName ? null : (existing.assigneeAvatar || (existing as any).avatar)) || null;

    const rawUpdateDue = (data as any).dueDateIso !== undefined ? (data as any).dueDateIso : (data as any).dueDate;
    const preservedUpdateDueIso = (typeof rawUpdateDue === 'string' && rawUpdateDue.includes('T'))
      ? rawUpdateDue.trim().replace(/\.\d+Z$/i, '').replace(/Z$/i, '')
      : ((existing as any).dueDateIso || undefined);

    const updated: Task = {
      ...existing,
      ...cleanData,
      avatar: cleanAvatar,
      assigneeAvatar: cleanAssigneeAvatar,
      createdById: existing.createdById,
      creatorName: existing.creatorName,
      creatorAvatar: existing.creatorAvatar,
      creator: existing.creator,
      // Registro de quem realizou a modificação (sem alterar o criador imutável)
      updatedById: (data as any).updatedById || (cleanData as any).updatedById || (data as any).userId || (existing as any).updatedById || null,
      updatedByName: (data as any).updatedByName || (cleanData as any).updatedByName || (data as any).userName || (existing as any).updatedByName || null,
      updatedByAvatar: (data as any).updatedByAvatar || (cleanData as any).updatedByAvatar || (existing as any).updatedByAvatar || null,
      priority: (cleanData as any).priority !== undefined ? normalizePriority((cleanData as any).priority) : existing.priority,
      dueDate: parsedDue !== undefined ? parsedDue : existing.dueDate,
      ...(preservedUpdateDueIso ? { dueDateIso: preservedUpdateDueIso } : {}),
      team: (data as any).team || existing.team,
      subtasks: (data as any).subtasks !== undefined ? (data as any).subtasks : existing.subtasks,
      lockedBy: (data as any).lockedBy !== undefined ? (data as any).lockedBy : null, // Libera o lock após conclusão da edição se não informado
      lockedAt: (data as any).lockedAt !== undefined ? (data as any).lockedAt : null,
      version: (data as any).version !== undefined ? Math.max(Number((data as any).version) + 1, existing.version + 1) : existing.version + 1,
      updatedAt: new Date()
    };
    if (Array.isArray(tags)) {
      (updated as any).tags = tags;
    }
    if (Array.isArray((data as any).comments)) {
      (updated as any).comments = (data as any).comments;
    } else if ((existing as any).comments) {
      (updated as any).comments = (existing as any).comments;
    }
    if (Array.isArray((data as any).attachments)) {
      (updated as any).attachments = (data as any).attachments;
    } else if ((existing as any).attachments) {
      (updated as any).attachments = (existing as any).attachments;
    }
    this.tasks.set(id, updated);
    this.logChange('tasks', id, 'updated');

    // US27: Registra auditoria quando o responsável for alterado manualmente por um usuário
    if (updated.assigneeName && existing.assigneeName && updated.assigneeName !== existing.assigneeName) {
      this.addActivityLog({
        projectId: existing.projectId || 'proj-sinergia-001',
        taskId: id,
        userId: updated.updatedById || data.userId || 'user-anon',
        userName: updated.updatedByName || (data as any).userName || 'Membro do Time',
        userAvatar: updated.updatedByAvatar || null,
        actionType: 'REASSIGN',
        detailsJson: JSON.stringify({
          message: `Alterou o responsável da tarefa "${existing.title}" de "${existing.assigneeName}" para "${updated.assigneeName}"`,
          from: existing.assigneeName,
          to: updated.assigneeName,
          taskTitle: existing.title
        })
      });
    }

    prisma.task.update({
      where: { id },
      data: {
        title: updated.title,
        description: updated.description,
        priority: updated.priority as any,
        status: updated.status as any,
        effortHours: updated.effortHours,
        dueDate: updated.dueDate,
        version: updated.version,
        updatedAt: updated.updatedAt
      }
    }).catch(e => console.warn('[Prisma updateTask warning]', e.message));

    return { task: updated, conflict: false };
  }

  deleteTask(id: string): boolean {
    const task = this.tasks.get(id);
    if (!task) return false;
    task.deletedAt = new Date();
    task.updatedAt = new Date();
    this.tasks.set(id, task);
    this.logChange('tasks', id, 'deleted');

    prisma.task.update({
      where: { id },
      data: { deletedAt: new Date() }
    }).catch(e => console.warn('[Prisma deleteTask warning]', e.message));

    return true;
  }

  // --- Subtask Hierarchy ---
  getSubtasks(parentTaskId: string): Task[] {
    return Array.from(this.tasks.values()).filter(t => t.parentTaskId === parentTaskId && !t.deletedAt);
  }

  // --- Invites & ACL (US03) ---
  createInvite(data: { projectId?: string; taskId?: string; role: Role; expiresInHours?: number; createdById: string }): InviteToken {
    const token = 'sinergia-inv-' + uuidv4().substring(0, 8);
    const expiresAt = new Date(Date.now() + (data.expiresInHours || 48) * 3600000);
    const invite: InviteToken = {
      id: uuidv4(),
      token,
      projectId: data.projectId || null,
      taskId: data.taskId || null,
      role: data.role,
      expiresAt,
      maxUses: 10,
      usesCount: 0,
      createdById: data.createdById,
      createdAt: new Date()
    };
    this.inviteTokens.set(token, invite);
    return invite;
  }

  acceptInvite(token: string, userId: string): { success: boolean; message: string; role?: Role; projectId?: string } {
    const invite = this.inviteTokens.get(token);
    if (!invite) {
      return { success: false, message: 'Convite inválido ou não encontrado.' };
    }
    if (new Date() > invite.expiresAt) {
      return { success: false, message: 'Este convite expirou.' };
    }
    if (invite.usesCount >= invite.maxUses) {
      return { success: false, message: 'Limite de utilizações deste convite atingido.' };
    }

    invite.usesCount += 1;
    this.inviteTokens.set(token, invite);

    if (invite.projectId) {
      const pmId = `pm-${uuidv4().substring(0, 6)}`;
      this.projectMembers.set(pmId, {
        id: pmId,
        projectId: invite.projectId,
        userId,
        role: invite.role,
        createdAt: new Date()
      });
      return {
        success: true,
        message: `Acesso concedido ao projeto com papel ${invite.role}.`,
        role: invite.role,
        projectId: invite.projectId
      };
    }

    return { success: true, message: 'Convite aceito com sucesso.', role: invite.role };
  }

  // --- Comments & Mentions (US04) ---
  createComment(data: { taskId: string; authorId: string; content: string }): Comment {
    // Extrai menções com @
    const mentionRegex = /@([a-zA-Z0-9_.-]+)/g;
    const matches = data.content.match(mentionRegex) || [];
    const mentions = matches.map(m => m.substring(1));

    const comment: Comment = {
      id: uuidv4(),
      taskId: data.taskId,
      authorId: data.authorId,
      content: data.content,
      mentions,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.comments.set(comment.id, comment);
    this.logChange('comments', comment.id, 'created');
    return comment;
  }

  // --- Attachments (US04) ---
  createAttachment(data: { taskId: string; commentId?: string; fileName: string; fileType: string; fileSize: number; storageKey: string; url: string }): Attachment {
    const attachment: Attachment = {
      id: uuidv4(),
      taskId: data.taskId,
      commentId: data.commentId || null,
      fileName: data.fileName,
      fileType: data.fileType,
      fileSize: data.fileSize,
      storageKey: data.storageKey,
      url: data.url,
      createdAt: new Date()
    };
    this.attachments.set(attachment.id, attachment);
    this.logChange('attachments', attachment.id, 'created');
    return attachment;
  }

  // --- Delta Sync Protocol (US02) ---
  getChangesSince(lastPulledAt: Date, filterProjectId?: string) {
    const changes: Record<string, { created: any[]; updated: any[]; deleted: string[] }> = {
      tasks: { created: [], updated: [], deleted: [] },
      comments: { created: [], updated: [], deleted: [] },
      attachments: { created: [], updated: [], deleted: [] }
    };

    const isInitialPull = lastPulledAt.getTime() === 0;

    for (const task of this.tasks.values()) {
      if (filterProjectId) {
        const f = filterProjectId.trim().toLowerCase();
        const matchesProject = task.projectId && task.projectId.toLowerCase() === f;
        const matchesTeam = task.team && task.team.trim().toLowerCase() === f;
        if (!matchesProject && !matchesTeam) {
          continue;
        }
      }

      if (task.deletedAt) {
        changes.tasks.deleted.push(task.id);
      } else {
        const details = this.getTaskWithDetails(task.id);
        if (isInitialPull) {
          changes.tasks.created.push(details);
        } else if (task.createdAt > lastPulledAt) {
          changes.tasks.created.push(details);
        } else if (task.updatedAt > lastPulledAt || (task.lockedAt && task.lockedAt > lastPulledAt)) {
          changes.tasks.updated.push(details);
        }
      }
    }

    for (const comment of this.comments.values()) {
      if (comment.createdAt > lastPulledAt) {
        changes.comments.created.push(comment);
      } else if (comment.updatedAt > lastPulledAt) {
        changes.comments.updated.push(comment);
      }
    }

    for (const attachment of this.attachments.values()) {
      if (attachment.createdAt > lastPulledAt) {
        changes.attachments.created.push(attachment);
      }
    }

    return changes;
  }

  applyClientPush(changes: Record<string, { created: any[]; updated: any[]; deleted: string[] }>) {
    let appliedCount = 0;

    if (changes.tasks) {
      for (const t of changes.tasks.created || []) {
        this.createTask(t);
        appliedCount++;
      }
      for (const t of changes.tasks.updated || []) {
        const existing = this.tasks.get(t.id);
        const ver = existing ? existing.version : (t.version || 1);
        this.updateTask(t.id, ver, t);
        appliedCount++;
      }
      for (const id of changes.tasks.deleted || []) {
        this.deleteTask(id);
        appliedCount++;
      }
    }

    if (changes.comments) {
      for (const c of changes.comments.created || []) {
        this.createComment(c);
        appliedCount++;
      }
    }

    return { success: true, appliedCount };
  }

  // ==========================================
  // SPRINT 2: DEPENDENCY MANAGEMENT (US10 / DB-10.1 / BE-10.2)
  // ==========================================
  addDependency(taskId: string, dependsOnTaskId: string, dependencyType: DependencyType = 'FINISH_TO_START'): TaskDependency {
    if (taskId === dependsOnTaskId) {
      throw new Error('Uma tarefa não pode depender de si mesma.');
    }
    const existing = Array.from(this.taskDependencies.values()).find(
      d => d.taskId === taskId && d.dependsOnTaskId === dependsOnTaskId
    );
    if (existing) return existing;

    const id = 'dep-' + uuidv4().slice(0, 8);
    const dep: TaskDependency = {
      id,
      taskId,
      dependsOnTaskId,
      dependencyType,
      createdAt: new Date()
    };
    this.taskDependencies.set(id, dep);
    this.logChange('taskDependencies', id, 'created');
    return dep;
  }

  removeDependency(id: string): boolean {
    const exists = this.taskDependencies.has(id);
    if (exists) {
      this.taskDependencies.delete(id);
      this.logChange('taskDependencies', id, 'deleted');
    }
    return exists;
  }

  getTaskDependencies(taskId: string): TaskDependency[] {
    return Array.from(this.taskDependencies.values()).filter(d => d.taskId === taskId);
  }

  getTaskPrerequisites(taskId: string): TaskDependency[] {
    return Array.from(this.taskDependencies.values()).filter(d => d.dependsOnTaskId === taskId);
  }

  // ==========================================
  // SPRINT 2: CHECKLIST & CLONAGEM (US21 / DB-21.1 / BE-21.2)
  // ==========================================
  addChecklistItem(taskId: string, title: string, assigneeId?: string | null): TaskChecklistItem {
    const id = 'chk-' + uuidv4().slice(0, 8);
    const existingItems = Array.from(this.taskChecklists.values()).filter(c => c.taskId === taskId);
    const assignee = assigneeId ? this.users.get(assigneeId) : null;
    const item: TaskChecklistItem = {
      id,
      taskId,
      title,
      isCompleted: false,
      completedAt: null,
      assigneeId: assigneeId || null,
      assigneeName: assignee?.name || null,
      orderIndex: existingItems.length,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.taskChecklists.set(id, item);
    this.logChange('taskChecklists', id, 'created');
    return item;
  }

  updateChecklistItem(itemId: string, data: Partial<TaskChecklistItem>): TaskChecklistItem | undefined {
    const item = this.taskChecklists.get(itemId);
    if (!item) return undefined;
    if (data.title !== undefined) item.title = data.title;
    if (data.isCompleted !== undefined) {
      item.isCompleted = data.isCompleted;
      item.completedAt = data.isCompleted ? new Date() : null;
    }
    if (data.assigneeId !== undefined) {
      item.assigneeId = data.assigneeId;
      const assignee = data.assigneeId ? this.users.get(data.assigneeId) : null;
      item.assigneeName = assignee?.name || null;
    }
    if (data.orderIndex !== undefined) item.orderIndex = data.orderIndex;
    item.updatedAt = new Date();
    this.taskChecklists.set(itemId, item);
    this.logChange('taskChecklists', itemId, 'updated');
    return item;
  }

  deleteChecklistItem(itemId: string): boolean {
    const exists = this.taskChecklists.has(itemId);
    if (exists) {
      this.taskChecklists.delete(itemId);
      this.logChange('taskChecklists', itemId, 'deleted');
    }
    return exists;
  }

  getTaskChecklist(taskId: string): TaskChecklistItem[] {
    return Array.from(this.taskChecklists.values())
      .filter(c => c.taskId === taskId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }

  cloneTask(taskId: string, dateOffsetDays: number = 0): any {
    const original = this.getTaskWithDetails(taskId);
    if (!original) throw new Error('Tarefa original não encontrada para duplicação.');

    const offsetMs = dateOffsetDays * 86400000;
    const now = new Date();
    const newDueDate = original.dueDate ? new Date(new Date(original.dueDate).getTime() + offsetMs) : null;
    const newStartDate = original.startDate ? new Date(new Date(original.startDate).getTime() + offsetMs) : now;

    const cloned = this.createTask({
      title: `${original.title} (Cópia)`,
      description: original.description,
      priority: original.priority,
      status: 'PENDING',
      effortHours: original.effortHours,
      startDate: newStartDate,
      dueDate: newDueDate,
      projectId: original.projectId,
      team: original.team,
      assigneeId: original.assigneeId,
      parentTaskId: null
    });

    const checklists = this.getTaskChecklist(taskId);
    for (const item of checklists) {
      this.addChecklistItem(cloned.id, item.title, item.assigneeId);
    }

    return this.getTaskWithDetails(cloned.id);
  }

  // ==========================================
  // SPRINT 2: AUSÊNCIAS & ACEITE DE TAREFAS (US22 / DB-22.1 / BE-22.2)
  // ==========================================
  addUserAbsence(userId: string, type: AbsenceType, startDate: Date, endDate: Date, reason?: string | null): UserAbsence {
    const id = 'abs-' + uuidv4().slice(0, 8);
    const absence: UserAbsence = {
      id,
      userId,
      type,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason: reason || null,
      createdAt: new Date()
    };
    this.userAbsences.set(id, absence);
    this.logChange('userAbsences', id, 'created');
    return absence;
  }

  getUserAbsences(userId: string): UserAbsence[] {
    return Array.from(this.userAbsences.values()).filter(a => a.userId === userId);
  }

  isUserAbsent(userId: string, targetDate: Date = new Date()): boolean {
    const target = targetDate.getTime();
    return Array.from(this.userAbsences.values()).some(a => {
      return a.userId === userId && target >= new Date(a.startDate).getTime() && target <= new Date(a.endDate).getTime();
    });
  }

  // ==========================================
  // SPRINT 2: REGRAS DE AUTOMAÇÃO JSON (US15 / DB-15.1 / BE-15.2)
  // ==========================================
  addAutomationRule(data: {
    projectId: string;
    name: string;
    trigger: AutomationTrigger;
    conditionsJson: string;
    actionsJson: string;
    createdById: string;
    isActive?: boolean;
  }): AutomationRule {
    const id = 'auto-' + uuidv4().slice(0, 8);
    const rule: AutomationRule = {
      id,
      projectId: data.projectId,
      name: data.name,
      trigger: data.trigger,
      conditionsJson: data.conditionsJson,
      actionsJson: data.actionsJson,
      isActive: data.isActive !== undefined ? data.isActive : true,
      createdById: data.createdById,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.automationRules.set(id, rule);
    this.logChange('automationRules', id, 'created');
    return rule;
  }

  getAutomationRules(projectId?: string): AutomationRule[] {
    const all = Array.from(this.automationRules.values());
    if (!projectId) return all;
    return all.filter(r => r.projectId === projectId);
  }

  toggleAutomationRule(id: string, isActive?: boolean): AutomationRule | undefined {
    const rule = this.automationRules.get(id);
    if (!rule) return undefined;
    rule.isActive = isActive !== undefined ? Boolean(isActive) : !rule.isActive;
    rule.updatedAt = new Date();
    this.automationRules.set(id, rule);
    this.logChange('automationRules', id, 'updated');
    return rule;
  }

  private _oldGetAutomationRules_unused(projectId: string): AutomationRule[] {
    return Array.from(this.automationRules.values()).filter(r => r.projectId === projectId);
  }

  deleteAutomationRule(id: string): boolean {
    const exists = this.automationRules.has(id);
    if (exists) {
      this.automationRules.delete(id);
      this.logChange('automationRules', id, 'deleted');
    }
    return exists;
  }

  // US24: Gestão de Membros
  updateProjectMemberRole(projectId: string, userId: string, newRole: Role): boolean {
    const member = Array.from(this.projectMembers.values()).find(pm =>
      (pm.projectId === projectId || this.projects.get(pm.projectId)?.name.toLowerCase() === projectId.toLowerCase()) &&
      (pm.userId === userId || this.users.get(pm.userId)?.name.toLowerCase() === userId.toLowerCase())
    );
    if (member) {
      member.role = newRole;
      return true;
    }
    const pmId = 'pm-' + uuidv4().slice(0, 8);
    this.projectMembers.set(pmId, {
      id: pmId,
      projectId,
      userId,
      role: newRole,
      createdAt: new Date()
    });
    return true;
  }

  removeProjectMember(projectId: string, userId: string): boolean {
    const key = Array.from(this.projectMembers.entries()).find(([k, pm]) =>
      (pm.projectId === projectId || this.projects.get(pm.projectId)?.name.toLowerCase() === projectId.toLowerCase()) &&
      (pm.userId === userId || this.users.get(pm.userId)?.name.toLowerCase() === userId.toLowerCase())
    )?.[0];
    if (key) {
      this.projectMembers.delete(key);
      return true;
    }
    return false;
  }

  addProjectMemberDirect(projectId: string, userData: { name: string; email: string; avatarUrl?: string }, role: Role): { user: User; member: ProjectMember } {
    let user = Array.from(this.users.values()).find(u => u.email.toLowerCase() === userData.email.toLowerCase());
    if (!user) {
      user = {
        id: 'user-' + uuidv4().slice(0, 8),
        name: userData.name,
        email: userData.email,
        avatarUrl: (userData.avatarUrl && !userData.avatarUrl.includes('api.dicebear.com')) ? userData.avatarUrl : null,
        fcmToken: null,
        quietUntil: null,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.users.set(user.id, user);
    }

    let prj = this.projects.get(projectId) || Array.from(this.projects.values()).find(p => p.name.toLowerCase() === projectId.toLowerCase());
    const targetProjId = prj ? prj.id : projectId;

    let member = Array.from(this.projectMembers.values()).find(pm =>
      (pm.projectId === targetProjId || this.projects.get(pm.projectId)?.name.toLowerCase() === targetProjId.toLowerCase()) &&
      pm.userId === user!.id
    );
    if (member) {
      member.role = role;
    } else {
      const pmId = 'pm-' + uuidv4().slice(0, 8);
      member = {
        id: pmId,
        projectId: targetProjId,
        userId: user.id,
        role,
        createdAt: new Date()
      };
      this.projectMembers.set(pmId, member);
    }
    return { user, member };
  }

  updateUserAvatar(identifier: string, avatarUrl: string): User | undefined {
    let user = this.users.get(identifier);
    if (!user) {
      user = Array.from(this.users.values()).find(u =>
        u.id === identifier ||
        u.email.toLowerCase() === identifier.toLowerCase() ||
        u.name.toLowerCase() === identifier.toLowerCase()
      );
    }
    if (user) {
      user.avatarUrl = avatarUrl;
      user.updatedAt = new Date();
      this.changeLogs.push({
        table: 'users',
        recordId: user.id,
        action: 'updated',
        timestamp: new Date()
      });
      return user;
    }
    return undefined;
  }

  // ==========================================
  // SPRINT 3: DATA ACCESS & REPOSITORY HELPERS
  // ==========================================

  // --- US16: Aprovação de Tarefas Concluídas ---
  updateTaskApproval(taskId: string, status: ApprovalStatus, approvedById?: string, rejectionReason?: string): Task | undefined {
    const task = this.tasks.get(taskId);
    if (!task) return undefined;
    task.approvalStatus = status;
    if (status === 'APPROVED') {
      task.approvedById = approvedById || null;
      task.approvedAt = new Date();
      task.rejectionReason = null;
    } else if (status === 'REJECTED') {
      task.status = 'IN_PROGRESS';
      task.rejectionReason = rejectionReason || 'Revisão solicitada pelo gestor.';
    }
    task.updatedAt = new Date();
    this.logChange('tasks', task.id, 'updated');
    return task;
  }

  // --- US24: Modelos de Projetos e Presets de Tarefas ---
  getProjectTemplates(): ProjectTemplate[] {
    return Array.from(this.projectTemplates.values());
  }

  createProjectTemplate(data: Partial<ProjectTemplate>): ProjectTemplate {
    const id = data.id || 'tpl-' + uuidv4().slice(0, 8);
    const template: ProjectTemplate = {
      id,
      name: data.name || 'Novo Modelo de Projeto',
      description: data.description || null,
      category: data.category || 'Geral',
      tasksJson: data.tasksJson || '[]',
      createdById: data.createdById || null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.projectTemplates.set(id, template);
    this.logChange('projectTemplates', id, 'created');
    return template;
  }

  getTaskPresets(): TaskPreset[] {
    return Array.from(this.taskPresets.values());
  }

  createTaskPreset(data: Partial<TaskPreset>): TaskPreset {
    const id = data.id || 'preset-' + uuidv4().slice(0, 8);
    const preset: TaskPreset = {
      id,
      title: data.title || 'Nova Atividade',
      description: data.description || null,
      defaultEffort: data.defaultEffort || 2.0,
      category: data.category || 'Geral',
      icon: data.icon || 'check-square',
      createdAt: new Date()
    };
    this.taskPresets.set(id, preset);
    return preset;
  }

  // --- US25: Custos Financeiros e Orçamento ---
  calculateProjectCosts(projectId: string): { totalEstimatedCost: number; actualCost: number; tasksCount: number } {
    const tasks = Array.from(this.tasks.values()).filter(t => t.projectId === projectId && !t.deletedAt);
    let totalEstimatedCost = 0;
    let actualCost = 0;

    tasks.forEach(t => {
      const rate = t.costRate || 50; // taxa padrão R$ 50/h se não informada
      const hours = t.effortHours || 4;
      const taskCost = t.costType === 'FIXED' ? (t.costRate || 200) : (hours * rate);
      totalEstimatedCost += taskCost;
      if (t.status === 'COMPLETED') {
        actualCost += taskCost;
      }
    });

    return { totalEstimatedCost, actualCost, tasksCount: tasks.length };
  }

  // --- US26: Status Personalizados e Arquivamento ---
  getCustomStatuses(projectId?: string): CustomStatus[] {
    if (!projectId) return Array.from(this.customStatuses.values());
    return Array.from(this.customStatuses.values()).filter(cs => cs.projectId === projectId || cs.projectId === 'proj-sinergia-001');
  }

  createCustomStatus(data: Partial<CustomStatus>): CustomStatus {
    const id = data.id || 'cs-' + uuidv4().slice(0, 8);
    const status: CustomStatus = {
      id,
      projectId: data.projectId || 'proj-sinergia-001',
      name: data.name || 'Novo Status',
      color: data.color || '#64748B',
      icon: data.icon || 'circle',
      orderIndex: data.orderIndex || 0,
      isCompletedType: Boolean(data.isCompletedType),
      createdAt: new Date()
    };
    this.customStatuses.set(id, status);
    return status;
  }

  deleteCustomStatus(id: string): boolean {
    return this.customStatuses.delete(id);
  }

  archiveTask(taskId: string, isArchived: boolean = true): Task | undefined {
    const task = this.tasks.get(taskId);
    if (!task) return undefined;
    task.isArchived = isArchived;
    task.archivedAt = isArchived ? new Date() : null;
    task.updatedAt = new Date();
    this.logChange('tasks', task.id, 'updated');
    return task;
  }

  // --- US27: Feed Cronológico e Auditoria de Acessos ---
  getActivityLogs(projectId?: string): ActivityLog[] {
    const logs = Array.from(this.activityLogs.values());
    if (!projectId) return logs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return logs
      .filter(l => l.projectId === projectId || l.projectId === 'proj-sinergia-001')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  addActivityLog(data: Partial<ActivityLog>): ActivityLog {
    const id = data.id || 'act-' + uuidv4().slice(0, 8);
    const log: ActivityLog = {
      id,
      projectId: data.projectId || 'proj-sinergia-001',
      taskId: data.taskId || null,
      userId: data.userId || 'user-anon',
      userName: data.userName || 'Membro do Time',
      userAvatar: data.userAvatar || null,
      actionType: data.actionType || 'UPDATE',
      detailsJson: data.detailsJson || null,
      createdAt: new Date()
    };
    this.activityLogs.set(id, log);
    return log;
  }

  getAccessAuditLogs(userId?: string): AccessAuditLog[] {
    const logs = Array.from(this.accessAuditLogs.values());
    if (!userId) return logs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return logs.filter(l => l.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  addAccessAuditLog(data: Partial<AccessAuditLog>): AccessAuditLog {
    const id = data.id || 'audit-' + uuidv4().slice(0, 8);
    const log: AccessAuditLog = {
      id,
      projectId: data.projectId || null,
      taskId: data.taskId || null,
      userId: data.userId || 'user-anon',
      userName: data.userName || 'Membro do Time',
      ipAddress: data.ipAddress || '127.0.0.1',
      accessType: data.accessType || 'VIEW',
      details: data.details || null,
      createdAt: new Date()
    };
    this.accessAuditLogs.set(id, log);
    return log;
  }

  // --- US29: Metas Individuais & Prevenção de Fadiga ---
  getUserGoals(userId: string): UserGoal[] {
    return Array.from(this.userGoals.values()).filter(g => g.userId === userId);
  }

  setUserGoal(data: Partial<UserGoal>): UserGoal {
    const id = data.id || 'goal-' + uuidv4().slice(0, 8);
    const goal: UserGoal = {
      id,
      userId: data.userId || 'user-davi-001',
      projectId: data.projectId || null,
      period: data.period || 'DAILY',
      targetCompletedTasks: data.targetCompletedTasks || 5,
      targetHours: data.targetHours || 8.0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.userGoals.set(id, goal);
    return goal;
  }

  // --- US33: Peer Review & Retrospectivas ---
  getPeerReviews(taskId: string): PeerReview[] {
    return Array.from(this.peerReviews.values()).filter(pr => pr.taskId === taskId);
  }

  createPeerReview(data: Partial<PeerReview>): PeerReview {
    const id = data.id || 'rev-' + uuidv4().slice(0, 8);
    const review: PeerReview = {
      id,
      taskId: data.taskId!,
      reviewerId: data.reviewerId || 'user-ana-002',
      reviewerName: data.reviewerName || 'Ana Beatriz',
      status: data.status || 'PENDING',
      qualityRating: data.qualityRating || 5,
      deadlineRating: data.deadlineRating || 5,
      executionRating: data.executionRating || 5,
      feedbackText: data.feedbackText || null,
      createdAt: new Date()
    };
    this.peerReviews.set(id, review);
    return review;
  }

  getRetrospectives(projectId: string): Retrospective[] {
    return Array.from(this.retrospectives.values()).filter(r => r.projectId === projectId);
  }

  createRetrospective(data: Partial<Retrospective>): Retrospective {
    const id = data.id || 'retro-' + uuidv4().slice(0, 8);
    const retro: Retrospective = {
      id,
      projectId: data.projectId || 'proj-sinergia-001',
      title: data.title || 'Retrospectiva de Entrega',
      whatWentWell: data.whatWentWell || '',
      whatCanImprove: data.whatCanImprove || '',
      actionItemsJson: data.actionItemsJson || '[]',
      conductedById: data.conductedById || 'user-davi-001',
      conductedAt: new Date()
    };
    this.retrospectives.set(id, retro);
    return retro;
  }

  // --- US34: Condições Externas e Acurácia de Estimativas ---
  getExternalConditions(taskId: string): ExternalCondition[] {
    return Array.from(this.externalConditions.values()).filter(ec => ec.taskId === taskId);
  }

  addExternalCondition(data: Partial<ExternalCondition>): ExternalCondition {
    const id = data.id || 'cond-' + uuidv4().slice(0, 8);
    const cond: ExternalCondition = {
      id,
      taskId: data.taskId!,
      description: data.description || 'Condição Externa',
      conditionType: data.conditionType || 'SUPPLIER',
      isMet: Boolean(data.isMet),
      dueDate: data.dueDate || null,
      metAt: data.isMet ? new Date() : null,
      createdAt: new Date()
    };
    this.externalConditions.set(id, cond);
    return cond;
  }

  toggleExternalCondition(id: string, isMet: boolean): ExternalCondition | undefined {
    const cond = this.externalConditions.get(id);
    if (!cond) return undefined;
    cond.isMet = isMet;
    cond.metAt = isMet ? new Date() : null;
    return cond;
  }

  getEstimationAccuracyLogs(userId?: string): EstimationAccuracyLog[] {
    const logs = Array.from(this.estimationAccuracyLogs.values());
    if (!userId) return logs;
    return logs.filter(l => l.userId === userId);
  }

  addEstimationAccuracyLog(data: Partial<EstimationAccuracyLog>): EstimationAccuracyLog {
    const id = data.id || 'acc-' + uuidv4().slice(0, 8);
    const estimated = data.estimatedHours || 4;
    const actual = data.actualHours || 4;
    const variance = Math.abs(actual - estimated);
    const accuracy = estimated > 0 ? Math.max(0, Math.min(100, Math.round((1 - variance / Math.max(actual, estimated)) * 100))) : 100;

    const log: EstimationAccuracyLog = {
      id,
      taskId: data.taskId || 'task-gen',
      userId: data.userId || 'user-davi-001',
      estimatedHours: estimated,
      actualHours: actual,
      varianceHours: variance,
      accuracyPercentage: accuracy,
      createdAt: new Date()
    };
    this.estimationAccuracyLogs.set(id, log);
    return log;
  }

  // --- US35: Quick Notes (Anotações Rápidas na Caixa de Entrada) ---
  getQuickNotes(userId?: string): QuickNote[] {
    const notes = Array.from(this.quickNotes.values());
    if (!userId) return notes.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return notes.filter(n => n.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  createQuickNote(data: Partial<QuickNote>): QuickNote {
    const id = data.id || 'note-' + uuidv4().slice(0, 8);
    const note: QuickNote = {
      id,
      userId: data.userId || 'user-davi-001',
      projectId: data.projectId || null,
      content: data.content || '',
      isConverted: false,
      convertedTaskId: null,
      createdAt: new Date()
    };
    this.quickNotes.set(id, note);
    return note;
  }

  convertQuickNote(id: string, convertedTaskId: string): QuickNote | undefined {
    const note = this.quickNotes.get(id);
    if (!note) return undefined;
    note.isConverted = true;
    note.convertedTaskId = convertedTaskId;
    return note;
  }

  // --- Team Calls & Meetings System (US18 / Sprint 3) ---
  getTeamMeetings(team?: string): any[] {
    const list = Array.from(this.teamMeetings.values());
    if (!team) return list.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
    const tLower = team.trim().toLowerCase();
    return list.filter(m => !m.team || m.team.trim().toLowerCase() === tLower)
               .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
  }

  createTeamMeeting(data: any): any {
    const id = data.id || 'meet-' + uuidv4().slice(0, 8);
    const meeting = {
      id,
      team: (data.team || 'Professores').trim(),
      title: data.title,
      dateTime: data.dateTime,
      agenda: data.agenda || '',
      createdBy: data.createdBy || 'Equipe',
      createdAt: new Date()
    };
    this.teamMeetings.set(id, meeting);

    const parsedDate = new Date(meeting.dateTime);
    const displayDate = parsedDate.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

    this.teamNotifications.unshift({
      id: 'notif-meet-' + id,
      team: meeting.team,
      title: '📅 Nova Reunião Agendada!',
      message: `"${meeting.title}" para ${displayDate} por ${meeting.createdBy}.`,
      type: 'meeting',
      createdAt: new Date()
    });

    return meeting;
  }

  deleteTeamMeeting(id: string): boolean {
    return this.teamMeetings.delete(id);
  }

    getActiveTeamCall(team?: string, userName?: string): any | null {
    if (!team) return null;
    const tLower = team.trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return null;

    const now = Date.now();
    const uLower = userName ? userName.trim().toLowerCase() : '';

    // Atualiza heartbeat APENAS se o usuario estiver ativo na chamada e nao tiver saido
    if (uLower && Array.isArray(call.participants)) {
      const isLeft = Array.isArray(call.leftParticipants) && call.leftParticipants.some((x: string) => x.toLowerCase() === uLower);
      if (!isLeft) {
        const p = call.participants.find((x: any) => String(x.name || '').trim().toLowerCase() === uLower);
        if (p) p.lastSeen = now;
      }
    }

    // Prune participantes inativos ha mais de 12 segundos (elimina fantasmas rapidamente)
    if (Array.isArray(call.participants)) {
      call.participants = call.participants.filter((p: any) => {
        const lastSeen = p.lastSeen || (new Date(p.joinedAt).getTime());
        return (now - lastSeen) < 12000;
      });
    }

    // Se nao ha mais participantes ativos, encerra chamada e grava historico
    if (!call.participants || call.participants.length === 0) {
      this.recordCallHistory(call);
      this.activeTeamCalls.delete(tLower);
      this.callSignals.delete(tLower);
      return null;
    }

    return call;
  }

  startTeamCall(data: any): any {
    const team = (data.team || 'Professores').trim();
    const tLower = team.toLowerCase();
    const call = {
      id: 'call-' + Date.now(),
      team,
      callerName: data.callerName || 'Membro da Equipe',
      callerAvatar: data.callerAvatar || '',
      meetingTitle: data.meetingTitle || 'Reunião de Equipe',
      startedAt: new Date(),
      participants: [{
        name: data.callerName || 'Membro da Equipe',
        avatar: data.callerAvatar || '',
        joinedAt: new Date(),
        lastSeen: Date.now()
      }],
      allParticipants: [{
        name: data.callerName || 'Membro da Equipe',
        avatar: data.callerAvatar || '',
        joinedAt: new Date()
      }],
      messages: [] as any[]
    };
    this.activeTeamCalls.set(tLower, call);

    this.teamNotifications.unshift({
      id: 'notif-call-' + Date.now(),
      team,
      title: '📞 Chamada de Equipe Iniciada!',
      message: `${call.callerName} iniciou uma chamada ao vivo no time "${team}". Toque para entrar!`,
      type: 'meeting',
      createdAt: new Date()
    });

    return call;
  }

  joinTeamCall(team: string, userName: string, userAvatar?: string): any | null {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return null;

    const uLower = userName.trim().toLowerCase();
    if (call.kickedParticipants && call.kickedParticipants.some((x: string) => x.toLowerCase() === uLower)) {
      return { kicked: true, error: 'Você foi removido desta chamada.' };
    }

    // Se reentrou voluntariamente, retira da lista de saidos
    if (Array.isArray(call.leftParticipants)) {
      call.leftParticipants = call.leftParticipants.filter((x: string) => x.toLowerCase() !== uLower);
    }

    let participant = call.participants.find((p: any) => String(p.name || '').trim().toLowerCase() === uLower);
    if (!participant) {
      participant = {
        name: userName,
        avatar: userAvatar || '',
        isMuted: false,
        isSpeaking: false,
        joinedAt: new Date(),
        lastSeen: Date.now()
      };
      call.participants.push(participant);
    } else {
      participant.lastSeen = Date.now();
      if (userAvatar) participant.avatar = userAvatar;
    }

    if (!call.allParticipants) call.allParticipants = [];
    if (!call.allParticipants.some((p: any) => p.name === userName)) {
      call.allParticipants.push({
        name: userName,
        avatar: userAvatar || '',
        joinedAt: new Date()
      });
    }

    return call;
  }

  recordCallHistory(call: any): any {
    if (!call) return null;
    const endedAt = new Date();
    const started = new Date(call.startedAt || Date.now());
    const durationSeconds = Math.max(1, Math.round((endedAt.getTime() - started.getTime()) / 1000));
    const historyItem = {
      id: call.id || ('call-' + Date.now()),
      team: call.team || 'Professores',
      meetingTitle: call.meetingTitle || 'Reunião de Equipe',
      callerName: call.callerName || 'Membro da Equipe',
      callerAvatar: call.callerAvatar || '',
      startedAt: started,
      endedAt,
      durationSeconds,
      participants: (call.allParticipants && call.allParticipants.length > 0) ? call.allParticipants : call.participants,
      messages: Array.isArray(call.messages) ? [...call.messages] : []
    };
    this.teamCallHistory.unshift(historyItem);
    if (this.teamCallHistory.length > 50) this.teamCallHistory.pop();
    return historyItem;
  }

    leaveTeamCall(team: string, userName: string, callId?: string): any {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const uLower = String(userName || '').trim().toLowerCase();

    // Busca chamada ativa pelo time informado
    let call = this.activeTeamCalls.get(tLower);

    // Se nao encontrou pelo time, busca por callId ou pelo participante em qualquer chamada ativa
    if (!call) {
      for (const [key, c] of this.activeTeamCalls.entries()) {
        if (callId && c.id === callId) {
          call = c;
          break;
        }
        if (Array.isArray(c.participants) && c.participants.some((p: any) => String(p.name || '').trim().toLowerCase() === uLower)) {
          call = c;
          break;
        }
      }
    }

    if (!call) return { isLive: false, remaining: 0 };

    const actualTeamKey = (call.team || team || 'Professores').trim().toLowerCase();

    // Registra na lista de saidos para impedir que polling heartbeat ressuscite o usuario
    call.leftParticipants = call.leftParticipants || [];
    if (!call.leftParticipants.map((x: string) => x.toLowerCase()).includes(uLower)) {
      call.leftParticipants.push(userName);
    }

    // Remove dos participantes ativos (case-insensitive & trimmed)
    call.participants = (call.participants || []).filter((p: any) => {
      return String(p.name || '').trim().toLowerCase() !== uLower;
    });

    // Emite sinal WebRTC peer-left imediato para todos os colegas na chamada
    this.sendCallSignal(call.team || team, {
      from: userName,
      to: 'all',
      type: 'peer-left',
      payload: { name: userName }
    });

    const isCaller = String(call.callerName || '').trim().toLowerCase() === uLower;

    // Se o criador/admin saiu OU nao restou ninguem, encerra a chamada imediatamente
    if (call.participants.length === 0 || isCaller) {
      this.recordCallHistory(call);
      this.activeTeamCalls.delete(actualTeamKey);
      this.callSignals.delete(actualTeamKey);
      return { isLive: false, remaining: 0 };
    }

    return { isLive: true, remaining: call.participants.length, call };
  }

  kickParticipant(team: string, targetName: string, requestedBy: string): boolean {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return false;

    call.kickedParticipants = call.kickedParticipants || [];
    if (!call.kickedParticipants.includes(targetName)) {
      call.kickedParticipants.push(targetName);
    }

    call.participants = call.participants.filter((p: any) => p.name !== targetName);

    this.teamNotifications.unshift({
      id: 'notif-kick-' + Date.now(),
      team: call.team,
      title: '🚷 Participante Removido',
      message: `${targetName} foi removido da chamada por ${requestedBy || 'um administrador'}.`,
      type: 'meeting',
      createdAt: new Date()
    });

    if (call.participants.length === 0) {
      this.activeTeamCalls.delete(tLower);
      this.callSignals.delete(tLower);
    }
    return true;
  }

  muteParticipant(team: string, targetName: string, requestedBy: string, isMuted: boolean): boolean {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return false;

    const participant = call.participants.find((p: any) => p.name === targetName);
    if (participant) {
      participant.isMuted = !!isMuted;
      return true;
    }
    return false;
  }

  updateParticipantSpeaking(team: string, userName: string, isSpeaking: boolean): boolean {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return false;

    const participant = call.participants.find((p: any) => p.name === userName);
    if (participant) {
      participant.isSpeaking = !!isSpeaking;
      return true;
    }
    return false;
  }

  sendCallSignal(team: string, signal: { from: string; to?: string; type: string; payload: any }): boolean {
    const tLower = (team || 'Professores').trim().toLowerCase();
    if (!this.callSignals.has(tLower)) {
      this.callSignals.set(tLower, []);
    }
    const list = this.callSignals.get(tLower)!;
    list.push({
      ...signal,
      timestamp: Date.now()
    });
    if (list.length > 100) {
      list.splice(0, list.length - 100);
    }
    return true;
  }

  getCallSignals(team: string, forUser: string): any[] {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const list = this.callSignals.get(tLower);
    if (!list || list.length === 0) return [];

    const matching: any[] = [];
    const remaining: any[] = [];
    const now = Date.now();
    const uLower = forUser.trim().toLowerCase();

    for (const s of list) {
      if (now - s.timestamp > 30000) continue;
      const sFrom = String(s.from || '').trim().toLowerCase();
      const sTo = String(s.to || '').trim().toLowerCase();

      if (sFrom !== uLower && (!s.to || sTo === uLower || sTo === 'all')) {
        s.deliveredTo = s.deliveredTo || [];
        if (!s.deliveredTo.includes(uLower)) {
          matching.push(s);
          s.deliveredTo.push(uLower);
        }
        // Se for broadcast para todos (to: 'all'), mantem no buffer para os outros participantes
        if (!s.to || sTo === 'all') {
          remaining.push(s);
        }
      } else {
        remaining.push(s);
      }
    }

    this.callSignals.set(tLower, remaining);
    return matching;
  }

  endTeamCall(team?: string): boolean {
    if (!team) {
      this.activeTeamCalls.forEach(call => this.recordCallHistory(call));
      this.activeTeamCalls.clear();
      this.callSignals.clear();
      return true;
    }
    const tLower = team.trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (call) {
      this.recordCallHistory(call);
    }
    this.callSignals.delete(tLower);
    return this.activeTeamCalls.delete(tLower);
  }

  addCallChatMessage(team: string, messageData: any): any {
    const tLower = (team || 'Professores').trim().toLowerCase();
    let call = this.activeTeamCalls.get(tLower);
    if (!call && messageData.callId) {
      call = Array.from(this.activeTeamCalls.values()).find((c: any) => c.id === messageData.callId);
    }

    const msg = {
      id: 'msg-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      senderName: messageData.senderName || 'Você',
      senderAvatar: messageData.senderAvatar || '',
      text: messageData.text || '',
      attachmentUrl: messageData.attachmentUrl || null,
      attachmentName: messageData.attachmentName || null,
      attachmentType: messageData.attachmentType || null,
      attachmentSize: messageData.attachmentSize || null,
      createdAt: new Date()
    };

    if (call) {
      if (!Array.isArray(call.messages)) call.messages = [];
      call.messages.push(msg);
    } else if (messageData.callId) {
      const hist = this.teamCallHistory.find(h => h.id === messageData.callId);
      if (hist) {
        if (!Array.isArray(hist.messages)) hist.messages = [];
        hist.messages.push(msg);
      }
    }

    return msg;
  }

  getCallChatMessages(team: string, callId?: string): any[] {
    const tLower = (team || 'Professores').trim().toLowerCase();
    if (callId) {
      const active = Array.from(this.activeTeamCalls.values()).find((c: any) => c.id === callId);
      if (active && Array.isArray(active.messages)) return active.messages;
      const hist = this.teamCallHistory.find(h => h.id === callId);
      if (hist && Array.isArray(hist.messages)) return hist.messages;
    }
    const call = this.activeTeamCalls.get(tLower);
    return (call && Array.isArray(call.messages)) ? call.messages : [];
  }

  getTeamCallHistory(team?: string): any[] {
    if (!team) return this.teamCallHistory;
    const tLower = team.trim().toLowerCase();
    return this.teamCallHistory.filter(h => !h.team || h.team.trim().toLowerCase() === tLower);
  }

  getTeamCallHistoryDetail(callId: string): any | null {
    const item = this.teamCallHistory.find(h => h.id === callId);
    if (item) return item;
    const active = Array.from(this.activeTeamCalls.values()).find((c: any) => c.id === callId);
    return active || null;
  }

  getTeamNotifications(team?: string): any[] {
    if (!team) return this.teamNotifications.slice(0, 40);
    const tLower = team.trim().toLowerCase();
    return this.teamNotifications.filter(n => !n.team || n.team.trim().toLowerCase() === tLower).slice(0, 40);
  }
}

export const repository = new AppRepository();

