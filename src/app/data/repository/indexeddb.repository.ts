
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { JSONContent } from '@tiptap/core';

import { Notebook, NewNotebook } from '../models/Notebook.model';
import type { NotebookPageModel } from '../models/notebook-page.model';
import type { TextBoxModel } from '../models/text-box.model';
import type { NotebookContentModel } from '../models/notebook-content.model';

import { NotebookRepository } from './notebook.repository';
import { NotebookContentRepository } from './notebook-content.repository';

// Estrutura dos dados
interface NotebookRecord {
  id: number;
  title: string;
  description: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

interface BokkiDB extends DBSchema {
  notebooks: {
    key: number;
    value: NotebookRecord;
    indexes: { updatedAt: Date };
  };

  notebookPages: {
    key: number;
    value: NotebookPageModel;
    indexes: { notebookId: number };
  };

  textBoxes: {
    key: string;
    value: TextBoxModel;
    indexes: { pageId: number };
  };
}

export class IndexedDbRepository
  implements NotebookRepository, NotebookContentRepository {

  private dbPromise: Promise<IDBPDatabase<BokkiDB>> = openDB<BokkiDB>(
    'the-bokki-web',
    1,
    {
      upgrade(db) {
        const notebooks = db.createObjectStore('notebooks', {
          keyPath: 'id',
          autoIncrement: true,
        });

        notebooks.createIndex('updatedAt', 'updatedAt');

        const pages = db.createObjectStore('notebookPages', {
          keyPath: 'id',
          autoIncrement: true,
        });

        pages.createIndex('notebookId', 'notebookId');

        const textBoxes = db.createObjectStore('textBoxes', {
          keyPath: 'id',
        });

        textBoxes.createIndex('pageId', 'pageId');
      },
    }
  );

  private async db() {
    return this.dbPromise;
  }

  // Converte o registro para o modelo utilizado pela aplicação
  private toNotebook(record: NotebookRecord): Notebook {
    return {
      ...record,
      createdAt: new Date(record.createdAt),
      updatedAt: new Date(record.updatedAt),
    } as Notebook;
  }

  // Funções para os cadernos

  async getAllNotebooks(): Promise<Notebook[]> {
    const db = await this.db();
    const records = await db.getAll('notebooks');

    return records
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map(record => this.toNotebook(record));
  }

  async getNotebookById(id: number): Promise<Notebook | null> {
    const db = await this.db();
    const record = await db.get('notebooks', id);

    return record ? this.toNotebook(record) : null;
  }

  async createNotebook(data: NewNotebook): Promise<Notebook> {
    const db = await this.db();
    const now = new Date();

    const record: Omit<NotebookRecord, 'id'> = {
      title: data.title,
      description: data.description ?? '',
      color: data.color,
      createdAt: now,
      updatedAt: now,
    };

    const id = await db.add('notebooks', record as NotebookRecord);

    return {
      ...record,
      id,
    } as Notebook;
  }

  async updateNotebook(notebook: Notebook): Promise<Notebook> {
    const db = await this.db();
    const now = new Date();

    const record = await db.get('notebooks', notebook.id);

    if (!record) {
      throw new Error('Notebook not found');
    }

    const updated: NotebookRecord = {
      ...notebook,
      id: notebook.id,
      description: notebook.description ?? '',
      updatedAt: now,
    };

    await db.put('notebooks', updated);

    return this.toNotebook(updated);
  }

  async deleteNotebook(id: number): Promise<void> {
    const db = await this.db();

    const tx = db.transaction(
      ['notebooks', 'notebookPages', 'textBoxes'],
      'readwrite'
    );

    const pages = await tx.objectStore('notebookPages')
      .index('notebookId')
      .getAll(id);

    const textBoxesStore = tx.objectStore('textBoxes');

    for (const page of pages) {
      await textBoxesStore.index('pageId').openKeyCursor(page.id)
        .then(async cursor => {
          while (cursor) {
            await textBoxesStore.delete(cursor.primaryKey);
            cursor = await cursor.continue();
          }
        });

      await tx.objectStore('notebookPages').delete(page.id);
    }

    await tx.objectStore('notebooks').delete(id);

    await tx.done;
  }

  // Funções para as páginas

  async ensureInitialPages(notebookId: number): Promise<void> {
    const db = await this.db();

    const pages = await db.getAllFromIndex(
      'notebookPages',
      'notebookId',
      notebookId
    );

    if (pages.length === 0) {
      await this.createPage(notebookId);
      await this.createPage(notebookId);
    } else if (pages.length === 1) {
      await this.createPage(notebookId);
    }
  }

  async createPage(notebookId: number): Promise<NotebookPageModel> {
    const db = await this.db();

    const pages = await db.getAllFromIndex(
      'notebookPages',
      'notebookId',
      notebookId
    );

    const position = Math.max(0, ...pages.map(page => page.position)) + 1;

    const page: Omit<NotebookPageModel, 'id'> = {
      notebookId,
      position,
      title: 'untitled',
    };

    const id = await db.add(
      'notebookPages',
      page as NotebookPageModel
    );

    return { ...page, id };
  }

  async updatePage(
    page: NotebookPageModel
  ): Promise<NotebookPageModel> {
    const db = await this.db();
    const existing = await db.get('notebookPages', page.id);

    if (!existing || existing.notebookId !== page.notebookId) {
      throw new Error('Notebook page not found');
    }

    await db.put('notebookPages', page);

    return page;
  }

  async deletePage(
    pageId: number,
    notebookId: number
  ): Promise<void> {
    const db = await this.db();

    const tx = db.transaction(
      ['notebookPages', 'textBoxes'],
      'readwrite'
    );

    const pagesStore = tx.objectStore('notebookPages');
    const page = await pagesStore.get(pageId);

    if (!page || page.notebookId !== notebookId) {
      tx.abort();
      throw new Error('Notebook page not found');
    }

    const pages = await pagesStore.index('notebookId').getAll(notebookId);

    if (pages.length <= 2) {
      tx.abort();
      throw new Error('A notebook must have at least two pages');
    }

    const boxesStore = tx.objectStore('textBoxes');
    const boxes = await boxesStore.index('pageId').getAll(pageId);

    for (const box of boxes) {
      await boxesStore.delete(box.id);
    }

    await pagesStore.delete(pageId);

    const remainingPages = pages
      .filter(item => item.id !== pageId)
      .sort((a, b) => a.position - b.position);

    for (let i = 0; i < remainingPages.length; i++) {
      await pagesStore.put({
        ...remainingPages[i],
        position: i + 1,
      });
    }

    await tx.done;
  }

  // Funções para o conteúdo das páginas

  async getNotebookContent(
    notebookId: number
  ): Promise<NotebookContentModel> {
    const db = await this.db();

    const pages = await db.getAllFromIndex(
      'notebookPages',
      'notebookId',
      notebookId
    );

    pages.sort((a, b) => a.position - b.position);

    const pageIds = new Set(pages.map(page => page.id));

    const allTextBoxes = await db.getAll('textBoxes');

    const textBoxes = allTextBoxes
      .filter(box => pageIds.has(box.pageId))
      .map(box => ({
        ...box,
        content: box.content as JSONContent,
      }));

    return { pages, textBoxes };
  }

  async saveTextBox(box: TextBoxModel): Promise<void> {
    const db = await this.db();
    await db.put('textBoxes', box);
  }

  async deleteTextBox(id: string): Promise<void> {
    const db = await this.db();
    await db.delete('textBoxes', id);
  }
}
