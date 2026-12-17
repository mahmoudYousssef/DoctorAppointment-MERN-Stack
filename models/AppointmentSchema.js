import mongoose from "mongoose";

const AppointmentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Doctor",
  },
  date: Date,
  reason: String,
});
AppointmentSchema.index({ doctor: 1, date: 1 }, { unique: true });

const Appointment = mongoose.model("Appointment", AppointmentSchema);
export default Appointment;