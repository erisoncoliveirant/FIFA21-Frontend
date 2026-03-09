import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'appFilter', standalone: true, pure: true })
export class FilterPipe implements PipeTransform {
  transform<T extends { displayName?: string | null }>(
    items: T[] | null | undefined,
    searchText: string,
  ): T[] {
    if (!items) {
      return [];
    }
    if (!searchText) {
      return items;
    }
    const normalizedSearchText = searchText.toLocaleLowerCase();

    return items.filter((it) => {
      return (it.displayName ?? '').toLocaleLowerCase().includes(normalizedSearchText);
    });
  }
}
