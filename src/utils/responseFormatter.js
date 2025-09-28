/**
 * Response formatter for formatting job results and bot messages
 */
class ResponseFormatter {
    constructor() {
        this.emojis = {
            match: {
                high: '🎯',      // 80%+
                medium: '✅',    // 60-79%
                low: '🟡'        // <60%
            },
            platform: {
                LinkedIn: '🔗',
                Naukri: '💼'
            },
            info: {
                salary: '💰',
                location: '📍',
                experience: '⏱️',
                posted: '📅',
                company: '🏢',
                apply: '🚀',
                skills: '🛠️'
            }
        };
    }

    /**
     * Format a job result for display
     */
    formatJobResult(job, position) {
        const matchEmoji = this.getMatchEmoji(job.matchScore);
        const platformEmoji = this.emojis.platform[job.platform] || '💼';
        
        let message = `${matchEmoji} *${position}. ${this.escapeMarkdown(job.title)}*\n`;
        message += `${this.emojis.info.company} ${this.escapeMarkdown(job.company)} ${platformEmoji}\n`;
        message += `${this.emojis.info.location} ${this.escapeMarkdown(job.location)}\n`;
        
        if (job.salary && job.salary !== 'Not disclosed') {
            message += `${this.emojis.info.salary} ${job.salary}\n`;
        }
        
        if (job.postedDate) {
            message += `${this.emojis.info.posted} ${job.postedDate}\n`;
        }
        
        // Match score with breakdown
        message += `\n📊 *Match Score: ${job.matchScore}%*\n`;
        
        if (job.matchBreakdown) {
            const breakdown = this.formatMatchBreakdown(job.matchBreakdown);
            message += breakdown;
        }
        
        // Job description (truncated)
        if (job.description) {
            const truncatedDesc = this.truncateText(job.description, 200);
            message += `\n📝 *Description:*\n${truncatedDesc}\n`;
        }
        
        // Requirements if available
        if (job.requirements && job.requirements.length > 0) {
            message += `\n${this.emojis.info.skills} *Key Requirements:* ${job.requirements.slice(0, 5).join(', ')}\n`;
        }
        
        // Apply button
        if (job.url && job.url !== '#' && job.url.startsWith('http')) {
            message += `\n${this.emojis.info.apply} [Apply Here](${job.url})\n`;
        }
        
        message += '\n' + '─'.repeat(30) + '\n';
        
        return message;
    }

    /**
     * Get match emoji based on score
     */
    getMatchEmoji(score) {
        if (score >= 80) return this.emojis.match.high;
        if (score >= 60) return this.emojis.match.medium;
        return this.emojis.match.low;
    }

    /**
     * Format match score breakdown
     */
    formatMatchBreakdown(breakdown) {
        let message = '';
        
        const categories = [
            { key: 'skills', label: 'Skills', emoji: '🛠️' },
            { key: 'experience', label: 'Experience', emoji: '⏱️' },
            { key: 'location', label: 'Location', emoji: '📍' },
            { key: 'salary', label: 'Salary', emoji: '💰' }
        ];
        
        categories.forEach(category => {
            if (breakdown[category.key] !== undefined) {
                const score = breakdown[category.key];
                const bar = this.createProgressBar(score);
                message += `${category.emoji} ${category.label}: ${bar} ${score}%\n`;
            }
        });
        
        return message;
    }

    /**
     * Create a visual progress bar
     */
    createProgressBar(percentage, length = 8) {
        const filled = Math.round((percentage / 100) * length);
        const empty = length - filled;
        
        const filledChar = '█';
        const emptyChar = '░';
        
        return filledChar.repeat(filled) + emptyChar.repeat(empty);
    }

