import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  recipientEmail: { type: String, required: true, lowercase: true, index: true },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  inviterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  inviterName: { type: String, required: true },
  kind: { type: String, enum: ['calendar', 'event'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  title: { type: String, required: true },
  role: { type: String, enum: ['viewer', 'editor'], default: 'viewer' },
  status: { type: String, enum: ['pending', 'processing', 'accepted', 'declined', 'expired'], default: 'pending' },
  read: { type: Boolean, default: false },
  tokenHash: { type: String, required: true, select: false },
}, { timestamps: true, toJSON: { transform(_doc, ret) { delete ret.tokenHash; delete ret.__v; return ret; } } });

export default mongoose.model('Notification', notificationSchema);
