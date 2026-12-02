import mongoose, { Document, Schema } from 'mongoose';

export interface IMoU extends Document {
  title_en: string;
  title_bn: string;
  partnerName_en: string;
  partnerName_bn: string;
  description_en: string;
  description_bn: string;
  imageUrl: string;
  signedDate: Date;
}

const mouSchema = new Schema<IMoU>(
  {
    title_en: { type: String, required: true, trim: true },
    title_bn: { type: String, required: true, trim: true },
    partnerName_en: { type: String, required: true, trim: true },
    partnerName_bn: { type: String, required: true, trim: true },
    description_en: { type: String, required: true, trim: true },
    description_bn: { type: String, required: true, trim: true },
    imageUrl: { type: String, required: true, trim: true },
    signedDate: { type: Date, required: true },
  },
  { timestamps: true }
);

mouSchema.index({ signedDate: -1 });

export const MoU = mongoose.model<IMoU>('MoU', mouSchema);

