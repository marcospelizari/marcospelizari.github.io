import { Component, computed, inject, input, linkedSignal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StudyRecord } from '../../core/services/study-record.service';
import { DrillItem, planSession } from '../../core/utils/drills';
import { DrillCard } from './drill-card';

/** Runs the due and new drills of the given list one at a time. */
@Component({
  selector: 'app-drill-session',
  imports: [DrillCard, RouterLink],
  template: `
    @if (current(); as drill) {
      <div class="flex flex-wrap items-center justify-between gap-space-sm text-label-ui text-outline">
        <span class="text-on-surface-variant">{{ drill.label }}</span>
        <span class="font-mono">{{ drill.kind }} · {{ position() + 1 }} / {{ queue().length }}</span>
      </div>
      <app-drill-card [drill]="drill" (done)="next()" />
    } @else {
      <div class="p-space-lg rounded-xl bg-surface-container-low flex flex-col sm:flex-row sm:items-center gap-space-md" role="status">
        <span class="material-symbols-outlined text-secondary" aria-hidden="true">task_alt</span>
        <p class="flex-1 text-on-surface-variant">
          @if (queue().length) {
            Session complete: {{ queue().length }} {{ queue().length === 1 ? 'drill' : 'drills' }} done.
          } @else if (drills().length) {
            Nothing to drill right now: every drill is waiting for its review date.
          } @else {
            No drills here yet.
          }
        </p>
        <a [routerLink]="back()" class="h-9 px-space-md rounded-xl bg-surface-container-high text-on-surface text-headline-sm inline-flex items-center hover:bg-surface-bright">{{ backLabel() }}</a>
      </div>
    }
  `,
})
export class DrillSession {
  readonly drills = input.required<DrillItem[]>();
  /** New drills added after the due ones. */
  readonly newLimit = input(Infinity);
  readonly back = input<string[]>(['/']);
  readonly backLabel = input('Back to home');

  private readonly record = inject(StudyRecord);

  /** Planned once per drill list: rating a drill must not reshuffle the session. */
  protected readonly queue = computed(() => {
    const drills = this.drills();
    const limit = this.newLimit();
    return untracked(() => planSession(drills, this.record, limit));
  });
  protected readonly position = linkedSignal(() => (this.queue(), 0));
  protected readonly current = computed(() => this.queue()[this.position()]);

  protected next(): void {
    this.position.update((p) => p + 1);
  }
}
