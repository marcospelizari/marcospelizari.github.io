import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RichText } from '../topic/rich-text/rich-text';
import { BOX_DAYS, RATINGS, Rating, StudyRecord, schedule } from '../../core/services/study-record.service';
import { DrillItem } from '../../core/utils/drills';
import { detectLanguage } from '../../core/utils/content.utils';
import { highlight } from '../../core/utils/highlight';
import { MAX_FINDINGS_PER_DRILL } from '../../core/utils/content.validation';

const RATING_STYLE: Record<Rating, { label: string; class: string }> = {
  forgot: { label: 'Forgot', class: 'text-error' },
  hard: { label: 'Hard', class: 'text-tertiary' },
  easy: { label: 'Easy', class: 'text-secondary' },
};

/** How a code line ends up after the reveal. */
type LineResult = 'found' | 'missed' | 'false-alarm' | 'plain';

const LINE_STYLE: Record<LineResult, string> = {
  found: 'bg-secondary/20',
  missed: 'bg-error/20',
  'false-alarm': 'bg-white/10',
  plain: '',
};

/**
 * One Drill: unlabeled code, the learner marks the lines they suspect, then reveals the Findings
 * and rates how well they did. Emits `done` after a rating or after retiring the drill.
 */
@Component({
  selector: 'app-drill-card',
  imports: [RichText, RouterLink],
  template: `
    <article class="p-space-lg rounded-xl bg-surface-container-low flex flex-col gap-space-md shadow-md">
      <div class="flex flex-wrap items-baseline justify-between gap-space-sm">
        <h2 class="text-headline-sm sm:text-headline-md text-on-surface">What is wrong with this code?</h2>
        @if (!revealed()) {
          <span class="text-label-ui text-outline" aria-live="polite">
            @if (marked().size) {
              {{ marked().size }} of {{ maxMarks }} lines marked{{ full() ? ': unmark one to pick another' : '' }}
            } @else {
              Click the lines you suspect (up to {{ maxMarks }}, optional), then show the answer.
            }
          </span>
        } @else {
          <span role="status" class="text-label-ui text-on-surface-variant">{{ score() }}</span>
        }
      </div>

      <div class="rounded-xl bg-code-bg overflow-x-auto shadow-md">
        <div class="py-space-md font-mono text-code-block text-[#dfe2f1] min-w-max" role="group" aria-label="Code lines">
          @for (line of lines(); track line.number) {
            <button
              type="button"
              [disabled]="revealed() || (full() && !marked().has(line.number))"
              [attr.aria-pressed]="marked().has(line.number)"
              (click)="toggle(line.number)"
              class="flex w-full items-stretch text-left enabled:hover:bg-white/5 enabled:cursor-pointer disabled:cursor-default"
              [class]="revealed() ? lineStyle[line.result] : marked().has(line.number) ? 'bg-primary/25' : ''"
            >
              <span class="w-6 shrink-0 flex items-center justify-center text-[11px] font-bold" aria-hidden="true">
                @if (revealed() && line.finding) {
                  <span class="w-4 h-4 rounded-full flex items-center justify-center text-[#0b0f17]"
                        [class]="line.result === 'found' ? 'bg-secondary' : 'bg-error'">{{ line.finding }}</span>
                } @else if (marked().has(line.number)) {
                  <span class="w-2 h-2 rounded-full" [class]="revealed() ? 'bg-[#869397]' : 'bg-primary'"></span>
                }
              </span>
              <span class="w-8 shrink-0 pr-space-sm text-right select-none text-[#869397]">{{ line.number }}</span>
              <code class="whitespace-pre pr-space-lg" [innerHTML]="line.html"></code>
            </button>
          }
        </div>
      </div>

      @if (!revealed()) {
        <button
          type="button"
          (click)="revealed.set(true)"
          class="self-start h-9 px-space-md rounded-xl bg-primary text-on-primary text-headline-sm inline-flex items-center gap-space-xs"
        >
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">visibility</span>
          Show answer
        </button>
      } @else {
        @if (drill().findings.length) {
          <ol class="flex flex-col gap-space-md" aria-label="Findings">
            @for (finding of findings(); track $index) {
              <li class="flex gap-space-md">
                <span class="w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-label-ui font-bold text-[#0b0f17]"
                      [class]="finding.found ? 'bg-secondary' : 'bg-error'">{{ $index + 1 }}</span>
                <div class="flex flex-col gap-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-x-space-sm gap-y-1 text-label-ui">
                    <span class="font-mono text-outline">{{ finding.where }}</span>
                    <span [class]="finding.found ? 'text-secondary' : 'text-error'">{{ finding.found ? 'Found' : 'Missed' }}</span>
                    @if (finding.section; as s) {
                      <a [routerLink]="s.link" [queryParams]="s.query" class="text-primary hover:underline">{{ s.label }}</a>
                    }
                  </div>
                  <app-rich-text [text]="finding.answer" paragraphClass="text-body-md text-on-surface-variant" />
                </div>
              </li>
            }
          </ol>
        } @else {
          <p class="text-body-md text-secondary">Nothing is wrong: this code is correct.</p>
        }
        @if (drill().note; as note) {
          <app-rich-text [text]="note" paragraphClass="text-body-md text-on-surface-variant" />
        }

        <div class="flex flex-wrap items-center gap-space-sm pt-space-md border-t border-surface-container-highest">
          <span class="text-label-ui text-outline">How well did you do?</span>
          <div role="group" aria-label="Rate your answer" class="flex flex-wrap gap-space-xs">
            @for (option of options(); track option.rating) {
              <button
                type="button"
                (click)="rate(option.rating)"
                class="h-9 px-space-md rounded-xl bg-surface-container-high hover:bg-surface-bright inline-flex items-center gap-space-xs text-headline-sm transition-colors"
                [class]="option.class"
              >
                {{ option.label }}
                <span class="font-mono text-label-kbd text-outline">{{ option.days }} d</span>
              </button>
            }
          </div>
          <button
            type="button"
            (click)="retire()"
            title="You know this exact code by heart, so it no longer tests you. It will not be shown again."
            class="ml-auto h-9 px-space-sm rounded-xl text-label-ui text-outline hover:text-on-surface hover:bg-surface-container-high inline-flex items-center gap-1"
          >
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">visibility_off</span>
            I remember this one
          </button>
        </div>
      }
    </article>
  `,
})
export class DrillCard {
  readonly drill = input.required<DrillItem>();
  readonly done = output<Rating | 'retired'>();

