import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StudyRecord } from '../../core/services/study-record.service';
import { DrillItem } from '../../core/utils/drills';
import { DrillCard } from './drill-card';
import { MAX_FINDINGS_PER_DRILL } from '../../core/utils/content.validation';

const drill: DrillItem = {
  key: 'fundamentos-java/drills/d1',
  slug: 'fundamentos-java',
  level: 'essencial',
  label: 'Java Fundamentals · Essentials',
  code: 'Long a = 1000L;\nLong b = 1000L;\nreturn a == b;\nString s = null;\nreturn s.length();',
  findings: [
    { lines: [3], answer: 'Compares references.', section: { label: 'Primitive Types and Wrappers', link: ['/', 'fundamentos-java', 'essencial'], query: { section: 'primitive-types-and-wrappers' } } },
    { lines: [4, 5], answer: 'Throws on null.' },
  ],
};

/** More lines than may be marked; one finding, so the limit is not the finding count. */
const longDrill: DrillItem = { ...drill, code: Array.from({ length: 10 }, (_, i) => `int x${i} = ${i};`).join('\n'), findings: [{ lines: [2], answer: 'x' }] };

describe('DrillCard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  async function render(item = drill) {
    const fixture = TestBed.createComponent(DrillCard);
    fixture.componentRef.setInput('drill', item);
    const done: string[] = [];
    fixture.componentInstance.done.subscribe((r) => done.push(r));
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const line = (n: number) => el.querySelectorAll<HTMLButtonElement>('[aria-label="Code lines"] button')[n - 1];
    const button = (text: string) => Array.from(el.querySelectorAll('button')).find((b) => b.textContent!.includes(text))!;
    return { fixture, el, line, button, done };
  }

  it('hides the findings until the answer is shown', async () => {
    const { el } = await render();
    expect(el.textContent).not.toContain('Compares references.');
    expect(el.querySelectorAll('[aria-label="Code lines"] button').length).toBe(5);
  });

  it('lets the learner mark at most the same number of lines in every drill', async () => {
    const { fixture, el, line } = await render(longDrill);
    for (let n = 1; n <= MAX_FINDINGS_PER_DRILL; n++) line(n).click();
    await fixture.whenStable();
    expect(el.textContent).toContain(`${MAX_FINDINGS_PER_DRILL} of ${MAX_FINDINGS_PER_DRILL} lines marked`);
    expect(line(MAX_FINDINGS_PER_DRILL + 1).disabled).toBe(true);
    expect(line(1).disabled).toBe(false);

    line(1).click();
    await fixture.whenStable();
    expect(line(MAX_FINDINGS_PER_DRILL + 1).disabled).toBe(false);
  });

  it('scores marked lines against the findings after the reveal', async () => {
    const { fixture, el, line, button } = await render();
    line(3).click();
    line(1).click();
    await fixture.whenStable();
    expect(line(3).getAttribute('aria-pressed')).toBe('true');

    button('Show answer').click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Marked 1 of 2 · 1 false alarm');
    const findings = el.querySelectorAll('[aria-label="Findings"] li');
    expect(findings[0].textContent).toContain('Found');
    expect(findings[0].textContent).toContain('Primitive Types and Wrappers');
    expect(findings[1].textContent).toContain('Lines 4, 5');
    expect(findings[1].textContent).toContain('Missed');
    expect(line(3).disabled).toBe(true);
  });

  it('records the rating and reports it', async () => {
    const { fixture, el, button, done } = await render();
    button('Show answer').click();
    await fixture.whenStable();
    Array.from(el.querySelectorAll('[aria-label="Rate your answer"] button')).find((b) => b.textContent!.includes('Easy'))!
      .dispatchEvent(new Event('click'));
    expect(done).toEqual(['easy']);
    expect(TestBed.inject(StudyRecord).item(drill.key)?.box).toBe(2);
  });

  it('retires the drill with "I remember this one"', async () => {
    const { fixture, button, done } = await render();
    button('Show answer').click();
    await fixture.whenStable();
    button('I remember this one').click();
    expect(done).toEqual(['retired']);
    expect(TestBed.inject(StudyRecord).status(drill.key)).toBe('retired');
  });

  it('says a control has nothing wrong', async () => {
    const { fixture, el, button } = await render();
    fixture.componentRef.setInput('drill', { ...drill, key: 'c', findings: [], note: 'Clean code.' });
    await fixture.whenStable();
    button('Show answer').click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Nothing is wrong: this code is correct.');
    expect(el.textContent).toContain('Clean code.');
  });
});
