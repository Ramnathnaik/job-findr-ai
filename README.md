# Job Finder AI Bot 🤖💼

A sophisticated Telegram bot that helps users find relevant job opportunities from LinkedIn and Naukri.com using AI-powered matching algorithms. Built with Node.js and deployed on AWS Lambda for scalability and cost-effectiveness.

## 🌟 Features

### Core Functionality
- **Multi-Platform Job Search**: Searches both LinkedIn and Naukri.com simultaneously
- **AI-Powered Matching**: Uses natural language processing to calculate job match scores
- **Resume Analysis**: Automatically extracts skills and experience from uploaded resumes (PDF/DOC)
- **Interactive Conversation Flow**: Guides users through a structured data collection process
- **Smart Filtering**: Filters jobs based on experience, location, salary, and technical skills

### User Experience
- **Step-by-Step Guidance**: Clear 6-step process to collect user preferences
- **Real-Time Progress**: Shows progress indicators during job search
- **Detailed Job Cards**: Rich job information with match percentages
- **Interactive Buttons**: Easy navigation with inline keyboards
- **Resume Upload**: Optional resume upload for better matching

### Technical Features
- **Serverless Architecture**: AWS Lambda for automatic scaling
- **State Management**: DynamoDB for persistent conversation state
- **Web Scraping**: Robust scraping with fallback mechanisms
- **Error Handling**: Comprehensive error handling and user feedback
- **Rate Limiting**: Built-in protection against API limits

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Telegram Bot  │ -> │   API Gateway   │ -> │  Lambda Function│
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                       │
                        ┌─────────────────┐    ┌─────────────────┐
                        │   DynamoDB      │ <- │  Job Scrapers   │
                        │  (User State)   │    │ (LinkedIn/Naukri)│
                        └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- AWS CLI configured with appropriate permissions
- AWS SAM CLI installed
- A Telegram Bot Token (from @BotFather)

### 1. Clone and Setup
```bash
git clone <your-repo-url>
cd job-findr-ai
npm install
```

### 2. Create Telegram Bot
1. Message @BotFather on Telegram
2. Use `/newbot` command
3. Follow instructions to get your bot token
4. Save the token securely

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 4. Deploy to AWS
```bash
chmod +x deploy.sh
./deploy.sh
```

The deployment script will:
- Build the application
- Deploy to AWS using SAM
- Set up all required AWS resources
- Configure the Telegram webhook

### 5. Test Your Bot
1. Find your bot on Telegram
2. Send `/start` to begin
3. Follow the interactive flow

## 📋 User Flow

### 1. Welcome & Introduction
- Greets user with welcome message
- Explains bot capabilities
- Offers "Start" or "Learn More" options

### 2. Data Collection (6 Steps)
1. **Name**: Full name collection
2. **Experience**: Years of experience or "fresher"
3. **Tech Stack**: Technologies and skills
4. **Location**: Preferred work location
5. **Salary**: Expected salary range (optional)
6. **Additional Details**: Extra preferences (optional)

### 3. Resume Upload (Optional)
- Supports PDF, DOC, DOCX formats
- Extracts skills and experience automatically
- Enhances job matching accuracy

### 4. Job Search & Analysis
- Searches LinkedIn and Naukri.com
- Calculates match scores using AI algorithms
- Ranks jobs by relevance

### 5. Results Presentation
- Shows top 10 most relevant jobs
- Displays match scores with breakdowns
- Provides direct application links
- Offers search statistics

## 🔧 Configuration

### Environment Variables
```bash
# Required
TELEGRAM_BOT_TOKEN=your_bot_token_here
WEBHOOK_URL=https://your-api-gateway-url/webhook
USER_STATE_TABLE=job-finder-user-state

# Optional
AWS_REGION=us-east-1
NODE_ENV=production
REQUEST_TIMEOUT=30000
MAX_JOBS_PER_SEARCH=10
```

### AWS Resources Created
- **Lambda Function**: Main bot logic
- **API Gateway**: Webhook endpoint
- **DynamoDB Table**: User state storage
- **CloudWatch Logs**: Application logs
- **IAM Roles**: Required permissions

## 🧠 AI Matching Algorithm

The bot uses a sophisticated matching algorithm that considers:

### Match Criteria & Weights
- **Skills Match (40%)**: Compares user skills with job requirements
- **Experience Match (25%)**: Evaluates experience level compatibility
- **Location Match (15%)**: Considers location preferences
- **Salary Match (10%)**: Compares salary expectations
- **Description Match (10%)**: Analyzes job description relevance

### Score Calculation
- **90-100%**: 🟢 Excellent match
- **80-89%**: 🔵 Very good match
- **70-79%**: 🟡 Good match
- **60-69%**: 🟠 Fair match
- **<60%**: 🔴 Needs improvement

