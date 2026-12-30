import { Injectable } from '@angular/core';

/**
 * Carries a file chosen on another page to the upload page. A `File` cannot travel in a URL,
 * and router state would try to serialise it into the browser history.
 */
@Injectable({ providedIn: 'root' })
export class PendingModelService {
    private file: File | null = null;

    put(file: File) {
        this.file = file;
    }

    /** Hands the file over once; coming back to the upload page later starts empty. */
    take(): File | null {
        const file = this.file;
        this.file = null;
        return file;
    }
}
