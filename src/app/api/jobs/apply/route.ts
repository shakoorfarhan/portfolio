import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { ApplicationStatus } from "@prisma/client"; 
import { invalidateUserSnapshots } from "@/lib/cache";

export async function POST(request: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { jobPostingId, coverLetter, notes } = body;

    if (!jobPostingId) {
      return NextResponse.json({ error: "Job posting ID is required" }, { status: 400 });
    }

    // Get user details
    const user = await db.user.findUnique({
      where: { id: sess.userId },
      select: { email: true, name: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Handle sample jobs (prefixed with 'sample-')
    let jobPosting;
    if (jobPostingId.startsWith('sample-')) {
      // For sample jobs, create a mock job posting
      jobPosting = {
        id: jobPostingId,
        title: 'Sample Job',
        company: 'Sample Company',
        employer: null
      };
    } else {
      // For real jobs, fetch from database
      jobPosting = await db.jobPosting.findUnique({
        where: { id: jobPostingId },
        include: { employer: true }
      });
    }

    if (!jobPosting) {
      return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
    }

    // Check if already applied
    const existingApplication = await db.application.findUnique({
      where: {
        userId_jobPostingId: {
          userId: sess.userId,
          jobPostingId: jobPostingId
        }
      }
    });

    if (existingApplication) {
      return NextResponse.json({ error: "Already applied to this job" }, { status: 409 });
    }

    // Create application
    let application;
    if (jobPostingId.startsWith('sample-')) {
      // For sample jobs, create a mock application
      application = {
        id: `app-${Date.now()}`,
        userId: sess.userId,
        jobPostingId: jobPostingId,
        status: ApplicationStatus.applied,
        appliedDate: new Date(),
        notes: notes || null,
        customCoverLetterKey: coverLetter || null,
        jobPosting: {
          id: jobPostingId,
          title: jobPosting.title,
          company: jobPosting.company,
          location: 'Sample Location',
          type: 'Full-time',
          employer: null
        }
      };
    } else {
      // For real jobs, create in database
      application = await db.application.create({
        data: {
          userId: sess.userId,
          jobPostingId: jobPostingId,
          status: ApplicationStatus.applied,
          appliedDate: new Date(),
          notes: notes || null,
          customCoverLetterKey: coverLetter || null
        },
        include: {
          jobPosting: {
            include: { employer: true }
          }
        }
      });
    }

    // Send email notification
    try {
      await sendApplicationEmail({
        userEmail: user.email,
        userName: user.name || 'User',
        jobTitle: jobPosting.title,
        company: jobPosting.company,
        applicationId: application.id
      });
    } catch (emailError) {
      console.error("EMAIL_ERROR:", emailError);
      // Don't fail the application if email fails
    }

    await invalidateUserSnapshots(sess.userId);

    return NextResponse.json({
      success: true,
      application,
      message: "Application submitted successfully! Check your email for confirmation."
    });

  } catch (err: any) {
    console.error("JOB_APPLY_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to apply to job", details: String(err?.message ?? err) },
      { status: 500 }
    );
  }
}

async function sendApplicationEmail({
  userEmail,
  userName,
  jobTitle,
  company,
  applicationId
}: {
  userEmail: string;
  userName: string;
  jobTitle: string;
  company: string;
  applicationId: string;
}) {
  // This would integrate with your email service (SendGrid, AWS SES, etc.)
  // For now, we'll just log it
  console.log(`📧 Application Email Sent:
    To: ${userEmail}
    Subject: Application Confirmation - ${jobTitle} at ${company}
    Application ID: ${applicationId}
    
    Dear ${userName},
    
    Your application for the position of ${jobTitle} at ${company} has been successfully submitted.
    
    Application Details:
    - Position: ${jobTitle}
    - Company: ${company}
    - Application ID: ${applicationId}
    - Applied Date: ${new Date().toLocaleDateString()}
    
    You can track your application status in your dashboard.
    
    Best regards,
    Job Application System
  `);

  // In a real implementation, you would send this via your email service
  // Example with SendGrid:
  /*
  const sgMail = require('@sendgrid/mail');
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  
  const msg = {
    to: userEmail,
    from: 'noreply@yourapp.com',
    subject: `Application Confirmation - ${jobTitle} at ${company}`,
    html: `
      <h2>Application Submitted Successfully!</h2>
      <p>Dear ${userName},</p>
      <p>Your application for the position of <strong>${jobTitle}</strong> at <strong>${company}</strong> has been successfully submitted.</p>
      <p><strong>Application ID:</strong> ${applicationId}</p>
      <p><strong>Applied Date:</strong> ${new Date().toLocaleDateString()}</p>
      <p>You can track your application status in your dashboard.</p>
    `
  };
  
  await sgMail.send(msg);
  */
}
