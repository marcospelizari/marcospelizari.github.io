import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CHECKLIST } from '../../core/data/checklist';
import { TOPIC_FILES } from '../../core/data/topics';
import { StudyContent } from '../../core/models/study-content.model';
import { ChecklistPage } from './checklist-page';

describe('ChecklistPage', () => {
  it('shows every step in order, with links that scroll to the section', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ChecklistPage);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    const titles = Array.from(el.querySelectorAll('ol[aria-label="Checklist"] > li h2')).map((h) => h.textContent!.replace(/\s+/g, ' ').trim());
    expect(titles).toEqual(CHECKLIST.map((step, i) => expect.stringContaining(`${String(i + 1).padStart(2, '0')}`)));
    expect(titles[0]).toContain('Equality');
    expect(el.querySelector('a[href="/fundamentos-java/essencial?section=optional"]')?.textContent).toBe('Optional');
  });
});

describe('CHECKLIST links', () => {
  const links = CHECKLIST.flatMap((step) => step.links.map((link) => [`${link.slug}/${link.level}#${link.section}`, link] as const));

  it.each(links)('%s is a Section, labelled with its subtitle', (_, link) => {
    const entry = TOPIC_FILES.find((e) => e.topic.slug === link.slug && e.level === link.level);
    expect(entry).toBeDefined();
    const content: StudyContent = JSON.parse(readFileSync(join('public/data', entry!.file), 'utf8'));
    expect(content.subsections.find((s) => s.id === link.section)?.subtitle).toBe(link.label);
  });
});
