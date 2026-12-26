import React, { useEffect, useRef, useState } from 'react';
import { useAnalytics } from '../context/AnalyticsContext';
import { projects } from '../data/portfolioData';
import Icon from './Icon';

const WAREHOUSE_ITEMS = [
  ['Packing tape', 'TAPE-21'],
  ['Label roll', 'ROLL-08'],
];

const SHIPPING_MESSAGES = [
  ['The booking is missing from the shipment screen.', 'Check EDI'],
  ['The message arrived. Check how BizTalk processed it.', 'Inspect mapping'],
  ['The booking reference is blank. Check if a record was saved.', 'Check SQL'],
  [
    'No record was saved. Correct the missing reference at the source before reprocessing.',
    'Trace again',
  ],
];

const SHIPPING_STEPS = [
  ['EDI message', 'Received'],
  ['BizTalk mapping', 'Missing ID'],
  ['SQL Server', 'No record'],
];

const INVOICE_STATES = ['Draft', 'Draft', 'In review', 'Approved', 'Returned'];

function getNextDemoStep(projectId, currentStep, action) {
  switch (action) {
    case 'reset':
      return 0;
    case 'scan1':
      return currentStep | 1;
    case 'scan2':
      return currentStep | 2;
    case 'slip':
      return currentStep === 3 ? 4 : currentStep;
    case 'return':
      return 4;
    case 'next':
      return currentStep + 1;
    default:
      return currentStep;
  }
}

function getDemoFooterText(projectId, step) {
  if (projectId === 'warehouse') {
    if (step === 4) {
      return '2 items packed. Ready for dispatch.';
    }
    const count = (step & 1) + ((step & 2) >> 1);
    if (count === 2) {
      return 'All items scanned.';
    }
    return count
      ? 'Scan the remaining item to finish packing.'
      : 'Simulate scanning each barcode to create a packing slip.';
  }

  if (projectId === 'shipping') {
    return SHIPPING_MESSAGES[step][0];
  }

  if (step < 2) {
    return step
      ? 'Required fields complete.'
      : 'Enter the missing amount before submission.';
  }
  if (step === 2) {
    return 'Choose a decision.';
  }
  return step === 3 ? 'Invoice approved.' : 'Sent back to the vendor for revision.';
}

function DemoSquare({ name, tone = '' }) {
  return (
    <span aria-hidden="true" className={tone ? `square ${tone}` : 'square'}>
      <Icon name={name} />
    </span>
  );
}

function StatusBadge({ text, ok = false }) {
  return <span className={ok ? 'status ok' : 'status'}>{text}</span>;
}

function DemoTop({ title, note }) {
  return (
    <div className="demotop">
      <strong>{title}</strong>
      <span>{note}</span>
    </div>
  );
}

function DemoRow({ iconName, tone = '', title, meta, end }) {
  return (
    <div className="row">
      <DemoSquare name={iconName} tone={tone} />
      <div>
        <b>{title}</b>
        <small>{meta}</small>
      </div>
      <strong>{end}</strong>
    </div>
  );
}

function DemoFoot({ text, success = false, children }) {
  return (
    <div className="demofoot">
      <p tabIndex={-1} className={success ? 'result' : undefined}>
        {text}
      </p>
      {children}
    </div>
  );
}

