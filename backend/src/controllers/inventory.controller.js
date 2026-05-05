const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const { search, category, lowStock } = req.query;
    const where = {};

    if (search) where.name = { contains: search, mode: 'insensitive' };
    if (category) where.category = category;

    const items = await prisma.inventoryItem.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        movements: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });

    const withStatus = items.map((item) => ({
      ...item,
      isLow: Number(item.quantity) <= Number(item.minQuantity),
    }));

    const filtered = lowStock === 'true' ? withStatus.filter((i) => i.isLow) : withStatus;

    res.json({ data: filtered, total: filtered.length });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar estoque' });
  }
};

const create = async (req, res) => {
  try {
    const { name, category, unit, quantity, minQuantity, cost, supplier, notes } = req.body;
    if (!name || !category) return res.status(400).json({ error: 'Nome e categoria são obrigatórios' });

    const item = await prisma.inventoryItem.create({
      data: {
        name,
        category,
        unit: unit || 'un',
        quantity: parseFloat(quantity) || 0,
        minQuantity: parseFloat(minQuantity) || 0,
        cost: cost ? parseFloat(cost) : null,
        supplier,
        notes,
      },
    });

    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar item de estoque' });
  }
};

const update = async (req, res) => {
  try {
    const { name, category, unit, minQuantity, cost, supplier, notes } = req.body;
    const item = await prisma.inventoryItem.update({
      where: { id: req.params.id },
      data: {
        name,
        category,
        unit,
        minQuantity: minQuantity ? parseFloat(minQuantity) : undefined,
        cost: cost ? parseFloat(cost) : undefined,
        supplier,
        notes,
      },
    });
    res.json(item);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Item não encontrado' });
    res.status(500).json({ error: 'Erro ao atualizar item' });
  }
};

const movement = async (req, res) => {
  try {
    const { type, quantity, reason, orderId } = req.body;
    if (!type || !quantity) return res.status(400).json({ error: 'Tipo e quantidade são obrigatórios' });

    const item = await prisma.inventoryItem.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ error: 'Item não encontrado' });

    const qty = parseFloat(quantity);
    const newQty = type === 'entrada' ? Number(item.quantity) + qty : Number(item.quantity) - qty;

    if (newQty < 0) return res.status(400).json({ error: 'Quantidade insuficiente em estoque' });

    const [updatedItem, mov] = await prisma.$transaction([
      prisma.inventoryItem.update({
        where: { id: req.params.id },
        data: { quantity: newQty },
      }),
      prisma.inventoryMovement.create({
        data: {
          itemId: req.params.id,
          type,
          quantity: qty,
          reason,
          orderId,
        },
      }),
    ]);

    // Check if low stock
    if (Number(updatedItem.quantity) <= Number(updatedItem.minQuantity)) {
      await prisma.notification.create({
        data: {
          title: 'Estoque Baixo',
          message: `${updatedItem.name} está abaixo do mínimo (${updatedItem.quantity} ${updatedItem.unit})`,
          type: 'warning',
        },
      });
    }

    res.json({ item: updatedItem, movement: mov });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao registrar movimentação' });
  }
};

const remove = async (req, res) => {
  try {
    await prisma.inventoryItem.delete({ where: { id: req.params.id } });
    res.json({ message: 'Item removido' });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Item não encontrado' });
    res.status(500).json({ error: 'Erro ao remover item' });
  }
};

module.exports = { getAll, create, update, movement, remove };
