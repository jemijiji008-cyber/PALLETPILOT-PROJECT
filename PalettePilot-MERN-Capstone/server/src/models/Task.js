import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  dueDate: { type: Date, default: null },
  done: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model('Task', taskSchema);
