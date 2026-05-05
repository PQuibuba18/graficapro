const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = await prisma.notification.count({ where: { read: false } });
    res.json({ data: notifications, unreadCount });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar notificações' });
  }
};

const markRead = async (req, res) => {
  try {
    if (req.params.id === 'all') {
      await prisma.notification.updateMany({ data: { read: true } });
    } else {
      await prisma.notification.update({ where: { id: req.params.id }, data: { read: true } });
    }
    res.json({ message: 'Notificação marcada como lida' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao marcar notificação' });
  }
};

module.exports = { getAll, markRead };
