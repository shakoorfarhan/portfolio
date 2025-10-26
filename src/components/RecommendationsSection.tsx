import React from "react";
import styles from "../styles/Portfolio.module.css";

interface Recommendation {
  id?: string;
  authorName: string;
  authorTitle?: string | null;
  authorImage?: string | null;
  content: string;
}

const fallbackRecommendations: Recommendation[] = [
  {
    authorName: "Lena Carter",
    authorTitle: "Director of Product, Forward",
    authorImage: "/recommendation.jpeg",
    content:
      "We shipped three releases ahead of schedule thanks to the clarity Alex brought to our roadmap. Their ability to translate complex requirements into actionable increments is unmatched.",
  },
  {
    authorName: "David Morales",
    authorTitle: "Head of Engineering, Pulse",
    authorImage: "/recommendation.jpeg",
    content:
      "Every collaboration feels like a co-founders sprint. They balance empathy for users with ruthless prioritisation — and always ship with polish.",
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
        {recommendationsToRender.map((rec, idx) => (
          <article key={rec.id ?? idx} className={styles.testimonialCard}>
            <div className={styles.testimonialHeader}>
              <img
                src={rec.authorImage || "/recommendation.jpeg"}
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
        ))}
      </div>
    </section>
  );
};

export default RecommendationsSection;
