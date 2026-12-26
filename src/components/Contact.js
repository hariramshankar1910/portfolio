import React from 'react';
import { Row, Col, Button } from 'react-bootstrap';
import Section from './Section';

function Contact({ contact }) {
  const mailtoLink = `mailto:${contact.email}?subject=${encodeURIComponent(contact.subject)}&body=${encodeURIComponent(contact.body)}`;

  return (
    <Section id="contact" title="Contact" subtitle="Let's work together">
      <Row className="g-4 align-items-stretch">
        <Col md={6}>
          <div className="contact-card h-100 p-4 shadow-sm border-0">
            <h3>Get in touch</h3>
            <p className="text-muted">
              Open to .NET Full Stack Developer roles, enterprise backend/API engineering, and AI-enabled application development.
            </p>
            <ul className="list-unstyled contact-list mb-0">
              <li>
                <strong>Email:</strong>&nbsp;
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </li>
              {contact.phone && (
                <li>
                  <strong>Phone:</strong>&nbsp;
                  <a href={`tel:${contact.phone.replace(/\s+/g, '')}`}>{contact.phone}</a>
                </li>
              )}
              <li>
                <strong>LinkedIn:</strong>&nbsp;
                <a href={contact.linkedInUrl} target="_blank" rel="noopener noreferrer">
                  {contact.linkedInLabel}
                </a>
              </li>
              {contact.githubUrl && (
                <li>
                  <strong>GitHub:</strong>&nbsp;
                  <a href={contact.githubUrl} target="_blank" rel="noopener noreferrer">
                    {contact.githubLabel}
                  </a>
                </li>
              )}
              <li>
                <strong>Location:</strong>&nbsp;{contact.location}
              </li>
            </ul>
          </div>
        </Col>
        <Col md={6}>
          <div className="contact-banner h-100 p-4 shadow-lg border-0">
            <h3>Ready to build something great?</h3>
            <p>
              Whether you need reliable .NET Core APIs, SQL performance tuning, EDI/BizTalk production support, or modern React.js interfaces, I can help deliver robust enterprise software.
            </p>
            <Button href={mailtoLink} variant="light">
              Email Me
            </Button>
          </div>
        </Col>
      </Row>
    </Section>
  );
}

export default Contact;
