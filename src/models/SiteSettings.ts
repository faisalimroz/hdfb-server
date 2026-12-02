import mongoose, { Document, Schema } from 'mongoose';

export interface ISocialLink {
  platform: string;
  url: string;
  icon: string;
}

export interface ISiteSettings extends Document {
  singletonKey: string;
  youtubeVideoUrl: string;
  popup: {
    isActive: boolean;
    title_en: string;
    title_bn: string;
    description_en: string;
    description_bn: string;
    imageUrl: string;
    ctaText_en: string;
    ctaText_bn: string;
    ctaLink: string;
  };
  footer: {
    about_en: string;
    about_bn: string;
    address_en: string;
    address_bn: string;
    email: string;
    phone: string;
    copyright_en: string;
    copyright_bn: string;
    socialLinks: ISocialLink[];
  };
  legalPages: {
    privacyPolicy_en: string;
    privacyPolicy_bn: string;
    termsConditions_en: string;
    termsConditions_bn: string;
  };
}

const socialLinkSchema = new Schema<ISocialLink>(
  {
    platform: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    icon: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    singletonKey: { type: String, default: 'SITE_SETTINGS', unique: true },
    youtubeVideoUrl: { type: String, default: '', trim: true },
    popup: {
      isActive: { type: Boolean, default: false },
      title_en: { type: String, required: true, trim: true },
      title_bn: { type: String, required: true, trim: true },
      description_en: { type: String, required: true, trim: true },
      description_bn: { type: String, required: true, trim: true },
      imageUrl: { type: String, default: '', trim: true },
      ctaText_en: { type: String, required: true, trim: true },
      ctaText_bn: { type: String, required: true, trim: true },
      ctaLink: { type: String, default: '', trim: true },
    },
    footer: {
      about_en: { type: String, required: true, trim: true },
      about_bn: { type: String, required: true, trim: true },
      address_en: { type: String, required: true, trim: true },
      address_bn: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      copyright_en: { type: String, required: true, trim: true },
      copyright_bn: { type: String, required: true, trim: true },
      socialLinks: { type: [socialLinkSchema], default: [] },
    },
    legalPages: {
      privacyPolicy_en: { type: String, required: true, trim: true },
      privacyPolicy_bn: { type: String, required: true, trim: true },
      termsConditions_en: { type: String, required: true, trim: true },
      termsConditions_bn: { type: String, required: true, trim: true },
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model<ISiteSettings>('SiteSettings', siteSettingsSchema);

