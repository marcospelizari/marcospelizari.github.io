import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TOPIC_FILES } from '../../core/data/topics';
import { StudyContent } from '../../core/models/study-content.model';
import { StudyRecord } from '../../core/services/study-record.service';
import { drillKey } from '../../core/utils/drills';
import { NEW_PER_SESSION, ReviewPage } from './review-page';

/** One drill per file; the code names the file so the test can tell drills apart. */
function content(file: string): StudyContent {
  return {
    title: 'T',
    description: 'D',
    subsections: [{ id: `${file}-s`, subtitle: 'S', description: '', explanation: { text: 'x' } }],
    drills: [{ id: `${file}-d`, code: `// ${file}`, findings: [] }],
  };
}

describe('ReviewPage', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  });

  async function render() {
    const fixture = TestBed.createComponent(ReviewPage);
    TestBed.tick();
    TestBed.inject(HttpTestingController)
      .match((req) => req.url.startsWith('data/'))
      .forEach((req) => req.flush(content(req.request.url.slice('data/'.length))));
    await fixture.whenStable();
    return fixture;
  }

  async function finish(fixture: Awaited<ReturnType<typeof render>>) {
    const el: HTMLElement = fixture.nativeElement;
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent!.includes('Show answer'))!.click();
    await fixture.whenStable();
    Array.from(el.querySelectorAll('[aria-label="Rate your answer"] button')).find((b) => b.textContent!.includes('Hard'))!
      .dispatchEvent(new Event('click'));
    await fixture.whenStable();
  }

  it('puts due drills first, then a few new ones', async () => {
    const { topic, file } = TOPIC_FILES[3];
    TestBed.inject(StudyRecord).rate(drillKey(topic.slug, `${file}-d`), 'forgot', new Date(Date.now() - 2 * 24 * 60 * 60 * 1000));
    const fixture = await render();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain(`Due · 1 / ${NEW_PER_SESSION + 1}`);
    expect(el.textContent).toContain(topic.label);
    expect(el.textContent).toContain(`// ${file}`);
  });

  it('moves to the next drill after a rating and ends the session', async () => {
    const fixture = await render();
    const el: HTMLElement = fixture.nativeElement;
    for (let i = 1; i <= NEW_PER_SESSION; i++) {
      expect(el.textContent).toContain(`New · ${i} / ${NEW_PER_SESSION}`);
      await finish(fixture);
    }
    expect(el.textContent).toContain(`Session complete: ${NEW_PER_SESSION} drills done.`);
  });

  it('says so when nothing is due', async () => {
    const record = TestBed.inject(StudyRecord);
    for (const { topic, file } of TOPIC_FILES) record.rate(drillKey(topic.slug, `${file}-d`), 'easy');
    const fixture = await render();
    expect(fixture.nativeElement.textContent).toContain('Nothing to drill right now');
  });
});
