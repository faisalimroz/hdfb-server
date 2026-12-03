import { z } from 'zod';

/**
 * Requires a non-empty string after trimming whitespace.
 * Rejects empty strings, spaces, tabs, newlines, null, or undefined.
 */
export function nonBlank(fieldLabel: string) {
  return z
    .string({
      required_error: `${fieldLabel} is required`,
      invalid_type_error: `${fieldLabel} must be a string`,
    })
    .trim()
    .min(1, `${fieldLabel} cannot be empty or whitespace`);
}

export function nonBlankArray(fieldLabel: string, minItems = 1) {
  return z
    .array(nonBlank(`${fieldLabel} item`), {
      required_error: `${fieldLabel} is required`,
      invalid_type_error: `${fieldLabel} must be an array of strings`,
    })
    .min(minItems, `${fieldLabel} must contain at least ${minItems} non-empty item(s)`);
}

const objectIdString = (label: string) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, `${label} must be a valid ObjectId`);

/**
 * Ensures that in partial (PATCH) updates, if one language of a bilingual pair
 * (e.g. `title_en`) is supplied, its counterpart (`title_bn`) is also supplied.
 */
function withPairedBilingualPatchCheck<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  pairs: Array<[keyof T & string, keyof T & string]>
) {
  return schema.superRefine((data, ctx) => {
    const record = data as Record<string, unknown>;
    for (const [enKey, bnKey] of pairs) {
      const hasEn = record[enKey] !== undefined;
      const hasBn = record[bnKey] !== undefined;
      if (hasEn && !hasBn) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [bnKey],
          message: `${bnKey} is required when ${enKey} is provided`,
        });
      }
      if (hasBn && !hasEn) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [enKey],
          message: `${enKey} is required when ${bnKey} is provided`,
        });
      }
    }
  });
}

// 1. Admin Auth & Management
export const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const createAdminSchema = z.object({
  name: nonBlank('name'),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.literal('superadmin').default('superadmin'),
});

