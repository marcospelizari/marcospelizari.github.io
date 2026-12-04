import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SITE_CONFIG } from '../../core/config/site.config';
import { LEVEL_LABELS, TOPIC_GROUPS } from '../../core/data/topics';
import { Level } from '../../core/models/topic.model';
import { ProgressService } from '../../core/services/progress.service';
import { ContentLoader } from '../../core/services/content-loader.service';

/** Home: real content totals, study progress and an overview of every topic. */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  templateUrl: './home-page.html',
})
export class HomePage {
  private readonly loader = inject(ContentLoader);
  private readonly progress = inject(ProgressService);
  protected readonly groups = TOPIC_GROUPS;
  protected readonly levels = Object.entries(LEVEL_LABELS) as [Level, string][];
  protected readonly studiedLastWeek = this.progress.studiedLastWeek;

  /** Every topic level with its section keys and material counts. */
  protected readonly modules = rxResource({
    stream: () =>
      this.loader.all().pipe(
        map((levels) =>
          levels.map(({ content, ...entry }) => ({
            ...entry,
            snippets: content.subsections.reduce((n, s) => n + (s.explanation.code ? 1 : 0) + (s.mistake ? 1 : 0), 0),
            questions: content.subsections.filter((s) => s.explanation.interviewQuestion).length,
          })),
        ),
      ),
  });

  /** Per module progress, recomputed whenever a section is (un)marked. */
  private readonly moduleProgress = computed(() =>
    (this.modules.hasValue() ? this.modules.value() : []).map((m) => ({
      ...m,
      total: m.keys.length,
      studied: this.progress.countStudied(m.keys),
    })),
  );

  protected readonly stats = computed(() => {
    const modules = this.moduleProgress();
    const sum = (pick: (m: (typeof modules)[number]) => number) => modules.reduce((acc, m) => acc + pick(m), 0);
    return {
      modules: modules.length,
      modulesDone: modules.filter((m) => m.total > 0 && m.studied === m.total).length,
      sections: sum((m) => m.total),
      sectionsStudied: sum((m) => m.studied),
      snippets: sum((m) => m.snippets),
      questions: sum((m) => m.questions),
    };
  });

  constructor() {
    inject(Title).setTitle(SITE_CONFIG.name);
  }

  /** Progress of one topic level, e.g. { studied: 3, total: 10 }. */
  protected levelProgress(slug: string, level: string) {
    return this.moduleProgress().find((m) => m.topic.slug === slug && m.level === level);
  }

  protected percent(part: number, total: number): number {
    return total ? Math.round((part / total) * 100) : 0;
  }
}
