const axios = require('axios');
const { JSDOM } = require('jsdom');

/**
 * Naukri.com job scraper
 */
class NaukriScraper {
    constructor() {
        this.baseUrl = 'https://www.naukri.com/jobs';
        this.maxJobs = 15; // Limit to avoid rate limiting
    }

    /**
     * Search jobs on Naukri
     */
    async searchJobs(searchParams) {
        console.log('Searching Naukri with params:', searchParams);
        
        try {
            // Build search URL
            const searchUrl = this.buildSearchUrl(searchParams);
            console.log('Naukri search URL:', searchUrl);

            // Use HTTP request approach
            const jobs = await this.scrapeJobsWithHttp(searchUrl);
            
            return jobs.map(job => ({
                ...job,
                platform: 'Naukri'
            }));

        } catch (error) {
            console.error('Error scraping Naukri:', error);
            // Return mock data as fallback
            return this.getMockNaukriJobs();
        }
    }

    /**
     * Build Naukri search URL
     */
    buildSearchUrl(searchParams) {
        const baseUrl = 'https://www.naukri.com';
        
        // Build keyword string
        let keywords = [];
        if (searchParams.keywords && searchParams.keywords.length > 0) {
            keywords = searchParams.keywords.slice(0, 3); // Limit keywords
        } else if (searchParams.title) {
            keywords = [searchParams.title];
        }

        // Build location
        let location = '';
        if (searchParams.location && !searchParams.location.toLowerCase().includes('remote')) {
            location = searchParams.location.toLowerCase().replace(/[^a-z\s]/g, '');
        }

        // Create search URL path
        let searchPath = '/jobs';
        if (keywords.length > 0) {
            const keywordStr = keywords.join('-').toLowerCase().replace(/[^a-z0-9\-]/g, '');
            searchPath += `/${keywordStr}-jobs`;
        }

        // Add location if specified
        if (location) {
            const locationStr = location.replace(/\s+/g, '-');
            searchPath += `-in-${locationStr}`;
        }

        // Add experience filter
        const params = new URLSearchParams();
        if (searchParams.experience !== undefined) {
            if (searchParams.experience === 0) {
                params.append('experience', '0-1'); // Fresher
            } else if (searchParams.experience <= 2) {
                params.append('experience', '1-3'); // 1-3 years
            } else if (searchParams.experience <= 5) {
                params.append('experience', '3-6'); // 3-6 years
            } else {
                params.append('experience', '6-10'); // 6+ years
            }
        }

        const queryString = params.toString();
        return `${baseUrl}${searchPath}${queryString ? '?' + queryString : ''}`;
    }

    /**
     * Scrape jobs using HTTP requests
     */
    async scrapeJobsWithHttp(url) {
        try {
            const response = await axios.get(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5',
                    'Accept-Encoding': 'gzip, deflate',
                    'Connection': 'keep-alive',
                    'Upgrade-Insecure-Requests': '1'
                },
                timeout: 15000
            });

            const dom = new JSDOM(response.data);
            const document = dom.window.document;

            // Extract job cards - Naukri uses different selectors
            const jobCards = document.querySelectorAll(
                '.jobTuple, .jobTupleHeader, .job-tuple-container, [data-job-id], .srp-jobtuple-wrapper'
            );
            console.log(`Found ${jobCards.length} job cards on Naukri`);

            const jobs = [];
            const maxJobs = Math.min(jobCards.length, this.maxJobs);

            for (let i = 0; i < maxJobs; i++) {
                const card = jobCards[i];
                const job = this.extractJobFromCard(card);
                
                if (job && this.validateJob(job)) {
                    jobs.push(job);
                }
            }

            // If we didn't find enough jobs with main selectors, try alternative selectors
            if (jobs.length < 5) {
                console.log('Trying alternative selectors for Naukri...');
                const alternativeCards = document.querySelectorAll('.job-posting, .job-card, article');
                
                for (let i = 0; i < Math.min(alternativeCards.length, 10); i++) {
                    const card = alternativeCards[i];
                    const job = this.extractJobFromCard(card);
                    
                    if (job && this.validateJob(job) && !jobs.some(existingJob => 
                        existingJob.title === job.title && existingJob.company === job.company)) {
                        jobs.push(job);
                    }
                }
            }

            return jobs; // Return actual scraped jobs only

        } catch (error) {
            console.error('HTTP scraping failed for Naukri:', error.message);
            return []; // Return empty array instead of mock data
        }
    }

    /**
     * Extract job information from a card element
     */
    extractJobFromCard(card) {
        try {
            // Try multiple selector combinations for Naukri
            const titleElement = card.querySelector(
                '.jobTupleHeader .ellipsis, .job-title, h3 a, h2 a, .title, [data-automation="job-title"]'
            );
            
            const companyElement = card.querySelector(
                '.jobTupleHeader .subTitle .ellipsis, .company-name, .comp-name, .subTitle a, .employer, [data-automation="job-company"]'
            );
            
            const locationElement = card.querySelector(
                '.jobTupleFooter .ellipsis.locationsContainer, .location, .job-location, .loc, .locationsContainer'
            );
            
            const descriptionElement = card.querySelector(
                '.job-description, .jobTupleFooter .job-description, .snippet, .desc'
            );
            
            const salaryElement = card.querySelector(
                '.jobTupleFooter .salary, .salary, .package, .rupee'
            );
            
            const linkElement = card.querySelector(
                'a[href*="/job-listings/"], a[href*="/jobs/"], h3 a, h2 a, .title a'
            );

            const timeElement = card.querySelector(
                '.jobTupleFooter .fleft.grey-text, .posted-date, .post-date, .date'
            );

            // Extract text content safely
            const title = titleElement?.textContent?.trim() || titleElement?.getAttribute('title')?.trim() || '';
            const company = companyElement?.textContent?.trim() || companyElement?.getAttribute('title')?.trim() || '';
            const location = locationElement?.textContent?.trim() || '';
            const description = descriptionElement?.textContent?.trim() || '';
            const salary = salaryElement?.textContent?.trim() || '';
            const postedDate = timeElement?.textContent?.trim() || 'Recently';

            // Build URL
            let url = '';
            if (linkElement) {
                const href = linkElement.getAttribute('href');
                if (href) {
                    url = href.startsWith('http') ? href : `https://www.naukri.com${href}`;
                }
            }

            return {
                title: this.cleanText(title),
                company: this.cleanText(company),
                location: this.cleanText(location),
                description: this.cleanText(description),
                salary: this.cleanText(salary),
                url,
                postedDate: this.cleanText(postedDate),
                jobType: 'Full-time'
            };
        } catch (error) {
            console.error('Error extracting job from Naukri card:', error);
            return null;
        }
    }

    /**
     * Clean text content from HTML whitespace and unwanted text
     */
    cleanText(text) {
        if (!text) return '';
        
        return text
            .replace(/\s+/g, ' ')  // Replace multiple whitespace with single space
            .replace(/\n+/g, ' ')  // Replace newlines with space
            .replace(/Actively Hiring/gi, '')  // Remove "Actively Hiring" text
            .trim();
    }

    /**
     * Validate job data
     */
    validateJob(job) {
        return job && 
               job.title && 
               job.company && 
               job.title.length > 3 &&
               job.company.length > 1 &&
               !job.title.toLowerCase().includes('test') &&
               !job.company.toLowerCase().includes('test');
    }

}

module.exports = { NaukriScraper };