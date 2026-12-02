import mongoose, { Document, Schema, Types } from 'mongoose';

export type ProjectType = 'previous' | 'upcoming';

export interface IExpenseCategory {
  label_en: string;
  label_bn: string;
}

export interface IProjectInitiative extends Document {
  title_en: string;
  title_bn: string;
  slug: string;
  summary_en: string;
  summary_bn: string;
  content_en: string;
  content_bn: string;
  category: Types.ObjectId;
  type: ProjectType;
  showInOurInitiative: boolean;
  coverImage: string;
  expenseCategories: IExpenseCategory[];
  isPublished: boolean;
  createdAt: Date;
}

const expenseCategorySchema = new Schema<IExpenseCategory>(
  {
    label_en: { type: String, required: true, trim: true },
    label_bn: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const projectInitiativeSchema = new Schema<IProjectInitiative>(
  {
    title_en: { type: String, required: true, trim: true },
    title_bn: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary_en: { type: String, required: true, trim: true },
    summary_bn: { type: String, required: true, trim: true },
    content_en: { type: String, required: true, trim: true },
    content_bn: { type: String, required: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    type: { type: String, enum: ['previous', 'upcoming'], required: true },
    showInOurInitiative: { type: Boolean, default: false },
    coverImage: { type: String, required: true, trim: true },
    expenseCategories: { type: [expenseCategorySchema], default: [] },
    isPublished: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

projectInitiativeSchema.index({ isPublished: 1, type: 1, category: 1 });
projectInitiativeSchema.index({ showInOurInitiative: 1, isPublished: 1 });

export const ProjectInitiative = mongoose.model<IProjectInitiative>(
  'ProjectInitiative',
  projectInitiativeSchema
);

