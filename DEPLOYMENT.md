# Deployment Guide

This guide walks you through deploying Commute Better to production environments.

## 🚀 Pre-Deployment Checklist

### Required Services & Accounts
- [ ] AWS Account with appropriate permissions
- [ ] Firebase project with Firestore enabled
- [ ] SendGrid account and API key
- [ ] Google Weather API key
- [ ] Domain name (optional, for custom domain)

### Environment Setup
- [ ] AWS CLI installed and configured
- [ ] AWS SAM CLI installed
- [ ] Node.js 18+ installed
- [ ] Git repository set up

### Configuration Validation
- [ ] All environment variables defined in `.env`
- [ ] Firebase service account JSON downloaded
- [ ] API keys tested and working
- [ ] Database security rules configured

## 🏗️ Infrastructure Deployment

### 1. Deploy AWS Lambda Functions

```bash
# Navigate to project root
cd /path/to/commute-better

# Make deployment script executable
chmod +x scripts/deploy-serverless.sh

# Deploy serverless infrastructure
./scripts/deploy-serverless.sh
```

This will:
- Build Lambda functions with dependencies
- Create CloudFormation stack
- Set up EventBridge cron schedules
- Configure IAM roles and permissions

### 2. Configure AWS Parameter Store

Store sensitive configuration in AWS Parameter Store:

```bash
# Application Configuration
aws ssm put-parameter \
  --name "/WeatherAdvisor/Config/SenderEmail" \
  --value "noreply@commutebetter.com" \
  --type "String"

aws ssm put-parameter \
  --name "/WeatherAdvisor/Config/AppName" \
  --value "Commute Better" \
  --type "String"

aws ssm put-parameter \
  --name "/WeatherAdvisor/Config/BaseUrl" \
  --value "https://commutebetter.com" \
  --type "String"

# API Keys (Encrypted)
aws ssm put-parameter \
  --name "/WeatherAdvisor/Secrets/GoogleWeatherAPIKey" \
  --value "your-google-weather-api-key" \
  --type "SecureString"

aws ssm put-parameter \
  --name "/WeatherAdvisor/Secrets/SendGridAPIKey" \
  --value "your-sendgrid-api-key" \
  --type "SecureString"

aws ssm put-parameter \
  --name "/WeatherAdvisor/Secrets/FirebaseServiceAccount" \
  --value '{"type":"service_account","project_id":"your-project",...}' \
  --type "SecureString"
```

### 3. Deploy Frontend (Vercel)

```bash
# Install Vercel CLI
npm install -g vercel

# Navigate to frontend directory
cd frontend

# Deploy to Vercel
vercel --prod

# Configure environment variables in Vercel dashboard
# - VITE_API_BASE_URL=https://your-backend-domain.com
```

### 4. Deploy Backend API (Optional - for separate API server)

If you want to run the backend API separately:

```bash
# Deploy to your preferred platform (AWS ECS, Railway, etc.)
cd backend
npm install --production
npm start
```

## 🔧 Post-Deployment Configuration

### 1. Verify Lambda Functions

```bash
# Test morning commute function
aws lambda invoke \
  --function-name MorningCommuteAdvisorFunction \
  --payload '{}' \
  response.json

# Test afternoon commute function  
aws lambda invoke \
  --function-name AfternoonCommuteAlertFunction \
  --payload '{}' \
  response.json
```

### 2. Test API Endpoints

```bash
# Health check
curl https://your-api-domain.com/api/health

# Test subscription (replace with your domain)
curl -X POST https://your-api-domain.com/api/subscribe \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "home": "37.7749,-122.4194",
    "work": "37.7849,-122.4094"
  }'
```

### 3. Configure Monitoring

#### CloudWatch Alarms
```bash
# Lambda error alarm
aws cloudwatch put-metric-alarm \
  --alarm-name "CommuteBetter-Lambda-Errors" \
  --alarm-description "Alert on Lambda function errors" \
  --metric-name "Errors" \
  --namespace "AWS/Lambda" \
  --statistic "Sum" \
  --period 300 \
  --threshold 1 \
  --comparison-operator "GreaterThanOrEqualToThreshold" \
  --alarm-actions "arn:aws:sns:region:account:topic-name"

# API Gateway 5xx errors
aws cloudwatch put-metric-alarm \
  --alarm-name "CommuteBetter-API-5xx-Errors" \
  --alarm-description "Alert on API 5xx errors" \
  --metric-name "5XXError" \
  --namespace "AWS/ApiGateway" \
  --statistic "Sum" \
  --period 300 \
  --threshold 5 \
  --comparison-operator "GreaterThanThreshold"
```

