import express from 'express';
import mongoose from 'mongoose';
import Appointment from '../models/AppointmentSchema.js';
import Doctor from '../models/DoctorSchema.js';
import auth from '../auth/Middleware.js';
import { clinicDay, slotsForDay } from '../services/slots.js';

const router = express.Router();
router.use(auth());

router.post('/createAppointment', async (req, res, next) => {
  const { doctor, date, reason } = req.body || {};
  if (typeof doctor !== 'string' || !mongoose.isObjectIdOrHexString(doctor) ||
      typeof date !== 'string' || typeof reason !== 'string' || !reason.trim() || reason.trim().length > 180) {
    return res.status(400).json({ message: 'Choose a doctor and time, and enter a short reason (up to 180 characters).' });
  }
  const instant = new Date(date);
  const now = new Date();
  const valid = Number.isFinite(instant.getTime()) &&
    slotsForDay(clinicDay(instant), now)?.some(slot => slot.getTime() === instant.getTime());
  if (!valid) return res.status(400).json({ message: 'Choose an available time within the next 30 days.' });
  if (!await Doctor.exists({ _id: doctor })) return res.status(404).json({ message: 'Doctor not found.' });
  try {
    const appointment = await Appointment.create({ user: req.user.id, doctor, date: instant, reason: reason.trim() });
    return res.status(201).json(appointment);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That time was just booked. Choose another.' });
    return next(error);
  }
});

router.get('/myAppointments', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const appointments = await Appointment.find({ user: req.user.id }).populate('doctor', 'name specialty').sort('date');
  return res.json(appointments);
});

router.post('/deleteAppointment/:id', async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.status(404).json({ message: 'Appointment not found.' });
  const appointment = await Appointment.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found.' });
  return res.json({ message: 'Appointment deleted successfully.' });
});

export default router;
