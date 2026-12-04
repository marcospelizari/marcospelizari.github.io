import { Component, Injector, afterNextRender, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CodeBlock } from './code-block/code-block';
import { RichText } from './rich-text/rich-text';
import { SearchService } from '../../core/services/search.service';
import { Category } from '../../core/models/study-content.model';
import { CATEGORIES } from '../../core/data/categories';
import { Level } from '../../core/models/topic.model';
import { matchesQuery } from '../../core/utils/content.utils';
import { drillKey } from '../../core/utils/drills';
import { StudyRecord } from '../../core/services/study-record.service';
import { ContentLoader } from '../../core/services/content-loader.service';
import { SITE_CONFIG } from '../../core/config/site.config';
import { LEVEL_LABELS, findTopic } from '../../core/data/topics';

@Component({
  selector: 'app-topic-page',
  imports: [RouterLink, CodeBlock, RichText],
  templateUrl: './topic-page.html',
})
export class TopicPage {
  /** Route params, bound via withComponentInputBinding. */
  readonly slug = input.required<string>();
  readonly level = input.required<string>();
  /** Section id from the `section` query param (links from Drill findings): scrolled to once loaded. */
  readonly section = input<string>();

  protected readonly search = inject(SearchService);
  private readonly record = inject(StudyRecord);
  protected readonly levels = Object.entries(LEVEL_LABELS) as [Level, string][];

  protected readonly levelLabel = computed(() => LEVEL_LABELS[this.level() as Level]);
  protected readonly entry = computed(() => findTopic(this.slug()));
  protected readonly hasLevel = computed(() => !!this.entry()?.topic.files[this.level() as Level]);
  protected readonly content = inject(ContentLoader).level(() => ({ slug: this.slug(), level: this.level() }));

  /** Selected pill (null = all); back to "All" whenever the topic or level changes. */
  protected readonly category = linkedSignal<Category | null>(() => {
    this.slug();
    this.level();
    return null;
  });

  private readonly subsections = computed(() =>
    this.content.hasValue() ? this.content.value().subsections : [],
  );

  /** Pill bar entries with section counts; categories absent from the topic have count 0. */
  protected readonly filters = computed(() => [
    { id: null, label: 'All', icon: 'apps', count: this.subsections().length },
    ...CATEGORIES.map((c) => ({
      ...c,
      count: this.subsections().filter((s) => s.category === c.id).length,
    })),
  ]);

  /** Subsections matching the pill and the search, keeping their original number. */
  protected readonly sections = computed(() => {
    const category = this.category();
    const query = this.search.query();
    return this.subsections()
      .map((subsection, index) => ({ subsection, index }))
      .filter(({ subsection }) => !category || subsection.category === category)
      .filter(({ subsection }) => matchesQuery(subsection, query));
  });

  /** Drills of this level not retired, and how many are due; undefined when the level has none. */
  protected readonly drills = computed(() => {
    const drills = this.content.hasValue() ? (this.content.value().drills ?? []) : [];
    if (!drills.length) return undefined;
    const statuses = drills.map((d) => this.record.status(drillKey(this.slug(), d.id)));
    return { available: statuses.filter((s) => s !== 'retired').length, due: statuses.filter((s) => s === 'due').length };
  });

  /** The resumo is an overview; hide it while the reader narrows the page down. */
  protected readonly showResumo = computed(
    () =>
      this.content.hasValue() &&
      !!this.content.value().resumo?.length &&
      !this.category() &&
      !this.search.query(),
  );

  constructor() {
    const title = inject(Title);
    effect(() => {
      const data = this.content.hasValue() ? this.content.value() : undefined;
      title.setTitle(data ? `${data.title} · ${SITE_CONFIG.name}` : SITE_CONFIG.name);
    });

    const injector = inject(Injector);
    effect(() => {
      const index = this.subsections().findIndex((s) => s.id === this.section());
      if (index < 0) return;
      untracked(() => this.clearFilters()); // a filter could hide the target
      afterNextRender(() => this.scrollTo(this.sectionId(index)), { injector });
    });
  }

  protected clearFilters(): void {
    this.category.set(null);
    this.search.query.set('');
  }

  protected sectionId(index: number): string {
    return `secao-${index + 1}`;
  }

  protected sectionNumber(index: number): string {
    return String(index + 1).padStart(2, '0');
  }

  /** In-page navigation; URL fragments are taken by hash routing. */
  protected scrollTo(id: string): void {
    const target = document.getElementById(id);
    if (target instanceof HTMLDetailsElement) target.open = true;
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
