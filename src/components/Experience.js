import React from 'react';
import { experiences } from '../data/portfolioData';

function Experience() {
  return (
    <section className="wrap split" id="experience">
      <div>
        <h2>Experience</h2>
        <p className="sub">Chennai, India · 2023–2026</p>
      </div>
      <div className="timeline">
        {experiences.map((exp) => (
          <article key={`${exp.company}-${exp.role}`}>
            <div>
              <h3>{exp.role}</h3>
              <time>{exp.period}</time>
            </div>
            <strong>{exp.company}</strong>
            <p>{exp.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default Experience;
