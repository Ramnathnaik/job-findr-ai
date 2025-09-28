const { UserState } = require('../models/userState');
const { ResumeAnalyzer } = require('../services/resumeAnalyzer');
const { JobSearcher } = require('../services/jobSearcher');
const { MatchingEngine } = require('../services/matchingEngine');
const { ResponseFormatter } = require('../utils/responseFormatter');

/**
 * Handles the conversation flow for job search
 */
class ConversationHandler {
    constructor(bot) {
        this.bot = bot;
        this.userState = new UserState();
        this.resumeAnalyzer = new ResumeAnalyzer();
        this.jobSearcher = new JobSearcher();
        this.matchingEngine = new MatchingEngine();
        this.responseFormatter = new ResponseFormatter();
    }

    /**
     * Handle /start command
     */
    async handleStart(message) {
        const chatId = message.chat.id;
        const userId = message.from.id;
        const userName = message.from.first_name || 'there';

        // Reset user state
        await this.userState.resetUserState(userId);

        const welcomeMessage = `
👋 Hello ${userName}! Welcome to the Job Finder AI Bot!

🎯 *What I can do for you:*
• Search for relevant jobs on LinkedIn and Naukri.com
• Analyze your resume to find the best matches
• Provide job match scores based on your profile
• Show you up to 10 highly relevant job opportunities

🚀 *Let's get started!* I'll need to collect some information about you to find the most suitable jobs.

Are you ready to begin your job search?
        `;

        const keyboard = {
            inline_keyboard: [
                [
                    { text: "🚀 Yes, let's start!", callback_data: 'start_job_search' },
                    { text: "❓ Learn more", callback_data: 'learn_more' }
                ]
            ]
        };

        await this.bot.sendMessage(chatId, welcomeMessage, {
            parse_mode: 'Markdown',
            reply_markup: keyboard
        });
    }

    /**
     * Handle callback queries from inline keyboards
     */
    async handleCallback(callbackQuery) {
        const chatId = callbackQuery.message.chat.id;
        const messageId = callbackQuery.message.message_id;
        const data = callbackQuery.data;
        const userId = callbackQuery.from.id;

        switch (data) {
            case 'start_job_search':
                await this.startJobSearchFlow(chatId, userId, messageId);
                break;
            case 'learn_more':
                await this.sendDetailedInfo(chatId, messageId);
                break;
            case 'skip_resume':
                await this.handleSkipResume(chatId, userId);
                break;
            case 'search_jobs':
                await this.initiateJobSearch(chatId, userId);
                break;
            default:
                console.log(`Unknown callback data: ${data}`);
        }
    }

    /**
     * Start the job search conversation flow
     */
    async startJobSearchFlow(chatId, userId, messageId) {
        // Update user state to start collecting information
        await this.userState.setState(userId, this.userState.states.WAITING_FOR_NAME);

        // Edit the previous message
        await this.bot.editMessageText(
            "Great! Let's collect your information step by step.\n\n📝 *Step 1 of 6*\n\nWhat's your full name?",
            {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown'
            }
        );
    }

    /**
     * Send detailed information about the bot
     */
    async sendDetailedInfo(chatId, messageId) {
        const detailedInfo = `
🤖 *Job Finder AI Bot - Detailed Information*

*How it works:*
1️⃣ I collect your basic information (name, experience, skills, location)
2️⃣ You can optionally upload your resume for better matching
3️⃣ I search both LinkedIn and Naukri.com for relevant positions
4️⃣ I analyze each job and provide a match percentage
5️⃣ I present you with the top 10 most relevant opportunities

*Information I collect:*
• Full name
• Years of experience
• Technical skills/stack
• Preferred location
• Expected salary (optional)
• Additional preferences (optional)
• Resume (optional but recommended)

*What you get:*
• Job title and company name
• Job description summary
• Salary range (if mentioned)
• Direct application links
• Match percentage with your profile

Ready to find your dream job?
        `;

        const keyboard = {
            inline_keyboard: [
                [{ text: "🚀 Start Job Search", callback_data: 'start_job_search' }]
            ]
        };

        await this.bot.editMessageText(detailedInfo, {
            chat_id: chatId,
            message_id: messageId,
            parse_mode: 'Markdown',
            reply_markup: keyboard
        });
    }

