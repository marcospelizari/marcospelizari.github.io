import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SITE_CONFIG } from '../../core/config/site.config';
import { CHECKLIST } from '../../core/data/checklist';
import { RichText } from '../topic/rich-text/rich-text';

/** The routine to walk through any code under review (`/checklist`), with links to where each point is taught. */
@Component({
  selector: 'app-checklist-page',
  imports: [RichText, RouterLink],
  template: `
    <div class="w-full max-w-5xl mx-auto px-margin-mobile lg:px-margin py-space-lg flex flex-col gap-space-lg">
      <div class="flex flex-col gap-space-xs pb-space-md border-b border-outline-variant/30">
        <div class="inline-flex items-center gap-space-xs text-primary font-mono text-code-inline">
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">checklist</span>
          review / checklist
        </div>
        <h1 class="text-headline-lg sm:text-headline-xl tracking-tight text-on-surface">Review checklist</h1>
        <p class="text-body-lg text-on-surface-variant">The same questions, in the same order, for any code you are asked to review. Learn the order; drills train the rest.</p>
      </div>

      <section class="p-space-lg rounded-xl bg-surface-container-low shadow-md flex flex-col gap-space-md" aria-labelledby="how-to-answer">
        <h2 id="how-to-answer" class="text-headline-sm sm:text-headline-md text-on-surface">How to answer</h2>
        <ol class="list-decimal pl-space-lg flex flex-col gap-space-xs text-body-md text-on-surface-variant">
          <li>Say in one sentence what the code does.</li>
          <li>Walk the steps below in order. For each problem: the line, what goes wrong with a concrete input, and the fix.</li>
          <li>Lead with what breaks (wrong results, crashes, lost data), then concurrency and memory, then design.</li>
          <li>When a step finds nothing, say so: it shows you checked.</li>
        </ol>
      </section>

      <ol class="flex flex-col gap-space-md" aria-label="Checklist">
        @for (step of steps; track step.title; let i = $index) {
          <li class="p-space-lg rounded-xl bg-surface-container-low shadow-md flex flex-col gap-space-md">
            <h2 class="flex items-center gap-space-sm text-headline-sm sm:text-headline-md text-on-surface">
              <span class="font-mono text-outline text-code-inline">{{ number(i) }}</span>
              <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">{{ step.icon }}</span>
              {{ step.title }}
            </h2>
            <ul class="flex flex-col gap-space-sm">
              @for (check of step.checks; track $index) {
                <li class="flex gap-space-sm">
                  <span class="material-symbols-outlined text-outline text-[18px] mt-0.5" aria-hidden="true">check_box_outline_blank</span>
                  <app-rich-text [text]="check" paragraphClass="text-body-md text-on-surface-variant" />
                </li>
              }
            </ul>
            <div class="flex flex-wrap items-center gap-space-xs pt-space-sm border-t border-surface-container-highest">
              <span class="text-label-ui text-outline mr-space-xs">Read</span>
              @for (link of step.links; track link.slug + link.section) {
                <a [routerLink]="['/', link.slug, link.level]" [queryParams]="{ section: link.section }"
                   class="px-2 py-1 rounded-lg bg-surface-container text-primary text-label-ui hover:bg-surface-container-high">{{ link.label }}</a>
              }
            </div>
          </li>
        }
      </ol>
    </div>
  `,
})
export class ChecklistPage {
  protected readonly steps = CHECKLIST;

  constructor() {
    inject(Title).setTitle(`Review checklist · ${SITE_CONFIG.name}`);
  }

  protected number(index: number): string {
    return String(index + 1).padStart(2, '0');
  }
}
