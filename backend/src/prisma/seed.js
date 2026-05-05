const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Users
  const passwordHash = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@graficapro.com' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@graficapro.com',
      password: passwordHash,
      role: 'admin',
      phone: '+244923000001',
    },
  });

  await prisma.user.upsert({
    where: { email: 'atendente@graficapro.com' },
    update: {},
    create: {
      name: 'Maria Atendente',
      email: 'atendente@graficapro.com',
      password: passwordHash,
      role: 'atendente',
      phone: '+244923000002',
    },
  });

  await prisma.user.upsert({
    where: { email: 'designer@graficapro.com' },
    update: {},
    create: {
      name: 'João Designer',
      email: 'designer@graficapro.com',
      password: passwordHash,
      role: 'designer',
      phone: '+244923000003',
    },
  });

  await prisma.user.upsert({
    where: { email: 'producao@graficapro.com' },
    update: {},
    create: {
      name: 'Carlos Produção',
      email: 'producao@graficapro.com',
      password: passwordHash,
      role: 'producao',
      phone: '+244923000004',
    },
  });

  await prisma.user.upsert({
    where: { email: 'financeiro@graficapro.com' },
    update: {},
    create: {
      name: 'Ana Financeiro',
      email: 'financeiro@graficapro.com',
      password: passwordHash,
      role: 'financeiro',
      phone: '+244923000005',
    },
  });

  // Products
  const products = [
    { name: 'Cartão de Visita', category: 'Impressão', basePrice: 25.0, avgDays: 2, description: 'Cartão de visita 9x5cm, papel couchê 300g' },
    { name: 'Banner', category: 'Banner', basePrice: 80.0, avgDays: 3, description: 'Banner em lona, acabamento com ilhós' },
    { name: 'Flyer A5', category: 'Impressão', basePrice: 15.0, avgDays: 1, description: 'Flyer A5 colorido, papel couchê 150g' },
    { name: 'Flyer A4', category: 'Impressão', basePrice: 20.0, avgDays: 1, description: 'Flyer A4 colorido, papel couchê 150g' },
    { name: 'Lona Impressa', category: 'Lona', basePrice: 45.0, avgDays: 3, description: 'Impressão em lona por m²' },
    { name: 'Adesivo Vinil', category: 'Adesivo', basePrice: 35.0, avgDays: 2, description: 'Impressão em vinil por m²' },
    { name: 'Camiseta Sublimação', category: 'Sublimação', basePrice: 55.0, avgDays: 4, description: 'Camiseta 100% poliéster com sublimação total' },
    { name: 'Caneca Personalizada', category: 'Sublimação', basePrice: 35.0, avgDays: 3, description: 'Caneca cerâmica 300ml com sublimação' },
    { name: 'Envelope Personalizado', category: 'Impressão', basePrice: 8.0, avgDays: 2, description: 'Envelope A4 personalizado 4x0 cores' },
    { name: 'Folder A4 Dobrado', category: 'Impressão', basePrice: 30.0, avgDays: 2, description: 'Folder A4 dobrado ao meio, couchê 150g' },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { id: p.name },
      update: {},
      create: {
        id: require('crypto').createHash('md5').update(p.name).digest('hex').slice(0, 36),
        ...p,
      },
    }).catch(async () => {
      await prisma.product.create({ data: p });
    });
  }

  // Clients
  const clients = [
    { name: 'Empresa ABC Lda', email: 'contato@abc.co.ao', phone: '+244923100001', whatsapp: '+244923100001', city: 'Luanda', nif: '5000123456' },
    { name: 'Farmácia Saúde', email: 'farmacia@saude.ao', phone: '+244923100002', whatsapp: '+244923100002', city: 'Luanda', nif: '5000234567' },
    { name: 'João Silva', email: 'joao@email.com', phone: '+244923100003', city: 'Luanda' },
    { name: 'Supermercado Mango', email: 'mango@super.ao', phone: '+244923100004', whatsapp: '+244923100004', city: 'Luanda', nif: '5000345678' },
    { name: 'Escola Futuro', email: 'escola@futuro.ao', phone: '+244923100005', city: 'Luanda', nif: '5000456789' },
  ];

  for (const c of clients) {
    await prisma.client.create({ data: c }).catch(() => {});
  }

  // Inventory
  const inventoryItems = [
    { name: 'Papel Couchê 150g', category: 'Papel', unit: 'resma', quantity: 50, minQuantity: 10, cost: 45.0 },
    { name: 'Papel Couchê 300g', category: 'Papel', unit: 'resma', quantity: 30, minQuantity: 5, cost: 65.0 },
    { name: 'Lona Frontlit', category: 'Lona', unit: 'm²', quantity: 200, minQuantity: 50, cost: 8.5 },
    { name: 'Vinil Adesivo', category: 'Vinil', unit: 'm²', quantity: 150, minQuantity: 30, cost: 12.0 },
    { name: 'Tinta CMYK', category: 'Tinta', unit: 'litro', quantity: 20, minQuantity: 5, cost: 85.0 },
    { name: 'Ilhós de Metal', category: 'Acabamento', unit: 'un', quantity: 1000, minQuantity: 200, cost: 0.15 },
    { name: 'Cola Bastão', category: 'Cola', unit: 'un', quantity: 50, minQuantity: 10, cost: 3.5 },
    { name: 'Envelope A4', category: 'Papel', unit: 'cx', quantity: 5, minQuantity: 2, cost: 35.0 },
  ];

  for (const item of inventoryItems) {
    await prisma.inventoryItem.create({ data: item }).catch(() => {});
  }

  // Sample notifications
  await prisma.notification.createMany({
    data: [
      { title: 'Bem-vindo ao GraficaPro!', message: 'Sistema iniciado com sucesso. Configure suas preferências.', type: 'success' },
      { title: 'Estoque baixo', message: 'Papel Couchê 300g está abaixo do nível mínimo.', type: 'warning' },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Seed completed successfully!');
  console.log('');
  console.log('📋 Login credentials:');
  console.log('  Admin:      admin@graficapro.com / admin123');
  console.log('  Atendente:  atendente@graficapro.com / admin123');
  console.log('  Designer:   designer@graficapro.com / admin123');
  console.log('  Produção:   producao@graficapro.com / admin123');
  console.log('  Financeiro: financeiro@graficapro.com / admin123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
