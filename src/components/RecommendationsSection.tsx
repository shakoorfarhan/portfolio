import React from "react";
import styles from "../styles/Portfolio.module.css";

interface Recommendation {
  id?: string;
  authorName: string;
  authorTitle?: string | null;
  authorImage?: string | null;
  content: string;
}

const colorPalette = ["#2563eb", "#7c3aed", "#0ea5e9", "#f97316"];

const createInitialsAvatar = (name: string, background: string) => {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase())
    .join("")
    .slice(0, 2) || "--";

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><rect width='128' height='128' rx='36' fill='${background}'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' font-size='48' font-weight='600' fill='%23ffffff' font-family='Inter, sans-serif'>${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const fallbackRecommendations: Recommendation[] = [
  {
    authorName: "Product Mentor",
    authorTitle: "Sample testimonial placeholder",
    authorImage: null,
    content:
      "Add a real recommendation here once you collect feedback. Until then, this placeholder shows how testimonials will appear to employers.",
  },
  {
    authorName: "Hiring Partner",
    authorTitle: "Sample testimonial placeholder",
    authorImage: null,
    content:
      "Share short quotes that highlight your collaboration style, project outcomes, or interview strengths. Replace this example with your own story.",
  },
];

const RecommendationsSection = ({
  userRecommendations = [],
}: {
  userRecommendations?: Recommendation[];
}) => {
  const recommendationsToRender = userRecommendations.length
    ? userRecommendations
    : fallbackRecommendations;

  return (
    <section id="recommendations" className={styles.section}>
      <div className={styles.sectionHeaderRow}>
        <div>
          <h2 className={styles.sectionTitle}>Recommendations</h2>
          <p className={styles.sectionSubtitle}>
            Notes from collaborators and hiring partners who have shipped with
            me in the trenches.
          </p>
        </div>
      </div>

      <div className={styles.testimonialGrid}>
        {recommendationsToRender.map((rec, idx) => {
          const color = colorPalette[idx % colorPalette.length];
          const avatarSrc = rec.authorImage || createInitialsAvatar(rec.authorName, color);

          return (
            <article key={rec.id ?? idx} className={styles.testimonialCard}>
              <div className={styles.testimonialHeader}>
                <img
                  src={avatarSrc}
                  alt={rec.authorName}
                  className={styles.testimonialAvatar}
                />
                <div>
                  <h3>{rec.authorName}</h3>
                  {rec.authorTitle && <p>{rec.authorTitle}</p>}
                </div>
              </div>
              <p className={styles.testimonialQuote}>“{rec.content}”</p>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default RecommendationsSection;