    /**
     * Truncate text to specified length
     */
    truncateText(text, maxLength) {
        if (!text || text.length <= maxLength) return text;
        
        // Find the last complete word within the limit
        const truncated = text.substring(0, maxLength);
        const lastSpace = truncated.lastIndexOf(' ');
        
        if (lastSpace > maxLength * 0.8) { // Only cut at word boundary if it's not too early
            return truncated.substring(0, lastSpace) + '...';
        }
        
        return truncated + '...';
    }

    /**
     * Format user profile summary
     */
    formatProfileSummary(profile, resume) {
        let message = '👤 *Your Profile Summary*\n\n';
        
        if (profile.name) {
            message += `📝 *Name:* ${profile.name}\n`;
        }
        
        if (profile.experience) {
            message += `⏱️ *Experience:* ${profile.experience}\n`;
        }
        
        if (profile.techStack) {
            message += `🛠️ *Tech Stack:* ${profile.techStack}\n`;
        }
        
        if (profile.location) {
            message += `📍 *Location:* ${profile.location}\n`;
        }
        
        if (profile.expectedSalary) {
            message += `💰 *Expected Salary:* ${profile.expectedSalary}\n`;
        }
        
        if (profile.additionalDetails) {
            message += `📋 *Additional Details:* ${profile.additionalDetails}\n`;
        }
        
        if (resume && resume.fileName) {
            message += `📄 *Resume:* ${resume.fileName}\n`;
            
            if (resume.skills && resume.skills.length > 0) {
                const topSkills = resume.skills.slice(0, 10).join(', ');
                message += `🎯 *Extracted Skills:* ${topSkills}\n`;
            }
        }
        
        return message;
    }

    /**
     * Format search criteria for confirmation
     */
    formatSearchCriteria(searchParams) {
        let message = '🔍 *Search Criteria*\n\n';
        
        if (searchParams.keywords && searchParams.keywords.length > 0) {
            message += `🔑 *Keywords:* ${searchParams.keywords.join(', ')}\n`;
        }
        
        if (searchParams.title) {
            message += `💼 *Job Title:* ${searchParams.title}\n`;
        }
        
        if (searchParams.location) {
            message += `📍 *Location:* ${searchParams.location}\n`;
        }
        
        if (searchParams.experience !== undefined && searchParams.experience !== null) {
            message += `⏱️ *Experience:* ${searchParams.experience} years\n`;
        }
        
        if (searchParams.salary) {
            message += `💰 *Salary:* ${searchParams.salary}\n`;
        }
        
        return message;
    }

    /**
     * Format error message with helpful suggestions
     */
    formatErrorMessage(error, context = '') {
        let message = '❌ *Oops! Something went wrong*\n\n';
        
        if (error.message) {
            message += `*Error:* ${error.message}\n\n`;
        }
        
        message += '*What you can do:*\n';
        message += '• Try again in a moment\n';
        message += '• Check your internet connection\n';
        message += '• Use /reset to start over\n';
        message += '• Contact support if the issue persists\n\n';
        
        if (context) {
            message += `*Context:* ${context}\n`;
        }
        
        return message;
    }

    /**
     * Format skill match details
     */
    formatSkillMatchDetails(userSkills, jobSkills, matchedSkills) {
        let message = '🛠️ *Skills Analysis*\n\n';
        
        if (matchedSkills && matchedSkills.length > 0) {
            message += `✅ *Matched Skills (${matchedSkills.length}):*\n`;
            matchedSkills.forEach(skill => {
                message += `• ${skill}\n`;
            });
            message += '\n';
        }
        
        const unmatchedJobSkills = jobSkills.filter(skill => 
            !matchedSkills.some(matched => matched.toLowerCase().includes(skill.toLowerCase()))
        );
        
        if (unmatchedJobSkills.length > 0) {
            message += `🎯 *Skills to Learn (${unmatchedJobSkills.length}):*\n`;
            unmatchedJobSkills.forEach(skill => {
                message += `• ${skill}\n`;
            });
            message += '\n';
        }
        
        const additionalSkills = userSkills.filter(skill => 
            !jobSkills.some(jobSkill => jobSkill.toLowerCase().includes(skill.toLowerCase()))
        );
        
        if (additionalSkills.length > 0 && additionalSkills.length <= 10) {
            message += `⭐ *Your Additional Skills:*\n`;
            additionalSkills.slice(0, 10).forEach(skill => {
                message += `• ${skill}\n`;
            });
        }
        
        return message;
    }

