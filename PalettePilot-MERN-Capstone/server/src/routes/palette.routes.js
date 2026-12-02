import { Router } from 'express';
import mongoose from 'mongoose';
import Palette from '../models/Palette.js';
import protect from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(protect);
router.get('/', asyncHandler(async (req, res) => res.json(await Palette.find({ user: req.userId }).sort({ createdAt: -1 }))));
router.post('/', asyncHandler(async (req, res) => {
  const { name, description, colors } = req.body;
  if (!name?.trim() || !Array.isArray(colors) || colors.length < 2 || colors.length > 8 || !colors.every(c => /^#[0-9a-fA-F]{6}$/.test(c))) {
    return res.status(400).json({ message: 'Enter a name and 2–8 valid hex colors.' });
  }
  res.status(201).json(await Palette.create({ user: req.userId, name, description, colors }));
}));
router.delete('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid palette id.' });
  const palette = await Palette.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!palette) return res.status(404).json({ message: 'Palette not found.' });
  res.json({ message: 'Palette deleted.' });
}));
export default router;
