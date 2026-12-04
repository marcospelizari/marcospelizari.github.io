import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { SITE_CONFIG } from '../../core/config/site.config';
import { ContentLoader } from '../../core/services/content-loader.service';
import { collectDrills } from '../../core/utils/drills';
import { DrillSession } from '../drill/drill-session';

/** New drills added to one review session, after every due one. */
export const NEW_PER_SESSION = 5;

/** Review session across every Topic: due drills first, then a few new ones, mixed. */
@Component({
  selector: 'app-review-page',
  imports: [DrillSession],
  templateUrl: './review-page.html',
})
export class ReviewPage {
  private readonly loader = inject(ContentLoader);
  protected readonly newPerSession = NEW_PER_SESSION;
  protected readonly levels = rxResource({ stream: () => this.loader.all() });
  protected readonly drills = computed(() => (this.levels.hasValue() ? collectDrills(this.levels.value()) : []));

  constructor() {
    inject(Title).setTitle(`Review · ${SITE_CONFIG.name}`);
  }
}
