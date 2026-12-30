import { Location, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { isAdminHost } from '@core/routing/host-routes';
import { HeaderComponent } from '@layout/header/header.component';
import { FooterComponent } from '@layout/footer/footer.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly isAdmin = isPlatformBrowser(inject(PLATFORM_ID)) && isAdminHost(window.location.hostname);

  /**
   * The landing page fills exactly one screen with a slim frame around it. The first value comes
   * from the address, not from the router, which has not navigated yet when the served page is
   * taken over; the frame would otherwise change under the customer.
   */
  readonly onLandingPage = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => this.isLanding(event.urlAfterRedirects))
    ),
    { initialValue: this.isLanding(this.location.path()) }
  );

  private isLanding(url: string): boolean {
    const path = url.split(/[?#]/)[0];
    return !this.isAdmin && (path === '' || path === '/');
  }
}
