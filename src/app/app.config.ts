import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { NotebookRepository } from './data/repository/notebook.repository';
import { SqliteRepository } from './data/repository/sqlite.repository';
import { NotebookContentRepository } from './data/repository/notebook-content.repository';
import { provideHotToastConfig } from '@ngxpert/hot-toast';
import { IndexedDbRepository } from './data/repository/indexeddb.repository';

const createRepository = () => {
  const isTauri =
    typeof window !== 'undefined' &&
    '__TAURI_INTERNALS__' in window;

  return isTauri
    ? new SqliteRepository()
    : new IndexedDbRepository();
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(), 
    provideRouter(routes),

    SqliteRepository,
    {
      provide: NotebookRepository, useFactory: createRepository,
    },
    {
      provide: NotebookContentRepository,
      useFactory: (repository: NotebookRepository) => repository,
      deps: [NotebookRepository],
    },
    
    provideHotToastConfig(),
  ]
};
