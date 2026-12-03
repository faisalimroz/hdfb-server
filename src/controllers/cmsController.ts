import { NextFunction, Request, Response } from 'express';
import { Career } from '../models/Career';
import { Category } from '../models/Category';
import { GalleryPhoto } from '../models/GalleryPhoto';
import { HeroSlide } from '../models/HeroSlide';
import { ImpactStat } from '../models/ImpactStat';
import { MoU } from '../models/MoU';
import { Partner } from '../models/Partner';
import { ProjectInitiative } from '../models/ProjectInitiative';
import { SiteSettings } from '../models/SiteSettings';
import { Story } from '../models/Story';
import { buildUploadedFileUrl } from '../services/uploadService';
import { AppError } from '../utils/AppError';
import { createCrudHandlers } from './cmsCrudFactory';

export const categoryCrud = createCrudHandlers({
  model: Category,
  resourceName: 'Category',
  slugSourceField: 'name_en',
  defaultSort: { name_en: 1 },
});

export const projectCrud = createCrudHandlers({
  model: ProjectInitiative,
  resourceName: 'ProjectInitiative',
  slugSourceField: 'title_en',
  defaultSort: { createdAt: -1 },
  populate: 'category',
  beforeCreate: async (payload) => {
    const categoryExists = await Category.exists({ _id: payload.category });
    if (!categoryExists) {
      throw new AppError('Referenced category does not exist', 400, [
        { field: 'category', message: 'Invalid category ID' },
      ]);
    }
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.category) {
      const categoryExists = await Category.exists({ _id: payload.category });
      if (!categoryExists) {
        throw new AppError('Referenced category does not exist', 400, [
          { field: 'category', message: 'Invalid category ID' },
        ]);
      }
    }
    return payload;
  },
});

export const storyCrud = createCrudHandlers({
  model: Story,
  resourceName: 'Story',
  slugSourceField: 'title_en',
  defaultSort: { publishedAt: -1, createdAt: -1 },
  beforeCreate: async (payload) => {
    if (payload.isPublished && !payload.publishedAt) {
      payload.publishedAt = new Date();
    }
    return payload;
  },
  beforeUpdate: async (payload, existing) => {
    if (payload.isPublished && !existing.publishedAt && !payload.publishedAt) {
      payload.publishedAt = new Date();
    }
    return payload;
  },
});

export const heroSlideCrud = createCrudHandlers({
  model: HeroSlide,
  resourceName: 'HeroSlide',
  defaultSort: { order: 1, createdAt: -1 },
});

export const impactStatCrud = createCrudHandlers({
  model: ImpactStat,
  resourceName: 'ImpactStat',
  defaultSort: { order: 1, createdAt: -1 },
});

export const partnerCrud = createCrudHandlers({
  model: Partner,
  resourceName: 'Partner',
  defaultSort: { order: 1, createdAt: -1 },
  beforeUpdate: async (payload, existing) => {
    if (payload.isActive === false && existing.isActive) {
      const remainingActive = await Partner.countDocuments({
        _id: { $ne: existing._id },
        isActive: true,
      });
      if (remainingActive < 6) {
        throw new AppError('At least 6 partner images must be uploaded.', 400);
      }
    }
    return payload;
  },
});

export async function deletePartnerChecked(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const target = await Partner.findById(req.params.id).lean();
    if (!target) {
      throw new AppError('Partner not found', 404);
    }
    if (target.isActive) {
      const remainingActive = await Partner.countDocuments({
        _id: { $ne: target._id },
        isActive: true,
      });
      if (remainingActive < 6) {
        throw new AppError('At least 6 partner images must be uploaded.', 400);
      }
    }
    await Partner.findByIdAndDelete(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Partner deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function savePartnersBulk(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { partners } = req.body as {
      partners: Array<{ logoUrl: string; order: number; isActive: boolean }>;
    };

    const activeCount = partners.filter((p) => p.isActive !== false).length;
    if (activeCount < 6) {
      throw new AppError('At least 6 partner images must be uploaded.', 400, [
        { field: 'partners', message: 'At least 6 partner images must be uploaded.' },
      ]);
    }

    await Partner.deleteMany({});
    const inserted = await Partner.insertMany(
      partners.map((p, idx) => ({
        logoUrl: p.logoUrl,
        order: p.order ?? idx,
        isActive: p.isActive ?? true,
      }))
    );

    res.status(200).json({
      success: true,
      message: 'Partners updated successfully',
      data: inserted,
    });
  } catch (err) {
    next(err);
  }
}

export const mouCrud = createCrudHandlers({
  model: MoU,
  resourceName: 'MoU',
  defaultSort: { signedDate: -1 },
});

export const galleryCrud = createCrudHandlers({
  model: GalleryPhoto,
  resourceName: 'GalleryPhoto',
  defaultSort: { createdAt: -1 },
});

export const careerCrud = createCrudHandlers({
  model: Career,
  resourceName: 'Career',
  slugSourceField: 'title_en',
  defaultSort: { createdAt: -1 },
});

export async function getAdminSiteSettings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await SiteSettings.findOne({ singletonKey: 'SITE_SETTINGS' }).lean();
    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminSiteSettings(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const payload = req.body as Record<string, unknown>;

    const settings = await SiteSettings.findOne({ singletonKey: 'SITE_SETTINGS' });
    if (!settings) {
      throw new AppError('SiteSettings singleton has not been initialized', 404);
    }

    if (payload.youtubeVideoUrl !== undefined) {
      settings.youtubeVideoUrl = String(payload.youtubeVideoUrl);
    }
    if (payload.popup !== undefined) {
      settings.popup = payload.popup as typeof settings.popup;
    }
    if (payload.footer !== undefined) {
      settings.footer = payload.footer as typeof settings.footer;
    }
    if (payload.legalPages !== undefined) {
      settings.legalPages = payload.legalPages as typeof settings.legalPages;
    }

    await settings.save();

    res.status(200).json({
      success: true,
      message: 'Site settings updated successfully',
      data: settings,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleMediaUpload(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError('No media file uploaded', 400, [
        { field: 'file', message: 'A valid image or video file is required' },
      ]);
    }

    const url = buildUploadedFileUrl('media', req.file.filename);
    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        url,
        filename: req.file.filename,
        mimetype: req.file.mimetype,
        size: req.file.size,
      },
    });
  } catch (err) {
    next(err);
  }
}

