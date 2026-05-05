const prisma = require('../utils/prisma');
const dayjs = require('dayjs');

const getMetrics = async (req, res) => {
  try {
    const today = dayjs().startOf('day').toDate();
    const todayEnd = dayjs().endOf('day').toDate();
    const monthStart = dayjs().startOf('month').toDate();
    const monthEnd = dayjs().endOf('month').toDate();

    const [
      ordersToday,
      ordersPending,
      ordersInProduction,
      ordersDelivered,
      ordersTotal,
      clientsCount,
      monthlyRevenue,
      overdueOrders,
      lowStockItems,
      recentOrders,
      recentNotifications,
    ] = await Promise.all([
      prisma.order.count({ where: { createdAt: { gte: today, lte: todayEnd } } }),
      prisma.order.count({ where: { status: { in: ['recebido', 'aguardando_pagamento'] } } }),
      prisma.order.count({ where: { status: { in: ['em_design', 'em_producao'] } } }),
      prisma.order.count({ where: { status: 'entregue' } }),
      prisma.order.count(),
      prisma.client.count({ where: { active: true } }),
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: { paidAt: { gte: monthStart, lte: monthEnd } },
      }),
      prisma.order.count({
        where: {
          dueDate: { lt: new Date() },
          status: { notIn: ['entregue', 'cancelado', 'finalizado'] },
        },
      }),
      prisma.inventoryItem.findMany({
        where: { quantity: { lte: prisma.inventoryItem.fields.minQuantity } },
      }).catch(() => []),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { client: { select: { name: true } } },
      }),
      prisma.notification.findMany({
        take: 5,
        where: { read: false },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // Fetch low stock properly
    const lowStock = await prisma.$queryRaw`
      SELECT * FROM inventory_items WHERE quantity <= "minQuantity" LIMIT 5
    `.catch(() => []);

    // Monthly revenue per day for chart
    const dailyRevenue = await prisma.$queryRaw`
      SELECT 
        DATE(paid_at) as date,
        SUM(amount) as total
      FROM payments
      WHERE paid_at >= ${monthStart} AND paid_at <= ${monthEnd}
      GROUP BY DATE(paid_at)
      ORDER BY date ASC
    `.catch(() => []);

    // Orders by status
    const ordersByStatus = await prisma.order.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    // Top products this month
    const topProducts = await prisma.$queryRaw`
      SELECT 
        p.name,
        p.category,
        SUM(oi.quantity) as total_qty,
        SUM(oi.total_price) as total_revenue
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.created_at >= ${monthStart}
      GROUP BY p.id, p.name, p.category
      ORDER BY total_qty DESC
      LIMIT 5
    `.catch(() => []);

    res.json({
      metrics: {
        ordersToday,
        ordersPending,
        ordersInProduction,
        ordersDelivered,
        ordersTotal,
        clientsCount,
        monthlyRevenue: Number(monthlyRevenue._sum.amount || 0),
        overdueOrders,
        lowStockCount: lowStock.length,
      },
      charts: {
        dailyRevenue: dailyRevenue.map((r) => ({
          date: r.date,
          total: Number(r.total),
        })),
        ordersByStatus: ordersByStatus.map((s) => ({
          status: s.status,
          count: s._count.id,
        })),
        topProducts: topProducts.map((p) => ({
          name: p.name,
          category: p.category,
          totalQty: Number(p.total_qty),
          totalRevenue: Number(p.total_revenue),
        })),
      },
      recentOrders,
      recentNotifications,
      lowStockItems: lowStock.slice(0, 5),
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Erro ao carregar dashboard' });
  }
};

module.exports = { getMetrics };
