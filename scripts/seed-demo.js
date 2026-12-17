import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Doctor from '../models/DoctorSchema.js';
import Department from '../models/Departments.js';
import User from '../models/UserSchema.js';
import bcrypt from 'bcryptjs';

dotenv.config();
const uri = process.env.MONGO_URI || '';
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/doctor_appointment_demo$/.test(uri)) {
  throw new Error('Demo seeding only works with a local doctor_appointment_demo database.');
}
const providers = [
  { name: 'Dr. Samira Nabil', specialty: 'Cardiology', description: 'Heart health and preventive care.', experienceYears: 12 },
  { name: 'Dr. Omar Farid', specialty: 'Dermatology', description: 'Skin health and general dermatology consultations.', experienceYears: 8 },
  { name: 'Dr. Lina Adel', specialty: 'Pediatrics', description: 'Wellness visits and general care for children.', experienceYears: 10 },
];
await mongoose.connect(uri);
try {
  for (const provider of providers) {
    await Doctor.findOneAndUpdate({ name: provider.name }, { $setOnInsert: provider }, { upsert: true });
    await Department.findOneAndUpdate({ name: provider.specialty }, { $setOnInsert: { name: provider.specialty } }, { upsert: true });
  }
  const email = 'patient@example.test';
  const password = await bcrypt.hash('DemoVisit123!', 10);
  await User.findOneAndUpdate({ email }, { $setOnInsert: { name: 'Demo Patient', email, password, role: 'user' } }, { upsert: true });
  console.log('Demo doctors and a patient account are ready.');
} finally {
  await mongoose.disconnect();
}
