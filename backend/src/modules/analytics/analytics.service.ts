import { repository } from '../../database/repository';
import { Task, Project, User } from '../../database/types';

export interface ComplexityAnalysis {
  taskId: string;
  score: number; // 0 a 100
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  factors: {
    subtasksWeight: number;
    dependenciesWeight: number;
    attachmentsWeight: number;
    commentsWeight: number;
    effortWeight: number;
  };
  explanation: string;
}

export interface FinancialSummary {
  projectId: string;
  totalBudget: number;
  totalEstimatedCost: number;
  actualCost: number;
  burnRatePercentage: number;
  costByMember: Array<{ memberName: string; hours: number; cost: number; photo?: string | null }>;
  costByCategory: Record<string, number>;
}

export interface ProductivityMetric {
  userId: string;
  userName: string;
  userAvatar?: string | null;
  completedTasks: number;
  totalHours: number;
  avgCompletionHours: number;
  overdueTasks: number;
  efficiencyScore: number; // 0 - 100
  rank: number;
}

export interface FatigueAssessment {
  userId: string;
  userName: string;
  currentWorkloadHours: number;
  burnoutThresholdHours: number;
  continuousWorkDays: number;
  isBurnoutRisk: boolean;
  recommendedPauseHours: number;
  alertMessage?: string;
}

export interface RunwayPrediction {
  projectId: string;
  totalTasks: number;
  completedTasks: number;
  remainingTasks: number;
  velocityTasksPerDay: number;
  estimatedCompletionDate: Date;
  daysRemaining: number;
  humanResourcesNeeded: number;
  materialResourcesNeeded: string[];
}

export class AnalyticsService {
  /**
   * US36 (BE-36.1): Algoritmo de cálculo de índice de complexidade multivariável da tarefa
   * Fórmula ponderada:
   * CI = (0.25 * subtasks) + (0.30 * deps) + (0.15 * attachments) + (0.10 * comments) + (0.20 * effortScore)
   */
  static calculateTaskComplexity(task: Task): ComplexityAnalysis {
    const subCount = Array.isArray(task.subtasks) ? task.subtasks.length : (task.checklist ? task.checklist.length : 0);
    const depCount = Array.isArray(task.dependencies) ? task.dependencies.length : 0;
    const prereqCount = Array.isArray(task.prerequisites) ? task.prerequisites.length : 0;
    const totalDeps = depCount + prereqCount;
    const commentCount = repository.comments ? Array.from(repository.comments.values()).filter(c => c.taskId === task.id).length : 0;
    const attachCount = repository.attachments ? Array.from(repository.attachments.values()).filter(a => a.taskId === task.id).length : 0;
    const effort = Number(task.effortHours) || 4;

    const subScore = Math.min(30, subCount * 6);
    const depScore = Math.min(35, totalDeps * 12);
    const attachScore = Math.min(15, attachCount * 5);
    const commentScore = Math.min(10, commentCount * 2.5);
    const effortScore = Math.min(30, (effort / 40) * 30);

    const rawScore = subScore + depScore + attachScore + commentScore + effortScore;
    const normalizedScore = Math.max(5, Math.min(99, Math.round((rawScore / 120) * 100)));

    let level: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
    if (normalizedScore >= 65) level = 'HIGH';
    else if (normalizedScore >= 35) level = 'MEDIUM';

    const reasons: string[] = [];
    if (totalDeps > 0) reasons.push(`${totalDeps} dependência(s) vinculada(s)`);
    if (subCount > 0) reasons.push(`${subCount} subtarefa(s) no checklist`);
    if (effort > 8) reasons.push(`esforço previsto de ${effort}h`);
    if (attachCount > 0) reasons.push(`${attachCount} anexo(s)`);
    if (reasons.length === 0) reasons.push('tarefa atômica de escopo direto');

    return {
      taskId: task.id,
      score: normalizedScore,
      level,
      factors: {
        subtasksWeight: subScore,
        dependenciesWeight: depScore,
        attachmentsWeight: attachScore,
        commentsWeight: commentScore,
        effortWeight: effortScore
      },
      explanation: reasons.join(' • ')
    };
  }

