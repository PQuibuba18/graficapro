const PDFDocument = require('pdfkit');

const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(Number(value || 0));
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('pt-BR');
};

const generateOrderPDF = (order, type = 'orcamento') => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const typeLabels = { orcamento: 'ORÇAMENTO', recibo: 'RECIBO', fatura: 'FATURA' };
    const label = typeLabels[type] || 'DOCUMENTO';

    // Header
    doc.rect(0, 0, doc.page.width, 100).fill('#1a1a2e');
    doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold').text('GraficaPro Manager', 50, 30);
    doc.fontSize(10).font('Helvetica').text('Sistema de Gestão para Gráfica', 50, 58);
    doc.fontSize(14).font('Helvetica-Bold').text(label, { align: 'right' }).moveDown(0);
    doc.fontSize(10).font('Helvetica').fillColor('#cccccc').text(`Nº ${order.orderNumber}`, { align: 'right' });

    // Reset
    doc.fillColor('#000000').moveDown(2);

    // Info columns
    const infoY = 120;
    doc.fontSize(9).font('Helvetica-Bold').text('CLIENTE', 50, infoY);
    doc.font('Helvetica').text(order.client.name, 50, infoY + 14);
    if (order.client.phone) doc.text(`Tel: ${order.client.phone}`, 50, infoY + 26);
    if (order.client.email) doc.text(`Email: ${order.client.email}`, 50, infoY + 38);

    doc.font('Helvetica-Bold').text('DATA DO PEDIDO', 310, infoY);
    doc.font('Helvetica').text(formatDate(order.createdAt), 310, infoY + 14);

    doc.font('Helvetica-Bold').text('PRAZO DE ENTREGA', 420, infoY);
    doc.font('Helvetica').text(formatDate(order.dueDate), 420, infoY + 14);

    doc.font('Helvetica-Bold').text('STATUS', 420, infoY + 26);
    doc.font('Helvetica').text(order.status.replace(/_/g, ' ').toUpperCase(), 420, infoY + 40);

    // Divider
    doc.moveTo(50, 185).lineTo(545, 185).strokeColor('#e0e0e0').stroke();

    // Items table header
    const tableY = 200;
    doc.rect(50, tableY, 495, 22).fill('#f5f5f5');
    doc.fillColor('#333333').fontSize(9).font('Helvetica-Bold');
    doc.text('ITEM / PRODUTO', 55, tableY + 7);
    doc.text('QTD', 310, tableY + 7, { width: 50, align: 'center' });
    doc.text('UNIT.', 370, tableY + 7, { width: 80, align: 'right' });
    doc.text('TOTAL', 460, tableY + 7, { width: 80, align: 'right' });

    // Items
    let y = tableY + 30;
    doc.font('Helvetica').fillColor('#000000');

    order.items.forEach((item, idx) => {
      if (idx % 2 === 0) {
        doc.rect(50, y - 5, 495, 22).fill('#fafafa');
      }

      doc.fillColor('#000000').fontSize(9);
      const desc = [
        item.product?.name || 'Produto',
        item.material && `Material: ${item.material}`,
        item.finishing && `Acabamento: ${item.finishing}`,
        item.width && item.height && `Medidas: ${item.width}x${item.height}cm`,
      ].filter(Boolean).join(' | ');

      doc.text(desc, 55, y, { width: 250 });
      doc.text(String(item.quantity), 310, y, { width: 50, align: 'center' });
      doc.text(formatCurrency(item.unitPrice), 370, y, { width: 80, align: 'right' });
      doc.text(formatCurrency(item.totalPrice), 460, y, { width: 80, align: 'right' });

      y += 24;
    });

    // Totals
    doc.moveTo(350, y + 5).lineTo(545, y + 5).strokeColor('#e0e0e0').stroke();
    y += 15;

    const paidAmount = Number(order.paidAmount || 0);
    const totalAmount = Number(order.totalAmount);

    doc.fontSize(10);
    doc.font('Helvetica').text('Subtotal:', 360, y);
    doc.text(formatCurrency(totalAmount), 460, y, { width: 80, align: 'right' });
    y += 16;

    if (order.deliveryFee && Number(order.deliveryFee) > 0) {
      doc.text('Frete:', 360, y);
      doc.text(formatCurrency(order.deliveryFee), 460, y, { width: 80, align: 'right' });
      y += 16;
    }

    if (paidAmount > 0) {
      doc.fillColor('#27ae60').text('Sinal Pago:', 360, y);
      doc.text(`- ${formatCurrency(paidAmount)}`, 460, y, { width: 80, align: 'right' });
      doc.fillColor('#000000');
      y += 16;
    }

    // Total box
    doc.rect(350, y + 5, 195, 30).fill('#1a1a2e');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(11);
    doc.text('TOTAL:', 360, y + 13);
    const remaining = totalAmount - paidAmount;
    doc.text(formatCurrency(remaining), 460, y + 13, { width: 80, align: 'right' });
    doc.fillColor('#000000');

    y += 50;

    // Notes
    if (order.notes) {
      doc.moveTo(50, y).lineTo(545, y).strokeColor('#e0e0e0').stroke();
      y += 15;
      doc.font('Helvetica-Bold').fontSize(9).text('OBSERVAÇÕES:', 50, y);
      y += 14;
      doc.font('Helvetica').fontSize(9).text(order.notes, 50, y, { width: 495 });
    }

    // Footer
    const footerY = doc.page.height - 60;
    doc.moveTo(50, footerY - 10).lineTo(545, footerY - 10).strokeColor('#e0e0e0').stroke();
    doc.fontSize(8).fillColor('#666666').font('Helvetica');
    doc.text('GraficaPro Manager — Documento gerado automaticamente', 50, footerY, { align: 'center', width: 495 });
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 50, footerY + 12, { align: 'center', width: 495 });

    doc.end();
  });
};

module.exports = { generateOrderPDF };
