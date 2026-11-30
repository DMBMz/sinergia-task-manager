import { Request, Response } from 'express';
import { repository } from '../../database/repository';
import { v4 as uuidv4 } from 'uuid';

export class ProjectsController {
  // --- US24 (BE-24.2): Templates de Projetos e Presets de Tarefas ---
  listTemplates(req: Request, res: Response) {
    try {
      const templates = repository.getProjectTemplates();
      return res.json({ success: true, data: templates });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  createTemplate(req: Request, res: Response) {
    try {
      const template = repository.createProjectTemplate(req.body);
      return res.status(201).json({ success: true, data: template });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  instantiateTemplate(req: Request, res: Response) {
    try {
      const { templateId } = req.params;
      const { projectName, teamId } = req.body;
      const template = repository.projectTemplates.get(templateId);
      if (!template) {
        return res.status(404).json({ success: false, message: 'Modelo de projeto não encontrado' });
      }

      const newProjectId = 'proj-' + uuidv4().slice(0, 8);
      const newProject = {
        id: newProjectId,
        name: projectName || template.name,
        description: template.description,
        color: '#2563EB',
        icon: 'folder',
        category: template.category,
        budget: 15000,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      repository.projects.set(newProjectId, newProject as any);

      const createdTasks: any[] = [];
      try {
        const tasksToCreate = JSON.parse(template.tasksJson || '[]');
        tasksToCreate.forEach((t: any, index: number) => {
          const tid = 'task-' + uuidv4().slice(0, 8);
          const taskObj = {
            id: tid,
            title: t.title || `Tarefa ${index + 1}`,
            description: t.description || `Tarefa gerada a partir do template ${template.name}`,
            priority: t.priority || 'MEDIUM',
            status: 'PENDING' as any,
            effortHours: t.effortHours || 4,
            projectId: newProjectId,
            team: newProject.name,
            version: 1,
            createdAt: new Date(),
            updatedAt: new Date()
          };
          repository.tasks.set(tid, taskObj as any);
          createdTasks.push(taskObj);
        });
      } catch {}

      return res.status(201).json({
        success: true,
        data: {
          project: newProject,
          tasksCount: createdTasks.length,
          tasks: createdTasks
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  listPresets(req: Request, res: Response) {
    try {
      const presets = repository.getTaskPresets();
      return res.json({ success: true, data: presets });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  createPreset(req: Request, res: Response) {
    try {
      const preset = repository.createTaskPreset(req.body);
      return res.status(201).json({ success: true, data: preset });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // --- US26 (BE-26.2): Status Personalizados e Arquivamento ---
  listCustomStatuses(req: Request, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      const statuses = repository.getCustomStatuses(projectId);
      return res.json({ success: true, data: statuses });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  createCustomStatus(req: Request, res: Response) {
    try {
      const status = repository.createCustomStatus(req.body);
      return res.status(201).json({ success: true, data: status });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  deleteCustomStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const deleted = repository.deleteCustomStatus(id);
      return res.json({ success: deleted });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  archiveTask(req: Request, res: Response) {
    try {
      const { taskId } = req.params;
      const isArchived = req.body.isArchived !== false;
      const task = repository.archiveTask(taskId, isArchived);
      if (!task) {
        return res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
      }
      return res.json({ success: true, data: task });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  listArchivedTasks(req: Request, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      const query = (req.query.q as string || '').toLowerCase().trim();
      const archived = Array.from(repository.tasks.values()).filter(t => {
        if (!t.isArchived) return false;
        if (projectId && t.projectId !== projectId && t.projectId !== 'proj-sinergia-001') return false;
        if (query && !t.title.toLowerCase().includes(query) && !(t.description || '').toLowerCase().includes(query)) return false;
        return true;
      });
      return res.json({ success: true, data: archived });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // --- US27 (BE-27.2): Feed de Atividades e Logs de Auditoria ---
  getActivityFeed(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId || req.query.projectId as string;
      const logs = repository.getActivityLogs(projectId);
      return res.json({ success: true, data: logs });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  createActivityLog(req: Request, res: Response) {
    try {
      const { user, userId, userAvatar, action, actionType, taskId, projectId, details } = req.body;
      const log = repository.addActivityLog({
        projectId: projectId || 'proj-sinergia-001',
        taskId: taskId || null,
        userId: userId || 'user-anon',
        userName: user || 'Membro do Time',
        userAvatar: userAvatar || null,
        actionType: actionType || 'UPDATE',
        detailsJson: JSON.stringify({ message: action, details })
      });
      return res.status(201).json({ success: true, data: log });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  getAuditLogs(req: Request, res: Response) {
    try {
      const userId = req.query.userId as string;
      const logs = repository.getAccessAuditLogs(userId);
      return res.json({ success: true, data: logs });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // --- US29 (BE-29.2): Metas Pessoais ---
  getUserGoals(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const goals = repository.getUserGoals(userId);
      return res.json({ success: true, data: goals });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  setUserGoal(req: Request, res: Response) {
    try {
      const goal = repository.setUserGoal(req.body);
      return res.status(201).json({ success: true, data: goal });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // --- US34 (BE-34.2): Condições Externas & Recomendação de Reuniões ---
  getExternalConditions(req: Request, res: Response) {
    try {
      const { taskId } = req.params;
      const conditions = repository.getExternalConditions(taskId);
      return res.json({ success: true, data: conditions });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  addExternalCondition(req: Request, res: Response) {
    try {
      const condition = repository.addExternalCondition(req.body);
      return res.status(201).json({ success: true, data: condition });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  toggleExternalCondition(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { isMet } = req.body;
      const cond = repository.toggleExternalCondition(id, Boolean(isMet));
      if (!cond) return res.status(404).json({ success: false, message: 'Condição não encontrada' });
      return res.json({ success: true, data: cond });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  suggestMeetingDuration(req: Request, res: Response) {
    try {
      const { participantsCount, agendaTopicsCount } = req.body;
      const pCount = Number(participantsCount) || 3;
      const tCount = Number(agendaTopicsCount) || 2;

      // Algoritmo: 10min base + 5min por participante + 10min por tópico da pauta
      let suggestedMinutes = 10 + (pCount * 5) + (tCount * 10);
      suggestedMinutes = Math.min(60, Math.max(15, Math.round(suggestedMinutes / 5) * 5));

      return res.json({
        success: true,
        data: {
          suggestedMinutes,
          suggestedHours: suggestedMinutes / 60,
          recommendation: `Reunião recomendada de ${suggestedMinutes} min para ${pCount} participantes e ${tCount} tópico(s) de pauta.`
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // --- US35 (BE-35.2): QuickNotes e Alertas de Progresso ---
  getQuickNotes(req: Request, res: Response) {
    try {
      const userId = req.query.userId as string;
      const notes = repository.getQuickNotes(userId);
      return res.json({ success: true, data: notes });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  createQuickNote(req: Request, res: Response) {
    try {
      const note = repository.createQuickNote(req.body);
      return res.status(201).json({ success: true, data: note });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  convertQuickNote(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { title, effortHours, priority } = req.body;
      const note = repository.quickNotes.get(id);
      if (!note) return res.status(404).json({ success: false, message: 'Nota não encontrada' });

      const newTaskId = 'task-' + uuidv4().slice(0, 8);
      const newTask = {
        id: newTaskId,
        title: title || note.content.slice(0, 50),
        description: note.content,
        priority: priority || 'MEDIUM',
        status: 'PENDING' as any,
        effortHours: Number(effortHours) || 2,
        projectId: note.projectId || 'proj-sinergia-001',
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      repository.tasks.set(newTaskId, newTask as any);
      repository.convertQuickNote(id, newTaskId);

      return res.status(201).json({ success: true, data: { note, task: newTask } });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}

export const projectsController = new ProjectsController();
