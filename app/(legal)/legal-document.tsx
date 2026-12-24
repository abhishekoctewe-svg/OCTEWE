import type { ReactNode } from "react";
import marketing from "../marketing.module.css";
import styles from "./legal.module.css";

export default function LegalDocument({
  title, intro, sections,
}: {
  title: string;
  intro: string;
  sections: { id: string; title: string; body: ReactNode }[];
}) {
  return (
    <>
      <div className={styles.intro}>
        <div className={marketing.shell}>
          <p className={marketing.eyebrow}>Octewe legal</p>
          <h1>{title}</h1>
          <p>{intro}</p>
          <p className={styles.status}>Pre-launch draft · Awaiting founder approval</p>
        </div>
      </div>
      <div className={`${marketing.shell} ${styles.document}`}>
        <nav className={styles.contents} aria-label="On this page">
          <p>On this page</p>
          <ul>{sections.map(({ id, title }) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}</ul>
        </nav>
        <article className={styles.prose} aria-label={title}>
          {sections.map(({ id, title, body }) => (
            <section id={id} key={id}>
              <h2>{title}</h2>
              {body}
            </section>
          ))}
        </article>
      </div>
    </>
  );
}
