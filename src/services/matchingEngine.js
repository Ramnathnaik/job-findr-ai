// Using simple string matching instead of heavy NLP libraries

/**
 * Matching engine for calculating how well a user's profile matches job requirements
 */
class MatchingEngine {
    constructor() {
        this.weights = {
            skills: 0.4,           // 40% - Most important
            experience: 0.25,      // 25% - Very important
            location: 0.15,        // 15% - Important for some
            salary: 0.1,           // 10% - Less critical for matching
            description: 0.1       // 10% - Content similarity
        };
        
        // Using simple string processing
    }

    /**
     * Calculate match scores for all jobs
     */
    async calculateMatchScores(jobs, userState) {
        console.log('Calculating match scores for', jobs.length, 'jobs');
        
        const profile = userState.profile;
        const resume = userState.resume;
        
        return jobs.map(job => ({
            ...job,
            matchScore: this.calculateJobMatchScore(job, profile, resume),
            matchBreakdown: this.getMatchBreakdown(job, profile, resume)
        }));
    }

    /**
     * Calculate overall match score for a single job
     */
    calculateJobMatchScore(job, profile, resume) {
        const scores = {
            skills: this.calculateSkillsMatch(job, profile, resume),
            experience: this.calculateExperienceMatch(job, profile, resume),
            location: this.calculateLocationMatch(job, profile),
            salary: this.calculateSalaryMatch(job, profile),
            description: this.calculateDescriptionMatch(job, profile, resume)
        };

        // Calculate weighted score
        let totalScore = 0;
        Object.keys(this.weights).forEach(key => {
            totalScore += scores[key] * this.weights[key];
        });

        return Math.min(Math.round(totalScore), 100); // Cap at 100%
    }

    /**
     * Get detailed match breakdown
     */
    getMatchBreakdown(job, profile, resume) {
        return {
            skills: this.calculateSkillsMatch(job, profile, resume),
            experience: this.calculateExperienceMatch(job, profile, resume),
            location: this.calculateLocationMatch(job, profile),
            salary: this.calculateSalaryMatch(job, profile),
            description: this.calculateDescriptionMatch(job, profile, resume)
        };
    }

    /**
     * Calculate skills match score
     */
    calculateSkillsMatch(job, profile, resume) {
        const userSkills = this.getUserSkills(profile, resume);
        const jobSkills = this.extractJobSkills(job);

        if (userSkills.length === 0 || jobSkills.length === 0) {
            return 50; // Neutral score if no skills data
        }

        let matches = 0;
        let totalJobSkills = jobSkills.length;

        jobSkills.forEach(jobSkill => {
            const hasMatch = userSkills.some(userSkill => 
                this.isSkillMatch(userSkill, jobSkill)
            );
            if (hasMatch) matches++;
        });

        // Bonus for having more skills than required
        const skillsRatio = userSkills.length / Math.max(jobSkills.length, 1);
        const bonus = skillsRatio > 1.5 ? 5 : 0;

        return Math.min(Math.round((matches / totalJobSkills) * 100) + bonus, 100);
    }

    /**
     * Calculate experience match score
     */
    calculateExperienceMatch(job, profile, resume) {
        const userExperience = this.getUserExperience(profile, resume);
        const jobExperience = this.extractJobExperience(job);

        if (userExperience === null && jobExperience === null) {
            return 70; // Neutral score if no experience data
        }

        if (userExperience === null) return 60;
        if (jobExperience === null) return 80;

        // Perfect match
        if (userExperience === jobExperience) return 100;

        // Calculate score based on experience difference
        const experienceDiff = Math.abs(userExperience - jobExperience);
        
        if (userExperience >= jobExperience) {
            // User has more experience - good but not perfect
            if (experienceDiff <= 1) return 95;
            if (experienceDiff <= 2) return 85;
            if (experienceDiff <= 3) return 75;
            return 65; // Much more experience
        } else {
            // User has less experience
            if (experienceDiff <= 0.5) return 90;
            if (experienceDiff <= 1) return 75;
            if (experienceDiff <= 2) return 60;
            if (experienceDiff <= 3) return 40;
            return 20; // Much less experience
        }
    }

    /**
     * Calculate location match score
     */
    calculateLocationMatch(job, profile) {
        const userLocation = profile.location?.toLowerCase().trim();
        const jobLocation = job.location?.toLowerCase().trim();

        if (!userLocation || !jobLocation) {
            return 75; // Neutral score if no location data
        }

        // Remote work preference
        if (userLocation.includes('remote') || jobLocation.includes('remote')) {
            return userLocation.includes('remote') && jobLocation.includes('remote') ? 100 : 80;
        }

        // Exact match
        if (userLocation === jobLocation) return 100;

        // City-level match
        const userCity = this.extractCity(userLocation);
        const jobCity = this.extractCity(jobLocation);

        if (userCity && jobCity && userCity === jobCity) {
            return 95;
        }

        // Check if locations are in the same region/state
        const commonRegions = this.getCommonRegions(userLocation, jobLocation);
        if (commonRegions.length > 0) {
            return 70;
        }

        // Simple location similarity check
        if (userLocation.includes(jobLocation) || jobLocation.includes(userLocation)) {
            return 70;
        }

        return 30; // No location match
    }

