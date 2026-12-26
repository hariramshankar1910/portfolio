import React from 'react';
import { Badge } from 'react-bootstrap';
import Section from './Section';

function Skills({ programmingLanguages, skillCategories }) {
  return (
    <Section id="skills" title="Skills" subtitle="Technical Stack & AI Tools">
      {programmingLanguages && programmingLanguages.length > 0 && (
        <div className="languages-bar mb-4">
          <span className="languages-label">Core Languages:</span>
          <div className="skill-badge-list">
            {programmingLanguages.map((lang) => (
              <Badge bg="primary" pill key={lang} className="language-pill">
                {lang}
              </Badge>
            ))}
          </div>
        </div>
      )}
      <div className="skill-grid">
        {skillCategories.map((category) => (
          <div className="skill-card" key={category.category}>
            <h5>{category.category}</h5>
            <div className="skill-badge-list">
              {category.skills.map((skill) => (
                <Badge bg="secondary" pill key={skill} className="skill-badge">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

export default Skills;
