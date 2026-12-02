import mongoose, { Document, Schema } from 'mongoose';

export interface ICategory extends Document {
  name_en: string;
  name_bn: string;
  slug: string;
  description_en: string;
  description_bn: string;
  showInNavbar: boolean;
  showInDonation: boolean;
  isActive: boolean;
}

const categorySchema = new Schema<ICategory>(
  {
    name_en: { type: String, required: true, trim: true },
    name_bn: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description_en: { type: String, required: true, trim: true },
    description_bn: { type: String, required: true, trim: true },
    showInNavbar: { type: Boolean, default: true },
    showInDonation: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ isActive: 1, showInNavbar: 1, showInDonation: 1 });

export const Category = mongoose.model<ICategory>('Category', categorySchema);

