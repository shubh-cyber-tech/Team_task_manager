import { Router } from 'express';
import { body, param, query } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, getProjectMembership, requireAdmin } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router({ mergeParams: true });
router.use(authenticate);

const taskInclude = {
  assignedTo: { select: { id: true, name: true, email: true } },
  createdBy: { select: { id: true, name: true } },
};

function formatTask(task) {
  return {
    ...task,
    isOverdue:
      task.dueDate &&
      task.status !== 'DONE' &&
      new Date(task.dueDate) < new Date(new Date().toDateString()),
  };
}

router.get(
  '/',
  [param('projectId').notEmpty(), query('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE'])],
  handleValidation,
  async (req, res) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) return res.status(403).json({ error: 'Not a member of this project' });

    const tasks = await prisma.task.findMany({
      where: {
        projectId: req.params.projectId,
        ...(req.query.status && { status: req.query.status }),
      },
      include: taskInclude,
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({ tasks: tasks.map(formatTask) });
  }
);

router.post(
  '/',
  [
    param('projectId').notEmpty(),
    body('title').trim().notEmpty().isLength({ max: 200 }),
    body('description').optional().trim().isLength({ max: 1000 }),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE']),
    body('assignedToId').optional().isString(),
    body('dueDate').optional().isISO8601(),
  ],
  handleValidation,
  async (req, res) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) return res.status(403).json({ error: 'Not a member of this project' });

    const { title, description, status, assignedToId, dueDate } = req.body;

    if (assignedToId) {
      const assigneeMember = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: req.params.projectId, userId: assignedToId } },
      });
      if (!assigneeMember) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description: description || null,
        status: status || 'TODO',
        assignedToId: assignedToId || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId: req.params.projectId,
        createdById: req.userId,
      },
      include: taskInclude,
    });

    res.status(201).json({ task: formatTask(task) });
  }
);

router.get('/:taskId', [param('projectId').notEmpty(), param('taskId').notEmpty()], handleValidation, async (req, res) => {
  const membership = await getProjectMembership(req.params.projectId, req.userId);
  if (!membership) return res.status(403).json({ error: 'Not a member of this project' });

  const task = await prisma.task.findFirst({
    where: { id: req.params.taskId, projectId: req.params.projectId },
    include: taskInclude,
  });
  if (!task) return res.status(404).json({ error: 'Task not found' });

  res.json({ task: formatTask(task) });
});

router.patch(
  '/:taskId',
  [
    param('projectId').notEmpty(),
    param('taskId').notEmpty(),
    body('title').optional().trim().notEmpty().isLength({ max: 200 }),
    body('description').optional().trim().isLength({ max: 1000 }),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE']),
    body('assignedToId').optional({ nullable: true }).isString(),
    body('dueDate').optional({ nullable: true }).isISO8601(),
  ],
  handleValidation,
  async (req, res) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) return res.status(403).json({ error: 'Not a member of this project' });

    const existing = await prisma.task.findFirst({
      where: { id: req.params.taskId, projectId: req.params.projectId },
    });
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    const isAdmin = requireAdmin(membership);
    const isAssignee = existing.assignedToId === req.userId;

    if (!isAdmin && !isAssignee && existing.createdById !== req.userId) {
      const onlyStatus = Object.keys(req.body).every((k) => k === 'status');
      if (!onlyStatus || existing.assignedToId !== req.userId) {
        return res.status(403).json({ error: 'You can only update tasks assigned to you' });
      }
    }

    const { title, description, status, assignedToId, dueDate } = req.body;

    if (!isAdmin && (assignedToId !== undefined || title !== undefined || description !== undefined)) {
      if (existing.createdById !== req.userId) {
        return res.status(403).json({ error: 'Only admins or task creators can edit task details' });
      }
    }

    if (assignedToId) {
      const assigneeMember = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: req.params.projectId, userId: assignedToId } },
      });
      if (!assigneeMember) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const task = await prisma.task.update({
      where: { id: req.params.taskId },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description: description || null }),
        ...(status !== undefined && { status }),
        ...(assignedToId !== undefined && { assignedToId: assignedToId || null }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
      },
      include: taskInclude,
    });

    res.json({ task: formatTask(task) });
  }
);

router.delete(
  '/:taskId',
  [param('projectId').notEmpty(), param('taskId').notEmpty()],
  handleValidation,
  async (req, res) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) return res.status(403).json({ error: 'Not a member of this project' });

    const existing = await prisma.task.findFirst({
      where: { id: req.params.taskId, projectId: req.params.projectId },
    });
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    if (!requireAdmin(membership) && existing.createdById !== req.userId) {
      return res.status(403).json({ error: 'Only admins or task creators can delete tasks' });
    }

    await prisma.task.delete({ where: { id: req.params.taskId } });
    res.json({ message: 'Task deleted' });
  }
);

export default router;
