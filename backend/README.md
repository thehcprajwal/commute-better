# Commute Better Backend

Express.js API server for Commute Better application with AWS deployment support.

## Project Structure

```
backend/
├── api/                    # API route handlers
│   ├── health.js          # Health check endpoint (/api/health)
│   ├── subscribe.js       # User subscription endpoint (/api/subscribe)
│   └── unsubscribe.js     # User unsubscribe endpoint (/api/unsubscribe)
├── src -> ../shared/src    # Shared business logic (symbolic link)
├── server.js              # Express server entry point
├── package.json           # Backend dependencies
└── README.md             # This file
```

## API Endpoints

### POST `/api/subscribe`
Creates or updates user subscriptions with weather preferences.

**Request Body:**
```json
{
  "email": "user@example.com",
  "home": "latitude,longitude",
  "work": "latitude,longitude",
  "departureTime": "07:00",
  "transportMode": "driving"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription successful!",
  "data": {
    "email": "user@example.com",
    "subscriptionType": "premium",
    "morningTime": "07:00",
    "afternoonTime": "14:00",
    "emailSent": true,
    "emailProvider": "sendgrid"
  }
}
```

### POST `/api/unsubscribe`
Handles user unsubscriptions via secure tokens.

**Request Body:**
```json
{
  "token": "secure-unsubscribe-token"
}
```

**Response:** HTML success/error page

### GET `/api/health`
Health check endpoint with system diagnostics.

**Query Parameters:**
- `detailed=true` - Include external service checks

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "response_time_ms": 45,
  "uptime_seconds": 3600,
  "memory_mb": {
    "used": 85,
    "total": 128,
    "external": 12
  },
  "environment": "production",
  "version": "v18.17.0",
  "external_services": {
    "sendgrid": true,
    "google_weather": true,
    "firebase": true
  }
}
```

## Local Development

### Prerequisites
- Node.js 18+
- Firebase service account key
- API keys (SendGrid, Google Weather)

### Installation
```bash
cd backend
npm install
```

### Environment Setup
Create a `.env` file or set environment variables:

```bash
# Firebase
FIREBASE_SERVICE_ACCOUNT_KEY='{...}'

# Email Services
SENDGRID_API_KEY=your_sendgrid_key
GMAIL_CLIENT_SECRET='{...}'

# Weather API
GOOGLE_WEATHER_API_KEY=your_google_weather_key

# Server
PORT=3000
NODE_ENV=development
```

### Running Locally
```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000` with endpoints:
- Health: `http://localhost:3000/health`
- APIs: `http://localhost:3000/api/*`

## AWS Deployment

### Option 1: EC2 Instance
```bash
# 1. Launch EC2 instance (t3.micro for development, t3.small+ for production)
# 2. Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 3. Clone and setup
git clone <your-repo>
cd commute-better/backend
npm install --production

# 4. Configure environment variables
sudo nano .env

# 5. Use PM2 for production
npm install -g pm2
pm2 start server.js --name "commute-better-backend"
pm2 startup
pm2 save
```

### Option 2: Elastic Beanstalk
```bash
# 1. Install EB CLI
pip install awsebcli

# 2. Initialize EB application
eb init commute-better-backend

# 3. Create environment
eb create production

# 4. Deploy
eb deploy
```

### Option 3: ECS Fargate
For containerized deployment with auto-scaling.

## Environment Variables

### Required for Production
```bash
# Firebase (Firestore database)
FIREBASE_SERVICE_ACCOUNT_KEY=JSON_STRING

# Email Services
SENDGRID_API_KEY=your_sendgrid_key
GMAIL_CLIENT_SECRET=JSON_STRING

# Weather API
GOOGLE_WEATHER_API_KEY=your_google_weather_key

# Application
NODE_ENV=production
PORT=3000
```

## Monitoring

### Health Checks
- `/health` - Basic uptime check
- `/api/health?detailed=true` - Full system diagnostics

### Logging
- Console logging with structured JSON
- Error tracking with stack traces
- Request/response logging

### Performance
- Memory usage monitoring
- Response time tracking
- External service connectivity checks

## Security

- CORS enabled for frontend origin
- Input validation on all endpoints
- Secure token-based unsubscribes
- Environment variable secrets management
- No sensitive data in logs

## Scaling

### Horizontal Scaling
- Stateless design supports multiple instances
- Shared database (Firestore) handles concurrency
- Load balancer distributes requests

### Performance Optimization
- Connection pooling for external APIs
- Response caching where appropriate
- Async processing for email sending

## Troubleshooting

### Common Issues

**Firebase Connection Failed**
- Verify `FIREBASE_SERVICE_ACCOUNT_KEY` is valid JSON
- Check Firestore security rules allow access

**Email Not Sending**
- Verify SendGrid API key is active
- Check Gmail credentials are properly formatted
- Review SMTP quota limits

**Weather API Errors**
- Confirm Google Weather API key is valid
- Check API quota and billing status

**Memory Issues**
- Monitor with `/api/health?detailed=true`
- Consider upgrading instance size
- Implement response caching

### Logs
```bash
# View application logs
pm2 logs commute-better-backend

# View error logs only
pm2 logs commute-better-backend --err
```

## API Documentation

For detailed API specifications, see the shared utilities in `../shared/src/`:
- `utils/validation.js` - Input validation rules
- `utils/errorHandler.js` - Error response formats
- `repositories/subscriptionRepository.js` - Data models

## Contributing

1. Follow existing code patterns
2. Add tests for new endpoints
3. Update this README for API changes
4. Ensure all environment variables are documented
