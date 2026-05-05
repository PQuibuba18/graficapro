const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const { search, page = 1, limit = 20, active } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (active !== undefined) where.active = active === 'true';
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { nif: { contains: search } },
      ];
    }

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { name: 'asc' },
        include: { _count: { select: { orders: true } } },
      }),
      prisma.client.count({ where }),
    ]);

    res.json({ data: clients, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao buscar clientes' });
  }
};

const getById = async (req, res) => {
  try {
    const client = await prisma.client.findUnique({
      where: { id: req.params.id },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { items: { include: { product: true } } },
        },
        _count: { select: { orders: true } },
      },
    });

    if (!client) return res.status(404).json({ error: 'Cliente não encontrado' });
    res.json(client);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar cliente' });
  }
};

const create = async (req, res) => {
  try {
    const { name, email, phone, whatsapp, nif, street, number, complement, neighborhood, city, state, zipCode, notes } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Nome e telefone são obrigatórios' });
    }

    const client = await prisma.client.create({
      data: { name, email, phone, whatsapp, nif, street, number, complement, neighborhood, city, state, zipCode, notes },
    });

    res.status(201).json(client);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Email já cadastrado' });
    }
    res.status(500).json({ error: 'Erro ao criar cliente' });
  }
};

const update = async (req, res) => {
  try {
    const { name, email, phone, whatsapp, nif, street, number, complement, neighborhood, city, state, zipCode, notes, active } = req.body;

    const client = await prisma.client.update({
      where: { id: req.params.id },
      data: { name, email, phone, whatsapp, nif, street, number, complement, neighborhood, city, state, zipCode, notes, active },
    });

    res.json(client);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Cliente não encontrado' });
    res.status(500).json({ error: 'Erro ao atualizar cliente' });
  }
};

const remove = async (req, res) => {
  try {
    await prisma.client.update({ where: { id: req.params.id }, data: { active: false } });
    res.json({ message: 'Cliente desativado com sucesso' });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Cliente não encontrado' });
    res.status(500).json({ error: 'Erro ao remover cliente' });
  }
};

module.exports = { getAll, getById, create, update, remove };
