import mongoose, { Document, Schema } from 'mongoose';

export interface IVolunteerApplication extends Document {
  name: string;
  fatherName: string;
  mobile: string;
  email: string;
  address: string;
  skillsOrInterest: string;
  appliedAt: Date;
}

const volunteerApplicationSchema = new Schema<IVolunteerApplication>(
  {
    name: { type: String, required: true, trim: true },
    fatherName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    address: { type: String, required: true, trim: true },
    skillsOrInterest: { type: String, required: true, trim: true },
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

volunteerApplicationSchema.index({ appliedAt: -1 });

export const VolunteerApplication = mongoose.model<IVolunteerApplication>(
  'VolunteerApplication',
  volunteerApplicationSchema
);