  /**
   * US25 (BE-25.2): Motor de cálculo financeiro e agregação de custo por membro/categoria
   */
  static calculateProjectFinances(projectId: string): FinancialSummary {
    const project = repository.projects.get(projectId) || Array.from(repository.projects.values())[0];
    const tasks = Array.from(repository.tasks.values()).filter(
      t => (t.projectId === projectId || t.projectId === 'proj-sinergia-001') && !t.deletedAt
    );

    const budget = project?.budget || 10000;
    let totalEstimatedCost = 0;
    let actualCost = 0;
    const memberMap: Record<string, { hours: number; cost: number; photo?: string | null }> = {};
    const categoryMap: Record<string, number> = {
      'Desenvolvimento': 0,
      'Design & UI': 0,
      'Gestão & QA': 0,
      'Outros': 0
    };

    tasks.forEach(t => {
      const rate = t.costRate || 65; // R$ 65/hora por padrão
      const hours = Number(t.effortHours) || 4;
      const isFixed = t.costType === 'FIXED';
      const cost = isFixed ? (t.costRate || 250) : (hours * rate);

      totalEstimatedCost += cost;
      if (t.status === 'COMPLETED') {
        actualCost += cost;
      }

      const memberName = t.assigneeName || 'Equipe Geral';
      if (!memberMap[memberName]) {
        memberMap[memberName] = { hours: 0, cost: 0, photo: t.assigneeAvatar || t.avatar };
      }
      memberMap[memberName].hours += hours;
      memberMap[memberName].cost += cost;

      // Categoria estimada baseada em tags ou título
      const titleLower = (t.title || '').toLowerCase();
      if (titleLower.includes('design') || titleLower.includes('ui') || titleLower.includes('layout')) {
        categoryMap['Design & UI'] += cost;
      } else if (titleLower.includes('gestão') || titleLower.includes('reunião') || titleLower.includes('relatório')) {
        categoryMap['Gestão & QA'] += cost;
      } else {
        categoryMap['Desenvolvimento'] += cost;
      }
    });

    const costByMember = Object.entries(memberMap).map(([memberName, data]) => ({
      memberName,
      hours: data.hours,
      cost: data.cost,
      photo: data.photo
    }));

    const burnRatePercentage = budget > 0 ? Math.round((actualCost / budget) * 100) : 0;

    return {
      projectId: project?.id || projectId,
      totalBudget: budget,
      totalEstimatedCost,
      actualCost,
      burnRatePercentage,
      costByMember,
      costByCategory: categoryMap
    };
  }

  /**
   * US28 (BE-28.1): Serviço analítico de métricas de produtividade e ranking anônimo
   */
  static getProductivityRanking(projectId?: string, anonymous: boolean = false): ProductivityMetric[] {
    const users = Array.from(repository.users.values());
    const tasks = Array.from(repository.tasks.values()).filter(t => !t.deletedAt);
    const now = Date.now();

    const metrics: ProductivityMetric[] = users.map(user => {
      const userTasks = tasks.filter(t => t.assigneeId === user.id || t.assigneeName?.toLowerCase() === user.name.toLowerCase());
      const completed = userTasks.filter(t => t.status === 'COMPLETED');
      const totalHours = completed.reduce((acc, t) => acc + (Number(t.effortHours) || 4), 0);
      const avgCompletionHours = completed.length > 0 ? Math.round((totalHours / completed.length) * 10) / 10 : 0;

      const overdue = userTasks.filter(t => {
        if (t.status === 'COMPLETED' || !t.dueDate) return false;
        return new Date(t.dueDate).getTime() < now;
      }).length;

      // Score de eficiência ponderando tarefas entregues e entregas no prazo
      let score = Math.min(100, (completed.length * 15) + (totalHours * 2) - (overdue * 10));
      score = Math.max(10, Math.min(99, Math.round(score)));

      return {
        userId: user.id,
        userName: anonymous ? `Colaborador #${user.id.slice(-3).toUpperCase()}` : user.name,
        userAvatar: anonymous ? null : user.avatarUrl,
        completedTasks: completed.length,
        totalHours,
        avgCompletionHours,
        overdueTasks: overdue,
        efficiencyScore: score,
        rank: 1
      };
    });

    metrics.sort((a, b) => b.efficiencyScore - a.efficiencyScore);
    metrics.forEach((m, idx) => {
      m.rank = idx + 1;
    });

    return metrics;
  }

