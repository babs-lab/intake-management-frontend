export function IntakeOverview() {
  return (
    <section className="panel overview-panel" aria-labelledby="overview-title">
      <p className="panel-eyebrow">About this portal</p>
      <h2 id="overview-title" className="overview-title">
        A clear path from idea to decision
      </h2>
      <p className="overview-lead">
        The Intake Management Portal is where teams submit work requests and follow
        them through review. It gives requesters, PMO, and approvers one place to
        record the need, evaluate it, and keep track of the outcome.
      </p>

      <div className="overview-section">
        <h3 className="overview-heading">How it works</h3>
        <ol className="feature-list">
          <li className="feature-item">
            <span className="feature-marker" aria-hidden="true">
              1
            </span>
            <div className="feature-text">
              <strong>Submit a request</strong>
              <span>
                Describe the business problem, proposed solution, expected value,
                stakeholders, timing, budget, and any regulatory need.
              </span>
            </div>
          </li>
          <li className="feature-item">
            <span className="feature-marker" aria-hidden="true">
              2
            </span>
            <div className="feature-text">
              <strong>PMO review and scoring</strong>
              <span>
                The PMO team enriches the request with requirements, objectives, and
                resource forecasts, then scores it for prioritization.
              </span>
            </div>
          </li>
          <li className="feature-item">
            <span className="feature-marker" aria-hidden="true">
              3
            </span>
            <div className="feature-text">
              <strong>Decision and follow-up</strong>
              <span>
                Approvers record a decision. Status history and service-level tracking
                keep the process visible, including when rework is requested.
              </span>
            </div>
          </li>
        </ol>
      </div>

      <div className="overview-section">
        <h3 className="overview-heading">Who uses it</h3>
        <div className="audience-box">
          <p>
            <span className="audience-label">Requesters</span> submit and follow
            their requests.
          </p>
          <p>
            <span className="audience-label">PMO and approvers</span> review
            details, score priorities, and make decisions with a shared record.
          </p>
        </div>
      </div>
    </section>
  );
}
