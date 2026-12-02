import mongoose, { Document, Schema } from 'mongoose';

export interface IPartner extends Document {
  logoUrl: string;
  order: number;
  isActive: boolean;
}

const partnerSchema = new Schema<IPartner>(
  {
    logoUrl: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

partnerSchema.index({ isActive: 1, order: 1 });

export const Partner = mongoose.model<IPartner>('Partner', partnerSchema);
