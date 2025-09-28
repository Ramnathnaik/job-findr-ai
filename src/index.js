const TelegramBot = require('node-telegram-bot-api');
const { ConversationHandler } = require('./handlers/conversationHandler');
const { UserState } = require('./models/userState');
const { ResponseFormatter } = require('./utils/responseFormatter');

// Environment variables
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const WEBHOOK_URL = process.env.WEBHOOK_URL;

// Initialize bot
const bot = new TelegramBot(BOT_TOKEN);
const conversationHandler = new ConversationHandler(bot);
const userState = new UserState();

/**
 * AWS Lambda handler function
 */
exports.handler = async (event, context) => {
    console.log('Received event:', JSON.stringify(event, null, 2));
    
    try {
        // Parse the Telegram update
        const body = JSON.parse(event.body);
        
        if (body.message || body.callback_query) {
            await processUpdate(body);
        }
        
        return {
            statusCode: 200,
            body: JSON.stringify({ message: 'OK' })
        };
    } catch (error) {
        console.error('Error processing update:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Internal Server Error' })
        };
    }
};

/**
 * Process incoming Telegram update
 */
async function processUpdate(update) {
    try {
        if (update.message) {
            await handleMessage(update.message);
        } else if (update.callback_query) {
            await handleCallbackQuery(update.callback_query);
        }
    } catch (error) {
        console.error('Error in processUpdate:', error);
        
        // Send error message to user if possible
        const chatId = update.message?.chat?.id || update.callback_query?.message?.chat?.id;
        if (chatId) {
            await bot.sendMessage(chatId, '❌ Sorry, something went wrong. Please try again.');
        }
    }
}

/**
 * Handle incoming messages
 */
async function handleMessage(message) {
    const chatId = message.chat.id;
    const userId = message.from.id;
    const text = message.text;
    
    console.log(`Received message from ${userId}: ${text}`);
    
    // Handle commands
    if (text?.startsWith('/')) {
        await handleCommand(message);
        return;
    }
    
    // Handle document uploads
    if (message.document) {
        await conversationHandler.handleResumeUpload(message);
        return;
    }
    
    // Handle conversation flow
    await conversationHandler.handleConversation(message);
}

/**
 * Handle callback queries (inline keyboard responses)
 */
async function handleCallbackQuery(callbackQuery) {
    const chatId = callbackQuery.message.chat.id;
    const messageId = callbackQuery.message.message_id;
    const data = callbackQuery.data;
    
    console.log(`Received callback query: ${data}`);
    
    await conversationHandler.handleCallback(callbackQuery);
    
    // Answer the callback query
    await bot.answerCallbackQuery(callbackQuery.id);
}

/**
 * Handle bot commands
 */
async function handleCommand(message) {
    const chatId = message.chat.id;
    const command = message.text.split(' ')[0];
    
    switch (command) {
        case '/start':
            await conversationHandler.handleStart(message);
            break;
            
        case '/help':
            await sendHelpMessage(chatId);
            break;
            
        case '/reset':
            await conversationHandler.handleReset(message);
            break;
            
        default:
            await bot.sendMessage(chatId, '❓ Unknown command. Type /help for available commands.');
    }
}

/**
 * Send help message
 */
async function sendHelpMessage(chatId) {
    const helpText = `
🤖 *Job Finder AI Bot Help*

*Available Commands:*
/start - Start the job search process
/help - Show this help message
/reset - Reset your current session

*How it works:*
1. I'll ask for your details (name, experience, tech stack, etc.)
2. You can upload your resume (PDF or DOC format)
3. I'll analyze your profile and search for relevant jobs
4. I'll show you up to 10 matching jobs with match scores

*Supported Job Portals:*
• LinkedIn
• Naukri.com

Feel free to start by typing /start! 🚀
    `;
    
    await bot.sendMessage(chatId, helpText, { parse_mode: 'Markdown' });
}

// Set webhook URL (for deployment)
if (WEBHOOK_URL && process.env.NODE_ENV === 'production') {
    bot.setWebHook(`${WEBHOOK_URL}/webhook`);
}