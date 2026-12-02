import mongoose from 'mongoose';

const paletteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, default: '', maxlength: 180 },
  colors: { type: [String], validate: v => v.length >= 2 && v.length <= 8, required: true }
}, { timestamps: true });

export default mongoose.model('Palette', paletteSchema);
