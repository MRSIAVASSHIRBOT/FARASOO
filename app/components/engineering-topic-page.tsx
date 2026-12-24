import { Link } from "react-router";
import type { EngineeringTopic } from "../lib/engineering-topics";

export function EngineeringTopicPage({ topic }: { topic: EngineeringTopic }) {
  return <div className="page-wrap">
    <section className="page-hero">
      <span className="eyebrow">{topic.eyebrow}</span>
      <h1>{topic.titleStart}<br /><em>{topic.titleEmphasis}</em></h1>
      <p className="page-lead">{topic.lead}</p>
      {topic.statusNote && <p className="research-status">{topic.statusNote}</p>}
    </section>
    {topic.sections.map((section) => <section className="content-section topic-section" key={section.eyebrow}>
      <div className="section-topline"><div><span className="eyebrow">{section.eyebrow}</span><h2>{section.title}</h2></div></div>
      {section.lead && <p className="page-lead topic-lead">{section.lead}</p>}
      {section.steps && <div className="path-grid topic-step-grid">{section.steps.map((step) => <article className="path-card topic-step-card" key={step.number}>
        <span className="path-number">{step.number}</span><div><h3>{step.title}</h3><p>{step.description}</p></div>
      </article>)}</div>}
      {section.cards && <div className="path-grid topic-card-grid">{section.cards.map((card) => <article className="path-card topic-info-card" key={card.title}>
        {card.kicker && <span className="card-overline">{card.kicker}</span>}
        <div><h3>{card.title}</h3><p>{card.description}</p></div>
      </article>)}</div>}
      {section.table && <div className="topic-table-wrap" role="region" aria-label={section.title} tabIndex={0}><table className="topic-table">
        <thead><tr>{section.table.headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
        <tbody>{section.table.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
      </table></div>}
      {section.bullets && <ul className="topic-bullets">{section.bullets.map((item) => <li key={item}>{item}</li>)}</ul>}
      {section.code && <pre className="topic-code"><code>{section.code}</code></pre>}
      {section.exercise && <article className="about-statement topic-exercise">
        <span className="eyebrow">PRACTICE / APPLY THE METHOD</span><h3>{section.exercise.title}</h3><p>{section.exercise.description}</p>
        <ol>{section.exercise.questions.map((question) => <li key={question}>{question}</li>)}</ol>
        <p className="topic-exercise-outcome"><strong>خروجی مورد انتظار:</strong> {section.exercise.outcome}</p>
      </article>}
      {section.note && <p className="card-meta topic-note">{section.note}</p>}
    </section>)}
    <section className="content-section topic-references">
      <div className="section-topline"><div><span className="eyebrow">REFERENCES / FURTHER READING</span><h2>منابع برای ادامهٔ <em>بررسی</em></h2></div></div>
      <div className="path-grid topic-reference-grid">{topic.references.map((reference) => <a className="path-card" href={reference.href} target="_blank" rel="noopener noreferrer" key={reference.href}>
        <span className="card-overline">REFERENCE</span><h3>{reference.label}</h3><p>برای مطالعه و بررسی مستندات منبع اصلی.</p>
      </a>)}</div>
      <div className="closing-actions topic-navigation-links">
        <Link to="/knowledge" className="button button-outline">دانش‌نامه <ArrowIcon /></Link>
        <Link to="/research" className="button button-outline">دفتر پژوهش <ArrowIcon /></Link>
        <Link to="/projects" className="button button-primary">پروژه‌های اکوسیستم <ArrowIcon /></Link>
      </div>
    </section>
  </div>;
}
function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
