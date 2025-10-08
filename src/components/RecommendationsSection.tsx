import React from 'react';
import styles from '../styles/Portfolio.module.css';



const RecommendationsSection = ({ userRecommendations = [] }: { userRecommendations?: any[] }) => {
  // Use user recommendations if available, otherwise use default recommendations
  const recommendationsToShow = userRecommendations.length > 0 ? userRecommendations.map(rec => ({
    name: rec.authorName,
    avatar: rec.authorImage || '/recommendation.jpeg',
    text: rec.content
  })) : [];

  return (
    <section id="recommendations" className={styles.section}>
      <h2 className={styles.sectionTitle}>Recommendations</h2>
      <div className={styles.cardList}>
        {recommendationsToShow.map((rec, idx) => (
          <div className={styles.card} key={idx}>
            <img src={rec.avatar} alt={rec.name} className={styles.avatar} />
            <div className={styles.cardText}>{rec.text}</div>
            <div className={styles.cardName}>{rec.name}</div>
          </div>
        ))}
      </div>
      {recommendationsToShow.length === 0 && (
        <div style={{ marginTop: '1.5rem', color: '#888', fontSize: '1rem' }}>
          Add recommendations to show here!
        </div>
      )}
    </section>
  );
};

export default RecommendationsSection; 