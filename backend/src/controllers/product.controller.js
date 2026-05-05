const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const { search, category, active } = req.query;
    const where = {};
    if (active !== undefined) where.active = active === 'true';
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.product.findMany({ where, orderBy: { name: 'asc' } });
    const categories = await prisma.product.findMany({
      select: { category: true },
      distinct: ['category'],
      where: { active: true },
    });

    res.json({ data: products, categories: categories.map((c) => c.category) });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
};

const getById = async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!product) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar produto' });
  }
};

const create = async (req, res) => {
  try {
    const { name, category, description, basePrice, avgDays } = req.body;
    if (!name || !category || !basePrice) {
      return res.status(400).json({ error: 'Nome, categoria e preço são obrigatórios' });
    }

    const product = await prisma.product.create({
      data: { name, category, description, basePrice: parseFloat(basePrice), avgDays: parseInt(avgDays) || 3 },
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar produto' });
  }
};

const update = async (req, res) => {
  try {
    const { name, category, description, basePrice, avgDays, active } = req.body;

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        name,
        category,
        description,
        basePrice: basePrice ? parseFloat(basePrice) : undefined,
        avgDays: avgDays ? parseInt(avgDays) : undefined,
        active,
      },
    });

    res.json(product);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Produto não encontrado' });
    res.status(500).json({ error: 'Erro ao atualizar produto' });
  }
};

const remove = async (req, res) => {
  try {
    await prisma.product.update({ where: { id: req.params.id }, data: { active: false } });
    res.json({ message: 'Produto desativado' });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Produto não encontrado' });
    res.status(500).json({ error: 'Erro ao remover produto' });
  }
};

module.exports = { getAll, getById, create, update, remove };
