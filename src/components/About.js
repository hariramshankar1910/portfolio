import React from 'react';
import { Row, Col, Button } from 'react-bootstrap';
import Section from './Section';

function About({ profile, highlights }) {
  return (
    <Section id="about" title="About Me" subtitle="Professional Summary">
      <Row className="gx-5 gy-4 align-items-center">
        <Col lg={7}>
          <p className="lead mb-3">{profile.aboutLead}</p>
          <p className="text-muted mb-4">{profile.aboutSecondary}</p>
          <div className="about-highlights">
            {highlights.map((highlight, index) => (
              <div key={index} className="about-highlight">
                <strong>{highlight.value}</strong>
                <span>{highlight.label}</span>
              </div>
            ))}
          </div>
        </Col>
        <Col lg={5}>
          <div className="about-card p-4 shadow-sm border-0">
            <h5>What I bring to your team</h5>
            <ul className="list-unstyled mt-3 mb-0 about-list">
              {profile.whatIBring.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Button href="#contact" variant="outline-primary" className="mt-4">
              Let's connect
            </Button>
          </div>
        </Col>
      </Row>
    </Section>
  );
}

export default About;
