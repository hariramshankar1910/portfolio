import React from 'react';
import { Card, Badge, Button } from 'react-bootstrap';

function ProjectCard({ title, period, context, description, tech, link }) {
  return (
    <Card className="project-card h-100 shadow-sm border-0">
      <Card.Body className="d-flex flex-column p-4">
        <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap mb-2">
          <Card.Title className="mb-0">{title}</Card.Title>
          {period && <span className="project-period-pill">{period}</span>}
        </div>
        {context && <p className="project-context text-muted small mb-2">{context}</p>}
        <Card.Text className="flex-grow-1">{description}</Card.Text>
        <div className="project-tech-stack mb-2">
          {tech.map((item) => (
            <Badge bg="secondary" pill key={item}>
              {item}
            </Badge>
          ))}
        </div>
        {link && (
          <div className="mt-2">
            <Button variant="outline-primary" href={link} target="_blank" rel="noreferrer">
              View on GitHub
            </Button>
          </div>
        )}
      </Card.Body>
    </Card>
  );
}

export default ProjectCard;