#### Log Groups
Ensure log retention is set appropriately:
```bash
aws logs put-retention-policy \
  --log-group-name "/aws/lambda/MorningCommuteAdvisorFunction" \
  --retention-in-days 30

aws logs put-retention-policy \
  --log-group-name "/aws/lambda/AfternoonCommuteAlertFunction" \
  --retention-in-days 30
```

## 🔍 Verification Steps

### 1. End-to-End Test
1. Visit your frontend URL
2. Subscribe with a test email
3. Check that welcome email is received
4. Verify subscription is stored in Firestore
5. Test unsubscribe link

### 2. Scheduled Functions Test
1. Manually invoke Lambda functions
2. Check CloudWatch logs for execution
3. Verify emails are sent to test subscribers
4. Monitor for any errors

### 3. Performance Verification
- [ ] API response times < 500ms
- [ ] Lambda cold start times acceptable
- [ ] Email delivery success rate > 95%
- [ ] Frontend load time < 3 seconds

## 🚨 Troubleshooting

### Common Issues

#### Lambda Functions Not Executing
```bash
# Check EventBridge rules
aws events list-rules --name-prefix "commute-better"

# Check Lambda permissions
aws lambda get-policy --function-name MorningCommuteAdvisorFunction

# Check CloudWatch logs
aws logs describe-log-groups --log-group-name-prefix "/aws/lambda/commute-better"
```

#### Email Delivery Issues
```bash
# Test SendGrid API
curl -X GET "https://api.sendgrid.com/v3/user/account" \
  -H "Authorization: Bearer YOUR_SENDGRID_API_KEY"

# Check email service logs in CloudWatch
aws logs filter-log-events \
  --log-group-name "/aws/lambda/MorningCommuteAdvisorFunction" \
  --filter-pattern "email"
```

#### Database Connection Issues
- Verify Firebase service account permissions
- Check Firestore security rules
- Validate service account JSON format
- Ensure network connectivity from Lambda

#### API Gateway Issues
```bash
# Check API Gateway logs
aws logs describe-log-groups --log-group-name-prefix "/aws/apigateway"

# Test API Gateway directly
curl -v https://your-api-id.execute-api.region.amazonaws.com/prod/health
```

## 📊 Monitoring & Maintenance

### Key Metrics to Monitor
- **Lambda Invocations**: Should match cron schedule
- **Email Delivery Rate**: Target >95% success
- **API Response Times**: Target <500ms average
- **Error Rates**: Target <1% error rate
- **Subscription Growth**: Track new subscriptions vs. unsubscribes

### Regular Maintenance Tasks
- [ ] Review CloudWatch logs weekly
- [ ] Monitor email delivery rates
- [ ] Update dependencies monthly
- [ ] Review and rotate API keys quarterly
- [ ] Backup Firestore data regularly

### Cost Optimization
- [ ] Review Lambda memory allocation
- [ ] Monitor API Gateway usage
- [ ] Optimize CloudWatch log retention
- [ ] Review SendGrid usage and plan

## 🔄 Updates & Rollbacks

### Deploying Updates
```bash
# Update Lambda functions
./scripts/deploy-serverless.sh

# Update frontend
cd frontend && vercel --prod

# Update backend (if separate)
cd backend && npm run deploy
```

### Rollback Procedure
```bash
# Rollback Lambda functions
aws cloudformation deploy \
  --template-file previous-template.yaml \
  --stack-name commute-better-stack \
  --capabilities CAPABILITY_IAM

# Rollback frontend
vercel rollback --url your-deployment-url
```

## 📞 Support

If you encounter issues during deployment:

1. Check the troubleshooting section above
2. Review CloudWatch logs for detailed error messages
3. Verify all configuration parameters
4. Test individual components in isolation
5. Create an issue in the repository with detailed logs

---

**Deployment completed successfully? 🎉**

Your Commute Better application should now be live and helping users optimize their daily commutes!