    /**
     * Format search statistics
     */
    formatSearchStats(jobs, searchTime) {
        let message = '📊 *Search Statistics*\n\n';
        
        message += `🔢 *Total Jobs Found:* ${jobs.length}\n`;
        
        if (jobs.length > 0) {
            const avgScore = Math.round(jobs.reduce((sum, job) => sum + job.matchScore, 0) / jobs.length);
            message += `📈 *Average Match Score:* ${avgScore}%\n`;
            
            const highMatches = jobs.filter(job => job.matchScore >= 80).length;
            const mediumMatches = jobs.filter(job => job.matchScore >= 60 && job.matchScore < 80).length;
            const lowMatches = jobs.filter(job => job.matchScore < 60).length;
            
            message += `🎯 *High Matches (80%+):* ${highMatches}\n`;
            message += `✅ *Good Matches (60-79%):* ${mediumMatches}\n`;
            message += `🟡 *Fair Matches (<60%):* ${lowMatches}\n`;
            
            // Platform breakdown
            const platforms = {};
            jobs.forEach(job => {
                platforms[job.platform] = (platforms[job.platform] || 0) + 1;
            });
            
            message += '\n*Platform Distribution:*\n';
            Object.keys(platforms).forEach(platform => {
                const emoji = this.emojis.platform[platform] || '💼';
                message += `${emoji} ${platform}: ${platforms[platform]} jobs\n`;
            });
        }
        
        if (searchTime) {
            message += `\n⏱️ *Search Time:* ${searchTime}ms\n`;
        }
        
        return message;
    }

    /**
     * Format tips for improving job matches
     */
    formatImprovementTips(userProfile, lowScoringJobs) {
        let message = '💡 *Tips to Improve Your Matches*\n\n';
        
        if (lowScoringJobs && lowScoringJobs.length > 0) {
            // Analyze common missing skills
            const missingSkills = new Set();
            lowScoringJobs.forEach(job => {
                if (job.requirements) {
                    job.requirements.forEach(req => missingSkills.add(req.toLowerCase()));
                }
            });
            
            if (missingSkills.size > 0) {
                message += '🎯 *Consider Learning These Skills:*\n';
                Array.from(missingSkills).slice(0, 8).forEach(skill => {
                    message += `• ${skill}\n`;
                });
                message += '\n';
            }
        }
        
        message += '📈 *General Tips:*\n';
        message += '• Keep your skills updated\n';
        message += '• Consider remote opportunities\n';
        message += '• Highlight relevant experience\n';
        message += '• Customize applications for each role\n';
        message += '• Network within your industry\n';
        
        return message;
    }

    /**
     * Escape markdown characters for Telegram
     */
    escapeMarkdown(text) {
        if (!text) return '';
        
        // Escape markdown characters that could break formatting
        return text
            .replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&')
            .trim();
    }

    /**
     * Clean and validate text for Telegram
     */
    cleanTextForTelegram(text) {
        if (!text) return '';
        
        // Remove or replace problematic characters
        return text
            .replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&') // Escape markdown characters
            .replace(/\n{3,}/g, '\n\n') // Limit consecutive newlines
            .trim();
    }

    /**
     * Format match score with color indicators
     */
    getScoreIndicator(score) {
        if (score >= 90) return '🟢 Excellent';
        if (score >= 80) return '🔵 Very Good';
        if (score >= 70) return '🟡 Good';
        if (score >= 60) return '🟠 Fair';
        return '🔴 Needs Work';
    }
}

module.exports = { ResponseFormatter };