import { Component, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SITE_CONFIG } from '../../core/config/site.config';
import { LEVEL_LABELS, findTopic } from '../../core/data/topics';
import { Level } from '../../core/models/topic.model';
import { ContentLoader } from '../../core/services/content-loader.service';
import { collectDrills } from '../../core/utils/drills';
import { DrillSession } from './drill-session';

/** Drills of one Topic Level (`/:slug/:level/drill`): due ones first, then every new one. */
@Component({
  selector: 'app-drill-page',
  imports: [DrillSession, RouterLink],
  template: `
    <div class="w-full max-w-5xl mx-auto px-margin-mobile lg:px-margin py-space-lg flex flex-col gap-space-lg">
      @if (entry(); as entry) {
        <div class="flex flex-col gap-space-xs pb-space-md border-b border-outline-variant/30">
          <a [routerLink]="['/', entry.topic.slug, level()]" class="self-start inline-flex items-center gap-space-xs text-primary font-mono text-code-inline hover:underline">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
            {{ entry.topic.label }} · {{ levelLabel() }}
          </a>
          <h1 class="text-headline-lg sm:text-headline-xl tracking-tight text-on-surface">Drill</h1>
          <p class="text-body-lg text-on-surface-variant">Read the code as if it were in a code review or an interview. Find every problem before you show the answer. Walk the <a routerLink="/checklist" class="text-primary hover:underline">review checklist</a> in order.</p>
        </div>

        @if (levels.isLoading()) {
          <div class="flex items-center gap-space-sm text-on-surface-variant" role="status">
            <span class="material-symbols-outlined animate-spin text-primary" aria-hidden="true">progress_activity</span>
            Loading drills...
          </div>
        } @else if (levels.error()) {
          <div class="p-space-lg rounded-xl bg-surface-container-low flex flex-col sm:flex-row sm:items-center gap-space-md" role="alert">
            <span class="material-symbols-outlined text-error" aria-hidden="true">error</span>
            <p class="flex-1">Could not load the drills.</p>
            <button type="button" (click)="levels.reload()" class="h-9 px-space-md rounded-xl bg-primary text-on-primary text-headline-sm">Try again</button>
          </div>
        } @else {
          <app-drill-session [drills]="drills()" [back]="['/', entry.topic.slug, level()]" [backLabel]="'Back to ' + entry.topic.label" />
        }
      } @else {
        <h1 class="text-headline-lg">Topic not found</h1>
        <a routerLink="/" class="self-start h-9 px-space-md rounded-xl bg-primary text-on-primary text-headline-sm inline-flex items-center">Back to home</a>
      }
    </div>
  `,
})
export class DrillPage {
  /** Route params, bound via withComponentInputBinding. */
  readonly slug = input.required<string>();
  readonly level = input.required<string>();

  private readonly loader = inject(ContentLoader);
  protected readonly entry = computed(() => findTopic(this.slug()));
  protected readonly levelLabel = computed(() => LEVEL_LABELS[this.level() as Level] ?? this.level());

  /** The whole Topic: a Trap may point at a Section of another Level. */
  protected readonly levels = rxResource({ params: () => this.slug(), stream: ({ params }) => this.loader.all(params) });
  protected readonly drills = computed(() =>
    this.levels.hasValue() ? collectDrills(this.levels.value()).filter((d) => d.level === this.level()) : [],
  );

  constructor() {
    const title = inject(Title);
    effect(() => {
      const entry = this.entry();
      title.setTitle(entry ? `Drill · ${entry.topic.label} · ${SITE_CONFIG.name}` : SITE_CONFIG.name);
    });
  }
}