    /**
     * Calculate salary match score
     */
    calculateSalaryMatch(job, profile) {
        const userSalary = this.parseSalary(profile.expectedSalary);
        const jobSalary = this.parseSalary(job.salary);

        if (!userSalary || !jobSalary) {
            return 75; // Neutral score if no salary data
        }

        const userMin = userSalary.min;
        const userMax = userSalary.max;
        const jobMin = jobSalary.min;
        const jobMax = jobSalary.max;

        // Check for overlap
        if (userMax >= jobMin && userMin <= jobMax) {
            // Calculate overlap percentage
            const overlapMin = Math.max(userMin, jobMin);
            const overlapMax = Math.min(userMax, jobMax);
            const overlapSize = overlapMax - overlapMin;
            const userRangeSize = userMax - userMin;
            const overlapRatio = overlapSize / userRangeSize;
            
            return Math.round(70 + (overlapRatio * 30)); // 70-100% range
        }

        // No overlap - check how far apart they are
        const distance = Math.min(
            Math.abs(userMin - jobMax),
            Math.abs(userMax - jobMin)
        );

        const averageUserSalary = (userMin + userMax) / 2;
        const distanceRatio = distance / averageUserSalary;

        if (distanceRatio < 0.2) return 60; // Close
        if (distanceRatio < 0.4) return 40; // Somewhat close
        return 20; // Far apart
    }

    /**
     * Calculate description similarity score
     */
    calculateDescriptionMatch(job, profile, resume) {
        const jobText = (job.description || '').toLowerCase();
        const userText = this.getUserText(profile, resume).toLowerCase();

        if (!jobText || !userText) {
            return 60; // Neutral score if no description data
        }

        // Extract keywords from both texts
        const jobKeywords = this.extractKeywords(jobText);
        const userKeywords = this.extractKeywords(userText);

        if (jobKeywords.length === 0 || userKeywords.length === 0) {
            return 60;
        }

        // Calculate keyword overlap
        let matches = 0;
        jobKeywords.forEach(jobKeyword => {
            const hasMatch = userKeywords.some(userKeyword => 
                userKeyword.includes(jobKeyword) || 
                jobKeyword.includes(userKeyword)
            );
            if (hasMatch) matches++;
        });

        return Math.round((matches / jobKeywords.length) * 100);
    }

    /**
     * Get combined user skills from profile and resume
     */
    getUserSkills(profile, resume) {
        const skills = [];
        
        if (profile.techStack) {
            const techSkills = profile.techStack
                .toLowerCase()
                .split(/[,\s+&|/\\-]+/)
                .map(s => s.trim())
                .filter(s => s.length > 1);
            skills.push(...techSkills);
        }
        
        if (resume?.skills) {
            skills.push(...resume.skills.map(s => s.toLowerCase()));
        }
        
        return [...new Set(skills)];
    }

    /**
     * Extract skills from job description
     */
    extractJobSkills(job) {
        const text = `${job.title} ${job.description}`.toLowerCase();
        const commonSkills = [
            'javascript', 'python', 'java', 'react', 'angular', 'vue', 'node.js', 'express',
            'html', 'css', 'sql', 'mongodb', 'mysql', 'postgresql', 'aws', 'azure', 'docker',
            'kubernetes', 'git', 'linux', 'agile', 'scrum', 'rest api', 'graphql'
        ];
        
        const foundSkills = [];
        commonSkills.forEach(skill => {
            const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
            if (regex.test(text)) {
                foundSkills.push(skill);
            }
        });
        
        return foundSkills;
    }

    /**
     * Get user experience from profile and resume
     */
    getUserExperience(profile, resume) {
        if (resume?.experience && typeof resume.experience === 'number') {
            return resume.experience;
        }
        
        if (profile.experience) {
            const exp = this.parseExperience(profile.experience);
            if (exp !== null) return exp;
        }
        
        return null;
    }

