export function parseBugReports(content, parsedProp = null) {
  if (Array.isArray(parsedProp)) return parsedProp;
  if (typeof content !== 'string') return null;
  const trimmed = content.trim();
  if (!trimmed.startsWith('[')) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return null;
  }
  return null;
}

function severityClass(severity) {
  const s = (severity || '').toUpperCase();
  if (s === 'CRITICAL' || s === 'HIGH') return 'sev-high';
  if (s === 'MEDIUM') return 'sev-medium';
  return 'sev-low';
}

export default function BugReportList({ reports }) {
  if (!Array.isArray(reports)) return null;

  if (reports.length === 0) {
    return (
      <div className="bug-empty-card">
        No security vulnerabilities, bugs, or intent mismatches were reported for this review.
      </div>
    );
  }

  return (
    <div className="bug-report-list">
      {reports.map((report, idx) => {
        const lineRange =
          report.line_start != null
            ? report.line_end && report.line_end !== report.line_start
              ? `:${report.line_start}-${report.line_end}`
              : `:${report.line_start}`
            : '';

        return (
          <article key={`${report.title || 'finding'}-${idx}`} className="bug-report-card">
            <div className="bug-report-top">
              <div className="bug-badges">
                <span className={`bug-badge ${severityClass(report.severity)}`}>
                  {report.severity || 'INFO'}
                </span>
                {report.category && <span className="bug-badge neutral">{report.category}</span>}
                {report.confidence && (
                  <span className="bug-badge neutral">Confidence: {report.confidence}</span>
                )}
                {report.cwe_id && <span className="bug-badge neutral">{report.cwe_id}</span>}
              </div>
              {report.file_path && (
                <code className="bug-location">
                  {report.file_path}
                  {lineRange}
                </code>
              )}
            </div>

            <h3 className="bug-title">{report.title}</h3>

            {report.evidence && (
              <div className="bug-section">
                <span className="bug-label">Evidence</span>
                <p>{report.evidence}</p>
              </div>
            )}

            {report.impact && (
              <div className="bug-section">
                <span className="bug-label">Impact</span>
                <p>{report.impact}</p>
              </div>
            )}

            {report.code_snippet && (
              <pre className="md-code-pre bug-snippet">{report.code_snippet}</pre>
            )}

            {report.recommended_fix && (
              <div className="bug-section">
                <span className="bug-label">Recommended Fix</span>
                <p>{report.recommended_fix}</p>
              </div>
            )}

            {Array.isArray(report.assumptions) && report.assumptions.length > 0 && (
              <div className="bug-section">
                <span className="bug-label">Assumptions</span>
                <ul>
                  {report.assumptions.map((a, aIdx) => (
                    <li key={aIdx}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
