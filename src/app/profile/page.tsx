"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AsyncCreatableSelect from "react-select/async-creatable";
import styles from "../../styles/Auth.module.css";
import dashboardStyles from "../../styles/Dashboard.module.css";
import Modal from "./Modal";
import Sidebar from "@/components/Sidebar";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Skeleton from "@/components/Skeleton";
import FormErrorSummary from "@/components/FormErrorSummary";
import LocationAutocomplete from "@/components/LocationAutoComplete";
import { FaMapMarkerAlt } from "react-icons/fa";
import { trackPageView } from "@/lib/analytics-client";
// import PDFViewer from "@/components/PDFViewer";

/** -----------------------------------
 * Skills Input (unchanged UI/behavior)
 * ----------------------------------- */
export function SkillsInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (skills: string[]) => void;
}) {
  const FALLBACK_SKILLS = [
    "JavaScript",
    "TypeScript",
    "React",
    "Next.js",
    "Node.js",
    "HTML",
    "CSS",
    "Tailwind CSS",
    "GraphQL",
    "REST APIs",
    "SQL",
    "PostgreSQL",
    "MongoDB",
    "Python",
    "Java",
    "Go",
    "AWS",
    "Docker",
    "Kubernetes",
    "CI/CD",
    "Testing",
    "Jest",
    "Cypress",
  ];

  const loadOptions = async (input: string) => {
    const query = input || "";
    try {
      const res = await fetch(`/api/skills?query=${encodeURIComponent(query)}`);
      if (!res.ok) {
        throw new Error(`Skills request failed: ${res.status}`);
      }
      const data = await res.json();
      return data.map((s: string) => ({ label: s, value: s }));
    } catch (err) {
      const lowered = query.toLowerCase();
      const fallback = FALLBACK_SKILLS.filter((skill) =>
        lowered ? skill.toLowerCase().includes(lowered) : true
      );
      return fallback.slice(0, 20).map((s) => ({ label: s, value: s }));
    }
  };

  return (
    <AsyncCreatableSelect
      instanceId="skills-select"
      isMulti
      cacheOptions
      defaultOptions
      loadOptions={loadOptions}
      value={value.map((s) => ({ label: s, value: s }))}
      onChange={(opts) => {
        if (opts.length <= 20) {
          onChange(opts.map((o: any) => o.value));
        }
      }}
      placeholder="Type to search skills..."
    />
  );
}

/** -----------------------------------
 * Yup schema with contextual resume rule
 * ----------------------------------- */
const phoneRegex =
  /^(\+?\d{1,3})?[-.\s]?\(?\d{1,4}\)?[-.\s]?\d{2,5}[-.\s]?\d{2,6}$/;

const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_RESUME_SIZE_MB = 5;

