import React from 'react';
import {
  certificationRecord,
  courseworkAndMore,
  educationRecord,
} from '../data/portfolioData';
import Icon from './Icon';

function Credentials() {
  const certUrl = `${process.env.PUBLIC_URL}${certificationRecord.pdfPath}`;

  return (
    <section className="wrap split" id="certification">
      <div>
        <h2>Credentials</h2>
      </div>
      <div className="records">
        <div>
          <b className="ms" aria-hidden="true" />
          <div>
            <h3>{certificationRecord.title}</h3>
            <p>{certificationRecord.subtitle}</p>
            <p className="cert-meta">
              Credential ID: {certificationRecord.credentialId} · Certification number:{' '}
              {certificationRecord.certificationNumber}
            </p>
            <div className="cert-actions">
              <a
                className="button resume"
                href={certUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="file" />
                View certificate PDF
              </a>
              <a
                className="button resume"
                href={certUrl}
                download={certificationRecord.pdfDownloadName}
              >
                Download certificate
              </a>
              <a
                className="button resume"
                href={certificationRecord.verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Verify on Microsoft Learn
              </a>
            </div>
          </div>
        </div>
        <div>
          <Icon name="file" />
          <div>
            <h3>{educationRecord.title}</h3>
            <p>{educationRecord.subtitle}</p>
          </div>
        </div>
        <details>
          <summary>More coursework and projects</summary>
          <p>{courseworkAndMore}</p>
        </details>
      </div>
    </section>
  );
}

export default Credentials;