function WarehouseDemo({ step, onAction }) {
  const footerText = getDemoFooterText('warehouse', step);

  if (step === 4) {
    return (
      <>
        <DemoTop title="Packing slip · W-1042" note="Sample order" />
        {WAREHOUSE_ITEMS.map(([product, sku]) => (
          <DemoRow
            key={sku}
            iconName="box"
            tone="done"
            title={product}
            meta={sku}
            end="Qty 1"
          />
        ))}
        <DemoFoot text={footerText} success>
          <button type="button" className="do" onClick={() => onAction('reset', false)}>
            Pack again
          </button>
        </DemoFoot>
      </>
    );
  }

  const count = (step & 1) + ((step & 2) >> 1);

  return (
    <>
      <DemoTop title="Order W-1042" note={`Sample · ${count} of 2 scanned`} />
      {WAREHOUSE_ITEMS.map(([product, sku], index) => {
        const value = 1 << index;
        const scanned = Boolean(step & value);
        const tone = scanned ? 'done' : index ? 'orange' : '';

        return (
          <DemoRow
            key={sku}
            iconName="box"
            tone={tone}
            title={product}
            meta={`${sku} · Qty 1`}
            end={
              scanned ? (
                <StatusBadge text="Scanned" ok />
              ) : (
                <button
                  type="button"
                  className="mini"
                  aria-label={`Scan ${product.toLowerCase()}`}
                  onClick={() => onAction(`scan${value}`, false)}
                >
                  Scan
                </button>
              )
            }
          />
        );
      })}
      <DemoFoot text={footerText} success={count === 2}>
        {count === 2 ? (
          <button type="button" className="do" onClick={() => onAction('slip', false)}>
            Create packing slip
          </button>
        ) : null}
      </DemoFoot>
    </>
  );
}

function ShippingDemo({ step, onAction }) {
  const [footerText, buttonLabel] = SHIPPING_MESSAGES[step];

  return (
    <>
      <DemoTop title="Booking SH-208" note="Sample incident" />
      {SHIPPING_STEPS.map(([name, result], index) => (
        <div key={name} className="row trace">
          <b>{name}</b>
          <strong>
            {index < step ? (
              <StatusBadge text={result} ok={index === 0} />
            ) : (
              <small>Unchecked</small>
            )}
          </strong>
        </div>
      ))}
      <DemoFoot text={footerText}>
        <button
          type="button"
          className="do"
          onClick={() => onAction(step === 3 ? 'reset' : 'next', false)}
        >
          {buttonLabel}
        </button>
      </DemoFoot>
    </>
  );
}

function InvoiceDemo({ step, onAction }) {
  const amount = step === 0 ? 'Missing' : '₹4,800';
  const footerText = getDemoFooterText('invoice', step);

  return (
    <>
      <DemoTop title="Invoice INV-319" note={`Sample · ${INVOICE_STATES[step]}`} />
      <DemoRow
        iconName="file"
        title="Freight charges"
        meta="Amount"
        end={step ? amount : <StatusBadge text={amount} />}
      />
      {step < 2 ? (
        <>
          <DemoRow
            iconName="box"
            title="Vendor"
            meta="Harbour Supplies"
            end={<StatusBadge text="Entered" ok />}
          />
          <DemoFoot text={footerText} success={Boolean(step)}>
            <button type="button" className="do" onClick={() => onAction('next', false)}>
              {step ? 'Submit invoice' : 'Add ₹4,800'}
            </button>
          </DemoFoot>
        </>
      ) : step === 2 ? (
        <>
          <DemoRow
            iconName="file"
            title="Approver review"
            meta="Harbour Supplies"
            end={<StatusBadge text="Pending" />}
          />
          <DemoFoot text={footerText}>
            <div className="decisions">
              <button
                type="button"
                className="mini"
                onClick={() => onAction('return', false)}
              >
                Return
              </button>
              <button type="button" className="do" onClick={() => onAction('next', false)}>
                Approve
              </button>
            </div>
          </DemoFoot>
        </>
      ) : (
        <>
          <DemoRow
            iconName="file"
            tone="done"
            title="Decision"
            meta="Harbour Supplies"
            end={<StatusBadge text={INVOICE_STATES[step]} ok={step === 3} />}
          />
          <DemoFoot text={footerText} success={step === 3}>
            <button type="button" className="do" onClick={() => onAction('reset', false)}>
              Start again
            </button>
          </DemoFoot>
        </>
      )}
    </>
  );
}

