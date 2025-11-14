# Commute Better Serverless Functions

AWS Lambda functions for scheduled email notifications and cron jobs.

## Project Structure

```
serverless/
├── api/                    # API endpoints (moved to frontend/ for Vercel)
├── cron/                   # AWS Lambda cron jobs
│   ├── morning-commute-advisor/
│   │   └── index.js       # Morning email Lambda (6 AM daily)
│   └── afternoon-commute-alert/
│       └── index.js       # Afternoon email Lambda (2 PM daily)
├── events/                 # Test events for Lambda functions
├── src -> ../shared/src    # Shared business logic
├── template.yaml           # AWS SAM deployment configuration
└── README.md              # This file
```

## Lambda Functions

### Morning Commute Advisor
- **Schedule**: Daily at 6:00 AM
- **Purpose**: Send morning commute recommendations (7 AM - 10 AM window)
- **Email Template**: Morning commute forecast with departure times

### Afternoon Commute Alert
- **Schedule**: Daily at 2:00 PM
- **Purpose**: Send afternoon commute updates (4 PM - 7 PM window)
- **Email Template**: Afternoon commute alerts with weather updates

## Deployment to AWS Lambda

### Prerequisites
- AWS CLI installed and configured
- AWS SAM CLI installed
- AWS credentials with Lambda deployment permissions

### Deploy with AWS SAM

1. **Install AWS SAM CLI**:
   ```bash
   # macOS
   brew install aws-sam-cli

   # Or install via pip
   pip install aws-sam-cli
   ```

2. **Build and deploy**:
   ```bash
   cd serverless

   # Build the Lambda functions
   sam build

   # Deploy to AWS (will create CloudFormation stack)
   sam deploy --guided

   # For subsequent deployments
   sam deploy
   ```

3. **Configure Parameters** during guided deployment:
   - **GoogleWeatherAPIKey**: Your Google Weather API key
   - **SendGridAPIKey**: Your SendGrid API key
   - **GmailAPIClientSecret**: JSON string for Gmail API credentials

### Environment Setup

The Lambda functions require these environment variables (configured via SAM parameters):
- `GOOGLE_WEATHER_API_KEY` - Google Weather/Maps API
- `SENDGRID_API_KEY` - SendGrid email service
- `GMAIL_CLIENT_SECRET` - Gmail API fallback

## Testing

### Local Testing
```bash
# Test with SAM local
sam local invoke MorningCommuteAdvisorFunction -e events/morning-test-event.json
sam local invoke AfternoonCommuteAlertFunction -e events/afternoon-test-event.json
```

### Manual Testing
```bash
# Test Lambda functions directly in AWS console
# Or use the test events in the events/ directory
```

## Architecture

- **Shared Logic**: Uses `../shared/src` for business logic
- **Database**: Firestore for user subscriptions
- **Email Providers**:
  - Primary: SendGrid
  - Fallback: Gmail API
- **Weather Data**: Google Weather API
- **Scheduling**: AWS EventBridge (CloudWatch Events)

## Monitoring

- **CloudWatch Logs**: Automatic logging for all Lambda invocations
- **CloudWatch Metrics**: Performance and error metrics
- **AWS X-Ray**: Distributed tracing (optional)

## Cost Optimization

- **Memory**: 256 MB allocated (sufficient for email processing)
- **Timeout**: 60 seconds (plenty for email generation)
- **Reserved Concurrency**: Consider setting limits to control costs

## Security

- **IAM Roles**: Least privilege access to SSM Parameter Store
- **Parameter Store**: Secure storage for API keys
- **VPC**: Consider VPC deployment for enhanced security
- **Encryption**: All data encrypted at rest and in transit
