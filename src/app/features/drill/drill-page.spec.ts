import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { StudyContent } from '../../core/models/study-content.model';
import { DrillPage } from './drill-page';

function content(file: string): StudyContent {
  return {
    title: 'T',
    description: 'D',
    subsections: [{ id: `${file}-s`.replace(/[^a-z0-9]+/g, '-'), subtitle: 'S', description: '', explanation: { text: 'x' } }],
    drills: [{ id: file.replace(/[^a-z0-9]+/g, '-'), code: `// drill of ${file}`, findings: [] }],
  };
}

describe('DrillPage', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  });

  async function render(slug: string, level: string) {
    const fixture = TestBed.createComponent(DrillPage);
    fixture.componentRef.setInput('slug', slug);
    fixture.componentRef.setInput('level', level);
    TestBed.tick();
    const http = TestBed.inject(HttpTestingController);
    const requests = http.match((req) => req.url.startsWith('data/'));
    requests.forEach((req) => req.flush(content(req.request.url.slice('data/'.length))));
    await fixture.whenStable();
    return { fixture, requests };
  }

  it('loads the whole topic and shows only the drills of the level', async () => {
    const { fixture, requests } = await render('fundamentos-java', 'intermediario');
    expect(requests.length).toBe(3);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('New · 1 / 1');
    expect(el.textContent).toContain('drill of intermediario/fundamentos-java-intermediario.json');
    expect(el.querySelector('a[href="/fundamentos-java/intermediario"]')).not.toBeNull();
  });

  it('shows not found for an unknown topic', async () => {
    const { fixture } = await render('nope', 'essencial');
    expect(fixture.nativeElement.textContent).toContain('Topic not found');
  });
});
