// Job Scraper Configuration
export interface ScraperConfig {
  linkedin: {
    enabled: boolean;
    baseUrl: string;
    searchEndpoint: string;
    maxResults: number;
    timeFilter: '24h' | '7d' | '30d';
    defaultKeywords: string[];
    defaultLocations: string[];
  };
  indeed: {
    enabled: boolean;
    baseUrl: string;
    searchEndpoint: string;
    maxResults: number;
  };
  glassdoor: {
    enabled: boolean;
    baseUrl: string;
    searchEndpoint: string;
    maxResults: number;
  };
}

export const scraperConfig: ScraperConfig = {
  linkedin: {
    enabled: true,
    baseUrl: 'https://www.linkedin.com',
    searchEndpoint: '/jobs/search',
    maxResults: 50,
    timeFilter: '24h',
    defaultKeywords: [
      'Full Stack Developer',
      'Software Engineer',
      'Full Stack Engineer',
      'Web Developer',
      'React Developer',
      'Node.js Developer',
      'PHP Developer',
      'Laravel Developer'
    ],
    defaultLocations: [
      'Remote',
      'San Francisco, CA',
      'New York, NY',
      'Austin, TX',
      'Los Angeles, CA',
      'Seattle, WA',
      'Boston, MA',
      'Denver, CO'
    ]
  },
  indeed: {
    enabled: false,
    baseUrl: 'https://www.indeed.com',
    searchEndpoint: '/jobs',
    maxResults: 25
  },
  glassdoor: {
    enabled: false,
    baseUrl: 'https://www.glassdoor.com',
    searchEndpoint: '/Job',
    maxResults: 25
  }
};

// Job posting templates for different roles
export const jobTemplates = {
  'Full Stack Developer': {
    keywords: ['React', 'Node.js', 'JavaScript', 'TypeScript', 'Full Stack'],
    requirements: ['React', 'Node.js', 'JavaScript', 'TypeScript', 'REST APIs', 'Database'],
    skills: ['Frontend Development', 'Backend Development', 'API Design', 'Database Design']
  },
  'Software Engineer': {
    keywords: ['Software Engineering', 'Programming', 'Development', 'Coding'],
    requirements: ['Programming Languages', 'Data Structures', 'Algorithms', 'Software Design'],
    skills: ['Problem Solving', 'System Design', 'Code Quality', 'Testing']
  },
  'Frontend Developer': {
    keywords: ['React', 'Vue', 'Angular', 'JavaScript', 'CSS', 'HTML'],
    requirements: ['React', 'JavaScript', 'CSS3', 'HTML5', 'Responsive Design'],
    skills: ['UI/UX', 'Frontend Architecture', 'Performance Optimization', 'Cross-browser Compatibility']
  },
  'Backend Developer': {
    keywords: ['Node.js', 'Python', 'Java', 'C#', 'Database', 'API'],
    requirements: ['Backend Languages', 'Database Design', 'API Development', 'Server Architecture'],
    skills: ['Database Management', 'API Design', 'Server Security', 'Performance Optimization']
  }
};

// Salary ranges by location and experience
export const salaryRanges = {
  'Remote': {
    'Entry': '$60k - $80k',
    'Mid': '$80k - $120k',
    'Senior': '$120k - $180k',
    'Lead': '$150k - $220k'
  },
  'San Francisco, CA': {
    'Entry': '$80k - $110k',
    'Mid': '$110k - $160k',
    'Senior': '$160k - $220k',
    'Lead': '$200k - $300k'
  },
  'New York, NY': {
    'Entry': '$75k - $100k',
    'Mid': '$100k - $150k',
    'Senior': '$150k - $200k',
    'Lead': '$180k - $250k'
  }
};

// Company size categories
export const companySizes = {
  'Startup': '1-50 employees',
  'Small': '51-200 employees',
  'Medium': '201-1000 employees',
  'Large': '1001-10000 employees',
  'Enterprise': '10000+ employees'
};

// Job type categories
export const jobTypes = {
  'Full-time': 'Permanent full-time position',
  'Part-time': 'Part-time position',
  'Contract': 'Fixed-term contract',
  'Freelance': 'Project-based freelance work',
  'Internship': 'Student internship position'
};
