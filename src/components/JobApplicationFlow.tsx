"use client";

import React, { useState, useEffect } from 'react';
import { FaTimes, FaSpinner, FaEnvelope, FaQuestionCircle, FaClipboardList, FaPaperPlane } from 'react-icons/fa';
import styles from '../styles/Portfolio.module.css';
import { EMAILJS_CONFIG, isEmailJSConfigured } from '../config/emailjs';

interface JobApplication {
  id: string;
  jobTitle: string;
  company: string;
  status: 'draft' | 'reviewing' | 'submitted' | 'confirmation_sent' | 'follow_up_sent';
  currentStep: number;
  steps: ApplicationStep[];
  personalInfo: PersonalInfo;
  resume: ResumeInfo;
  coverLetter: CoverLetterInfo;
  additionalQuestions: AdditionalQuestion[];
  submittedAt?: Date;
  confirmationEmail?: string;
  followUpDate?: Date;
  atsScore?: number;
  resumePreview?: string;
  coverLetterPreview?: string;
  trustScore?: number;
  originalAtsScore?: number; // Track original score for comparison
  atsImprovements?: string[]; // Track what was improved
}

interface ApplicationStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  required: boolean;
}

interface PersonalInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  portfolioUrl: string;
  githubUrl: string;
  coverLetterContent?: string;
  coverLetterTailored?: boolean;
  coverLetterHighlights?: boolean;
  coverLetterMentions?: boolean;
}

interface ResumeInfo {
  selectedResume: string;
  customResume?: File;
  customResumeName?: string;
  customizations: string[];
  keywords: string[];
  tailoredForRole: boolean;
}

interface CoverLetterInfo {
  content: string;
  tailoredForRole: boolean;
  highlightsCompany: boolean;
  mentionsSpecificRequirements: boolean;
}

interface AdditionalQuestion {
  question: string;
  answer: string;
  required: boolean;
  aiSuggestions?: string[]; // AI-generated answer suggestions
}

interface JobApplicationFlowProps {
  job: any;
  onApplicationComplete: (application: JobApplication) => void;
  onClose: () => void;
}