const profileSchema = yup.object({
  avatarUrl: yup.string().optional(),
  headline: yup
    .string()
    .trim()
    .min(1, "Name / Headline is required")
    .max(120, "Headline must be 120 characters or less")
    .test("no-html-headline", "Headline should not include angle brackets", (value) => !value || !/[<>]/.test(value)),
  summary: yup
    .string()
    .transform((value) => (value ? value.trim() : ""))
    .max(1500, "Summary must be 1500 characters or less")
    .test("no-html-summary", "Summary should not include angle brackets", (value) => !value || !/[<>]/.test(value))
    .optional(),
  location: yup
    .string()
    .transform((value) => (value ? value.trim() : ""))
    .max(120, "Location must be 120 characters or less")
    .test("no-html-location", "Location should not include angle brackets", (value) => !value || !/[<>]/.test(value))
    .optional(),
  // comma string – validate min 4 items after splitting
  skills: yup
    .string()
    .test("min-skills", "At least 4 skills required", (value) => {
      const count =
        value?.split(",").map((s) => s.trim()).filter(Boolean).length || 0;
      return count >= 4;
    })
    .test("max-skills", "Limit skills to 20 entries", (value) => {
      const skills = value?.split(",").map((s) => s.trim()).filter(Boolean) || [];
      return skills.length <= 20;
    })
    .test("skill-length", "Each skill must be 60 characters or less", (value) => {
      const skills = value?.split(",").map((s) => s.trim()).filter(Boolean) || [];
      return skills.every((skill) => skill.length <= 60);
    })
    .test("skill-html", "Skills should not include angle brackets", (value) => {
      const skills = value?.split(",").map((s) => s.trim()).filter(Boolean) || [];
      return skills.every((skill) => !/[<>]/.test(skill));
    })
    .required("Skills are required"),
  email: yup
    .string()
    .trim()
    .max(254, "Email is too long")
    .email("Invalid email format")
    .required("Email is required")
    .transform((value) => (value ? value.trim().toLowerCase() : value)),
  phone: yup
    .string()
    .trim()
    .required("Phone number is required")
    .matches(phoneRegex, "Invalid phone number format"),
  linkedinUrl: yup
    .string()
    .nullable()
    .test(
      "linkedin-url",
      "LinkedIn URL must start with http:// or https://",
      (val) => (val ? /^https?:\/\//i.test(val) : true)
    ),
  githubUrl: yup
    .string()
    .nullable()
    .test(
      "github-url",
      "GitHub URL must start with http:// or https://",
      (val) => (val ? /^https?:\/\//i.test(val) : true)
    ),
  portfolioUrl: yup
    .string()
    .nullable()
    .test(
      "portfolio-url",
      "Portfolio URL must start with http:// or https://",
      (val) => (val ? /^https?:\/\//i.test(val) : true)
    ),
  // virtual fields for validation only
  resumeFileMime: yup
    .string()
    .nullable()
    .test("pdf-only", "Resume must be a PDF", (mime, { options }) => {
      // If a file is chosen, ensure it's a PDF
      if (mime) return mime === "application/pdf";
      // If no file chosen, it's fine — 'required' is handled by next test
      return true;
    }),
  resumePresence: yup
    .boolean()
    .oneOf([true], "Resume is required")
    .required(),
});

type ProfileFormValues = {
  avatarUrl: string;
  headline: string;
  summary: string;
  location: string;
  skills: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  resumeFileMime: string | null;
  resumePresence: boolean;
};

/** -----------------------------------
 * Component
 * ----------------------------------- */
export default function ProfileFormPage() {
  const router = useRouter();

  useEffect(() => {
    trackPageView(window.location.pathname || "/profile", { pageType: "profile" });
  }, []);

  // React Hook Form (we'll keep your local state too and sync it)
  const {
    register,
    setValue,
    trigger,
    setError: setFieldError,
    clearErrors,
    formState: { errors },
    reset,
  } = useForm<ProfileFormValues>({
    resolver: yupResolver(profileSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      avatarUrl: "",
      headline: "",
      summary: "",
      location: "",
      skills: "",
      email: "",
      phone: "",
      linkedinUrl: "",
      githubUrl: "",
      portfolioUrl: "",
      resumeFileMime: null as string | null,
      resumePresence: false,
    },
  });

  // Existing local state (kept as-is)
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);
  const [submitErrorItems, setSubmitErrorItems] = useState<string[]>([]);

  const [form, setForm] = useState({
    avatarUrl: "",
    headline: "",
    summary: "",
    location: "",
    skills: "",
    linkedinUrl: "",
    githubUrl: "",
    portfolioUrl: "",
    email: "",
    phone: "", // frontend-only
  });

  const sanitizeProjectDraft = (proj: any) => ({
    title: (proj?.title ?? "").trim(),
    description: typeof proj?.description === "string" ? proj.description.trim() : "",
    link: typeof proj?.link === "string" ? proj.link.trim() : "",
    thumbnail: typeof proj?.thumbnail === "string" ? proj.thumbnail.trim() : "",
  });

  const serializeProjects = (items: any[]) =>
    items
      .map((proj) => ({
        title: (proj?.title ?? "").trim(),
        description: (() => {
          const value = proj?.description;
          if (typeof value !== "string") return undefined;
          const trimmed = value.trim();
          return trimmed.length ? trimmed : undefined;
        })(),
        link: (() => {
          const value = proj?.link;
          if (typeof value !== "string") return undefined;
          const trimmed = value.trim();
          return trimmed.length ? trimmed : undefined;
        })(),
        thumbnail: (() => {
          const value = proj?.thumbnail;
          if (typeof value !== "string") return undefined;
          const trimmed = value.trim();
          return trimmed.length ? trimmed : undefined;
        })(),
      }))
      .filter((proj) => proj.title.length > 0)
      .slice(0, 5);

  const [projects, setProjects] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);

  // modal state
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showBlogModal, setShowBlogModal] = useState(false);
  const [showRecModal, setShowRecModal] = useState(false);

  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(null);
  const [editingBlogIndex, setEditingBlogIndex] = useState<number | null>(null);
  const [editingRecIndex, setEditingRecIndex] = useState<number | null>(null);

  const [currentProject, setCurrentProject] = useState({
    title: "",
    description: "",
    link: "",
    thumbnail: "",
  });
  const [currentBlog, setCurrentBlog] = useState("");
  const [currentRec, setCurrentRec] = useState({
    authorName: "",
    authorTitle: "",
    authorImage: "",
    content: "",
  });

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeKey, setResumeKey] = useState<string | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [localResumeUrl, setLocalResumeUrl] = useState<string | null>(null);
  const [resumeLinkError, setResumeLinkError] = useState<string | null>(null);

  const knownServerFields = new Set<keyof ProfileFormValues>([
    "avatarUrl",
    "headline",
    "summary",
    "location",
    "skills",
    "email",
    "phone",
    "linkedinUrl",
    "githubUrl",
    "portfolioUrl",
    "resumeFileMime",
    "resumePresence",
  ]);

  const clearSubmitErrors = () => {
    setSubmitErrorMessage(null);
    setSubmitErrorItems([]);
  };

  /** Load existing profile data (unchanged) */
  useEffect(() => {
    fetchProfileData();
  }, []);

  useEffect(() => {
    if (!resumeKey || resumeFile) return; // skip while a new file is being prepared
    fetchResumeUrl();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeKey]);

  const fetchResumeUrl = async () => {
    if (!resumeKey) return null;
    try {
      setResumeLinkError(null);
      const res = await fetch("/api/resume/view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: resumeKey }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Unable to fetch resume link");
      }
      const data = await res.json();
      if (data.url) {
        setResumeUrl(data.url);
        return data.url as string;
      }
      throw new Error("No resume URL returned");
    } catch (err) {
      setResumeLinkError(err instanceof Error ? err.message : "Failed to load resume link");
      return null;
    }
  };

  const fetchProfileData = async () => {
    try {
      const response = await fetch("/api/profile/me", { credentials: "include" });
      if (!response.ok) {
        throw new Error("Failed to fetch profile data");
      }
      const result = await response.json();

      if (result.user.profile) {
        const profile = result.user.profile;
        const next = {
          avatarUrl: profile.avatarUrl || "",
          headline: profile.headline || "",
          summary: profile.summary || "",
          location: profile.location || "",
          skills: profile.skills.join(", ") || "",
          linkedinUrl: profile.linkedinUrl || "",
          githubUrl: profile.githubUrl || "",
          portfolioUrl: profile.portfolioUrl || "",
          email: result.user.email || "",
          phone: result.user.phone || ""
        };
        setForm(next);
        setProjects((profile.projects || []).map(sanitizeProjectDraft));
        setBlogs(profile.blogs || []);
        setRecommendations(profile.recommendations || []);

        if (profile.defaultResume) {
          setResumeKey(profile.defaultResume.s3Key);
        }

        // Sync RHF values
        reset({
          ...next,
          resumeFileMime: null,
          resumePresence: !!profile.defaultResume?.s3Key,
        });
      } else {
        // at least set email
        const next = { ...form, email: result.user.email || "" };
        setForm(next);
        reset({
          ...next,
          resumeFileMime: null,
          resumePresence: false,
        });
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load profile data");
    } finally {
      setDataLoading(false);
    }
  };

  /** Keep RHF & local state in sync when user types */
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setValue(name as any, value, { shouldValidate: true });
    clearSubmitErrors();
  };

  /** -------- Projects (unchanged) -------- */
  const saveProject = () => {
    if (!currentProject.title) return alert("Project title is required");
    clearSubmitErrors();
    const updated = [...projects];
    const draft = sanitizeProjectDraft(currentProject);
    if (editingProjectIndex !== null) updated[editingProjectIndex] = draft;
    else updated.push(draft);
    setProjects(updated.slice(0, 5));
    setShowProjectModal(false);
    setEditingProjectIndex(null);
    setCurrentProject({ title: "", description: "", link: "", thumbnail: "" });
  };

  const deleteProject = (idx: number) => {
    clearSubmitErrors();
    const updated = [...projects];
    updated.splice(idx, 1);
    setProjects(updated);
  };

  /** -------- Blogs (unchanged) -------- */
  const saveBlog = () => {
    if (!currentBlog) return alert("Blog link is required");
    clearSubmitErrors();
    const updated = [...blogs];
    if (editingBlogIndex !== null) updated[editingBlogIndex] = { url: currentBlog };
    else updated.push({ url: currentBlog });
    setBlogs(updated.slice(0, 5));
    setShowBlogModal(false);
    setEditingBlogIndex(null);
    setCurrentBlog("");
  };

  const deleteBlog = (idx: number) => {
    clearSubmitErrors();
    const updated = [...blogs];
    updated.splice(idx, 1);
    setBlogs(updated);
  };

  /** -------- Recommendations (unchanged) -------- */
  const saveRec = () => {
    if (!currentRec.authorName || !currentRec.content)
      return alert("Name and content required");
    clearSubmitErrors();
    const updated = [...recommendations];
    if (editingRecIndex !== null) updated[editingRecIndex] = currentRec;
    else updated.push(currentRec);
    setRecommendations(updated.slice(0, 5));
    setShowRecModal(false);
    setEditingRecIndex(null);
    setCurrentRec({
      authorName: "",
      authorTitle: "",
      authorImage: "",
      content: "",
    });
  };

  const deleteRec = (idx: number) => {
    clearSubmitErrors();
    const updated = [...recommendations];
    updated.splice(idx, 1);
    setRecommendations(updated);
  };

  /** -------- Submit (logic unchanged, validation added) -------- */
  const onValidSubmit = async () => {
    setLoading(true);
    setSubmitErrorMessage(null);
    setSubmitErrorItems([]);
    clearErrors();

    let uploadedResumeKey: string | null = resumeKey;

    try {
      if (resumeFile) {
        const presignRes = await fetch("/api/upload/resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: resumeFile.name, type: resumeFile.type }),
        });

        if (!presignRes.ok) {
          const presignError = await presignRes.json().catch(() => null);
          const formErrors = Array.isArray(presignError?.details?.formErrors)
            ? presignError.details.formErrors.filter(Boolean)
            : [];
          setSubmitErrorMessage(
            presignError?.error || "We couldn't prepare the resume upload. Please try again."
          );
          setSubmitErrorItems(formErrors);
          return;
        }

        const { uploadUrl, key } = await presignRes.json();
        try {
          const uploadRes = await fetch(uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": resumeFile.type },
            body: resumeFile,
          });
          if (!uploadRes.ok) {
            throw new Error(`Upload failed (${uploadRes.status})`);
          }
          uploadedResumeKey = key;
          setResumeKey(key);
        } catch (uploadErr) {
          console.error("RESUME_UPLOAD_ERROR", uploadErr);
          // Fallback: upload via server to bypass CORS/network blocks
          const formData = new FormData();
          formData.append("file", resumeFile);
          const fallback = await fetch("/api/upload/resume/direct", {
            method: "POST",
            body: formData,
          });
          if (!fallback.ok) {
            const payload = await fallback.json().catch(() => ({}));
            setSubmitErrorItems([]);
            setSubmitErrorMessage(
              payload?.error ||
                (uploadErr instanceof Error
                  ? uploadErr.message
                  : "Resume upload failed. Please try again.")
            );
            return;
          }
          const { key: fallbackKey } = await fallback.json();
          uploadedResumeKey = fallbackKey;
          setResumeKey(fallbackKey);
        }

        if (uploadedResumeKey) {
          const viewRes = await fetch("/api/resume/view", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: uploadedResumeKey }),
          });
          if (viewRes.ok) {
            const { url } = await viewRes.json();
            setResumeUrl(url);
          }
        }
      }

      const sanitizedSkills = form.skills
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      const payload = {
        avatarUrl: form.avatarUrl?.trim() || "",
        headline: form.headline.trim(),
        summary: form.summary?.trim() || "",
        location: form.location?.trim() || "",
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        linkedinUrl: form.linkedinUrl?.trim() || "",
        githubUrl: form.githubUrl?.trim() || "",
        portfolioUrl: form.portfolioUrl?.trim() || "",
        skills: sanitizedSkills,
        projects: serializeProjects(projects),
        blogs: blogs
          .map((blog) => {
            const url = typeof blog?.url === "string" ? blog.url.trim() : "";
            return url ? { url } : null;
          })
          .filter((blog): blog is { url: string } => blog !== null),
        recommendations: recommendations
          .map((rec) => ({
            authorName: (rec?.authorName ?? "").trim(),
            authorTitle:
              typeof rec?.authorTitle === "string" && rec.authorTitle.trim().length > 0
                ? rec.authorTitle.trim()
                : undefined,
            authorImage:
              typeof rec?.authorImage === "string" && rec.authorImage.trim().length > 0
                ? rec.authorImage.trim()
                : undefined,
            content: (rec?.content ?? "").trim(),
          }))
          .filter((rec) => rec.authorName.length > 0 && rec.content.length > 0),
        resumeKey: uploadedResumeKey,
      };

      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        router.push((data && data.redirect) || "/dashboard");
        return;
      }

      let unhandledFieldErrors: string[] = [];
      if (data?.details?.fieldErrors) {
        Object.entries<string[]>(data.details.fieldErrors).forEach(([field, messages]) => {
          if (!messages || messages.length === 0) return;
          const messageText = messages.filter(Boolean).join(" ");
          if (!messageText) return;

          if (knownServerFields.has(field as keyof ProfileFormValues)) {
            setFieldError(field as keyof ProfileFormValues, {
              type: "server",
              message: messageText,
            });
          } else {
            unhandledFieldErrors.push(messageText);
          }
        });
      }

      const formErrors = Array.isArray(data?.details?.formErrors)
        ? data.details.formErrors.filter(Boolean)
        : [];

      setSubmitErrorMessage(
        data?.error || "We couldn't save your profile. Please review the highlighted fields."
      );
      setSubmitErrorItems([...formErrors, ...unhandledFieldErrors]);
    } catch (err) {
      console.error("PROFILE_SUBMIT_ERROR", err);
      setSubmitErrorMessage("We couldn't save your profile. Please try again.");
      setSubmitErrorItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Set contextual flags for resume rule:
    // - mime of selected file (if any)
    // - presence: either we already have resumeKey OR a file is selected
    setValue("resumeFileMime", resumeFile?.type ?? null, { shouldValidate: true });
    setValue("resumePresence", !!resumeKey || !!resumeFile, { shouldValidate: true });

    // ensure RHF sees current local values
    [
      "avatarUrl",
      "headline",
      "summary",
      "location",
      "skills",
      "email",
      "phone",
      "linkedinUrl",
      "githubUrl",
      "portfolioUrl",
    ].forEach((k) => setValue(k as any, (form as any)[k]));

    const valid = await trigger();
    if (!valid) return; // errors will be shown inline

    // RHF says we're valid -> proceed with your original save logic
    await onValidSubmit();
  };

  const handleCancel = () => {
    router.push("/dashboard");
  };

  if (dataLoading) {
    return (
      <div className={styles.dashboardContainer}>
        <div style={{ width: "100%", maxWidth: "800px", margin: "0 auto" }}>
          <Skeleton height={40} width={250} style={{ marginBottom: 16 }} />
          <Skeleton count={6} height={30} style={{ marginBottom: 12 }} />
          <Skeleton count={4} height={120} style={{ marginBottom: 20 }} />
          <Skeleton height={45} width={180} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className={styles.dashboardContainer}>
        <div className={styles.errorMessage}>Error: {loadError}</div>
        <button onClick={fetchProfileData} className={styles.primaryButton}>
          Try Again
        </button>
      </div>
    );
  }

  const fieldError = (name: keyof typeof errors) =>
    errors[name]?.message ? (
      <div className={styles.fieldError} role="alert">
        {(errors[name]?.message as string) || ""}
      </div>
    ) : null;

  const skillsList = form.skills
    ? form.skills.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const profileSummary =
    form.summary ||
    "Share a concise overview of your craft, wins, and the kind of opportunities you want next.";
  const profileMetrics = [
    { label: "Skills added", value: skillsList.length },
    { label: "Projects saved", value: projects.length },
    { label: "Recommendations", value: recommendations.length },
  ];
  const resumeReady = Boolean(resumeKey || resumeFile);
  const headerTitle = form.headline || "Your name";

  return (
    <div className={dashboardStyles.dashboardLayout}>
      <Sidebar />
      <main className={dashboardStyles.dashboardMain}>
        <div className={dashboardStyles.dashboardContent}>
          <div className={dashboardStyles.card} style={{ marginBottom: "2rem" }}>
            <div className={dashboardStyles.cardHeader}>
              <div>
                <h1 className={dashboardStyles.cardTitle}>Edit Profile</h1>
                <p className={dashboardStyles.cardSubtitle}>Update your professional information</p>
              </div>
            </div>
          </div>

          {/* Profile Hero */}
          <div className={`${dashboardStyles.card} ${dashboardStyles.profileHeroCard}`}>
            <div className={dashboardStyles.profileHero}>
              <div className={dashboardStyles.profileHeroMain}>
                <p className={dashboardStyles.profileHeroEyebrow}>Profile</p>
                <h1 className={dashboardStyles.profileHeroTitle}>
                  {headerTitle ? `${headerTitle}'s profile` : "Your profile"}
                </h1>
                <div className={dashboardStyles.profileHeroMeta}>
                  <span className={dashboardStyles.profileHeroBadge}>
                    <FaMapMarkerAlt />
                    {form.location || "Remote · Global"}
                  </span>
                  <span
                    className={`${dashboardStyles.profileHeroBadge} ${
                      resumeReady ? dashboardStyles.profileHeroBadgeSuccess : ""
                    }`}
                  >
                    {resumeReady ? "✓ Resume attached" : "Add a PDF resume"}
                  </span>
                </div>
              </div>
              <div className={dashboardStyles.profileHeroStats}>
                {profileMetrics.map((metric) => (
                  <div key={metric.label} className={dashboardStyles.profileHeroStat}>
                    <div className={dashboardStyles.profileHeroStatValue}>{metric.value}</div>
                    <div className={dashboardStyles.profileHeroStatLabel}>{metric.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <FormErrorSummary
              message={submitErrorMessage}
              errors={submitErrorItems}
            />
          {/* Basic Info */}
          <div className={dashboardStyles.card}>
            <div className={dashboardStyles.cardHeader}>
              <h3 className={dashboardStyles.cardTitle}>Basic Information</h3>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1rem", width: "100%", boxSizing: "border-box" }}>
              <div style={{ width: "100%", boxSizing: "border-box" }}>
                <input
                  {...register("avatarUrl")}
                  name="avatarUrl"
                  placeholder="Profile Photo URL"
                  value={form.avatarUrl}
                  onChange={handleChange}
                  className={styles.formInput}
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
                {fieldError("avatarUrl")}
              </div>

              <div style={{ width: "100%", boxSizing: "border-box" }}>
                <input
                  {...register("headline")}
                  name="headline"
                  placeholder="Professional Headline"
                  value={form.headline}
                  onChange={handleChange}
                  className={styles.formInput}
                  required
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
                {fieldError("headline")}
              </div>

              <div style={{ width: "100%", boxSizing: "border-box", gridColumn: "1 / -1" }}>
                <textarea
                  {...register("summary")}
                  name="summary"
                  placeholder="Professional Summary"
                  value={form.summary}
                  onChange={handleChange}
                  className={styles.formTextarea}
                  rows={4}
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
                {fieldError("summary")}
              </div>

              {/* <input
                {...register("location")}
                name="location"
                placeholder="Location"
                value={form.location}
                onChange={handleChange}
                className={styles.formInput}
              /> */}
              <div style={{ width: "100%", boxSizing: "border-box" }}>
                <LocationAutocomplete
                  value={form.location}
                  onChange={(v) => {
                    setForm((prev) => ({ ...prev, location: v }));
                    setValue("location", v, { shouldValidate: true });
                  }}
                  className={styles.formInput}
                  placeholder="Location"
                />
                {fieldError("location")}
              </div>
            </div>
          </div>

          {/* Skills */}
          <div className={dashboardStyles.card}>
            <div className={dashboardStyles.cardHeader}>
              <h3 className={dashboardStyles.cardTitle}>Skills</h3>
            </div>
            <div style={{ width: "100%", boxSizing: "border-box" }}>
              <SkillsInput
                value={form.skills.split(",").map((s) => s.trim()).filter(Boolean)}
                onChange={(newSkills) => {
                  const csv = newSkills.join(", ");
                  setForm((prev) => ({ ...prev, skills: csv }));
                  setValue("skills", csv, { shouldValidate: true });
                }}
              />
              {fieldError("skills")}
            </div>
          </div>

          {/* Contact Info */}
          <div className={dashboardStyles.card}>
            <div className={dashboardStyles.cardHeader}>
              <h3 className={dashboardStyles.cardTitle}>Contact Information</h3>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1rem", width: "100%", boxSizing: "border-box" }}>
              <div style={{ width: "100%", boxSizing: "border-box" }}>
                <input
                  {...register("email")}
                  name="email"
                  placeholder="Email"
                  value={form.email}
                  onChange={handleChange}
                  className={styles.formInput}
                  type="email"
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
                {fieldError("email")}
              </div>

              {/* Frontend-only phone field */}
              <div style={{ width: "100%", boxSizing: "border-box" }}>
                <input
                  {...register("phone")}
                  name="phone"
                  placeholder="Phone number"
                  value={form.phone}
                  onChange={handleChange}
                  className={styles.formInput}
                  type="tel"
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
                {fieldError("phone")}
              </div>

              <div style={{ width: "100%", boxSizing: "border-box" }}>
                <input
                  {...register("linkedinUrl")}
                  name="linkedinUrl"
                  placeholder="LinkedIn URL"
                  value={form.linkedinUrl}
                  onChange={handleChange}
                  className={styles.formInput}
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
                {fieldError("linkedinUrl")}
              </div>

              <div style={{ width: "100%", boxSizing: "border-box" }}>
                <input
                  {...register("githubUrl")}
                  name="githubUrl"
                  placeholder="GitHub URL"
                  value={form.githubUrl}
                  onChange={handleChange}
                  className={styles.formInput}
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
                {fieldError("githubUrl")}
              </div>

              <div style={{ width: "100%", boxSizing: "border-box" }}>
                <input
                  {...register("portfolioUrl")}
                  name="portfolioUrl"
                  placeholder="Portfolio URL"
                  value={form.portfolioUrl}
                  onChange={handleChange}
                  className={styles.formInput}
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
                {fieldError("portfolioUrl")}
              </div>
            </div>
          </div>

          {/* Resume */}
          <div className={dashboardStyles.card}>
            <div className={dashboardStyles.cardHeader}>
              <h3 className={dashboardStyles.cardTitle}>Resume</h3>
            </div>
            <div style={{ width: "100%", boxSizing: "border-box" }}>
              {/* Hidden controlled fields for RHF resume validation */}
              <input type="hidden" {...register("resumeFileMime")} />
              <input type="hidden" {...register("resumePresence")} />

              <div className={styles.resumeActions} style={{ width: "100%", boxSizing: "border-box" }}>
    {/* Upload button */}
    <label className={styles.fileLabel}>
      <input
        type="file"
        accept="application/pdf"
        style={{ display: "none" }}
        onChange={(e) => {
          clearSubmitErrors();
          const file = e.target.files?.[0] || null;

          if (!file) {
            setResumeFile(null);
            setLocalResumeUrl(null);
            setValue("resumeFileMime", null, { shouldValidate: true });
            setValue("resumePresence", !!resumeKey, { shouldValidate: true });
            clearErrors("resumeFileMime");
            return;
          }

          if (file.type !== "application/pdf") {
            setResumeFile(null);
            setLocalResumeUrl(null);
            setValue("resumeFileMime", null, { shouldValidate: true });
            setValue("resumePresence", !!resumeKey, { shouldValidate: true });
            setFieldError("resumeFileMime", {
              type: "manual",
              message: "Please upload a PDF resume.",
            });
            e.target.value = "";
            return;
          }

          if (file.size > MAX_RESUME_SIZE_BYTES) {
            setResumeFile(null);
            setLocalResumeUrl(null);
            setValue("resumeFileMime", null, { shouldValidate: true });
            setValue("resumePresence", !!resumeKey, { shouldValidate: true });
            setFieldError("resumeFileMime", {
              type: "manual",
              message: `Resume must be ${MAX_RESUME_SIZE_MB}MB or smaller.`,
            });
            e.target.value = "";
            return;
          }

          clearErrors("resumeFileMime");
          setResumeFile(file);
          setValue("resumeFileMime", file.type, { shouldValidate: true });
          setValue("resumePresence", true, { shouldValidate: true });

          const blobUrl = URL.createObjectURL(file);
          setLocalResumeUrl(blobUrl);
          setResumeUrl(null);
        }}
      />
      📎 Choose File
    </label>

    {/* Show file name */}
    {resumeFile && (
      <span className={styles.resumeFileName}>{resumeFile.name}</span>
    )}

    {/* Preview resume button */}
    {resumeKey && (
      <button
        type="button"
        className={styles.previewButton}
        onClick={async () => {
          const url = await fetchResumeUrl();
          if (url) setShowResumeModal(true);
        }}
      >
        👁 Preview Resume
      </button>
    )}
    {resumeLinkError && (
      <span className={styles.fieldError} style={{ display: "block", marginTop: "0.5rem" }}>
        {resumeLinkError}
      </span>
    )}
              </div>

              {/* Inline errors for resume */}
              {fieldError("resumeFileMime")}
              {fieldError("resumePresence")}
            </div>
          </div>

          {/* Projects */}
          <div className={dashboardStyles.card}>
            <div className={dashboardStyles.cardHeader}>
              <h3 className={dashboardStyles.cardTitle}>Projects (max 5)</h3>
            </div>
            <div style={{ width: "100%", boxSizing: "border-box" }}>
              <div className={styles.cardList} style={{ width: "100%", boxSizing: "border-box" }}>
                {projects.map((proj, idx) => (
                <div
                  key={idx}
                  className={styles.indicatorItem}
                  onClick={() => {
                    setEditingProjectIndex(idx);
                    setCurrentProject(sanitizeProjectDraft(proj));
                    setShowProjectModal(true);
                  }}
                >
                  <span>{proj.title || "Untitled Project"}</span>
                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteProject(idx);
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {projects.length < 5 && (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setShowProjectModal(true)}
                >
                  + Add Project
                </button>
              )}
              </div>
            </div>
          </div>

          {/* Blogs */}
          <div className={dashboardStyles.card}>
            <div className={dashboardStyles.cardHeader}>
              <h3 className={dashboardStyles.cardTitle}>Blog Posts (max 5)</h3>
            </div>
            <div style={{ width: "100%", boxSizing: "border-box" }}>
              <div className={styles.cardList} style={{ width: "100%", boxSizing: "border-box" }}>
                {blogs.map((blog, idx) => (
                <div key={idx} className={styles.blogCard}>
                  <span
                    onClick={() => {
                      setEditingBlogIndex(idx);
                      setCurrentBlog(blog.url);
                      setShowBlogModal(true);
                    }}
                  >
                    {blog.url}
                  </span>
                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={() => deleteBlog(idx)}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {blogs.length < 5 && (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setShowBlogModal(true)}
                >
                  + Add Blog
                </button>
              )}
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className={dashboardStyles.card}>
            <div className={dashboardStyles.cardHeader}>
              <h3 className={dashboardStyles.cardTitle}>Recommendations (max 5)</h3>
            </div>
            <div style={{ width: "100%", boxSizing: "border-box" }}>
              <div className={styles.cardList} style={{ width: "100%", boxSizing: "border-box" }}>
                {recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className={styles.projectCard}
                  onClick={() => {
                    setEditingRecIndex(idx);
                    setCurrentRec(rec);
                    setShowRecModal(true);
                  }}
                >
                  <span>{rec.authorName || "Unnamed"}</span>
                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteRec(idx);
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {recommendations.length < 5 && (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setShowRecModal(true)}
                >
                  + Add Recommendation
                </button>
              )}
              </div>
            </div>
          </div>

          <div className={dashboardStyles.card}>
            <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={handleCancel}
                className={dashboardStyles.btn + " " + dashboardStyles.btnSecondary}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={dashboardStyles.btn + " " + dashboardStyles.btnPrimary}
                disabled={loading}
              >
                {loading ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </div>
          </form>

          {/* Project Modal */}
          {showProjectModal && (
        <Modal
          title={editingProjectIndex !== null ? "Edit Project" : "Add Project"}
          onClose={() => setShowProjectModal(false)}
          onSubmit={saveProject}
          submitText="Save Project"
        >
          <input
            placeholder="Project Title"
            value={currentProject.title}
            onChange={(e) =>
              setCurrentProject({ ...currentProject, title: e.target.value })
            }
          />
          <textarea
            placeholder="Description"
            value={currentProject.description}
            onChange={(e) =>
              setCurrentProject({ ...currentProject, description: e.target.value })
            }
          />
          <input
            placeholder="Project Link"
            value={currentProject.link}
            onChange={(e) =>
              setCurrentProject({ ...currentProject, link: e.target.value })
            }
          />
          <input
            placeholder="Thumbnail URL"
            value={currentProject.thumbnail}
            onChange={(e) =>
              setCurrentProject({
                ...currentProject,
                thumbnail: e.target.value,
              })
            }
          />
        </Modal>
      )}

      {/* Blog Modal */}
      {showBlogModal && (
        <Modal
          title={editingBlogIndex !== null ? "Edit Blog" : "Add Blog"}
          onClose={() => setShowBlogModal(false)}
          onSubmit={saveBlog}
          submitText="Save Blog"
        >
          <input
            placeholder="https://medium.com/..."
            value={currentBlog}
            onChange={(e) => setCurrentBlog(e.target.value)}
          />
        </Modal>
      )}

      {/* Recommendation Modal */}
      {showRecModal && (
        <Modal
          title={editingRecIndex !== null ? "Edit Recommendation" : "Add Recommendation"}
          onClose={() => setShowRecModal(false)}
          onSubmit={saveRec}
          submitText="Save Recommendation"
        >
          <input
            placeholder="Author Name"
            value={currentRec.authorName ?? ""}
            onChange={(e) =>
              setCurrentRec({ ...currentRec, authorName: e.target.value })
            }
          />
          <input
            placeholder="Author Title (optional)"
            value={currentRec.authorTitle ?? ""}
            onChange={(e) =>
              setCurrentRec({ ...currentRec, authorTitle: e.target.value })
            }
          />
          <input
            placeholder="Author Image URL (optional)"
            value={currentRec.authorImage ?? ""}
            onChange={(e) =>
              setCurrentRec({ ...currentRec, authorImage: e.target.value })
            }
          />
          <textarea
            placeholder="Recommendation text..."
            value={currentRec.content ?? ""}
            onChange={(e) =>
              setCurrentRec({ ...currentRec, content: e.target.value })
            }
          />
        </Modal>
      )}

      {/* Resume preview modal (unchanged) */}
      {showResumeModal && (localResumeUrl || resumeUrl) && (
        <Modal
          title="Resume Preview"
          onClose={() => setShowResumeModal(false)}
          hideActions
          variant="wide"
        >
          {/* <iframe
            src={localResumeUrl ?? resumeUrl ?? undefined}
            style={{ width: "100%", height: "500px", border: "none" }}
          /> */}
          <iframe
            src={`${localResumeUrl ?? resumeUrl ?? undefined}#toolbar=0&navpanes=0&scrollbar=0`}
            style={{
              width: "100%",
              height: "600px",
              border: "none",
            }}
            allow="fullscreen"
            loading="lazy"
          />
          {/* <PDFViewer fileUrl={localResumeUrl ?? resumeUrl ?? ""} /> */}
          </Modal>
          )}
        </div>
      </main>
    </div>
  );
}
