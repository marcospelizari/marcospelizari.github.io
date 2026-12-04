import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpResourceRef, httpResource } from '@angular/common/http';
import { Observable, forkJoin, map } from 'rxjs';
import { TOPIC_FILES } from '../data/topics';
import { StudyContent } from '../models/study-content.model';
import { sectionKey } from '../utils/content.utils';

/** One Topic Level file with its content and the progress key of each Section, in content order. */
export type TopicLevel = (typeof TOPIC_FILES)[number] & { content: StudyContent; keys: string[] };

/** Owns where content lives (public/data) and how a Topic Level maps to its file. */
@Injectable({ providedIn: 'root' })
export class ContentLoader {
  private readonly http = inject(HttpClient);

  /**
   * Content of one Topic Level, reloaded when the reference changes; no request for an
   * unknown topic or level. Call it in an injection context (a component field).
   */
  level(ref: () => { slug: string; level: string }): HttpResourceRef<StudyContent | undefined> {
    return httpResource<StudyContent>(() => {
      const { slug, level } = ref();
      const file = findFile(slug, level);
      return file ? url(file) : undefined;
    });
  }

  /** Every Topic Level at once (the files are small), in sidebar order. */
  all(): Observable<TopicLevel[]> {
    return forkJoin(
      TOPIC_FILES.map((entry) =>
        this.http.get<StudyContent>(url(entry.file)).pipe(
          map((content) => ({ ...entry, content, keys: content.subsections.map((s) => sectionKey(entry.topic.slug, s.id)) })),
        ),
      ),
    );
  }
}

function findFile(slug: string, level: string): string | undefined {
  return TOPIC_FILES.find((entry) => entry.topic.slug === slug && entry.level === level)?.file;
}

function url(file: string): string {
  return `data/${file}`;
}