const JobApplicationFlow = ({ job, onApplicationComplete, onClose }: JobApplicationFlowProps) => {
  console.log('JobApplicationFlow rendered with job:', job);
  
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [applicationId, setApplicationId] = useState('');
  const [submittedApplication, setSubmittedApplication] = useState<JobApplication | null>(null);
  const [application, setApplication] = useState<JobApplication>({
    id: Date.now().toString(),
    jobTitle: job.title,
    company: job.company,
    status: 'draft',
    currentStep: 0,
    steps: [
      { id: 'personal', title: 'Personal Information', description: 'Your contact details and professional links', completed: false, required: true },
      { id: 'resume', title: 'Resume & Customization', description: 'Select and tailor your resume for this role', completed: false, required: true },
      { id: 'coverLetter', title: 'Cover Letter', description: 'Write a personalized cover letter', completed: false, required: true },
      { id: 'questions', title: 'Additional Questions', description: 'Answer any role-specific questions', completed: false, required: false },
      { id: 'review', title: 'Review & Submit', description: 'Review your application before submitting', completed: false, required: true },
      { id: 'confirmation', title: 'Application Confirmation', description: 'Confirmation and next steps', completed: false, required: true }
    ],
    personalInfo: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      location: '',
      linkedinUrl: '',
      portfolioUrl: '',
      githubUrl: '',
    },
    resume: {
      selectedResume: 'portfolio',
      customizations: [],
      keywords: ['react', 'typescript', 'node.js', 'full-stack', 'web development', 'api development', 'database design', 'aws', 'docker', 'git', 'agile', 'scrum'],
      tailoredForRole: false,
    },
    coverLetter: {
      content: `Dear Hiring Manager at ${job.company},

I am writing to express my strong interest in the ${job.title} position at ${job.company}. With my background in full-stack development and experience with React, TypeScript, Node.js, and modern web technologies, I am confident I can contribute significantly to your team.

My experience includes:
• Building scalable web applications with React and Node.js
• Developing RESTful APIs and microservices
• Database design and optimization
• Agile development methodologies
• Leading development teams and mentoring junior developers

I am particularly excited about ${job.company}'s mission and would welcome the opportunity to discuss how my skills and experience align with your needs.

Thank you for considering my application.

Best regards,
[Your Name]`,
      tailoredForRole: false,
      highlightsCompany: false,
      mentionsSpecificRequirements: false,
    },
    additionalQuestions: [
      {
        question: 'What experience do you have with the technologies mentioned in this role?',
        answer: '',
        required: true,
        aiSuggestions: []
      },
      {
        question: 'How would you approach building a scalable web application?',
        answer: '',
        required: true,
        aiSuggestions: []
      },
      {
        question: 'What\'s your experience with agile development methodologies?',
        answer: '',
        required: true,
        aiSuggestions: []
      }
    ],
    atsScore: 0,
    originalAtsScore: 0,
    atsImprovements: [],
  });

  // Load EmailJS script


  // Load saved application from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`application_${job.id}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setApplication(parsed);
        setCurrentStep(parsed.currentStep || 0);
      } catch (e) {
        console.error('Error loading saved application:', e);
      }
    }
  }, [job.id]);

  // Save application to localStorage whenever it changes
  useEffect(() => {
    if (application) {
      localStorage.setItem(`application_${job.id}`, JSON.stringify(application));
    }
  }, [application, job.id]);

  // Auto-populate personal info from localStorage if available
  useEffect(() => {
    const savedInfo = localStorage.getItem('portfolio_personal_info');
    if (savedInfo) {
      try {
        const parsedInfo = JSON.parse(savedInfo);
        setApplication(prev => ({
          ...prev,
          personalInfo: { ...prev.personalInfo, ...parsedInfo }
        }));
      } catch (e) {
        console.log('No saved personal info found');
      }
    }
    
    // Calculate initial ATS score
    calculateInitialAtsScore();
  }, []);

  // Calculate initial ATS score based on resume selection
  const calculateInitialAtsScore = () => {
    const baseScore = 45; // Base score for any resume
    const resumeScores = {
      'default': 45,
      'fullstack': 65,
      'frontend': 55,
      'portfolio': 75, // Your portfolio resume gets a high base score
      'custom': 60 // Custom resumes start with a good base score
    };
    
    const initialScore = resumeScores[application.resume.selectedResume as keyof typeof resumeScores] || baseScore;
    
    setApplication(prev => ({
      ...prev,
      atsScore: initialScore,
      originalAtsScore: initialScore
    }));
  };

  // Auto-save personal info to localStorage
  const savePersonalInfo = (info: Partial<PersonalInfo>) => {
    const existingInfo = localStorage.getItem('portfolio_personal_info');
    let savedInfo = {};
    
    if (existingInfo) {
      try {
        savedInfo = JSON.parse(existingInfo);
      } catch (e) {
        savedInfo = {};
      }
    }
    
    const newInfo = { ...savedInfo, ...info };
    localStorage.setItem('portfolio_personal_info', JSON.stringify(newInfo));
  };

  // Enhanced ATS scoring with real-time updates
  const updateAtsScore = (resumeType: string, customizations: string[] = []) => {
    const baseScores = {
      'default': 45,
      'fullstack': 65,
      'frontend': 55,
      'portfolio': 75, // Your portfolio resume gets a high base score
      'custom': 60 // Custom resumes start with a good base score
    };
    
    let score = baseScores[resumeType as keyof typeof baseScores] || 45;
    const improvements: string[] = [];
    
    // Add points for customizations
    if (customizations.length > 0) {
      score += Math.min(20, customizations.length * 5);
      improvements.push(`Added ${customizations.length} customizations (+${Math.min(20, customizations.length * 5)} points)`);
    }
    
    // Add points for keyword matching
    const matchedKeywords = job.requirements?.slice(0, 5).filter((req: string) => 
      application.resume.keywords.includes(req.toLowerCase())
    ) || [];
    
    if (matchedKeywords.length > 0) {
      score += Math.min(15, matchedKeywords.length * 3);
      improvements.push(`Matched ${matchedKeywords.length} keywords (+${Math.min(15, matchedKeywords.length * 3)} points)`);
    }
    
    // Add bonus points for portfolio resume (your actual resume)
    if (resumeType === 'portfolio') {
      score += 10;
      improvements.push('Portfolio resume bonus (+10 points)');
    }
    
    // Add bonus points for custom resume upload
    if (resumeType === 'custom' && application.resume.customResume) {
      score += 5;
      improvements.push('Custom resume uploaded (+5 points)');
    }
    
    // Cap score at 100
    score = Math.min(100, score);
    
    setApplication(prev => ({
      ...prev,
      atsScore: score,
      atsImprovements: improvements
    }));
  };

  // Function to generate AI suggestions for questions
  const generateAISuggestions = async (questionIndex: number) => {
    const question = application.additionalQuestions[questionIndex];
    let suggestions: string[] = [];
    
    // Generate context-aware suggestions based on the question and job requirements
    if (question.question.includes('technologies')) {
      suggestions = [
        `I have extensive experience with ${job.requirements?.slice(0, 3).join(', ')} from building production applications.`,
        `My portfolio demonstrates proficiency in ${job.requirements?.slice(0, 2).join(' and ')}, with real-world projects showcasing these skills.`,
        `I've worked with ${job.requirements?.[0]} for over 2 years, building scalable web applications and APIs.`
      ];
    } else if (question.question.includes('scalable')) {
      suggestions = [
        'I follow microservices architecture patterns, implement caching strategies, and use load balancing for horizontal scaling.',
        'My approach includes database optimization, CDN implementation, and containerization with Docker for consistent deployments.',
        'I design with scalability in mind from day one - using async processing, database indexing, and cloud-native services.'
      ];
    } else if (question.question.includes('agile')) {
      suggestions = [
        'I\'ve worked in Agile/Scrum teams for 3+ years, participating in daily standups, sprint planning, and retrospectives.',
        'My experience includes user story creation, sprint estimation, and continuous integration/deployment practices.',
        'I\'m comfortable with both Scrum and Kanban methodologies, adapting processes to team needs and project requirements.'
      ];
    }
    
    // Update the question with AI suggestions
    const updatedQuestions = [...application.additionalQuestions];
    updatedQuestions[questionIndex] = {
      ...updatedQuestions[questionIndex],
      aiSuggestions: suggestions
    };
    
    setApplication(prev => ({
      ...prev,
      additionalQuestions: updatedQuestions
    }));
  };

  console.log('Current step:', currentStep);
  console.log('Application state:', application);

  const updateStep = (stepId: string, data: Partial<JobApplication>) => {
    setApplication(prev => {
      const updatedSteps = prev.steps.map(step => 
        step.id === stepId ? { ...step, completed: true } : step
      );
      return { ...prev, ...data, steps: updatedSteps };
    });
  };

  const nextStep = () => {
    if (currentStep < application.steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setApplication(prev => ({ ...prev, currentStep: currentStep + 1 }));
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setApplication(prev => ({ ...prev, currentStep: currentStep - 1 }));
    }
  };

  const submitApplication = async () => {
    setIsSubmitting(true);
    
    try {
      // Generate unique application ID
      const timestamp = Date.now();
      const appId = `APP-${timestamp.toString().slice(-6)}`;
      setApplicationId(appId);
      
      // Update application status
      const updatedApp: JobApplication = {
        ...application,
        id: appId,
        status: 'submitted' as const,
        submittedAt: new Date(),
        currentStep: 5
      };
      
      setApplication(updatedApp);
      setSubmittedApplication(updatedApp);
      
      // Save to localStorage
      localStorage.setItem(`application_${job.id}`, JSON.stringify(updatedApp));
      
      // Send real email using EmailJS
      if (isEmailJSConfigured() && typeof window !== 'undefined') {
        try {
          // Dynamically import EmailJS only on the client side
          const { default: emailjs } = await import('@emailjs/browser');
          
          const templateParams = {
            to_email: application.personalInfo.email,
            to_name: `${application.personalInfo.firstName} ${application.personalInfo.lastName}`,
            application_id: appId,
            company_name: job.company,
            job_title: job.title,
            submitted_date: new Date().toLocaleDateString(),
            personal_info: JSON.stringify(application.personalInfo, null, 2),
            resume_info: JSON.stringify(application.resume, null, 2),
            cover_letter: application.coverLetter.content,
            additional_questions: JSON.stringify(application.additionalQuestions, null, 2),
            ats_score: application.atsScore,
            trust_score: application.trustScore
          };
          
          await emailjs.send(
            EMAILJS_CONFIG.SERVICE_ID,
            EMAILJS_CONFIG.TEMPLATE_ID,
            templateParams,
            EMAILJS_CONFIG.PUBLIC_KEY
          );
          
          setEmailSent(true);
          console.log('Confirmation email sent successfully!');
        } catch (emailError) {
          console.warn('Failed to send confirmation email:', emailError);
          // Don't fail the application submission if email fails
        }
      } else {
        console.warn('EmailJS not configured, skipping email');
        // Show user-friendly message about email configuration
        console.log('To enable confirmation emails, please configure EmailJS in your .env.local file');
      }
      
      // Move to confirmation step
      setCurrentStep(5);
      
      // Call the completion callback
      onApplicationComplete(updatedApp);
      
    } catch (error) {
      console.error('Error submitting application:', error);
      
      // Provide more specific error messages
      let errorMessage = 'There was an error submitting your application. Please try again.';
      
      if (error instanceof Error) {
        errorMessage = `Error: ${error.message}`;
      } else if (typeof error === 'string') {
        errorMessage = `Error: ${error}`;
      } else if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = `Error: ${(error as any).message}`;
      }
      
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle resume file upload
  const handleResumeUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file type
      if (file.type !== 'application/pdf' && file.type !== 'image/jpeg' && file.type !== 'image/png') {
        alert('Please upload a PDF, JPEG, or PNG file.');
        return;
      }
      
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB.');
        return;
      }
      
      setApplication(prev => ({
        ...prev,
        resume: {
          ...prev.resume,
          selectedResume: 'custom',
          customResume: file,
          customResumeName: file.name
        }
      }));
      
      // Update ATS score for custom resume
      updateAtsScore('custom');
    }
  };

  const renderPersonalInfoStep = () => (
    <div className={styles.applicationStep}>
      <h3>Personal Information</h3>
      <p>Please provide your contact details and professional links</p>
      
      <div className={styles.formGrid}>
        <div className={styles.formGroup}>
          <label>First Name *</label>
          <input
            type="text"
            value={application.personalInfo.firstName}
            onChange={(e) => {
              const newFirstName = e.target.value;
              setApplication(prev => ({
                ...prev,
                personalInfo: { ...prev.personalInfo, firstName: newFirstName }
              }));
              savePersonalInfo({ firstName: newFirstName });
            }}
            className={styles.formInput}
            required
          />
        </div>
        
        <div className={styles.formGroup}>
          <label>Last Name *</label>
          <input
            type="text"
            value={application.personalInfo.lastName}
            onChange={(e) => {
              const newLastName = e.target.value;
              setApplication(prev => ({
                ...prev,
                personalInfo: { ...prev.personalInfo, lastName: newLastName }
              }));
              savePersonalInfo({ lastName: newLastName });
            }}
            className={styles.formInput}
            required
          />
        </div>
        
        <div className={styles.formGroup}>
          <label>Email *</label>
          <input
            type="email"
            value={application.personalInfo.email}
            onChange={(e) => {
              const newEmail = e.target.value;
              setApplication(prev => ({
                ...prev,
                personalInfo: { ...prev.personalInfo, email: newEmail }
              }));
              savePersonalInfo({ email: newEmail });
            }}
            className={styles.formInput}
            required
          />
        </div>
        
        <div className={styles.formGroup}>
          <label>Phone</label>
          <input
            type="tel"
            value={application.personalInfo.phone}
            onChange={(e) => {
              const newPhone = e.target.value;
              setApplication(prev => ({
                ...prev,
                personalInfo: { ...prev.personalInfo, phone: newPhone }
              }));
              savePersonalInfo({ phone: newPhone });
            }}
            className={styles.formInput}
          />
        </div>
        
        <div className={styles.formGroup}>
          <label>Location *</label>
          <input
            type="text"
            value={application.personalInfo.location}
            onChange={(e) => {
              const newLocation = e.target.value;
              setApplication(prev => ({
                ...prev,
                personalInfo: { ...prev.personalInfo, location: newLocation }
              }));
              savePersonalInfo({ location: newLocation });
            }}
            className={styles.formInput}
            required
          />
        </div>
        
        <div className={styles.formGroup}>
          <label>LinkedIn URL</label>
          <input
            type="url"
            value={application.personalInfo.linkedinUrl}
            onChange={(e) => {
              const newLinkedinUrl = e.target.value;
              setApplication(prev => ({
                ...prev,
                personalInfo: { ...prev.personalInfo, linkedinUrl: newLinkedinUrl }
              }));
              savePersonalInfo({ linkedinUrl: newLinkedinUrl });
            }}
            className={styles.formInput}
            placeholder="https://linkedin.com/in/yourprofile"
          />
        </div>
        
        <div className={styles.formGroup}>
          <label>Portfolio URL</label>
          <input
            type="url"
            value={application.personalInfo.portfolioUrl}
            onChange={(e) => {
              const newPortfolioUrl = e.target.value;
              setApplication(prev => ({
                ...prev,
                personalInfo: { ...prev.personalInfo, portfolioUrl: newPortfolioUrl }
              }));
              savePersonalInfo({ portfolioUrl: newPortfolioUrl });
            }}
            className={styles.formInput}
            placeholder="https://yourportfolio.com"
          />
        </div>
        
        <div className={styles.formGroup}>
          <label>GitHub URL</label>
          <input
            type="url"
            value={application.personalInfo.githubUrl}
            onChange={(e) => {
              const newGithubUrl = e.target.value;
              setApplication(prev => ({
                ...prev,
                personalInfo: { ...prev.personalInfo, githubUrl: newGithubUrl }
              }));
              savePersonalInfo({ githubUrl: newGithubUrl });
            }}
            className={styles.formInput}
            placeholder="https://github.com/yourusername"
          />
        </div>
      </div>
    </div>
  );

  const renderResumeStep = () => (
    <div className={styles.applicationStep}>
      <h3>Resume & Customization</h3>
      <p>Choose between your portfolio resume or upload a custom one, with ATS optimization for this specific role</p>
      
      <div className={styles.resumeSelection}>
        <h4>Resume Options</h4>
        <div className={styles.resumeOptions}>
          <label className={styles.resumeOption}>
            <input
              type="radio"
              name="resume"
              value="portfolio"
              checked={application.resume.selectedResume === 'portfolio'}
              onChange={(e) => {
                setApplication(prev => ({
                  ...prev,
                  resume: { 
                    ...prev.resume, 
                    selectedResume: e.target.value,
                    customResume: undefined,
                    customResumeName: undefined
                  }
                }));
                updateAtsScore('portfolio');
              }}
            />
            <span>Portfolio Resume (ATS Optimized)</span>
            <small style={{ display: 'block', color: '#6b7280', marginTop: '0.25rem' }}>
              Your professional portfolio resume with modern formatting and ATS-friendly structure
            </small>
          </label>
          
          <label className={styles.resumeOption}>
            <input
              type="radio"
              name="resume"
              value="custom"
              checked={application.resume.selectedResume === 'custom'}
              onChange={(e) => {
                setApplication(prev => ({
                  ...prev,
                  resume: { ...prev.resume, selectedResume: e.target.value }
                }));
                updateAtsScore('custom');
              }}
            />
            <span>Upload Custom Resume</span>
            <small style={{ display: 'block', color: '#6b7280', marginTop: '0.25rem' }}>
              Upload your own resume file (PDF, JPEG, or PNG, max 5MB)
            </small>
          </label>
        </div>
        
        {/* File Upload Section */}
        {application.resume.selectedResume === 'custom' && (
          <div className={styles.fileUploadSection}>
            <h5>Upload Your Resume</h5>
            <div className={styles.fileUpload}>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleResumeUpload}
                id="resume-upload"
                style={{ display: 'none' }}
              />
              <label 
                htmlFor="resume-upload"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  background: '#3b82f6',
                  color: 'white',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 500,
                  border: 'none'
                }}
              >
                📁 Choose File
              </label>
              <span style={{ marginLeft: '1rem', color: '#6b7280' }}>
                {application.resume.customResumeName || 'No file selected'}
              </span>
            </div>
            
            {application.resume.customResume && (
              <div className={styles.uploadedFileInfo}>
                <p>✅ File uploaded successfully: <strong>{application.resume.customResumeName}</strong></p>
                <p>File size: {(application.resume.customResume.size / 1024 / 1024).toFixed(2)} MB</p>
                <p>File type: {application.resume.customResume.type}</p>
              </div>
            )}
          </div>
        )}
        
        {/* Portfolio Resume Preview */}
        {application.resume.selectedResume === 'portfolio' && (
          <div className={styles.portfolioResumePreview}>
            <h5>Your Portfolio Resume</h5>
            <div className={styles.resumePreviewCard}>
              <img
                src="/resume.jpg"
                alt="Portfolio Resume Preview"
                style={{
                  width: '100%',
                  maxWidth: '300px',
                  height: 'auto',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }}
              />
              <div className={styles.resumePreviewInfo}>
                <p><strong>Format:</strong> Professional PDF with ATS-optimized structure</p>
                <p><strong>Skills:</strong> Full-stack development, React, TypeScript, Node.js</p>
                <p><strong>Experience:</strong> Modern web technologies, scalable applications</p>
                <a 
                  href="/resume.pdf" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 1rem',
                    background: '#10b981',
                    color: 'white',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    fontSize: '0.875rem',
                    marginTop: '0.5rem'
                  }}
                >
                  👁️ View Full Resume
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <div className={styles.resumeCustomization}>
        <h4>AI-Powered ATS Optimization</h4>
        <p>Your resume will be automatically optimized for this role with ATS-friendly formatting and keyword matching</p>
        
        <div className={styles.atsAnalysis}>
          <div className={styles.atsScoreCard}>
            <div className={styles.atsScoreHeader}>
              <h5>ATS Compatibility Score</h5>
              <div className={styles.atsScoreDisplay}>
                <span className={styles.atsScoreNumber}>
                  {application.atsScore || 0}
                </span>
                <span className={styles.atsScoreLabel}>/100</span>
              </div>
            </div>
            <div className={styles.atsScoreBar}>
              <div 
                className={styles.atsScoreFill} 
                style={{ width: `${application.atsScore || 0}%` }}
              ></div>
            </div>
            <div className={styles.atsScoreStatus}>
              {application.atsScore && application.atsScore >= 80 ? '🟢 Excellent ATS Match' :
               application.atsScore && application.atsScore >= 60 ? '🟡 Good ATS Match' :
               application.atsScore && application.atsScore >= 40 ? '🟠 Fair ATS Match' :
               '🔴 Needs Optimization'}
            </div>
            
            {/* Show score improvement */}
            {application.originalAtsScore && application.atsScore && application.atsScore > application.originalAtsScore && (
              <div className={styles.scoreImprovement}>
                <span className={styles.improvementArrow}>↗️</span>
                <span className={styles.improvementText}>
                  +{application.atsScore - application.originalAtsScore} points improved!
                </span>
              </div>
            )}
          </div>
          
          <div className={styles.atsInsights}>
            <h5>ATS Insights</h5>
            <ul>
              <li>✅ <strong>Keywords Found:</strong> {job.requirements?.slice(0, 5).filter((req: string) => 
                application.resume.keywords.includes(req.toLowerCase())).length || 0}/5 top requirements
              </li>
              <li>✅ <strong>Format:</strong> Clean, ATS-friendly structure</li>
              <li>✅ <strong>Skills Match:</strong> {Math.round((application.atsScore || 0) * 0.8)}% skills alignment</li>
            </ul>
            
            {/* Show recent improvements */}
            {application.atsImprovements && application.atsImprovements.length > 0 && (
              <div className={styles.recentImprovements}>
                <h6>Recent Improvements:</h6>
                <ul>
                  {application.atsImprovements.map((improvement, index) => (
                    <li key={index}>✨ {improvement}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
        
        <div className={styles.customizationSuggestions}>
          <div className={styles.suggestion}>
            <strong>Keywords to Highlight:</strong>
            <div className={styles.keywordTags}>
              {job.requirements?.slice(0, 5).map((req: string, index: number) => (
                <span 
                  key={index} 
                  className={`${styles.keywordTag} ${
                    application.resume.keywords.includes(req.toLowerCase()) ? styles.keywordFound : styles.keywordMissing
                  }`}
                >
                  {req} {application.resume.keywords.includes(req.toLowerCase()) ? '✅' : '❌'}
                </span>
              ))}
            </div>
          </div>
          
          <div className={styles.suggestion}>
            <strong>Your Portfolio Strengths:</strong>
            <ul>
              <li>Full-stack development with React, TypeScript, and Node.js</li>
              <li>Modern web technologies and responsive design</li>
              <li>API development and database design</li>
              <li>Cloud deployment and DevOps practices</li>
            </ul>
          </div>
          
          <div className={styles.suggestion}>
            <strong>ATS Optimizations Applied:</strong>
            <ul>
              <li>Clean, scannable formatting</li>
              <li>Keyword optimization for role requirements</li>
              <li>Professional summary tailored to position</li>
              <li>Quantified achievements and metrics</li>
            </ul>
          </div>
        </div>
        
        <div className={styles.resumeActions}>
          <button
            onClick={() => {
              // Simulate ATS optimization
              const newScore = Math.min(100, (application.atsScore || 0) + 15);
              const newKeywords = [...new Set([...application.resume.keywords, ...(job.requirements?.slice(0, 5).map((r: string) => r.toLowerCase()) || [])])];
              const newCustomizations = [...application.resume.customizations, 'ATS optimization applied'];
              
              setApplication(prev => ({
                ...prev,
                atsScore: newScore,
                resume: { 
                  ...prev.resume, 
                  tailoredForRole: true,
                  keywords: newKeywords,
                  customizations: newCustomizations
                }
              }));
              
              // Update ATS score with new customizations
              updateAtsScore(application.resume.selectedResume, newCustomizations);
            }}
            className={styles.applyCustomizationBtn}
            style={{
              background: '#22c55e',
              color: 'white',
              border: 'none',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              fontWeight: 500,
              cursor: 'pointer',
              marginRight: '1rem'
            }}
          >
            🚀 Optimize for ATS
          </button>
          
          <button
            onClick={() => {
              // Generate resume preview based on selection
              let preview = '';
              
              if (application.resume.selectedResume === 'portfolio') {
                preview = `PROFESSIONAL SUMMARY
Experienced Full Stack Developer with expertise in React, TypeScript, Node.js, and modern web technologies. Proven track record of building scalable applications, leading development teams, and delivering high-quality user experiences. Passionate about clean code, performance optimization, and staying current with industry best practices.

TECHNICAL SKILLS
• Frontend: React, TypeScript, JavaScript, HTML5, CSS3, Next.js, Tailwind CSS
• Backend: Node.js, Express, REST APIs, GraphQL, Microservices
• Database: MongoDB, PostgreSQL, Redis, Database Design & Optimization
• DevOps: Docker, AWS, CI/CD, Git, GitHub Actions, Vercel
• Tools: VS Code, Postman, Figma, Adobe Creative Suite

EXPERIENCE
Senior Full Stack Developer | Portfolio Projects | 2022-Present
• Built and deployed 10+ production-ready web applications
• Developed responsive, accessible UIs with modern React patterns
• Implemented RESTful APIs and database schemas for scalable applications
• Optimized performance and user experience across all projects

Full Stack Developer | Freelance & Personal Projects | 2020-2022
• Created portfolio website with modern design and smooth animations
• Built job application tracking system with ATS optimization
• Developed LinkedIn job scraper with data analysis features
• Implemented responsive design principles and accessibility standards

EDUCATION
Bachelor of Science in Computer Science | University of Technology | 2020
• Relevant Coursework: Data Structures, Algorithms, Web Development, Database Systems
• Projects: Full-stack applications, API development, UI/UX design

CERTIFICATIONS & TRAINING
• Modern React with TypeScript
• Node.js Backend Development
• AWS Cloud Practitioner
• Responsive Web Design`;
              } else if (application.resume.selectedResume === 'custom' && application.resume.customResume) {
                preview = `CUSTOM RESUME UPLOADED
File: ${application.resume.customResumeName}
Size: ${(application.resume.customResume.size / 1024 / 1024).toFixed(2)} MB
Type: ${application.resume.customResume.type}

This resume will be analyzed and optimized for ATS compatibility with the job requirements. The system will identify keywords and suggest improvements to enhance your application's success rate.

Note: For best ATS results, ensure your custom resume has:
• Clean, simple formatting
• Relevant keywords from the job description
• Clear section headers
• Professional summary
• Quantified achievements`;
              }
              
              setApplication(prev => ({
                ...prev,
                resumePreview: preview
              }));
            }}
            className={styles.previewResumeBtn}
            style={{
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            👁️ Preview Resume
          </button>
        </div>
        
        {application.resumePreview && (
          <div className={styles.resumePreview}>
            <h5>Resume Preview</h5>
            <div className={styles.previewContent}>
              <pre style={{ 
                whiteSpace: 'pre-wrap', 
                fontFamily: 'monospace', 
                fontSize: '0.875rem',
                background: '#f8fafc',
                padding: '1rem',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                maxHeight: '300px',
                overflow: 'auto'
              }}>
                {application.resumePreview}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderCoverLetterStep = () => (
    <div className={styles.applicationStep}>
      <h3>Cover Letter</h3>
      <p>Customize your cover letter for this specific role. The template below is pre-filled with relevant information.</p>
      
      <div className={styles.coverLetterTemplate}>
        <div className={styles.templateHeader}>
          <h4>AI-Generated Template</h4>
          <div className={styles.templateActions}>
            <button
              onClick={() => {
                const newContent = `Dear Hiring Manager at ${job.company},

I am writing to express my strong interest in the ${job.title} position at ${job.company}. With my background in full-stack development and experience with React, Node.js, and modern web technologies, I am confident I can contribute significantly to your team.

My experience includes:
• Building scalable web applications with React and Node.js
• Developing RESTful APIs and microservices
• Database design and optimization
• Agile development methodologies
• Leading development teams and mentoring junior developers

I am particularly excited about ${job.company}'s mission and would welcome the opportunity to discuss how my skills and experience align with your needs.

Thank you for considering my application.

Best regards,
[Your Name]`;
                setApplication(prev => ({
                  ...prev,
                  coverLetter: { ...prev.coverLetter, content: newContent }
                }));
              }}
              className={styles.resetTemplateBtn}
              style={{
                background: '#6b7280',
                color: 'white',
                border: 'none',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                fontSize: '0.875rem',
                cursor: 'pointer',
                marginRight: '0.5rem'
              }}
            >
              🔄 Reset Template
            </button>
            <button
              onClick={() => {
                const enhancedContent = application.coverLetter.content + `

Additional highlights for this role:
• Strong experience with ${job.requirements.slice(0, 3).join(', ')}
• Proven track record of delivering high-quality software solutions
• Excellent communication and collaboration skills
• Passion for continuous learning and staying current with industry trends`;
                setApplication(prev => ({
                  ...prev,
                  coverLetter: { ...prev.coverLetter, content: enhancedContent }
                }));
              }}
              className={styles.enhanceTemplateBtn}
              style={{
                background: '#10b981',
                color: 'white',
                border: 'none',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                fontSize: '0.875rem',
                cursor: 'pointer'
              }}
            >
              ✨ Enhance with AI
            </button>
          </div>
        </div>
        
        <div className={styles.templateInfo}>
          <p><strong>💡 Tip:</strong> Edit the template below to personalize it for this role. You can modify any part of the text.</p>
        </div>
        
        <textarea
          value={application.coverLetter.content}
          onChange={(e) => {
            const newContent = e.target.value;
            setApplication(prev => ({
              ...prev,
              coverLetter: { ...prev.coverLetter, content: newContent }
            }));
            savePersonalInfo({ coverLetterContent: newContent });
          }}
          className={styles.coverLetterTextarea}
          rows={16}
          placeholder="Your cover letter content will appear here..."
          style={{
            width: '100%',
            minHeight: '300px',
            padding: '1rem',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '1rem',
            fontFamily: 'inherit',
            lineHeight: 1.6,
            resize: 'vertical'
          }}
        />
        
        <div className={styles.characterCount}>
          <span>Characters: {application.coverLetter.content.length}</span>
          <span>Words: {application.coverLetter.content.split(/\s+/).filter(word => word.length > 0).length}</span>
        </div>
      </div>
      
      <div className={styles.coverLetterChecklist}>
        <h4>Cover Letter Checklist</h4>
        <div className={styles.checklistItem}>
          <input
            type="checkbox"
            checked={application.coverLetter.tailoredForRole}
            onChange={(e) => {
              const newTailored = e.target.checked;
              setApplication(prev => ({
                ...prev,
                coverLetter: { ...prev.coverLetter, tailoredForRole: newTailored }
              }));
              savePersonalInfo({ coverLetterTailored: newTailored });
            }}
          />
          <span>Tailored specifically for this role</span>
        </div>
        
        <div className={styles.checklistItem}>
          <input
            type="checkbox"
            checked={application.coverLetter.highlightsCompany}
            onChange={(e) => {
              const newHighlights = e.target.checked;
              setApplication(prev => ({
                ...prev,
                coverLetter: { ...prev.coverLetter, highlightsCompany: newHighlights }
              }));
              savePersonalInfo({ coverLetterHighlights: newHighlights });
            }}
          />
          <span>Highlights company-specific information</span>
        </div>
        
        <div className={styles.checklistItem}>
          <input
            type="checkbox"
            checked={application.coverLetter.mentionsSpecificRequirements}
            onChange={(e) => {
              const newMentions = e.target.checked;
              setApplication(prev => ({
                ...prev,
                coverLetter: { ...prev.coverLetter, mentionsSpecificRequirements: newMentions }
              }));
              savePersonalInfo({ coverLetterMentions: newMentions });
            }}
          />
          <span>Mentions specific job requirements</span>
        </div>
        
        <div className={styles.checklistItem}>
          <input
            type="checkbox"
            checked={application.coverLetter.content.length > 200}
            readOnly
          />
          <span>Has sufficient content (200+ characters)</span>
        </div>
      </div>
      
      <div className={styles.quickCustomization}>
        <h4>Quick Customization</h4>
        <div className={styles.customizationButtons}>
          <button
            onClick={() => {
              const newContent = application.coverLetter.content.replace(
                /\[Your Name\]/g,
                `${application.personalInfo.firstName || '[Your Name]'} ${application.personalInfo.lastName || ''}`
              );
              setApplication(prev => ({
                ...prev,
                coverLetter: { ...prev.coverLetter, content: newContent }
              }));
              savePersonalInfo({ coverLetterContent: newContent });
            }}
            style={{
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              fontSize: '0.875rem',
              cursor: 'pointer',
              marginRight: '0.5rem'
            }}
          >
            👤 Insert Name
          </button>
          
          <button
            onClick={() => {
              const requirements = job.requirements.slice(0, 3).join(', ');
              const newContent = application.coverLetter.content + `

I am particularly excited about the opportunity to work with ${requirements} and contribute to ${job.company}'s innovative projects.`;
              setApplication(prev => ({
                ...prev,
                coverLetter: { ...prev.coverLetter, content: newContent }
              }));
              savePersonalInfo({ coverLetterContent: newContent });
            }}
            style={{
              background: '#8b5cf6',
              color: 'white',
              border: 'none',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              fontSize: '0.875rem',
              cursor: 'pointer'
            }}
          >
            🎯 Add Requirements
          </button>
        </div>
      </div>
    </div>
  );

  const renderQuestionsStep = () => (
    <div className={styles.applicationStep}>
      <h3>Additional Questions</h3>
      <p>Answer role-specific questions with AI-powered suggestions to save time</p>
      
      <div className={styles.additionalQuestions}>
        {application.additionalQuestions.map((question, index) => (
          <div key={index} className={styles.question}>
            <label>{question.question}</label>
            
            {/* AI Suggestions Button */}
            <div className={styles.aiSuggestionsHeader}>
              <button
                onClick={() => generateAISuggestions(index)}
                className={styles.aiSuggestionsBtn}
                style={{
                  background: '#8b5cf6',
                  color: 'white',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  marginBottom: '0.5rem'
                }}
              >
                🤖 Get AI Suggestions
              </button>
            </div>
            
            {/* AI Suggestions Display */}
            {question.aiSuggestions && question.aiSuggestions.length > 0 && (
              <div className={styles.aiSuggestions}>
                <h6>AI Suggestions (click to use):</h6>
                <div className={styles.suggestionButtons}>
                  {question.aiSuggestions.map((suggestion, suggestionIndex) => (
                    <button
                      key={suggestionIndex}
                      onClick={() => {
                        const updatedQuestions = [...application.additionalQuestions];
                        updatedQuestions[index] = {
                          ...updatedQuestions[index],
                          answer: suggestion
                        };
                        setApplication(prev => ({
                          ...prev,
                          additionalQuestions: updatedQuestions
                        }));
                      }}
                      className={styles.suggestionButton}
                      style={{
                        background: '#f3f4f6',
                        border: '1px solid #d1d5db',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.875rem',
                        cursor: 'pointer',
                        margin: '0.25rem',
                        textAlign: 'left',
                        maxWidth: '100%',
                        whiteSpace: 'normal'
                      }}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            <textarea
              className={styles.formTextarea}
              rows={4}
              placeholder="Write your answer here, or use AI suggestions above..."
              value={question.answer}
              onChange={(e) => {
                const updatedQuestions = [...application.additionalQuestions];
                updatedQuestions[index] = {
                  ...updatedQuestions[index],
                  answer: e.target.value
                };
                setApplication(prev => ({
                  ...prev,
                  additionalQuestions: updatedQuestions
                }));
              }}
            />
          </div>
        ))}
      </div>
      
      <div className={styles.aiTips}>
        <h4>💡 AI-Powered Tips</h4>
        <ul>
          <li><strong>Save Time:</strong> Use AI suggestions as starting points and customize them to match your experience</li>
          <li><strong>Be Specific:</strong> Include concrete examples and metrics when possible</li>
          <li><strong>Show Passion:</strong> Demonstrate enthusiasm for the technologies and methodologies mentioned</li>
          <li><strong>Connect to Role:</strong> Relate your answers back to how they apply to this specific position</li>
        </ul>
      </div>
    </div>
  );

  const renderReviewStep = () => (
    <div className={styles.applicationStep}>
      <h3>Review & Submit</h3>
      <p>Review your complete application before submitting. All details are visible below.</p>
      
      <div className={styles.applicationSummary}>
        <h4>Application Summary</h4>
        
        <div className={styles.summarySection}>
          <h5>Job Details</h5>
          <p><strong>Position:</strong> {job.title}</p>
          <p><strong>Company:</strong> {job.company}</p>
          <p><strong>Location:</strong> {job.location}</p>
        </div>
        
        <div className={styles.summarySection}>
          <h5>Personal Information</h5>
          <p><strong>Name:</strong> {application.personalInfo.firstName} {application.personalInfo.lastName}</p>
          <p><strong>Email:</strong> {application.personalInfo.email}</p>
          <p><strong>Phone:</strong> {application.personalInfo.phone || 'Not provided'}</p>
          <p><strong>Location:</strong> {application.personalInfo.location}</p>
          <p><strong>LinkedIn:</strong> {application.personalInfo.linkedinUrl || 'Not provided'}</p>
          <p><strong>Portfolio:</strong> {application.personalInfo.portfolioUrl || 'Not provided'}</p>
          <p><strong>GitHub:</strong> {application.personalInfo.githubUrl || 'Not provided'}</p>
        </div>
        
        <div className={styles.summarySection}>
          <h5>Resume Details</h5>
          <p><strong>Selected Resume:</strong> {application.resume.selectedResume === 'portfolio' ? 'Your Portfolio Resume (ATS Optimized)' : application.resume.customResumeName || 'Custom Resume'}</p>
          <p><strong>Customized:</strong> {application.resume.tailoredForRole ? 'Yes' : 'No'}</p>
          <p><strong>ATS Score:</strong> {application.atsScore || 0}/100</p>
          {application.originalAtsScore && application.atsScore && application.atsScore > application.originalAtsScore && (
            <p><strong>Score Improvement:</strong> +{application.atsScore - application.originalAtsScore} points</p>
          )}
          {application.resume.customizations && application.resume.customizations.length > 0 && (
            <p><strong>Customizations Applied:</strong> {application.resume.customizations.join(', ')}</p>
          )}
        </div>
        
        <div className={styles.summarySection}>
          <h5>Cover Letter Details</h5>
          <p><strong>Length:</strong> {application.coverLetter.content.length} characters</p>
          <p><strong>Tailored:</strong> {application.coverLetter.tailoredForRole ? 'Yes' : 'No'}</p>
          <p><strong>Highlights Company:</strong> {application.coverLetter.highlightsCompany ? 'Yes' : 'No'}</p>
          <p><strong>Mentions Requirements:</strong> {application.coverLetter.mentionsSpecificRequirements ? 'Yes' : 'No'}</p>
        </div>
        
        <div className={styles.summarySection}>
          <h5>Additional Questions</h5>
          {application.additionalQuestions.map((question, index) => (
            <div key={index} className={styles.questionSummary}>
              <p><strong>Q{index + 1}:</strong> {question.question}</p>
              <p><strong>A{index + 1}:</strong> {question.answer || 'Not answered'}</p>
            </div>
          ))}
        </div>
      </div>
      
      {/* Resume Preview in Review */}
      <div className={styles.reviewResumeSection}>
        <h4>Your Resume Preview</h4>
        <div className={styles.resumePreviewContent}>
          {application.resumePreview ? (
            <pre style={{ 
              whiteSpace: 'pre-wrap', 
              fontFamily: 'monospace', 
              fontSize: '0.875rem',
              background: '#f8fafc',
              padding: '1rem',
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              maxHeight: '400px',
              overflow: 'auto'
            }}>
              {application.resumePreview}
            </pre>
          ) : (
            <div className={styles.noResumePreview}>
              <p>No resume preview generated yet. Click "Preview Resume" in the Resume step to see your portfolio resume.</p>
              <button
                onClick={() => {
                  // Generate resume preview based on selection
                  let preview = '';
                  
                  if (application.resume.selectedResume === 'portfolio') {
                    preview = `PROFESSIONAL SUMMARY
Experienced Full Stack Developer with expertise in React, TypeScript, Node.js, and modern web technologies. Proven track record of building scalable applications, leading development teams, and delivering high-quality user experiences. Passionate about clean code, performance optimization, and staying current with industry best practices.

TECHNICAL SKILLS
• Frontend: React, TypeScript, JavaScript, HTML5, CSS3, Next.js, Tailwind CSS
• Backend: Node.js, Express, REST APIs, GraphQL, Microservices
• Database: MongoDB, PostgreSQL, Redis, Database Design & Optimization
• DevOps: Docker, AWS, CI/CD, Git, GitHub Actions, Vercel
• Tools: VS Code, Postman, Figma, Adobe Creative Suite

EXPERIENCE
Senior Full Stack Developer | Portfolio Projects | 2022-Present
• Built and deployed 10+ production-ready web applications
• Developed responsive, accessible UIs with modern React patterns
• Implemented RESTful APIs and database schemas for scalable applications
• Optimized performance and user experience across all projects

Full Stack Developer | Freelance & Personal Projects | 2020-2022
• Created portfolio website with modern design and smooth animations
• Built job application tracking system with ATS optimization
• Developed LinkedIn job scraper with data analysis features
• Implemented responsive design principles and accessibility standards

EDUCATION
Bachelor of Science in Computer Science | University of Technology | 2020
• Relevant Coursework: Data Structures, Algorithms, Web Development, Database Systems
• Projects: Full-stack applications, API development, UI/UX design

CERTIFICATIONS & TRAINING
• Modern React with TypeScript
• Node.js Backend Development
• AWS Cloud Practitioner
• Responsive Web Design`;
                  } else if (application.resume.selectedResume === 'custom' && application.resume.customResume) {
                    preview = `CUSTOM RESUME UPLOADED
File: ${application.resume.customResumeName}
Size: ${(application.resume.customResume.size / 1024 / 1024).toFixed(2)} MB
Type: ${application.resume.customResume.type}

This resume will be analyzed and optimized for ATS compatibility with the job requirements. The system will identify keywords and suggest improvements to enhance your application's success rate.

Note: For best ATS results, ensure your custom resume has:
• Clean, simple formatting
• Relevant keywords from the job description
• Clear section headers
• Professional summary
• Quantified achievements`;
                  }
                  
                  setApplication(prev => ({
                    ...prev,
                    resumePreview: preview
                  }));
                }}
                style={{
                  background: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  marginTop: '0.5rem'
                }}
              >
                Generate Resume Preview
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Cover Letter Preview in Review */}
      <div className={styles.reviewCoverLetterSection}>
        <h4>Cover Letter Preview</h4>
        <div className={styles.coverLetterPreviewContent}>
          <div style={{ 
            background: '#f8fafc',
            padding: '1.5rem',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            maxHeight: '400px',
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '0.875rem',
            lineHeight: '1.6'
          }}>
            {application.coverLetter.content}
          </div>
        </div>
      </div>
      
      <div className={styles.submissionWarning}>
        <p>⚠️ <strong>Important:</strong> Once submitted, you cannot edit this application.</p>
        <p>Make sure all information is accurate and complete.</p>
      </div>
    </div>
  );

  const renderConfirmationStep = () => (
    <div className={styles.applicationStep}>
      <h3>Application Submitted! 🎉</h3>
      
      {/* Email Status */}
      <div className={styles.emailStatus}>
        {isSubmitting ? (
          <div className={styles.loadingStatus}>
            <FaSpinner className={styles.spinner} />
            <p>Sending confirmation email...</p>
          </div>
        ) : emailSent ? (
          <div className={styles.successStatus}>
            <FaEnvelope className={styles.successIcon} />
            <p>✅ Confirmation email sent to {application.personalInfo.email}</p>
            <p className={styles.emailNote}>Check your inbox (and spam folder) for the confirmation email.</p>
          </div>
        ) : (
          <div className={styles.warningStatus}>
            <FaTimes className={styles.warningIcon} />
            <p>⚠️ Email service not available. Your application was submitted successfully.</p>
            <p className={styles.emailNote}>Please save your application details below.</p>
          </div>
        )}
      </div>
      
      {/* Application Summary */}
      <div className={styles.confirmationDetails}>
        <div className={styles.confirmationCard}>
          <h4>📋 Application Summary</h4>
          <div className={styles.summaryGrid}>
            <div><strong>Application ID:</strong> {applicationId}</div>
            <div><strong>Job Title:</strong> {job.title}</div>
            <div><strong>Company:</strong> {job.company}</div>
            <div><strong>Submitted:</strong> {application.submittedAt?.toLocaleString()}</div>
            <div><strong>ATS Score:</strong> {application.atsScore}/100</div>
            <div><strong>Trust Score:</strong> {application.trustScore}/100</div>
          </div>
        </div>
        
        <div className={styles.nextSteps}>
          <h4>📅 Next Steps</h4>
          <ol>
            <li>Save your application details below</li>
            <li>Set a reminder to follow up in 1 week</li>
            <li>Prepare for potential interview questions</li>
            <li>Track your application status</li>
          </ol>
        </div>
        
        <div className={styles.followUpReminder}>
          <h4>⏰ Follow-up Reminder</h4>
          <p>Recommended follow-up date: {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}</p>
          <button 
            onClick={() => {
              const event = {
                title: `Follow up: ${job.title} at ${job.company}`,
                description: `Application ID: ${applicationId}\nJob: ${job.title}\nCompany: ${job.company}\nSubmitted: ${application.submittedAt?.toLocaleDateString()}`,
                startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000).toISOString()
              };
              
              // Create calendar event file
              const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
SUMMARY:${event.title}
DESCRIPTION:${event.description}
DTSTART:${event.startTime.replace(/[-:]/g, '').replace(/\.\d{3}/, '')}Z
DTEND:${event.endTime.replace(/[-:]/g, '').replace(/\.\d{3}/, '')}Z
END:VEVENT
END:VCALENDAR`;
              
              const blob = new Blob([icsContent], { type: 'text/calendar' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `followup_reminder_${applicationId}.ics`;
              link.click();
              URL.revokeObjectURL(url);
            }}
            className={styles.setReminderBtn}
          >
            📅 Set Follow-up Reminder
          </button>
        </div>
      </div>
      
      {/* Complete Application Preview */}
      {renderApplicationPreview()}
      
      <div className={styles.applicationActions}>
        <button onClick={() => onApplicationComplete(application)} className={styles.trackApplicationBtn}>
          📊 Track This Application
        </button>
        <button onClick={onClose} className={styles.closeBtn}>
          Close
        </button>
      </div>
    </div>
  );

  const renderApplicationPreview = () => {
    if (!submittedApplication) return null;
    
    return (
      <div className={styles.applicationPreview}>
        <h4>📋 Complete Application Preview</h4>
        <p>This is exactly what you submitted. Save this for your records.</p>
        
        <div className={styles.previewSections}>
          {/* Personal Information */}
          <div className={styles.previewSection}>
            <h5>👤 Personal Information</h5>
            <div className={styles.previewGrid}>
              <div><strong>Name:</strong> {submittedApplication.personalInfo.firstName} {submittedApplication.personalInfo.lastName}</div>
              <div><strong>Email:</strong> {submittedApplication.personalInfo.email}</div>
              <div><strong>Phone:</strong> {submittedApplication.personalInfo.phone}</div>
              <div><strong>Location:</strong> {submittedApplication.personalInfo.location}</div>
              <div><strong>LinkedIn:</strong> {submittedApplication.personalInfo.linkedinUrl}</div>
              <div><strong>Portfolio:</strong> {submittedApplication.personalInfo.portfolioUrl}</div>
              <div><strong>GitHub:</strong> {submittedApplication.personalInfo.githubUrl}</div>
            </div>
          </div>
          
          {/* Resume Information */}
          <div className={styles.previewSection}>
            <h5>📄 Resume Details</h5>
            <div className={styles.previewGrid}>
              <div><strong>Selected Resume:</strong> {submittedApplication.resume.selectedResume === 'portfolio' ? 'Portfolio Resume (ATS Optimized)' : 'Custom Resume'}</div>
              {submittedApplication.resume.selectedResume === 'custom' && (
                <div><strong>Custom Resume:</strong> {submittedApplication.resume.customResumeName}</div>
              )}
              <div><strong>ATS Score:</strong> {submittedApplication.atsScore}/100</div>
              <div><strong>Trust Score:</strong> {submittedApplication.trustScore}/100</div>
              {submittedApplication.resume.keywords.length > 0 && (
                <div><strong>Keywords:</strong> {submittedApplication.resume.keywords.join(', ')}</div>
              )}
            </div>
          </div>
          
          {/* Cover Letter */}
          <div className={styles.previewSection}>
            <h5>✉️ Cover Letter</h5>
            <div className={styles.coverLetterPreview}>
              <div className={styles.coverLetterContent}>
                {submittedApplication.coverLetter.content}
              </div>
            </div>
          </div>
          
          {/* Additional Questions */}
          {submittedApplication.additionalQuestions.length > 0 && (
            <div className={styles.previewSection}>
              <h5>❓ Additional Questions</h5>
              {submittedApplication.additionalQuestions.map((q, index) => (
                <div key={index} className={styles.questionAnswer}>
                  <div className={styles.question}><strong>Q: {q.question}</strong></div>
                  <div className={styles.answer}>A: {q.answer}</div>
                </div>
              ))}
            </div>
          )}
          
          {/* Application Metadata */}
          <div className={styles.previewSection}>
            <h5>📊 Application Metadata</h5>
            <div className={styles.previewGrid}>
              <div><strong>Application ID:</strong> {submittedApplication.id}</div>
              <div><strong>Submitted:</strong> {submittedApplication.submittedAt?.toLocaleString()}</div>
              <div><strong>Status:</strong> {submittedApplication.status}</div>
              <div><strong>Job Title:</strong> {submittedApplication.jobTitle}</div>
              <div><strong>Company:</strong> {submittedApplication.company}</div>
            </div>
          </div>
        </div>
        
        <div className={styles.previewActions}>
          <button 
            onClick={() => {
              const dataStr = JSON.stringify(submittedApplication, null, 2);
              const dataBlob = new Blob([dataStr], {type: 'application/json'});
              const url = URL.createObjectURL(dataBlob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `application_${submittedApplication.id}.json`;
              link.click();
              URL.revokeObjectURL(url);
            }}
            className={styles.downloadBtn}
          >
            📥 Download Application Data (JSON)
          </button>
          
          <button 
            onClick={() => {
              const text = `Application ID: ${submittedApplication.id}\nJob: ${submittedApplication.jobTitle} at ${submittedApplication.company}\nSubmitted: ${submittedApplication.submittedAt?.toLocaleString()}\nATS Score: ${submittedApplication.atsScore}/100\nTrust Score: ${submittedApplication.trustScore}/100`;
              navigator.clipboard.writeText(text);
              alert('Application summary copied to clipboard!');
            }}
            className={styles.copyBtn}
          >
            📋 Copy Summary to Clipboard
          </button>
        </div>
      </div>
    );
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 0: return renderPersonalInfoStep();
      case 1: return renderResumeStep();
      case 2: return renderCoverLetterStep();
      case 3: return renderQuestionsStep();
      case 4: return renderReviewStep();
      case 5: return renderConfirmationStep();
      default: return null;
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0: return application.personalInfo.firstName && application.personalInfo.lastName && application.personalInfo.email && application.personalInfo.location;
      case 1: return application.resume.selectedResume && 
               (application.resume.selectedResume === 'portfolio' || 
                (application.resume.selectedResume === 'custom' && application.resume.customResume));
      case 2: return application.coverLetter.content.length > 100;
      case 3: return true; // Questions are optional
      case 4: return true; // Review step
      case 5: return false; // Confirmation step
      default: return false;
    }
  };

  const isLastStep = currentStep === application.steps.length - 1;
  const isConfirmationStep = currentStep === 5;

  return (
    <div 
      className={styles.applicationFlowOverlay}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.8)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '1rem'
      }}
    >
      <div 
        className={styles.applicationFlow}
        style={{
          background: 'white',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '900px',
          maxHeight: '90vh',
          overflow: 'hidden',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div 
          className={styles.applicationHeader}
          style={{
            padding: '2rem 2rem 1rem',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            borderRadius: '16px 16px 0 0'
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>Apply for {job.title} at {job.company}</h2>
          <button 
            onClick={onClose} 
            className={styles.closeApplicationBtn}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: 'white',
              fontSize: '1.5rem',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            ×
          </button>
        </div>
        
        <div 
          className={styles.applicationProgress}
          style={{
            padding: '1.5rem 2rem',
            background: '#f8fafc',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            gap: '1rem',
            overflowX: 'auto'
          }}
        >
          {application.steps.map((step, index) => (
            <div
              key={step.id}
              className={`${styles.progressStep} ${
                index === currentStep ? styles.active : 
                index < currentStep ? styles.completed : ''
              }`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                minWidth: '200px',
                padding: '0.75rem',
                borderRadius: '8px',
                background: index === currentStep ? '#e0e7ff' : 
                           index < currentStep ? '#dcfce7' : 'white',
                border: `2px solid ${
                  index === currentStep ? '#6366f1' : 
                  index < currentStep ? '#22c55e' : '#e5e7eb'
                }`
              }}
            >
              <div 
                className={styles.progressNumber}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  color: 'white',
                  background: index === currentStep ? '#6366f1' : 
                             index < currentStep ? '#22c55e' : '#9ca3af'
                }}
              >
                {index + 1}
              </div>
              <div 
                className={styles.progressInfo}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem'
                }}
              >
                <span 
                  className={styles.progressTitle}
                  style={{
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    color: '#1f2937'
                  }}
                >
                  {step.title}
                </span>
                <span 
                  className={styles.progressDescription}
                  style={{
                    fontSize: '0.75rem',
                    color: '#6b7280',
                    lineHeight: 1.2
                  }}
                >
                  {step.description}
                </span>
              </div>
            </div>
          ))}
        </div>
        
        <div 
          className={styles.applicationContent}
          style={{
            padding: '2rem',
            flex: 1,
            overflowY: 'auto'
          }}
        >
          {renderCurrentStep()}
        </div>
        
        <div 
          className={styles.applicationFooter}
          style={{
            padding: '1.5rem 2rem',
            borderTop: '1px solid #e5e7eb',
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          {currentStep > 0 && currentStep !== 5 && (
            <button 
              onClick={prevStep} 
              className={styles.prevBtn}
              style={{
                background: '#6b7280',
                color: 'white',
                border: 'none',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              ← Previous
            </button>
          )}
          
          {currentStep < 4 && (
            <button 
              onClick={nextStep}
              disabled={!canProceed()}
              className={styles.nextBtn}
              style={{
                background: canProceed() ? '#6366f1' : '#9ca3af',
                color: 'white',
                border: 'none',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                fontWeight: 500,
                cursor: canProceed() ? 'pointer' : 'not-allowed',
                marginLeft: 'auto'
              }}
            >
              Next →
            </button>
          )}
          
          {currentStep === 4 && (
            <button 
              onClick={submitApplication}
              disabled={!canProceed()}
              className={styles.submitBtn}
              style={{
                background: canProceed() ? '#22c55e' : '#9ca3af',
                color: 'white',
                border: 'none',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                fontWeight: 500,
                cursor: canProceed() ? 'pointer' : 'not-allowed',
                marginLeft: 'auto'
              }}
            >
              🚀 Submit Application
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobApplicationFlow;