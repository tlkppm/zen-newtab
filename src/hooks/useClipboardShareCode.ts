import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';

export function useClipboardShareCode() {
    const importLayout = useStore((state) => state.importLayout);
    const [clipboardShareCode, setClipboardShareCode] = useState<string | null>(null);

    useEffect(() => {
        const extractShareCode = (text: string): string | null => {
            const zenMatch = text.match(/ZEN:\/\/[A-Za-z0-9+/=]+/);
            if (zenMatch) return zenMatch[0];
            const zenCompactMatch = text.match(/ZEN[A-Za-z0-9_-]{20,}/);
            if (zenCompactMatch) return zenCompactMatch[0];
            return null;
        };

        const checkClipboard = async () => {
            try {
                if (!document.hasFocus()) return;
                const text = await navigator.clipboard.readText();
                const shareCode = extractShareCode(text);
                if (shareCode) {
                    const lastHandled = sessionStorage.getItem('lastHandledShareCode');
                    if (lastHandled !== shareCode) {
                        setClipboardShareCode(shareCode);
                    }
                }
            } catch {
                return;
            }
        };

        checkClipboard();

        const handleFocus = () => checkClipboard();
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, []);

    const handleClipboardImport = () => {
        if (clipboardShareCode && importLayout(clipboardShareCode)) {
            sessionStorage.setItem('lastHandledShareCode', clipboardShareCode);
            setClipboardShareCode(null);
        }
    };

    const dismissClipboardPrompt = () => {
        if (clipboardShareCode) {
            sessionStorage.setItem('lastHandledShareCode', clipboardShareCode);
            setClipboardShareCode(null);
        }
    };

    return { clipboardShareCode, handleClipboardImport, dismissClipboardPrompt };
}