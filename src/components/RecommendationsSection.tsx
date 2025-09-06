import React from 'react';
import styles from '../styles/Portfolio.module.css';

const recommendations = [
  {
    name: 'Henning Bublies',
    avatar: '/recommendation.jpeg',
    text: 'Farhan was the first developer in our external team. He is passionate, reliable, and always ready to support others. With solid technical skills and a keen problem-solving mindset, he quickly became a key player of our backoffice project. He consistently delivers fast work and brings a positive, can-do attitude to the team. His dedication to the project played a key role in our decision to expand the external team significantly—a testament to his impact.'
  }
];

const RecommendationsSection = ({ userRecommendations = [] }: { userRecommendations?: any[] }) => {
  // Use user recommendations if available, otherwise use default recommendations
  const recommendationsToShow = userRecommendations.length > 0 ? userRecommendations.map(rec => ({
    name: rec.authorName,
    avatar: rec.authorImage || '/recommendation.jpeg',
    text: rec.content
  })) : recommendations;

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
    </section>
  );
};

export default RecommendationsSection; 