const axios = require('axios');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
// Removed natural library to reduce bundle size

/**
 * Resume analysis service for extracting information from uploaded resumes
 */
class ResumeAnalyzer {
    constructor() {
        this.skillKeywords = [
            // Programming Languages
            'javascript', 'python', 'java', 'c++', 'c#', 'php', 'ruby', 'go', 'swift', 'kotlin',
            'typescript', 'scala', 'r', 'matlab', 'perl', 'rust', 'dart', 'objective-c',
            
            // Web Technologies
            'html', 'css', 'react', 'angular', 'vue', 'node.js', 'express', 'next.js', 'nuxt.js',
            'jquery', 'bootstrap', 'tailwind', 'sass', 'less', 'webpack', 'babel', 'npm', 'yarn',
            
            // Backend & Frameworks
            'django', 'flask', 'spring', 'spring boot', 'laravel', 'codeigniter', 'rails',
            'asp.net', '.net', 'fastapi', 'gin', 'echo', 'fiber',
            
            // Databases
            'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'cassandra', 'dynamodb',
            'sqlite', 'oracle', 'sql server', 'neo4j', 'influxdb', 'couchdb',
            
            // Cloud & DevOps
            'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'terraform', 'ansible',
            'gitlab', 'github', 'bitbucket', 'circleci', 'travis ci', 'heroku', 'vercel',
            
            // Data & Analytics
            'pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch', 'keras', 'opencv',
            'tableau', 'power bi', 'apache spark', 'hadoop', 'airflow', 'kafka',
            
            // Mobile
            'android', 'ios', 'react native', 'flutter', 'xamarin', 'ionic', 'cordova',
            
            // Other Tools & Technologies
            'git', 'linux', 'unix', 'rest api', 'graphql', 'microservices', 'agile', 'scrum',
            'jira', 'confluence', 'figma', 'adobe', 'postman', 'swagger'
        ];
        
        // Using simple string processing instead of heavy NLP libraries
    }

    /**
     * Analyze uploaded resume file
     */
    async analyzeResume(fileUrl, fileName) {
        console.log('Analyzing resume:', fileName);
        
        try {
            // Download file
            const fileBuffer = await this.downloadFile(fileUrl);
            
            // Extract text based on file type
            let text = '';
            const fileExtension = fileName.toLowerCase().split('.').pop();
            
            if (fileExtension === 'pdf') {
                text = await this.extractTextFromPDF(fileBuffer);
            } else if (fileExtension === 'doc' || fileExtension === 'docx') {
                text = await this.extractTextFromWord(fileBuffer);
            } else {
                throw new Error('Unsupported file format');
            }

            console.log('Extracted text length:', text.length);
            
            // Analyze extracted text
            const analysis = await this.analyzeText(text);
            
            return {
                content: text.substring(0, 2000), // Limit stored content
                skills: analysis.skills,
                experience: analysis.experience,
                education: analysis.education,
                contact: analysis.contact,
                summary: analysis.summary
            };

        } catch (error) {
            console.error('Error analyzing resume:', error);
            throw new Error('Failed to analyze resume. Please try uploading a different file.');
        }
    }

    /**
     * Download file from URL
     */
    async downloadFile(url) {
        const response = await axios.get(url, {
            responseType: 'arraybuffer',
            timeout: 30000,
            maxContentLength: 10 * 1024 * 1024 // 10MB limit
        });
        
        return Buffer.from(response.data);
    }

    /**
     * Extract text from PDF file
     */
    async extractTextFromPDF(buffer) {
        try {
            const data = await pdfParse(buffer);
            return data.text;
        } catch (error) {
            console.error('PDF parsing error:', error);
            throw new Error('Failed to parse PDF file');
        }
    }

    /**
     * Extract text from Word document
     */
    async extractTextFromWord(buffer) {
        try {
            const result = await mammoth.extractRawText({ buffer });
            return result.value;
        } catch (error) {
            console.error('Word parsing error:', error);
            throw new Error('Failed to parse Word document');
        }
    }

    /**
     * Analyze extracted text for skills, experience, etc.
     */
    async analyzeText(text) {
        const cleanText = text.toLowerCase();
        
        return {
            skills: this.extractSkills(cleanText),
            experience: this.extractExperience(cleanText),
            education: this.extractEducation(cleanText),
            contact: this.extractContactInfo(text), // Use original case for contact
            summary: this.generateSummary(cleanText)
        };
    }

