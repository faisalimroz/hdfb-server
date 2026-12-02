import PDFDocument from 'pdfkit';
import { PaymentMethod } from '../models/Donation';

export interface DonationInvoiceData {
  transactionId: string;
  gatewayTransactionId?: string;
  donorName: string;
  mobile: string;
  isAnonymous: boolean;
  categoryNameEn: string;
  paymentMethod: PaymentMethod;
  amount: number;
  status: string;
  paidAt?: Date | null;
  createdAt: Date;
}

const GATEWAY_LABELS: Record<PaymentMethod, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  bangla_qr: 'Bangla QR',
  sslcommerz: 'SSLCommerz',
};

const BRAND_ACCENT = '#3399ff';
const DARK_TEXT = '#1e293b';
const MUTED_TEXT = '#64748b';
const BORDER_COLOR = '#e2e8f0';

export async function generateDonationInvoicePdf(
  data: DonationInvoiceData,
  options: { isAdminView: boolean }
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const pageWidth = doc.page.width;

    // Header Banner (#3399ff brand accent)
    doc.rect(0, 0, pageWidth, 110).fill(BRAND_ACCENT);

    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(20)
      .text('Human Development Forum Bangladesh', 50, 32);

    doc
      .font('Helvetica')
      .fontSize(11)
      .text('Official Donation Receipt / Invoice', 50, 62);

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(`STATUS: ${data.status}`, pageWidth - 190, 42, {
        width: 140,
        align: 'right',
      });

    // Receipt Metadata Box
    const receiptDate = (data.paidAt ?? data.createdAt).toISOString().split('T')[0];
    const displayDonorName =
      !options.isAdminView && data.isAnonymous ? 'Anonymous Donor' : data.donorName;

    let y = 140;

    doc
      .fillColor(DARK_TEXT)
      .font('Helvetica-Bold')
      .fontSize(13)
      .text('Receipt Details', 50, y);

    y += 24;
    doc.moveTo(50, y).lineTo(pageWidth - 50, y).strokeColor(BRAND_ACCENT).lineWidth(1.5).stroke();
    y += 18;

    const rows: Array<[string, string]> = [
      ['Receipt / Transaction ID', data.transactionId],
      ...(data.gatewayTransactionId
        ? ([['Gateway Reference ID', data.gatewayTransactionId]] as Array<[string, string]>)
        : []),
      ['Date', receiptDate],
      ['Donor Name', displayDonorName],
      ...(options.isAdminView ? ([['Donor Mobile', data.mobile]] as Array<[string, string]>) : []),
      ['Donation Category', data.categoryNameEn],
      ['Payment Gateway', GATEWAY_LABELS[data.paymentMethod] ?? data.paymentMethod],
      ['Amount (BDT)', `BDT ${data.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
    ];

    for (const [label, value] of rows) {
      doc
        .fillColor(MUTED_TEXT)
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text(label, 50, y, { width: 190 });

      doc
        .fillColor(DARK_TEXT)
        .font('Helvetica')
        .fontSize(10.5)
        .text(value, 250, y, { width: pageWidth - 300 });

      y += 24;
      doc.moveTo(50, y - 6).lineTo(pageWidth - 50, y - 6).strokeColor(BORDER_COLOR).lineWidth(0.5).stroke();
    }

    // Highlighted Total Amount Box
    y += 18;
    doc
      .roundedRect(50, y, pageWidth - 100, 56, 6)
      .fillAndStroke('#f0f7ff', BRAND_ACCENT);

    doc
      .fillColor(BRAND_ACCENT)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('Total Contribution Received', 70, y + 12);

    doc
      .fillColor(DARK_TEXT)
      .font('Helvetica-Bold')
      .fontSize(16)
      .text(
        `BDT ${data.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        70,
        y + 18,
        { width: pageWidth - 140, align: 'right' }
      );

    // Footer Note
    const footerY = doc.page.height - 95;
    doc.moveTo(50, footerY).lineTo(pageWidth - 50, footerY).strokeColor(BORDER_COLOR).lineWidth(1).stroke();

    doc
      .fillColor(MUTED_TEXT)
      .font('Helvetica')
      .fontSize(9.5)
      .text(
        'Thank you for supporting Human Development Forum Bangladesh (HDFB). This is a computer-generated receipt and requires no physical signature.',
        50,
        footerY + 14,
        { width: pageWidth - 100, align: 'center' }
      );

    doc.end();
  });
}

