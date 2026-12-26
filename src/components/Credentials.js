import React from 'react';
import { Row, Col, Card, Badge } from 'react-bootstrap';
import Section from './Section';

function Credentials({ certifications, education, additionalProfile }) {
  return (
    <Section
      id="credentials"
      title="Certifications & Education"
      subtitle="Verified credentials and academic background"
    >
      <Row className="g-4">
        <Col lg={7}>
          <Card className="credential-card h-100 shadow-sm border-0">
            <Card.Body className="p-4">
              <h5 className="credential-heading mb-4">Certifications</h5>
              <div className="certification-list">
                {certifications.map((cert) => (
                  <div
                    key={`${cert.title}-${cert.issuer}`}
                    className={`certification-item ${cert.featured ? 'certification-item-featured' : ''}`}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                      <div>
                        <h6 className="mb-1 fw-bold">{cert.title}</h6>
                        <span className="text-muted small">{cert.issuer}</span>
                      </div>
                      <Badge
                        pill
                        bg={cert.featured ? 'primary' : 'secondary'}
                        className="credential-date-badge"
                      >
                        {cert.date}
                      </Badge>
                    </div>
                    {cert.details && (
                      <p className="mb-0 mt-2 small text-muted">{cert.details}</p>
                    )}
                  </div>
                ))}
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <div className="d-flex flex-column gap-4 h-100">
            <Card className="credential-card shadow-sm border-0">
              <Card.Body className="p-4">
                <h5 className="credential-heading mb-3">Education</h5>
                <h6 className="fw-bold mb-1">{education.degree}</h6>
                <p className="text-muted mb-2">{education.institution}</p>
                <div className="d-flex gap-2 flex-wrap mb-3">
                  <Badge bg="primary" pill>
                    {education.period}
                  </Badge>
                  <Badge bg="secondary" pill className="skill-badge">
                    {education.score}
                  </Badge>
                </div>
                <p className="small text-muted fw-semibold mb-2">Relevant Coursework</p>
                <div className="skill-badge-list">
                  {education.coursework.map((course) => (
                    <Badge bg="secondary" pill key={course} className="skill-badge">
                      {course}
                    </Badge>
                  ))}
                </div>
              </Card.Body>
            </Card>

            <Card className="credential-card shadow-sm border-0 flex-grow-1">
              <Card.Body className="p-4">
                <h5 className="credential-heading mb-3">Languages & Achievements</h5>
                <div className="mb-3">
                  <p className="small text-muted fw-semibold mb-2">Spoken Languages</p>
                  <div className="skill-badge-list">
                    {additionalProfile.spokenLanguages.map((item) => (
                      <Badge bg="secondary" pill key={item.language} className="skill-badge">
                        {item.language} ({item.proficiency})
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="small text-muted fw-semibold mb-2">Achievements</p>
                  <ul className="list-unstyled mb-0">
                    {additionalProfile.achievements.map((achievement) => (
                      <li key={achievement} className="text-muted small">
                        • {achievement}
                      </li>
                    ))}
                  </ul>
                </div>
              </Card.Body>
            </Card>
          </div>
        </Col>
      </Row>
    </Section>
  );
}

export default Credentials;
