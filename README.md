# WeatherWise Commute Better

A weather-aware commute planning web application with smart notifications built with Vue.js, Vuetify, and AWS Lambda.

## 🏗️ Project Structure

```
commute-better/
├── frontend/                 # Vue.js frontend application
│   ├── src/                 # Vue source files
│   ├── index-vue.html       # Vue app HTML entry point
│   ├── vite.config.js       # Vite configuration
│   ├── styles.css           # Global styles
│   └── package.json         # Frontend dependencies
├── backend/                  # Node.js backend server
│   ├── server.js            # Main server file
│   ├── app.js               # Express app configuration
│   ├── api/                 # API endpoints
│   ├── index.html           # Legacy HTML fallback
│   └── tests/               # Backend tests
├── serverless/               # AWS Lambda functions
│   ├── lambda-functions/    # Lambda function code
│   ├── events/              # Test events
│   ├── template.yaml        # SAM template
│   └── .aws-sam/            # SAM build files
├── docs/                     # Documentation
│   ├── PROJECT_SUMMARY.md
│   ├── ARCHITECTURE.md
│   ├── TECHNICAL_DOCUMENTATION.md
│   └── SETUP_GUIDE.md
├── scripts/                  # Utility scripts
│   └── deploy.sh           # Deployment script
├── config/                   # Configuration files
│   ├── .env.example
│   ├── vercel.json
│   └── local-env.json
└── package.json             # Root package.json
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- AWS CLI (for Lambda deployment)
- Vercel CLI (for frontend deployment)

### Installation

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd commute-better
npm install
```

2. **Install frontend dependencies:**
```bash
cd frontend
npm install
cd ..
```

3. **Set up environment variables:**
```bash
cp config/.env.example .env
# Edit .env with your configuration
```

### Development

**Option 1: Run both frontend and backend together**
```bash
npm run dev
```
This will start:
- Frontend: http://localhost:3001
- Backend API: http://localhost:3000

### ☁️ Production Deployment

#### Deploy Serverless Functions
```bash
# Make deployment script executable
chmod +x scripts/deploy-serverless.sh

# Deploy to AWS
./scripts/deploy-serverless.sh
```

#### Deploy Frontend (Vercel)
```bash
cd frontend
npm install -g vercel
vercel --prod
```

## ⚙️ Configuration

### Environment Variables

#### Required Configuration
```bash
# API Keys
GOOGLE_WEATHER_API_KEY=your_google_weather_api_key
SENDGRID_API_KEY=your_sendgrid_api_key
FIREBASE_SERVICE_ACCOUNT=your_firebase_service_account_json

# Application Settings
SENDER_EMAIL=noreply@commutebetter.com
BASE_URL=https://your-domain.com
```

#### Optional Settings
```bash
# Fallback Email Provider
GMAIL_API_CLIENT_SECRET=your_gmail_api_credentials_json

# Development Settings
NODE_ENV=development
LOG_LEVEL=DEBUG
USE_LOCAL_ENV=true
```

### AWS Parameter Store (Production)
Store sensitive configuration in AWS Parameter Store for Lambda functions:

```bash
# Application Configuration
aws ssm put-parameter --name "/WeatherAdvisor/Config/SenderEmail" --value "noreply@commutebetter.com" --type "String"
aws ssm put-parameter --name "/WeatherAdvisor/Config/AppName" --value "Commute Better" --type "String"

# API Keys (Encrypted)
aws ssm put-parameter --name "/WeatherAdvisor/Secrets/GoogleWeatherAPIKey" --value "your-api-key" --type "SecureString"
aws ssm put-parameter --name "/WeatherAdvisor/Secrets/SendGridAPIKey" --value "your-sendgrid-key" --type "SecureString"
aws ssm put-parameter --name "/WeatherAdvisor/Secrets/FirebaseServiceAccount" --value '{"type":"service_account",...}' --type "SecureString"
```

## 📡 API Documentation

### POST /api/subscribe
Subscribe a user to commute notifications with location validation.

