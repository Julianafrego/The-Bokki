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
import { HotToastService } from '@ngxpert/hot-toast';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog/confirm-dialog';

@Component({
  imports: [NotebookPage, NotebookCover, SearchBar, RoundIconButton, ConfirmDialog, AngularMarkViewComponent, Button],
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

  readonly editingPageId = signal<number | null>(null);
  readonly editedPageTitle = signal('');

  readonly openPageMenuId = signal<number | null>(null);

  readonly pageToDelete = signal<NotebookPageModel | null>(null);
  readonly isDeletingPage = signal(false);

  readonly notebookColor = signal('#AD7947');

  readonly currentPagePosition = signal(1);
  readonly isWideScreen = signal(window.innerWidth >= 1000);
  readonly isCompactScreen = signal(window.innerWidth < 768);

  readonly forceSinglePage = signal(false);

  private toast = inject(HotToastService);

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

  togglePageMenu(pageId: number): void {
    this.openPageMenuId.update(currentId =>
      currentId === pageId ? null : pageId
    );
  }

  startEditingPageTitle(page: NotebookPageModel): void {
    this.openPageMenuId.set(null);
    this.editingPageId.set(page.id);
    this.editedPageTitle.set(page.title);
  }

  cancelEditingPageTitle(): void {
    this.editingPageId.set(null);
    this.editedPageTitle.set('');
  }

  requestPageDeletion(page: NotebookPageModel): void {
    this.openPageMenuId.set(null);

    if (this.pages().length <= 2) return;

    this.pageToDelete.set(page);
  }

  cancelPageDeletion(): void {
    if (this.isDeletingPage()) return;
    this.pageToDelete.set(null);
  }

  async confirmDeletePage(): Promise<void> {
    const page = this.pageToDelete();
    const notebookId = this.notebookId();
    
    if (!page || notebookId === null || this.isDeletingPage()) return;

    const previousPages = this.orderedPages();

    if (previousPages.length <= 2) return;

    // indetify the next page to display after deletion
    const currentlyVisiblePages = this.visiblePages();
    
    const currentAnchor = currentlyVisiblePages.find(
      visiblePage => visiblePage.id !== page.id
    )

    // if page to delete is the only visible page, fallback to previous page in the list
    const fallbackIndex = currentAnchor
      ? previousPages.findIndex(p => p.id === currentAnchor.id)
      : previousPages.findIndex(p => p.id === page.id);

    this.isDeletingPage.set(true);

    try {
      await this.contentRepository.deletePage(page.id, notebookId);
      
      // update local list of pages to reflect deletion immediately
      const remainingPages = previousPages
        .filter(p => p.id !== page.id)
        .map(p => ({ 
          ...p, 
          position: p.position > page.position
            ? p.position - 1
            : p.position,
        }));
       
      this.pages.set(remainingPages);

      this.textBoxes.update(boxes =>
        boxes.filter(box => box.pageId !== page.id)
      );
      
      
      const targetPage =
        (currentAnchor
          ? remainingPages.find(p => p.id === currentAnchor.id)
          : undefined)
        ?? remainingPages[
          Math.min(
            Math.max(fallbackIndex, 0),
            remainingPages.length - 1
          )
        ];
      if (targetPage) {
        const targetPosition = this.isSpreadMode()
          ? Math.floor((targetPage.position - 1) / 2) * 2 + 1
          : targetPage.position;

        this.currentPagePosition.set(targetPosition);
      }

      this.pageToDelete.set(null);
      this.openPageMenuId.set(null);
      this.toast.success('Page deleted successfully!');
    } catch (error) {
      console.error('Could not delete page:', error);
      this.toast.error('Could not delete page. Please try again.');
    } finally {
      this.isDeletingPage.set(false);
    }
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

  @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {
      if (this.openPageMenuId() === null) return;

      const target = event.target;

      if (
        target instanceof Element &&
        target.closest('[data-page-menu]')
      ) {
        return;
      }

      this.openPageMenuId.set(null);
    }

  //get text
  async savePageTitle(page: NotebookPageModel): Promise<void> {
    const newTitle = this.editedPageTitle().trim();

    if (!newTitle) {
      this.toast.error('Page name cannot be empty.');
      return;
    }

    if (newTitle === page.title) {
      this.cancelEditingPageTitle();
      return;
    }

    const saved = await this.updatePageTitle(page.id, newTitle);

    if (saved) {
      this.cancelEditingPageTitle();
    }
  }

  // save in sqlite
  async updatePageTitle(
    pageId: number, 
    newTitle: string
  ): Promise<boolean> {
    try {
      const currentPage = this.pages().find(
        page => page.id === pageId
      );

      if (!currentPage) {
        throw new Error('Notebook page not found');
      }

      const updatedPage = {
          ...currentPage,
          title: newTitle,
        };

      const savedPage = await this.contentRepository.updatePage(updatedPage);

      this.pages.update(pages =>
        pages.map(page =>
          page.id === savedPage.id ? savedPage : page
        )
      );

      this.toast.success('Page name updated!');
      return true;
    } catch (error) {
      console.error('Could not update page title:', error);
      
      this.toast.error('Could not update page name. Please try again.');
      return false;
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