  private readonly record = inject(StudyRecord);
  protected readonly lineStyle = LINE_STYLE;

  /** Reset whenever the card shows another drill. */
  protected readonly revealed = linkedSignal(() => (this.drill(), false));
  protected readonly marked = linkedSignal(() => (this.drill(), new Set<number>()));

  protected readonly maxMarks = MAX_FINDINGS_PER_DRILL;
  protected readonly full = computed(() => this.marked().size >= this.maxMarks);

  /** Finding number (1-based) of each line that has one. */
  private readonly findingOfLine = computed(() => {
    const map = new Map<number, number>();
    this.drill().findings.forEach((f, i) => f.lines.forEach((line) => map.has(line) || map.set(line, i + 1)));
    return map;
  });

  /** Lines are highlighted one by one so each can be a button; drills avoid multi-line comments. */
  protected readonly lines = computed(() => {
    const language = detectLanguage(this.drill().code);
    const marked = this.marked();
    return this.drill().code.split('\n').map((text, i) => {
      const number = i + 1;
      const finding = this.findingOfLine().get(number);
      const found = finding !== undefined && this.drill().findings[finding - 1].lines.some((l) => marked.has(l));
      const result: LineResult =
        finding !== undefined ? (found ? 'found' : 'missed') : marked.has(number) ? 'false-alarm' : 'plain';
      return { number, html: highlight(text, language) || ' ', finding, result };
    });
  });

  protected readonly findings = computed(() =>
    this.drill().findings.map((f) => ({
      ...f,
      found: f.lines.some((line) => this.marked().has(line)),
      where: `${f.lines.length > 1 ? 'Lines' : 'Line'} ${f.lines.join(', ')}`,
    })),
  );

  protected readonly score = computed(() => {
    const found = this.findings().filter((f) => f.found).length;
    const falseAlarms = this.lines().filter((l) => l.result === 'false-alarm').length;
    const alarms = falseAlarms ? ` · ${falseAlarms} false ${falseAlarms === 1 ? 'alarm' : 'alarms'}` : '';
    return this.drill().findings.length
      ? `Marked ${found} of ${this.drill().findings.length}${alarms}`
      : `No problems here${alarms}`;
  });

  /** Each button shows how long the drill would wait if chosen. */
  protected readonly options = computed(() => {
    const item = this.record.item(this.drill().key);
    const now = new Date();
    return RATINGS.map((rating) => ({ rating, ...RATING_STYLE[rating], days: BOX_DAYS[schedule(item, rating, now).box - 1] }));
  });

  protected toggle(line: number): void {
    this.marked.update((marked) => {
      const next = new Set(marked);
      if (!next.delete(line)) next.add(line);
      return next;
    });
  }

  protected rate(rating: Rating): void {
    this.record.rate(this.drill().key, rating);
    this.done.emit(rating);
  }

  protected retire(): void {
    this.record.retire(this.drill().key);
    this.done.emit('retired');
  }
}
