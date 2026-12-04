import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SITE_CONFIG } from '../../core/config/site.config';
import { Sidebar } from './sidebar';

@Component({ template: '' })
class Blank {}

describe('Sidebar', () => {
  beforeEach(() => localStorage.removeItem(SITE_CONFIG.collapsedGroupsStorageKey));

  async function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Blank }])] });
    const fixture = TestBed.createComponent(Sidebar);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const header = (label: string) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('nav button')).find((b) => b.textContent!.includes(label))!;
    const list = (label: string) => el.querySelector<HTMLElement>('#' + header(label).getAttribute('aria-controls'))!;
    return { fixture, header, list };
  }

  it('collapses a group, remembers it, and reopens it for the open topic', async () => {
    const { fixture, header, list } = await setup();
    expect(list('Backend').hidden).toBe(false);

    header('Backend').click();
    await fixture.whenStable();
    expect(header('Backend').getAttribute('aria-expanded')).toBe('false');
    expect(list('Backend').hidden).toBe(true);
    expect(JSON.parse(localStorage.getItem(SITE_CONFIG.collapsedGroupsStorageKey)!)).toEqual(['Backend']);

    await TestBed.inject(Router).navigateByUrl('/banco-dados/essencial?section=joins');
    await fixture.whenStable();
    expect(list('Backend').hidden).toBe(false);
  });
});
