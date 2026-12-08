import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
    },
  },
  { _id: false }
);

const subtaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['arrangement', 'reminder', 'task'],
      default: 'arrangement',
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    endDate: {
      type: Date,
      required: true,
      index: true,
    },
    color: {
      type: String,
      default: null,
    },
    calendarId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Calendar',
      required: true,
      index: true,
    },
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    participants: {
      type: [participantSchema],
      default: [],
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    taskStatus: {
      type: String,
      enum: ['todo', 'in_progress', 'done'],
      default: 'todo',
    },
    subtasks: {
      type: [subtaskSchema],
      default: [],
    },
    recurrence: {
      type: String,
      enum: ['none', 'daily', 'weekly', 'monthly'],
      default: 'none',
    },
    recurrenceUntil: {
      type: Date,
      default: null,
    },
    shareToken: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },
    reminderMinutesBefore: {
      type: Number,
      default: 15,
      min: 0,
      max: 10080,
    },
    remindedAt: {
      type: Date,
      default: null,
    },
    memberColors: {
      type: Map,
      of: String,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        if (ret.memberColors instanceof Map) {
          ret.memberColors = Object.fromEntries(ret.memberColors);
        }
        return ret;
      },
    },
  }
);

eventSchema.index({ calendarId: 1, startDate: 1, endDate: 1 });
eventSchema.index({ 'participants.userId': 1 });
eventSchema.index({ 'participants.email': 1 });

const Event = mongoose.model('Event', eventSchema);
export default Event;