function Projects() {
  const [activeProject, setActiveProject] = useState('warehouse');
  const [steps, setSteps] = useState({ warehouse: 0, shipping: 0, invoice: 0 });
  const [announcement, setAnnouncement] = useState('');
  const [focusTarget, setFocusTarget] = useState(null);
  const bodyRefs = useRef({});
  const { trackEvent } = useAnalytics();

  useEffect(() => {
    if (!focusTarget) return;
    const container = bodyRefs.current[focusTarget.projectId];
    if (container) {
      const target =
        container.querySelector('button') || container.querySelector('.demofoot p');
      target?.focus?.({ preventScroll: true });
    }
    setFocusTarget(null);
  }, [focusTarget, steps]);

  const handleSelectProject = (project) => {
    setActiveProject(project.id);
    setAnnouncement(`Showing ${project.title}`);
    trackEvent('project_view', project.id);
  };

  const handleDemoAction = (projectId, action, fromResetBar) => {
    const nextStep = getNextDemoStep(projectId, steps[projectId], action);
    setSteps((prev) => ({ ...prev, [projectId]: nextStep }));
    const footerText = getDemoFooterText(projectId, nextStep);
    setAnnouncement(`${action === 'reset' ? 'Example reset. ' : ''}${footerText}`);
    trackEvent('project_view', projectId);
    if (!fromResetBar) {
      setFocusTarget({ projectId, action, nextStep });
    }
  };

  return (
    <section id="projects" className="band">
      <div className="wrap">
        <div className="sectionbar">
          <h2>Selected projects</h2>
          <div className="switch" role="group" aria-label="Choose a project">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                data-project={project.id}
                aria-pressed={activeProject === project.id ? 'true' : 'false'}
                aria-controls={project.id}
                onClick={() => handleSelectProject(project)}
              >
                <Icon name={project.tabIcon} />
                {project.tabLabel}
              </button>
            ))}
          </div>
        </div>

        {projects.map((project) => {
          const isVisible = activeProject === project.id;

          return (
            <article
              key={project.id}
              id={project.id}
              className="project"
              hidden={!isVisible}
            >
              <div className="story">
                <div className="eyebrow">{project.eyebrow}</div>
                <h3>{project.title}</h3>
                <p>{project.summary}</p>
                <div className="tags">
                  {project.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <details>
                  <summary>{project.detailsTitle}</summary>
                  <p>{project.detailsText}</p>
                  <p className="date">{project.date}</p>
                </details>
              </div>
              <div className="demo" data-demo={project.id}>
                <div className="demobar">
                  <Icon name={project.demoIcon} />
                  <strong>{project.demoTitle}</strong>
                  <button
                    type="button"
                    data-action="reset"
                    onClick={() => handleDemoAction(project.id, 'reset', true)}
                  >
                    <Icon name="reset" />
                    Reset
                  </button>
                </div>
                <div
                  className="demo-body"
                  ref={(el) => {
                    bodyRefs.current[project.id] = el;
                  }}
                >
                  {project.id === 'warehouse' ? (
                    <WarehouseDemo
                      step={steps.warehouse}
                      onAction={(action, fromBar) =>
                        handleDemoAction('warehouse', action, fromBar)
                      }
                    />
                  ) : null}
                  {project.id === 'shipping' ? (
                    <ShippingDemo
                      step={steps.shipping}
                      onAction={(action, fromBar) =>
                        handleDemoAction('shipping', action, fromBar)
                      }
                    />
                  ) : null}
                  {project.id === 'invoice' ? (
                    <InvoiceDemo
                      step={steps.invoice}
                      onAction={(action, fromBar) =>
                        handleDemoAction('invoice', action, fromBar)
                      }
                    />
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}

        <p className="note">
          These interactive examples use fictional data and run in your browser. They
          illustrate the workflows without exposing client systems.
        </p>
        <div id="announce" className="sr" aria-live="polite">
          {announcement}
        </div>
      </div>
    </section>
  );
}

export default Projects;
