import { AlignmentGuide } from './ResizableDraggable';

export const AlignmentGuides = ({ guides }: { guides: AlignmentGuide[] }) => (
    <div className="absolute inset-0 pointer-events-none z-[90]">
        {guides.map((guide, i) => (
            guide.type === 'vertical' ? (
                <div 
                    key={`v-${i}`}
                    className="absolute top-0 bottom-0 w-px bg-magenta-500"
                    style={{ 
                        left: guide.position, 
                        background: 'linear-gradient(to bottom, transparent, #f0f, transparent)',
                        boxShadow: '0 0 8px #f0f'
                    }} 
                />
            ) : (
                <div 
                    key={`h-${i}`}
                    className="absolute left-0 right-0 h-px"
                    style={{ 
                        top: guide.position,
                        background: 'linear-gradient(to right, transparent, #f0f, transparent)',
                        boxShadow: '0 0 8px #f0f'
                    }} 
                />
            )
        ))}
    </div>
);