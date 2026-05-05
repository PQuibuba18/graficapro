const prisma = require('../utils/prisma');
const bcrypt = require('bcryptjs');

const getAll = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, phone: true, active: true, createdAt: true },
      orderBy: { name: 'asc' },
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar usuários' });
  }
};

const create = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Nome, email e senha são obrigatórios' });

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(400).json({ error: 'Email já cadastrado' });

    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hash, role: role || 'atendente', phone },
      select: { id: true, name: true, email: true, role: true, phone: true, active: true },
    });

    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar usuário' });
  }
};

const update = async (req, res) => {
  try {
    const { name, email, role, phone, active, password } = req.body;
    const data = { name, email, role, phone, active };

    if (password) {
      data.password = await bcrypt.hash(password, 10);
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: { id: true, name: true, email: true, role: true, phone: true, active: true },
    });

    res.json(user);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Usuário não encontrado' });
    res.status(500).json({ error: 'Erro ao atualizar usuário' });
  }
};

const remove = async (req, res) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: 'Não pode desativar a si mesmo' });
    await prisma.user.update({ where: { id: req.params.id }, data: { active: false } });
    res.json({ message: 'Usuário desativado' });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Usuário não encontrado' });
    res.status(500).json({ error: 'Erro ao remover usuário' });
  }
};

module.exports = { getAll, create, update, remove };
