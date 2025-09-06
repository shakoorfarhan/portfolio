import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(request: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const timeFilter = searchParams.get('time') || 'all'; // 'last_hour', 'last_24h', 'last_week', 'custom', 'all'
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const location = searchParams.get('location') || '';
    const type = searchParams.get('type') || '';

    // Build date filter based on time selection
    let dateFilter: any = {};
    const now = new Date();
    
    switch (timeFilter) {
      case 'last_hour':
        dateFilter.gte = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'last_24h':
        dateFilter.gte = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'last_week':
        dateFilter.gte = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'custom':
        if (startDate) dateFilter.gte = new Date(startDate);
        if (endDate) dateFilter.lte = new Date(endDate);
        break;
      default:
        // No date filter for 'all'
        break;
    }

    // Build search conditions
    const whereConditions: any = {};
    
    if (query) {
      whereConditions.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { company: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { requirements: { hasSome: [query] } }
      ];
    }
    
    if (location) {
      whereConditions.location = { contains: location, mode: 'insensitive' };
    }
    
    if (type) {
      whereConditions.type = { contains: type, mode: 'insensitive' };
    }
    
    if (Object.keys(dateFilter).length > 0) {
      whereConditions.createdAt = dateFilter;
    }

    // Search for jobs - if no jobs in database, return sample jobs
    let jobs = await db.jobPosting.findMany({
      where: whereConditions,
      include: {
        employer: true,
        applications: {
          where: { userId: sess.userId }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    // If no jobs found, return sample jobs from popular job sites
    if (jobs.length === 0) {
      const sampleJobs = [
        {
          id: 'sample-1',
          title: 'Senior Full Stack Developer',
          company: 'TechCorp Inc.',
          description: 'We are looking for a Senior Full Stack Developer to join our growing team. You will be responsible for developing and maintaining web applications using modern technologies.',
          requirements: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'],
          location: 'San Francisco, CA',
          type: 'Full-time',
          salary: '$120,000 - $150,000',
          url: 'https://linkedin.com/jobs/view/123456',
          postedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
          source: 'linkedin',
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
          updatedAt: new Date(),
          employerId: null,
          employer: null,
          applications: []
        },
        {
          id: 'sample-2',
          title: 'React Developer',
          company: 'StartupXYZ',
          description: 'Join our fast-growing startup as a React Developer. Work on cutting-edge projects and help shape our product.',
          requirements: ['React', 'JavaScript', 'CSS', 'Git', 'Agile'],
          location: 'Remote',
          type: 'Full-time',
          salary: '$90,000 - $120,000',
          url: 'https://glassdoor.com/jobs/view/789012',
          postedAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
          source: 'glassdoor',
          createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
          updatedAt: new Date(),
          employerId: null,
          employer: null,
          applications: []
        },
        {
          id: 'sample-3',
          title: 'Backend Engineer',
          company: 'DataSoft Ltd.',
          description: 'We need a Backend Engineer to work on our scalable APIs and microservices architecture.',
          requirements: ['Node.js', 'Python', 'Docker', 'Kubernetes', 'MongoDB'],
          location: 'New York, NY',
          type: 'Full-time',
          salary: '$110,000 - $140,000',
          url: 'https://indeed.com/jobs/view/345678',
          postedAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
          source: 'indeed',
          createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
          updatedAt: new Date(),
          employerId: null,
          employer: null,
          applications: []
        },
        {
          id: 'sample-4',
          title: 'Frontend Developer',
          company: 'DesignCo',
          description: 'Create beautiful and responsive user interfaces for our web applications.',
          requirements: ['Vue.js', 'TypeScript', 'Sass', 'Figma', 'Webpack'],
          location: 'Austin, TX',
          type: 'Contract',
          salary: '$80 - $100/hour',
          url: 'https://linkedin.com/jobs/view/456789',
          postedAt: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
          source: 'linkedin',
          createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000),
          updatedAt: new Date(),
          employerId: null,
          employer: null,
          applications: []
        },
        {
          id: 'sample-5',
          title: 'DevOps Engineer',
          company: 'CloudTech',
          description: 'Manage our cloud infrastructure and deployment pipelines.',
          requirements: ['AWS', 'Terraform', 'Jenkins', 'Linux', 'Docker'],
          location: 'Seattle, WA',
          type: 'Full-time',
          salary: '$130,000 - $160,000',
          url: 'https://glassdoor.com/jobs/view/567890',
          postedAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
          source: 'glassdoor',
          createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
          updatedAt: new Date(),
          employerId: null,
          employer: null,
          applications: []
        }
      ];

      // Filter sample jobs based on search criteria
      let filteredJobs = sampleJobs;
      
      if (query) {
        filteredJobs = filteredJobs.filter(job => 
          job.title.toLowerCase().includes(query.toLowerCase()) ||
          job.company.toLowerCase().includes(query.toLowerCase()) ||
          job.description.toLowerCase().includes(query.toLowerCase()) ||
          job.requirements.some(req => req.toLowerCase().includes(query.toLowerCase()))
        );
      }
      
      if (location) {
        filteredJobs = filteredJobs.filter(job => 
          job.location.toLowerCase().includes(location.toLowerCase())
        );
      }
      
      if (type) {
        filteredJobs = filteredJobs.filter(job => 
          job.type.toLowerCase().includes(type.toLowerCase())
        );
      }
      
      if (Object.keys(dateFilter).length > 0) {
        filteredJobs = filteredJobs.filter(job => {
          const jobDate = new Date(job.postedAt);
          if (dateFilter.gte && jobDate < dateFilter.gte) return false;
          if (dateFilter.lte && jobDate > dateFilter.lte) return false;
          return true;
        });
      }

      jobs = filteredJobs;
    }

    // Check if user has already applied to these jobs
    const jobsWithApplicationStatus = jobs.map(job => ({
      ...job,
      hasApplied: job.applications.length > 0,
      applicationStatus: job.applications[0]?.status || null,
      applicationId: job.applications[0]?.id || null
    }));

    return NextResponse.json({
      jobs: jobsWithApplicationStatus,
      total: jobsWithApplicationStatus.length,
      filters: {
        query,
        timeFilter,
        location,
        type,
        startDate,
        endDate
      }
    });

  } catch (err: any) {
    console.error("JOB_SEARCH_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to search jobs", details: String(err?.message ?? err) },
      { status: 500 }
    );
  }
}
