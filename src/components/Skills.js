import React from 'react';
import { skillGroups } from '../data/portfolioData';

function Skills() {
  return (
    <section className="wrap split" id="skills">
      <div>
        <h2>Technical skills</h2>
      </div>
      <dl>
        {skillGroups.map((group) => (
          <div key={group.term}>
            <dt>{group.term}</dt>
            <dd>{group.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default Skills;
