import { Router } from 'express';
import { body, param } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, getProjectMembership, requireAdmin } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

const memberSelect = {
  id: true,
  role: true,
  joinedAt: true,
  user: { select: { id: true, name: true, email: true } },
};

router.get('/', async (req, res) => {
  const memberships = await prisma.projectMember.findMany({
    where: { userId: req.userId },
    include: {
      project: {
        include: {
          _count: { select: { tasks: true, members: true } },
          members: { where: { userId: req.userId }, select: { role: true } },
        },
      },
    },
    orderBy: { project: { createdAt: 'desc' } },
  });

  const projects = memberships.map((m) => ({
    ...m.project,
    myRole: m.role,
    taskCount: m.project._count.tasks,
    memberCount: m.project._count.members,
    _count: undefined,
    members: undefined,
  }));

  res.json({ projects });
});

router.post(
  '/',
  [
    body('name').trim().notEmpty().isLength({ max: 120 }),
    body('description').optional().trim().isLength({ max: 500 }),
  ],
  handleValidation,
  async (req, res) => {
    const { name, description } = req.body;

    const project = await prisma.project.create({
      data: {
        name,
        description: description || null,
        createdById: req.userId,
        members: {
          create: { userId: req.userId, role: 'ADMIN' },
        },
      },
      include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
    });

    res.status(201).json({ project: { ...project, myRole: 'ADMIN' } });
  }
);

router.get('/:projectId', param('projectId').notEmpty(), handleValidation, async (req, res) => {
  const membership = await getProjectMembership(req.params.projectId, req.userId);
  if (!membership) return res.status(403).json({ error: 'Not a member of this project' });

  const project = await prisma.project.findUnique({
    where: { id: req.params.projectId },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true } } } },
      _count: { select: { tasks: true } },
    },
  });

  res.json({ project: { ...project, myRole: membership.role } });
});

router.patch(
  '/:projectId',
  [
    param('projectId').notEmpty(),
    body('name').optional().trim().notEmpty().isLength({ max: 120 }),
    body('description').optional().trim().isLength({ max: 500 }),
  ],
  handleValidation,
  async (req, res) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) return res.status(403).json({ error: 'Not a member of this project' });
    if (!requireAdmin(membership)) return res.status(403).json({ error: 'Admin access required' });

    const { name, description } = req.body;
    const project = await prisma.project.update({
      where: { id: req.params.projectId },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description: description || null }),
      },
    });

    res.json({ project: { ...project, myRole: membership.role } });
  }
);

router.delete('/:projectId', param('projectId').notEmpty(), handleValidation, async (req, res) => {
  const membership = await getProjectMembership(req.params.projectId, req.userId);
  if (!membership) return res.status(403).json({ error: 'Not a member of this project' });
  if (!requireAdmin(membership)) return res.status(403).json({ error: 'Admin access required' });

  await prisma.project.delete({ where: { id: req.params.projectId } });
  res.json({ message: 'Project deleted' });
});

router.get('/:projectId/members', param('projectId').notEmpty(), handleValidation, async (req, res) => {
  const membership = await getProjectMembership(req.params.projectId, req.userId);
  if (!membership) return res.status(403).json({ error: 'Not a member of this project' });

  const members = await prisma.projectMember.findMany({
    where: { projectId: req.params.projectId },
    select: memberSelect,
    orderBy: { joinedAt: 'asc' },
  });

  res.json({ members });
});

router.post(
  '/:projectId/members',
  [
    param('projectId').notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('role').optional().isIn(['ADMIN', 'MEMBER']),
  ],
  handleValidation,
  async (req, res) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) return res.status(403).json({ error: 'Not a member of this project' });
    if (!requireAdmin(membership)) return res.status(403).json({ error: 'Admin access required' });

    const user = await prisma.user.findUnique({ where: { email: req.body.email } });
    if (!user) return res.status(404).json({ error: 'User not found. They must sign up first.' });

    const existing = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: req.params.projectId, userId: user.id } },
    });
    if (existing) return res.status(409).json({ error: 'User is already a member' });

    const member = await prisma.projectMember.create({
      data: {
        projectId: req.params.projectId,
        userId: user.id,
        role: req.body.role || 'MEMBER',
      },
      select: memberSelect,
    });

    res.status(201).json({ member });
  }
);

router.patch(
  '/:projectId/members/:memberId',
  [
    param('projectId').notEmpty(),
    param('memberId').notEmpty(),
    body('role').isIn(['ADMIN', 'MEMBER']),
  ],
  handleValidation,
  async (req, res) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) return res.status(403).json({ error: 'Not a member of this project' });
    if (!requireAdmin(membership)) return res.status(403).json({ error: 'Admin access required' });

    const target = await prisma.projectMember.findFirst({
      where: { id: req.params.memberId, projectId: req.params.projectId },
    });
    if (!target) return res.status(404).json({ error: 'Member not found' });
    if (target.userId === req.userId) {
      return res.status(400).json({ error: 'Cannot change your own role' });
    }

    const member = await prisma.projectMember.update({
      where: { id: req.params.memberId },
      data: { role: req.body.role },
      select: memberSelect,
    });

    res.json({ member });
  }
);

router.delete(
  '/:projectId/members/:memberId',
  [param('projectId').notEmpty(), param('memberId').notEmpty()],
  handleValidation,
  async (req, res) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) return res.status(403).json({ error: 'Not a member of this project' });
    if (!requireAdmin(membership)) return res.status(403).json({ error: 'Admin access required' });

    const target = await prisma.projectMember.findFirst({
      where: { id: req.params.memberId, projectId: req.params.projectId },
    });
    if (!target) return res.status(404).json({ error: 'Member not found' });
    if (target.userId === req.userId) {
      return res.status(400).json({ error: 'Cannot remove yourself from the project' });
    }

    await prisma.projectMember.delete({ where: { id: req.params.memberId } });
    res.json({ message: 'Member removed' });
  }
);

export default router;
