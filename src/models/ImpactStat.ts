import mongoose, { Document, Schema } from 'mongoose';

export interface IImpactStat extends Document {
  label_en: string;
  label_bn: string;
  value: string;
  icon: string;
  order: number;
}

const impactStatSchema = new Schema<IImpactStat>(
  {
    label_en: { type: String, required: true, trim: true },
    label_bn: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    icon: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

impactStatSchema.index({ order: 1 });

export const ImpactStat = mongoose.model<IImpactStat>('ImpactStat', impactStatSchema);

