// controllers/payment.controller.js
const prisma = require('../utils/prisma');

const getByOrder = async (req, res) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { orderId: req.params.orderId },
      include: { user: { select: { name: true } } },
      orderBy: { paidAt: 'desc' },
    });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pagamentos' });
  }
};

const create = async (req, res) => {
  try {
    const { orderId, amount, method, isSignal, notes } = req.body;
    if (!orderId || !amount) return res.status(400).json({ error: 'Pedido e valor são obrigatórios' });

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });

    const payment = await prisma.payment.create({
      data: {
        orderId,
        userId: req.user.id,
        amount: parseFloat(amount),
        method: method || 'dinheiro',
        isSignal: isSignal || false,
        notes,
      },
    });

    // Update paid amount on order
    const totalPaid = await prisma.payment.aggregate({
      _sum: { amount: true },
      where: { orderId },
    });

    const newPaidAmount = Number(totalPaid._sum.amount || 0);
    const newStatus = newPaidAmount >= Number(order.totalAmount) ? 'em_producao' : order.status;

    await prisma.order.update({
      where: { id: orderId },
      data: {
        paidAmount: newPaidAmount,
        ...(newStatus !== order.status && { status: newStatus }),
      },
    });

    res.status(201).json(payment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao registrar pagamento' });
  }
};

const getAll = async (req, res) => {
  try {
    const { dateFrom, dateTo, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};

    if (dateFrom || dateTo) {
      where.paidAt = {};
      if (dateFrom) where.paidAt.gte = new Date(dateFrom);
      if (dateTo) where.paidAt.lte = new Date(dateTo + 'T23:59:59');
    }

    const [payments, total, sum] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { paidAt: 'desc' },
        include: {
          order: { select: { orderNumber: true } },
          user: { select: { name: true } },
        },
      }),
      prisma.payment.count({ where }),
      prisma.payment.aggregate({ _sum: { amount: true }, where }),
    ]);

    res.json({ data: payments, total, totalAmount: Number(sum._sum.amount || 0), page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pagamentos' });
  }
};

module.exports = { getByOrder, create, getAll };
