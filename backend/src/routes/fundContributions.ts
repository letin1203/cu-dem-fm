import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const amount = Number(req.body?.amount);
    const reason = String(req.body?.reason || '').trim();
    if (!Number.isInteger(amount) || amount <= 0) {
      res.status(400).json({ success: false, error: 'Số tiền góp quỹ không hợp lệ' });
      return;
    }
    if (!reason) {
      res.status(400).json({ success: false, error: 'Vui lòng nhập lý do góp quỹ' });
      return;
    }

    const staffContribution = ['ADMIN', 'MOD'].includes(req.user!.role);
    const contribution = await prisma.fundContribution.create({
      data: {
        userId: req.user!.id,
        amount,
        reason,
        status: staffContribution ? 'APPROVED' : 'PENDING',
        approvedAt: staffContribution ? new Date() : null,
        approvedById: staffContribution ? req.user!.id : null,
      },
      include: { user: { select: { username: true, player: { select: { name: true } } } } },
    });
    res.status(201).json({
      success: true,
      data: contribution,
      message: staffContribution ? 'Đã cộng tiền góp vào quỹ' : 'Yêu cầu góp quỹ đang chờ duyệt',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Không thể tạo yêu cầu góp quỹ' });
  }
});

// Fund expenses are recorded as a negative approved contribution so they share
// the same immutable history and are included in all existing fund totals.
router.post('/expense', authenticate, authorize(['ADMIN', 'MOD']), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const amount = Number(req.body?.amount);
    const reason = String(req.body?.reason || '').trim();
    if (!Number.isInteger(amount) || amount <= 0) {
      res.status(400).json({ success: false, error: 'Số tiền chi quỹ không hợp lệ' });
      return;
    }
    if (!reason) {
      res.status(400).json({ success: false, error: 'Vui lòng nhập ghi chú chi quỹ' });
      return;
    }

    const expense = await prisma.fundContribution.create({
      data: {
        userId: req.user!.id,
        amount: -amount,
        reason,
        status: 'APPROVED',
        approvedAt: new Date(),
        approvedById: req.user!.id,
      },
      include: { user: { select: { username: true, player: { select: { name: true } } } } },
    });
    res.status(201).json({ success: true, data: expense, message: 'Đã ghi nhận khoản chi quỹ' });
  } catch (_error) {
    res.status(500).json({ success: false, error: 'Không thể tạo khoản chi quỹ' });
  }
});

router.get('/pending', authenticate, authorize(['ADMIN', 'MOD']), async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const contributions = await prisma.fundContribution.findMany({
      where: { status: 'PENDING' },
      include: { user: { select: { username: true, player: { select: { name: true } } } } },
      orderBy: { requestedAt: 'asc' },
    });
    res.json({ success: true, data: contributions });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Không thể tải yêu cầu góp quỹ' });
  }
});

router.put('/:id/approve', authenticate, authorize(['ADMIN', 'MOD']), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const contribution = await prisma.$transaction(async (tx) => {
      const pending = await tx.fundContribution.findUnique({ where: { id: req.params.id } });
      if (!pending) throw new Error('Yêu cầu góp quỹ không tồn tại');
      if (pending.status !== 'PENDING') throw new Error('Yêu cầu góp quỹ này đã được xử lý');
      return tx.fundContribution.update({
        where: { id: pending.id },
        data: { status: 'APPROVED', approvedAt: new Date(), approvedById: req.user!.id },
      });
    });
    res.json({ success: true, data: contribution, message: 'Đã duyệt góp quỹ' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Không thể duyệt góp quỹ';
    res.status(message.includes('không tồn tại') ? 404 : 400).json({ success: false, error: message });
  }
});

/**
 * Cancel a pending contribution.
 *
 * The row is kept with status REJECTED rather than deleted: it stays as an audit
 * trail of who asked and who cancelled, and the fund totals only sum APPROVED
 * rows so a rejected request never affects the balance.
 */
router.delete('/:id', authenticate, authorize(['ADMIN', 'MOD']), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const pending = await prisma.fundContribution.findUnique({ where: { id: req.params.id } });
    if (!pending) {
      res.status(404).json({ success: false, error: 'Yêu cầu góp quỹ không tồn tại' });
      return;
    }
    if (pending.status !== 'PENDING') {
      res.status(400).json({ success: false, error: 'Chỉ có thể hủy yêu cầu đang chờ duyệt' });
      return;
    }
    const rejected = await prisma.fundContribution.update({
      where: { id: pending.id },
      data: {
        status: 'REJECTED',
        rejectedAt: new Date(),
        rejectedById: req.user!.id,
      },
      include: { user: { select: { username: true, player: { select: { name: true } } } } },
    });
    res.json({ success: true, data: rejected, message: 'Đã hủy yêu cầu góp quỹ' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Không thể hủy yêu cầu góp quỹ' });
  }
});

export { router as fundContributionRoutes };
