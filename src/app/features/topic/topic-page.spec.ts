import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { StudyRecord } from '../../core/services/study-record.service';
import { SearchService } from '../../core/services/search.service';
import { StudyContent } from '../../core/models/study-content.model';
import { TopicPage } from './topic-page';

const content: StudyContent = {
  title: 'Controle de Versão (Git)',
  description: 'The basics.',
  version: 'Git 2.43',
  resumo: ['Git é um diário do código.'],
  subsections: [
    {
      id: 'what-is-git',
      subtitle: 'O que é Git?',
      description: 'Definição.',
      category: 'conceitos',
      explanation: {
        text: "Use 'git rm --cached <arquivo>' para parar de rastrear.",
        code: 'git init',
        interviewQuestion: 'Por que o Git é essencial?',
        references: ['https://git-scm.com/doc'],
      },
    },
    {
      id: 'branch-and-merge',
      subtitle: 'Branch e Merge',
      description: 'Trabalho paralelo.',
      category: 'pratica',
      explanation: { text: 'Resolva conflitos.\n\nDepois rode `git add`.' },
      mistake: { text: 'Commitar os marcadores de conflito.', code: 'git commit -am "<<<<<<< HEAD"' },
    },
  ],
};

function render(slug: string, level: string) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(TopicPage);
  fixture.componentRef.setInput('slug', slug);
  fixture.componentRef.setInput('level', level);
  TestBed.tick(); // starts the request; whenStable() would wait for it

  return { fixture, http: TestBed.inject(HttpTestingController) };
}

