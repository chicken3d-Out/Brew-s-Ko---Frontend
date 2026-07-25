import { Component } from '@angular/core';
import { Hero } from './components/hero/hero';
import { FeaturedProducts } from './components/featured-products/featured-products';
import { Testimonials } from './components/testimonials/testimonials';
import { AboutSection } from './components/about-section/about-section';

@Component({
  selector: 'app-landing',
  imports: [Hero, FeaturedProducts, AboutSection, Testimonials],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
})
export class Landing {}
