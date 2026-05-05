const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const { category, dateFrom, dateTo, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};

    if (category) where.category = category;
    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) where.date.gte = new Date(dateFrom);
      if (dateTo) where.date.lte = new Date(dateTo + 'T23:59:59');
    }

    const [expenses, total, sum] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { date: 'desc' },
        include: { user: { select: { name: true } } },
      }),
      prisma.expense.count({ where }),
      prisma.expense.aggregate({ _sum: { amount: true }, where }),
    ]);

    res.json({ data: expenses, total, totalAmount: Number(sum._sum.amount || 0), page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar despesas' });
  }
};

const create = async (req, res) => {
  try {
    const { description, category, amount, date, notes } = req.body;
    if (!description || !amount) return res.status(400).json({ error: 'Descrição e valor são obrigatórios' });

    const expense = await prisma.expense.create({
      data: {
        userId: req.user.id,
        description,
        category: category || 'outros',
        amount: parseFloat(amount),
        date: date ? new Date(date) : new Date(),
        notes,
      },
    });

    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar despesa' });
  }
};

const update = async (req, res) => {
  try {
    const { description, category, amount, date, notes } = req.body;
    const expense = await prisma.expense.update({
      where: { id: req.params.id },
      data: {
        description,
        category,
        amount: amount ? parseFloat(amount) : undefined,
        date: date ? new Date(date) : undefined,
        notes,
      },
    });
    res.json(expense);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Despesa não encontrada' });
    res.status(500).json({ error: 'Erro ao atualizar despesa' });
  }
};

const remove = async (req, res) => {
  try {
    await prisma.expense.delete({ where: { id: req.params.id } });
    res.json({ message: 'Despesa removida' });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Despesa não encontrada' });
    res.status(500).json({ error: 'Erro ao remover despesa' });
  }
};

module.exports = { getAll, create, update, remove };
