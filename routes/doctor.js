import express from "express";
import Doctor from "../models/DoctorSchema.js";
import multer from "multer";
import mongoose from 'mongoose';
import Appointment from '../models/AppointmentSchema.js';
import auth from '../auth/Middleware.js';
import { CLINIC_TIME_ZONE, slotsForDay } from '../services/slots.js';
const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./uploads");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.filename + "-" + uniqueSuffix);
  },
});
const upload = multer({ storage: storage });

router.post("/addDoctors", auth("admin"), upload.single("image"), async (req, res) => {
  try {
    const { name, specialty, description, experienceYears } = req.body;

    const image = req.file ? req.file.fieldname : null;
    if (!name || !specialty || !description || !experienceYears || !image)
      return res.status(400).json({ message: "all Field are required" });
    const newDoctor = new Doctor({
      name,
      specialty,
      description,
      experienceYears,
      Image: req.file?.filename,
    });

    const savedDoctors = await newDoctor.save();
    res.status(201).json(savedDoctors);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error });
  }
});

router.get("/allDoctors", async (req, res) => {
  const doctors = await Doctor.find();
  res.json(doctors);
});

router.get('/:id/slots', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!mongoose.isObjectIdOrHexString(req.params.id) || !await Doctor.exists({ _id: req.params.id })) {
    return res.status(404).json({ message: 'Doctor not found.' });
  }
  const slots = slotsForDay(req.query.day);
  if (slots === null) return res.status(400).json({ message: 'Choose a valid date within the next 30 days.' });
  const booked = await Appointment.find({ doctor: req.params.id, date: { $in: slots } }).select('date').lean();
  const taken = new Set(booked.map(entry => entry.date.getTime()));
  return res.json({ timeZone: CLINIC_TIME_ZONE, slots: slots.filter(slot => !taken.has(slot.getTime())) });
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.status(404).json({ message: 'Doctor not found.' });
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Doctor not found" });
  res.json(doctor);
});

export default router;