    /**
     * Extract technical skills from resume text
     */
    extractSkills(text) {
        const foundSkills = [];
        
        // Check for each skill keyword
        this.skillKeywords.forEach(skill => {
            const skillPattern = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
            if (skillPattern.test(text)) {
                foundSkills.push(skill);
            }
        });

        // Look for skill variations and common patterns
        const skillPatterns = [
            /\b(\w+)\s*(js|javascript)\b/gi,
            /\b(react|angular|vue)\.?js\b/gi,
            /\b(node|express)\.?js\b/gi,
            /\b(html5?|css3?)\b/gi,
            /\b(rest\s*api|restful\s*api|api\s*development)\b/gi,
            /\b(machine\s*learning|deep\s*learning|ai)\b/gi,
            /\b(cloud\s*computing|cloud\s*services)\b/gi,
            /\b(version\s*control|git\s*hub|git\s*lab)\b/gi,
        ];

        skillPatterns.forEach(pattern => {
            const matches = text.match(pattern);
            if (matches) {
                matches.forEach(match => {
                    const cleanMatch = match.trim().toLowerCase();
                    if (!foundSkills.includes(cleanMatch) && cleanMatch.length > 2) {
                        foundSkills.push(cleanMatch);
                    }
                });
            }
        });

        // Remove duplicates and sort
        return [...new Set(foundSkills)].sort();
    }

    /**
     * Extract years of experience
     */
    extractExperience(text) {
        const experiencePatterns = [
            /(\d+)[\s\-\+]*(?:years?|yrs?|y)\s*(?:of\s*)?(?:experience|exp)/gi,
            /experience[\s\-\:]*(\d+)[\s\-]*(?:years?|yrs?|y)/gi,
            /(\d+)[\s\-\+]*(?:years?|yrs?|y)[\s\-]*(?:professional|work|industry)/gi,
            /(?:over|more\s*than|above)\s*(\d+)[\s\-]*(?:years?|yrs?|y)/gi,
            /(\d+)[\s\-\+]*(?:years?|yrs?|y)[\s\-]*(?:in|of|with)/gi
        ];

        const yearRanges = [];
        
        experiencePatterns.forEach(pattern => {
            const matches = text.match(pattern);
            if (matches) {
                matches.forEach(match => {
                    const yearMatch = match.match(/\d+/);
                    if (yearMatch) {
                        yearRanges.push(parseInt(yearMatch[0]));
                    }
                });
            }
        });

        // Extract from date ranges (e.g., "2018-2023")
        const dateRanges = text.match(/(?:20\d{2}|19\d{2})\s*[-–]\s*(?:20\d{2}|19\d{2}|present|current)/gi);
        if (dateRanges) {
            dateRanges.forEach(range => {
                const years = range.match(/20\d{2}|19\d{2}/g);
                if (years && years.length >= 2) {
                    const startYear = parseInt(years[0]);
                    const endYear = parseInt(years[1]) || new Date().getFullYear();
                    yearRanges.push(endYear - startYear);
                }
            });
        }

        return yearRanges.length > 0 ? Math.max(...yearRanges) : null;
    }

    /**
     * Extract education information
     */
    extractEducation(text) {
        const degrees = [];
        const degreePatterns = [
            /\b(?:bachelor|b\.?tech|b\.?e|b\.?sc|b\.?a|be|btech|bsc|ba)\b/gi,
            /\b(?:master|m\.?tech|m\.?e|m\.?sc|m\.?a|me|mtech|msc|ma|mba)\b/gi,
            /\b(?:phd|ph\.?d|doctorate|doctoral)\b/gi,
            /\b(?:diploma|certificate)\b/gi
        ];

        degreePatterns.forEach(pattern => {
            const matches = text.match(pattern);
            if (matches) {
                degrees.push(...matches.map(match => match.trim()));
            }
        });

        // Extract universities/institutions
        const institutions = text.match(/(?:university|college|institute|iit|nit|iisc)/gi) || [];

        return {
            degrees: [...new Set(degrees)],
            institutions: [...new Set(institutions.map(inst => inst.trim()))]
        };
    }

