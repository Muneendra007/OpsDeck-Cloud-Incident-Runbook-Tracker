import mongoose from 'mongoose';
import { INCIDENT_SEVERITIES, RUNBOOK_CATEGORIES } from '../constants/domain.constants.js';

const runbookStepSchema = new mongoose.Schema(
  {
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: [true, 'Step title is required'],
      trim: true,
      maxlength: [140, 'Step title cannot exceed 140 characters'],
    },
    commandOrNote: {
      type: String,
      trim: true,
      maxlength: [600, 'Command or note cannot exceed 600 characters'],
      default: '',
    },
  },
  { _id: false }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Runbook title is required'],
      trim: true,
      minlength: [3, 'Runbook title must be at least 3 characters'],
      maxlength: [120, 'Runbook title cannot exceed 120 characters'],
    },
    category: {
      type: String,
      enum: RUNBOOK_CATEGORIES,
      default: 'other',
    },
    severityTag: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      default: 'P2',
    },
    summary: {
      type: String,
      required: [true, 'Runbook summary is required'],
      trim: true,
      maxlength: [500, 'Summary cannot exceed 500 characters'],
    },
    steps: {
      type: [runbookStepSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length >= 1 && value.length <= 20,
        message: 'Runbook must contain between 1 and 20 steps',
      },
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    lastVerifiedAt: {
      type: Date,
      default: Date.now,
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

runbookSchema.index({ category: 1, severityTag: 1 });
runbookSchema.index({ serviceId: 1 });

export const Runbook = mongoose.model('Runbook', runbookSchema);