## 📊 Job Data Sources

### LinkedIn Integration
- Public job search API
- Supports experience level filtering
- Location-based search
- Real-time job data

### Naukri.com Integration
- Web scraping with multiple fallbacks
- Indian job market focus
- Salary range extraction
- Company information

## 🛡️ Error Handling & Reliability

### Robust Error Handling
- Graceful fallback mechanisms
- User-friendly error messages
- Automatic retry logic
- Comprehensive logging

### Rate Limiting Protection
- Request throttling
- Concurrent request limits
- Timeout management
- Resource optimization

## 📱 Bot Commands

- `/start` - Start the job search process
- `/help` - Show help information
- `/reset` - Reset current session

## 🔒 Security & Privacy

### Data Protection
- User data encrypted in transit
- Temporary state storage
- No sensitive data persistence
- GDPR-compliant design

### Security Features
- Input validation and sanitization
- XSS protection
- Rate limiting
- Secure webhook validation

## 🚀 Deployment Options

### AWS Lambda (Recommended)
- Serverless and cost-effective
- Automatic scaling
- Built-in monitoring
- Easy maintenance

### Local Development
```bash
npm start
# Bot runs locally with webhook tunneling
```

### Docker Deployment
```bash
docker build -t job-finder-ai .
docker run -p 3000:3000 job-finder-ai
```

## 📈 Monitoring & Analytics

### CloudWatch Metrics
- Function duration
- Error rates
- Invocation count
- Memory usage

### Custom Logging
- User interactions
- Search performance
- Match accuracy
- Error tracking

## 🛠️ Development

### Project Structure
```
job-findr-ai/
├── src/
│   ├── index.js                 # Main Lambda handler
│   ├── handlers/
│   │   └── conversationHandler.js
│   ├── models/
│   │   └── userState.js
│   ├── services/
│   │   ├── jobSearcher.js
│   │   ├── resumeAnalyzer.js
│   │   ├── matchingEngine.js
│   │   └── scrapers/
│   │       ├── linkedinScraper.js
│   │       └── naukriScraper.js
│   └── utils/
│       └── responseFormatter.js
├── template.yaml            # SAM deployment template
├── package.json
└── deploy.sh               # Deployment script
```

### Adding New Job Platforms

1. Create new scraper in `src/services/scrapers/`
2. Implement required methods:
   - `searchJobs(searchParams)`
   - `buildSearchUrl(params)`
   - `extractJobFromCard(element)`
3. Add to `JobSearcher` class
4. Update configuration

### Customizing Match Algorithm

Modify weights in `src/services/matchingEngine.js`:
```javascript
this.weights = {
    skills: 0.4,      // Adjust importance
    experience: 0.25,
    location: 0.15,
    salary: 0.1,
    description: 0.1
};
```

## 🧪 Testing

### Unit Tests
```bash
npm test
```

### Integration Testing
```bash
# Test individual components
npm run test:scrapers
npm run test:matching
```

### Manual Testing
1. Deploy to staging environment
2. Test complete user flows
3. Verify job search accuracy
4. Check error handling

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

### Development Guidelines
- Follow ESLint configuration
- Add JSDoc comments for functions
- Handle errors gracefully
- Update documentation

## 🐛 Troubleshooting

### Common Issues

**Bot not responding**
- Check webhook URL is set correctly
- Verify Lambda function is deployed
- Check CloudWatch logs for errors

**Job search failing**
- Check internet connectivity
- Verify scraper selectors are current
- Check for rate limiting

**Resume upload not working**
- Verify file size < 5MB
- Check supported formats (PDF, DOC, DOCX)
- Ensure proper file permissions

### Debug Commands
```bash
# Check webhook status
curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"

# View Lambda logs
aws logs tail /aws/lambda/job-finder-function --follow

# Check DynamoDB table
aws dynamodb scan --table-name job-finder-user-state
```

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Support

For support and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review CloudWatch logs for errors

## 🎯 Roadmap

### Upcoming Features
- [ ] More job platforms (Indeed, Glassdoor)
- [ ] Advanced filters (company size, remote work)
- [ ] Job alerts and notifications
- [ ] Interview preparation tips
- [ ] Salary negotiation guidance
- [ ] Career path recommendations

### Technical Improvements
- [ ] GraphQL API integration
- [ ] Machine learning for better matching
- [ ] Real-time job updates
- [ ] Advanced analytics dashboard
- [ ] Multi-language support

## 📞 Contact

For business inquiries or technical questions, please reach out through GitHub issues or create a discussion.

---

**Happy Job Hunting! 🎉**