# Commute Better Frontend

A Vue.js application for weather-aware commute planning.

## Project Structure

```
frontend/
├── src/                   # Vue.js application source
│   ├── components/        # Vue components & mixins
│   ├── locales/          # Internationalization files
│   └── App.vue           # Main Vue component
├── dist/                 # Build output (generated)
├── index.html            # Entry point
├── vercel.json           # Vercel deployment config
├── package.json          # Frontend dependencies
└── README.md            # This file
```

## Development

```bash
# Install dependencies
npm install

# Copy environment template
npm run setup

# Add your Google Maps API key to .env
# VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
# VITE_API_BASE_URL=http://localhost:3000

# Start development server
npm run dev
```

## Deployment to Vercel

### Prerequisites
- Vercel account
- Google Maps API key
- Backend API URL (from AWS deployment)

### Steps

1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**:
   ```bash
   vercel login
   ```

3. **Deploy**:
   ```bash
   cd frontend
   vercel --prod
   ```

4. **Configure Environment Variables** in Vercel dashboard:
   - `VITE_GOOGLE_MAPS_API_KEY`: Google Maps API key
   - `VITE_API_BASE_URL`: Your AWS backend API URL (e.g., `https://your-api.example.com`)

### API Integration

The frontend communicates with a separate backend API deployed to AWS:

- **Subscribe**: `POST /api/subscribe`
- **Unsubscribe**: `POST /api/unsubscribe`
- **Health**: `GET /api/health`

Set `VITE_API_BASE_URL` to point to your AWS-deployed backend.

## Build Commands

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

## Features

- Address autocomplete with Google Maps
- Weather-aware commute planning
- Responsive design with Vuetify
- Internationalization support
- Integration with AWS backend APIs

## Architecture

```
Frontend (Vercel)
    ↓
User Interface (Vue.js)
    ↓
API Calls (fetch/axios)
    ↓
Backend APIs (AWS)
    ↓
Database & Email Services
```
