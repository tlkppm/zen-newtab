import { Upload } from 'lucide-react';

export const ClipboardImportPrompt = ({
    shareCode,
    onImport,
    onDismiss
}: {
    shareCode: string;
    onImport: () => void;
    onDismiss: () => void;
}) => (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-zinc-900 border border-white/10 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center">
                    <Upload size={20} className="text-blue-400" />
                </div>
                <div>
                    <h3 className="text-white font-medium">检测到分享码</h3>
                    <p className="text-zinc-400 text-sm">剪贴板中包含布局分享码</p>
                </div>
            </div>
            <div className="bg-zinc-800 rounded-lg p-3 mb-4 font-mono text-xs text-zinc-400 break-all max-h-20 overflow-y-auto">
                {shareCode.length > 100 
                    ? shareCode.slice(0, 100) + '...' 
                    : shareCode}
            </div>
            <p className="text-zinc-500 text-sm mb-4">
                是否导入此布局？导入后将覆盖当前布局设置。
            </p>
            <div className="flex gap-3">
                <button
                    onClick={onDismiss}
                    className="flex-1 px-4 py-2 text-sm text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                >
                    忽略
                </button>
                <button
                    onClick={onImport}
                    className="flex-1 px-4 py-2 text-sm bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
                >
                    导入布局
                </button>
            </div>
        </div>
    </div>
);