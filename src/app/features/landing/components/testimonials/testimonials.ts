import { Component } from '@angular/core';
import { SectionHeading } from '../../../../shared/components/section-heading/section-heading';
import { RatingStars } from '../../../../shared/components/rating-stars/rating-stars';

interface Testimonial {
  name: string;
  role: string;
  quote: string;
  rating: number;
}

@Component({
  selector: 'app-testimonials',
  imports: [SectionHeading, RatingStars],
  templateUrl: './testimonials.html',
  styleUrl: './testimonials.scss',
})
export class Testimonials {
  protected readonly reviews: Testimonial[] = [
    {
      name: 'Miguel Santos',
      role: 'Regular, weekday mornings',
      quote: 'The caramel latte is consistent every single time. It is the first stop before my shift.',
      rating: 5,
    },
    {
      name: 'Andrea Reyes',
      role: 'Remote worker',
      quote: 'Good wifi, quiet corner tables, and the cold brew is genuinely smooth, not bitter.',
      rating: 4.8,
    },
    {
      name: 'JP Villanueva',
      role: 'First-time visitor',
      quote: 'Ordered the basque cheesecake on a whim. Came back the next day just for that.',
      rating: 5,
    },
  ];
}
