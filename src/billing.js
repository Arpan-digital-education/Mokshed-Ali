const crypto = require('node:crypto');

const WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || 'rzp_test_secret_key_84920';

function createFeeStructure(db, { tenantId, batchId = null, title, totalAmount, planType = 'LUMP_SUM', installments = [] }) {
  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO fee_structures (id, tenant_id, batch_id, title, total_amount, plan_type, installments_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, batchId, title, totalAmount, planType, JSON.stringify(installments));
  return db.prepare('SELECT * FROM fee_structures WHERE id = ?').get(id);
}

function generateInvoice(db, { tenantId, studentId, feeStructureId = null, totalAmount, dueDate, invoicePrefix = 'INV' }) {
  const id = crypto.randomUUID();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  const invoiceNumber = `${invoicePrefix}-${new Date().getFullYear()}-${randomSuffix}`;

  db.prepare(`
    INSERT INTO invoices (id, tenant_id, student_id, fee_structure_id, invoice_number, total_amount, paid_amount, due_date, status)
    VALUES (?, ?, ?, ?, ?, ?, 0.0, ?, 'UNPAID')
  `).run(id, tenantId, studentId, feeStructureId, invoiceNumber, totalAmount, dueDate);

  return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
}

function verifyWebhookSignature(rawBodyString, signature) {
  const expectedSignature = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(rawBodyString)
    .digest('hex');
  return expectedSignature === signature;
}

function processPaymentWebhook(db, { rawBodyString, signature, eventData }) {
  // 1. Cryptographic signature verification
  if (signature && !verifyWebhookSignature(rawBodyString, signature)) {
    throw new Error('SIGNATURE_VERIFICATION_FAILED: Webhook tamper detected');
  }

  const { paymentId, invoiceId, amount, provider = 'RAZORPAY' } = eventData;

  // 2. Idempotency Check
  const existingTx = db.prepare('SELECT * FROM transactions WHERE gateway_ref_id = ?').get(paymentId);
  if (existingTx && existingTx.status === 'SUCCESS') {
    return {
      success: true,
      status: 'ALREADY_PROCESSED',
      transactionId: existingTx.id,
      message: 'Payment was already processed idempotently.'
    };
  }

  // 3. Update Invoice
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
  if (!invoice) throw new Error(`Invoice ${invoiceId} not found`);

  const newPaidAmount = invoice.paid_amount + amount;
  const isPaidInFull = newPaidAmount >= invoice.total_amount;
  const newStatus = isPaidInFull ? 'PAID' : 'PARTIALLY_PAID';

  db.prepare(`
    UPDATE invoices 
    SET paid_amount = ?, status = ?
    WHERE id = ?
  `).run(newPaidAmount, newStatus, invoiceId);

  // 4. Record Transaction
  const txId = crypto.randomUUID();
  const idempotencyKey = `wh_${paymentId}`;

  db.prepare(`
    INSERT INTO transactions (id, invoice_id, gateway_ref_id, idempotency_key, amount, payment_provider, status, payload_json)
    VALUES (?, ?, ?, ?, ?, ?, 'SUCCESS', ?)
  `).run(txId, invoiceId, paymentId, idempotencyKey, amount, provider, rawBodyString);

  return {
    success: true,
    status: 'PROCESSED',
    transactionId: txId,
    invoiceNumber: invoice.invoice_number,
    newStatus,
    paidAmount: newPaidAmount,
    balanceDue: Math.max(0, invoice.total_amount - newPaidAmount),
    receipt: {
      receiptNumber: `REC-${paymentId.slice(-8).toUpperCase()}`,
      amountPaid: amount,
      paidAt: new Date().toISOString()
    }
  };
}

function recordManualPayment(db, { invoiceId, amount, paymentMode = 'CASH', notes = '' }) {
  const parsedAmount = parseFloat(amount);
  if (!invoiceId || isNaN(parsedAmount) || parsedAmount <= 0) {
    throw new Error('Valid invoiceId and positive amount are required');
  }

  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
  if (!invoice) throw new Error(`Invoice ${invoiceId} not found`);

  const newPaidAmount = invoice.paid_amount + parsedAmount;
  const newStatus = newPaidAmount >= invoice.total_amount ? 'PAID' : 'PARTIALLY_PAID';

  db.prepare(`
    UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ?
  `).run(newPaidAmount, newStatus, invoiceId);

  const txId = crypto.randomUUID();
  const refId = `offline_${paymentMode.toLowerCase()}_${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(`
    INSERT INTO transactions (id, invoice_id, gateway_ref_id, idempotency_key, amount, payment_provider, payment_mode, notes, status, payload_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SUCCESS', ?)
  `).run(
    txId, invoiceId, refId, `idemp_${refId}`, parsedAmount,
    paymentMode, paymentMode, notes || '',
    JSON.stringify({ mode: paymentMode, notes: notes || 'Offline fee collection' })
  );

  return {
    success: true,
    transactionId: txId,
    invoiceNumber: invoice.invoice_number,
    newStatus,
    paidAmount: newPaidAmount,
    balanceDue: Math.max(0, invoice.total_amount - newPaidAmount),
    receipt: {
      receiptNumber: `REC-${refId.slice(-8).toUpperCase()}`,
      amountPaid: parsedAmount,
      paymentMode,
      paidAt: new Date().toISOString()
    }
  };
}

function listTransactions(db, tenantId, invoiceId = null) {
  let query = `
    SELECT tr.*, i.invoice_number, u.full_name as student_name, u.phone_number as student_phone
    FROM transactions tr
    JOIN invoices i ON tr.invoice_id = i.id
    JOIN users u ON i.student_id = u.id
    WHERE i.tenant_id = ?
  `;
  const params = [tenantId];
  if (invoiceId) {
    query += ' AND tr.invoice_id = ?';
    params.push(invoiceId);
  }
  query += ' ORDER BY tr.created_at DESC LIMIT 100';
  return db.prepare(query).all(...params);
}

function getFeeSummary(db, tenantId) {
  const row = db.prepare(`
    SELECT COALESCE(SUM(total_amount), 0) as total_billed,
           COALESCE(SUM(paid_amount), 0) as total_collected,
           SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) as paid_count,
           SUM(CASE WHEN status IN ('UNPAID', 'OVERDUE', 'PARTIALLY_PAID') THEN 1 ELSE 0 END) as pending_count
    FROM invoices
    WHERE tenant_id = ? AND status != 'CANCELLED'
  `).get(tenantId);

  return {
    totalBilled: row.total_billed || 0,
    totalCollected: row.total_collected || 0,
    totalPending: Math.max(0, (row.total_billed || 0) - (row.total_collected || 0)),
    paidCount: row.paid_count || 0,
    pendingCount: row.pending_count || 0
  };
}

module.exports = {
  WEBHOOK_SECRET,
  createFeeStructure,
  generateInvoice,
  verifyWebhookSignature,
  processPaymentWebhook,
  recordManualPayment,
  listTransactions,
  getFeeSummary
};
