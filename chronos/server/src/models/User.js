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
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    avatarColor: {
      type: String,
      required: true,
      default: pickRandomAvatarColor,
    },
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
        delete ret.__v;
        return ret;
      },
    },
  }
);

const User = mongoose.model('User', userSchema);
export default User;