export const changeOwnPasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const updateAdminPasswordSchema = z.object({
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

// 2. Category
export const categoryCreateSchema = z.object({
  name_en: nonBlank('name_en'),
  name_bn: nonBlank('name_bn'),
  slug: nonBlank('slug').optional(),
  description_en: nonBlank('description_en'),
  description_bn: nonBlank('description_bn'),
  showInNavbar: z.boolean().default(true),
  showInDonation: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export const categoryPatchSchema = withPairedBilingualPatchCheck(
  categoryCreateSchema.partial(),
  [
    ['name_en', 'name_bn'],
    ['description_en', 'description_bn'],
  ]
);

// 3. ProjectInitiative
const expenseCategoryItemSchema = z.object({
  label_en: nonBlank('expenseCategories.label_en'),
  label_bn: nonBlank('expenseCategories.label_bn'),
});

export const projectCreateSchema = z.object({
  title_en: nonBlank('title_en'),
  title_bn: nonBlank('title_bn'),
  slug: nonBlank('slug').optional(),
  summary_en: nonBlank('summary_en'),
  summary_bn: nonBlank('summary_bn'),
  content_en: nonBlank('content_en'),
  content_bn: nonBlank('content_bn'),
  category: objectIdString('category'),
  type: z.enum(['previous', 'upcoming']),
  showInOurInitiative: z.boolean().default(false),
  coverImage: nonBlank('coverImage'),
  expenseCategories: z.array(expenseCategoryItemSchema).default([]),
  isPublished: z.boolean().default(false),
});

export const projectPatchSchema = withPairedBilingualPatchCheck(
  projectCreateSchema.partial(),
  [
    ['title_en', 'title_bn'],
    ['summary_en', 'summary_bn'],
    ['content_en', 'content_bn'],
  ]
);

// 4. Story
export const storyCreateSchema = z.object({
  title_en: nonBlank('title_en'),
  title_bn: nonBlank('title_bn'),
  slug: nonBlank('slug').optional(),
  summary_en: nonBlank('summary_en'),
  summary_bn: nonBlank('summary_bn'),
  content_en: nonBlank('content_en'),
  content_bn: nonBlank('content_bn'),
  storyType: z.enum(['blog', 'milestone', 'media_news', 'award']),
  coverImage: nonBlank('coverImage'),
  publishedAt: z.coerce.date().nullable().optional(),
  isPublished: z.boolean().default(false),
});

export const storyPatchSchema = withPairedBilingualPatchCheck(storyCreateSchema.partial(), [
  ['title_en', 'title_bn'],
  ['summary_en', 'summary_bn'],
  ['content_en', 'content_bn'],
]);

// 5. HeroSlide
export const heroSlideCreateSchema = z.object({
  title_en: nonBlank('title_en'),
  title_bn: nonBlank('title_bn'),
  subtitle_en: nonBlank('subtitle_en'),
  subtitle_bn: nonBlank('subtitle_bn'),
  mediaType: z.enum(['image', 'video']),
  mediaUrl: nonBlank('mediaUrl'),
  order: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const heroSlidePatchSchema = withPairedBilingualPatchCheck(
  heroSlideCreateSchema.partial(),
  [
    ['title_en', 'title_bn'],
    ['subtitle_en', 'subtitle_bn'],
  ]
);

// 6. ImpactStat
export const impactStatCreateSchema = z.object({
  label_en: nonBlank('label_en'),
  label_bn: nonBlank('label_bn'),
  value: nonBlank('value'),
  icon: nonBlank('icon'),
  order: z.coerce.number().int().default(0),
});

export const impactStatPatchSchema = withPairedBilingualPatchCheck(
  impactStatCreateSchema.partial(),
  [['label_en', 'label_bn']]
);

// 7. Partner (Image-only, minimum 6 active partner images)
export const partnerCreateSchema = z.object({
  logoUrl: nonBlank('logoUrl'),
  order: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const partnerPatchSchema = partnerCreateSchema.partial();

export const partnersBulkSaveSchema = z
  .object({
    partners: z.array(partnerCreateSchema),
  })
  .superRefine((data, ctx) => {
    const activeCount = data.partners.filter((p) => p.isActive !== false).length;
    if (activeCount < 6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['partners'],
        message: 'At least 6 partner images must be uploaded.',
      });
    }
  });

// 8. MoU
export const mouCreateSchema = z.object({
  title_en: nonBlank('title_en'),
  title_bn: nonBlank('title_bn'),
  partnerName_en: nonBlank('partnerName_en'),
  partnerName_bn: nonBlank('partnerName_bn'),
  description_en: nonBlank('description_en'),
  description_bn: nonBlank('description_bn'),
  imageUrl: nonBlank('imageUrl'),
  signedDate: z.coerce.date(),
});

export const mouPatchSchema = withPairedBilingualPatchCheck(mouCreateSchema.partial(), [
  ['title_en', 'title_bn'],
  ['partnerName_en', 'partnerName_bn'],
  ['description_en', 'description_bn'],
]);

// 9. GalleryPhoto
export const galleryCreateSchema = z.object({
  caption_en: nonBlank('caption_en'),
  caption_bn: nonBlank('caption_bn'),
  imageUrl: nonBlank('imageUrl'),
  categoryTag: nonBlank('categoryTag'),
  categoryTag_bn: nonBlank('categoryTag_bn'),
});

export const galleryPatchSchema = withPairedBilingualPatchCheck(
  galleryCreateSchema.partial(),
  [
    ['caption_en', 'caption_bn'],
    ['categoryTag', 'categoryTag_bn'],
  ]
);

// 10. Career
export const careerCreateSchema = z.object({
  title_en: nonBlank('title_en'),
  title_bn: nonBlank('title_bn'),
  slug: nonBlank('slug').optional(),
  summary_en: nonBlank('summary_en'),
  summary_bn: nonBlank('summary_bn'),
  description_en: nonBlank('description_en'),
  description_bn: nonBlank('description_bn'),
  location_en: nonBlank('location_en'),
  location_bn: nonBlank('location_bn'),
  experience_en: nonBlank('experience_en'),
  experience_bn: nonBlank('experience_bn'),
  salary_en: nonBlank('salary_en'),
  salary_bn: nonBlank('salary_bn'),
  deadline: z.coerce.date(),
  responsibilities_en: nonBlankArray('responsibilities_en', 1),
  responsibilities_bn: nonBlankArray('responsibilities_bn', 1),
  notes_en: z.array(nonBlank('notes_en item')).default([]),
  notes_bn: z.array(nonBlank('notes_bn item')).default([]),
  isActive: z.boolean().default(true),
});

export const careerPatchSchema = withPairedBilingualPatchCheck(careerCreateSchema.partial(), [
  ['title_en', 'title_bn'],
  ['summary_en', 'summary_bn'],
  ['description_en', 'description_bn'],
  ['location_en', 'location_bn'],
  ['experience_en', 'experience_bn'],
  ['salary_en', 'salary_bn'],
  ['responsibilities_en', 'responsibilities_bn'],
  ['notes_en', 'notes_bn'],
]);

// 11. SiteSettings (Popup, Footer, LegalPages, YouTube video)
const socialLinkSchema = z.object({
  platform: nonBlank('socialLinks.platform'),
  url: nonBlank('socialLinks.url'),
  icon: nonBlank('socialLinks.icon'),
});

export const siteSettingsPopupSchema = z.object({
  isActive: z.boolean(),
  title_en: nonBlank('popup.title_en'),
  title_bn: nonBlank('popup.title_bn'),
  description_en: nonBlank('popup.description_en'),
  description_bn: nonBlank('popup.description_bn'),
  imageUrl: z.string().trim().optional().default(''),
  ctaText_en: nonBlank('popup.ctaText_en'),
  ctaText_bn: nonBlank('popup.ctaText_bn'),
  ctaLink: z.string().trim().optional().default(''),
});

export const siteSettingsFooterSchema = z.object({
  about_en: nonBlank('footer.about_en'),
  about_bn: nonBlank('footer.about_bn'),
  address_en: nonBlank('footer.address_en'),
  address_bn: nonBlank('footer.address_bn'),
  email: z.string().trim().email('Valid footer.email is required'),
  phone: nonBlank('footer.phone'),
  copyright_en: nonBlank('footer.copyright_en'),
  copyright_bn: nonBlank('footer.copyright_bn'),
  socialLinks: z.array(socialLinkSchema).default([]),
});

export const siteSettingsLegalSchema = z.object({
  privacyPolicy_en: nonBlank('legalPages.privacyPolicy_en'),
  privacyPolicy_bn: nonBlank('legalPages.privacyPolicy_bn'),
  termsConditions_en: nonBlank('legalPages.termsConditions_en'),
  termsConditions_bn: nonBlank('legalPages.termsConditions_bn'),
});

export const siteSettingsUpdateSchema = z
  .object({
    youtubeVideoUrl: z.string().trim().optional(),
    popup: siteSettingsPopupSchema.optional(),
    footer: siteSettingsFooterSchema.optional(),
    legalPages: siteSettingsLegalSchema.optional(),
  })
  .refine(
    (val) =>
      val.youtubeVideoUrl !== undefined ||
      val.popup !== undefined ||
      val.footer !== undefined ||
      val.legalPages !== undefined,
    { message: 'At least one settings section must be provided' }
  );

