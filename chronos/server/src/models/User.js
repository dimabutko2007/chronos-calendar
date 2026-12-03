import mongoose from 'mongoose';
import { pickRandomAvatarColor } from '../utils/avatarPalette.js';

const userSchema = new mongoose.Schema(
  {
    login: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 32,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    emailVerified: { type: Boolean, default: false },
    pendingEmail: { type: String, lowercase: true, trim: true },
    pendingEmailHash: { type: String, select: false },
    pendingEmailExpires: { type: Date, select: false },
    emailVerificationHash: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    emailVerificationPurpose: { type: String, select: false },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    passwordResetHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    avatarColor: {
      type: String,
      required: true,
      default: pickRandomAvatarColor,
    },
    avatarVersion: { type: String, default: null },
    avatarData: { type: Buffer, select: false },
    region: {
      type: String,
      default: 'UA',
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 3,
    },
    timezone: {
      type: String,
      default: 'UTC',
      trim: true,
    },
    settings: {
      theme: {
        type: String,
        enum: ['light', 'dark'],
        default: 'light',
      },
      freezeTime: {
        type: Boolean,
        default: false,
      },
      eraIndex: {
        type: Number,
        min: 0,
        max: 9,
        default: null,
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.avatarData;
        delete ret.emailVerificationHash;
        delete ret.emailVerificationExpires;
        delete ret.emailVerificationPurpose;
        delete ret.pendingEmailHash;
        delete ret.pendingEmailExpires;
        delete ret.passwordResetHash;
        delete ret.passwordResetExpires;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const User = mongoose.model('User', userSchema);
export default User;
