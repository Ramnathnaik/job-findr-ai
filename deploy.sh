#!/bin/bash

# Job Finder AI Bot - Deployment Script
set -e

echo "🚀 Starting deployment of Job Finder AI Bot..."

# Check if SAM CLI is installed
if ! command -v sam &> /dev/null; then
    echo "❌ AWS SAM CLI is not installed. Please install it first:"
    echo "https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-sam-cli-install.html"
    exit 1
fi

# Check if AWS CLI is configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo "❌ AWS CLI is not configured. Please run 'aws configure' first."
    exit 1
fi

# Get Telegram Bot Token
echo "📱 Please enter your Telegram Bot Token:"
read -s TELEGRAM_BOT_TOKEN

if [ -z "$TELEGRAM_BOT_TOKEN" ]; then
    echo "❌ Telegram Bot Token is required!"
    exit 1
fi

# Set deployment parameters
STACK_NAME="job-finder-ai-bot"
REGION=${AWS_REGION:-us-east-1}
S3_BUCKET="job-finder-ai-deployments-$(date +%s)"

echo "📦 Building SAM application..."
sam build

echo "🗄️ Creating S3 bucket for deployments..."
aws s3 mb s3://$S3_BUCKET --region $REGION || echo "Bucket might already exist or using existing one"

echo "🚀 Deploying to AWS..."
sam deploy \
    --template-file .aws-sam/build/template.yaml \
    --stack-name $STACK_NAME \
    --s3-bucket $S3_BUCKET \
    --parameter-overrides \
        TelegramBotToken=$TELEGRAM_BOT_TOKEN \
    --capabilities CAPABILITY_IAM \
    --region $REGION \
    --no-confirm-changeset

echo "✅ Deployment completed!"

# Get the webhook URL
WEBHOOK_URL=$(aws cloudformation describe-stacks \
    --stack-name $STACK_NAME \
    --region $REGION \
    --query 'Stacks[0].Outputs[?OutputKey==`WebhookUrl`].OutputValue' \
    --output text)

echo "🔗 Webhook URL: $WEBHOOK_URL"

# Set webhook for Telegram bot
echo "📡 Setting webhook for Telegram bot..."
curl -s -X POST "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
    -d "url=$WEBHOOK_URL" \
    -d "allowed_updates=[\"message\",\"callback_query\"]"

echo ""
echo "🎉 Deployment successful!"
echo "📱 Your Telegram bot is now live and ready to help users find jobs!"
echo "🔗 Webhook URL: $WEBHOOK_URL"
echo ""
echo "Next steps:"
echo "1. Test your bot by sending /start to it on Telegram"
echo "2. Monitor logs in AWS CloudWatch"
echo "3. Customize job scraping parameters if needed"