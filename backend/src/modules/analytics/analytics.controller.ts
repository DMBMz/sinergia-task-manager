import { Request, Response } from 'express';
import { AnalyticsService } from './analytics.service';
import { repository } from '../../database/repository';

export class AnalyticsController {
  // US36 (BE-36.1): Índice de Complexidade Multivariável da Tarefa
  getTaskComplexity(req: Request, res: Response) {
    try {
      const { taskId } = req.params;
      const task = repository.tasks.get(taskId);
      if (!task) {
        return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
      }
      const complexity = AnalyticsService.calculateTaskComplexity(task);
      return res.json({ success: true, data: complexity });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // US25 (BE-25.2): Cálculo Financeiro e Orçamento do Projeto
  getProjectFinances(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId || 'proj-sinergia-001';
      const finances = AnalyticsService.calculateProjectFinances(projectId);
      return res.json({ success: true, data: finances });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // US28 (BE-28.1): Produtividade e Ranking Anônimo (com opt-out)
  getProductivity(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const anonymous = req.query.anonymous === 'true';
      const ranking = AnalyticsService.getProductivityRanking(projectId, anonymous);
      return res.json({ success: true, data: ranking });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // US29 (BE-29.2): Detecção de Fadiga e Alertas de Burnout
  getFatigue(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const assessment = AnalyticsService.assessMemberFatigue(userId);
      return res.json({ success: true, data: assessment });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // US30 (BE-30.1): Priorização Dinâmica Reativa da Lista
  getDynamicPrioritized(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const tasks = AnalyticsService.getDynamicPrioritizedTasks(projectId);
      return res.json({ success: true, data: tasks });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // US31 (BE-31.1): Projeção Runway e Previsão de Recursos
  getRunway(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId || 'proj-sinergia-001';
      const runway = AnalyticsService.calculateProjectRunway(projectId);
      return res.json({ success: true, data: runway });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}

export const analyticsController = new AnalyticsController();
