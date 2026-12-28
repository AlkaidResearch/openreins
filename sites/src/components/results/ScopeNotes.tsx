import type { LeaderboardLabels } from '../../lib/i18n';
import type { DisclosurePayload } from '../../lib/data';

export interface ScopeNotesProps {
  disclosures: DisclosurePayload[];
  labels: LeaderboardLabels;
}

export default function ScopeNotes({ disclosures }: ScopeNotesProps) {
  return (
    <div className="lb-subpanel lb-disclosures">
      <ol className="lb-disclosure-list">
        {disclosures.map((item) => (
          <li key={item.id} id={`disclosure-${item.slug}`} className="lb-disclosure">
            <p className="lb-disclosure-id mono">{item.id}</p>
            <div>
              <p className="lb-disclosure-title">{item.title}</p>
              <p className="lb-disclosure-text">{item.statement}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
