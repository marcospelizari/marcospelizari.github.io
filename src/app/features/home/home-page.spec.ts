import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TOPIC_FILES } from '../../core/data/topics';
import { StudyContent } from '../../core/models/study-content.model';
import { ProgressService } from '../../core/services/progress.service';
import { sectionKey } from '../../core/utils/content.utils';
import { HomePage } from './home-page';

/** Every file gets two sections: one with code + question, one without; ids are unique per file. */
function content(file: string): StudyContent {
  return {
    title: 'T',
    description: 'D',
    subsections: [
      { id: `${file}-a`, subtitle: 'A', description: '', explanation: { text: 'x', code: 'git init', interviewQuestion: 'Q?' } },
      { id: `${file}-b`, subtitle: 'B', description: '', explanation: { text: 'y' } },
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
    expect(card(el, 'Modules completed')).toContain(`0 / ${files}`);
    expect(card(el, 'Sections studied')).toContain(`0 / ${files * 2}`);
    expect(card(el, 'Study material')).toContain(`${files} snippets`);
    expect(card(el, 'Study material')).toContain(`${files} interview questions`);
  });

  it('updates progress when sections are marked as studied', async () => {
    const { fixture } = await render();
    const { topic, file } = TOPIC_FILES[0];
    const progress = TestBed.inject(ProgressService);
    progress.toggle(sectionKey(topic.slug, `${file}-a`));
    progress.toggle(sectionKey(topic.slug, `${file}-b`));
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    expect(card(el, 'Modules completed')).toContain(`1 / ${TOPIC_FILES.length}`);
    expect(card(el, 'Sections studied')).toContain('2 /');
    expect(card(el, 'This week')).toContain('2 sections');
  });
});
