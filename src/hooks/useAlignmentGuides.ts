import { useState, useCallback } from 'react';
import { AlignmentGuide, DragBounds, SNAP_THRESHOLD } from '../components/ResizableDraggable';
import type { LayoutItem } from '../store/useStore';

export function useAlignmentGuides(layout: Record<string, LayoutItem>) {
    const [alignmentGuides, setAlignmentGuides] = useState<AlignmentGuide[]>([]);

    // Get all element bounds for snapping
    const getAllBounds = useCallback(() => {
        const bounds: Record<string, DragBounds> = {};
        Object.entries(layout).forEach(([key, item]) => {
            if (item.visible) {
                bounds[key] = { x: item.x, y: item.y, w: item.w, h: item.h };
            }
        });
        return bounds;
    }, [layout]);

    // Handle drag state updates and calculate alignment guides
    const handleDragState = useCallback((id: string, bounds: DragBounds | null) => {
        if (!bounds) {
            setAlignmentGuides([]);
            return;
        }

        const guides: AlignmentGuide[] = [];
        const screenCenterX = window.innerWidth / 2;
        const screenCenterY = window.innerHeight / 2;
        const myLeft = screenCenterX + bounds.x;
        const myRight = myLeft + bounds.w;
        const myCenterX = myLeft + bounds.w / 2;
        const myTop = screenCenterY + bounds.y;
        const myBottom = myTop + bounds.h;
        const myCenterY = myTop + bounds.h / 2;

        // Check screen center alignment
        if (Math.abs(myCenterX - screenCenterX) < SNAP_THRESHOLD) {
            guides.push({ type: 'vertical', position: screenCenterX });
        }
        if (Math.abs(myCenterY - screenCenterY) < SNAP_THRESHOLD) {
            guides.push({ type: 'horizontal', position: screenCenterY });
        }

        // Check alignment with other elements
        Object.entries(layout).forEach(([otherId, other]) => {
            if (otherId === id || !other.visible) return;
            const otherLeft = screenCenterX + other.x;
            const otherRight = otherLeft + other.w;
            const otherCenterX = otherLeft + other.w / 2;
            const otherTop = screenCenterY + other.y;
            const otherBottom = otherTop + other.h;
            const otherCenterY = otherTop + other.h / 2;

            // Vertical guides (X alignment)
            if (Math.abs(myLeft - otherLeft) < SNAP_THRESHOLD) guides.push({ type: 'vertical', position: otherLeft });
            if (Math.abs(myRight - otherRight) < SNAP_THRESHOLD) guides.push({ type: 'vertical', position: otherRight });
            if (Math.abs(myLeft - otherRight) < SNAP_THRESHOLD) guides.push({ type: 'vertical', position: otherRight });
            if (Math.abs(myRight - otherLeft) < SNAP_THRESHOLD) guides.push({ type: 'vertical', position: otherLeft });
            if (Math.abs(myCenterX - otherCenterX) < SNAP_THRESHOLD) guides.push({ type: 'vertical', position: otherCenterX });

            // Horizontal guides (Y alignment)
            if (Math.abs(myTop - otherTop) < SNAP_THRESHOLD) guides.push({ type: 'horizontal', position: otherTop });
            if (Math.abs(myBottom - otherBottom) < SNAP_THRESHOLD) guides.push({ type: 'horizontal', position: otherBottom });
            if (Math.abs(myTop - otherBottom) < SNAP_THRESHOLD) guides.push({ type: 'horizontal', position: otherBottom });
            if (Math.abs(myBottom - otherTop) < SNAP_THRESHOLD) guides.push({ type: 'horizontal', position: otherTop });
            if (Math.abs(myCenterY - otherCenterY) < SNAP_THRESHOLD) guides.push({ type: 'horizontal', position: otherCenterY });
        });

        setAlignmentGuides(guides);
    }, [layout]);

    return { alignmentGuides, getAllBounds, handleDragState };
}