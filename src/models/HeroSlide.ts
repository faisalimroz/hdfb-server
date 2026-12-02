import mongoose, { Document, Schema } from 'mongoose';

export type HeroMediaType = 'image' | 'video';

export interface IHeroSlide extends Document {
  title_en: string;
  title_bn: string;
  subtitle_en: string;
  subtitle_bn: string;
  mediaType: HeroMediaType;
  mediaUrl: string;
  order: number;
  isActive: boolean;
}

const heroSlideSchema = new Schema<IHeroSlide>(
  {
    title_en: { type: String, required: true, trim: true },
    title_bn: { type: String, required: true, trim: true },
    subtitle_en: { type: String, required: true, trim: true },
    subtitle_bn: { type: String, required: true, trim: true },
    mediaType: { type: String, enum: ['image', 'video'], required: true },
    mediaUrl: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

heroSlideSchema.index({ isActive: 1, order: 1 });

export const HeroSlide = mongoose.model<IHeroSlide>('HeroSlide', heroSlideSchema);