    /**
     * Handle regular conversation messages
     */
    async handleConversation(message) {
        const chatId = message.chat.id;
        const userId = message.from.id;
        const text = message.text;

        // Get current user state
        const userState = await this.userState.getUserState(userId);
        const currentState = userState.currentState;

        switch (currentState) {
            case this.userState.states.WAITING_FOR_NAME:
                await this.handleNameInput(chatId, userId, text);
                break;
            case this.userState.states.WAITING_FOR_EXPERIENCE:
                await this.handleExperienceInput(chatId, userId, text);
                break;
            case this.userState.states.WAITING_FOR_TECH_STACK:
                await this.handleTechStackInput(chatId, userId, text);
                break;
            case this.userState.states.WAITING_FOR_LOCATION:
                await this.handleLocationInput(chatId, userId, text);
                break;
            case this.userState.states.WAITING_FOR_SALARY:
                await this.handleSalaryInput(chatId, userId, text);
                break;
            case this.userState.states.WAITING_FOR_ADDITIONAL_DETAILS:
                await this.handleAdditionalDetailsInput(chatId, userId, text);
                break;
            case this.userState.states.WAITING_FOR_RESUME:
                if (text.toLowerCase() === 'skip') {
                    await this.handleSkipResume(chatId, userId);
                } else {
                    await this.bot.sendMessage(chatId, "Please upload your resume file or type 'skip' to continue without resume.");
                }
                break;
            default:
                await this.bot.sendMessage(chatId, "I'm not sure what you're looking for. Type /start to begin or /help for assistance.");
        }
    }

    /**
     * Handle name input
     */
    async handleNameInput(chatId, userId, name) {
        // Update profile with name
        const userState = await this.userState.getUserState(userId);
        userState.profile.name = name.trim();
        await this.userState.setProfileData(userId, userState.profile);
        
        // Move to next state
        await this.userState.setState(userId, this.userState.states.WAITING_FOR_EXPERIENCE);

        await this.bot.sendMessage(chatId, 
            `✅ Got it, ${name}!\n\n📝 *Step 2 of 6*\n\nHow many years of experience do you have? (e.g., 2.5 years, 5 years, or fresher)`,
            { parse_mode: 'Markdown' }
        );
    }

    /**
     * Handle experience input
     */
    async handleExperienceInput(chatId, userId, experience) {
        const userState = await this.userState.getUserState(userId);
        userState.profile.experience = experience.trim();
        await this.userState.setProfileData(userId, userState.profile);
        
        await this.userState.setState(userId, this.userState.states.WAITING_FOR_TECH_STACK);

        await this.bot.sendMessage(chatId, 
            `✅ Experience noted: ${experience}\n\n📝 *Step 3 of 6*\n\nWhat technologies/skills do you work with?\n\n💡 *Examples:* React, Node.js, Python, Java, AWS, Docker, etc.`,
            { parse_mode: 'Markdown' }
        );
    }

    /**
     * Handle tech stack input
     */
    async handleTechStackInput(chatId, userId, techStack) {
        const userState = await this.userState.getUserState(userId);
        userState.profile.techStack = techStack.trim();
        await this.userState.setProfileData(userId, userState.profile);
        
        await this.userState.setState(userId, this.userState.states.WAITING_FOR_LOCATION);

        await this.bot.sendMessage(chatId, 
            `✅ Tech stack saved!\n\n📝 *Step 4 of 6*\n\nWhat location do you prefer to work in?\n\n💡 *Examples:* Remote, Bangalore, Mumbai, Hybrid, etc.`,
            { parse_mode: 'Markdown' }
        );
    }

