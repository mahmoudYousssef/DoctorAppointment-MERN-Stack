# Doctor Appointment (MERN)

A doctor appointment booking project. The backend API is working: users register and sign in, browse doctors, and book appointments. The React frontend is early: it has a home page with a hero slider, and the booking screens are not built yet.

No live demo.

## What works (backend)

- Register and sign in with JWT authentication and bcrypt password hashing
- Role check middleware (admin and user)
- Doctors: add a doctor with an image upload, list all, get one
- Departments: add a department (admin only)
- Appointments: create, list my appointments, delete

## Tech stack

Node.js, Express, MongoDB with Mongoose, JWT, bcryptjs, Multer. Frontend: React, React Router, Axios, Tailwind CSS.

## Run locally

You need Node.js 18 or newer and a MongoDB database.

```bash
git clone https://github.com/mahmoudYousssef/DoctorAppointment-MERN-Stack.git
cd DoctorAppointment-MERN-Stack
npm install
```

Create `.env` in the project root:

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
SECRET_KEY=your_jwt_secret
```

```bash
npm run dev
```

The API runs on http://localhost:3000. To start the frontend:

```bash
cd frontend
npm install
npm start
```

## API routes

| Method | Route | Notes |
| --- | --- | --- |
| POST | /user/register | create an account |
| POST | /user/signin | returns a JWT |
| POST | /doctors/addDoctors | image upload |
| GET | /doctors/allDoctors | list doctors |
| GET | /doctors/:id | one doctor |
| POST | /departments/addDepartments | admin only |
| POST | /appointment/createAppointment | needs token |
| GET | /appointment/myAppointments | needs token |
| POST | /appointment/deleteAppointment/:id | delete |

## Folder structure

```
auth/        JWT middleware
config/      database connection
models/      User, Doctor, Department, Appointment
routes/      user, doctor, department, appointment
frontend/    React app
server.js    entry point
```
