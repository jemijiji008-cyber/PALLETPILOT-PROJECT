import { Router } from 'express';
import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import protect from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(protect);

router.get('/', asyncHandler(async (req, res) => {
  res.json(await Project.find({ user: req.userId }).sort({ createdAt: -1 }));
}));
router.post('/', asyncHandler(async (req, res) => {
  const { title, type, description, status, progress, dueDate } = req.body;
  if (!title?.trim()) return res.status(400).json({ message: 'Project title is required.' });
  const project = await Project.create({ user: req.userId, title, type, description, status, progress, dueDate: dueDate || null });
  res.status(201).json(project);
}));
router.put('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid project id.' });
  const allowed = ['title', 'type', 'description', 'status', 'progress', 'dueDate'];
  const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  const project = await Project.findOneAndUpdate({ _id: req.params.id, user: req.userId }, update, { new: true, runValidators: true });
  if (!project) return res.status(404).json({ message: 'Project not found.' });
  res.json(project);
}));
router.delete('/:id', asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!project) return res.status(404).json({ message: 'Project not found.' });
  await Task.deleteMany({ project: project._id, user: req.userId });
  res.json({ message: 'Project and its tasks deleted.' });
}));
export default router;
