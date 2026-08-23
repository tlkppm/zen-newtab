import { useState, useEffect, useRef } from 'react';
import { Move, Scaling } from 'lucide-react';

// Alignment detection threshold in pixels
export const SNAP_THRESHOLD = 8;

export interface AlignmentGuide {
    type: 'vertical' | 'horizontal';
    position: number; // screen position
}

export interface DragBounds {
    x: number;
    y: number;
    w: number;
    h: number;
}

// Helper for resizing and dragging
export const ResizableDraggable = ({ 
    id, 
    children, 
    x, 
    y, 
    w, 
    h, 
    onUpdate, 
    isEditing,
    visible,
    onDragState,
    allBounds
}: { 
    id: string; 
    children: React.ReactNode; 
    x: number; 
    y: number; 
    w: number; 
    h: number; 
    onUpdate: (id: string, updates: { x?: number, y?: number, w?: number, h?: number }) => void;
    isEditing: boolean;
    visible: boolean;
    onDragState?: (id: string, bounds: DragBounds | null) => void;
    allBounds?: Record<string, DragBounds>;
}) => {
    const [pos, setPos] = useState({ x, y });
    const [size, setSize] = useState({ w, h });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const startPos = useRef({ x: 0, y: 0 });
    const initialDragPos = useRef({ x: 0, y: 0 });
    const initialSize = useRef({ w: 0, h: 0 });

    useEffect(() => {
        setPos({ x, y });
        setSize({ w, h });
    }, [x, y, w, h]);

    const handleMouseDown = (e: React.MouseEvent) => {
        if (!isEditing) return;
        // Prevent drag if clicking on resize handle
        if ((e.target as HTMLElement).closest('.resize-handle')) return;
        
        e.preventDefault();
        setIsDragging(true);
        startPos.current = { x: e.clientX, y: e.clientY };
        initialDragPos.current = { ...pos };
    };

    const handleResizeStart = (e: React.MouseEvent) => {
        if (!isEditing) return;
        e.preventDefault();
        e.stopPropagation();
        setIsResizing(true);
        startPos.current = { x: e.clientX, y: e.clientY };
        initialSize.current = { ...size };
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) {
                const dx = e.clientX - startPos.current.x;
                const dy = e.clientY - startPos.current.y;
                let newX = initialDragPos.current.x + dx;
                let newY = initialDragPos.current.y + dy;
                
                // Snap to other elements
                if (allBounds) {
                    const screenCenterX = window.innerWidth / 2;
                    const screenCenterY = window.innerHeight / 2;
                    const myLeft = screenCenterX + newX;
                    const myRight = myLeft + size.w;
                    const myCenterX = myLeft + size.w / 2;
                    const myTop = screenCenterY + newY;
                    const myBottom = myTop + size.h;
                    const myCenterY = myTop + size.h / 2;
                    
                    Object.entries(allBounds).forEach(([otherId, other]) => {
                        if (otherId === id) return;
                        const otherLeft = screenCenterX + other.x;
                        const otherRight = otherLeft + other.w;
                        const otherCenterX = otherLeft + other.w / 2;
                        const otherTop = screenCenterY + other.y;
                        const otherBottom = otherTop + other.h;
                        const otherCenterY = otherTop + other.h / 2;
                        
                        // Snap X
                        if (Math.abs(myLeft - otherLeft) < SNAP_THRESHOLD) newX = other.x;
                        else if (Math.abs(myRight - otherRight) < SNAP_THRESHOLD) newX = other.x + other.w - size.w;
                        else if (Math.abs(myLeft - otherRight) < SNAP_THRESHOLD) newX = other.x + other.w;
                        else if (Math.abs(myRight - otherLeft) < SNAP_THRESHOLD) newX = other.x - size.w;
                        else if (Math.abs(myCenterX - otherCenterX) < SNAP_THRESHOLD) newX = other.x + (other.w - size.w) / 2;
                        
                        // Snap Y
                        if (Math.abs(myTop - otherTop) < SNAP_THRESHOLD) newY = other.y;
                        else if (Math.abs(myBottom - otherBottom) < SNAP_THRESHOLD) newY = other.y + other.h - size.h;
                        else if (Math.abs(myTop - otherBottom) < SNAP_THRESHOLD) newY = other.y + other.h;
                        else if (Math.abs(myBottom - otherTop) < SNAP_THRESHOLD) newY = other.y - size.h;
                        else if (Math.abs(myCenterY - otherCenterY) < SNAP_THRESHOLD) newY = other.y + (other.h - size.h) / 2;
                    });
                    
                    // Snap to screen center
                    if (Math.abs(myCenterX - screenCenterX) < SNAP_THRESHOLD) newX = -size.w / 2;
                    if (Math.abs(myCenterY - screenCenterY) < SNAP_THRESHOLD) newY = -size.h / 2;
                }
                
                setPos({ x: newX, y: newY });
                onDragState?.(id, { x: newX, y: newY, w: size.w, h: size.h });
            } else if (isResizing) {
                const dx = e.clientX - startPos.current.x;
                const dy = e.clientY - startPos.current.y;
                const newW = Math.max(100, initialSize.current.w + dx);
                const newH = Math.max(50, initialSize.current.h + dy);
                setSize({ w: newW, h: newH });
                onDragState?.(id, { x: pos.x, y: pos.y, w: newW, h: newH });
            }
        };

        const handleMouseUp = () => {
            if (isDragging) {
                setIsDragging(false);
                onUpdate(id, { x: pos.x, y: pos.y });
                onDragState?.(id, null);
            }
            if (isResizing) {
                setIsResizing(false);
                onUpdate(id, { w: size.w, h: size.h });
                onDragState?.(id, null);
            }
        };

        if (isDragging || isResizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, isResizing, id, onUpdate, pos, size]);

    // 条件返回必须在所有 hooks 之后
    if (!visible) return null;

    return (
        <div 
            style={{ 
                transform: `translate(${pos.x}px, ${pos.y}px)`,
                width: size.w,
                height: size.h
            }}
            className={`absolute transition-transform duration-75 ${isEditing ? 'cursor-move ring-1 ring-white/20 rounded-xl bg-white/5 backdrop-blur-sm' : ''}`}
            onMouseDown={handleMouseDown}
        >
            {isEditing && (
                <>
                    <div className="absolute -top-3 -right-3 bg-white/20 backdrop-blur-md text-white p-1 rounded-full shadow-sm z-50 pointer-events-none ring-1 ring-white/10">
                        <Move size={12} />
                    </div>
                    {/* Resize Handle */}
                    <div 
                        className="resize-handle absolute bottom-0 right-0 w-6 h-6 cursor-se-resize flex items-center justify-center text-white/50 hover:text-white z-50"
                        onMouseDown={handleResizeStart}
                    >
                        <Scaling size={16} fill="currentColor" />
                    </div>
                </>
            )}
            <div className="w-full h-full overflow-visible relative">
                {children}
            </div>
        </div>
    );
};