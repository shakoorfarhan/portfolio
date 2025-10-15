"use client";

import { useState } from 'react';
import LinkedInJobScraper from './LinkedInJobScraper';
import JobApplicationFlow from './JobApplicationFlow';
import styles from '../styles/Portfolio.module.css';

interface JobPosting {
  id: string;
  title: string;
  company: string;
  description: string;
  requirements: string[];
  location: string;
  type: string;
  salary?: string;
  url?: string;
  postedTime?: string;
  source?: 'manual' | 'linkedin';
}

interface Application {
  id: string;
  jobPosting: JobPosting;
  status: 'applied' | 'interviewing' | 'rejected' | 'accepted';
  appliedDate: Date;
  responseDate?: Date;
  customResume?: string;
  customCoverLetter?: string;
  notes?: string;
  applicationId?: string;
  confirmationEmail?: string;
}

const JobAgentSection = () => {
  const [jobPostings, setJobPostings] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [currentJob, setCurrentJob] = useState<JobPosting | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<string>('');
  const [showJobForm, setShowJobForm] = useState(false);
  const [showApplicationFlow, setShowApplicationFlow] = useState(false);
  const [selectedJobForApplication, setSelectedJobForApplication] = useState<JobPosting | null>(null);
  const [newJob, setNewJob] = useState({
    title: '',
    company: '',
    description: '',
    requirements: '',
    location: '',
    type: 'Full-time',
    salary: '',
    url: ''
  });

  const analyzeJobPosting = async (job: JobPosting) => {
    setIsAnalyzing(true);
    setCurrentJob(job);
    
    // Simulate AI analysis with more realistic content
    setTimeout(() => {
      const matchScore = Math.floor(Math.random() * 30) + 70; // 70-100%
      const analysis = `
🤖 AI Agent Analysis for ${job.title} at ${job.company}

📊 Job Match Score: ${matchScore}%

🎯 Key Requirements Identified:
${job.requirements.map(req => `• ${req}`).join('\n')}

💡 Resume Customization Suggestions:
• Highlight Symfony/Laravel experience prominently
• Emphasize full-stack capabilities with React/Next.js
• Add specific metrics: "Built scalable APIs serving 10K+ users"
• Include relevant keywords: ${job.requirements.slice(0, 3).join(', ')}
• Quantify achievements: "Reduced API response time by 40%"

📝 Cover Letter Focus Areas:
• Address specific requirement: ${job.requirements[0]}
• Connect your experience to ${job.company}'s needs
• Show enthusiasm for the company's mission
• Mention relevant projects that demonstrate required skills

⚡ Quick Actions:
• Customize resume for this role
• Generate tailored cover letter
• Track application status
• Set follow-up reminders

🎯 Application Strategy:
• Apply within 24 hours for best visibility
• Follow up after 1 week
• Connect with hiring manager on LinkedIn
• Prepare for technical interview questions

${job.source === 'linkedin' ? `🔗 LinkedIn Job Details:
• Posted: ${job.postedTime}
• Direct application link available
• Company profile research recommended` : ''}
      `;
      setAnalysis(analysis);
      setIsAnalyzing(false);
    }, 2000);
  };

  const addJobPosting = () => {
    if (!newJob.title || !newJob.company) return;
    
    const requirements = newJob.requirements.split(',').map(req => req.trim()).filter(req => req);
    
    const job: JobPosting = {
      id: Date.now().toString(),
      title: newJob.title,
      company: newJob.company,
      description: newJob.description,
      requirements,
      location: newJob.location,
      type: newJob.type,
      salary: newJob.salary,
      url: newJob.url,
      source: 'manual'
    };
    
    setJobPostings([...jobPostings, job]);
    setNewJob({
      title: '',
      company: '',
      description: '',
      requirements: '',
      location: '',
      type: 'Full-time',
      salary: '',
      url: ''
    });
    setShowJobForm(false);
  };

  const addLinkedInJob = (linkedInJob: any) => {
    const job: JobPosting = {
      id: Date.now().toString(),
      title: linkedInJob.title,
      company: linkedInJob.company,
      description: linkedInJob.description,
      requirements: linkedInJob.requirements,
      location: linkedInJob.location,
      type: linkedInJob.type,
      salary: linkedInJob.salary,
      url: linkedInJob.url,
      postedTime: linkedInJob.postedTime,
      source: 'linkedin'
    };
    
    setJobPostings([...jobPostings, job]);
  };

  const startApplicationProcess = (job: JobPosting) => {
    setSelectedJobForApplication(job);
    setShowApplicationFlow(true);
  };

  const handleApplicationComplete = (applicationData: any) => {
    // Create a new application record
    const newApplication: Application = {
      id: Date.now().toString(),
      jobPosting: selectedJobForApplication!,
      status: 'applied',
      appliedDate: new Date(),
      notes: `Applied via AI Agent${selectedJobForApplication?.source === 'linkedin' ? ' (LinkedIn)' : ''}`,
      applicationId: applicationData.id,
      confirmationEmail: applicationData.confirmationEmail
    };
    
    setApplications([...applications, newApplication]);
    setShowApplicationFlow(false);
    setSelectedJobForApplication(null);
  };

  const closeApplicationFlow = () => {
    setShowApplicationFlow(false);
    setSelectedJobForApplication(null);
  };

  const updateApplicationStatus = (appId: string, newStatus: Application['status']) => {
    setApplications(applications.map(app => 
      app.id === appId ? { ...app, status: newStatus } : app
    ));
  };

  const removeJob = (jobId: string) => {
    setJobPostings(jobPostings.filter(job => job.id !== jobId));
    setApplications(applications.filter(app => app.jobPosting.id !== jobId));
  };

  const handleLinkedInJobsFound = (jobs: any[]) => {
    // This function is called when LinkedIn scraper finds jobs
    // Jobs are already added via addLinkedInJob when user clicks "Add"
  };

  return (
    <section className={styles.section} id="job-agent">
      <div className={styles.container}>
        <h2 className={styles.sectionTitle}>🤖 AI Job Application Agent</h2>
        <p className={styles.sectionDescription}>
          Let AI help you land your dream job! This agent analyzes job postings, 
          customizes your resume, and tracks your applications with intelligent insights.
        </p>

        {/* LinkedIn Job Scraper Section */}
        <div className={styles.linkedinSection}>
          <LinkedInJobScraper 
            onJobsFound={handleLinkedInJobsFound}
            onAddJob={addLinkedInJob}
          />
        </div>

        <div className={styles.jobAgentGrid}>
          {/* Job Postings */}
          <div className={styles.jobPostings}>
            <div className={styles.sectionHeader}>
              <h3>📋 Job Postings ({jobPostings.length})</h3>
              <button 
                onClick={() => setShowJobForm(!showJobForm)}
                className={styles.addJobBtn}
              >
                {showJobForm ? 'Cancel' : '+ Add Job Manually'}
              </button>
            </div>
            
            {showJobForm && (
              <div className={styles.jobForm}>
                <input
                  type="text"
                  placeholder="Job Title"
                  value={newJob.title}
                  onChange={(e) => setNewJob({...newJob, title: e.target.value})}
                  className={styles.formInput}
                />
                <input
                  type="text"
                  placeholder="Company"
                  value={newJob.company}
                  onChange={(e) => setNewJob({...newJob, company: e.target.value})}
                  className={styles.formInput}
                />
                <input
                  type="text"
                  placeholder="Location"
                  value={newJob.location}
                  onChange={(e) => setNewJob({...newJob, location: e.target.value})}
                  className={styles.formInput}
                />
                <select
                  value={newJob.type}
                  onChange={(e) => setNewJob({...newJob, type: e.target.value})}
                  className={styles.formSelect}
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                </select>
                <textarea
                  placeholder="Job Description"
                  value={newJob.description}
                  onChange={(e) => setNewJob({...newJob, description: e.target.value})}
                  className={styles.formTextarea}
                  rows={3}
                />
                <textarea
                  placeholder="Requirements (comma-separated)"
                  value={newJob.requirements}
                  onChange={(e) => setNewJob({...newJob, requirements: e.target.value})}
                  className={styles.formTextarea}
                  rows={2}
                />
                <input
                  type="text"
                  placeholder="Salary (optional)"
                  value={newJob.salary}
                  onChange={(e) => setNewJob({...newJob, salary: e.target.value})}
                  className={styles.formInput}
                />
                <input
                  type="url"
                  placeholder="Job URL (optional)"
                  value={newJob.url}
                  onChange={(e) => setNewJob({...newJob, url: e.target.value})}
                  className={styles.formInput}
                />
                <button 
                  onClick={addJobPosting}
                  className={styles.submitBtn}
                  disabled={!newJob.title || !newJob.company}
                >
                  Add Job Posting
                </button>
              </div>
            )}
            
            {jobPostings.length === 0 ? (
              <div className={styles.noJobsMessage}>
                <p>🎯 No jobs added yet!</p>
                <p>• Use the LinkedIn scraper above to find recent jobs</p>
                <p>• Or add jobs manually using the form</p>
              </div>
            ) : (
              jobPostings.map(job => (
                <div key={job.id} className={`${styles.jobCard} ${job.source === 'linkedin' ? styles.linkedinJob : ''}`}>
                  <div className={styles.jobHeader}>
                    <h4>{job.title}</h4>
                    <button 
                      onClick={() => removeJob(job.id)}
                      className={styles.removeBtn}
                      title="Remove job"
                    >
                      ×
                    </button>
                  </div>
                  <p><strong>{job.company}</strong> • {job.location}</p>
                  <p>{job.type} {job.salary && `• ${job.salary}`}</p>
                  {job.source === 'linkedin' && job.postedTime && (
                    <p className={styles.linkedinMeta}>📅 {job.postedTime}</p>
                  )}
                  {job.url && (
                    <p><a href={job.url} target="_blank" rel="noopener noreferrer" className={styles.jobUrl}>
                      {job.source === 'linkedin' ? 'View on LinkedIn →' : 'View Job Posting →'}
                    </a></p>
                  )}
                  <div className={styles.jobActions}>
                    <button 
                      onClick={() => analyzeJobPosting(job)}
                      className={styles.analyzeBtn}
                    >
                      🔍 Analyze
                    </button>
                    <button 
                      onClick={() => startApplicationProcess(job)}
                      className={styles.applyBtn}
                    >
                      📝 Apply Now
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* AI Analysis */}
          <div className={styles.aiAnalysis}>
            <h3>🧠 AI Analysis</h3>
            {isAnalyzing ? (
              <div className={styles.loading}>
                <p>🤖 AI Agent is analyzing...</p>
                <div className={styles.spinner}></div>
                <p>Analyzing requirements, skills match, and application strategy...</p>
              </div>
            ) : currentJob ? (
              <div className={styles.analysisResult}>
                <h4>Analysis for: {currentJob.title}</h4>
                <pre className={styles.analysisText}>{analysis}</pre>
                <button 
                  onClick={() => startApplicationProcess(currentJob)}
                  className={styles.applyFromAnalysisBtn}
                >
                  🚀 Start Application Process
                </button>
              </div>
            ) : (
              <div className={styles.noAnalysis}>
                <p>🎯 Select a job posting to get AI-powered analysis</p>
                <p>• Skills match scoring</p>
                <p>• Resume customization tips</p>
                <p>• Cover letter guidance</p>
                <p>• Application strategy</p>
              </div>
            )}
          </div>

          {/* Application Tracking */}
          <div className={styles.applicationTracking}>
            <h3>📊 Application Tracker</h3>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.statNumber}>{applications.length}</span>
                <span className={styles.statLabel}>Total Applications</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statNumber}>
                  {applications.filter(app => app.status === 'interviewing').length}
                </span>
                <span className={styles.statLabel}>Interviews</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statNumber}>
                  {applications.filter(app => app.status === 'rejected').length}
                </span>
                <span className={styles.statLabel}>Rejections</span>
              </div>
            </div>
            
            {applications.length === 0 ? (
              <p className={styles.noApplications}>No applications yet. Start applying to jobs!</p>
            ) : (
              applications.map(app => (
                <div key={app.id} className={styles.applicationCard}>
                  <h4>{app.jobPosting.title}</h4>
                  <p>{app.jobPosting.company}</p>
                  <p>Applied: {app.appliedDate.toLocaleDateString()}</p>
                  {app.applicationId && (
                    <p className={styles.applicationId}>ID: {app.applicationId}</p>
                  )}
                  {app.confirmationEmail && (
                    <p className={styles.confirmationEmail}>Confirmation: {app.confirmationEmail}</p>
                  )}
                  <div className={styles.statusControl}>
                    <span>Status: </span>
                    <select
                      value={app.status}
                      onChange={(e) => updateApplicationStatus(app.id, e.target.value as Application['status'])}
                      className={styles.statusSelect}
                    >
                      <option value="applied">Applied</option>
                      <option value="interviewing">Interviewing</option>
                      <option value="rejected">Rejected</option>
                      <option value="accepted">Accepted</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Job Application Insights */}
        <div className={styles.insights}>
          <h3>💡 Job Application Insights & Best Practices</h3>
          <div className={styles.insightGrid}>
            <div className={styles.insight}>
              <h4>🚫 What slows down job seekers most?</h4>
              <p>• Tailoring resumes for each position (takes 2-3 hours)</p>
              <p>• Writing personalized cover letters (1-2 hours each)</p>
              <p>• Tracking multiple applications across platforms</p>
              <p>• Following up on applications (often forgotten)</p>
              <p>• Researching companies before interviews</p>
            </div>
            <div className={styles.insight}>
              <h4>✅ Best practices for success:</h4>
              <p>• Customize resume for each role (highlight relevant skills)</p>
              <p>• Write targeted cover letters addressing specific requirements</p>
              <p>• Follow up within 1 week of application</p>
              <p>• Track all applications in one place</p>
              <p>• Network and get referrals when possible</p>
            </div>
            <div className={styles.insight}>
              <h4>📈 Typical response rates by method:</h4>
              <p>• Online applications: 2-5% response rate</p>
              <p>• Referrals: 15-25% response rate</p>
              <p>• Targeted outreach: 10-15% response rate</p>
              <p>• Networking events: 20-30% response rate</p>
              <p>• Company career pages: 3-7% response rate</p>
            </div>
            <div className={styles.insight}>
              <h4>🎯 AI Agent Benefits:</h4>
              <p>• Instant job analysis and skills matching</p>
              <p>• Automated resume customization suggestions</p>
              <p>• Cover letter focus areas identified</p>
              <p>• Application tracking and follow-up reminders</p>
              <p>• Data-driven insights for better applications</p>
            </div>
          </div>
        </div>
      </div>

      {/* Application Flow Modal */}
      {showApplicationFlow && selectedJobForApplication && (
        <JobApplicationFlow
          job={selectedJobForApplication}
          onApplicationComplete={handleApplicationComplete}
          onClose={closeApplicationFlow}
        />
      )}
    </section>
  );
};

export default JobAgentSection;
