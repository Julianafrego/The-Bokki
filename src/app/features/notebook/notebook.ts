import { Component, inject, signal, computed, HostListener } from '@angular/core';
import { Location } from '@angular/common';
import { NotebookPage } from './components/notebook-page/notebook-page';
import { NotebookCover } from './components/notebook-cover/notebook-cover';
import { SearchBar } from '../../shared/ui/search-bar/search-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { NotebookRepository } from '../../data/repository/notebook.repository';
import { NotebookContentRepository } from '../../data/repository/notebook-content.repository';
import type { NotebookPageModel } from '../../data/models/notebook-page.model';
import type { TextBoxModel } from '../../data/models/text-box.model';
import { AngularMarkViewComponent } from 'ngx-tiptap';
import { RoundIconButton } from '../../shared/ui/round-icon-button/round-icon-button';
import { Button } from '../../shared/ui/button/button';

@Component({
  imports: [NotebookPage, NotebookCover, SearchBar, RoundIconButton, AngularMarkViewComponent, Button],
  selector: 'app-notebook',
  templateUrl: './notebook.html',
})
export class Notebook {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  
  readonly notebookId = signal<number | null>(null);
  
  private notebookRepository = inject(NotebookRepository);
  private contentRepository = inject(NotebookContentRepository);

  private location = inject(Location);

  readonly notebookTitle = signal('');
  readonly pages = signal<NotebookPageModel[]>([]);
  readonly textBoxes = signal<TextBoxModel[]>([]);

  readonly notebookColor = signal('#AD7947');

  readonly currentPagePosition = signal(1);
  readonly isWideScreen = signal(window.innerWidth >= 1000);
  readonly isCompactScreen = signal(window.innerWidth < 768);

  readonly forceSinglePage = signal(false);

  readonly isSpreadMode = computed(() =>
    this.isWideScreen() && !this.forceSinglePage()
  )

  readonly isPageListOpen = signal(false);
  readonly orderedPages = computed(() =>
    [...this.pages()].sort(
      (a, b) => a.position - b.position
    )
  );

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    const id = Number(rawId);

    if (
      rawId == null ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      void this.router.navigateByUrl('/');
      return;
    }
    this.notebookId.set(id);

    void this.loadNotebookContent(id);
  }
  
  togglePageLayout(): void {
    this.forceSinglePage.update(value => !value);
  }

  togglePageList(): void {
    this.isPageListOpen.update(isOpen => !isOpen);
  }
  closePageList(): void {
    this.isPageListOpen.set(false);
  }

  readonly visiblePages = computed(() => {
    const pages = this.pages();
    const currentPosition = this.currentPagePosition();

    if (this.isSpreadMode()) {
      const firstPosition = Math.floor((currentPosition - 1) / 2) * 2 + 1;

      return pages.filter(page => 
        page.position === firstPosition ||
        page.position === firstPosition + 1
      );
    }

    return pages.filter(
      page => page.position === currentPosition
    );
  })

  readonly isLastPage = computed(() => {
    const pages = this.pages();

    if (pages.length === 0) return true;

    const lastPosition = Math.max(
      ...pages.map(page => page.position)
    );

    return this.visiblePages().some(
      page => page.position === lastPosition
    );
  });

  selectPage(page: NotebookPageModel): void {
    const targetPosition = this.isSpreadMode()
      ? Math.floor((page.position - 1) / 2) * 2 + 1
      : page.position;
      
    this.currentPagePosition.set(targetPosition);
  }

  isPageVisible(pageId: number): boolean {
    return this.visiblePages().some(
      page => page.id === pageId
    );
  }

  private async loadNotebookContent(notebookId: number): Promise<void> {
    try {
      const notebook = await this.notebookRepository.getNotebookById(notebookId);
      if (notebook) {
        this.notebookTitle.set(notebook.title);
        this.notebookColor.set(notebook.color);
      }
    
      await this.contentRepository.ensureInitialPages(notebookId);
      const content = await this.contentRepository.getNotebookContent(notebookId);

      this.pages.set(content.pages);
      this.textBoxes.set(content.textBoxes);
    } catch (error) {
      console.error('Could not load notebook content: ', error);
    }
  }

  getTextBoxesForPage(pageId: number): TextBoxModel[] {
    return this.textBoxes().filter(box => box.pageId == pageId);
  }

  backPage(): void {
    this.location.back();
  }

  readonly nextPagePosition = computed(() =>
    this.isSpreadMode()
      ? Math.floor((this.currentPagePosition() - 1) / 2) * 2 + 3
      : this.currentPagePosition() + 1
  );

  readonly hasNextPage = computed(() =>
    this.pages().some(
      page => page.position === this.nextPagePosition()
    )
  );

  nextPage(): void {
    if (!this.hasNextPage()) return;

    this.currentPagePosition.set(this.nextPagePosition());
  }

  async createNextPage(): Promise<void> {
    const notebookId = this.notebookId();

    if (notebookId === null) return;

    try {
      const newPage = await this.contentRepository.createPage(notebookId);

      this.pages.update(pages => [...pages, newPage]);

      this.currentPagePosition.set(
        this.isSpreadMode()
          ? Math.floor((newPage.position - 1) / 2) * 2 + 1
          : newPage.position
      );

    } catch (error) {
      console.error('Could not create notebook page:', error);
    }
  }

  previousPage(): void {
    const currentPosition = this.currentPagePosition();

    let previousPosition: number;

    if (this.isSpreadMode()) {
      const firstPosition =
        Math.floor((currentPosition - 1) / 2) * 2 + 1;

      previousPosition = firstPosition - 2;
    } else {
      previousPosition = currentPosition - 1;
    }

    if (previousPosition < 1) return;

    this.currentPagePosition.set(previousPosition);
  }

  private async ensurePageExists(
    targetPosition: number
  ): Promise<void> {
    const notebookId = this.notebookId();

    if (notebookId === null) return;

    const requiredPosition = this.isSpreadMode()
      ? targetPosition + 1
      : targetPosition;

    while (
      this.pages().length === 0 ||
      Math.max(...this.pages().map(page => page.position))
        < requiredPosition
    ) {
      const newPage =
        await this.contentRepository.createPage(notebookId);

      this.pages.update(pages => [...pages, newPage]);
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    const width = window.innerWidth;
    this.isCompactScreen.set(width < 768);
    this.isWideScreen.set(width >= 1000);
  }
  
  @HostListener('document:keydown', ['$event'])
  
  onKeyboardNavigation(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }

    const target = event.target;

    if (target instanceof HTMLElement) {
      const isEditing =
        target.isContentEditable ||
        target.closest(
          'input, textarea, select, [contenteditable="true"]'
        );

      if (isEditing) return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      void this.nextPage();
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.previousPage();
    }
  }

  async updatePageTitle(
    pageId: number, 
    newTitle: string
  ): Promise<void> {
    const currentPage = this.pages().find(
      page => page.id === pageId
    );

    if (!currentPage) return;

    const updatedPage = {
        ...currentPage,
        title: newTitle,
      };

    try {
      const savedPage = await this.contentRepository.updatePage(updatedPage);

      this.pages.update(pages =>
        pages.map(page =>
          page.id === savedPage.id ? savedPage : page
        )
      );
    } catch (error) {
      console.error('Could not update page title:', error);
      throw error;
    }
  }

  updateTextBoxes(
    pageId: number,
    updatedBoxes: TextBoxModel[]
  ): void {
    this.textBoxes.update(currentBoxes => [
      ...currentBoxes.filter(box => box.pageId !== pageId),
      ...updatedBoxes,
    ]);
  }
}
