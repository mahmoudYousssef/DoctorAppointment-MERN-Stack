# Doctor Appointment (MERN)

A portfolio demo for booking a visit. Browse doctors by department, sign in, choose an available Cairo time, and see the saved booking in My appointments. This is not a real clinic. Do not enter personal or medical information.

![My appointments showing a confirmed demo booking in Cardiology](docs/booking-confirmation.png)

*Actual local browser capture after the React app saved a booking through Express and MongoDB.*

## Run locally

You need Node.js (tested on 22), npm, and a local MongoDB server. The API runs on port 5000 and the React app on port 3000.

```bash
git clone https://github.com/mahmoudYousssef/DoctorAppointment-MERN-Stack.git
cd DoctorAppointment-MERN-Stack
npm ci
cp .env.example .env
# Set SECRET_KEY in .env to a long random value before starting.
npm run seed:demo
npm start
```

The seed only runs against a local database named `doctor_appointment_demo`. It adds fictional providers and a local-only account. It is safe to run again and does not delete existing bookings.

In another terminal:

```bash
cd frontend
npm ci
npm start
```

Open `http://localhost:3000`. Use `patient@example.test` / `DemoVisit123!` locally, or register a separate demo account. To change the API origin, copy `frontend/.env.example` to `frontend/.env` and update `REACT_APP_API_URL`.

To check the Cairo slot rules, run `npm test` from the root. For the frontend production build, run `npm run build` from `frontend/`.

## How the booking flow works

- **Directory:** React Router separates the public directory from booking and patient pages. Department filters are derived from `Doctor.specialty`, which the existing doctors endpoint returns. There is no separate read endpoint for departments.
- **Availability:** the API calculates 30-minute demo slots for Sunday through Thursday, 9:00 AM to 3:00 PM in `Africa/Cairo`, up to 30 days out. It removes saved bookings from the available times and validates the chosen slot again on create. MongoDB stores UTC instants, while the browser shows clinic-local times.
- **Booking:** a unique MongoDB index on `(doctor, date)` stops two requests from reserving the same doctor and time. If a slot was taken after the page loaded, the API returns `409` and the page loads fresh availability.
- **Patient access:** the browser sends a bearer token. The API uses the verified JWT identity, not a user ID from the booking form. Listing and deleting are scoped to that account. Signup only creates the patient role. The demo uses `sessionStorage` so the session survives a refresh within the tab.

Existing databases must have any duplicate doctor/time records reconciled before starting this version, so the unique index can build. Try it against the separate demo database first.

## API routes used by the UI

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/user/register` | Create a patient account and get a token |
| POST | `/user/signin` | Sign in and get a token |
| GET | `/doctors/allDoctors` | List doctors and specialties |
| GET | `/doctors/:id` | Get a doctor |
| GET | `/doctors/:id/slots?day=YYYY-MM-DD` | List bookable times for a clinic day |
| POST | `/appointment/createAppointment` | Book a doctor and time; requires a token |
| GET | `/appointment/myAppointments` | List the signed-in patient's visits |

The code is split into the React app (`frontend/`), Express routers (`routes/`), JWT middleware (`auth/`), Mongoose models (`models/`), and the clinic schedule (`services/slots.js`).
