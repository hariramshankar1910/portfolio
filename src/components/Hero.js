import React from 'react';
import { Container, Row, Col, Button, Card, Badge } from 'react-bootstrap';

function HeroSection({ profile }) {
  return (
    <section className="hero-section" id="home">
      <Container>
        <Row className="align-items-center g-4">
          <Col lg={7}>
            <p className="eyebrow">Hi, I’m</p>
            <h1>{profile.name}</h1>
            <div className="hero-cert-pill mb-3">
              {profile.certificationBadge}
            </div>
            <p className="hero-copy">{profile.heroSummary}</p>
            <div className="hero-actions d-flex flex-wrap gap-3">
              <Button href="#contact" variant="primary">
                Hire Me
              </Button>
              <Button href="#projects" variant="outline-light">
                View Projects
              </Button>
              <Button href="#credentials" variant="outline-light">
                Certifications
              </Button>
            </div>
          </Col>
          <Col lg={5}>
            <Card className="hero-card shadow-lg border-0">
              <Card.Body>
                <div className="hero-card-badge">{profile.role}</div>
                <h5>{profile.heroCardTitle}</h5>
                <p className="mb-4">{profile.heroCardCopy}</p>
                <div className="d-flex flex-wrap gap-2">
                  {profile.heroBadges.map((badge) => (
                    <Badge bg="secondary" key={badge}>
                      {badge}
                    </Badge>
                  ))}
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </section>
  );
}

export default HeroSection;
