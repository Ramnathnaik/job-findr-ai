const { LinkedInScraper } = require('./scrapers/linkedinScraper');
const { NaukriScraper } = require('./scrapers/naukriScraper');

/**
 * Main job search service that coordinates with different job platforms
 */
class JobSearcher {
    constructor() {
        this.linkedinScraper = new LinkedInScraper();
        this.naukriScraper = new NaukriScraper();
    }

    /**
     * Search for jobs across all platforms
     */
    async searchJobs(userData) {
        console.log('Starting job search with user data:', userData.profile);
        
        const searchParams = this.buildSearchParams(userData);
        const jobPromises = [];

        try {
            // Search LinkedIn
            jobPromises.push(
                this.searchWithRetry(() => this.linkedinScraper.searchJobs(searchParams), 'LinkedIn')
            );

            // Search Naukri
            jobPromises.push(
                this.searchWithRetry(() => this.naukriScraper.searchJobs(searchParams), 'Naukri')
            );

            // Wait for all searches to complete
            const results = await Promise.allSettled(jobPromises);
            
            // Combine results
            let allJobs = [];
            results.forEach((result, index) => {
                const platform = index === 0 ? 'LinkedIn' : 'Naukri';
                if (result.status === 'fulfilled') {
                    console.log(`${platform} search successful: ${result.value.length} jobs found`);
                    allJobs = allJobs.concat(result.value);
                } else {
                    console.error(`${platform} search failed:`, result.reason);
                }
            });

            // Remove duplicates based on job title and company
            const uniqueJobs = this.removeDuplicates(allJobs);
            
            console.log(`Total unique jobs found: ${uniqueJobs.length}`);
            return uniqueJobs;

        } catch (error) {
            console.error('Error in job search:', error);
            throw new Error('Failed to search for jobs. Please try again later.');
        }
    }

    /**
     * Build search parameters from user data
     */
    buildSearchParams(userData) {
        const profile = userData.profile;
        const resume = userData.resume;

        // Extract keywords from tech stack and resume
        const techKeywords = this.extractKeywords(profile.techStack || '');
        const resumeKeywords = resume?.skills || [];
        const combinedKeywords = [...techKeywords, ...resumeKeywords];

        // Parse experience
        const experienceYears = this.parseExperience(profile.experience);

        return {
            keywords: combinedKeywords,
            location: profile.location || 'Remote',
            experience: experienceYears,
            techStack: profile.techStack,
            title: this.generateJobTitle(profile.techStack),
            salary: profile.expectedSalary,
            additionalDetails: profile.additionalDetails
        };
    }

    /**
     * Extract keywords from tech stack string
     */
    extractKeywords(techStack) {
        if (!techStack) return [];
        
        // Common separators and clean up
        const keywords = techStack
            .toLowerCase()
            .split(/[,\s+&|/\\-]+/)
            .map(keyword => keyword.trim())
            .filter(keyword => keyword.length > 1)
            .map(keyword => {
                // Handle common variations
                const variations = {
                    'js': 'javascript',
                    'ts': 'typescript',
                    'py': 'python',
                    'reactjs': 'react',
                    'nodejs': 'node.js',
                    'aws': 'amazon web services'
                };
                return variations[keyword] || keyword;
            });

        return [...new Set(keywords)]; // Remove duplicates
    }

    /**
     * Parse experience string to extract years
     */
    parseExperience(experienceStr) {
        if (!experienceStr) return 0;
        
        const str = experienceStr.toLowerCase();
        
        if (str.includes('fresher') || str.includes('fresh')) {
            return 0;
        }
        
        // Extract numbers from experience string
        const match = str.match(/(\d+\.?\d*)/);
        return match ? parseFloat(match[1]) : 0;
    }

    /**
     * Generate job title based on tech stack
     */
    generateJobTitle(techStack) {
        if (!techStack) return 'Software Developer';
        
        const stack = techStack.toLowerCase();
        
        // Common job title mappings
        if (stack.includes('react') || stack.includes('frontend')) {
            return 'Frontend Developer';
        } else if (stack.includes('node') || stack.includes('backend')) {
            return 'Backend Developer';
        } else if (stack.includes('fullstack') || stack.includes('full stack')) {
            return 'Full Stack Developer';
        } else if (stack.includes('python') && stack.includes('data')) {
            return 'Data Scientist';
        } else if (stack.includes('devops') || stack.includes('aws') || stack.includes('docker')) {
            return 'DevOps Engineer';
        } else if (stack.includes('mobile') || stack.includes('android') || stack.includes('ios')) {
            return 'Mobile Developer';
        } else {
            return 'Software Developer';
        }
    }

    /**
     * Remove duplicate jobs based on title and company
     */
    removeDuplicates(jobs) {
        const seen = new Set();
        return jobs.filter(job => {
            const key = `${job.title}-${job.company}`.toLowerCase();
            if (seen.has(key)) {
                return false;
            }
            seen.add(key);
            return true;
        });
    }

    /**
     * Retry mechanism for job searches
     */
    async searchWithRetry(searchFn, platform, maxRetries = 2) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return await searchFn();
            } catch (error) {
                console.error(`${platform} search attempt ${attempt} failed:`, error.message);
                
                if (attempt === maxRetries) {
                    // Return empty array instead of throwing error
                    console.warn(`${platform} search failed after ${maxRetries} attempts, returning empty results`);
                    return [];
                }
                
                // Wait before retry
                await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
        }
    }

    /**
     * Validate job data
     */
    validateJob(job) {
        return job && 
               job.title && 
               job.company && 
               job.description && 
               job.url;
    }

    /**
     * Clean and normalize job data
     */
    normalizeJob(job, platform) {
        return {
            title: job.title?.trim() || 'N/A',
            company: job.company?.trim() || 'N/A',
            location: job.location?.trim() || 'Not specified',
            description: job.description?.trim() || 'No description available',
            salary: job.salary?.trim() || 'Not disclosed',
            url: job.url?.trim() || '#',
            platform: platform,
            postedDate: job.postedDate || 'Recently',
            jobType: job.jobType || 'Full-time',
            requirements: job.requirements || [],
            benefits: job.benefits || [],
            scrapedAt: new Date().toISOString()
        };
    }
}

module.exports = { JobSearcher };