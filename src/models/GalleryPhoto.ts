import mongoose, { Document, Schema } from 'mongoose';

export interface IGalleryPhoto extends Document {
  caption_en: string;
  caption_bn: string;
  imageUrl: string;
  categoryTag: string;
  categoryTag_bn?: string;
  createdAt: Date;
}

const galleryPhotoSchema = new Schema<IGalleryPhoto>(
  {
    caption_en: { type: String, required: true, trim: true },
    caption_bn: { type: String, required: true, trim: true },
    imageUrl: { type: String, required: true, trim: true },
    categoryTag: { type: String, required: true, trim: true },
    categoryTag_bn: { type: String, trim: true, default: '' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

galleryPhotoSchema.index({ categoryTag: 1, createdAt: -1 });

export const GalleryPhoto = mongoose.model<IGalleryPhoto>('GalleryPhoto', galleryPhotoSchema);
