import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { PendingModelService } from '@core/quote/pending-model.service';
import { LandingPageComponent } from './landing-page.component';

describe('LandingPageComponent', () => {
    let fixture: ComponentFixture<LandingPageComponent>;
    let host: HTMLElement;
    let navigate: ReturnType<typeof vi.spyOn>;
    const model = new File(['solid'], 'halter.stl');

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [LandingPageComponent] }).compileComponents();
        navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
        fixture = TestBed.createComponent(LandingPageComponent);
        host = fixture.nativeElement as HTMLElement;
        await fixture.whenStable();
    });

    /** jsdom knows neither DragEvent nor DataTransfer. */
    function drag(type: string, properties: object = {}) {
        const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), properties);
        document.dispatchEvent(event);
        return event;
    }

    it('shows the three words and exactly one button', () => {
        const words = [...host.querySelectorAll('h1 .word')].map((word) => word.textContent);
        expect(words).toEqual(['Dein Modell.', 'Gedruckt.', 'Geliefert.']);
        expect(host.querySelectorAll('button, a, input')).toHaveLength(1);
        expect(host.querySelector('.upload-button')?.textContent?.trim()).toBe('Modell hochladen');
    });

    it('takes the chosen file straight to the upload page', () => {
        const input = host.querySelector('input') as HTMLInputElement;
        Object.defineProperty(input, 'files', { value: { item: () => model } });
        input.dispatchEvent(new Event('change', { bubbles: true }));

        expect(navigate).toHaveBeenCalledWith('/upload');
        expect(TestBed.inject(PendingModelService).take()).toBe(model);
    });

    it('stays where it is when the file dialog is cancelled', () => {
        host.querySelector('input')?.dispatchEvent(new Event('change', { bubbles: true }));
        expect(navigate).not.toHaveBeenCalled();
    });

    it('accepts a file dropped anywhere on the page', async () => {
        expect(drag('dragover').defaultPrevented).toBe(true);
        await fixture.whenStable();
        expect(host.querySelector('.drop-overlay')).not.toBeNull();

        const drop = drag('drop', { dataTransfer: { files: { item: () => model } } });
        await fixture.whenStable();
        expect(drop.defaultPrevented).toBe(true);
        expect(host.querySelector('.drop-overlay')).toBeNull();
        expect(TestBed.inject(PendingModelService).take()).toBe(model);
    });

    it('drops the hint when the file leaves the window again', async () => {
        drag('dragover');
        drag('dragleave', { relatedTarget: null });
        await fixture.whenStable();
        expect(host.querySelector('.drop-overlay')).toBeNull();
    });
});
