import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Career } from '../models/Career';
import { Category } from '../models/Category';
import { GalleryPhoto } from '../models/GalleryPhoto';
import { HeroSlide } from '../models/HeroSlide';
import { ImpactStat } from '../models/ImpactStat';
import { JobApplication } from '../models/JobApplication';
import { MoU } from '../models/MoU';
import { Partner } from '../models/Partner';
import { ProjectInitiative } from '../models/ProjectInitiative';
import { SiteSettings } from '../models/SiteSettings';
import { Story } from '../models/Story';
import { VolunteerApplication } from '../models/VolunteerApplication';
import { buildUploadedFileUrl } from '../services/uploadService';
import { AppError } from '../utils/AppError';
import { jobApplicationSchema } from '../validators/public.validators';

/**
 * Strips any internal/financial fields from a project document before returning publicly.
 * Collected/raised amounts must NEVER be exposed in public API responses.
 */
function sanitizePublicProject(project: Record<string, unknown>): Record<string, unknown> {
  const {
    collectedAmount: _c,
    raisedAmount: _r,
    totalRaised: _t,
    __v: _v,
    ...safeFields
  } = project;
  return safeFields;
}

export async function getHomePageData(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [
      heroSlides,
      impactStats,
      navbarCategories,
      donationCategories,
      ourInitiatives,
      latestStories,
      partners,
      settings,
    ] = await Promise.all([
      HeroSlide.find({ isActive: true }).sort({ order: 1 }).lean(),
      ImpactStat.find().sort({ order: 1 }).lean(),
      Category.find({ isActive: true, showInNavbar: true }).sort({ name_en: 1 }).lean(),
      Category.find({ isActive: true, showInDonation: true }).sort({ name_en: 1 }).lean(),
      ProjectInitiative.find({ isPublished: true, showInOurInitiative: true })
        .populate('category', 'name_en name_bn slug')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Story.find({ isPublished: true })
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(6)
        .lean(),
      Partner.find({ isActive: true }).sort({ order: 1 }).lean(),
      SiteSettings.findOne({ singletonKey: 'SITE_SETTINGS' }).lean(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        heroSlides,
        impactStats,
        navbarCategories,
        donationCategories,
        ourInitiatives: ourInitiatives.map((p) =>
          sanitizePublicProject(p as unknown as Record<string, unknown>)
        ),
        latestStories,
        partners,
        youtubeVideoUrl: settings?.youtubeVideoUrl ?? '',
        popup: settings?.popup?.isActive ? settings.popup : null,
        footer: settings?.footer ?? null,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicCategories(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = { isActive: true };
    if (req.query.navbar === 'true') filter.showInNavbar = true;
    if (req.query.donation === 'true') filter.showInDonation = true;

    const categories = await Category.find(filter).sort({ name_en: 1 }).lean();
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

export async function getPublicProjects(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = { isPublished: true };
    if (req.query.type === 'previous' || req.query.type === 'upcoming') {
      filter.type = req.query.type;
    }
    if (req.query.initiative === 'true') {
      filter.showInOurInitiative = true;
    }
    if (typeof req.query.category === 'string' && req.query.category.trim()) {
      const catParam = req.query.category.trim();
      if (mongoose.isValidObjectId(catParam)) {
        filter.category = catParam;
      } else {
        const cat = await Category.findOne({ slug: catParam.toLowerCase(), isActive: true }).lean();
        if (!cat) {
          res.status(200).json({ success: true, data: [] });
          return;
        }
        filter.category = cat._id;
      }
    }

    const projects = await ProjectInitiative.find(filter)
      .populate('category', 'name_en name_bn slug')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: projects.map((p) =>
        sanitizePublicProject(p as unknown as Record<string, unknown>)
      ),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicProjectBySlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const project = await ProjectInitiative.findOne({
      slug: String(req.params.slug).toLowerCase(),
      isPublished: true,
    })
      .populate('category', 'name_en name_bn slug')
      .lean();

    if (!project) {
      throw new AppError('Project or initiative not found', 404);
    }

    res.status(200).json({
      success: true,
      data: sanitizePublicProject(project as unknown as Record<string, unknown>),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicStories(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = { isPublished: true };
    if (
      typeof req.query.storyType === 'string' &&
      ['blog', 'milestone', 'media_news', 'award'].includes(req.query.storyType)
    ) {
      filter.storyType = req.query.storyType;
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const [stories, total] = await Promise.all([
      Story.find(filter)
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Story.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: stories,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicStoryBySlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const story = await Story.findOne({
      slug: String(req.params.slug).toLowerCase(),
      isPublished: true,
    }).lean();

    if (!story) {
      throw new AppError('Story not found', 404);
    }
    res.status(200).json({ success: true, data: story });
  } catch (err) {
    next(err);
  }
}

export async function getPublicHeroSlides(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const slides = await HeroSlide.find({ isActive: true }).sort({ order: 1 }).lean();
    res.status(200).json({ success: true, data: slides });
  } catch (err) {
    next(err);
  }
}

export async function getPublicImpactStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stats = await ImpactStat.find().sort({ order: 1 }).lean();
    res.status(200).json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
}

export async function getPublicPartners(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const partners = await Partner.find({ isActive: true }).sort({ order: 1 }).lean();
    res.status(200).json({ success: true, data: partners });
  } catch (err) {
    next(err);
  }
}

export async function getPublicMoUs(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const mous = await MoU.find().sort({ signedDate: -1 }).lean();
    res.status(200).json({ success: true, data: mous });
  } catch (err) {
    next(err);
  }
}

export async function getPublicGallery(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.categoryTag === 'string' && req.query.categoryTag.trim()) {
      filter.categoryTag = req.query.categoryTag.trim();
    }
    const photos = await GalleryPhoto.find(filter).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: photos });
  } catch (err) {
    next(err);
  }
}

export async function getPublicCareers(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const careers = await Career.find({ isActive: true }).sort({ deadline: 1 }).lean();
    res.status(200).json({ success: true, data: careers });
  } catch (err) {
    next(err);
  }
}

export async function getPublicCareerBySlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const career = await Career.findOne({
      slug: String(req.params.slug).toLowerCase(),
      isActive: true,
    }).lean();

    if (!career) {
      throw new AppError('Career posting not found', 404);
    }
    res.status(200).json({ success: true, data: career });
  } catch (err) {
    next(err);
  }
}

