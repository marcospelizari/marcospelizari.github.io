import { Routes } from '@angular/router';
import { HomePage } from './features/home/home-page';
import { TopicPage } from './features/topic/topic-page';
import { ReviewPage } from './features/review/review-page';
import { DrillPage } from './features/drill/drill-page';
import { ChecklistPage } from './features/checklist/checklist-page';
import { findTopic, firstLevel } from './core/data/topics';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: HomePage },
  { path: 'review', component: ReviewPage }, // before :slug, which would match it
  { path: 'checklist', component: ChecklistPage },
  {
    path: ':slug',
    pathMatch: 'full',
    redirectTo: ({ params }) => {
      const entry = findTopic(params['slug']);
      return entry ? `/${entry.topic.slug}/${firstLevel(entry.topic)}` : `/${params['slug']}/essencial`;
    },
  },
  { path: ':slug/:level', component: TopicPage },
  { path: ':slug/:level/drill', component: DrillPage },
  { path: '**', redirectTo: '' },
];
