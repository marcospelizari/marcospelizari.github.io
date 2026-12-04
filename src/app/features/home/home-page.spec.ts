import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TOPIC_FILES } from '../../core/data/topics';
import { StudyContent } from '../../core/models/study-content.model';
import { StudyRecord } from '../../core/services/study-record.service';
import { drillKey } from '../../core/utils/drills';
import { HomePage } from './home-page';

/** Every file gets two drills and three sections (two with a Common mistake); ids are unique per file. */
function content(file: string): StudyContent {
  return {
    title: 'T',
    description: 'D',
    subsections: [
      { id: `${file}-a`, subtitle: 'A', description: '', explanation: { text: 'x', code: 'git init', interviewQuestion: 'Q?' }, mistake: { text: 'm', code: 'c' } },
      { id: `${file}-b`, subtitle: 'B', description: '', explanation: { text: 'y' }, mistake: { text: 'm', code: 'c' } },
      { id: `${file}-c`, subtitle: 'C', description: '', explanation: { text: 'z' } },
    ],
    drills: [
      { id: `${file}-a`, code: 'x', findings: [] },
      { id: `${file}-b`, code: 'y', findings: [] },
    ],
  };
}

describe('HomePage', () => {
  beforeEach(() => localStorage.clear());

  async function render() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(HomePage);
    TestBed.tick();
    const http = TestBed.inject(HttpTestingController);
    const requests = http.match((req) => req.url.startsWith('data/'));
    requests.forEach((req) => req.flush(content(req.request.url.slice('data/'.length))));
    await fixture.whenStable();
    return { fixture, requests };
  }

  function card(el: HTMLElement, title: string): string {
    const cards = Array.from(el.querySelectorAll('[aria-label="Progress summary"] > div'));
    return cards.find((c) => c.textContent!.includes(title))!.textContent!.replace(/\s+/g, ' ');
  }

  it('loads every topic file and shows real totals', async () => {
    const { fixture, requests } = await render();
    const files = TOPIC_FILES.length;
    expect(requests.length).toBe(files);

    const el: HTMLElement = fixture.nativeElement;
    expect(card(el, 'Due for review')).toContain('0 drills');
    expect(card(el, 'Known')).toContain(`0 / ${files * 2}`);
    expect(card(el, 'Study material')).toContain(`${files * 3} snippets`);
    expect(card(el, 'Study material')).toContain(`${files} interview questions`);
  });

  it('counts known, due and this week from the study record', async () => {
    const { fixture } = await render();
    const { topic, file } = TOPIC_FILES[0];
    const record = TestBed.inject(StudyRecord);
    const weekAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    for (let i = 0; i < 4; i++) record.rate(drillKey(topic.slug, `${file}-a`), 'easy', weekAgo); // box 5, due again
    record.rate(drillKey(topic.slug, `${file}-b`), 'hard');
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    expect(card(el, 'Known')).toContain('1 /');
    expect(card(el, 'Due for review')).toContain('1 drill');
    expect(card(el, 'This week')).toContain('1 drill');
  });

  it('leaves retired drills out of the total', async () => {
    const { fixture } = await render();
    const { topic, file } = TOPIC_FILES[0];
    TestBed.inject(StudyRecord).retire(drillKey(topic.slug, `${file}-a`));
    await fixture.whenStable();
    expect(card(fixture.nativeElement, 'Known')).toContain(`0 / ${TOPIC_FILES.length * 2 - 1}`);
  });
});
