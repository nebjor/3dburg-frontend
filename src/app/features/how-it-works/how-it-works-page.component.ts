import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/** The three steps from the file to the parcel, with a photo of a printed part. */
@Component({
    selector: 'app-how-it-works-page',
    imports: [TranslatePipe],
    templateUrl: './how-it-works-page.component.html',
    styleUrl: './how-it-works-page.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class HowItWorksPageComponent {}
