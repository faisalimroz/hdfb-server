import mongoose, { Document, Schema, Types } from 'mongoose';

export type PaymentMethod = 'bkash' | 'nagad' | 'bangla_qr' | 'sslcommerz';
export type DonationStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface IDonation extends Document {
  transactionId: string;
  gatewayTransactionId?: string;
  donorName: string;
  mobile: string;
  isAnonymous: boolean;
  category: Types.ObjectId;
  projectId?: Types.ObjectId;
  amount: number;
  paymentMethod: PaymentMethod;
  status: DonationStatus;
  gatewayResponse?: unknown;
  paidAt?: Date;
  createdAt: Date;
}

const donationSchema = new Schema<IDonation>(
  {
    transactionId: { type: String, required: true, unique: true, trim: true },
    gatewayTransactionId: { type: String, trim: true, default: '' },
    donorName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    isAnonymous: { type: Boolean, default: false },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'ProjectInitiative', required: false },
    amount: { type: Number, required: true, min: 1 },
    paymentMethod: {
      type: String,
      enum: ['bkash', 'nagad', 'bangla_qr', 'sslcommerz'],
      required: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'],
      default: 'PENDING',
      required: true,
    },
    gatewayResponse: { type: Schema.Types.Mixed, default: null },
    paidAt: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

donationSchema.index({ status: 1, category: 1 });
donationSchema.index({ status: 1, paymentMethod: 1, createdAt: -1 });
donationSchema.index({ donorName: 'text', mobile: 'text', transactionId: 'text' });

export const Donation = mongoose.model<IDonation>('Donation', donationSchema);

