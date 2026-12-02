import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Career } from '../models/Career';
import { Donation } from '../models/Donation';
import { JobApplication } from '../models/JobApplication';
import { ProjectInitiative } from '../models/ProjectInitiative';
import { Story } from '../models/Story';
import { VolunteerApplication } from '../models/VolunteerApplication';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Admin Main Dashboard Stats:
 * Returns aggregated total completed donations, category-wise donation totals,
 * and resource counts. Explicitly NEVER returns individual donor names.
 */
export async function getAdminDashboardStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [
      overallAggregation,
      categoryWiseAggregation,
      totalProjects,
      publishedProjects,
      totalStories,
      activeCareers,
      totalJobApplications,
      totalVolunteerApplications,
    ] = await Promise.all([
      Donation.aggregate<{ _id: null; totalAmount: number; totalCompletedCount: number }>([
        { $match: { status: 'COMPLETED' } },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
            totalCompletedCount: { $sum: 1 },
          },
        },
      ]),
      Donation.aggregate<{
        categoryId: mongoose.Types.ObjectId;
        name_en: string;
        name_bn: string;
        slug: string;
        totalAmount: number;
        donationCount: number;
      }>([
        { $match: { status: 'COMPLETED' } },
        {
          $group: {
            _id: '$category',
            totalAmount: { $sum: '$amount' },
            donationCount: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'categories',
            localField: '_id',
            foreignField: '_id',
            as: 'categoryInfo',
          },
        },
        { $unwind: { path: '$categoryInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            categoryId: '$_id',
            name_en: { $ifNull: ['$categoryInfo.name_en', 'Unknown Category'] },
            name_bn: { $ifNull: ['$categoryInfo.name_bn', 'অজানা বিভাগ'] },
            slug: { $ifNull: ['$categoryInfo.slug', ''] },
            totalAmount: 1,
            donationCount: 1,
          },
        },
        { $sort: { totalAmount: -1 } },
      ]),
      ProjectInitiative.countDocuments(),
      ProjectInitiative.countDocuments({ isPublished: true }),
      Story.countDocuments(),
      Career.countDocuments({ isActive: true }),
      JobApplication.countDocuments(),
      VolunteerApplication.countDocuments(),
    ]);

    const summary = overallAggregation[0] ?? {
      totalAmount: 0,
      totalCompletedCount: 0,
    };

    res.status(200).json({
      success: true,
      data: {
        donations: {
          totalAmountBdt: summary.totalAmount,
          totalCompletedCount: summary.totalCompletedCount,
          categoryWiseTotals: categoryWiseAggregation,
        },
        counts: {
          projects: { total: totalProjects, published: publishedProjects },
          stories: totalStories,
          activeCareers,
          jobApplications: totalJobApplications,
          volunteerApplications: totalVolunteerApplications,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminDonors(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {
      status:
        typeof req.query.status === 'string' && req.query.status
          ? req.query.status
          : 'COMPLETED',
    };

    if (typeof req.query.category === 'string' && mongoose.isValidObjectId(req.query.category)) {
      filter.category = new mongoose.Types.ObjectId(req.query.category);
    }

    if (typeof req.query.paymentMethod === 'string' && req.query.paymentMethod) {
      filter.paymentMethod = req.query.paymentMethod;
    }

    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [
        { donorName: regex },
        { mobile: regex },
        { transactionId: regex },
      ];
    }

    const [donors, total] = await Promise.all([
      Donation.find(filter)
        .populate('category', 'name_en name_bn slug')
        .populate('projectId', 'title_en title_bn slug')
        .sort({ paidAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Donation.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: donors,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminJobApplications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    if (typeof req.query.careerId === 'string' && mongoose.isValidObjectId(req.query.careerId)) {
      filter.careerId = req.query.careerId;
    }

    const [items, total] = await Promise.all([
      JobApplication.find(filter)
        .populate('careerId', 'title_en title_bn slug')
        .sort({ appliedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      JobApplication.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminVolunteerApplications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      VolunteerApplication.find().sort({ appliedAt: -1 }).skip(skip).limit(limit).lean(),
      VolunteerApplication.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      data: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

