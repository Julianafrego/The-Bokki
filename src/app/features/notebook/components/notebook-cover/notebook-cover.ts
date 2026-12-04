import { Component, input, computed } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-notebook-cover',
  templateUrl: './notebook-cover.html',
})
export class NotebookCover {
  coverColor = input<string>('#AD7947');

  darkerCoverColor = computed(() =>
    `color-mix(in srgb, ${this.coverColor()} 65%, black)`
  );
}
