import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SITE_CONFIG } from '../../core/config/site.config';
import { LEVEL_LABELS, TOPIC_GROUPS } from '../../core/data/topics';
import { Level } from '../../core/models/topic.model';
import { StudyRecord } from '../../core/services/study-record.service';
import { ContentLoader } from '../../core/services/content-loader.service';
import { drillKey } from '../../core/utils/drills';

/** Home: real content totals, review progress and an overview of every topic. */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  templateUrl: './home-page.html',
})
export class HomePage {
  private readonly loader = inject(ContentLoader);
  private readonly record = inject(StudyRecord);
  protected readonly groups = TOPIC_GROUPS;
  protected readonly levels = Object.entries(LEVEL_LABELS) as [Level, string][];
  protected readonly reviewedLastWeek = this.record.reviewedLastWeek;

  /** Every topic level with the keys of its Drills and material counts. */
  protected readonly modules = rxResource({
    stream: () =>
      this.loader.all().pipe(
        map((levels) =>
          levels.map(({ content, ...entry }) => ({
            ...entry,
            keys: (content.drills ?? []).map((d) => drillKey(entry.topic.slug, d.id)),
            snippets: content.subsections.reduce((n, s) => n + (s.explanation.code ? 1 : 0) + (s.mistake ? 1 : 0), 0),
            questions: content.subsections.filter((s) => s.explanation.interviewQuestion).length,
          })),
        ),
      ),
  });

  /** Per module drill progress, recomputed whenever a drill is rated or retired. */
  private readonly moduleProgress = computed(() =>
    (this.modules.hasValue() ? this.modules.value() : []).map((m) => {
      const statuses = m.keys.map((key) => this.record.status(key));
      return {
        ...m,
        total: statuses.filter((s) => s !== 'retired').length,
        known: this.record.countKnown(m.keys),
        due: statuses.filter((s) => s === 'due').length,
      };
    }),
  );

  protected readonly stats = computed(() => {
    const modules = this.moduleProgress();
    const sum = (pick: (m: (typeof modules)[number]) => number) => modules.reduce((acc, m) => acc + pick(m), 0);
    return {
      drills: sum((m) => m.total),
      known: sum((m) => m.known),
      due: sum((m) => m.due),
      snippets: sum((m) => m.snippets),
      questions: sum((m) => m.questions),
    };
  });

  constructor() {
    inject(Title).setTitle(SITE_CONFIG.name);
  }

  /** Drill progress of one topic level, e.g. { known: 3, total: 10 }; total 0 when it has no drills. */
  protected levelProgress(slug: string, level: string) {
    return this.moduleProgress().find((m) => m.topic.slug === slug && m.level === level);
  }

  protected percent(part: number, total: number): number {
    return total ? Math.round((part / total) * 100) : 0;
  }
}