export async function getPublicSettings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await SiteSettings.findOne({ singletonKey: 'SITE_SETTINGS' }).lean();
    res.status(200).json({
      success: true,
      data: settings
        ? {
            youtubeVideoUrl: settings.youtubeVideoUrl,
            popup: settings.popup.isActive ? settings.popup : null,
            footer: settings.footer,
            legalPages: settings.legalPages,
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
}

export async function submitJobApplication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bodyWithCareer = {
      ...req.body,
      careerId: req.params.careerId || req.body.careerId,
    };

    const parsed = jobApplicationSchema.safeParse(bodyWithCareer);
    if (!parsed.success) {
      throw new AppError(
        'Validation failed',
        400,
        parsed.error.issues.map((i) => ({
          field: i.path.join('.') || 'body',
          message: i.message,
        }))
      );
    }

    const cvUrl = req.file
      ? buildUploadedFileUrl('cvs', req.file.filename)
      : parsed.data.cvUrl;

    if (!cvUrl) {
      throw new AppError('CV file or cvUrl is required', 400, [
        { field: 'cvUrl', message: 'Please upload a CV or provide a valid cvUrl' },
      ]);
    }

    const career = await Career.findById(parsed.data.careerId).lean();
    if (!career || !career.isActive) {
      throw new AppError('Career posting not found or is no longer active', 404);
    }
    if (new Date(career.deadline).getTime() < Date.now()) {
      throw new AppError('Application deadline for this position has passed', 400);
    }

    const application = await JobApplication.create({
      ...parsed.data,
      cvUrl,
    });

    res.status(201).json({
      success: true,
      message: 'Job application submitted successfully',
      data: {
        id: application._id,
        careerId: application.careerId,
        appliedAt: application.appliedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function submitVolunteerApplication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const volunteer = await VolunteerApplication.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Volunteer application submitted successfully',
      data: {
        id: volunteer._id,
        appliedAt: volunteer.appliedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}
