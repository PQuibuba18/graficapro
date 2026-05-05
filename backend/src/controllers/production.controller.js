const prisma = require('../utils/prisma');

const getQueue = async (req, res) => {
  try {
    const { stage, assignedTo } = req.query;
    const where = {};
    if (stage) where.stage = stage;
    if (assignedTo) where.assignedTo = assignedTo;

    const jobs = await prisma.productionJob.findMany({
      where: {
        ...where,
        order: { status: { notIn: ['entregue', 'cancelado'] } },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
      include: {
        order: {
          include: {
            client: { select: { name: true, phone: true } },
            items: { include: { product: { select: { name: true, category: true } } } },
          },
        },
        user: { select: { id: true, name: true } },
      },
    });

    res.json(jobs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao buscar fila de produção' });
  }
};

const updateJob = async (req, res) => {
  try {
    const { stage, priority, assignedTo, notes } = req.body;

    const job = await prisma.productionJob.update({
      where: { id: req.params.id },
      data: {
        stage,
        priority: priority !== undefined ? parseInt(priority) : undefined,
        assignedTo,
        notes,
        startedAt: stage === 'impressao' ? new Date() : undefined,
        completedAt: stage === 'concluido' ? new Date() : undefined,
      },
      include: {
        order: { include: { client: { select: { name: true } } } },
        user: { select: { name: true } },
      },
    });

    // Sync order status with production stage
    const statusMap = {
      aguardando: 'recebido',
      design: 'em_design',
      impressao: 'em_producao',
      acabamento: 'em_producao',
      concluido: 'finalizado',
    };

    if (statusMap[stage]) {
      await prisma.order.update({
        where: { id: job.orderId },
        data: { status: statusMap[stage] },
      });
    }

    res.json(job);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Job não encontrado' });
    res.status(500).json({ error: 'Erro ao atualizar produção' });
  }
};

const getStats = async (req, res) => {
  try {
    const stages = ['aguardando', 'design', 'impressao', 'acabamento', 'concluido'];
    const stats = await Promise.all(
      stages.map((stage) =>
        prisma.productionJob.count({
          where: { stage, order: { status: { notIn: ['entregue', 'cancelado'] } } },
        }).then((count) => ({ stage, count }))
      )
    );

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar estatísticas de produção' });
  }
};

module.exports = { getQueue, updateJob, getStats };
