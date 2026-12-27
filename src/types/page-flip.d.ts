declare module 'page-flip' {
  export class PageFlip {
    constructor(element: HTMLElement, settings: Record<string, unknown>);
    loadFromHTML(items: HTMLElement[] | NodeListOf<HTMLElement>): void;
    on(eventName: string, callback: (e: { data: number }) => void): void;
    flipNext(): void;
    flipPrev(): void;
    turnToPage(page: number): void;
    destroy(): void;
  }
}
