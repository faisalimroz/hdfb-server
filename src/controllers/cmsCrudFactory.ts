import { NextFunction, Request, Response } from 'express';
import { Model, SortOrder } from 'mongoose';
import { AppError } from '../utils/AppError';
import { slugify } from '../utils/slugify';

export interface CrudHandlerOptions<T> {
  model: Model<T>;
  resourceName: string;
  slugSourceField?: string;
  defaultSort?: Record<string, SortOrder>;
  populate?: string;
  beforeCreate?: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
  beforeUpdate?: (
    body: Record<string, unknown>,
    existing: T
  ) => Promise<Record<string, unknown>>;
}

export function createCrudHandlers<T>(options: CrudHandlerOptions<T>) {
  const {
    model,
    resourceName,
    slugSourceField,
    defaultSort = { createdAt: -1 },
    populate,
    beforeCreate,
    beforeUpdate,
  } = options;

  const listAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
      const skip = (page - 1) * limit;

      let query = model.find().sort(defaultSort).skip(skip).limit(limit);
      if (populate) {
        query = query.populate(populate);
      }

      const [items, total] = await Promise.all([query.lean(), model.countDocuments()]);

      res.status(200).json({
        success: true,
        data: items,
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
  };

  const getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      let query = model.findById(req.params.id);
      if (populate) {
        query = query.populate(populate);
      }
      const item = await query.lean();
      if (!item) {
        throw new AppError(`${resourceName} not found`, 404);
      }
      res.status(200).json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  };

  const createItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      let payload = { ...(req.body as Record<string, unknown>) };

      if (slugSourceField && !payload.slug && typeof payload[slugSourceField] === 'string') {
        payload.slug = slugify(payload[slugSourceField] as string);
      }

      if (beforeCreate) {
        payload = await beforeCreate(payload);
      }

      const created = await model.create(payload);
      const result = populate
        ? await model.findById(created._id).populate(populate).lean()
        : created;

      res.status(201).json({
        success: true,
        message: `${resourceName} created successfully`,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  };

  const updateItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const existing = await model.findById(req.params.id);
      if (!existing) {
        throw new AppError(`${resourceName} not found`, 404);
      }

      let payload = { ...(req.body as Record<string, unknown>) };

      if (beforeUpdate) {
        payload = await beforeUpdate(payload, existing);
      }

      Object.assign(existing, payload);
      await existing.save();

      const result = populate
        ? await model.findById(existing._id).populate(populate).lean()
        : existing;

      res.status(200).json({
        success: true,
        message: `${resourceName} updated successfully`,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  };

  const deleteItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await model.findByIdAndDelete(req.params.id);
      if (!deleted) {
        throw new AppError(`${resourceName} not found`, 404);
      }
      res.status(200).json({
        success: true,
        message: `${resourceName} deleted successfully`,
      });
    } catch (err) {
      next(err);
    }
  };

  return { listAll, getById, createItem, updateItem, deleteItem };
}