**Request:**
```json
{
  "email": "user@example.com",
  "home": "37.7749,-122.4194",
  "work": "37.7849,-122.4094"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription successful! Welcome email sent.",
  "data": {
    "email": "user@example.com",
    "subscriptionType": "both",
    "morningTime": "06:00",
    "afternoonTime": "14:00",
    "emailSent": true,
    "emailProvider": "sendgrid"
  }
}
```

### GET /api/unsubscribe?token=xxx
Unsubscribe using unique token with beautiful confirmation page.

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test                    # Run all tests
npm run test:watch         # Watch mode for development
```

### Lambda Function Testing
```bash
cd serverless

# Test locally with SAM
sam local invoke MorningCommuteAdvisorFunction --event events/morning-test-event.json
sam local invoke AfternoonCommuteAlertFunction --event events/afternoon-test-event.json

# Manual integration tests
cd ../backend/tests
node test-morning-commute.js
node test-afternoon-commute.js
node test-sendgrid.js
```

### End-to-End Testing
```bash
# Test complete subscription flow
curl -X POST http://localhost:3000/api/subscribe \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","home":"37.7749,-122.4194","work":"37.7849,-122.4094"}'
```

## 📊 Monitoring & Observability

### CloudWatch Integration
- **Lambda Logs**: `/aws/lambda/commute-better-*`
- **API Gateway**: Custom access logging
- **Structured Logging**: JSON format for easy parsing

### Key Metrics to Monitor
- 📈 Email delivery success rate (target: >95%)
- ⚡ API response times (target: <500ms)
- 🔧 Lambda function duration and memory usage
- 📊 Subscription growth and churn rates
- ❌ Error rates and types

### Alerting Setup
```bash
# Example CloudWatch alarm for Lambda errors
aws cloudwatch put-metric-alarm \
  --alarm-name "CommuteBetter-Lambda-Errors" \
  --alarm-description "Alert on Lambda function errors" \
  --metric-name "Errors" \
  --namespace "AWS/Lambda" \
  --statistic "Sum" \
  --period 300 \
  --threshold 1 \
  --comparison-operator "GreaterThanOrEqualToThreshold"
```

## 🔧 Development Guidelines

### Code Style
- **ESLint**: Enforced code standards
- **Prettier**: Consistent formatting
- **JSDoc**: Comprehensive documentation
- **Error Handling**: Structured error classes with proper logging

### Git Workflow
1. Create feature branch: `git checkout -b feature/awesome-feature`
2. Make changes with tests
3. Run linting: `npm run lint:fix`
4. Commit with conventional commits: `git commit -m "feat: add awesome feature"`
5. Push and create PR

### Architecture Principles
- **Separation of Concerns**: Clear boundaries between layers
- **Error Handling**: Comprehensive error classes and logging
- **Configuration**: Environment-based configuration management
- **Testing**: Unit tests for all business logic
- **Documentation**: Self-documenting code with JSDoc

## 🚨 Troubleshooting

### Common Issues

#### Lambda Functions Not Triggering
```bash
# Check EventBridge rules
aws events list-rules --name-prefix "commute-better"

# Verify Lambda permissions
aws lambda get-policy --function-name MorningCommuteAdvisorFunction
```

#### Email Delivery Issues
```bash
# Check SendGrid API status
curl -H "Authorization: Bearer $SENDGRID_API_KEY" https://api.sendgrid.com/v3/user/account

# Test email configuration
cd backend/tests && node test-sendgrid.js
```

#### Firestore Connection Issues
- Verify Firebase service account permissions
- Check Firestore security rules
- Validate network connectivity from Lambda

## 📈 Performance Optimization

### Lambda Optimization
- **Memory**: Optimized to 256MB for balance of cost/performance
- **Timeout**: Set to 60 seconds for external API calls
- **Cold Start**: Minimized with connection reuse and caching

### Database Optimization
- **Firestore**: Indexed queries for fast subscription lookups
- **Caching**: Firebase Admin SDK connection reuse
- **Batch Operations**: Efficient bulk email processing

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Ensure all tests pass: `npm test`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Email**: support@commutebetter.com
- **Issues**: [GitHub Issues](https://github.com/your-org/commute-better/issues)
- **Documentation**: [Wiki](https://github.com/your-org/commute-better/wiki)

---

**Made with ❤️ for better commutes**
