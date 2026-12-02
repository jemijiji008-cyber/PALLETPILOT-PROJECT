import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, default: 'Brand identity', trim: true },
  description: { type: String, default: '', maxlength: 500 },
  status: { type: String, enum: ['In progress', 'Review', 'Completed'], default: 'In progress' },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  dueDate: { type: Date, default: null },
  color: { type: String, default: '#d9e8c5' },
  accent: { type: String, default: '#6b8d52' }
}, { timestamps: true });

export default mongoose.model('Project', projectSchema);