    /**
     * Extract required experience from job
     */
    extractJobExperience(job) {
        const text = `${job.title} ${job.description}`.toLowerCase();
        
        const patterns = [
            /(\d+)[\s\-\+]*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp)/gi,
            /experience.*?(\d+)[\s\-]*(?:years?|yrs?)/gi,
            /(\d+)[\s\-\+]*(?:years?|yrs?)\s*(?:minimum|required|needed)/gi,
            /minimum.*?(\d+)[\s\-]*(?:years?|yrs?)/gi
        ];
        
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                const years = parseInt(match[1]);
                if (!isNaN(years) && years <= 30) {
                    return years;
                }
            }
        }
        
        return null;
    }

    /**
     * Check if two skills match (with fuzzy matching)
     */
    isSkillMatch(userSkill, jobSkill) {
        userSkill = userSkill.toLowerCase().trim();
        jobSkill = jobSkill.toLowerCase().trim();
        
        if (userSkill === jobSkill) return true;
        if (userSkill.includes(jobSkill) || jobSkill.includes(userSkill)) return true;
        
        // Handle common variations
        const variations = {
            'js': 'javascript',
            'ts': 'typescript',
            'py': 'python',
            'reactjs': 'react',
            'nodejs': 'node.js'
        };
        
        const normalizedUserSkill = variations[userSkill] || userSkill;
        const normalizedJobSkill = variations[jobSkill] || jobSkill;
        
        if (normalizedUserSkill === normalizedJobSkill) return true;
        
        // Simple similarity check
        return normalizedUserSkill.includes(normalizedJobSkill) || normalizedJobSkill.includes(normalizedUserSkill);
    }

    /**
     * Parse experience string to number
     */
    parseExperience(expStr) {
        if (!expStr) return null;
        
        const str = expStr.toLowerCase();
        if (str.includes('fresher') || str.includes('fresh')) return 0;
        
        const match = str.match(/(\d+\.?\d*)/);
        return match ? parseFloat(match[1]) : null;
    }

    /**
     * Extract city name from location string
     */
    extractCity(location) {
        if (!location) return null;
        
        // Common Indian cities
        const cities = [
            'bangalore', 'bengaluru', 'mumbai', 'delhi', 'hyderabad', 'pune', 'chennai',
            'kolkata', 'ahmedabad', 'surat', 'jaipur', 'lucknow', 'kanpur', 'nagpur',
            'indore', 'thane', 'bhopal', 'visakhapatnam', 'pimpri', 'patna', 'vadodara',
            'ghaziabad', 'ludhiana', 'agra', 'nashik', 'faridabad', 'meerut', 'rajkot'
        ];
        
        for (const city of cities) {
            if (location.includes(city)) {
                return city;
            }
        }
        
        return null;
    }

    /**
     * Get common regions between two locations
     */
    getCommonRegions(loc1, loc2) {
        const regions = [
            ['bangalore', 'bengaluru', 'karnataka'],
            ['mumbai', 'pune', 'maharashtra'],
            ['delhi', 'gurgaon', 'noida', 'faridabad'],
            ['hyderabad', 'telangana'],
            ['chennai', 'tamil nadu'],
            ['kolkata', 'west bengal']
        ];
        
        const common = [];
        regions.forEach(region => {
            if (region.some(r => loc1.includes(r)) && region.some(r => loc2.includes(r))) {
                common.push(region[0]);
            }
        });
        
        return common;
    }

    /**
     * Parse salary string to min/max values
     */
    parseSalary(salaryStr) {
        if (!salaryStr) return null;
        
        const str = salaryStr.toLowerCase().replace(/[^\d\-\s]/g, '');
        
        // Look for range like "10-15" or "8 - 12"
        const rangeMatch = str.match(/(\d+)\s*-\s*(\d+)/);
        if (rangeMatch) {
            return {
                min: parseInt(rangeMatch[1]),
                max: parseInt(rangeMatch[2])
            };
        }
        
        // Single number
        const singleMatch = str.match(/(\d+)/);
        if (singleMatch) {
            const val = parseInt(singleMatch[1]);
            return {
                min: val * 0.8, // 20% below
                max: val * 1.2  // 20% above
            };
        }
        
        return null;
    }

    /**
     * Get combined user text for description matching
     */
    getUserText(profile, resume) {
        const texts = [];
        
        if (profile.techStack) texts.push(profile.techStack);
        if (profile.additionalDetails) texts.push(profile.additionalDetails);
        if (resume?.parsedContent) texts.push(resume.parsedContent);
        
        return texts.join(' ');
    }

    /**
     * Extract keywords from text
     */
    extractKeywords(text) {
        if (!text) return [];
        
        // Remove common stop words and extract meaningful terms
        const stopWords = new Set(['the', 'is', 'at', 'which', 'on', 'and', 'or', 'but', 'in', 'with', 'to', 'for', 'of', 'as', 'by']);
        
        const words = text
            .toLowerCase()
            .match(/\b[a-z]+\b/g) || [];
            
        return words
            .filter(word => word.length > 2 && !stopWords.has(word))
            .slice(0, 50); // Limit to top 50 words
    }
}

module.exports = { MatchingEngine };