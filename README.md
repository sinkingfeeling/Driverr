# Delivery Earnings Tracker

A web application to track your delivery earnings from Uber Eats and DoorDash with database persistence and comparison features.

## Features

- Track daily delivery earnings (base pay + tips)
- Service-specific tracking (Uber Eats vs DoorDash)
- Real-time statistics and comparison view
- Data export functionality
- Responsive design for mobile and desktop
- Persistent PostgreSQL database storage

## Tech Stack

- **Frontend**: HTML, CSS, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL
- **Containerization**: Docker
- **Deployment**: Render.com

## Local Development

### Prerequisites

- Node.js 18+
- PostgreSQL
- Docker (optional)

### Setup

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd delivery-earnings-tracker
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

4. Set up PostgreSQL database:
   ```sql
   CREATE DATABASE delivery_tracker;
   ```

5. Run the application:
   ```bash
   npm start
   ```

   For development with auto-restart:
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:3000`

## Docker Deployment

### Build and run locally:

```bash
docker build -t delivery-tracker .
docker run -p 3000:3000 -e DATABASE_URL=your_database_url delivery-tracker
```

## Render.com Deployment

1. Push your code to GitHub
2. Connect your GitHub repository to Render
3. The `render.yaml` file will automatically configure:
   - Web service with Docker
   - PostgreSQL database
   - Environment variables

### Manual Render Setup

If not using `render.yaml`:

1. Create a new Web Service on Render
2. Connect your GitHub repository
3. Use these settings:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `DATABASE_URL` (automatically provided by Render PostgreSQL)

4. Create a PostgreSQL database on Render
5. The database URL will be automatically injected

## API Endpoints

- `GET /api/entries` - Get all delivery entries
- `POST /api/entries` - Create a new entry
- `GET /api/entries/:id` - Get specific entry
- `PUT /api/entries/:id` - Update entry
- `DELETE /api/entries/:id` - Delete entry
- `GET /api/stats` - Get service comparison statistics
- `GET /api/export` - Export all data as JSON
- `GET /health` - Health check endpoint

## Database Schema

```sql
CREATE TABLE delivery_entries (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL,
  service VARCHAR(20) NOT NULL CHECK (service IN ('ubereats', 'doordash')),
  base_pay DECIMAL(10, 2) NOT NULL CHECK (base_pay >= 0),
  tips DECIMAL(10, 2) NOT NULL CHECK (tips >= 0),
  total DECIMAL(10, 2) NOT NULL CHECK (total >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Usage

1. **Add Entry**: Use the form to input delivery details
2. **View Recent**: See your last 10 deliveries
3. **Compare Services**: Switch to compare view to see Uber Eats vs DoorDash stats
4. **Export Data**: Click the export button to download your data as JSON

## Environment Variables

- `DATABASE_URL` - PostgreSQL connection string
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License