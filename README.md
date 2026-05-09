# Vehicle Service Management System

Full-stack assignment solution with:
- Backend: Django + Django REST Framework
- Frontend: React (Vite + TypeScript)
- DB: SQLite
- Charts: Recharts

## Features Implemented

1. **Component Registration & Pricing Management**
   - Register new components/services with type (`new` or `repair`) and price.
2. **Vehicle Repair Tracking**
   - Register vehicles with owner, model, and base issue description.
3. **Issue Reporting and Component Selection**
   - Add multiple issues for a vehicle and optionally assign a component/service.
   - Include labor charge and issue status.
4. **Final Price Calculation & Payment Simulation**
   - Calculate subtotal + tax + total for a selected vehicle.
   - Simulate payment and mark repair as completed.
5. **Revenue Graphs**
   - Daily, monthly, yearly revenue visualization using Recharts.
6. **Unit Tests (Bonus)**
   - Includes model, API/view, and serializer validation tests.

## Project Structure

```text
Vehicle Servie Management System/
  backend/
    backend/                 # Django project settings/urls
    service_center_app/      # Core app (models, APIs, tests)
    manage.py
    requirements.txt
  frontend/
    src/
      App.tsx
      api.ts
      main.tsx
      style.css
```

## Backend Setup (Django)

```bash
cd backend
python -m pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

Backend runs on: `http://127.0.0.1:8000`

## Frontend Setup (React)

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://127.0.0.1:5173`

## API Endpoints

- `GET/POST /api/components/`
- `GET/POST /api/vehicles/`
- `GET/POST /api/vehicle-issues/`
- `GET /api/payments/`
- `POST /api/vehicles/<vehicle_id>/calculate-payment/`
- `GET /api/revenue-stats/`

## Run Tests

```bash
cd backend
python manage.py test
```

```bash
cd frontend
npm run test
```

### Test Coverage Summary

- **Model behavior**
  - `VehicleIssue.total_cost` calculation (component + labor)
  - default issue status and no-component cost behavior
- **API/View flows**
  - create component, vehicle, issue through API
  - payment calculation math (subtotal, tax, total)
  - paid payment marks vehicle as completed
  - invalid vehicle id returns 404 for payment endpoint
  - revenue stats endpoint returns daily/monthly/yearly grouped results
- **Serializer/validation**
  - valid and invalid component serializer payloads
  - required fields validation for vehicle issue serializer
  - API 400 response checks for missing required fields
- **Frontend UI (Vitest + React Testing Library)**
  - dashboard renders KPI section after API data load
  - sidebar navigation switches to selected section content
  - payment section shows validation message when no vehicle is selected

### Important Test Database Note

- `python manage.py test` runs on a temporary test database, not your normal `db.sqlite3`.
- Test data is cleaned up automatically after test execution.
- Your actual app data remains in `backend/db.sqlite3`.

## Submission Checklist

- [x] Functional backend APIs
- [x] Functional responsive frontend UI
- [x] Revenue graphs
- [x] Payment simulation
- [x] Unit tests
- [ ] Add screenshots/video demo before final submission

## Demonstration (Screenshots)


### Screenshots

Place screenshots in a folder like `demo/` and include at least:

1. `01-dashboard.png`
   - Dashboard with KPI cards and revenue charts visible.
2. `02-components.png`
   - Component form filled and saved (`Components` section).
3. `03-vehicles.png`
   - Vehicle registration form filled and saved (`Vehicles` section).
4. `04-issues.png`
   - Issue added with selected component/service and labor charge (`Issues` section).
5. `05-payments.png`
   - Payment calculation and simulate payment action (`Payments` section).
6. `06-records.png`
   - Records table showing vehicle, issue, and payment rows (`Records` section).

### Clickable Preview Links

- [Dashboard](./demo/01-dashboard.png)
- [Components](./demo/02-components.png)
- [Vehicles](./demo/03-vehicles.png)
- [Issues](./demo/04-issues.png)
- [Payments](./demo/05-payments.png)
- [Records](./demo/06-records.png)

### Embedded Previews

![Dashboard](./demo/01-dashboard.png)
![Components](./demo/02-components.png)
![Vehicles](./demo/03-vehicles.png)
![Issues](./demo/04-issues.png)
![Payments](./demo/05-payments.png)
![Records](./demo/06-records.png)

