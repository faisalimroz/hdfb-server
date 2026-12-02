import mongoose, { Document, Schema } from 'mongoose';

export type StoryType = 'blog' | 'milestone' | 'media_news' | 'award';

export interface IStory extends Document {
  title_en: string;
  title_bn: string;
  slug: string;
  summary_en: string;
  summary_bn: string;
  content_en: string;
  content_bn: string;
  storyType: StoryType;
  coverImage: string;
  publishedAt: Date | null;
  isPublished: boolean;
}

const storySchema = new Schema<IStory>(
  {
    title_en: { type: String, required: true, trim: true },
    title_bn: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary_en: { type: String, required: true, trim: true },
    summary_bn: { type: String, required: true, trim: true },
    content_en: { type: String, required: true, trim: true },
    content_bn: { type: String, required: true, trim: true },
    storyType: {
      type: String,
      enum: ['blog', 'milestone', 'media_news', 'award'],
      required: true,
    },
    coverImage: { type: String, required: true, trim: true },
    publishedAt: { type: Date, default: null },
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);

storySchema.index({ isPublished: 1, storyType: 1, publishedAt: -1 });

export const Story = mongoose.model<IStory>('Story', storySchema);

