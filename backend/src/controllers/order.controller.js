const prisma = require('../utils/prisma');
const { generateOrderPDF } = require('../services/pdf.service');

const generateOrderNumber = async () => {
  const count = await prisma.order.count();
  return `GP${String(count + 1).padStart(5, '0')}`;
};

const getAll = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 20, clientId, dateFrom, dateTo } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (status) where.status = status;
    if (clientId) where.clientId = clientId;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { client: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59');
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          client: { select: { id: true, name: true, phone: true, whatsapp: true } },
          user: { select: { id: true, name: true } },
          items: { include: { product: true } },
          payments: true,
        },
      }),
      prisma.order.count({ where }),
    ]);

    res.json({ data: orders, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao buscar pedidos' });
  }
};

const getById = async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        client: true,
        user: { select: { id: true, name: true, email: true } },
        items: { include: { product: true } },
        payments: { include: { user: { select: { name: true } } } },
        productionJob: { include: { user: { select: { name: true } } } },
        delivery: true,
      },
    });

    if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pedido' });
  }
};

const create = async (req, res) => {
  try {
    const {
      clientId, items, dueDate, notes, artFile,
      deliveryType, deliveryFee, deliveryAddress,
      signalAmount, totalAmount,
    } = req.body;

    if (!clientId || !items || items.length === 0) {
      return res.status(400).json({ error: 'Cliente e itens são obrigatórios' });
    }

    const orderNumber = await generateOrderNumber();

    const order = await prisma.order.create({
      data: {
        orderNumber,
        clientId,
        userId: req.user.id,
        dueDate: new Date(dueDate),
        notes,
        artFile,
        deliveryType: deliveryType || 'retirada',
        deliveryFee: deliveryFee ? parseFloat(deliveryFee) : null,
        deliveryAddress,
        signalAmount: signalAmount ? parseFloat(signalAmount) : 0,
        totalAmount: parseFloat(totalAmount),
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            quantity: parseInt(item.quantity),
            width: item.width ? parseFloat(item.width) : null,
            height: item.height ? parseFloat(item.height) : null,
            material: item.material,
            finishing: item.finishing,
            unitPrice: parseFloat(item.unitPrice),
            totalPrice: parseFloat(item.totalPrice),
            notes: item.notes,
          })),
        },
      },
      include: {
        client: true,
        items: { include: { product: true } },
        user: { select: { name: true } },
      },
    });

    // Auto create production job
    await prisma.productionJob.create({
      data: { orderId: order.id, stage: 'aguardando', priority: 0 },
    });

    // Create signal payment if provided
    if (signalAmount && parseFloat(signalAmount) > 0) {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          userId: req.user.id,
          amount: parseFloat(signalAmount),
          isSignal: true,
          method: 'dinheiro',
        },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { paidAmount: parseFloat(signalAmount) },
      });
    }

    // Create notification
    await prisma.notification.create({
      data: {
        title: 'Novo Pedido',
        message: `Pedido ${orderNumber} criado para ${order.client.name}`,
        type: 'info',
        orderId: order.id,
      },
    });

    res.status(201).json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao criar pedido' });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const validStatuses = ['recebido', 'aguardando_pagamento', 'em_design', 'em_produção', 'finalizado', 'entregue', 'cancelado'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Status inválido' });
    }

    const updateData = { status };
    if (status === 'entregue') updateData.deliveredAt = new Date();

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: updateData,
      include: { client: { select: { name: true } } },
    });

    // Update production job stage
    const stageMap = {
      em_design: 'design',
      em_producao: 'impressao',
      finalizado: 'acabamento',
      entregue: 'concluido',
    };

    if (stageMap[status]) {
      await prisma.productionJob.updateMany({
        where: { orderId: order.id },
        data: { stage: stageMap[status] },
      });
    }

    await prisma.notification.create({
      data: {
        title: 'Status Atualizado',
        message: `Pedido ${order.orderNumber} → ${status}`,
        type: 'info',
        orderId: order.id,
      },
    });

    res.json(order);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Pedido não encontrado' });
    res.status(500).json({ error: 'Erro ao atualizar status' });
  }
};

const update = async (req, res) => {
  try {
    const { notes, dueDate, deliveryType, deliveryFee, deliveryAddress, totalAmount, artFile } = req.body;

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        notes,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        deliveryType,
        deliveryFee: deliveryFee ? parseFloat(deliveryFee) : undefined,
        deliveryAddress,
        totalAmount: totalAmount ? parseFloat(totalAmount) : undefined,
        artFile,
      },
      include: { client: true, items: { include: { product: true } } },
    });

    res.json(order);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Pedido não encontrado' });
    res.status(500).json({ error: 'Erro ao atualizar pedido' });
  }
};

const uploadArt = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });

    const filePath = `/uploads/arts/${req.file.filename}`;
    await prisma.order.update({ where: { id: req.params.id }, data: { artFile: filePath } });

    res.json({ artFile: filePath, message: 'Arte enviada com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao fazer upload da arte' });
  }
};

const generatePDF = async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        client: true,
        items: { include: { product: true } },
        user: { select: { name: true } },
        payments: true,
      },
    });

    if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });

    const pdfBuffer = await generateOrderPDF(order, req.query.type || 'orcamento');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=pedido-${order.orderNumber}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao gerar PDF' });
  }
};

const getOverdue = async (req, res) => {
  try {
    const now = new Date();
    const orders = await prisma.order.findMany({
      where: {
        dueDate: { lt: now },
        status: { notIn: ['entregue', 'cancelado', 'finalizado'] },
      },
      include: { client: { select: { name: true, phone: true } } },
      orderBy: { dueDate: 'asc' },
    });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pedidos atrasados' });
  }
};

module.exports = { getAll, getById, create, update, updateStatus, uploadArt, generatePDF, getOverdue };
