import mongoose, { Document, Schema } from 'mongoose';

export interface ICareer extends Document {
  title_en: string;
  title_bn: string;
  slug: string;
  summary_en: string;
  summary_bn: string;
  description_en: string;
  description_bn: string;
  location_en: string;
  location_bn: string;
  experience_en: string;
  experience_bn: string;
  salary_en: string;
  salary_bn: string;
  deadline: Date;
  responsibilities_en: string[];
  responsibilities_bn: string[];
  notes_en: string[];
  notes_bn: string[];
  isActive: boolean;
}

const careerSchema = new Schema<ICareer>(
  {
    title_en: { type: String, required: true, trim: true },
    title_bn: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary_en: { type: String, required: true, trim: true },
    summary_bn: { type: String, required: true, trim: true },
    description_en: { type: String, required: true, trim: true },
    description_bn: { type: String, required: true, trim: true },
    location_en: { type: String, required: true, trim: true },
    location_bn: { type: String, required: true, trim: true },
    experience_en: { type: String, required: true, trim: true },
    experience_bn: { type: String, required: true, trim: true },
    salary_en: { type: String, required: true, trim: true },
    salary_bn: { type: String, required: true, trim: true },
    deadline: { type: Date, required: true },
    responsibilities_en: { type: [String], required: true, default: [] },
    responsibilities_bn: { type: [String], required: true, default: [] },
    notes_en: { type: [String], default: [] },
    notes_bn: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

careerSchema.index({ isActive: 1, deadline: 1 });

export const Career = mongoose.model<ICareer>('Career', careerSchema);

