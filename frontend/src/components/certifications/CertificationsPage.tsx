import { ExamTag } from "@/components/certifications/ExamTag";
import { splitExamCodes } from "./exam-codes";
import React from "react";
import Link from "next/link";
import { createLocalizedPath, type Locale } from "@/i18n/locales";
import { certificationUi, getCertificationGuides, type CertificationGuide } from "@/contents/certifications/data";
import styles from "./certifications.module.css";

function Sources({ guide, locale }: { guide: CertificationGuide; locale: Locale }) {
  const text = certificationUi[locale];
  const currentCode = guide.versions[guide.versions.length - 1].code;
  return <ul className={styles.sources}>
    <li><a href={guide.overviewUrl}>{text.official}</a></li>
    <li><a href={guide.guideUrl}>{text.exam} · {currentCode}</a></li>
    {guide.previousGuideUrl && <li><a href={guide.previousGuideUrl}>{text.old} · {guide.versions[0].code}{guide.previousGuideUrl.endsWith(".pdf") ? " · PDF" : ""}</a></li>}
    {guide.extraSourceUrl && <li><a href={guide.extraSourceUrl}>{text.source}</a></li>}
  </ul>;
}

export function CertificationsPage({ locale }: { locale: Locale }) {
  const text = certificationUi[locale];
  const guides = getCertificationGuides(locale);
  const who = { zh: "適合誰", ja: "対象となる方", en: "Who it is for" }[locale];
  const status = (guide: CertificationGuide) => text.status[guide.kind as keyof typeof text.status];
  const destinations = ["cloud-practitioner", "ai-practitioner", "group-2"];
  return <div className={styles.overview}>
    <nav className={styles.crumb} aria-label={text.road}>
      <Link href={createLocalizedPath(locale, "/")}>{text.home}</Link><span aria-hidden="true"> / </span>
      <Link href={createLocalizedPath(locale, "/roadmap")}>{text.road}</Link>
    </nav>
    <header className={styles.hero}>
      <p className={styles.eyebrow}>AWS CERTIFICATIONS</p>
      <h1>{text.title}</h1>
      <p className={styles.lead}>{text.intro}</p>
      <p className={styles.meta}>{text.checked}</p>
      <a href="#machine-learning-engineer-associate" className={styles.noticeLink}>{status(guides[7])} · MLA</a>
    </header>
    <section className={styles.section} aria-labelledby="starting-points">
      <h2 id="starting-points">{text.start}</h2>
      <div className={styles.starts}>{text.startTitles.map((title, index) =>
        <div className={styles.start} key={title}>
          <h3><a href={`#${destinations[index]}`}>{title}</a></h3><p>{text.startTexts[index]}</p>
          {index === 1 && <a href="#ai-business-strategist">AI Business Strategist →</a>}
        </div>)}
      </div>
    </section>
    <section className={styles.section} aria-labelledby="cert-index">
      <h2 id="cert-index">{text.index}</h2>
      <nav className={styles.index} aria-label={text.index}>{text.groups.map((group, index) =>
        <a key={group} href={`#group-${index}`}>{group}</a>)}
      </nav>
      {text.groups.map((group, index) => <section className={styles.group} key={group} aria-labelledby={`group-${index}`}>
        <h3 id={`group-${index}`}>{group}</h3>
        <div className={styles.tiles}>{guides.filter(guide => guide.group === index).map(guide =>
          <div className={guide.localHref ? `${styles.tile} ${styles.resourceTile}` : styles.tile} key={guide.id}>
            <h4><a href={`#${guide.id}`}>{guide.name}</a></h4>
            <p>{guide.focus}</p>
            <div className={styles.tags}>{splitExamCodes(guide.code).map((code) => <ExamTag key={code} code={code} />)}<span className={guide.kind === "standard" ? styles.tag : styles.notice}>{status(guide)}</span>
              {guide.localHref && <span className={styles.local}>{text.practice}</span>}</div>
            <a className={styles.guideLink} href={`#${guide.id}`}>{text.guide} →<span className="sr-only"> {guide.name}</span></a>
          </div>)}
        </div>
      </section>)}
    </section>
    <section className={styles.section} aria-labelledby="short-guides">
      <h2 id="short-guides">{text.guides}</h2>
      {guides.map(guide => <article className={guide.localHref ? styles.featured : styles.guide} key={guide.id} aria-labelledby={guide.id}>
        <p className={styles.eyebrow}>{text.groups[guide.group]}</p>
        <h3 id={guide.id}>{guide.name}</h3>
        <div className={styles.tags}>{splitExamCodes(guide.code).map((code) => <ExamTag key={code} code={code} />)}<span className={guide.kind === "standard" ? styles.tag : styles.notice}>{status(guide)}</span></div>
        <div className={styles.columns}>
          <div className={styles.block}><h4>{who}</h4><p>{guide.audience}</p><h4>{text.background}</h4><p>{guide.background}</p></div>
          <div className={styles.block}><h4>{text.scope}</h4>{guide.domains ? <ul>{guide.domains.map(domain => <li key={domain}>{domain}</li>)}</ul> : <p>{guide.scope}</p>}</div>
        </div>
        {guide.note && <p className={styles.note}>{guide.note}</p>}
        <Sources guide={guide} locale={locale} />
        <div className={styles.block}><h4>{text.resources}</h4>
          {guide.localHref ? <>
            {guide.id === "ai-practitioner" && <p>{text.aifResource}</p>}
            <Link className={styles.cta} href={guide.localHref}>{guide.id === "ai-practitioner" ? text.aifCta : `${text.practice} · ${guide.code}`} →</Link>
          </> : <p>{text.detailNone}</p>}
        </div>
        <div className={styles.footer}><p>{text.verify}</p><a href="#cert-index">{text.back} ↑</a></div>
      </article>)}
    </section>
    <section className={styles.explanation} aria-labelledby="exam-status"><h2 id="exam-status">{text.versions}</h2><p>{text.versionText}</p>
      <a href="https://aws.amazon.com/certification/">{text.catalog}</a>
    </section>
    <Link className={styles.cta} href={createLocalizedPath(locale, "/roadmap")}>{text.return} →</Link>
  </div>;
}
