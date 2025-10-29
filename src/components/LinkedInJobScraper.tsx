"use client";

import { useState, useEffect } from 'react';
import styles from '../styles/Portfolio.module.css';

interface LinkedInJob {
  id: string;
  title: string;
  company: string;
  location: string;
  postedTime: string;
  description: string;
  requirements: string[];
  url: string;
  type: string;
  salary?: string;
}

interface JobScraperProps {
  onJobsFound: (jobs: LinkedInJob[]) => void;
  onAddJob: (job: LinkedInJob) => void;
}

const LinkedInJobScraper = ({ onJobsFound, onAddJob }: JobScraperProps) => {
  const [isScraping, setIsScraping] = useState(false);
  const [scrapedJobs, setScrapedJobs] = useState<LinkedInJob[]>([]);
  const [searchQuery, setSearchQuery] = useState('Full Stack Developer');
  const [location, setLocation] = useState('Remote');
  const [scrapingProgress, setScrapingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Simulated LinkedIn job scraping (in real implementation, you'd use a proper API or web scraping service)
  const scrapeLinkedInJobs = async () => {
    setIsScraping(true);
    setError(null);
    setScrapingProgress(0);

    try {
      // Simulate API calls to LinkedIn with diverse job types
      const mockJobs: LinkedInJob[] = [
        {
          id: '1',
          title: 'Senior Full Stack Developer',
          company: 'TechCorp Inc.',
          location: 'Remote',
          postedTime: '2 hours ago',
          description: 'We are seeking a Senior Full Stack Developer to join our growing team...',
          requirements: ['React', 'Node.js', 'TypeScript', 'AWS', '5+ years experience'],
          url: 'https://linkedin.com/jobs/view/123',
          type: 'Full-time',
          salary: '$120k - $150k'
        },
        {
          id: '2',
          title: 'PHP Developer',
          company: 'Web Solutions Ltd.',
          location: 'Remote',
          postedTime: '3 hours ago',
          description: 'Looking for an experienced PHP developer to work on enterprise applications...',
          requirements: ['PHP', 'Laravel', 'MySQL', 'JavaScript', '3+ years experience'],
          url: 'https://linkedin.com/jobs/view/124',
          type: 'Full-time',
          salary: '$80k - $110k'
        },
        {
          id: '3',
          title: 'Senior PHP Developer',
          company: 'E-commerce Giant',
          location: 'San Francisco, CA',
          postedTime: '4 hours ago',
          description: 'Join our team building scalable e-commerce platforms...',
          requirements: ['PHP', 'Symfony', 'PostgreSQL', 'Redis', '5+ years experience'],
          url: 'https://linkedin.com/jobs/view/125',
          type: 'Full-time',
          salary: '$110k - $140k'
        },
        {
          id: '4',
          title: 'Full Stack Engineer',
          company: 'StartupXYZ',
          location: 'New York, NY',
          postedTime: '5 hours ago',
          description: 'Join our fast-growing startup and help build the next big thing...',
          requirements: ['React', 'Python', 'PostgreSQL', 'Docker', '3+ years experience'],
          url: 'https://linkedin.com/jobs/view/126',
          type: 'Full-time',
          salary: '$100k - $130k'
        },
        {
          id: '5',
          title: 'Laravel Developer',
          company: 'Digital Agency',
          location: 'Remote',
          postedTime: '6 hours ago',
          description: 'Create amazing web applications with modern PHP frameworks...',
          requirements: ['PHP', 'Laravel', 'MySQL', 'Vue.js', '2+ years experience'],
          url: 'https://linkedin.com/jobs/view/127',
          type: 'Full-time',
          salary: '$70k - $90k'
        },
        {
          id: '6',
          title: 'Software Engineer - Backend Focus',
          company: 'API Company',
          location: 'Remote',
          postedTime: '7 hours ago',
          description: 'Build robust APIs that developers love to use...',
          requirements: ['Python', 'FastAPI', 'PostgreSQL', 'Docker', '3+ years experience'],
          url: 'https://linkedin.com/jobs/view/128',
          type: 'Full-time',
          salary: '$95k - $125k'
        },
        {
          id: '7',
          title: 'Frontend Developer',
          company: 'Design Studio',
          location: 'Los Angeles, CA',
          postedTime: '8 hours ago',
          description: 'Create beautiful, responsive user interfaces...',
          requirements: ['React', 'TypeScript', 'CSS3', 'Figma', '2+ years experience'],
          url: 'https://linkedin.com/jobs/view/129',
          type: 'Full-time',
          salary: '$80k - $100k'
        },
        {
          id: '8',
          title: 'Symfony Developer',
          company: 'Enterprise Solutions',
          location: 'Austin, TX',
          postedTime: '9 hours ago',
          description: 'Work on enterprise-level applications using Symfony framework...',
          requirements: ['PHP', 'Symfony', 'MySQL', 'Docker', '4+ years experience'],
          url: 'https://linkedin.com/jobs/view/130',
          type: 'Full-time',
          salary: '$90k - $120k'
        },
        {
          id: '9',
          title: 'WordPress Developer',
          company: 'Content Agency',
          location: 'Remote',
          postedTime: '10 hours ago',
          description: 'Build custom WordPress themes and plugins...',
          requirements: ['PHP', 'WordPress', 'CSS', 'JavaScript', '2+ years experience'],
          url: 'https://linkedin.com/jobs/view/131',
          type: 'Full-time',
          salary: '$60k - $80k'
        },
        {
          id: '10',
          title: 'Full Stack Developer (PHP + React)',
          company: 'Tech Startup',
          location: 'Remote',
          postedTime: '11 hours ago',
          description: 'Modern full-stack development with PHP backend and React frontend...',
          requirements: ['PHP', 'Laravel', 'React', 'MySQL', '3+ years experience'],
          url: 'https://linkedin.com/jobs/view/132',
          type: 'Full-time',
          salary: '$85k - $115k'
        }
      ];

      // Simulate progress updates
      for (let i = 0; i <= 100; i += 20) {
        setScrapingProgress(i);
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // Filter jobs from past 24 hours and match search criteria
      const filteredJobs = mockJobs.filter(job => {
        const timeMatch = job.postedTime.includes('hours ago') || job.postedTime.includes('hour ago');
        const queryMatch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          job.description.toLowerCase().includes(searchQuery.toLowerCase());
        const locationMatch = location === 'Remote' ? job.location.includes('Remote') : true;
        
        return timeMatch && queryMatch && locationMatch;
      });

      setScrapedJobs(filteredJobs);
      onJobsFound(filteredJobs);
      
    } catch (err) {
      setError('Failed to scrape LinkedIn jobs. Please try again.');
    } finally {
      setIsScraping(false);
      setScrapingProgress(0);
    }
  };

  const addJobToAgent = (job: LinkedInJob) => {
    onAddJob(job);
    // Remove from scraped jobs to avoid duplicates
    setScrapedJobs(prev => prev.filter(j => j.id !== job.id));
  };

  const addAllJobs = () => {
    scrapedJobs.forEach(job => onAddJob(job));
    setScrapedJobs([]);
  };

  return (
    <div className={styles.linkedinScraper}>
      <h3>🔍 LinkedIn Job Scraper</h3>
      <p className={styles.scraperDescription}>
        Automatically fetch recent job postings from LinkedIn (past 24 hours)
      </p>

      <div className={styles.scraperControls}>
        <div className={styles.searchInputs}>
          <input
            type="text"
            placeholder="Job title or keywords"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.scraperInput}
          />
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className={styles.scraperSelect}
          >
            <option value="Remote">Remote</option>
            <option value="Any">Any Location</option>
            <option value="San Francisco">San Francisco</option>
            <option value="New York">New York</option>
            <option value="Austin">Austin</option>
            <option value="Los Angeles">Los Angeles</option>
          </select>
        </div>
        
        <button
          onClick={scrapeLinkedInJobs}
          disabled={isScraping}
          className={styles.scrapeBtn}
        >
          {isScraping ? '🔍 Scraping...' : '🔍 Scrape LinkedIn Jobs'}
        </button>
      </div>

      {isScraping && (
        <div className={styles.scrapingProgress}>
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill} 
              style={{ width: `${scrapingProgress}%` }}
            ></div>
          </div>
          <p>Scraping LinkedIn for recent job postings... {scrapingProgress}%</p>
        </div>
      )}

      {error && (
        <div className={styles.scraperError}>
          <p>❌ {error}</p>
        </div>
      )}

      {scrapedJobs.length > 0 && (
        <div className={styles.scrapedJobs}>
          <div className={styles.scrapedJobsHeader}>
            <h4>📋 Found {scrapedJobs.length} Recent Jobs</h4>
            <button
              onClick={addAllJobs}
              className={styles.addAllBtn}
            >
              ➕ Add All Jobs
            </button>
          </div>
          
          <div className={styles.scrapedJobsList}>
            {scrapedJobs.map(job => (
              <div key={job.id} className={styles.scrapedJobCard}>
                <div className={styles.scrapedJobInfo}>
                  <h5>{job.title}</h5>
                  <p><strong>{job.company}</strong> • {job.location}</p>
                  <p className={styles.postedTime}>Posted: {job.postedTime}</p>
                  {job.salary && <p className={styles.salary}>💰 {job.salary}</p>}
                  <div className={styles.requirements}>
                    <strong>Requirements:</strong> {job.requirements.slice(0, 3).join(', ')}
                    {job.requirements.length > 3 && '...'}
                  </div>
                </div>
                <div className={styles.scrapedJobActions}>
                  <a 
                    href={job.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className={styles.viewJobBtn}
                  >
                    👁️ View
                  </a>
                  <button
                    onClick={() => addJobToAgent(job)}
                    className={styles.addJobBtn}
                  >
                    ➕ Add
                  </button>
                  <button
                    onClick={() => {
                      // Add tailored options for LinkedIn jobs
                      console.log('Tailored options for LinkedIn job:', job);
                    }}
                    className={styles.tailoredBtn}
                  >
                    🎯 AI Tailor
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isScraping && scrapedJobs.length === 0 && !error && (
        <div className={styles.noJobsMessage}>
          <p>🎯 Click "Scrape LinkedIn Jobs" to find recent job postings</p>
          <p>• Automatically fetches jobs from the past 24 hours</p>
          <p>• Filters by your search criteria</p>
          <p>• One-click addition to your job agent</p>
        </div>
      )}
    </div>
  );
};

export default LinkedInJobScraper;