describe('TopicPage', () => {
  beforeEach(() => localStorage.clear());

  it('loads the topic JSON and renders its content as text', async () => {
    const { fixture, http } = render('controle-versao', 'essencial');
    http.expectOne('data/essencial/controle-versao.json').flush(content);
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent).toContain('Controle de Versão (Git)');
    expect(el.textContent).toContain('Git 2.43');
    const resumo = el.querySelector('details#resumo') as HTMLDetailsElement;
    expect(resumo.open).toBe(false);
    expect(resumo.textContent).toContain('Git é um diário do código.');
    expect(el.textContent).toContain('Por que o Git é essencial?');
    expect(el.textContent).toContain('<arquivo>');
    expect(el.querySelector('a[href="https://git-scm.com/doc"]')).not.toBeNull();
    expect(el.querySelectorAll('section[id^="secao-"]').length).toBe(2);
    http.verify();
  });

  it('renders paragraphs, inline code and the Common mistake card', async () => {
    const { fixture, http } = render('controle-versao', 'essencial');
    http.expectOne('data/essencial/controle-versao.json').flush(content);
    await fixture.whenStable();

    const section: HTMLElement = fixture.nativeElement.querySelector('#secao-2');
    expect(section.querySelectorAll('app-rich-text')[0].querySelectorAll('p').length).toBe(2);
    expect(section.querySelector('code')?.textContent).toBe('git add');
    const titles = Array.from(section.querySelectorAll('article h3')).map((h) => h.textContent!.trim());
    expect(titles).toEqual(['Common mistake']);
  });

  it('filters sections with the search query', async () => {
    const { fixture, http } = render('controle-versao', 'essencial');
    http.expectOne('data/essencial/controle-versao.json').flush(content);
    TestBed.inject(SearchService).query.set('conflitos');
    await fixture.whenStable();

    const sections = fixture.nativeElement.querySelectorAll('section[id^="secao-"]');
    expect(sections.length).toBe(1);
    expect(sections[0].id).toBe('secao-2');
  });

  it('scrolls to the section named in the section query param, clearing the search', async () => {
    const { fixture, http } = render('controle-versao', 'essencial');
    fixture.componentRef.setInput('section', 'branch-and-merge');
    TestBed.inject(SearchService).query.set('nada');
    const scroll = vi.fn();
    const original = Element.prototype.scrollIntoView; // jsdom has none
    Element.prototype.scrollIntoView = scroll;
    onTestFinished(() => void (Element.prototype.scrollIntoView = original));
    http.expectOne('data/essencial/controle-versao.json').flush(content);
    await fixture.whenStable();

    expect(TestBed.inject(SearchService).query()).toBe('');
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(fixture.nativeElement.querySelector('#secao-2'));
  });

  it('shows not found for an unknown topic', async () => {
    const { fixture, http } = render('nao-existe', 'essencial');
    expect(fixture.nativeElement.textContent).toContain('Topic not found');
    http.verify();
  });

  describe('filter pills', () => {
    function pill(el: HTMLElement, label: string): HTMLButtonElement {
      const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('[aria-label="Filter sections by type"] button'));
      return buttons.find((b) => b.textContent!.includes(label))!;
    }

    async function loaded() {
      const result = render('controle-versao', 'essencial');
      result.http.expectOne('data/essencial/controle-versao.json').flush(content);
      await result.fixture.whenStable();
      return result;
    }

    it('shows counts and disables categories the topic does not use', async () => {
      const { fixture } = await loaded();
      const el: HTMLElement = fixture.nativeElement;
      expect(pill(el, 'All').textContent).toContain('2');
      expect(pill(el, 'All').getAttribute('aria-pressed')).toBe('true');
      expect(pill(el, 'Concepts').textContent).toContain('1');
      expect(pill(el, 'Tools').disabled).toBe(true);
    });

    it('shows only the sections of the selected category and hides the resumo', async () => {
      const { fixture } = await loaded();
      const el: HTMLElement = fixture.nativeElement;
      pill(el, 'Practice').click();
      await fixture.whenStable();

      const sections = el.querySelectorAll('section[id^="secao-"]');
      expect(sections.length).toBe(1);
      expect(sections[0].id).toBe('secao-2');
      expect(el.querySelector('details#resumo')).toBeNull();
      expect(pill(el, 'Practice').getAttribute('aria-pressed')).toBe('true');
    });

    it('combines with the search and can clear both', async () => {
      const { fixture } = await loaded();
      const el: HTMLElement = fixture.nativeElement;
      pill(el, 'Concepts').click();
      TestBed.inject(SearchService).query.set('conflitos'); // only matches a "pratica" section
      await fixture.whenStable();
      expect(el.querySelectorAll('section[id^="secao-"]').length).toBe(0);

      Array.from(el.querySelectorAll('button')).find((b) => b.textContent!.includes('Clear filters'))!.click();
      await fixture.whenStable();
      expect(el.querySelectorAll('section[id^="secao-"]').length).toBe(2);
      expect(TestBed.inject(SearchService).query()).toBe('');
    });

    it('resets to "All" when the level changes', async () => {
      const { fixture, http } = await loaded();
      pill(fixture.nativeElement, 'Practice').click();
      await fixture.whenStable();

      fixture.componentRef.setInput('level', 'avancado');
      TestBed.tick();
      http.expectOne('data/avancado/controle-versao-avancado.json').flush(content);
      await fixture.whenStable();
      expect(pill(fixture.nativeElement, 'All').getAttribute('aria-pressed')).toBe('true');
      expect(fixture.nativeElement.querySelectorAll('section[id^="secao-"]').length).toBe(2);
    });
  });

  it('shows the Common mistake card in full, with no review status', async () => {
    const { fixture, http } = render('controle-versao', 'essencial');
    http.expectOne('data/essencial/controle-versao.json').flush(content);
    await fixture.whenStable();

    const section: HTMLElement = fixture.nativeElement.querySelector('#secao-2');
    expect(section.textContent).toContain('Commitar os marcadores de conflito.');
    expect(section.textContent).not.toContain('Show answer');
  });

  it('links to the drills of the level, counting due and retired ones', async () => {
    const { fixture, http } = render('controle-versao', 'essencial');
    const record = TestBed.inject(StudyRecord);
    record.rate('controle-versao/drills/d1', 'forgot', new Date(Date.now() - 2 * 24 * 60 * 60 * 1000));
    record.retire('controle-versao/drills/d3');
    const drill = (id: string) => ({ id, code: 'git push --force', findings: [] });
    http.expectOne('data/essencial/controle-versao.json').flush({ ...content, drills: [drill('d1'), drill('d2'), drill('d3')] });
    await fixture.whenStable();

    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a[href="/controle-versao/essencial/drill"]');
    expect(link.textContent).toContain('Drill: 2 available');
    expect(link.textContent).toContain('1 due');
  });

  it('has no drill link when the level has no drills', async () => {
    const { fixture, http } = render('controle-versao', 'essencial');
    http.expectOne('data/essencial/controle-versao.json').flush(content);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('a[href$="/drill"]')).toBeNull();
  });
});
