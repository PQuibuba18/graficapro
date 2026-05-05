// report.controller.js
const prisma = require('../utils/prisma');
const dayjs = require('dayjs');

const getSummary = async (req, res) => {
  try {
    const { month, year } = req.query;
    const m = parseInt(month) || dayjs().month() + 1;
    const y = parseInt(year) || dayjs().year();

    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0, 23, 59, 59);

    const [revenue, expenses, orders, topClients, topProducts, ordersByStatus] = await Promise.all([
      prisma.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: start, lte: end } } }),
      prisma.expense.aggregate({ _sum: { amount: true }, where: { date: { gte: start, lte: end } } }),
      prisma.order.findMany({ where: { createdAt: { gte: start, lte: end } }, select: { status: true, totalAmount: true } }),
      prisma.$queryRaw`
        SELECT c.id, c.name, COUNT(o.id) as order_count, SUM(o.total_amount) as total_spent
        FROM clients c
        JOIN orders o ON o.client_id = c.id
        WHERE o.created_at >= ${start} AND o.created_at <= ${end}
        GROUP BY c.id, c.name
        ORDER BY total_spent DESC
        LIMIT 10
      `.catch(() => []),
      prisma.$queryRaw`
        SELECT p.name, p.category, SUM(oi.quantity) as qty, SUM(oi.total_price) as revenue
        FROM products p
        JOIN order_items oi ON oi.product_id = p.id
        JOIN orders o ON oi.order_id = o.id
        WHERE o.created_at >= ${start} AND o.created_at <= ${end}
        GROUP BY p.id, p.name, p.category
        ORDER BY qty DESC
        LIMIT 10
      `.catch(() => []),
      prisma.order.groupBy({ by: ['status'], _count: { id: true }, where: { createdAt: { gte: start, lte: end } } }),
    ]);

    const totalRevenue = Number(revenue._sum.amount || 0);
    const totalExpenses = Number(expenses._sum.amount || 0);

    res.json({
      period: { month: m, year: y, start, end },
      financials: {
        revenue: totalRevenue,
        expenses: totalExpenses,
        profit: totalRevenue - totalExpenses,
      },
      orders: {
        total: orders.length,
        byStatus: ordersByStatus.map((s) => ({ status: s.status, count: s._count.id })),
        totalValue: orders.reduce((sum, o) => sum + Number(o.totalAmount), 0),
      },
      topClients: topClients.map((c) => ({ ...c, total_spent: Number(c.total_spent), order_count: Number(c.order_count) })),
      topProducts: topProducts.map((p) => ({ ...p, qty: Number(p.qty), revenue: Number(p.revenue) })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao gerar relatório' });
  }
};

const getOverdue = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        dueDate: { lt: new Date() },
        status: { notIn: ['entregue', 'cancelado', 'finalizado'] },
      },
      include: { client: { select: { name: true, phone: true, whatsapp: true } } },
      orderBy: { dueDate: 'asc' },
    });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pedidos atrasados' });
  }
};

module.exports = { getSummary, getOverdue };
