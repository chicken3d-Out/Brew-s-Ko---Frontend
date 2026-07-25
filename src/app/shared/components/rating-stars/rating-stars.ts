import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-rating-stars',
  imports: [],
  templateUrl: './rating-stars.html',
  styleUrl: './rating-stars.scss',
})
export class RatingStars {
  readonly rating = input(0);
  readonly showValue = input(true);

  protected readonly stars = computed(() =>
    Array.from({ length: 5 }, (_, i) => {
      const fillFraction = Math.max(0, Math.min(1, this.rating() - i));
      return fillFraction;
    })
  );
}
