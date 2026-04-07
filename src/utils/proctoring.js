/**
 * PROCTORING ENGINE
 * Pure JavaScript - Browser Level Security
 */

class ProctoringEngine {
    constructor(options = {}) {
        this.logs = [];
        this.onFlag = options.onFlag || null; // Callback for backend integration
        this.isActive = false;
    }

    /**
     * Main flag function to log and track violations
     * @param {string} type - The type of violation (e.g., 'TAB_SWITCH', 'COPY_PASTE')
     */
    flag(type) {
        const event = {
            type,
            timestamp: new Date().toISOString(),
            url: window.location.href,
        };

        this.logs.push(event);

        // 1. Console Logging (Requirement 6)
        console.warn(`[PROCTORING FLAG]: ${type}`, event);

        // 2. Ready for backend (Requirement 6)
        if (this.onFlag && typeof this.onFlag === 'function') {
            this.onFlag(event);
        }
    }

    /**
     * Start the proctoring listeners
     */
    start() {
        if (this.isActive) return;
        this.isActive = true;

        console.log("%c Proctoring Active: Security listeners engaged. ", "background: #ef4444; color: #fff; font-weight: bold;");

        // 1. Detect Tab Switching & Window Minimize (Requirement 1 & 3)
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                this.flag('TAB_SWITCHED_OR_MINIMIZED');
            } else {
                this.flag('RETURNED_TO_TAB');
            }
        });

        // 2. Detect Window Blur/Focus Loss (Requirement 2)
        window.addEventListener('blur', () => {
            this.flag('WINDOW_FOCUS_LOST');
        });

        window.addEventListener('focus', () => {
            this.flag('WINDOW_FOCUS_REGAINED');
        });

        // 3. Block & Log Copy (Requirement 4)
        document.addEventListener('copy', (e) => {
            e.preventDefault();
            this.flag('COPY_ATTEMPT_BLOCKED');
            // alert('Copying is disabled during the interview.'); // Optional
        });

        // 4. Block & Log Paste (Requirement 4)
        document.addEventListener('paste', (e) => {
            e.preventDefault();
            this.flag('PASTE_ATTEMPT_BLOCKED');
        });

        // 6. Block PrintScreen (Bonus for proctoring)
        window.addEventListener('keyup', (e) => {
            if (e.key === 'PrintScreen') {
                navigator.clipboard.writeText(''); // Clear clipboard
                this.flag('SCREENSHOT_ATTEMPT');
            }
        });

        // 7. Prevent Alt+Tab / Window Switching (Limited by browser, but blur handles it)
    }

    /**
     * Stop the proctoring listeners (useful for cleanup)
     */
    stop() {
        this.isActive = false;
        // Note: In a real app, you'd store references to bound functions to remove listeners properly.
        // For this implementation, we'll keep it simple as a session-based script.
        window.location.reload();
    }

    /**
     * Get all captured logs
     */
    getLogs() {
        return this.logs;
    }
}

// Export for use in interview pages
export default ProctoringEngine;
