import { Component, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { SITE_CONFIG } from '../../core/config/site.config';
import { TOPIC_GROUPS, findTopic } from '../../core/data/topics';
import { MenuService } from '../../core/services/menu.service';
import { SearchService } from '../../core/services/search.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
})
export class Sidebar {
  protected readonly groups = TOPIC_GROUPS;
  protected readonly menu = inject(MenuService);
  protected readonly search = inject(SearchService);
  /** Labels of the collapsed groups, kept between visits. */
  protected readonly collapsed = signal<ReadonlySet<string>>(readCollapsed());

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(SITE_CONFIG.collapsedGroupsStorageKey, JSON.stringify([...this.collapsed()]));
      } catch {
        // Storage unavailable (private mode): the state lasts for this visit only.
      }
    });
    // The group of the open topic is never hidden.
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        const slug = e.urlAfterRedirects.split(/[/?#]/).find(Boolean) ?? '';
        const label = findTopic(slug)?.group.label;
        if (label && this.collapsed().has(label)) this.toggle(label);
      });
  }

  protected toggle(label: string): void {
    this.collapsed.update((set) => {
      const next = new Set(set);
      if (!next.delete(label)) next.add(label);
      return next;
    });
  }

  protected onSearch(event: Event): void {
    this.search.query.set((event.target as HTMLInputElement).value);
  }
}

function readCollapsed(): ReadonlySet<string> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SITE_CONFIG.collapsedGroupsStorageKey) ?? '[]');
    return new Set(Array.isArray(stored) ? stored.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}