    /**
     * Handle location input
     */
    async handleLocationInput(chatId, userId, location) {
        const userState = await this.userState.getUserState(userId);
        userState.profile.location = location.trim();
        await this.userState.setProfileData(userId, userState.profile);
        
        await this.userState.setState(userId, this.userState.states.WAITING_FOR_SALARY);

        await this.bot.sendMessage(chatId, 
            `✅ Location preference set!\n\n📝 *Step 5 of 6*\n\nWhat's your expected salary range?\n\n💡 *Examples:* 8-12 LPA, 15-20 LPA, or type 'skip' if you prefer not to specify`,
            { parse_mode: 'Markdown' }
        );
    }

    /**
     * Handle salary input
     */
    async handleSalaryInput(chatId, userId, salary) {
        const userState = await this.userState.getUserState(userId);
        userState.profile.expectedSalary = salary.toLowerCase() === 'skip' ? null : salary.trim();
        await this.userState.setProfileData(userId, userState.profile);
        
        await this.userState.setState(userId, this.userState.states.WAITING_FOR_ADDITIONAL_DETAILS);

        await this.bot.sendMessage(chatId, 
            `✅ Salary expectation noted!\n\n📝 *Step 6 of 6*\n\nAny additional details you'd like to add?\n\n💡 *Examples:* Preferred company size, domain (fintech, healthcare, etc.), work culture preferences, or type 'skip'`,
            { parse_mode: 'Markdown' }
        );
    }

    /**
     * Handle additional details input
     */
    async handleAdditionalDetailsInput(chatId, userId, details) {
        const userState = await this.userState.getUserState(userId);
        userState.profile.additionalDetails = details.toLowerCase() === 'skip' ? null : details.trim();
        await this.userState.setProfileData(userId, userState.profile);
        
        await this.userState.setState(userId, this.userState.states.WAITING_FOR_RESUME);

        const keyboard = {
            inline_keyboard: [
                [{ text: "⏭️ Skip Resume Upload", callback_data: 'skip_resume' }]
            ]
        };

        await this.bot.sendMessage(chatId, 
            `✅ Profile information collected!\n\n📄 *Resume Upload (Optional)*\n\nPlease upload your resume (PDF or DOC format) for better job matching, or skip this step.`,
            { 
                parse_mode: 'Markdown',
                reply_markup: keyboard
            }
        );
    }

    /**
     * Handle resume file upload
     */
    async handleResumeUpload(message) {
        const chatId = message.chat.id;
        const userId = message.from.id;
        const document = message.document;

        // Check file type
        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        
        if (!allowedTypes.includes(document.mime_type)) {
            await this.bot.sendMessage(chatId, '❌ Please upload a PDF or DOC/DOCX file.');
            return;
        }

        // Check file size (5MB limit)
        if (document.file_size > 5 * 1024 * 1024) {
            await this.bot.sendMessage(chatId, '❌ File size too large. Please upload a file smaller than 5MB.');
            return;
        }

        try {
            await this.bot.sendMessage(chatId, '📄 Processing your resume...');

            // Download and analyze resume
            const fileLink = await this.bot.getFileLink(document.file_id);
            const resumeData = await this.resumeAnalyzer.analyzeResume(fileLink, document.file_name);

            // Save resume data
            await this.userState.setResumeData(userId, {
                fileId: document.file_id,
                fileName: document.file_name,
                parsedContent: resumeData.content,
                skills: resumeData.skills,
                experience: resumeData.experience
            });

            await this.bot.sendMessage(chatId, '✅ Resume analyzed successfully!');
            await this.initiateJobSearch(chatId, userId);

        } catch (error) {
            console.error('Error processing resume:', error);
            await this.bot.sendMessage(chatId, '❌ Error processing resume. Let me search for jobs with your profile information.');
            await this.initiateJobSearch(chatId, userId);
        }
    }

    /**
     * Handle skipping resume upload
     */
    async handleSkipResume(chatId, userId) {
        await this.bot.sendMessage(chatId, '✅ Proceeding without resume.');
        await this.initiateJobSearch(chatId, userId);
    }

