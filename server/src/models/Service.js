import mongoose from 'mongoose';
import {
  SERVICE_ENVIRONMENTS,
  SERVICE_HEALTH_STATUSES,
} from '../constants/domain.constants.js';

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name cannot exceed 80 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    environment: {
      type: String,
      enum: SERVICE_ENVIRONMENTS,
      default: 'production',
    },
    ownerTeam: {
      type: String,
      required: [true, 'Owner team is required'],
      trim: true,
      maxlength: [60, 'Owner team cannot exceed 60 characters'],
    },
    healthStatus: {
      type: String,
      enum: SERVICE_HEALTH_STATUSES,
      default: 'operational',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [400, 'Description cannot exceed 400 characters'],
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

serviceSchema.index({ environment: 1, healthStatus: 1 });
serviceSchema.index({ name: 1 });
serviceSchema.index({ ownerTeam: 1 });

export const Service = mongoose.model('Service', serviceSchema);
