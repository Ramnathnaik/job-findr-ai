const axios = require('axios');
const { JSDOM } = require('jsdom');

/**
 * LinkedIn job scraper
 * Note: This implementation uses public job search without authentication
 */
class LinkedInScraper {
    constructor() {
        this.baseUrl = 'https://www.linkedin.com/jobs/search';
        this.maxJobs = 20; // Limit to avoid rate limiting
    }

    /**
     * Search jobs on LinkedIn
     */
    async searchJobs(searchParams) {
        console.log('Searching LinkedIn with params:', searchParams);
        
        try {
            // Build search URL
            const searchUrl = this.buildSearchUrl(searchParams);
            console.log('LinkedIn search URL:', searchUrl);

            // Use HTTP request approach as it's more reliable in Lambda
            const jobs = await this.scrapeJobsWithHttp(searchUrl);
            
            return jobs.map(job => ({
                ...job,
                platform: 'LinkedIn'
            }));

        } catch (error) {
            console.error('Error scraping LinkedIn:', error);
            throw new Error('Failed to search LinkedIn jobs');
        }
    }

    /**
     * Build LinkedIn search URL
     */
    buildSearchUrl(searchParams) {
        const baseUrl = 'https://www.linkedin.com/jobs/search';
        const params = new URLSearchParams();

        // Keywords
        if (searchParams.keywords && searchParams.keywords.length > 0) {
            params.append('keywords', searchParams.keywords.slice(0, 3).join(' ')); // Limit keywords
        } else if (searchParams.title) {
            params.append('keywords', searchParams.title);
        }

        // Location
        if (searchParams.location && !searchParams.location.toLowerCase().includes('remote')) {
            params.append('location', searchParams.location);
        }

        // Experience level
        if (searchParams.experience !== undefined) {
            if (searchParams.experience === 0) {
                params.append('f_E', '1'); // Entry level
            } else if (searchParams.experience <= 2) {
                params.append('f_E', '2'); // Associate
            } else if (searchParams.experience <= 5) {
                params.append('f_E', '3'); // Mid-Senior
            } else {
                params.append('f_E', '4'); // Director
            }
        }

        // Job type (full-time)
        params.append('f_JT', 'F');
        
        // Sort by date
        params.append('sortBy', 'DD');

        return `${baseUrl}?${params.toString()}`;
    }

    /**
     * Scrape jobs using HTTP requests (more Lambda-friendly)
     */
    async scrapeJobsWithHttp(url) {
        try {
            const response = await axios.get(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5',
                    'Accept-Encoding': 'gzip, deflate',
                    'Connection': 'keep-alive'
                },
                timeout: 15000
            });

            const dom = new JSDOM(response.data);
            const document = dom.window.document;

            // Extract job cards
            const jobCards = document.querySelectorAll('.job-search-card, .jobs-search__results-list li, [data-entity-urn*=\"jobPosting\"]');
            console.log(`Found ${jobCards.length} job cards on LinkedIn`);

            const jobs = [];
            const maxJobs = Math.min(jobCards.length, this.maxJobs);

            for (let i = 0; i < maxJobs; i++) {
                const card = jobCards[i];
                const job = this.extractJobFromCard(card);
                
                if (job && this.validateJob(job)) {
                    jobs.push(job);
                }
            }

            return jobs;

        } catch (error) {
            console.error('HTTP scraping failed:', error.message);
            
            // Return empty array instead of mock data
            return [];
        }
    }

    /**
     * Extract job information from a card element
     */
    extractJobFromCard(card) {
        try {
            const titleElement = card.querySelector('.base-search-card__title, .job-search-card__title, h3 a, .sr-only');
            const companyElement = card.querySelector('.base-search-card__subtitle, .job-search-card__subtitle, h4 a');
            const locationElement = card.querySelector('.job-search-card__location, .base-search-card__metadata');
            const descriptionElement = card.querySelector('.job-search-card__snippet, .base-search-card__snippet');
            const linkElement = card.querySelector('a[href*="/jobs/view/"]');
            const timeElement = card.querySelector('time');

            return {
                title: this.cleanText(titleElement?.textContent || ''),
                company: this.cleanText(companyElement?.textContent || ''),
                location: this.cleanText(locationElement?.textContent || ''),
                description: this.cleanText(descriptionElement?.textContent || ''),
                url: linkElement ? this.cleanUrl(linkElement.getAttribute('href')) : '',
                postedDate: this.cleanText(timeElement?.textContent || 'Recently'),
                salary: '', // LinkedIn rarely shows salary in search results
                jobType: 'Full-time'
            };
        } catch (error) {
            console.error('Error extracting job from card:', error);
            return null;
        }
    }

    /**
     * Clean URL to handle relative and malformed URLs
     */
    cleanUrl(url) {
        if (!url) return '';
        
        // If it's already a full URL, return as is
        if (url.startsWith('http')) {
            return url;
        }
        
        // If it starts with /, prepend LinkedIn domain
        if (url.startsWith('/')) {
            return `https://www.linkedin.com${url}`;
        }
        
        // Otherwise, assume it's a LinkedIn URL
        return `https://www.linkedin.com${url.startsWith('/') ? '' : '/'}${url}`;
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
            .replace(/(\d+\s+(day|week|month)s?\s+ago).*$/i, '$1')  // Remove text after date
            .replace(/^(.*?)\s+(\d+\s+(day|week|month)s?\s+ago)$/, '$1')  // Keep only location, remove trailing date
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
               job.company.length > 1;
    }


    /**
     * Scrape with Puppeteer (fallback method, may have issues in Lambda)
     */
    async scrapeJobsWithPuppeteer(url) {
        let browser = null;
        
        try {
            browser = await puppeteer.launch({
                executablePath: chromium.path,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-gpu',
                    '--single-process'
                ],
                headless: true
            });

            const page = await browser.newPage();
            await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
            
            // Navigate to search page
            await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

            // Wait for job cards to load
            await page.waitForSelector('.job-search-card', { timeout: 10000 });

            // Extract job information
            const jobs = await page.evaluate(() => {
                const jobCards = document.querySelectorAll('.job-search-card');
                const jobList = [];

                jobCards.forEach((card, index) => {
                    if (index >= 20) return; // Limit results

                    try {
                        const titleEl = card.querySelector('.base-search-card__title a');
                        const companyEl = card.querySelector('.base-search-card__subtitle a');
                        const locationEl = card.querySelector('.job-search-card__location');
                        const descEl = card.querySelector('.job-search-card__snippet');
                        const timeEl = card.querySelector('time');

                        if (titleEl && companyEl) {
                            jobList.push({
                                title: titleEl.textContent.trim(),
                                company: companyEl.textContent.trim(),
                                location: locationEl?.textContent.trim() || '',
                                description: descEl?.textContent.trim() || '',
                                url: titleEl.href,
                                postedDate: timeEl?.textContent.trim() || 'Recently',
                                salary: '',
                                jobType: 'Full-time'
                            });
                        }
                    } catch (err) {
                        console.error('Error extracting job card:', err);
                    }
                });

                return jobList;
            });

            return jobs;

        } catch (error) {
            console.error('Puppeteer scraping error:', error);
            throw error;
        } finally {
            if (browser) {
                await browser.close();
            }
        }
    }
}

module.exports = { LinkedInScraper };