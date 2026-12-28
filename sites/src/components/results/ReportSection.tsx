import type { ReactNode } from 'react';

export interface ReportSectionProps {
  id: string;
  num: string;
  title: string;
  lead: string;
  children: ReactNode;
}

export default function ReportSection({ id, num, title, lead, children }: ReportSectionProps) {
  const headingId = `${id}-title`;
  return (
    <section id={id} className="lb-section" aria-labelledby={headingId}>
      <header className="lb-section-head">
        <p className="lb-section-num mono" aria-hidden="true">
          {num}
        </p>
        <div className="lb-section-heading">
          <h2 id={headingId} className="lb-section-title">
            {title}
          </h2>
          <p className="lb-lead">{lead}</p>
        </div>
      </header>
      {children}
    </section>
  );
}
