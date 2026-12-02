import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IJobApplication extends Document {
  careerId: Types.ObjectId;
  name: string;
  email: string;
  mobile: string;
  dob: Date;
  nid: string;
  currentAddress: string;
  permanentAddress: string;
  institutionType: string;
  institutionName: string;
  department: string;
  bachelorCgpa?: string;
  mastersCgpa?: string;
  facebookUrl?: string;
  cvUrl: string;
  appliedAt: Date;
}

const jobApplicationSchema = new Schema<IJobApplication>(
  {
    careerId: { type: Schema.Types.ObjectId, ref: 'Career', required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    nid: { type: String, required: true, trim: true },
    currentAddress: { type: String, required: true, trim: true },
    permanentAddress: { type: String, required: true, trim: true },
    institutionType: { type: String, required: true, trim: true },
    institutionName: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    bachelorCgpa: { type: String, trim: true, default: '' },
    mastersCgpa: { type: String, trim: true, default: '' },
    facebookUrl: { type: String, trim: true, default: '' },
    cvUrl: { type: String, required: true, trim: true },
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

jobApplicationSchema.index({ careerId: 1, appliedAt: -1 });

export const JobApplication = mongoose.model<IJobApplication>(
  'JobApplication',
  jobApplicationSchema
);