    /**
     * Initiate job search process
     */
    async initiateJobSearch(chatId, userId) {
        await this.userState.setState(userId, this.userState.states.PROCESSING_JOBS);

        const searchingMessage = await this.bot.sendMessage(chatId, 
            '🔍 *Searching for relevant jobs...*\n\n⏳ This may take a moment. I\'m searching through LinkedIn and Naukri.com for the best matches!',
            { parse_mode: 'Markdown' }
        );

        try {
            // Get user data
            const userState = await this.userState.getUserState(userId);
            
            // Search for jobs
            const jobs = await this.jobSearcher.searchJobs({
                profile: userState.profile,
                resume: userState.resume
            });

            // Calculate match scores
            const jobsWithScores = await this.matchingEngine.calculateMatchScores(jobs, userState);

            // Sort by match score and take top 10
            const topJobs = jobsWithScores
                .sort((a, b) => b.matchScore - a.matchScore)
                .slice(0, 10);

            // Save results
            await this.userState.setJobResults(userId, topJobs);
            await this.userState.setState(userId, this.userState.states.COMPLETED);

            // Delete searching message
            await this.bot.deleteMessage(chatId, searchingMessage.message_id);

            // Send results
            await this.sendJobResults(chatId, userId, topJobs);

        } catch (error) {
            console.error('Error searching for jobs:', error);
            await this.bot.editMessageText(
                '❌ Sorry, I encountered an error while searching for jobs. Please try again later.',
                {
                    chat_id: chatId,
                    message_id: searchingMessage.message_id
                }
            );
        }
    }

    /**
     * Send job search results
     */
    async sendJobResults(chatId, userId, jobs) {
        const userState = await this.userState.getUserState(userId);
        const userName = userState.profile.name;

        if (jobs.length === 0) {
            await this.bot.sendMessage(chatId, 
                `😔 Sorry ${userName}, I couldn't find any jobs matching your criteria at the moment. Try adjusting your search parameters or check back later.`
            );
            return;
        }

        // Send summary
        let summaryMessage;
        if (jobs.length >= 8) {
            summaryMessage = `🎉 *Great news ${userName}!* I found ${jobs.length} relevant job opportunities for you:`;
        } else if (jobs.length >= 5) {
            summaryMessage = `👍 *Good news ${userName}!* I found ${jobs.length} relevant job opportunities for you:`;
        } else if (jobs.length >= 2) {
            summaryMessage = `✅ *${userName}*, I found ${jobs.length} job opportunities that match your profile:`;
        } else {
            summaryMessage = `💼 *${userName}*, I found ${jobs.length} job opportunity for you:`;
        }
        
        summaryMessage += `\n\n📊 *Search Results Summary*\n• Total jobs found: ${jobs.length}\n• Average match score: ${Math.round(jobs.reduce((sum, job) => sum + job.matchScore, 0) / jobs.length)}%\n\nHere are your matches:`;
        
        await this.bot.sendMessage(chatId, summaryMessage, { parse_mode: 'Markdown' });

        // Send each job
        for (let i = 0; i < jobs.length; i++) {
            const job = jobs[i];
            const jobMessage = this.responseFormatter.formatJobResult(job, i + 1);
            
            await this.bot.sendMessage(chatId, jobMessage, { 
                parse_mode: 'Markdown',
                disable_web_page_preview: true
            });

            // Small delay to avoid rate limiting
            if (i < jobs.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }

        // Send follow-up options
        const keyboard = {
            inline_keyboard: [
                [
                    { text: "🔍 Search Again", callback_data: 'start_job_search' },
                    { text: "❓ Get Help", callback_data: 'learn_more' }
                ]
            ]
        };

        await this.bot.sendMessage(chatId, 
            '🎯 *That\'s all!* I hope you find these opportunities helpful. Good luck with your job search!\n\nFeel free to start a new search anytime.',
            { 
                parse_mode: 'Markdown',
                reply_markup: keyboard
            }
        );
    }

    /**
     * Handle reset command
     */
    async handleReset(message) {
        const chatId = message.chat.id;
        const userId = message.from.id;

        await this.userState.resetUserState(userId);
        await this.bot.sendMessage(chatId, '🔄 Your session has been reset. Type /start to begin a new job search!');
    }
}

module.exports = { ConversationHandler };