    /**
     * Extract contact information
     */
    extractContactInfo(text) {
        const contact = {};

        // Email
        const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (emailMatch) {
            contact.email = emailMatch[0];
        }

        // Phone
        const phoneMatch = text.match(/(?:\+91|0)?[\s-]?[789]\d{9}|[\(\s]*\d{3}[\)\s-]*\d{3}[\s-]*\d{4}/);
        if (phoneMatch) {
            contact.phone = phoneMatch[0].trim();
        }

        // LinkedIn
        const linkedinMatch = text.match(/linkedin\.com\/in\/[a-zA-Z0-9-]+|linkedin\.com\/pub\/[a-zA-Z0-9-]+/);
        if (linkedinMatch) {
            contact.linkedin = linkedinMatch[0];
        }

        // GitHub
        const githubMatch = text.match(/github\.com\/[a-zA-Z0-9-]+/);
        if (githubMatch) {
            contact.github = githubMatch[0];
        }

        return contact;
    }

    /**
     * Generate a summary of the resume
     */
    generateSummary(text) {
        // Simple text analysis without heavy NLP libraries
        const words = text.split(/\s+/);
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
        
        // Extract key phrases using simple word patterns
        const keyPhrases = this.extractSimpleKeyPhrases(text.substring(0, 1000));

        // Create a simple summary
        const summary = {
            totalExperience: this.extractExperience(text),
            keyPhrases: keyPhrases.slice(0, 10),
            wordCount: words.length,
            sentenceCount: sentences.length,
            hasEducation: /(?:education|qualification|degree|university|college)/i.test(text),
            hasWorkExperience: /(?:experience|employment|work|company|organization)/i.test(text),
            hasSkills: /(?:skills|technologies|programming|development|technical)/i.test(text)
        };

        return summary;
    }
    
    /**
     * Extract simple key phrases without heavy NLP
     */
    extractSimpleKeyPhrases(text) {
        const commonPhrases = [
            'software development', 'web development', 'machine learning', 'data analysis',
            'project management', 'team lead', 'full stack', 'frontend development',
            'backend development', 'database design', 'cloud computing', 'devops'
        ];
        
        const foundPhrases = [];
        const lowerText = text.toLowerCase();
        
        commonPhrases.forEach(phrase => {
            if (lowerText.includes(phrase)) {
                foundPhrases.push(phrase);
            }
        });
        
        return foundPhrases;
    }

    /**
     * Calculate skill match percentage between resume and job
     */
    calculateSkillMatch(resumeSkills, jobRequirements) {
        if (!resumeSkills || resumeSkills.length === 0) return 0;
        if (!jobRequirements || jobRequirements.length === 0) return 0;

        const normalizedResumeSkills = resumeSkills.map(skill => 
            skill.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim()
        );

        const normalizedJobRequirements = jobRequirements.map(req => 
            req.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim()
        );

        let matches = 0;
        normalizedJobRequirements.forEach(requirement => {
            const hasMatch = normalizedResumeSkills.some(skill => {
                return skill.includes(requirement) || requirement.includes(skill) ||
                       this.areSkillsSimilar(skill, requirement);
            });
            if (hasMatch) matches++;
        });

        return Math.round((matches / normalizedJobRequirements.length) * 100);
    }

    /**
     * Check if two skills are similar (simple matching)
     */
    areSkillsSimilar(skill1, skill2) {
        // Simple similarity check without heavy NLP
        if (skill1.includes(skill2) || skill2.includes(skill1)) {
            return true;
        }
        
        // Check for common abbreviations
        const abbreviations = {
            'js': 'javascript',
            'ts': 'typescript',
            'py': 'python'
        };
        
        const norm1 = abbreviations[skill1.toLowerCase()] || skill1.toLowerCase();
        const norm2 = abbreviations[skill2.toLowerCase()] || skill2.toLowerCase();
        
        return norm1 === norm2;
    }

    /**
     * Extract years of experience from text patterns
     */
    extractExperienceYears(text) {
        const patterns = [
            /(\d+\.?\d*)\s*(?:years?|yrs?)\s*(?:of\s*)?experience/gi,
            /experience.*?(\d+\.?\d*)\s*(?:years?|yrs?)/gi,
            /(\d+\.?\d*)\+?\s*(?:years?|yrs?)/gi
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                const years = parseFloat(match[1]);
                if (!isNaN(years) && years <= 50) { // Reasonable upper limit
                    return years;
                }
            }
        }

        return null;
    }
}

module.exports = { ResumeAnalyzer };