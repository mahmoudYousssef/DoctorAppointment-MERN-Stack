import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";
import User from "./routes/user.js";
import Doctor from './routes/doctor.js'
import Appointment from './routes/appointment.js'
import Departments from "./routes/Department.js";
import AppointmentModel from "./models/AppointmentSchema.js";



const app = express();
app.use(express.json());

dotenv.config();
const PORT = process.env.PORT || 3000;


app.use(cors());
app.use("/user", User);
app.use('/doctors', Doctor)
app.use('/departments',Departments)
app.use('/appointment', Appointment)
app.use("/files", express.static("uploads"));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status === 400 ? 400 : 500;
  return res.status(status).json({ message: status === 400 ? "Invalid request." : "Something went wrong. Try again." });
});

if (!process.env.MONGO_URI || !process.env.SECRET_KEY) {
  throw new Error("Set MONGO_URI and SECRET_KEY before starting the API.");
}
await connectDB();
await AppointmentModel.init();

app.listen(PORT, () => {
  console.log(`server is running on port ${PORT}`);
});
