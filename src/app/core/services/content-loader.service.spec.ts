import { Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { TOPIC_FILES } from '../data/topics';
import { StudyContent } from '../models/study-content.model';
import { ContentLoader } from './content-loader.service';

function content(id: string): StudyContent {
  return { title: 'T', description: 'D', subsections: [{ id, subtitle: 'S', description: '', explanation: { text: 'x' } }] };
}

describe('ContentLoader', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }),
  );

  it('loads one topic level from its file and follows the reference', () => {
    const ref = signal({ slug: 'fundamentos-java', level: 'essencial' });
    const resource = runInInjectionContext(TestBed.inject(Injector), () => TestBed.inject(ContentLoader).level(ref));
    const http = TestBed.inject(HttpTestingController);

    TestBed.tick();
    http.expectOne('data/essencial/fundamentos-java.json').flush(content('optional'));
    ref.set({ slug: 'fundamentos-java', level: 'avancado' });
    TestBed.tick();
    http.expectOne('data/avancado/fundamentos-java-avancado.json');
    http.verify();
    expect(resource).toBeTruthy();
  });

  it('makes no request for an unknown topic or level', () => {
    runInInjectionContext(TestBed.inject(Injector), () =>
      TestBed.inject(ContentLoader).level(() => ({ slug: 'fundamentos-java', level: 'nivel-x' })),
    );
    TestBed.tick();
    TestBed.inject(HttpTestingController).verify();
  });

  it('loads every topic level', async () => {
    const all = firstValueFrom(TestBed.inject(ContentLoader).all());
    const http = TestBed.inject(HttpTestingController);
    for (const entry of TOPIC_FILES) http.expectOne(`data/${entry.file}`).flush(content('optional'));

    const levels = await all;
    expect(levels.length).toBe(TOPIC_FILES.length);
    expect(levels[0].content.title).toBe('T');
  });

  it('loads only the levels of one topic when asked', async () => {
    const levels = firstValueFrom(TestBed.inject(ContentLoader).all('fundamentos-java'));
    const http = TestBed.inject(HttpTestingController);
    const requests = http.match((req) => req.url.startsWith('data/'));
    expect(requests.map((req) => req.request.url)).toEqual(
      TOPIC_FILES.filter((e) => e.topic.slug === 'fundamentos-java').map((e) => `data/${e.file}`),
    );
    requests.forEach((req) => req.flush(content('optional')));
    expect((await levels).length).toBe(3);
  });

  it('returns no levels for an unknown topic', async () => {
    expect(await firstValueFrom(TestBed.inject(ContentLoader).all('nope'))).toEqual([]);
  });
});
