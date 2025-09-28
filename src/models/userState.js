const AWS = require('aws-sdk');

// Initialize DynamoDB client
const dynamodb = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = process.env.USER_STATE_TABLE || 'job-finder-user-state';

/**
 * User state management for conversation flow
 */
class UserState {
    constructor() {
        this.states = {
            INITIAL: 'initial',
            WAITING_FOR_NAME: 'waiting_for_name',
            WAITING_FOR_EXPERIENCE: 'waiting_for_experience',
            WAITING_FOR_TECH_STACK: 'waiting_for_tech_stack',
            WAITING_FOR_LOCATION: 'waiting_for_location',
            WAITING_FOR_SALARY: 'waiting_for_salary',
            WAITING_FOR_ADDITIONAL_DETAILS: 'waiting_for_additional_details',
            WAITING_FOR_RESUME: 'waiting_for_resume',
            PROCESSING_JOBS: 'processing_jobs',
            COMPLETED: 'completed'
        };
    }

    /**
     * Get user state from DynamoDB
     */
    async getUserState(userId) {
        try {
            const params = {
                TableName: TABLE_NAME,
                Key: { userId: userId.toString() }
            };

            const result = await dynamodb.get(params).promise();
            
            if (result.Item) {
                return result.Item;
            }
            
            // Return default state if user not found
            return this.createDefaultState(userId);
        } catch (error) {
            console.error('Error getting user state:', error);
            return this.createDefaultState(userId);
        }
    }

    /**
     * Update user state in DynamoDB
     */
    async updateUserState(userId, updates) {
        try {
            const currentState = await this.getUserState(userId);
            const updatedState = { ...currentState, ...updates };
            updatedState.lastUpdated = new Date().toISOString();

            const params = {
                TableName: TABLE_NAME,
                Item: updatedState
            };

            await dynamodb.put(params).promise();
            return updatedState;
        } catch (error) {
            console.error('Error updating user state:', error);
            throw error;
        }
    }

    /**
     * Set user's current conversation state
     */
    async setState(userId, state) {
        return await this.updateUserState(userId, { currentState: state });
    }

    /**
     * Set user profile data
     */
    async setProfileData(userId, profileData) {
        return await this.updateUserState(userId, { profile: profileData });
    }

    /**
     * Set resume data
     */
    async setResumeData(userId, resumeData) {
        return await this.updateUserState(userId, { resume: resumeData });
    }

    /**
     * Set job search results
     */
    async setJobResults(userId, jobs) {
        return await this.updateUserState(userId, { 
            jobs: jobs,
            searchTimestamp: new Date().toISOString()
        });
    }

    /**
     * Reset user state
     */
    async resetUserState(userId) {
        const defaultState = this.createDefaultState(userId);
        
        const params = {
            TableName: TABLE_NAME,
            Item: defaultState
        };

        try {
            await dynamodb.put(params).promise();
            return defaultState;
        } catch (error) {
            console.error('Error resetting user state:', error);
            throw error;
        }
    }

    /**
     * Create default user state
     */
    createDefaultState(userId) {
        return {
            userId: userId.toString(),
            currentState: this.states.INITIAL,
            profile: {
                name: null,
                experience: null,
                techStack: null,
                location: null,
                expectedSalary: null,
                additionalDetails: null
            },
            resume: {
                fileId: null,
                fileName: null,
                parsedContent: null,
                skills: [],
                experience: null
            },
            jobs: [],
            searchTimestamp: null,
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
        };
    }

    /**
     * Check if user profile is complete
     */
    isProfileComplete(userState) {
        const profile = userState.profile || {};
        return profile.name && 
               profile.experience && 
               profile.techStack && 
               profile.location;
    }

    /**
     * Get next state in conversation flow
     */
    getNextState(currentState) {
        const stateFlow = {
            [this.states.INITIAL]: this.states.WAITING_FOR_NAME,
            [this.states.WAITING_FOR_NAME]: this.states.WAITING_FOR_EXPERIENCE,
            [this.states.WAITING_FOR_EXPERIENCE]: this.states.WAITING_FOR_TECH_STACK,
            [this.states.WAITING_FOR_TECH_STACK]: this.states.WAITING_FOR_LOCATION,
            [this.states.WAITING_FOR_LOCATION]: this.states.WAITING_FOR_SALARY,
            [this.states.WAITING_FOR_SALARY]: this.states.WAITING_FOR_ADDITIONAL_DETAILS,
            [this.states.WAITING_FOR_ADDITIONAL_DETAILS]: this.states.WAITING_FOR_RESUME,
            [this.states.WAITING_FOR_RESUME]: this.states.PROCESSING_JOBS,
            [this.states.PROCESSING_JOBS]: this.states.COMPLETED
        };

        return stateFlow[currentState] || this.states.INITIAL;
    }

    /**
     * Get state prompt message
     */
    getStatePrompt(state) {
        const prompts = {
            [this.states.WAITING_FOR_NAME]: "What's your full name?",
            [this.states.WAITING_FOR_EXPERIENCE]: "How many years of experience do you have? (e.g., 2.5 years or fresher)",
            [this.states.WAITING_FOR_TECH_STACK]: "What technologies/skills do you work with? (e.g., React, Node.js, Python, etc.)",
            [this.states.WAITING_FOR_LOCATION]: "What location do you prefer to work in? (e.g., Remote, Bangalore, Mumbai, etc.)",
            [this.states.WAITING_FOR_SALARY]: "What's your expected salary range? (e.g., 8-12 LPA, or skip if not specific)",
            [this.states.WAITING_FOR_ADDITIONAL_DETAILS]: "Any additional details you'd like to add? (e.g., preferred company size, domain, etc.) Or type 'skip' to continue.",
            [this.states.WAITING_FOR_RESUME]: "Please upload your resume (PDF or DOC format) or type 'skip' if you don't have one."
        };

        return prompts[state] || "Please provide the requested information.";
    }
}

module.exports = { UserState };