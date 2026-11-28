import request from 'supertest';
import { createApp } from '../app';
import { repository } from '../database/repository';
import { AnalyticsService } from '../modules/analytics/analytics.service';

const app = createApp();

describe('Sprint 3 - Onda 2: Motores Analíticos, Gestão e Inteligência de Negócio', () => {
  beforeEach(() => {
    repository.seedInitialData();
  });

  it('US36 (BE-36.1): deve calcular o índice de complexidade multivariável da tarefa', async () => {
    const task = Array.from(repository.tasks.values())[0];
    const res = await request(app).get(`/api/v1/analytics/complexity/${task.id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.score).toBeGreaterThanOrEqual(5);
    expect(res.body.data.score).toBeLessThanOrEqual(100);
    expect(['LOW', 'MEDIUM', 'HIGH']).toContain(res.body.data.level);
    expect(res.body.data.explanation).toBeDefined();
  });

  it('US25 (BE-25.2): deve calcular finanças, custos acumulados e agregação por membro', async () => {
    const res = await request(app).get('/api/v1/analytics/finances/proj-sinergia-001');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalEstimatedCost).toBeGreaterThan(0);
    expect(Array.isArray(res.body.data.costByMember)).toBe(true);
    expect(res.body.data.costByCategory).toBeDefined();
  });

  it('US28 (BE-28.1): deve gerar ranking de produtividade com opção anônima (opt-out)', async () => {
    const resPublic = await request(app).get('/api/v1/analytics/productivity?anonymous=false');
    expect(resPublic.status).toBe(200);
    expect(Array.isArray(resPublic.body.data)).toBe(true);
    expect(resPublic.body.data[0].userName).not.toContain('Colaborador #');

    const resAnon = await request(app).get('/api/v1/analytics/productivity?anonymous=true');
    expect(resAnon.status).toBe(200);
    expect(resAnon.body.data[0].userName).toContain('Colaborador #');
  });

  it('US29 (BE-29.2): deve avaliar fadiga de membro e sugerir pausas de descanso', async () => {
    const res = await request(app).get('/api/v1/analytics/fatigue/user-davi-001');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.currentWorkloadHours).toBeDefined();
    expect(typeof res.body.data.isBurnoutRisk).toBe('boolean');
  });

  it('US30 (BE-30.1): deve reordenar lista pela priorização dinâmica reativa', async () => {
    const res = await request(app).get('/api/v1/analytics/prioritized');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('US31 (BE-31.1): deve calcular projeção diária Runway e estimativa de recursos', async () => {
    const res = await request(app).get('/api/v1/analytics/runway/proj-sinergia-001');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.velocityTasksPerDay).toBeGreaterThan(0);
    expect(res.body.data.humanResourcesNeeded).toBeGreaterThanOrEqual(1);
    expect(res.body.data.materialResourcesNeeded.length).toBeGreaterThan(0);
  });

  it('US24 (BE-24.2): deve listar modelos de projetos, presets de tarefas e instanciar templates', async () => {
    const listRes = await request(app).get('/api/v1/projects/templates');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);

    const tpl = listRes.body.data[0];
    const instRes = await request(app)
      .post(`/api/v1/projects/templates/${tpl.id}/instantiate`)
      .send({ projectName: 'Projeto Teste Instanciado' });
    expect(instRes.status).toBe(201);
    expect(instRes.body.data.tasksCount).toBeGreaterThan(0);

    const presetsRes = await request(app).get('/api/v1/projects/presets');
    expect(presetsRes.status).toBe(200);
    expect(presetsRes.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('US26 (BE-26.2): deve gerenciar status customizados e arquivamento de tarefas com busca', async () => {
    const createStatusRes = await request(app).post('/api/v1/projects/custom-statuses').send({
      name: 'Bloqueado por QA',
      color: '#DC2626',
      icon: 'alert-triangle'
    });
    expect(createStatusRes.status).toBe(201);

    const task = Array.from(repository.tasks.values())[0];
    const archRes = await request(app).post(`/api/v1/tasks/${task.id}/archive`).send({ isArchived: true });
    expect(archRes.status).toBe(200);
    expect(archRes.body.data.isArchived).toBe(true);

    const listArchRes = await request(app).get('/api/v1/projects/archived');
    expect(listArchRes.status).toBe(200);
    expect(listArchRes.body.data.some((t: any) => t.id === task.id)).toBe(true);
  });

  it('US27 (BE-27.2): deve fornecer feed de atividades e logs de auditoria de acessos', async () => {
    const feedRes = await request(app).get('/api/v1/projects/activity-feed');
    expect(feedRes.status).toBe(200);
    expect(feedRes.body.data.length).toBeGreaterThanOrEqual(1);

    repository.addAccessAuditLog({
      userId: 'user-davi-001',
      userName: 'Davi Marinho',
      accessType: 'EXPORT',
      details: 'Exportação de relatório executivo'
    });
    const auditRes = await request(app).get('/api/v1/audit/logs');
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('US34 (BE-34.2): deve gerenciar condições externas e sugerir duração de reunião', async () => {
    const task = Array.from(repository.tasks.values())[0];
    const addCondRes = await request(app).post(`/api/v1/tasks/${task.id}/conditions`).send({
      description: 'Chegada do hardware de teste',
      conditionType: 'MATERIAL'
    });
    expect(addCondRes.status).toBe(201);

    const cond = addCondRes.body.data;
    const toggleRes = await request(app).patch(`/api/v1/conditions/${cond.id}/toggle`).send({ isMet: true });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.data.isMet).toBe(true);

    const meetRes = await request(app).post('/api/v1/planning/meetings/suggest-duration').send({
      participantsCount: 4,
      agendaTopicsCount: 2
    });
    expect(meetRes.status).toBe(200);
    expect(meetRes.body.data.suggestedMinutes).toBeGreaterThanOrEqual(15);
  });

  it('US35 (BE-35.2): deve registrar anotação rápida (QuickNote) e converter para tarefa', async () => {
    const createNoteRes = await request(app).post('/api/v1/quick-notes').send({
      userId: 'user-davi-001',
      content: 'Configurar servidor TURN/STUN para chamadas WebRTC'
    });
    expect(createNoteRes.status).toBe(201);
    const note = createNoteRes.body.data;

    const convertRes = await request(app).post(`/api/v1/quick-notes/${note.id}/convert`).send({
      title: 'Configurar TURN/STUN',
      effortHours: 3,
      priority: 'HIGH'
    });
    expect(convertRes.status).toBe(201);
    expect(convertRes.body.data.note.isConverted).toBe(true);
    expect(convertRes.body.data.task.id).toBeDefined();
  });
});