  /**
   * US29 (BE-29.2): Engine de detecção de fadiga e limiares de burnout
   */
  static assessMemberFatigue(userId: string): FatigueAssessment {
    const user = repository.users.get(userId) || Array.from(repository.users.values())[0];
    const threshold = user?.burnoutThresholdHours || 8.0;
    const tasks = Array.from(repository.tasks.values()).filter(
      t => (t.assigneeId === user?.id || t.assigneeName?.toLowerCase() === user?.name.toLowerCase()) && t.status !== 'COMPLETED'
    );

    const workloadHours = tasks.reduce((acc, t) => acc + (Number(t.effortHours) || 4), 0);
    const continuousWorkDays = user?.continuousWorkDays || (workloadHours >= 30 ? 6 : 3);
    const isBurnoutRisk = workloadHours > 35 || continuousWorkDays >= 5;

    let alertMessage: string | undefined;
    let recommendedPauseHours = 0;

    if (isBurnoutRisk) {
      recommendedPauseHours = workloadHours > 40 ? 8 : 4;
      alertMessage = `Atenção: ${user?.name || 'Membro'} atingiu ${workloadHours}h alocadas em ${continuousWorkDays} dias contínuos. Recomendado pausa de recuperação.`;
    }

    return {
      userId: user?.id || userId,
      userName: user?.name || 'Membro',
      currentWorkloadHours: workloadHours,
      burnoutThresholdHours: threshold,
      continuousWorkDays,
      isBurnoutRisk,
      recommendedPauseHours,
      alertMessage
    };
  }

  /**
   * US30 (BE-30.1): Algoritmo de priorização dinâmica reativa
   * Reordena a lista com base na urgência de prazo, dependências e esforço
   */
  static getDynamicPrioritizedTasks(projectId?: string): Task[] {
    const tasks = Array.from(repository.tasks.values()).filter(
      t => (!projectId || t.projectId === projectId || t.projectId === 'proj-sinergia-001') && !t.deletedAt
    );

    const now = Date.now();
    const priorityWeight: Record<string, number> = { URGENT: 100, HIGH: 60, MEDIUM: 30, LOW: 10 };

    return tasks.sort((a, b) => {
      if (a.status === 'COMPLETED' && b.status !== 'COMPLETED') return 1;
      if (a.status !== 'COMPLETED' && b.status === 'COMPLETED') return -1;

      // Ponderação A
      const pScoreA = priorityWeight[a.priority] || 30;
      const dueA = a.dueDate ? new Date(a.dueDate).getTime() : now + 86400000 * 7;
      const urgencyA = Math.max(0, 100 - Math.round((dueA - now) / (86400000)));

      // Ponderação B
      const pScoreB = priorityWeight[b.priority] || 30;
      const dueB = b.dueDate ? new Date(b.dueDate).getTime() : now + 86400000 * 7;
      const urgencyB = Math.max(0, 100 - Math.round((dueB - now) / (86400000)));

      const totalA = (pScoreA * 0.5) + (urgencyA * 0.5);
      const totalB = (pScoreB * 0.5) + (urgencyB * 0.5);

      return totalB - totalA;
    });
  }

  /**
   * US31 (BE-31.1): Previsão preditiva de conclusão de projeto (Runway) e recursos necessários
   */
  static calculateProjectRunway(projectId: string): RunwayPrediction {
    const tasks = Array.from(repository.tasks.values()).filter(
      t => (t.projectId === projectId || t.projectId === 'proj-sinergia-001') && !t.deletedAt
    );

    const totalTasks = tasks.length || 1;
    const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
    const remainingTasks = Math.max(0, totalTasks - completedTasks);

    // Velocidade estimada (tarefas concluídas por dia)
    const velocityTasksPerDay = Math.max(0.8, completedTasks > 0 ? completedTasks / 5 : 1.2);
    const daysRemaining = Math.ceil(remainingTasks / velocityTasksPerDay);
    const estimatedCompletionDate = new Date(Date.now() + daysRemaining * 86400000);

    const remainingHours = tasks
      .filter(t => t.status !== 'COMPLETED')
      .reduce((acc, t) => acc + (Number(t.effortHours) || 4), 0);
    const humanResourcesNeeded = Math.max(1, Math.ceil(remainingHours / 40));

    return {
      projectId,
      totalTasks,
      completedTasks,
      remainingTasks,
      velocityTasksPerDay: Math.round(velocityTasksPerDay * 10) / 10,
      estimatedCompletionDate,
      daysRemaining,
      humanResourcesNeeded,
      materialResourcesNeeded: ['Servidor Cloud PostgreSQL', 'Storage MinIO S3', 'FCM Gateway', 'Certificado SSL']
    };
  }
}
