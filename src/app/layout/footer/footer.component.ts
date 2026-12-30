import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { BUSINESS } from '@core/config/business';

@Component({
    selector: 'app-footer',
    imports: [RouterLink, TranslatePipe],
    templateUrl: './footer.component.html',
    styleUrl: './footer.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FooterComponent {
    /** One slim line of links, for the landing page that fits on one screen. */
    readonly compact = input(false);
    readonly business = BUSINESS;
    readonly year = new Date().getFullYear();
}
