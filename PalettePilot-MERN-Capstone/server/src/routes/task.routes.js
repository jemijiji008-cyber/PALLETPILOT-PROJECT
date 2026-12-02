import { Router } from 'express';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import protect from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(protect);
router.get('/', asyncHandler(async (req, res) => {
  const tasks = await Task.find({ user: req.userId }).populate('project', 'title').sort({ createdAt: -1 });
  res.json(tasks);
}));
router.post('/', asyncHandler(async (req, res) => {
  const { title, project, dueDate } = req.body;
  if (!title?.trim()) return res.status(400).json({ message: 'Task title is required.' });
  if (project && !await Project.exists({ _id: project, user: req.userId })) return res.status(400).json({ message: 'Selected project does not exist.' });
  const task = await Task.create({ user: req.userId, title, project: project || null, dueDate: dueDate || null });
  res.status(201).json(await task.populate('project', 'title'));
}));
router.put('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
  const allowed = ['title', 'done', 'dueDate', 'project'];
  const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if (update.project && !await Project.exists({ _id: update.project, user: req.userId })) return res.status(400).json({ message: 'Selected project does not exist.' });
  const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.userId }, update, { new: true, runValidators: true }).populate('project', 'title');
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  res.json(task);
}));
router.delete('/:id', asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  res.json({ message: 'Task deleted.' });
}));
export default router;
