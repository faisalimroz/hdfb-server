import { z } from 'zod';
import { nonBlank } from './cms.validators';

const objectIdString = (label: string) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, `${label} must be a valid ObjectId`);

export const jobApplicationSchema = z.object({
  careerId: objectIdString('careerId'),
  name: nonBlank('name'),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  mobile: nonBlank('mobile'),
  dob: z.coerce.date(),
  nid: nonBlank('nid'),
  currentAddress: nonBlank('currentAddress'),
  permanentAddress: nonBlank('permanentAddress'),
  institutionType: nonBlank('institutionType'),
  institutionName: nonBlank('institutionName'),
  department: nonBlank('department'),
  bachelorCgpa: z.string().trim().optional().default(''),
  mastersCgpa: z.string().trim().optional().default(''),
  facebookUrl: z.string().trim().optional().default(''),
  cvUrl: z.string().trim().optional(), // Can come from uploaded file or URL
});

export const volunteerApplicationSchema = z.object({
  name: nonBlank('name'),
  fatherName: nonBlank('fatherName'),
  mobile: nonBlank('mobile'),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  address: nonBlank('address'),
  skillsOrInterest: nonBlank('skillsOrInterest'),
});

export const donationInitSchema = z.object({
  donorName: nonBlank('donorName'),
  mobile: z
    .string({ required_error: 'mobile is required' })
    .trim()
    .min(6, 'Valid mobile number is required'),
  isAnonymous: z.boolean().default(false),
  category: objectIdString('category'),
  projectId: objectIdString('projectId').optional(),
  amount: z.coerce
    .number({ required_error: 'amount is required' })
    .positive('Donation amount must be greater than 0')
    .max(10_000_000, 'Donation amount exceeds single-transaction limit'),
  paymentMethod: z.enum(['bkash', 'nagad', 'bangla_qr', 'sslcommerz']),
});

export const adminDonorsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  paymentMethod: z.enum(['bkash', 'nagad', 'bangla_qr', 'sslcommerz']).optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED']).default('COMPLETED'),
});

